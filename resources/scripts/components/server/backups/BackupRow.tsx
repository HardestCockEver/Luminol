import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Archive, Lock } from 'lucide';
import { format, formatDistanceToNow, formatDistanceToNowStrict } from 'date-fns';
import styled, { css, keyframes } from 'styled-components/macro';
import Spinner from '@/components/elements/Spinner';
import { bytesToString } from '@/lib/formatters';
import Can from '@/components/elements/Can';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import BackupContextMenu from '@/components/server/backups/BackupContextMenu';
import GreyRowBox from '@/components/elements/GreyRowBox';
import getServerBackups from '@/api/swr/getServerBackups';
import getServerSystemBackups from '@/api/swr/getServerSystemBackups';
import PixelWipeOverlay from '@/components/server/files/PixelWipeOverlay';
import { ServerBackup } from '@/api/server/types';
import { SocketEvent } from '@/components/server/events';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

interface Props {
    backup: ServerBackup;
    className?: string;
}

const COMPLETE_SWEEP_MS = 820;

const oceanBorderPulse = keyframes`
    0% {
        box-shadow: inset 0 0 0 1px rgba(56, 189, 248, 0.52);
    }
    100% {
        box-shadow: inset 0 0 0 1px rgba(56, 189, 248, 0);
    }
`;

