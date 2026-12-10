<?php

namespace Pterodactyl\Http\ViewComposers;

use Illuminate\View\View;
use Pterodactyl\Services\Helpers\AssetHashService;

class AssetComposer
{
    /**
     * AssetComposer constructor.
     */
    public function __construct(private AssetHashService $assetHashService)
    {
    }

    /**
     * Provide access to the asset service in the views.
     */
    public function compose(View $view): void
    {
        $rawProvider = (string) config('recaptcha.provider', 'recaptcha');
        $provider = in_array($rawProvider, ['recaptcha', 'hcaptcha', 'turnstile'], true) ? $rawProvider : 'recaptcha';

        [$siteKey, $secretKey] = match ($provider) {
            'hcaptcha' => [
                (string) (config('recaptcha.hcaptcha.website_key') ?? ''),
                (string) (config('recaptcha.hcaptcha.secret_key') ?? ''),
            ],
            'turnstile' => [
                (string) (config('recaptcha.turnstile.website_key') ?? ''),
                (string) (config('recaptcha.turnstile.secret_key') ?? ''),
            ],
            default => [
                (string) (config('recaptcha.website_key') ?? ''),
                (string) (config('recaptcha.secret_key') ?? ''),
            ],
        };

        $enabled = (bool) config('recaptcha.enabled', false) && $siteKey !== '' && $secretKey !== '';

        $view->with('asset', $this->assetHashService);
        $view->with('siteConfiguration', [
            'name' => config('app.name') ?? 'Luminol',
            'locale' => config('app.locale') ?? 'en',
            'recaptcha' => [
                'enabled' => $enabled,
                'provider' => $provider,
                'siteKey' => $siteKey,
            ],
        ]);
    }
}
