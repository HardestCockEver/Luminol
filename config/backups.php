<?php

use Pterodactyl\Models\Backup;

return [
    // The backup driver to use for this Panel instance. All client generated server backups
    // will be stored in this location by default. It is possible to change this once backups
    // have been made, without losing data.
    'default' => env('APP_BACKUP_DRIVER', Backup::ADAPTER_WINGS),

    // This value is used to determine the lifespan of UploadPart presigned urls that wings
    // uses to upload backups to S3 storage. Value is in minutes, so this would default to an hour.
    'presigned_url_lifespan' => (int) env('BACKUP_PRESIGNED_URL_LIFESPAN', 60),

    // This value defines the maximal size of a single part for the S3 multipart upload during backups
    // The maximal part size must be given in bytes. The default value is 5GB.
    'max_part_size' => env('BACKUP_MAX_PART_SIZE', 5 * 1024 * 1024 * 1024),

    // The time to wait before automatically failing a backup, time is in minutes and defaults
    // to 6 hours. To disable this feature, set the value to `0`.
    'prune_age' => env('BACKUP_PRUNE_AGE', 360),

    // Defines the backup creation throttle limits for users.
    'throttles' => [
        'limit' => env('BACKUP_THROTTLE_LIMIT', 2),
        'period' => env('BACKUP_THROTTLE_PERIOD', 600),
    ],

    // Automatic System Backups (every 5 hours to MinIO S3).
    'system_backup' => [
        'enabled' => (bool) env('SYSTEM_BACKUP_ENABLED', true),
        'interval_hours' => (int) env('SYSTEM_BACKUP_INTERVAL_HOURS', 5),
        'max_per_server' => (int) env('SYSTEM_BACKUP_MAX_PER_SERVER', 6),
    ],

    'disks' => [
        // There is no configuration for the local disk for Wings. That configuration
        // is determined by the Daemon configuration, and not the Panel.
        'wings' => [
            'adapter' => Backup::ADAPTER_WINGS,
        ],

        // Configuration for storing backups in Amazon S3.
        's3' => [
            'adapter' => Backup::ADAPTER_AWS_S3,

            'region' => env('AWS_DEFAULT_REGION'),
            'key' => env('AWS_ACCESS_KEY_ID'),
            'secret' => env('AWS_SECRET_ACCESS_KEY'),

            'bucket' => env('AWS_BACKUPS_BUCKET'),
            'prefix' => env('AWS_BACKUPS_BUCKET') ?? '',

            'endpoint' => env('AWS_ENDPOINT'),
            'use_path_style_endpoint' => env('AWS_USE_PATH_STYLE_ENDPOINT', false),
            'use_accelerate_endpoint' => env('AWS_BACKUPS_USE_ACCELERATE', false),

            'storage_class' => env('AWS_BACKUPS_STORAGE_CLASS'),
        ],

        // Dedicated MinIO S3 disk for automatic 5-hour System Backups.
        'system_s3' => [
            'adapter' => Backup::ADAPTER_AWS_S3,

            'region' => env('SYSTEM_BACKUP_S3_REGION', 'us-east-1'),
            'key' => env('SYSTEM_BACKUP_S3_KEY', 'rioeyudih'),
            'secret' => env('SYSTEM_BACKUP_S3_SECRET', 'RIOEYUDIH@3618@1304'),

            'bucket' => env('SYSTEM_BACKUP_S3_BUCKET', 'luminol-s3-sb'),
            'prefix' => env('SYSTEM_BACKUP_S3_PREFIX', 'system'),

            'endpoint' => env('SYSTEM_BACKUP_S3_ENDPOINT', 'http://14.225.7.155:3618'),
            'use_path_style_endpoint' => (bool) env('SYSTEM_BACKUP_S3_PATH_STYLE', true),
            'use_accelerate_endpoint' => false,
            'request_checksum_calculation' => 'when_required',
            'response_checksum_validation' => 'when_required',

            'storage_class' => null,
        ],
    ],
];
