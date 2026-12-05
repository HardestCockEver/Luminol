<?php

namespace Pterodactyl\Http\Controllers\Admin;

use Illuminate\View\View;
use Illuminate\Http\Request;
use Pterodactyl\Models\User;
use Pterodactyl\Models\Model;
use Pterodactyl\Models\ApiKey;
use Illuminate\Support\Collection;
use Pterodactyl\Models\UserSSHKey;
use Pterodactyl\Models\UserPasskey;
use Illuminate\Http\RedirectResponse;
use Prologue\Alerts\AlertsMessageBag;
use Spatie\QueryBuilder\QueryBuilder;
use Pterodactyl\Models\RecoveryToken;
use Illuminate\View\Factory as ViewFactory;
use Pterodactyl\Exceptions\DisplayException;
use Pterodactyl\Http\Controllers\Controller;
use Illuminate\Contracts\Translation\Translator;
use Pterodactyl\Services\Users\UserAvatarService;
use Pterodactyl\Services\Users\UserUpdateService;
use Pterodactyl\Traits\Helpers\AvailableLanguages;
use Pterodactyl\Services\Users\UserCreationService;
use Pterodactyl\Services\Users\UserDeletionService;
use Pterodactyl\Http\Requests\Admin\UserFormRequest;
use Pterodactyl\Http\Requests\Admin\NewUserFormRequest;
use Pterodactyl\Contracts\Repository\UserRepositoryInterface;

class UserController extends Controller
{
    use AvailableLanguages;

    /**
     * UserController constructor.
     */
    public function __construct(
        protected AlertsMessageBag $alert,
        protected UserCreationService $creationService,
        protected UserDeletionService $deletionService,
        protected Translator $translator,
        protected UserUpdateService $updateService,
        protected UserAvatarService $avatarService,
        protected UserRepositoryInterface $repository,
        protected ViewFactory $view,
    ) {
    }

    /**
     * Display user index page.
     */
    public function index(Request $request): View
    {
        $search = trim((string) ($request->input('query') ?? $request->input('filter.email') ?? ''));

        $baseQuery = User::query()
            ->select('users.*')
            ->selectRaw('COUNT(DISTINCT(subusers.id)) as subuser_of_count')
            ->selectRaw('COUNT(DISTINCT(servers.id)) as servers_count')
            ->selectRaw('COUNT(DISTINCT(user_passkeys.id)) as passkeys_count')
            ->leftJoin('subusers', 'subusers.user_id', '=', 'users.id')
            ->leftJoin('servers', 'servers.owner_id', '=', 'users.id')
            ->leftJoin('user_passkeys', 'user_passkeys.user_id', '=', 'users.id')
            ->groupBy('users.id');

        if ($search !== '') {
            $like = '%' . str_replace(['%', '_'], ['\\%', '\\_'], $search) . '%';
            $baseQuery->where(function ($q) use ($like) {
                $q->where('users.email', 'LIKE', $like)
                    ->orWhere('users.username', 'LIKE', $like)
                    ->orWhere('users.uuid', 'LIKE', $like)
                    ->orWhere('users.name_first', 'LIKE', $like)
                    ->orWhere('users.name_last', 'LIKE', $like);
            });
        }

        $users = QueryBuilder::for($baseQuery)
            ->allowedFilters(['username', 'email', 'uuid'])
            ->defaultSort('-root_admin')
            ->allowedSorts(['id', 'uuid'])
            ->paginate(50);

        return view('admin.users.index', [
            'users' => $users,
            'search' => $search,
        ]);
    }

    /**
     * Display new user page.
     */
    public function create(): View
    {
        return view('admin.users.new', [
            'languages' => $this->getAvailableLanguages(true),
        ]);
    }

    /**
     * Display user view page with full Avatar, Account Security, Credentials, and Preferences controls.
     */
    public function view(User $user): View
    {
        $user->load([
            'servers.node',
            'servers.allocation',
            'passkeys' => fn ($q) => $q->latest('id'),
            'apiKeys' => fn ($q) => $q->latest('id'),
            'sshKeys' => fn ($q) => $q->latest('id'),
        ]);

        return view('admin.users.view', [
            'user' => $user,
            'languages' => $this->getAvailableLanguages(true),
            'preferences' => $user->resolvedPreferences(),
            'hasCustomPreferences' => is_array($user->preferences) && count($user->preferences) > 0,
        ]);
    }

    /**
     * Upload or replace a user's profile avatar from Admin.
     */
    public function updateAvatar(Request $request, User $user): RedirectResponse
    {
        $request->validate([
            'avatar' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,gif', 'max:4096'],
        ]);

        $this->avatarService->store($user, $request->file('avatar'));
        $this->alert->success("Updated profile avatar for {$user->username}.")->flash();

        return redirect()->route('admin.users.view', $user->id);
    }

    /**
     * Remove a user's custom profile avatar from Admin.
     */
    public function deleteAvatar(User $user): RedirectResponse
    {
        $this->avatarService->remove($user);
        $this->alert->success("Removed custom avatar for {$user->username} (reverted to default).")->flash();

        return redirect()->route('admin.users.view', $user->id);
    }

