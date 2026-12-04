import React, { useEffect, useMemo, useRef, useState } from 'react';
import styled, { css, keyframes } from 'styled-components/macro';
import { ArrowDown, ArrowDownUp, ArrowUp, Cpu, HardDrive, MemoryStick } from 'lucide';
import { bytesToString, mbToBytes } from '@/lib/formatters';
import { ServerContext } from '@/state/server';
import { SocketEvent, SocketRequest } from '@/components/server/events';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

type Stats = Record<'memory' | 'cpu' | 'disk' | 'uptime' | 'rx' | 'tx', number>;

const cardArrive = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 10px, 0);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0);
    }
`;

const shimmerSlide = keyframes`
    0% {
        transform: translate3d(-100%, 0, 0);
    }
    100% {
        transform: translate3d(180%, 0, 0);
    }
`;

const barReceiveSheen = keyframes`
    0% {
        opacity: 0.95;
        transform: translate3d(-100%, 0, 0);
    }
    100% {
        opacity: 0;
        transform: translate3d(140%, 0, 0);
    }
`;

const valuePopIn = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 4px, 0);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0);
    }
`;

const KpiGrid = styled.div`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-bottom: 12px;

    @media (min-width: 1120px) {
        grid-template-columns: repeat(4, minmax(0, 1fr));
        gap: 12px;
    }
`;

const KpiCard = styled.div<{ $delayMs: number }>`
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 10px;
    padding: 13px 14px;
    border-radius: 11px;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    min-width: 0;
    animation: ${cardArrive} 400ms cubic-bezier(0.22, 1, 0.36, 1) ${(p) => p.$delayMs}ms both;
    transition: border-color 150ms ease;

    &:hover {
        border-color: var(--luminol-border, #383838);
    }

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const CardTop = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 19px;
`;

const CardLabel = styled.span`
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--luminol-text-secondary, #a3a3a3);
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
    min-width: 0;

    svg {
        flex: none;
        color: var(--luminol-text-muted, #828282);
    }
`;

const PercentBadge = styled.span<{ $tone: 'normal' | 'warn' | 'danger' }>`
    display: inline-flex;
    align-items: center;
    height: 19px;
    padding: 0 6px;
    border-radius: 5px;
    font-size: 11px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    animation: ${valuePopIn} 280ms cubic-bezier(0.22, 1, 0.36, 1) both;
    background: ${(p) =>
        p.$tone === 'danger'
            ? 'rgba(239, 68, 68, 0.15)'
            : p.$tone === 'warn'
            ? 'rgba(245, 158, 11, 0.15)'
            : 'var(--luminol-hover, #262626)'};
    color: ${(p) =>
        p.$tone === 'danger' ? '#f87171' : p.$tone === 'warn' ? '#fbbf24' : 'var(--luminol-text-muted, #949494)'};
`;

const ValueRow = styled.div`
    display: flex;
    align-items: baseline;
    gap: 5px;
    min-height: 22px;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
`;

const PrimaryValue = styled.span<{ $muted?: boolean }>`
    color: ${(p) => (p.$muted ? 'var(--luminol-text-muted, #737373)' : 'var(--luminol-text, #f0f0f0)')};
    font-size: 16px;
    font-weight: 600;
    line-height: 22px;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;

    @media (max-width: 480px) {
        font-size: 14.5px;
    }
`;

const LimitSuffix = styled.span`
    color: var(--luminol-text-muted, #787878);
    font-size: 12px;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
`;

const ProgressTrack = styled.div`
    position: relative;
    width: 100%;
    height: 4px;
    border-radius: 999px;
    background: var(--luminol-hover, #282828);
    overflow: hidden;
`;

const BarSyncShimmer = styled.div`
    position: absolute;
    inset: 0;
    width: 55%;
    border-radius: 999px;
    background: linear-gradient(90deg, transparent, rgba(var(--luminol-primary-rgb), 0.45), transparent);
    animation: ${shimmerSlide} 1.2s ease-in-out infinite;
`;

