export interface ServerRegistrationOptions {
    rp: {
        name: string;
        id?: string;
    };
    user: {
        id: string;
        name: string;
        displayName: string;
    };
    challenge: string;
    pubKeyCredParams: PublicKeyCredentialParameters[];
    timeout?: number;
    attestation?: AttestationConveyancePreference;
    authenticatorSelection?: AuthenticatorSelectionCriteria;
    excludeCredentials?: Array<{
        type: PublicKeyCredentialType;
        id: string;
        transports?: AuthenticatorTransport[];
    }>;
}

export interface ServerAuthenticationOptions {
    challenge: string;
    rpId?: string;
    timeout?: number;
    userVerification?: UserVerificationRequirement;
    allowCredentials?: Array<{
        type: PublicKeyCredentialType;
        id: string;
        transports?: AuthenticatorTransport[];
    }>;
}

export interface RegistrationCredentialJSON {
    id: string;
    rawId: string;
    type: string;
    authenticatorAttachment?: string | null;
    response: {
        clientDataJSON: string;
        attestationObject: string;
        transports?: string[];
    };
}

export interface AuthenticationCredentialJSON {
    id: string;
    rawId: string;
    type: string;
    authenticatorAttachment?: string | null;
    response: {
        clientDataJSON: string;
        authenticatorData: string;
        signature: string;
        userHandle: string | null;
    };
}

export const isPasskeySupported = (): boolean =>
    typeof window !== 'undefined' &&
    Boolean(window.isSecureContext) &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    typeof navigator.credentials?.create === 'function' &&
    typeof navigator.credentials?.get === 'function';

export const base64UrlToBuffer = (value: string): ArrayBuffer => {
    const padding = '='.repeat((4 - (value.length % 4)) % 4);
    const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
    const binary = window.atob(base64);
    const bytes = new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }

    return bytes.buffer;
};

export const bufferToBase64Url = (buffer: ArrayBuffer): string => {
    const bytes = new Uint8Array(buffer);
    let binary = '';

    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }

    return window.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

export const suggestPasskeyName = (): string => {
    if (typeof navigator === 'undefined') return 'My Passkey';

    const ua = navigator.userAgent || '';
    if (/iPhone/i.test(ua)) return 'iPhone';
    if (/iPad/i.test(ua)) return 'iPad';
    if (/Macintosh|Mac OS X/i.test(ua)) return 'Mac';
    if (/Android/i.test(ua)) return 'Android Device';
    if (/Windows/i.test(ua)) return 'Windows Hello';
    if (/Linux/i.test(ua)) return 'Linux Passkey';

    return 'Passkey';
};

export const isWebAuthnCancelled = (error: unknown): boolean => {
    if (!error || typeof error !== 'object') return false;
    const name = (error as { name?: string }).name;

    return name === 'NotAllowedError' || name === 'AbortError';
};

export const webauthnErrorToHuman = (error: unknown): string => {
    if (error && typeof error === 'object') {
        const domError = error as { name?: string; message?: string };
        switch (domError.name) {
            case 'InvalidStateError':
                return 'This device or security key is already registered as a passkey on your account.';
            case 'SecurityError':
                return 'Passkeys require a secure HTTPS connection matching the Panel domain.';
            case 'NotSupportedError':
                return 'This authenticator or browser does not support passkeys.';
            case 'NotAllowedError':
                return 'The passkey prompt was cancelled or timed out.';
        }
    }

    return 'Unable to complete passkey verification. Please try again.';
};

export const startPasskeyRegistration = async (
    options: ServerRegistrationOptions
): Promise<RegistrationCredentialJSON> => {
    const publicKey: PublicKeyCredentialCreationOptions = {
        rp: options.rp,
        user: {
            id: base64UrlToBuffer(options.user.id),
            name: options.user.name,
            displayName: options.user.displayName,
        },
        challenge: base64UrlToBuffer(options.challenge),
        pubKeyCredParams: options.pubKeyCredParams,
        timeout: options.timeout ?? 60000,
        attestation: options.attestation ?? 'none',
        authenticatorSelection: options.authenticatorSelection,
        excludeCredentials: (options.excludeCredentials || []).map((item) => ({
            type: item.type,
            id: base64UrlToBuffer(item.id),
            transports: item.transports,
        })),
    };

    const credential = (await navigator.credentials.create({ publicKey })) as PublicKeyCredential | null;
    if (!credential) {
        throw new Error('No passkey credential was returned by the browser.');
    }

    const response = credential.response as AuthenticatorAttestationResponse & {
        getTransports?: () => string[];
    };
    const attachment = (credential as PublicKeyCredential & { authenticatorAttachment?: string | null })
        .authenticatorAttachment;

    return {
        id: credential.id,
        rawId: bufferToBase64Url(credential.rawId),
        type: credential.type,
        authenticatorAttachment: attachment || null,
        response: {
            clientDataJSON: bufferToBase64Url(response.clientDataJSON),
            attestationObject: bufferToBase64Url(response.attestationObject),
            transports: typeof response.getTransports === 'function' ? response.getTransports() : [],
        },
    };
};

export const startPasskeyAuthentication = async (
    options: ServerAuthenticationOptions,
    signal?: AbortSignal
): Promise<AuthenticationCredentialJSON> => {
    const publicKey: PublicKeyCredentialRequestOptions = {
        challenge: base64UrlToBuffer(options.challenge),
        rpId: options.rpId,
        timeout: options.timeout ?? 60000,
        userVerification: options.userVerification ?? 'preferred',
        allowCredentials: (options.allowCredentials || []).map((item) => ({
            type: item.type,
            id: base64UrlToBuffer(item.id),
            transports: item.transports,
        })),
    };

    const credential = (await navigator.credentials.get({ publicKey, signal })) as PublicKeyCredential | null;
    if (!credential) {
        throw new Error('No passkey assertion was returned by the browser.');
    }

    const response = credential.response as AuthenticatorAssertionResponse;
    const attachment = (credential as PublicKeyCredential & { authenticatorAttachment?: string | null })
        .authenticatorAttachment;

    return {
        id: credential.id,
        rawId: bufferToBase64Url(credential.rawId),
        type: credential.type,
        authenticatorAttachment: attachment || null,
        response: {
            clientDataJSON: bufferToBase64Url(response.clientDataJSON),
            authenticatorData: bufferToBase64Url(response.authenticatorData),
            signature: bufferToBase64Url(response.signature),
            userHandle: response.userHandle ? bufferToBase64Url(response.userHandle) : null,
        },
    };
};
