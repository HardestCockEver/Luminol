import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide';
import styled from 'styled-components/macro';
import getServerSystemBackups from '@/api/swr/getServerSystemBackups';
import createSystemBackup from '@/api/server/backups/createSystemBackup';
import BackupRow from '@/components/server/backups/BackupRow';
import Spinner from '@/components/elements/Spinner';
import { Button } from '@/components/elements/button/index';
import { ServerContext } from '@/state/server';
import useFlash from '@/plugins/useFlash';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

const COOLDOWN_MS = 30 * 60 * 1000;

const SectionWrap = styled.section`
    margin-top: 22px;
    padding-top: 16px;
    border-top: 1px solid var(--luminol-border-subtle, #262626);
`;

const HeaderRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;

    h3 {
        margin: 0;
        color: var(--luminol-text, #ededed);
        font-size: 14px;
        font-weight: 600;
        line-height: 20px;
        white-space: nowrap;
    }
`;

const EmptyBox = styled.div`
    padding: 18px 14px;
    text-align: center;
    background: var(--luminol-surface, #171717);
    border: 1px dashed var(--luminol-border, #2a2a2a);
    border-radius: 8px;
    color: var(--luminol-text-muted, #8a8a8a);
    font-size: 13px;
`;

const formatCooldown = (totalSeconds: number): string => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const SystemBackupsSection: React.FC = () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { data, isValidating, mutate } = getServerSystemBackups();
    const { clearFlashes, clearAndAddHttpError } = useFlash();
    const [triggering, setTriggering] = useState(false);
    const [localCooldownUntil, setLocalCooldownUntil] = useState<number>(0);
    const [nowMs, setNowMs] = useState<number>(() => Date.now());

    const serverCooldownMs = data?.meta.cooldownUntil ? data.meta.cooldownUntil.getTime() : 0;
    const effectiveCooldownUntil = Math.max(serverCooldownMs, localCooldownUntil);
    const cooldownSeconds = Math.max(0, Math.ceil((effectiveCooldownUntil - nowMs) / 1000));

    useEffect(() => {
        if (effectiveCooldownUntil <= Date.now()) return undefined;

        setNowMs(Date.now());
        const timer = window.setInterval(() => {
            const current = Date.now();
            setNowMs(current);
            if (current >= effectiveCooldownUntil) {
                window.clearInterval(timer);
            }
        }, 1000);

        return () => window.clearInterval(timer);
    }, [effectiveCooldownUntil]);

    const hasInProgress = Boolean(data?.items.some((b) => b.completedAt === null));

    const onTriggerSnapshot = () => {
        if (cooldownSeconds > 0 || hasInProgress || triggering) return;

        setTriggering(true);
        clearFlashes('backups');

        createSystemBackup(uuid)
            .then((created) => {
                const nextUnlock = Date.now() + COOLDOWN_MS;
                setLocalCooldownUntil(nextUnlock);
                setNowMs(Date.now());
                return mutate(
                    (prev) =>
                        prev
                            ? {
                                  ...prev,
                                  items: [created, ...prev.items],
                                  meta: { ...prev.meta, cooldownUntil: new Date(nextUnlock) },
                              }
                            : prev,
                    false
                );
            })
            .catch((error) => clearAndAddHttpError({ key: 'backups', error }))
            .finally(() => setTriggering(false));
    };

    return (
        <SectionWrap>
            <HeaderRow>
                <h3>System Backups</h3>
                {data?.meta.canTrigger && (
                    <Button.Text
                        type={'button'}
                        size={Button.Sizes.Small}
                        disabled={triggering || hasInProgress || cooldownSeconds > 0}
                        onClick={onTriggerSnapshot}
                    >
                        <LuminolIcon icon={RefreshCw} size={13} reducedMotion={'always'} className={'mr-1.5'} />
                        {hasInProgress
                            ? 'Snapshot Running…'
                            : triggering
                            ? 'Starting…'
                            : cooldownSeconds > 0
                            ? `Snapshot Now (${formatCooldown(cooldownSeconds)})`
                            : 'Snapshot Now'}
                    </Button.Text>
                )}
            </HeaderRow>

            {!data && isValidating ? (
                <Spinner size={'base'} centered />
            ) : !data || data.items.length === 0 ? (
                <EmptyBox>
                    No system snapshots recorded yet — the automated scheduler will generate the first snapshot
                    automatically.
                </EmptyBox>
            ) : (
                <div className={'space-y-1.5'}>
                    {data.items.map((backup) => (
                        <BackupRow key={backup.uuid} backup={backup} />
                    ))}
                </div>
            )}
        </SectionWrap>
    );
};

export default SystemBackupsSection;
