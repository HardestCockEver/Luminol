<?php

namespace Pterodactyl\Services\Auth;

use Carbon\Carbon;
use Illuminate\Http\Request;
use Pterodactyl\Models\User;
use Pterodactyl\Models\UserPasskey;
use Illuminate\Support\Facades\Cache;
use Symfony\Component\HttpKernel\Exception\BadRequestHttpException;

class WebAuthnService
{
    public const ALG_ES256 = -7;
    public const ALG_EDDSA = -8;
    public const ALG_RS256 = -257;

    private const CHALLENGE_TTL_SECONDS = 300;
    private const SESSION_CHALLENGE_KEY = 'webauthn_challenges';
    private const MAX_SESSION_CHALLENGES = 10;

    private const ALLOWED_TRANSPORTS = [
        'ble',
        'cable',
        'hybrid',
        'internal',
        'nfc',
        'smart-card',
        'usb',
    ];

    /**
     * Build PublicKeyCredentialCreationOptions for registering a new passkey.
     */
    public function generateRegistrationOptions(User $user, Request $request): array
    {
        $rpId = $this->resolveRpId($request);
        $challenge = self::base64UrlEncode(random_bytes(32));

        $this->storeChallenge($request, $challenge, [
            'purpose' => 'register',
            'user_id' => $user->id,
            'rp_id' => $rpId,
            'origins' => $this->resolveExpectedOrigins($request),
            'expires_at' => time() + self::CHALLENGE_TTL_SECONDS,
        ]);

        $excludeCredentials = $user->passkeys()
            ->get(['credential_id', 'transports'])
            ->map(function (UserPasskey $passkey) {
                $descriptor = [
                    'type' => 'public-key',
                    'id' => $passkey->credential_id,
                ];

                if (!empty($passkey->transports)) {
                    $descriptor['transports'] = array_values($passkey->transports);
                }

                return $descriptor;
            })
            ->values()
            ->all();

        return [
            'rp' => [
                'name' => (string) config('app.name', 'Luminol'),
                'id' => $rpId,
            ],
            'user' => [
                'id' => self::base64UrlEncode($user->uuid),
                'name' => $user->email,
                'displayName' => $user->username,
            ],
            'challenge' => $challenge,
            'pubKeyCredParams' => [
                ['type' => 'public-key', 'alg' => self::ALG_ES256],
                ['type' => 'public-key', 'alg' => self::ALG_EDDSA],
                ['type' => 'public-key', 'alg' => self::ALG_RS256],
            ],
            'timeout' => 60000,
            'attestation' => 'none',
            'authenticatorSelection' => [
                'residentKey' => 'preferred',
                'requireResidentKey' => false,
                'userVerification' => 'preferred',
            ],
            'excludeCredentials' => $excludeCredentials,
        ];
    }

