<?php

namespace Pterodactyl\Http\Controllers\Api\Client;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Pterodactyl\Facades\Activity;
use Pterodactyl\Services\Auth\WebAuthnService;
use Illuminate\Contracts\Validation\Factory as ValidationFactory;
use Pterodactyl\Transformers\Api\Client\UserPasskeyTransformer;
use Symfony\Component\HttpKernel\Exception\NotFoundHttpException;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

class PasskeyController extends ClientApiController
{
    private const MAX_PASSKEYS_PER_USER = 20;

    public function __construct(
        private WebAuthnService $webAuthn,
        private ValidationFactory $validation,
    ) {
        parent::__construct();
    }

    /**
     * Return all passkeys registered on the authenticated user's account.
     */
    public function index(Request $request): array
    {
        $passkeys = $request->user()
            ->passkeys()
            ->orderByDesc('created_at')
            ->get();

        return $this->fractal->collection($passkeys)
            ->transformWith($this->getTransformer(UserPasskeyTransformer::class))
            ->toArray();
    }

    /**
     * Generate WebAuthn registration options after confirming the user's password.
     */
    public function options(Request $request): JsonResponse
    {
        $data = $this->validation->make($request->all(), [
            'password' => ['required', 'string'],
        ])->validate();

        $user = $request->user();
        if (!password_verify($data['password'], $user->password)) {
            throw new BadRequestHttpException('The password provided was not valid.');
        }

        if ($user->passkeys()->count() >= self::MAX_PASSKEYS_PER_USER) {
            throw new BadRequestHttpException('You have reached the maximum number of passkeys allowed per account.');
        }

        return new JsonResponse([
            'data' => $this->webAuthn->generateRegistrationOptions($user, $request),
        ]);
    }

    /**
     * Verify a WebAuthn attestation response and persist the new passkey.
     */
    public function store(Request $request): array
    {
        $data = $this->validation->make($request->all(), [
            'name' => ['required', 'string', 'min:1', 'max:191'],
            'password' => ['required', 'string'],
            'credential' => ['required', 'array'],
        ])->validate();

        $user = $request->user();
        if (!password_verify($data['password'], $user->password)) {
            throw new BadRequestHttpException('The password provided was not valid.');
        }

        if ($user->passkeys()->count() >= self::MAX_PASSKEYS_PER_USER) {
            throw new BadRequestHttpException('You have reached the maximum number of passkeys allowed per account.');
        }

        $verified = $this->webAuthn->verifyRegistration($user, $request, $data['credential']);

        $model = $user->passkeys()->create([
            'name' => trim($data['name']),
            'credential_id' => $verified['credential_id'],
            'public_key' => $verified['public_key'],
            'algorithm' => $verified['algorithm'],
            'sign_count' => $verified['sign_count'],
            'transports' => $verified['transports'],
            'aaguid' => $verified['aaguid'],
            'backup_eligible' => $verified['backup_eligible'],
            'backup_state' => $verified['backup_state'],
        ]);

        Activity::event('user:passkey.create')
            ->subject($model)
            ->property('name', $model->name)
            ->log();

        return $this->fractal->item($model)
            ->transformWith($this->getTransformer(UserPasskeyTransformer::class))
            ->toArray();
    }

    /**
     * Remove a registered passkey from the authenticated user's account.
     */
    public function delete(Request $request, ?int $passkeyId = null): JsonResponse
    {
        $rules = [
            'password' => ['required', 'string'],
        ];
        if ($passkeyId === null) {
            $rules['id'] = ['required', 'integer', 'min:1'];
        }

        $data = $this->validation->make($request->all(), $rules)->validate();
        $targetId = $passkeyId ?? (int) $data['id'];

        $user = $request->user();
        if (!password_verify($data['password'], $user->password)) {
            throw new BadRequestHttpException('The password provided was not valid.');
        }

        $passkey = $user->passkeys()->where('id', $targetId)->first();
        if (!$passkey) {
            throw new NotFoundHttpException();
        }

        $passkey->delete();

        Activity::event('user:passkey.delete')
            ->subject($passkey)
            ->property('name', $passkey->name)
            ->log();

        return new JsonResponse([], JsonResponse::HTTP_NO_CONTENT);
    }
}
