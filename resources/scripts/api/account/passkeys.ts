import useSWR, { ConfigInterface } from 'swr';
import http, { FractalResponseList } from '@/api/http';
import { Passkey, Transformers } from '@definitions/user';
import { AxiosError } from 'axios';
import { useUserSWRKey } from '@/plugins/useSWRKey';
import { RegistrationCredentialJSON, ServerRegistrationOptions } from '@/lib/webauthn';

const usePasskeys = (config?: ConfigInterface<Passkey[], AxiosError>) => {
    const key = useUserSWRKey(['account', 'passkeys']);

    return useSWR(
        key,
        async () => {
            const { data } = await http.get('/api/client/account/passkeys');

            return (data as FractalResponseList).data.map((datum: any) => Transformers.toPasskey(datum.attributes));
        },
        { revalidateOnMount: false, ...(config || {}) }
    );
};

const getPasskeyRegistrationOptions = async (password: string): Promise<ServerRegistrationOptions> => {
    const { data } = await http.post('/api/client/account/passkeys/options', { password });

    return data.data as ServerRegistrationOptions;
};

const createPasskey = async (
    name: string,
    password: string,
    credential: RegistrationCredentialJSON
): Promise<Passkey> => {
    const { data } = await http.post('/api/client/account/passkeys', {
        name,
        password,
        credential,
    });

    return Transformers.toPasskey(data.attributes);
};

const deletePasskey = async (id: number, password: string): Promise<void> => {
    await http.post('/api/client/account/passkeys/remove', { id, password });
};

export { usePasskeys, getPasskeyRegistrationOptions, createPasskey, deletePasskey };