const ProgressFill = styled.div<{ $ratio: number; $tone: 'normal' | 'warn' | 'danger'; $justArrived: boolean }>`
    position: relative;
    height: 100%;
    width: 100%;
    border-radius: 999px;
    overflow: hidden;
    transform-origin: 0% 50%;
    transform: scaleX(${(p) => Math.min(1, Math.max(0, p.$ratio)).toFixed(4)});
    background: ${(p) =>
        p.$tone === 'danger' ? '#ef4444' : p.$tone === 'warn' ? '#f59e0b' : 'var(--luminol-primary, #3399ff)'};
    transition: transform 620ms cubic-bezier(0.16, 1, 0.3, 1), background-color 240ms ease;
    will-change: transform;

    ${(p) =>
        p.$justArrived &&
        css`
            &::after {
                content: '';
                position: absolute;
                inset: 0;
                background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.65), transparent);
                animation: ${barReceiveSheen} 850ms cubic-bezier(0.16, 1, 0.3, 1) forwards;
            }
        `}
`;

const NetSplit = styled.div`
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 8px;
    padding-top: 2px;
`;

const NetCell = styled.div`
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
`;

const NetDirection = styled.span<{ $dir: 'in' | 'out' }>`
    display: inline-flex;
    align-items: center;
    gap: 3px;
    font-size: 10.5px;
    font-weight: 500;
    color: ${(p) => (p.$dir === 'in' ? '#38bdf8' : '#f59e0b')};
`;

const NetValue = styled.span<{ $muted?: boolean }>`
    color: ${(p) => (p.$muted ? 'var(--luminol-text-muted, #737373)' : 'var(--luminol-text, #f0f0f0)')};
    font-size: 13.5px;
    font-weight: 600;
    line-height: 18px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
`;

const resolveTone = (ratio: number): 'normal' | 'warn' | 'danger' => {
    if (ratio >= 0.9) return 'danger';
    if (ratio >= 0.8) return 'warn';
    return 'normal';
};

