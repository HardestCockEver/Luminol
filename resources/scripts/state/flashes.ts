import { Action, action } from 'easy-peasy';
import { FlashMessageType } from '@/components/MessageBox';
import { httpErrorToHuman } from '@/api/http';

export interface FlashStore {
    items: FlashMessage[];
    addFlash: Action<FlashStore, FlashMessage>;
    addError: Action<FlashStore, { message: string; key?: string }>;
    clearAndAddHttpError: Action<FlashStore, { error?: Error | any | null; key?: string }>;
    clearFlashes: Action<FlashStore, string | void>;
    dismissFlash: Action<FlashStore, string>;
}

export interface FlashMessage {
    id?: string;
    key?: string;
    type: FlashMessageType;
    title?: string;
    message: string;
}

let flashCounter = 0;
const nextFlashId = (): string => `lm-flash-${Date.now()}-${++flashCounter}`;

const flashes: FlashStore = {
    items: [],

    addFlash: action((state, payload) => {
        const msg = payload.message || '';
        const existingIdx = state.items.findIndex(
            (item) => item.type === payload.type && item.message === msg && item.key === payload.key
        );
        if (existingIdx !== -1) {
            state.items.splice(existingIdx, 1);
        }
        state.items.push({
            ...payload,
            id: payload.id || nextFlashId(),
        });
    }),

    addError: action((state, payload) => {
        const msg = payload.message || '';
        const existingIdx = state.items.findIndex(
            (item) => item.type === 'error' && item.message === msg && item.key === payload.key
        );
        if (existingIdx !== -1) {
            state.items.splice(existingIdx, 1);
        }
        state.items.push({
            type: 'error',
            title: 'Error',
            ...payload,
            id: nextFlashId(),
        });
    }),

    clearAndAddHttpError: action((state, payload) => {
        if (!payload.error) {
            state.items = [];
        } else {
            console.error(payload.error);

            state.items = [
                {
                    id: nextFlashId(),
                    type: 'error',
                    title: 'Error',
                    key: payload.key,
                    message: httpErrorToHuman(payload.error),
                },
            ];
        }
    }),

    clearFlashes: action((state, payload) => {
        state.items = payload ? state.items.filter((flashes) => flashes.key !== payload) : [];
    }),

    dismissFlash: action((state, id) => {
        state.items = state.items.filter((item) => item.id !== id);
    }),
};

export default flashes;
