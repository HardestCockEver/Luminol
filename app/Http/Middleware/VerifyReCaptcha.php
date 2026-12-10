<?php

namespace Pterodactyl\Http\Middleware;

use GuzzleHttp\Client;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Pterodactyl\Events\Auth\FailedCaptcha;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Contracts\Events\Dispatcher;
use Symfony\Component\HttpKernel\Exception\HttpException;

class VerifyReCaptcha
{
    /**
     * VerifyReCaptcha constructor.
     */
    public function __construct(private Dispatcher $dispatcher, private Repository $config)
    {
    }

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, \Closure $next): mixed
    {
        if (!$this->config->get('recaptcha.enabled')) {
            return $next($request);
        }

        $rawProvider = (string) $this->config->get('recaptcha.provider', 'recaptcha');
        $provider = in_array($rawProvider, ['recaptcha', 'hcaptcha', 'turnstile'], true) ? $rawProvider : 'recaptcha';

        [$endpoint, $siteKey, $secretKey] = match ($provider) {
            'hcaptcha' => [
                (string) $this->config->get('recaptcha.hcaptcha.domain', 'https://api.hcaptcha.com/siteverify'),
                (string) ($this->config->get('recaptcha.hcaptcha.website_key') ?? ''),
                (string) ($this->config->get('recaptcha.hcaptcha.secret_key') ?? ''),
            ],
            'turnstile' => [
                (string) $this->config->get('recaptcha.turnstile.domain', 'https://challenges.cloudflare.com/turnstile/v0/siteverify'),
                (string) ($this->config->get('recaptcha.turnstile.website_key') ?? ''),
                (string) ($this->config->get('recaptcha.turnstile.secret_key') ?? ''),
            ],
            default => [
                (string) $this->config->get('recaptcha.domain', 'https://www.google.com/recaptcha/api/siteverify'),
                (string) ($this->config->get('recaptcha.website_key') ?? ''),
                (string) ($this->config->get('recaptcha.secret_key') ?? ''),
            ],
        };

        if ($siteKey === '' || $secretKey === '') {
            return $next($request);
        }

        $token = (string) (
            $request->input('captcha_token')
            ?: $request->input('g-recaptcha-response')
            ?: $request->input('cf-turnstile-response')
            ?: $request->input('h-captcha-response')
            ?: ''
        );

        $result = null;
        if ($token !== '') {
            $formParams = [
                'secret' => $secretKey,
                'response' => $token,
                'remoteip' => $request->ip(),
            ];

            if ($provider === 'hcaptcha') {
                $formParams['sitekey'] = $siteKey;
            }

            try {
                $client = new Client([
                    'timeout' => 10,
                    'connect_timeout' => 5,
                ]);
                $res = $client->post($endpoint, [
                    'form_params' => $formParams,
                ]);

                if ($res->getStatusCode() === 200) {
                    $result = json_decode((string) $res->getBody());

                    if (is_object($result) && !empty($result->success)) {
                        if ($this->isResponseVerified($result, $request, $provider)) {
                            return $next($request);
                        }
                    }
                }
            } catch (\Throwable $exception) {
                // Fall through to dispatch FailedCaptcha and reject the request.
            }
        }

        $this->dispatcher->dispatch(
            new FailedCaptcha(
                $request->ip(),
                is_object($result) ? ($result->hostname ?? null) : null
            )
        );

        throw new HttpException(Response::HTTP_BAD_REQUEST, 'Failed to validate CAPTCHA verification.');
    }

    /**
     * Determine if the response from the CAPTCHA provider was issued for this domain.
     */
    private function isResponseVerified(\stdClass $result, Request $request, string $provider): bool
    {
        if (!$this->config->get('recaptcha.verify_domain')) {
            return true;
        }

        if ($provider !== 'recaptcha') {
            if (empty($result->hostname)) {
                return true;
            }

            // Official Cloudflare Turnstile / hCaptcha dummy test keys return these hostnames.
            if (in_array($result->hostname, ['example.com', '10000000-ffff-ffff-ffff-000000000001', '127.0.0.1'], true)) {
                return true;
            }

            return $result->hostname === $request->getHost();
        }

        $url = parse_url($request->url());

        return ($result->hostname ?? null) === array_get($url, 'host');
    }
}
