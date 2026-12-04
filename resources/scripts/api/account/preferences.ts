import http from '@/api/http';
import type { LuminolPreferencesState } from '@/components/luminol/LuminolPreferences';

export const saveAccountPreferences = async (preferences: LuminolPreferencesState): Promise<void> => {
    await http.put('/api/client/account/preferences', preferences);
};

export const resetAccountPreferences = async (): Promise<void> => {
    await http.put('/api/client/account/preferences', { reset: true });
};
