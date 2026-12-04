<?php

namespace Pterodactyl\Http\Controllers\Auth;

use Carbon\CarbonImmutable;
use Illuminate\Support\Str;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Pterodactyl\Facades\Activity;
use Pterodactyl\Exceptions\DisplayException;
use Pterodactyl\Services\Auth\WebAuthnService;
use Illuminate\Contracts\Validation\Factory as ValidationFactory;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

class PasskeyLoginController extends AbstractLoginController
{
    public function __construct(
        private WebAuthnService $webAuthn,
        private ValidationFactory $validation,
    ) {
        parent::__construct();
    }

    /**
     * Generate WebAuthn assertion options for passkey sign-in.
     */
    public function options(Request $request): JsonResponse
    {
        if ($this->hasTooManyLoginAttempts($request)) {
            $this->fireLockoutEvent($request);
            $this->sendLockoutResponse($request);
        }

        return new JsonResponse([
            'data' => $this->webAuthn->generateAuthenticationOptions($request),
        ]);
    }

    /**
     * Verify a WebAuthn assertion and sign in the matching account.
     *
     * @throws DisplayException
     * @throws \Illuminate\Validation\ValidationException
     */
    public function login(Request $request): JsonResponse
    {
        if ($this->hasTooManyLoginAttempts($request)) {
            $this->fireLockoutEvent($request);
            $this->sendLockoutResponse($request);
        }

        $data = $this->validation->make($request->all(), [
            'credential' => ['required', 'array'],
        ])->validate();

        try {
            $result = $this->webAuthn->verifyAssertion($request, $data['credential']);
        } catch (BadRequestHttpException $exception) {
            $this->incrementLoginAttempts($request);
            $this->fireFailedLoginEvent();

            throw new DisplayException('Unable to sign in with that passkey. Please try again or use your password.');
        }

        $user = $result['user'];
        $passkey = $result['passkey'];

        Activity::event('auth:passkey')
            ->withRequestMetadata()
            ->subject($user)
            ->property('passkey', $passkey->name)
            ->log();

        // If TOTP 2FA is enabled AND the authenticator did not perform user verification
        // (e.g. a security key tap without PIN/biometrics), require the 2FA checkpoint.
        if ($user->use_totp && !$result['user_verified']) {
            Activity::event('auth:checkpoint')->withRequestMetadata()->subject($user)->log();

            $request->session()->put('auth_confirmation_token', [
                'user_id' => $user->id,
                'token_value' => $token = Str::random(64),
                'expires_at' => CarbonImmutable::now()->addMinutes(5),
            ]);

            return new JsonResponse([
                'data' => [
                    'complete' => false,
                    'confirmation_token' => $token,
                ],
            ]);
        }

        return $this->sendLoginResponse($user, $request);
    }
}
