<?php

namespace Pterodactyl\Services\Helpers;

use GuzzleHttp\Client;
use Carbon\CarbonImmutable;
use Illuminate\Support\Arr;
use Illuminate\Contracts\Cache\Repository as CacheRepository;

class SoftwareVersionService
{
    public const VERSION_CACHE_KEY = 'luminol:versioning_data:v1';
    public const DEFAULT_GITHUB_REPO = 'HardestCockEver/Luminol';

    private static array $result;

    /**
     * SoftwareVersionService constructor.
     */
    public function __construct(
        protected CacheRepository $cache,
        protected Client $client,
    ) {
        self::$result = $this->cacheVersionData();
    }

    /**
     * Get the GitHub repository slug for Luminol update checks.
     */
    public function getGithubRepo(): string
    {
        return (string) env('LUMINOL_GITHUB_REPO', self::DEFAULT_GITHUB_REPO);
    }

    /**
     * Get the GitHub repository URL for Luminol.
     */
    public function getGithubUrl(): string
    {
        return 'https://github.com/' . $this->getGithubRepo();
    }

    /**
     * Get the URL to the latest Luminol GitHub release page.
     */
    public function getReleaseUrl(): string
    {
        return Arr::get(self::$result, 'release_url') ?? ($this->getGithubUrl() . '/releases');
    }

    /**
     * Get the latest version of Luminol Panel from GitHub Releases.
     * Falls back to current app.version when no GitHub release has been published yet.
     */
    public function getPanel(): string
    {
        return (string) (Arr::get(self::$result, 'panel') ?: config('app.version', '0.1'));
    }

    /**
     * Get the latest version of the Wings daemon from upstream CDN.
     */
    public function getDaemon(): string
    {
        return Arr::get(self::$result, 'wings') ?? 'error';
    }

    /**
     * Get the URL to community / repository discussions.
     */
    public function getDiscord(): string
    {
        return $this->getGithubUrl() . '/issues';
    }

    /**
     * Get the URL for project repository.
     */
    public function getDonations(): string
    {
        return $this->getGithubUrl();
    }

    /**
     * Determine if the current version of Luminol Panel is up-to-date with GitHub Releases.
     */
    public function isLatestPanel(): bool
    {
        $current = ltrim((string) config('app.version', '0.1'), 'vV');
        if ($current === 'canary' || $current === 'dev') {
            return true;
        }

        $latest = ltrim($this->getPanel(), 'vV');
        if ($latest === '' || $latest === 'error') {
            return true;
        }

        return version_compare($current, $latest, '>=');
    }

    /**
     * Determine if a passed Wings daemon version string is the latest.
     */
    public function isLatestDaemon(string $version): bool
    {
        if ($version === 'develop') {
            return true;
        }

        return version_compare($version, $this->getDaemon()) >= 0;
    }

    /**
     * Cache both Luminol GitHub latest release info and Wings daemon version data.
     */
    protected function cacheVersionData(): array
    {
        $ttl = CarbonImmutable::now()->addMinutes((int) config('pterodactyl.cdn.cache_time', 60));

        return $this->cache->remember(self::VERSION_CACHE_KEY, $ttl, function () {
            $data = [
                'panel' => (string) config('app.version', '0.1'),
                'release_url' => $this->getGithubUrl() . '/releases',
            ];

            // 1. Check Luminol GitHub Releases for Panel updates.
            try {
                $ghResponse = $this->client->request(
                    'GET',
                    sprintf('https://api.github.com/repos/%s/releases/latest', $this->getGithubRepo()),
                    [
                        'timeout' => 4,
                        'connect_timeout' => 3,
                        'http_errors' => false,
                        'headers' => [
                            'Accept' => 'application/vnd.github+json',
                            'User-Agent' => 'Luminol-Panel/' . config('app.version', '0.1'),
                        ],
                    ]
                );

                if ($ghResponse->getStatusCode() === 200) {
                    $release = json_decode((string) $ghResponse->getBody(), true);
                    if (is_array($release) && !empty($release['tag_name'])) {
                        $data['panel'] = ltrim((string) $release['tag_name'], 'vV');
                        if (!empty($release['html_url'])) {
                            $data['release_url'] = (string) $release['html_url'];
                        }
                    }
                }
            } catch (\Throwable) {
                // Keep current app.version fallback if offline or rate-limited.
            }

            // 2. Keep Wings daemon version metadata from upstream CDN for Node compatibility checks.
            try {
                $cdnUrl = config('pterodactyl.cdn.url');
                if ($cdnUrl) {
                    $cdnResponse = $this->client->request('GET', $cdnUrl, [
                        'timeout' => 4,
                        'connect_timeout' => 3,
                        'http_errors' => false,
                    ]);
                    if ($cdnResponse->getStatusCode() === 200) {
                        $cdnJson = json_decode((string) $cdnResponse->getBody(), true);
                        if (is_array($cdnJson) && !empty($cdnJson['wings'])) {
                            $data['wings'] = $cdnJson['wings'];
                        }
                    }
                }
            } catch (\Throwable) {
                // Ignore CDN failure gracefully.
            }

            return $data;
        });
    }
}