    /**
     * Verify an attestation response from navigator.credentials.create().
     *
     * @return array{
     *     credential_id: string,
     *     public_key: string,
     *     algorithm: int,
     *     sign_count: int,
     *     transports: array<int, string>,
     *     aaguid: string|null,
     *     backup_eligible: bool,
     *     backup_state: bool
     * }
     */
    public function verifyRegistration(User $user, Request $request, array $credential): array
    {
        if (($credential['type'] ?? '') !== 'public-key') {
            throw new BadRequestHttpException('Invalid WebAuthn credential type.');
        }

        $rawId = self::base64UrlDecode((string) ($credential['rawId'] ?? $credential['id'] ?? ''));
        if ($rawId === '' || strlen($rawId) > 384) {
            throw new BadRequestHttpException('Invalid WebAuthn credential identifier.');
        }

        $encodedCredentialId = self::base64UrlEncode($rawId);
        if (isset($credential['id']) && !hash_equals($encodedCredentialId, (string) $credential['id'])) {
            throw new BadRequestHttpException('Credential ID mismatch.');
        }

        $response = $credential['response'] ?? null;
        if (!is_array($response)) {
            throw new BadRequestHttpException('Missing WebAuthn attestation response.');
        }

        $clientDataRaw = self::base64UrlDecode((string) ($response['clientDataJSON'] ?? ''));
        $attestationRaw = self::base64UrlDecode((string) ($response['attestationObject'] ?? ''));

        $challengeMeta = $this->verifyClientData($request, $clientDataRaw, 'webauthn.create', 'register', $user->id);

        $offset = 0;
        $attestation = $this->decodeCborItem($attestationRaw, $offset);
        if (!is_array($attestation) || !isset($attestation['authData']) || !is_string($attestation['authData'])) {
            throw new BadRequestHttpException('Malformed WebAuthn attestation object.');
        }

        $authData = $attestation['authData'];
        if (strlen($authData) < 55) {
            throw new BadRequestHttpException('Authenticator data is truncated.');
        }

        $parsedAuth = $this->parseAuthenticatorData($authData, $challengeMeta['rp_id'], true);

        if (!hash_equals($rawId, $parsedAuth['credential_id'])) {
            throw new BadRequestHttpException('Attested credential ID does not match rawId.');
        }

        if (UserPasskey::query()->where('credential_id', $encodedCredentialId)->exists()) {
            throw new BadRequestHttpException('This passkey is already registered.');
        }

        $transports = [];
        if (isset($response['transports']) && is_array($response['transports'])) {
            foreach ($response['transports'] as $transport) {
                if (is_string($transport) && in_array($transport, self::ALLOWED_TRANSPORTS, true)) {
                    $transports[] = $transport;
                }
            }
            $transports = array_values(array_unique($transports));
        }

        return [
            'credential_id' => $encodedCredentialId,
            'public_key' => $parsedAuth['public_key'],
            'algorithm' => $parsedAuth['algorithm'],
            'sign_count' => $parsedAuth['sign_count'],
            'transports' => $transports,
            'aaguid' => $parsedAuth['aaguid'],
            'backup_eligible' => $parsedAuth['backup_eligible'],
            'backup_state' => $parsedAuth['backup_state'],
        ];
    }

    /**
     * Build PublicKeyCredentialRequestOptions for signing in with a passkey.
     */
    public function generateAuthenticationOptions(Request $request): array
    {
        $rpId = $this->resolveRpId($request);
        $challenge = self::base64UrlEncode(random_bytes(32));

        $this->storeChallenge($request, $challenge, [
            'purpose' => 'authenticate',
            'user_id' => null,
            'rp_id' => $rpId,
            'origins' => $this->resolveExpectedOrigins($request),
            'expires_at' => time() + self::CHALLENGE_TTL_SECONDS,
        ]);

        return [
            'challenge' => $challenge,
            'rpId' => $rpId,
            'timeout' => 60000,
            'userVerification' => 'preferred',
            'allowCredentials' => [],
        ];
    }

