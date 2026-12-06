import React, { memo, useState } from 'react';
import styled, { keyframes } from 'styled-components/macro';
import { Clock, Globe } from 'lucide';
import { ServerContext } from '@/state/server';
import Can from '@/components/elements/Can';
import ServerContentBlock from '@/components/elements/ServerContentBlock';
import isEqual from 'react-fast-compare';
import Spinner from '@/components/elements/Spinner';
import Features from '@feature/Features';
import Console from '@/components/server/console/Console';
import StatGraphs from '@/components/server/console/StatGraphs';
import PowerButtons from '@/components/server/console/PowerButtons';
import ServerDetailsBlock from '@/components/server/console/ServerDetailsBlock';
import { Alert } from '@/components/elements/alert';
import { ip } from '@/lib/formatters';
import { capitalize } from '@/lib/strings';
import { CopyToast, useSensitiveIpController } from '@/components/elements/SensitiveIp';
import UptimeDuration from '@/components/server/UptimeDuration';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import { SocketEvent } from '@/components/server/events';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

export type PowerAction = 'start' | 'stop' | 'restart' | 'kill';

const sectionIn = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 8px, 0);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0);
    }
`;

const CommandHeaderCard = styled.section`
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px 16px;
    padding: 14px 16px;
    margin-bottom: 12px;
    border-radius: 12px;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    animation: ${sectionIn} 360ms cubic-bezier(0.22, 1, 0.36, 1) both;

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const IdentityStack = styled.div`
    flex: 1 1 260px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
`;

const TitleLine = styled.div`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    min-width: 0;
`;

const ServerHeading = styled.h1`
    margin: 0;
    color: var(--luminol-text, #f0f0f0);
    font-size: 17px;
    font-weight: 600;
    line-height: 24px;
    letter-spacing: -0.02em;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const StatusBadge = styled.span<{ $state: string | null }>`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 22px;
    padding: 0 8px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1;
    transition: background-color 220ms ease, color 220ms ease;
    background: ${(p) =>
        p.$state === 'running'
            ? 'rgba(34, 197, 94, 0.14)'
            : p.$state === null
            ? 'var(--luminol-hover, #262626)'
            : p.$state === 'starting' || p.$state === 'stopping'
            ? 'rgba(245, 158, 11, 0.14)'
            : 'rgba(239, 68, 68, 0.12)'};
    color: ${(p) =>
        p.$state === 'running'
            ? '#4ade80'
            : p.$state === null
            ? 'var(--luminol-text-muted, #949494)'
            : p.$state === 'starting' || p.$state === 'stopping'
            ? '#fbbf24'
            : '#f87171'};

    html[data-luminol-mode='light'] && {
        color: ${(p) =>
            p.$state === 'running'
                ? '#15803d'
                : p.$state === null
                ? '#71717a'
                : p.$state === 'starting' || p.$state === 'stopping'
                ? '#b45309'
                : '#dc2626'};
    }
`;

const StatusDot = styled.span<{ $state: string | null }>`
    width: 6.5px;
    height: 6.5px;
    border-radius: 999px;
    transition: background-color 220ms ease;
    background: ${(p) =>
        p.$state === 'running'
            ? '#22c55e'
            : p.$state === null
            ? '#737373'
            : p.$state === 'starting' || p.$state === 'stopping'
            ? '#f59e0b'
            : '#ef4444'};
