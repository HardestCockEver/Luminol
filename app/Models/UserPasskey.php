<?php

namespace Pterodactyl\Models;

use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * \Pterodactyl\Models\UserPasskey.
 *
 * @property int $id
 * @property int $user_id
 * @property string $name
 * @property string $credential_id
 * @property string $public_key
 * @property int $algorithm
 * @property int $sign_count
 * @property array<int, string>|null $transports
 * @property string|null $aaguid
 * @property bool $backup_eligible
 * @property bool $backup_state
 * @property \Illuminate\Support\Carbon|null $last_used_at
 * @property \Illuminate\Support\Carbon|null $created_at
 * @property \Illuminate\Support\Carbon|null $updated_at
 * @property User $user
 */
class UserPasskey extends Model
{
    public const RESOURCE_NAME = 'passkey';

    protected $table = 'user_passkeys';

    protected $fillable = [
        'name',
        'credential_id',
        'public_key',
        'algorithm',
        'sign_count',
        'transports',
        'aaguid',
        'backup_eligible',
        'backup_state',
        'last_used_at',
    ];

    protected $hidden = [
        'public_key',
    ];

    protected $casts = [
        'user_id' => 'integer',
        'algorithm' => 'integer',
        'sign_count' => 'integer',
        'transports' => 'array',
        'backup_eligible' => 'boolean',
        'backup_state' => 'boolean',
        'last_used_at' => 'datetime',
    ];

    public static array $validationRules = [
        'name' => ['required', 'string', 'max:191'],
        'credential_id' => ['required', 'string', 'max:512', 'unique:user_passkeys,credential_id'],
        'public_key' => ['required', 'string'],
        'algorithm' => ['required', 'integer'],
        'sign_count' => ['integer', 'min:0'],
        'transports' => ['nullable', 'array'],
        'aaguid' => ['nullable', 'string', 'max:36'],
        'backup_eligible' => ['boolean'],
        'backup_state' => ['boolean'],
    ];

    public function getRouteKeyName(): string
    {
        return 'id';
    }

    /**
     * @return \Illuminate\Database\Eloquent\Relations\BelongsTo<\Pterodactyl\Models\User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