    /**
     * Verify an assertion response from navigator.credentials.get().
     *
     * @return array{user: User, passkey: UserPasskey, user_verified: bool}
     */
    public function verifyAssertion(Request $request, array $credential): array
    {
        if (($credential['type'] ?? '') !== 'public-key') {
            throw new BadRequestHttpException('Invalid WebAuthn credential type.');
        }

        $rawId = self::base64UrlDecode((string) ($credential['rawId'] ?? $credential['id'] ?? ''));
        if ($rawId === '' || strlen($rawId) > 384) {
            throw new BadRequestHttpException('Invalid WebAuthn credential identifier.');
        }

        $encodedCredentialId = self::base64UrlEncode($rawId);
        if (isset($credential['id']) && !hash_equals($encodedCredentialId, (string) $credential['id'])) {
            throw new BadRequestHttpException('Credential ID mismatch.');
        }

        $response = $credential['response'] ?? null;
        if (!is_array($response)) {
            throw new BadRequestHttpException('Missing WebAuthn assertion response.');
        }

        $clientDataRaw = self::base64UrlDecode((string) ($response['clientDataJSON'] ?? ''));
        $authDataRaw = self::base64UrlDecode((string) ($response['authenticatorData'] ?? ''));
        $signatureRaw = self::base64UrlDecode((string) ($response['signature'] ?? ''));

        if ($signatureRaw === '') {
            throw new BadRequestHttpException('Missing WebAuthn assertion signature.');
        }

        $challengeMeta = $this->verifyClientData($request, $clientDataRaw, 'webauthn.get', 'authenticate', null);

        /** @var UserPasskey|null $passkey */
        $passkey = UserPasskey::query()
            ->with('user')
            ->where('credential_id', $encodedCredentialId)
            ->first();

        if (!$passkey || !$passkey->user) {
            throw new BadRequestHttpException('Passkey verification failed.');
        }

        if (!empty($response['userHandle'])) {
            $userHandleRaw = self::base64UrlDecode((string) $response['userHandle']);
            if ($userHandleRaw !== '' && !hash_equals($passkey->user->uuid, $userHandleRaw)) {
                throw new BadRequestHttpException('Passkey user handle mismatch.');
            }
        }

        $parsedAuth = $this->parseAuthenticatorData($authDataRaw, $challengeMeta['rp_id'], false);

        $signedPayload = $authDataRaw . hash('sha256', $clientDataRaw, true);
        if (!$this->verifySignature($signedPayload, $signatureRaw, $passkey->public_key, $passkey->algorithm)) {
            throw new BadRequestHttpException('Invalid passkey cryptographic signature.');
        }

        if ($passkey->sign_count > 0 && $parsedAuth['sign_count'] <= $passkey->sign_count) {
            throw new BadRequestHttpException('Passkey signature counter check failed.');
        }

        $passkey->update([
            'sign_count' => max($passkey->sign_count, $parsedAuth['sign_count']),
            'backup_state' => $parsedAuth['backup_state'],
            'last_used_at' => Carbon::now(),
        ]);

        return [
            'user' => $passkey->user,
            'passkey' => $passkey,
            'user_verified' => $parsedAuth['user_verified'],
        ];
    }

