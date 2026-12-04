import http from '@/api/http';

export const uploadAccountAvatar = async (file: File): Promise<string | null> => {
    const form = new FormData();
    form.append('avatar', file);

    const { data } = await http.post<{ avatar_url: string | null }>('/api/client/account/avatar', form, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });

    return data.avatar_url ?? null;
};

export const deleteAccountAvatar = async (): Promise<void> => {
    await http.delete('/api/client/account/avatar');
};