    /**
     * Update or reset a user's Luminol Preferences from Admin.
     */
    public function updatePreferences(Request $request, User $user): RedirectResponse
    {
        if ($request->boolean('reset_preferences')) {
            $user->forceFill(['preferences' => null])->save();
            $this->alert->success("Reset Luminol preferences to defaults for {$user->username}.")->flash();

            return redirect()->route('admin.users.view', $user->id);
        }

        $sanitized = UserAvatarService::sanitizePreferences([
            'theme' => $request->input('theme'),
            'sidebarStyle' => $request->input('sidebarStyle'),
            'quantumGlass' => $request->has('quantumGlass')
                ? $request->boolean('quantumGlass')
                : ($user->resolvedPreferences()['quantumGlass'] ?? false),
            'visualMode' => $request->input('visualMode'),
            'highContrast' => $request->input('highContrast'),
            'keepErrorsUntilDismissed' => $request->boolean('keepErrorsUntilDismissed'),
            'chatWidth' => $request->input('chatWidth'),
            'uiFont' => $request->input('uiFont'),
            'uiFontSize' => $request->input('uiFontSize'),
            'editorFont' => $request->input('editorFont'),
            'editorFontSize' => $request->input('editorFontSize'),
            'editorLineWrap' => $request->boolean('editorLineWrap'),
        ], is_array($user->preferences) ? $user->preferences : null);

        $user->forceFill(['preferences' => $sanitized])->save();
        $this->alert->success("Saved Luminol preferences for {$user->username}.")->flash();

        return redirect()->route('admin.users.view', $user->id);
    }

    /**
     * Disable Two-Factor Authentication for a locked-out user.
     */
    public function disableTwoFactor(User $user): RedirectResponse
    {
        RecoveryToken::query()->where('user_id', $user->id)->delete();
        $user->forceFill([
            'use_totp' => false,
            'totp_secret' => null,
            'totp_authenticated_at' => null,
        ])->save();

        $this->alert->success("Disabled 2-Factor Authentication for {$user->username}.")->flash();

        return redirect()->route('admin.users.view', $user->id);
    }

    /**
     * Delete a specific passkey belonging to the user.
     */
    public function deletePasskey(User $user, int $passkeyId): RedirectResponse
    {
        UserPasskey::query()->where('user_id', $user->id)->where('id', $passkeyId)->delete();
        $this->alert->success("Removed passkey from {$user->username}.")->flash();

        return redirect()->route('admin.users.view', $user->id);
    }

    /**
     * Revoke a specific Client API key belonging to the user.
     */
    public function deleteApiKey(User $user, string $identifier): RedirectResponse
    {
        ApiKey::query()
            ->where('user_id', $user->id)
            ->where('key_type', ApiKey::TYPE_ACCOUNT)
            ->where('identifier', $identifier)
            ->delete();

        $this->alert->success("Revoked API key {$identifier} for {$user->username}.")->flash();

        return redirect()->route('admin.users.view', $user->id);
    }

    /**
     * Remove a specific SSH public key belonging to the user.
     */
    public function deleteSshKey(User $user, int $sshKeyId): RedirectResponse
    {
        UserSSHKey::query()->where('user_id', $user->id)->where('id', $sshKeyId)->delete();
        $this->alert->success("Removed SSH key from {$user->username}.")->flash();

        return redirect()->route('admin.users.view', $user->id);
    }

    /**
     * Delete a user from the system.
     *
     * @throws \Exception
     * @throws DisplayException
     */
    public function delete(Request $request, User $user): RedirectResponse
    {
        if ($request->user()->is($user)) {
            throw new DisplayException(__('admin/user.exceptions.delete_self'));
        }

        $this->deletionService->handle($user);

        return redirect()->route('admin.users');
    }

    /**
     * Create a user.
     *
     * @throws \Exception
     * @throws \Throwable
     */
    public function store(NewUserFormRequest $request): RedirectResponse
    {
        $user = $this->creationService->handle($request->normalize());
        $this->alert->success($this->translator->get('admin/user.notices.account_created'))->flash();

        return redirect()->route('admin.users.view', $user->id);
    }

    /**
     * Update a user on the system.
     *
     * @throws \Pterodactyl\Exceptions\Model\DataValidationException
     * @throws \Pterodactyl\Exceptions\Repository\RecordNotFoundException
     */
    public function update(UserFormRequest $request, User $user): RedirectResponse
    {
        $this->updateService
            ->setUserLevel(User::USER_LEVEL_ADMIN)
            ->handle($user, $request->normalize());

        $this->alert->success(trans('admin/user.notices.account_updated'))->flash();

        return redirect()->route('admin.users.view', $user->id);
    }

    /**
     * Get a JSON response of users on the system.
     */
    public function json(Request $request): Model|Collection
    {
        $users = QueryBuilder::for(User::query())->allowedFilters(['email'])->paginate(25);

        if ($request->query('user_id')) {
            $user = User::query()->findOrFail($request->input('user_id'));
            // @phpstan-ignore-next-line property.notFound
            $user->md5 = md5(strtolower($user->email));
            // @phpstan-ignore-next-line property.notFound
            $user->avatar_url = $user->display_avatar_url;

            return $user;
        }

        return $users->map(function ($item) {
            // @phpstan-ignore-next-line property.notFound
            $item->md5 = md5(strtolower($item->email));
            // @phpstan-ignore-next-line property.notFound
            $item->avatar_url = $item->display_avatar_url;

            return $item;
        });
    }
}
