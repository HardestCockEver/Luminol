import http from '@/api/http';
import { LoginResponse } from '@/api/auth/login';
import { ServerAuthenticationOptions, startPasskeyAuthentication } from '@/lib/webauthn';

export default async (signal?: AbortSignal): Promise<LoginResponse> => {
    await http.get('/sanctum/csrf-cookie');

    const optionsResponse = await http.post('/auth/passkey/options');
    const options = optionsResponse.data?.data as ServerAuthenticationOptions | undefined;
    if (!options?.challenge) {
        throw new Error('Unable to initialize passkey authentication.');
    }

    const credential = await startPasskeyAuthentication(options, signal);
    const response = await http.post('/auth/passkey/login', { credential });

    if (!(response.data instanceof Object) || !response.data.data) {
        throw new Error('An error occurred while processing the passkey login request.');
    }

    return {
        complete: Boolean(response.data.data.complete),
        intended: response.data.data.intended || undefined,
        confirmationToken: response.data.data.confirmation_token || undefined,
    };
};
