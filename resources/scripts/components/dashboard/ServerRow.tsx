import React, { useEffect, useRef, useState } from 'react';
import { Cpu, HardDrive, MemoryStick, Server as ServerIcon } from 'lucide';
import { Link } from 'react-router-dom';
import { Server } from '@/api/server/getServer';
import getServerResourceUsage, { ServerPowerState, ServerStats } from '@/api/server/getServerResourceUsage';
import { bytesToString, ip, mbToBytes } from '@/lib/formatters';
import Spinner from '@/components/elements/Spinner';
import SensitiveIp from '@/components/elements/SensitiveIp';
import styled from 'styled-components/macro';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import type { IconInput } from '@/components/luminol/types';

// Determines if the current value is in an alarm threshold so we can show it in red rather
// than the more faded default style.
const isAlarmState = (current: number, limit: number): boolean => limit > 0 && current / (limit * 1024 * 1024) >= 0.9;

const clampPercent = (fraction: number): number => Math.min(1, Math.max(0, fraction)) * 100;

const getStatusMeta = (status: ServerPowerState | undefined): { color: string; label?: string } => {
    if (!status) {
        return { color: '#525252' };
    }
    if (status === 'running') {
        return { color: '#22c55e', label: 'Running' };
    }
    if (status === 'offline') {
        return { color: '#ef4444', label: 'Offline' };
    }

    return {
        color: '#f59e0b',
        label: status.charAt(0).toUpperCase() + status.slice(1),
    };
};

const Card = styled(Link)`
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 14px;
    min-height: 100%;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    border-radius: 10px;
    color: var(--luminol-text, #ededed);
    text-decoration: none;
    transition: border-color 150ms ease, background 150ms ease;

    &:hover {
        border-color: var(--luminol-border, #3a3a3a);
        background: var(--luminol-hover, #1f1f1f);
    }

    &:focus-visible {
        outline: 2px solid rgba(var(--luminol-primary-rgb), 0.5);
        outline-offset: 2px;
    }
`;

const Header = styled.div`
    display: flex;
    align-items: flex-start;
    gap: 10px;
`;

const IconTile = styled.div`
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 8px;
    background: var(--luminol-hover, #242424);
    color: var(--luminol-text-secondary, #a3a3a3);
`;

const Identity = styled.div`
    flex: 1;
    min-width: 0;
`;

const ServerName = styled.p`
    margin: 0;
    color: var(--luminol-text, #ededed);
    font-size: calc(var(--luminol-ui-font-size, 13px) + 1px);
    font-weight: 500;
    line-height: 20px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const AllocationText = styled.p`
    margin: -2px -9px -4px;
    padding: 4px 9px;
    color: var(--luminol-text-secondary, #a3a3a3);
    font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace);
    font-size: 12px;
    line-height: 16px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const StatusPill = styled.div`
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 5px;
    margin-top: 3px;
    color: var(--luminol-text-secondary, #a3a3a3);
    font-size: 11px;
    line-height: 14px;
    white-space: nowrap;
`;

const StatusDot = styled.span<{ $color: string }>`
    width: 7px;
    height: 7px;
    border-radius: 999px;
    background: ${(props) => props.$color};
`;

const Description = styled.p`
    margin: 0;
    color: var(--luminol-text-secondary, #a3a3a3);
    font-size: 12px;
    line-height: 18px;
    overflow-wrap: anywhere;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
`;

const Footer = styled.div`
    margin-top: auto;
    border-top: 1px solid var(--luminol-border-subtle, #262626);
    padding-top: 10px;
`;

const CenteredState = styled.div`
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 44px;
`;

