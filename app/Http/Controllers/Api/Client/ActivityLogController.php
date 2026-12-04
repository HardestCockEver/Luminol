<?php

namespace Pterodactyl\Http\Controllers\Api\Client;

use Pterodactyl\Models\User;
use Pterodactyl\Models\ActivityLog;
use Spatie\QueryBuilder\QueryBuilder;
use Spatie\QueryBuilder\AllowedFilter;
use Illuminate\Database\Eloquent\Builder;
use Pterodactyl\Http\Requests\Api\Client\ClientApiRequest;
use Pterodactyl\Transformers\Api\Client\ActivityLogTransformer;

class ActivityLogController extends ClientApiController
{
    /**
     * Returns a paginated set of the user's activity logs.
     */
    public function __invoke(ClientApiRequest $request): array
    {
        $userMorph = (new User())->getMorphClass();

        $activity = QueryBuilder::for($request->user()->activity())
            ->with('actor')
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
            ])
            ->allowedSorts(['timestamp'])
            ->whereNotIn('activity_logs.event', ActivityLog::DISABLED_EVENTS)
            ->paginate(min($request->query('per_page', 25), 100))
            ->appends($request->query());

        return $this->fractal->collection($activity)
            ->transformWith($this->getTransformer(ActivityLogTransformer::class))
            ->toArray();
    }
}