`;

const MetaPillsRow = styled.div`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 10px;
`;

const MetaChip = styled.div<{ $interactive?: boolean }>`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 24px;
    padding: 0 8px;
    border-radius: 6px;
    background: var(--luminol-hover, #252525);
    color: var(--luminol-text-secondary, #b0b0b0);
    font-size: 12px;
    line-height: 16px;
    cursor: ${(p) => (p.$interactive ? 'pointer' : 'default')};
    user-select: none;
    transition: background-color 140ms ease, color 140ms ease;

    svg {
        flex: none;
        color: var(--luminol-text-muted, #858585);
    }

    &:hover {
        color: ${(p) => (p.$interactive ? 'var(--luminol-text, #f0f0f0)' : 'var(--luminol-text-secondary, #b0b0b0)')};
    }
`;

const MonoIpSpan = styled.span<{ $revealed: boolean; $copied: boolean }>`
    display: inline-block;
    padding: 2px 5px;
    margin: -2px -3px;
    font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: 11.5px;
    filter: ${(p) => (p.$revealed ? 'blur(0px)' : 'blur(3.6px)')};
    text-shadow: ${(p) => (p.$revealed ? '0 0 0px transparent' : '0 0 6px currentColor')};
    opacity: ${(p) => (p.$revealed ? 1 : 0.72)};
    color: ${(p) => (p.$copied ? 'var(--luminol-primary-light)' : 'inherit')};
    transition: filter 220ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease, color 160ms ease, text-shadow 220ms ease;
`;

const DescriptionText = styled.p`
    margin: 0;
    color: var(--luminol-text-muted, #8e8e8e);
    font-size: 12.5px;
    line-height: 18px;
    display: -webkit-box;
    -webkit-line-clamp: 1;
    -webkit-box-orient: vertical;
    overflow: hidden;
`;

const ControlsSlot = styled.div`
    flex: none;

    @media (max-width: 520px) {
        width: 100%;

        & > div {
            width: 100%;
        }
    }
`;

const ConsoleSection = styled.div`
    margin-bottom: 12px;
    animation: ${sectionIn} 420ms cubic-bezier(0.22, 1, 0.36, 1) 130ms both;

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const ChartsGrid = styled.div`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;

    @media (min-width: 820px) {
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 12px;
    }
`;

const ServerConsoleContainer = () => {
    const name = ServerContext.useStoreState((state) => state.server.data!.name);
    const description = ServerContext.useStoreState((state) => state.server.data!.description);
    const status = ServerContext.useStoreState((state) => state.status.value);
    const isInstalling = ServerContext.useStoreState((state) => state.server.isInstalling);
    const isTransferring = ServerContext.useStoreState((state) => state.server.data!.isTransferring);
    const eggFeatures = ServerContext.useStoreState((state) => state.server.data!.eggFeatures, isEqual);
    const isNodeUnderMaintenance = ServerContext.useStoreState((state) => state.server.data!.isNodeUnderMaintenance);

    const [uptimeMs, setUptimeMs] = useState(0);

    const allocation = ServerContext.useStoreState((state) => {
        const match = state.server.data!.allocations.find((a) => a.isDefault);
        return !match ? 'n/a' : `${match.alias || ip(match.ip)}:${match.port}`;
    });

    const addressPrivacy = useSensitiveIpController(allocation);

    useWebsocketEvent(SocketEvent.STATS, (data) => {
        try {
            const parsed = JSON.parse(data);
            setUptimeMs(parsed.uptime || 0);
        } catch {
            // Ignore malformed frame.
        }
    });

    const statusLabel = status ? capitalize(status) : 'Connecting…';

    return (
        <ServerContentBlock title={'Console'}>
            <CopyToast
                visible={addressPrivacy.copied}
                seq={addressPrivacy.copySeq}
                message={`Copied "${addressPrivacy.targetCopy}" to clipboard.`}
            />
            {(isNodeUnderMaintenance || isInstalling || isTransferring) && (
                <Alert type={'warning'} className={'mb-3'}>
                    {isNodeUnderMaintenance
                        ? 'The node of this server is currently under maintenance and all actions are unavailable.'
                        : isInstalling
                        ? 'This server is currently running its installation process and most actions are unavailable.'
                        : 'This server is currently being transferred to another node and all actions are unavailable.'}
                </Alert>
            )}

            <CommandHeaderCard>
                <IdentityStack>
                    <TitleLine>
                        <ServerHeading title={name}>{name}</ServerHeading>
                        <StatusBadge $state={status}>
                            <StatusDot $state={status} />
                            <span>{statusLabel}</span>
                        </StatusBadge>
                    </TitleLine>
                    {description ? <DescriptionText title={description}>{description}</DescriptionText> : null}
                    <MetaPillsRow>
                        <MetaChip
                            $interactive={allocation !== 'n/a'}
                            onClick={allocation !== 'n/a' ? (e) => addressPrivacy.trigger(e) : undefined}
                            title={
                                allocation === 'n/a'
                                    ? undefined
                                    : !addressPrivacy.revealed
                                    ? 'Click to reveal IP'
                                    : 'Click to copy, double-click to hide'
                            }
                        >
                            <LuminolIcon icon={Globe} size={12.5} reducedMotion={'always'} />
                            {allocation === 'n/a' ? (
                                <span>n/a</span>
                            ) : (
                                <MonoIpSpan $revealed={addressPrivacy.revealed} $copied={addressPrivacy.copied}>
                                    {addressPrivacy.displayValue}
                                </MonoIpSpan>
                            )}
                        </MetaChip>
                        {status !== 'offline' && status !== null && uptimeMs > 0 && (
                            <MetaChip>
                                <LuminolIcon icon={Clock} size={12.5} reducedMotion={'always'} />
                                <UptimeDuration uptime={uptimeMs / 1000} />
                            </MetaChip>
                        )}
                    </MetaPillsRow>
                </IdentityStack>

                <ControlsSlot>
                    <Can action={['control.start', 'control.stop', 'control.restart']} matchAny>
                        <PowerButtons />
                    </Can>
                </ControlsSlot>
            </CommandHeaderCard>

            <ServerDetailsBlock />

            <ConsoleSection>
                <Spinner.Suspense>
                    <Console />
                </Spinner.Suspense>
            </ConsoleSection>

            <ChartsGrid>
                <Spinner.Suspense>
                    <StatGraphs />
                </Spinner.Suspense>
            </ChartsGrid>

            <Features enabled={eggFeatures} />
        </ServerContentBlock>
    );
};

export default memo(ServerConsoleContainer, isEqual);