    /**
     * Encode binary string into RFC 4648 base64url without padding.
     */
    public static function base64UrlEncode(string $bytes): string
    {
        return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '=');
    }

    /**
     * Decode an RFC 4648 base64url string into binary bytes.
     */
    public static function base64UrlDecode(string $encoded): string
    {
        $encoded = trim($encoded);
        if ($encoded === '') {
            return '';
        }

        if (!preg_match('/^[A-Za-z0-9_-]+$/', $encoded)) {
            throw new BadRequestHttpException('Malformed base64url data.');
        }

        $remainder = strlen($encoded) % 4;
        if ($remainder === 1) {
            throw new BadRequestHttpException('Malformed base64url length.');
        }
        if ($remainder > 0) {
            $encoded .= str_repeat('=', 4 - $remainder);
        }

        $decoded = base64_decode(strtr($encoded, '-_', '+/'), true);
        if ($decoded === false) {
            throw new BadRequestHttpException('Failed to decode base64url payload.');
        }

        return $decoded;
    }

    /**
     * Resolve effective Relying Party ID (hostname without port).
     */
    protected function resolveRpId(Request $request): string
    {
        $configured = config('pterodactyl.auth.webauthn.rp_id');
        if (is_string($configured) && $configured !== '') {
            return strtolower($configured);
        }

        $host = $request->getHost();
        if ($host !== '') {
            return strtolower($host);
        }

        $appHost = parse_url((string) config('app.url'), PHP_URL_HOST);

        return strtolower(is_string($appHost) && $appHost !== '' ? $appHost : 'localhost');
    }

    /**
     * Resolve allowed WebAuthn origins for the request.
     *
     * @return array<int, string>
     */
    protected function resolveExpectedOrigins(Request $request): array
    {
        $origins = [];
        $requestOrigin = $request->getSchemeAndHttpHost();
        if ($requestOrigin !== '') {
            $origins[] = rtrim($requestOrigin, '/');
        }

        $appUrl = (string) config('app.url');
        if ($appUrl !== '') {
            $parts = parse_url($appUrl);
            if (is_array($parts) && isset($parts['scheme'], $parts['host'])) {
                $port = isset($parts['port']) ? ':' . $parts['port'] : '';
                $appOrigin = strtolower($parts['scheme']) . '://' . strtolower($parts['host']) . $port;
                if (strtolower($parts['host']) === $this->resolveRpId($request)) {
                    $origins[] = $appOrigin;
                }
            }
        }

        return array_values(array_unique($origins));
    }

    /**
     * Store a single-use challenge in session (with cache fallback for stateless contexts).
     */
    protected function storeChallenge(Request $request, string $challenge, array $metadata): void
    {
        if ($request->hasSession()) {
            $now = time();
            $challenges = $request->session()->get(self::SESSION_CHALLENGE_KEY, []);
            if (!is_array($challenges)) {
                $challenges = [];
            }

            foreach ($challenges as $key => $item) {
                if (!is_array($item) || ($item['expires_at'] ?? 0) < $now) {
                    unset($challenges[$key]);
                }
            }

            $challenges[$challenge] = $metadata;
            if (count($challenges) > self::MAX_SESSION_CHALLENGES) {
                $challenges = array_slice($challenges, -self::MAX_SESSION_CHALLENGES, null, true);
            }

            $request->session()->put(self::SESSION_CHALLENGE_KEY, $challenges);

            return;
        }

        Cache::put($this->cacheKey($challenge), $metadata, self::CHALLENGE_TTL_SECONDS);
    }

    /**
     * Atomically consume and validate a stored challenge.
     */
    protected function consumeChallenge(Request $request, string $challenge, string $purpose, ?int $userId): array
    {
        $metadata = null;

        if ($request->hasSession()) {
            $challenges = $request->session()->get(self::SESSION_CHALLENGE_KEY, []);
            if (is_array($challenges) && isset($challenges[$challenge]) && is_array($challenges[$challenge])) {
                $metadata = $challenges[$challenge];
                unset($challenges[$challenge]);
                $request->session()->put(self::SESSION_CHALLENGE_KEY, $challenges);
            }
        } else {
            $pulled = Cache::pull($this->cacheKey($challenge));
            if (is_array($pulled)) {
                $metadata = $pulled;
            }
        }

        if (!$metadata) {
            throw new BadRequestHttpException('The passkey challenge has expired or was already used. Please try again.');
        }

        if (($metadata['expires_at'] ?? 0) < time()) {
            throw new BadRequestHttpException('The passkey challenge has expired. Please try again.');
        }

        if (($metadata['purpose'] ?? '') !== $purpose) {
            throw new BadRequestHttpException('Invalid passkey challenge purpose.');
        }

        if ($userId !== null && (int) ($metadata['user_id'] ?? 0) !== $userId) {
            throw new BadRequestHttpException('Passkey challenge user mismatch.');
        }

        return $metadata;
    }

    private function cacheKey(string $challenge): string
    {
        return 'webauthn:challenge:' . hash('sha256', $challenge);
    }

    /**
     * Validate clientDataJSON against expected type, challenge, and origin.
     */
    protected function verifyClientData(
        Request $request,
        string $clientDataRaw,
        string $expectedType,
        string $purpose,
        ?int $userId,
    ): array {
        $clientData = json_decode($clientDataRaw, true);
        if (!is_array($clientData)) {
            throw new BadRequestHttpException('Invalid WebAuthn clientDataJSON.');
        }

        if (($clientData['type'] ?? '') !== $expectedType) {
            throw new BadRequestHttpException('Unexpected WebAuthn ceremony type.');
        }

        $challenge = (string) ($clientData['challenge'] ?? '');
        if ($challenge === '') {
            throw new BadRequestHttpException('Missing WebAuthn challenge.');
        }

        $metadata = $this->consumeChallenge($request, $challenge, $purpose, $userId);

        $origin = rtrim((string) ($clientData['origin'] ?? ''), '/');
        $allowedOrigins = $metadata['origins'] ?? [];
        if ($origin === '' || !in_array($origin, $allowedOrigins, true)) {
            throw new BadRequestHttpException('WebAuthn origin mismatch.');
        }

        if (($clientData['crossOrigin'] ?? false) === true) {
            throw new BadRequestHttpException('Cross-origin WebAuthn ceremonies are not permitted.');
        }

        return $metadata;
    }

    /**
     * Parse and validate WebAuthn authenticatorData structure.
     */
    protected function parseAuthenticatorData(string $authData, string $rpId, bool $requireAttestedData): array
    {
        if (strlen($authData) < 37) {
            throw new BadRequestHttpException('Authenticator data is too short.');
        }

        $rpIdHash = substr($authData, 0, 32);
        $expectedRpIdHash = hash('sha256', $rpId, true);
        if (!hash_equals($expectedRpIdHash, $rpIdHash)) {
            throw new BadRequestHttpException('WebAuthn RP ID hash mismatch.');
        }

        $flags = ord($authData[32]);
        $userPresent = ($flags & 0x01) !== 0;
        $userVerified = ($flags & 0x04) !== 0;
        $backupEligible = ($flags & 0x08) !== 0;
        $backupState = ($flags & 0x10) !== 0;
        $attestedDataIncluded = ($flags & 0x40) !== 0;

        if (!$userPresent) {
            throw new BadRequestHttpException('User presence flag was not asserted by authenticator.');
        }

        if (!$backupEligible && $backupState) {
            throw new BadRequestHttpException('Invalid authenticator backup state flags.');
        }

        $signCount = unpack('N', substr($authData, 33, 4))[1];

        $result = [
            'user_present' => $userPresent,
            'user_verified' => $userVerified,
            'backup_eligible' => $backupEligible,
            'backup_state' => $backupState,
            'sign_count' => $signCount,
        ];

        if (!$requireAttestedData) {
            return $result;
        }

        if (!$attestedDataIncluded || strlen($authData) < 55) {
            throw new BadRequestHttpException('Attested credential data is missing.');
        }

        $aaguidBytes = substr($authData, 37, 16);
        $credIdLen = unpack('n', substr($authData, 53, 2))[1];

        if ($credIdLen < 1 || $credIdLen > 384 || strlen($authData) < 55 + $credIdLen + 1) {
            throw new BadRequestHttpException('Invalid attested credential ID length.');
        }

        $credentialId = substr($authData, 55, $credIdLen);
        $coseOffset = 55 + $credIdLen;
        $coseKey = $this->decodeCborItem($authData, $coseOffset);

        if (!is_array($coseKey)) {
            throw new BadRequestHttpException('Invalid COSE public key structure.');
        }

        [$publicKey, $algorithm] = $this->convertCoseKeyToPublicKey($coseKey);

        $result['aaguid'] = $this->formatUuid($aaguidBytes);
        $result['credential_id'] = $credentialId;
        $result['public_key'] = $publicKey;
        $result['algorithm'] = $algorithm;

        return $result;
    }

    /**
     * Convert a decoded COSE_Key map into a verifiable public key representation.
     *
     * @return array{0: string, 1: int}
     */
    protected function convertCoseKeyToPublicKey(array $coseKey): array
    {
        $kty = $coseKey[1] ?? null;
        $alg = $coseKey[3] ?? null;

        // EC2: ES256 (P-256 + SHA-256)
        if ($kty === 2 && $alg === self::ALG_ES256) {
            $crv = $coseKey[-1] ?? null;
            $x = $coseKey[-2] ?? null;
            $y = $coseKey[-3] ?? null;

            if ($crv !== 1 || !is_string($x) || !is_string($y) || strlen($x) !== 32 || strlen($y) !== 32) {
                throw new BadRequestHttpException('Invalid ES256 COSE public key parameters.');
            }

            $algId = self::asn1Sequence(
                "\x06\x07\x2a\x86\x48\xce\x3d\x02\x01" . // id-ecPublicKey (1.2.840.10045.2.1)
                "\x06\x08\x2a\x86\x48\xce\x3d\x03\x01\x07" // prime256v1 (1.2.840.10045.3.1.7)
            );
            $spkiDer = self::asn1Sequence($algId . self::asn1BitString("\x04" . $x . $y));
            $pem = self::derToPem($spkiDer);

            if (openssl_pkey_get_public($pem) === false) {
                throw new BadRequestHttpException('Failed to parse ES256 public key.');
            }

            return [$pem, self::ALG_ES256];
        }

        // OKP: EdDSA (Ed25519)
        if ($kty === 1 && $alg === self::ALG_EDDSA) {
            $crv = $coseKey[-1] ?? null;
            $x = $coseKey[-2] ?? null;

            if ($crv !== 6 || !is_string($x) || strlen($x) !== SODIUM_CRYPTO_SIGN_PUBLICKEYBYTES) {
                throw new BadRequestHttpException('Invalid Ed25519 COSE public key parameters.');
            }

            return ['ed25519:' . base64_encode($x), self::ALG_EDDSA];
        }

        // RSA: RS256 (RSASSA-PKCS1-v1_5 + SHA-256)
        if ($kty === 3 && $alg === self::ALG_RS256) {
            $n = $coseKey[-1] ?? null;
            $e = $coseKey[-2] ?? null;

            if (!is_string($n) || !is_string($e) || strlen($n) < 256 || strlen($e) < 1 || strlen($e) > 8) {
                throw new BadRequestHttpException('Invalid RS256 COSE public key parameters.');
            }

            $rsaPubKey = self::asn1Sequence(self::asn1Integer($n) . self::asn1Integer($e));
            $algId = "\x30\x0d\x06\x09\x2a\x86\x48\x86\xf7\x0d\x01\x01\x01\x05\x00";
            $spkiDer = self::asn1Sequence($algId . self::asn1BitString($rsaPubKey));
            $pem = self::derToPem($spkiDer);

            if (openssl_pkey_get_public($pem) === false) {
                throw new BadRequestHttpException('Failed to parse RS256 public key.');
            }

            return [$pem, self::ALG_RS256];
        }

        throw new BadRequestHttpException('Unsupported COSE public key algorithm.');
    }

    /**
     * Verify a WebAuthn assertion signature over authenticatorData || SHA-256(clientDataJSON).
     */
    protected function verifySignature(string $payload, string $signature, string $storedPublicKey, int $algorithm): bool
    {
        if ($algorithm === self::ALG_EDDSA) {
            if (!str_starts_with($storedPublicKey, 'ed25519:')) {
                return false;
            }
            $rawPubKey = base64_decode(substr($storedPublicKey, 8), true);
            if ($rawPubKey === false || strlen($rawPubKey) !== SODIUM_CRYPTO_SIGN_PUBLICKEYBYTES) {
                return false;
            }
            if (strlen($signature) !== SODIUM_CRYPTO_SIGN_BYTES) {
                return false;
            }

            return sodium_crypto_sign_verify_detached($signature, $payload, $rawPubKey);
        }

        if ($algorithm === self::ALG_ES256 || $algorithm === self::ALG_RS256) {
            $key = openssl_pkey_get_public($storedPublicKey);
            if ($key === false) {
                return false;
            }

            return openssl_verify($payload, $signature, $key, OPENSSL_ALGO_SHA256) === 1;
        }

        return false;
    }

    /**
     * Minimal RFC 8949 CBOR decoder for CTAP2 / WebAuthn structures.
     */
    protected function decodeCborItem(string $bytes, int &$offset, int $depth = 0): mixed
    {
        if ($depth > 16) {
            throw new BadRequestHttpException('CBOR nesting depth exceeded.');
        }

        if ($offset >= strlen($bytes)) {
            throw new BadRequestHttpException('Unexpected end of CBOR stream.');
        }

        $initial = ord($bytes[$offset++]);
        $major = $initial >> 5;
        $additional = $initial & 0x1f;

        if ($major === 7) {
            return match ($additional) {
                20 => false,
                21 => true,
                22, 23 => null,
                24 => $this->readBytes($bytes, $offset, 1),
                25 => $this->skipBytes($bytes, $offset, 2),
                26 => unpack('G', $this->readBytes($bytes, $offset, 4))[1],
                27 => unpack('E', $this->readBytes($bytes, $offset, 8))[1],
                default => throw new BadRequestHttpException('Unsupported CBOR simple value.'),
            };
        }

        $argument = $this->readCborArgument($bytes, $offset, $additional);

        return match ($major) {
            0 => $argument,
            1 => -1 - $argument,
            2, 3 => $this->readBytes($bytes, $offset, $argument),
            4 => $this->decodeCborArray($bytes, $offset, $argument, $depth + 1),
            5 => $this->decodeCborMap($bytes, $offset, $argument, $depth + 1),
            6 => $this->decodeCborItem($bytes, $offset, $depth + 1),
            default => throw new BadRequestHttpException('Invalid CBOR major type.'),
        };
    }

    private function readCborArgument(string $bytes, int &$offset, int $additional): int
    {
        if ($additional < 24) {
            return $additional;
        }

        return match ($additional) {
            24 => ord($this->readBytes($bytes, $offset, 1)),
            25 => unpack('n', $this->readBytes($bytes, $offset, 2))[1],
            26 => unpack('N', $this->readBytes($bytes, $offset, 4))[1],
            27 => unpack('J', $this->readBytes($bytes, $offset, 8))[1],
            default => throw new BadRequestHttpException('Indefinite or reserved CBOR length is not supported.'),
        };
    }

    private function decodeCborArray(string $bytes, int &$offset, int $count, int $depth): array
    {
        if ($count > 1024) {
            throw new BadRequestHttpException('CBOR array exceeds maximum allowed size.');
        }

        $items = [];
        for ($i = 0; $i < $count; ++$i) {
            $items[] = $this->decodeCborItem($bytes, $offset, $depth);
        }

        return $items;
    }

    private function decodeCborMap(string $bytes, int &$offset, int $count, int $depth): array
    {
        if ($count > 1024) {
            throw new BadRequestHttpException('CBOR map exceeds maximum allowed size.');
        }

        $map = [];
        for ($i = 0; $i < $count; ++$i) {
            $key = $this->decodeCborItem($bytes, $offset, $depth);
            if (!is_int($key) && !is_string($key)) {
                throw new BadRequestHttpException('Unsupported CBOR map key type.');
            }
            $map[$key] = $this->decodeCborItem($bytes, $offset, $depth);
        }

        return $map;
    }

    private function readBytes(string $bytes, int &$offset, int $length): string
    {
        if ($length < 0 || $offset + $length > strlen($bytes)) {
            throw new BadRequestHttpException('CBOR payload truncated.');
        }

        $slice = substr($bytes, $offset, $length);
        $offset += $length;

        return $slice;
    }

    private function skipBytes(string $bytes, int &$offset, int $length): null
    {
        $this->readBytes($bytes, $offset, $length);

        return null;
    }

    private function formatUuid(string $bytes): string
    {
        $hex = bin2hex($bytes);

        return sprintf(
            '%s-%s-%s-%s-%s',
            substr($hex, 0, 8),
            substr($hex, 8, 4),
            substr($hex, 12, 4),
            substr($hex, 16, 4),
            substr($hex, 20, 12)
        );
    }

    private static function asn1Length(int $length): string
    {
        if ($length < 0x80) {
            return chr($length);
        }

        $bytes = '';
        $temp = $length;
        while ($temp > 0) {
            $bytes = chr($temp & 0xff) . $bytes;
            $temp >>= 8;
        }

        return chr(0x80 | strlen($bytes)) . $bytes;
    }

    private static function asn1Sequence(string $contents): string
    {
        return "\x30" . self::asn1Length(strlen($contents)) . $contents;
    }

    private static function asn1BitString(string $bytes): string
    {
        return "\x03" . self::asn1Length(strlen($bytes) + 1) . "\x00" . $bytes;
    }

    private static function asn1Integer(string $unsignedBytes): string
    {
        $trimmed = ltrim($unsignedBytes, "\x00");
        if ($trimmed === '') {
            $trimmed = "\x00";
        }

        if ((ord($trimmed[0]) & 0x80) !== 0) {
            $trimmed = "\x00" . $trimmed;
        }

        return "\x02" . self::asn1Length(strlen($trimmed)) . $trimmed;
    }

    private static function derToPem(string $der): string
    {
        return "-----BEGIN PUBLIC KEY-----\n"
            . chunk_split(base64_encode($der), 64, "\n")
            . '-----END PUBLIC KEY-----';
    }
}