const BackupCard = styled(GreyRowBox)<{ $completing: boolean }>`
    position: relative;

    & > *:not(canvas) {
        position: relative;
        z-index: 1;
    }

    ${(props) =>
        props.$completing &&
        css`
            animation: ${oceanBorderPulse} ${COMPLETE_SWEEP_MS}ms ease-out forwards;
        `}

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const SystemRow = styled.div<{ $completing: boolean }>`
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 38px;
    padding: 4px 8px 4px 12px;
    background: var(--luminol-surface, #171717);
    border: 1px solid var(--luminol-border-subtle, #252525);
    border-radius: 7px;
    overflow: hidden;
    transition: border-color 140ms ease, background-color 140ms ease;

    &:hover {
        background: var(--luminol-hover, #1b1b1b);
        border-color: var(--luminol-border, #2f2f2f);
    }

    & > *:not(canvas) {
        position: relative;
        z-index: 1;
    }

    ${(props) =>
        props.$completing &&
        css`
            animation: ${oceanBorderPulse} ${COMPLETE_SWEEP_MS}ms ease-out forwards;
        `}

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const SystemLeft = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
`;

const SystemDot = styled.span`
    width: 6px;
    height: 6px;
    flex: none;
    border-radius: 999px;
    background: var(--luminol-text-muted, #525252);
`;

const SystemStamp = styled.span`
    color: var(--luminol-text, #d4d4d4);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
`;

const SystemMeta = styled.span`
    color: var(--luminol-text-muted, #737373);
    font-size: 12px;
    line-height: 16px;
    white-space: nowrap;
`;

const SystemAge = styled(SystemMeta)`
    @media (max-width: 400px) {
        display: none;
    }
`;

const SystemRight = styled.div`
    display: flex;
    align-items: center;
    gap: 6px;
    flex: none;
`;

const IconBox = styled.div<{ $locked?: boolean }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    margin-right: 12px;
    flex: none;
    border-radius: 8px;
    background: ${(props) => (props.$locked ? 'rgba(245, 158, 11, 0.14)' : 'var(--luminol-hover, #242424)')};
    color: ${(props) => (props.$locked ? '#d97706' : 'var(--luminol-text-muted, #a3a3a3)')};
`;

const Badge = styled.span<{ $tone: 'danger' | 'pending' }>`
    display: inline-flex;
    align-items: center;
    padding: 1px 6px;
    border-radius: 5px;
    font-size: 10px;
    font-weight: 600;
    line-height: 15px;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    background: ${(props) =>
        props.$tone === 'danger' ? 'var(--luminol-danger-bg, rgba(239, 68, 68, 0.16))' : 'rgba(245, 158, 11, 0.15)'};
    color: ${(props) => (props.$tone === 'danger' ? 'var(--luminol-danger-text, #fca5a5)' : '#d97706')};
`;

export default ({ backup, className }: Props) => {
    const { mutate: mutateUserBackups } = getServerBackups();
    const { mutate: mutateSystemBackups } = getServerSystemBackups();

    const [completeFlash, setCompleteFlash] = useState(false);
    const wasPendingRef = useRef(backup.completedAt === null);
    const hasPlayedRef = useRef(false);

    const triggerCompletionSweep = useCallback(() => {
        if (hasPlayedRef.current) return;
        hasPlayedRef.current = true;
        setCompleteFlash(true);
    }, []);

    useEffect(() => {
        if (wasPendingRef.current && backup.completedAt !== null) {
            wasPendingRef.current = false;
            if (backup.isSuccessful) {
                triggerCompletionSweep();
            }
        } else if (backup.completedAt === null) {
            wasPendingRef.current = true;
            hasPlayedRef.current = false;
        }
    }, [backup.completedAt, backup.isSuccessful, triggerCompletionSweep]);

    useEffect(() => {
        if (!completeFlash) return undefined;
        const timer = window.setTimeout(() => setCompleteFlash(false), COMPLETE_SWEEP_MS + 40);
        return () => window.clearTimeout(timer);
    }, [completeFlash]);

    useWebsocketEvent(`${SocketEvent.BACKUP_COMPLETED}:${backup.uuid}` as SocketEvent, (data) => {
        try {
            const parsed = JSON.parse(data);
            const succeeded = Boolean(parsed.is_successful ?? true);
            const patch = (b: ServerBackup): ServerBackup =>
                b.uuid !== backup.uuid
                    ? b
                    : {
                          ...b,
                          isSuccessful: succeeded,
                          checksum: `${parsed.checksum_type || ''}:${parsed.checksum || ''}`,
                          bytes: parsed.file_size || 0,
                          completedAt: new Date(),
                      };

            wasPendingRef.current = false;
            if (succeeded) {
                triggerCompletionSweep();
            }

            if (backup.isSystem) {
                mutateSystemBackups((prev) => (prev ? { ...prev, items: prev.items.map(patch) } : prev), false);
            } else {
                mutateUserBackups((prev) => (prev ? { ...prev, items: prev.items.map(patch) } : prev), false);
            }
        } catch (e) {
            console.warn(e);
        }
    });

    if (backup.isSystem) {
        return (
            <SystemRow $completing={completeFlash} className={className}>
                {completeFlash && <PixelWipeOverlay variant={'blue'} durationMs={COMPLETE_SWEEP_MS} />}
                <SystemLeft>
                    {backup.completedAt === null ? (
                        <Spinner size={'small'} />
                    ) : backup.isLocked ? (
                        <LuminolIcon
                            icon={Lock}
                            size={13}
                            reducedMotion={'always'}
                            style={{ color: '#fbbf24', flex: 'none' }}
                        />
                    ) : (
                        <SystemDot />
                    )}
                    <SystemStamp title={format(backup.createdAt, 'ddd, MMMM do, yyyy HH:mm:ss')}>
                        {format(backup.createdAt, 'dd/MM/yyyy · HH:mm')}
                    </SystemStamp>
                    {backup.completedAt === null ? (
                        <Badge $tone={'pending'}>Running</Badge>
                    ) : !backup.isSuccessful ? (
                        <Badge $tone={'danger'}>Failed</Badge>
                    ) : (
                        <SystemMeta>{bytesToString(backup.bytes)}</SystemMeta>
                    )}
                </SystemLeft>
                <SystemRight>
                    <SystemAge>{formatDistanceToNowStrict(backup.createdAt, { addSuffix: true })}</SystemAge>
                    <Can action={['backup.download', 'backup.restore', 'backup.delete']} matchAny>
                        {!backup.completedAt ? <div className={'w-8 h-8'} /> : <BackupContextMenu backup={backup} />}
                    </Can>
                </SystemRight>
            </SystemRow>
        );
    }

    return (
        <BackupCard
            $completing={completeFlash}
            className={`flex-wrap md:flex-nowrap items-center ${className || ''}`.trim()}
        >
            {completeFlash && <PixelWipeOverlay variant={'blue'} durationMs={COMPLETE_SWEEP_MS} />}
            <div className={'flex items-center truncate w-full md:flex-1 min-w-0'}>
                <IconBox $locked={backup.isLocked}>
                    {backup.completedAt !== null ? (
                        backup.isLocked ? (
                            <LuminolIcon icon={Lock} size={15} reducedMotion={'always'} />
                        ) : (
                            <LuminolIcon icon={Archive} size={15} reducedMotion={'always'} />
                        )
                    ) : (
                        <Spinner size={'small'} />
                    )}
                </IconBox>
                <div className={'flex flex-col truncate min-w-0 flex-1'}>
                    <div className={'flex items-center gap-2 text-sm mb-0.5 min-w-0'}>
                        {backup.completedAt === null && <Badge $tone={'pending'}>In Progress</Badge>}
                        {backup.completedAt !== null && !backup.isSuccessful && <Badge $tone={'danger'}>Failed</Badge>}
                        <p className={'font-medium text-neutral-100 truncate'}>{backup.name}</p>
                        {backup.completedAt !== null && backup.isSuccessful && (
                            <span className={'ml-0.5 text-neutral-400 text-xs whitespace-nowrap hidden sm:inline'}>
                                {bytesToString(backup.bytes)}
                            </span>
                        )}
                    </div>
                    <p className={'text-xs text-neutral-400 font-mono truncate'}>
                        {backup.completedAt === null ? 'Generating server backup archive...' : backup.checksum || '—'}
                    </p>
                </div>
            </div>
            <div className={'flex-1 md:flex-none md:w-44 mt-3 md:mt-0 md:ml-6 md:text-right'}>
                <p
                    title={format(backup.createdAt, 'ddd, MMMM do, yyyy HH:mm:ss')}
                    className={'text-xs text-neutral-200'}
                >
                    {formatDistanceToNow(backup.createdAt, { includeSeconds: true, addSuffix: true })}
                </p>
                <p className={'text-[10px] text-neutral-500 uppercase tracking-wider mt-0.5'}>Created</p>
            </div>
            <Can action={['backup.download', 'backup.restore', 'backup.delete']} matchAny>
                <div className={'mt-3 md:mt-0 ml-4'}>
                    {!backup.completedAt ? <div className={'w-8 h-8'} /> : <BackupContextMenu backup={backup} />}
                </div>
            </Can>
        </BackupCard>
    );
};
