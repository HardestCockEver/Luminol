import { useEffect, useRef } from 'react';
import { Actions, useStoreActions } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import { ServerContext } from '@/state/server';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import { SocketEvent } from '@/components/server/events';
import { bytesToString, mbToBytes } from '@/lib/formatters';

const WARN_RATIO = 0.85;
const CRIT_RATIO = 0.95;
const RESET_RATIO = 0.78;
const COOLDOWN_MS = 45000;
const FLASH_KEY = 'server:memory-alert';

const MemoryAlertListener = () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data?.uuid);
    const serverName = ServerContext.useStoreState((state) => state.server.data?.name || 'Server');
    const memoryLimitMb = ServerContext.useStoreState((state) => state.server.data?.limits.memory || 0);
    const status = ServerContext.useStoreState((state) => state.status.value);

    const addFlash = useStoreActions((actions: Actions<ApplicationStore>) => actions.flashes.addFlash);
    const clearFlashes = useStoreActions((actions: Actions<ApplicationStore>) => actions.flashes.clearFlashes);

    const alertedLevelRef = useRef<0 | 1 | 2>(0);
    const highStreakRef = useRef<number>(0);
    const critStreakRef = useRef<number>(0);
    const lastAlertAtRef = useRef<number>(0);

    useEffect(() => {
        alertedLevelRef.current = 0;
        highStreakRef.current = 0;
        critStreakRef.current = 0;
        lastAlertAtRef.current = 0;

        return () => {
            clearFlashes(FLASH_KEY);
        };
    }, [uuid, clearFlashes]);

    useEffect(() => {
        if (status === 'offline') {
            alertedLevelRef.current = 0;
            highStreakRef.current = 0;
            critStreakRef.current = 0;
            clearFlashes(FLASH_KEY);
        }
    }, [status, clearFlashes]);

    useWebsocketEvent(SocketEvent.STATS, (data: string) => {
        if (!memoryLimitMb || memoryLimitMb <= 0 || status === 'offline') {
            return;
        }

        let parsed: { memory_bytes?: number } = {};
        try {
            parsed = JSON.parse(data);
        } catch {
            return;
        }

        const memBytes = Number(parsed.memory_bytes || 0);
        if (!Number.isFinite(memBytes) || memBytes <= 0) {
            return;
        }

        const limitBytes = mbToBytes(memoryLimitMb);
        if (limitBytes <= 0) return;

        const ratio = memBytes / limitBytes;
        const pct = Math.min(100, Math.round(ratio * 100));
        const now = Date.now();

        if (ratio < RESET_RATIO) {
            highStreakRef.current = 0;
            critStreakRef.current = 0;
            alertedLevelRef.current = 0;
            return;
        }

        if (ratio >= CRIT_RATIO) {
            critStreakRef.current += 1;
            highStreakRef.current += 1;

            if (
                critStreakRef.current >= 2 &&
                alertedLevelRef.current < 2 &&
                (alertedLevelRef.current === 1 || now - lastAlertAtRef.current >= COOLDOWN_MS)
            ) {
                alertedLevelRef.current = 2;
                lastAlertAtRef.current = now;
                clearFlashes(FLASH_KEY);
                addFlash({
                    key: FLASH_KEY,
                    type: 'error',
                    title: `Critical Memory Usage (${pct}%)`,
                    message: `${bytesToString(memBytes)} / ${bytesToString(limitBytes)} used on ${serverName} — approaching OOM limit.`,
                });
            }
            return;
        }

        critStreakRef.current = 0;

        if (ratio >= WARN_RATIO) {
            highStreakRef.current += 1;

            if (
                highStreakRef.current >= 2 &&
                alertedLevelRef.current === 0 &&
                now - lastAlertAtRef.current >= COOLDOWN_MS
            ) {
                alertedLevelRef.current = 1;
                lastAlertAtRef.current = now;
                clearFlashes(FLASH_KEY);
                addFlash({
                    key: FLASH_KEY,
                    type: 'warning',
                    title: `High Memory Usage (${pct}%)`,
                    message: `${bytesToString(memBytes)} / ${bytesToString(limitBytes)} used on ${serverName}.`,
                });
            }
        } else {
            highStreakRef.current = 0;
        }
    });

    return null;
};

export default MemoryAlertListener;