const StatePill = styled.span<{ $tone: 'danger' | 'warning' | 'neutral' }>`
    display: inline-flex;
    align-items: center;
    font-size: 11px;
    font-weight: 500;
    line-height: 16px;
    border-radius: 6px;
    padding: 2px 8px;
    background: ${(props) =>
        props.$tone === 'danger'
            ? 'rgba(239, 68, 68, 0.15)'
            : props.$tone === 'warning'
            ? 'rgba(245, 158, 11, 0.15)'
            : 'var(--luminol-hover, #262626)'};
    color: ${(props) =>
        props.$tone === 'danger'
            ? '#ef4444'
            : props.$tone === 'warning'
            ? '#d97706'
            : 'var(--luminol-text-secondary, #d4d4d4)'};
`;

const MetricsList = styled.div`
    display: grid;
    gap: 8px;
`;

const MetricItem = styled.div`
    display: flex;
    flex-direction: column;
    gap: 4px;
`;

const MetricLine = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    font-size: 12px;
    line-height: 16px;
`;

const MetricLabel = styled.span`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--luminol-text-secondary, #a3a3a3);

    svg {
        color: var(--luminol-text-muted, #737373);
        flex: none;
    }
`;

const MetricValue = styled.span<{ $alarm?: boolean }>`
    color: ${(props) => (props.$alarm ? '#ef4444' : 'var(--luminol-text, #ededed)')};
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
`;

const MetricLimit = styled.span`
    color: var(--luminol-text-muted, #737373);
    margin-left: 3px;
`;

const BarTrack = styled.div`
    height: 3px;
    width: 100%;
    background: var(--luminol-hover, #262626);
    border-radius: 999px;
    overflow: hidden;
`;

const BarFill = styled.div<{ $percent: number; $alarm?: boolean }>`
    height: 100%;
    width: ${(props) => `${props.$percent}%`};
    background: ${(props) => (props.$alarm ? '#ef4444' : 'var(--luminol-primary)')};
    border-radius: 999px;
    transition: width 200ms ease;
`;

interface MetricRowProps {
    icon: IconInput;
    label: string;
    value: string;
    limitLabel: string;
    alarm: boolean;
    fraction: number | null;
}

const MetricRow = ({ icon, label, value, limitLabel, alarm, fraction }: MetricRowProps) => (
    <MetricItem>
        <MetricLine>
            <MetricLabel>
                <LuminolIcon icon={icon} size={13} reducedMotion={'always'} />
                {label}
            </MetricLabel>
            <MetricValue $alarm={alarm}>
                {value}
                <MetricLimit>/ {limitLabel}</MetricLimit>
            </MetricValue>
        </MetricLine>
        {fraction !== null && (
            <BarTrack>
                <BarFill $percent={clampPercent(fraction)} $alarm={alarm} />
            </BarTrack>
        )}
    </MetricItem>
);

type Timer = ReturnType<typeof setInterval>;

export default ({ server, className }: { server: Server; className?: string }) => {
    const interval = useRef<Timer>(null) as React.MutableRefObject<Timer>;
    const [isSuspended, setIsSuspended] = useState(server.status === 'suspended');
    const [stats, setStats] = useState<ServerStats | null>(null);

    const getStats = () =>
        getServerResourceUsage(server.uuid)
            .then((data) => setStats(data))
            .catch((error) => console.error(error));

    useEffect(() => {
        setIsSuspended(stats?.isSuspended || server.status === 'suspended');
    }, [stats?.isSuspended, server.status]);

    useEffect(() => {
        // Don't waste a HTTP request if there is nothing important to show to the user because
        // the server is suspended or transferring.
        if (isSuspended || server.isNodeUnderMaintenance || server.isTransferring) return;

        getStats().then(() => {
            interval.current = setInterval(() => getStats(), 30000);
        });

        return () => {
            interval.current && clearInterval(interval.current);
        };
    }, [isSuspended, server.isNodeUnderMaintenance, server.isTransferring]);

    const alarms = { cpu: false, memory: false, disk: false };
    if (stats) {
        alarms.cpu = server.limits.cpu === 0 ? false : stats.cpuUsagePercent >= server.limits.cpu * 0.9;
        alarms.memory = isAlarmState(stats.memoryUsageInBytes, server.limits.memory);
        alarms.disk = server.limits.disk === 0 ? false : isAlarmState(stats.diskUsageInBytes, server.limits.disk);
    }

    const diskLimit = server.limits.disk !== 0 ? bytesToString(mbToBytes(server.limits.disk)) : 'Unlimited';
    const memoryLimit = server.limits.memory !== 0 ? bytesToString(mbToBytes(server.limits.memory)) : 'Unlimited';
    const cpuLimit = server.limits.cpu !== 0 ? server.limits.cpu + ' %' : 'Unlimited';

    const defaultAllocation = server.allocations.find((alloc) => alloc.isDefault);
    const allocationAddress = defaultAllocation
        ? `${defaultAllocation.alias || ip(defaultAllocation.ip)}:${defaultAllocation.port}`
        : undefined;
    const statusMeta = server.isTransferring
        ? { color: '#3399ff', label: 'Transferring' }
        : getStatusMeta(stats?.status);

    return (
        <Card to={`/server/${server.id}`} className={className}>
            <Header>
                <IconTile aria-hidden={'true'}>
                    <LuminolIcon icon={ServerIcon} size={16} reducedMotion={'always'} />
                </IconTile>
                <Identity>
                    <ServerName>{server.name}</ServerName>
                    {allocationAddress && (
                        <AllocationText>
                            <SensitiveIp value={allocationAddress} />
                        </AllocationText>
                    )}
                </Identity>
                <StatusPill>
                    <StatusDot $color={statusMeta.color} />
                    {statusMeta.label && <span>{statusMeta.label}</span>}
                </StatusPill>
            </Header>
            {!!server.description && <Description>{server.description}</Description>}
            <Footer>
                {!stats || isSuspended || server.isNodeUnderMaintenance || server.isTransferring ? (
                    <CenteredState>
                        {isSuspended ? (
                            <StatePill $tone={'danger'}>
                                {server.status === 'suspended' ? 'Suspended' : 'Connection Error'}
                            </StatePill>
                        ) : server.isNodeUnderMaintenance ? (
                            <StatePill $tone={'warning'}>Under Maintenance</StatePill>
                        ) : server.isTransferring || server.status ? (
                            <StatePill $tone={'neutral'}>
                                {server.isTransferring
                                    ? server.transferDetails
                                        ? `${server.transferDetails.fromNode} → ${server.transferDetails.toNode}`
                                        : 'Transferring Server'
                                    : server.status === 'installing'
                                    ? 'Installing'
                                    : server.status === 'restoring_backup'
                                    ? 'Restoring Backup'
                                    : 'Unavailable'}
                            </StatePill>
                        ) : (
                            <Spinner size={'small'} />
                        )}
                    </CenteredState>
                ) : (
                    <MetricsList>
                        <MetricRow
                            icon={Cpu}
                            label={'CPU'}
                            value={`${stats.cpuUsagePercent.toFixed(1)}%`}
                            limitLabel={cpuLimit}
                            alarm={alarms.cpu}
                            fraction={server.limits.cpu > 0 ? stats.cpuUsagePercent / server.limits.cpu : null}
                        />
                        <MetricRow
                            icon={MemoryStick}
                            label={'Memory'}
                            value={bytesToString(stats.memoryUsageInBytes)}
                            limitLabel={memoryLimit}
                            alarm={alarms.memory}
                            fraction={
                                server.limits.memory > 0
                                    ? stats.memoryUsageInBytes / mbToBytes(server.limits.memory)
                                    : null
                            }
                        />
                        <MetricRow
                            icon={HardDrive}
                            label={'Disk'}
                            value={bytesToString(stats.diskUsageInBytes)}
                            limitLabel={diskLimit}
                            alarm={alarms.disk}
                            fraction={
                                server.limits.disk > 0 ? stats.diskUsageInBytes / mbToBytes(server.limits.disk) : null
                            }
                        />
                    </MetricsList>
                )}
            </Footer>
        </Card>
    );
};