const ServerDetailsBlock = ({ className }: { className?: string }) => {
    const [stats, setStats] = useState<Stats>({ memory: 0, cpu: 0, disk: 0, uptime: 0, tx: 0, rx: 0 });
    const [hasData, setHasData] = useState(false);
    const [justArrived, setJustArrived] = useState(false);
    const arrivedOnceRef = useRef(false);

    const status = ServerContext.useStoreState((state) => state.status.value);
    const connected = ServerContext.useStoreState((state) => state.socket.connected);
    const instance = ServerContext.useStoreState((state) => state.socket.instance);
    const limits = ServerContext.useStoreState((state) => state.server.data!.limits);

    const isOffline = status === 'offline' || status === null;
    const isBarSyncing = !hasData && status !== 'offline';

    const textLimits = useMemo(
        () => ({
            cpu: limits?.cpu ? `${limits.cpu}%` : '∞',
            memory: limits?.memory ? bytesToString(mbToBytes(limits.memory)) : '∞',
            disk: limits?.disk ? bytesToString(mbToBytes(limits.disk)) : '∞',
        }),
        [limits]
    );

    useEffect(() => {
        if (!connected || !instance) {
            return;
        }

        instance.send(SocketRequest.SEND_STATS);
    }, [instance, connected]);

    useWebsocketEvent(SocketEvent.STATS, (data) => {
        let parsed: any = {};
        try {
            parsed = JSON.parse(data);
        } catch {
            return;
        }

        setStats({
            memory: parsed.memory_bytes || 0,
            cpu: parsed.cpu_absolute || 0,
            disk: parsed.disk_bytes || 0,
            tx: parsed.network?.tx_bytes || 0,
            rx: parsed.network?.rx_bytes || 0,
            uptime: parsed.uptime || 0,
        });

        if (!arrivedOnceRef.current) {
            arrivedOnceRef.current = true;
            setHasData(true);
            setJustArrived(true);
            window.setTimeout(() => setJustArrived(false), 950);
        }
    });

    const cpuRatio = limits?.cpu ? stats.cpu / limits.cpu : Math.min(1, stats.cpu / 100);
    const memMaxBytes = limits?.memory ? mbToBytes(limits.memory) : 0;
    const memRatio = memMaxBytes > 0 ? stats.memory / memMaxBytes : 0;
    const diskMaxBytes = limits?.disk ? mbToBytes(limits.disk) : 0;
    const diskRatio = diskMaxBytes > 0 ? stats.disk / diskMaxBytes : 0;

    const cpuTone = resolveTone(isOffline ? 0 : cpuRatio);
    const memTone = resolveTone(isOffline ? 0 : memRatio);
    const diskTone = resolveTone(diskRatio);

    return (
        <KpiGrid className={className}>
            <KpiCard $delayMs={40}>
                <CardTop>
                    <CardLabel>
                        <LuminolIcon icon={Cpu} size={14} reducedMotion={'always'} />
                        <span>CPU Load</span>
                    </CardLabel>
                    {!isOffline && limits?.cpu ? (
                        <PercentBadge $tone={cpuTone}>{Math.round(cpuRatio * 100)}%</PercentBadge>
                    ) : null}
                </CardTop>
                <ValueRow>
                    {isOffline ? (
                        <PrimaryValue $muted>Offline</PrimaryValue>
                    ) : (
                        <>
                            <PrimaryValue>{stats.cpu.toFixed(2)}%</PrimaryValue>
                            <LimitSuffix>/ {textLimits.cpu}</LimitSuffix>
                        </>
                    )}
                </ValueRow>
                <ProgressTrack>
                    {isBarSyncing ? (
                        <BarSyncShimmer />
                    ) : (
                        <ProgressFill $ratio={isOffline ? 0 : cpuRatio} $tone={cpuTone} $justArrived={justArrived} />
                    )}
                </ProgressTrack>
            </KpiCard>

            <KpiCard $delayMs={75}>
                <CardTop>
                    <CardLabel>
                        <LuminolIcon icon={MemoryStick} size={14} reducedMotion={'always'} />
                        <span>Memory</span>
                    </CardLabel>
                    {!isOffline && memMaxBytes > 0 ? (
                        <PercentBadge $tone={memTone}>{Math.round(memRatio * 100)}%</PercentBadge>
                    ) : null}
                </CardTop>
                <ValueRow>
                    {isOffline ? (
                        <PrimaryValue $muted>Offline</PrimaryValue>
                    ) : (
                        <>
                            <PrimaryValue>{bytesToString(stats.memory)}</PrimaryValue>
                            <LimitSuffix>/ {textLimits.memory}</LimitSuffix>
                        </>
                    )}
                </ValueRow>
                <ProgressTrack>
                    {isBarSyncing ? (
                        <BarSyncShimmer />
                    ) : (
                        <ProgressFill $ratio={isOffline ? 0 : memRatio} $tone={memTone} $justArrived={justArrived} />
                    )}
                </ProgressTrack>
            </KpiCard>

            <KpiCard $delayMs={110}>
                <CardTop>
                    <CardLabel>
                        <LuminolIcon icon={HardDrive} size={14} reducedMotion={'always'} />
                        <span>Storage</span>
                    </CardLabel>
                    {diskMaxBytes > 0 ? (
                        <PercentBadge $tone={diskTone}>{Math.round(diskRatio * 100)}%</PercentBadge>
                    ) : null}
                </CardTop>
                <ValueRow>
                    <PrimaryValue>{bytesToString(stats.disk)}</PrimaryValue>
                    <LimitSuffix>/ {textLimits.disk}</LimitSuffix>
                </ValueRow>
                <ProgressTrack>
                    {isBarSyncing ? (
                        <BarSyncShimmer />
                    ) : (
                        <ProgressFill
                            $ratio={diskMaxBytes > 0 ? diskRatio : 0.08}
                            $tone={diskTone}
                            $justArrived={justArrived}
                        />
                    )}
                </ProgressTrack>
            </KpiCard>

            <KpiCard $delayMs={145}>
                <CardTop>
                    <CardLabel>
                        <LuminolIcon icon={ArrowDownUp} size={14} reducedMotion={'always'} />
                        <span>Network I/O</span>
                    </CardLabel>
                </CardTop>
                <NetSplit>
                    <NetCell>
                        <NetDirection $dir={'in'}>
                            <LuminolIcon icon={ArrowDown} size={11} reducedMotion={'always'} />
                            <span>Inbound</span>
                        </NetDirection>
                        <NetValue $muted={isOffline}>{isOffline ? 'Offline' : bytesToString(stats.rx)}</NetValue>
                    </NetCell>
                    <NetCell>
                        <NetDirection $dir={'out'}>
                            <LuminolIcon icon={ArrowUp} size={11} reducedMotion={'always'} />
                            <span>Outbound</span>
                        </NetDirection>
                        <NetValue $muted={isOffline}>{isOffline ? 'Offline' : bytesToString(stats.tx)}</NetValue>
                    </NetCell>
                </NetSplit>
            </KpiCard>
        </KpiGrid>
    );
};

export default ServerDetailsBlock;
