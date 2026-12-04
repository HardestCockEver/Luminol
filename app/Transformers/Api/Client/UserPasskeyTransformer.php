<?php

namespace Pterodactyl\Transformers\Api\Client;

use Pterodactyl\Models\UserPasskey;

class UserPasskeyTransformer extends BaseClientTransformer
{
    public function getResourceName(): string
    {
        return UserPasskey::RESOURCE_NAME;
    }

    /**
     * Returns a user's passkey in an API response format.
     */
    public function transform(UserPasskey $model): array
    {
        return [
            'id' => $model->id,
            'name' => $model->name,
            'credential_id' => $model->credential_id,
            'transports' => $model->transports ?? [],
            'backup_eligible' => (bool) $model->backup_eligible,
            'backup_state' => (bool) $model->backup_state,
            'created_at' => $model->created_at->toAtomString(),
            'last_used_at' => $model->last_used_at?->toAtomString(),
        ];
    }
}
