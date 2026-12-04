<?php

namespace Pterodactyl\Http\Controllers\Api\Client\Servers;

use Pterodactyl\Models\User;
use Pterodactyl\Models\Server;
use Pterodactyl\Models\Permission;
use Pterodactyl\Models\ActivityLog;
use Spatie\QueryBuilder\QueryBuilder;
use Spatie\QueryBuilder\AllowedFilter;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\JoinClause;
use Pterodactyl\Http\Requests\Api\Client\ClientApiRequest;
use Pterodactyl\Transformers\Api\Client\ActivityLogTransformer;
use Pterodactyl\Http\Controllers\Api\Client\ClientApiController;

class ActivityLogController extends ClientApiController
{
    /**
     * Returns the activity logs for a server.
     */
    public function __invoke(ClientApiRequest $request, Server $server): array
    {
        $this->authorize(Permission::ACTION_ACTIVITY_READ, $server);

        $userMorph = (new User())->getMorphClass();

        $activity = QueryBuilder::for($server->activity())
            ->with('actor')
            ->allowedSorts(['timestamp'])
            ->allowedFilters([
                AllowedFilter::partial('event', 'activity_logs.event'),
                AllowedFilter::callback('ip', function (Builder $builder, $value) use ($request, $userMorph) {
                    $ip = trim((string) (is_array($value) ? reset($value) : $value));
                    if ($ip === '') {
                        return;
                    }

                    if (!$request->user()->root_admin) {
                        $builder->where('activity_logs.actor_type', $userMorph)
                            ->where('activity_logs.actor_id', $request->user()->id);
                    }

                    $builder->where('activity_logs.ip', 'like', "%{$ip}%");
                }),
                AllowedFilter::callback('actor', function (Builder $builder, $value) use ($userMorph) {
                    $actorValue = trim((string) (is_array($value) ? reset($value) : $value));
                    if ($actorValue === '') {
                        return;
                    }

                    if ($actorValue === '__system__') {
                        $builder->whereNull('activity_logs.actor_id');

                        return;
                    }

                    $user = User::query()
                        ->where('uuid', $actorValue)
                        ->orWhere('username', $actorValue)
                        ->first(['id']);

                    if (!$user) {
                        $builder->whereRaw('1 = 0');

                        return;
                    }

                    $builder->where('activity_logs.actor_type', $userMorph)
                        ->where('activity_logs.actor_id', $user->id);
                }),
            ])
            ->whereNotIn('activity_logs.event', ActivityLog::DISABLED_EVENTS)
            ->when(config('activity.hide_admin_activity'), function (Builder $builder) use ($server, $userMorph) {
                $subusers = $server->subusers()->pluck('user_id')->merge($server->owner_id);

                $builder->select('activity_logs.*')
                    ->leftJoin('users', function (JoinClause $join) use ($userMorph) {
                        $join->on('users.id', 'activity_logs.actor_id')
                            ->where('activity_logs.actor_type', $userMorph);
                    })
                    ->where(function (Builder $builder) use ($subusers) {
                        $builder->whereNull('users.id')
                            ->orWhere('users.root_admin', 0)
                            ->orWhereIn('users.id', $subusers);
                    });
            })
            ->paginate(min($request->query('per_page', 25), 100))
            ->appends($request->query());

        $subuserUsers = $server->subusers()
            ->with('user:id,uuid,username')
            ->get()
            ->pluck('user')
            ->filter();

        $hasSubusers = $subuserUsers->isNotEmpty();
        $actors = [];

        if ($hasSubusers) {
            $owner = $server->user()->first(['id', 'uuid', 'username']);
            $seen = [];

            if ($owner) {
                $seen[$owner->uuid] = true;
                $actors[] = [
                    'uuid' => $owner->uuid,
                    'username' => $owner->username,
                    'is_owner' => true,
                ];
            }

            foreach ($subuserUsers as $subUser) {
                if (isset($seen[$subUser->uuid])) {
                    continue;
                }
                $seen[$subUser->uuid] = true;
                $actors[] = [
                    'uuid' => $subUser->uuid,
                    'username' => $subUser->username,
                    'is_owner' => false,
                ];
            }
        }

        return $this->fractal->collection($activity)
            ->transformWith($this->getTransformer(ActivityLogTransformer::class))
            ->addMeta([
                'has_subusers' => $hasSubusers,
                'actors' => $actors,
            ])
            ->toArray();
    }
}
