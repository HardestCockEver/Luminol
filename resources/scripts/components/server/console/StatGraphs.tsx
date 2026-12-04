import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import styled, { keyframes } from 'styled-components/macro';
import { ServerContext } from '@/state/server';
import { SocketEvent } from '@/components/server/events';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import { bytesToString } from '@/lib/formatters';
import { ArrowDownUp, CloudDownload, CloudUpload, Cpu, MemoryStick } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import ChartBlock from '@/components/server/console/ChartBlock';
import Tooltip from '@/components/elements/tooltip/Tooltip';
import SmoothTelemetryChart, {
    SmoothTelemetryChartHandle,
    TelemetrySeriesConfig,
} from '@/components/server/console/SmoothTelemetryChart';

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

const StaggerWrap = styled.div<{ $delayMs: number }>`
    min-width: 0;
    animation: ${cardArrive} 420ms cubic-bezier(0.22, 1, 0.36, 1) ${(p) => p.$delayMs}ms both;

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const LegendPill = styled.span`
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 1px 7px;
    border-radius: 5px;
    background: var(--luminol-hover, #252525);
    color: var(--luminol-text-secondary, #b0b0b0);
    font-size: 11px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    transition: opacity 200ms ease;
`;

const NetLegendGroup = styled.span`
    display: inline-flex;
    align-items: center;
    gap: 8px;
`;

const NetDot = styled.span<{ $color: string }>`
    display: inline-flex;
    align-items: center;
    gap: 4px;
    font-size: 11px;
    color: ${(p) => p.$color};
`;

const CPU_SERIES: TelemetrySeriesConfig[] = [{ label: 'CPU', color: '#3399ff' }];
const MEM_SERIES: TelemetrySeriesConfig[] = [{ label: 'Memory', color: '#10b981' }];
const NET_SERIES: TelemetrySeriesConfig[] = [
    { label: 'Inbound', color: '#38bdf8' },
    { label: 'Outbound', color: '#f59e0b' },
];

export default () => {
    const status = ServerContext.useStoreState((state) => state.status.value);
    const limits = ServerContext.useStoreState((state) => state.server.data!.limits);
    const previous = useRef<Record<'tx' | 'rx', number>>({ tx: -1, rx: -1 });
    const [latest, setLatest] = useState<{ ready: boolean; cpu: number; memBytes: number }>({
        ready: false,
        cpu: 0,
        memBytes: 0,
    });

    const cpuChartRef = useRef<SmoothTelemetryChartHandle | null>(null);
    const memChartRef = useRef<SmoothTelemetryChartHandle | null>(null);
    const netChartRef = useRef<SmoothTelemetryChartHandle | null>(null);

    const formatCpuTick = useCallback((v: number) => `${v >= 10 ? Math.round(v) : v.toFixed(1)}%`, []);
    const formatMemTick = useCallback((v: number) => `${Math.round(v)} MiB`, []);
    const formatNetTick = useCallback((v: number) => bytesToString(Math.round(v)), []);

    const cpuSuggestedMax = useMemo(() => (limits.cpu && limits.cpu > 0 ? limits.cpu : 100), [limits.cpu]);
    const memSuggestedMax = useMemo(() => (limits.memory && limits.memory > 0 ? limits.memory : 1024), [limits.memory]);

    useEffect(() => {
        if (status === 'offline') {
            cpuChartRef.current?.clear();
            memChartRef.current?.clear();
            netChartRef.current?.clear();
            previous.current = { tx: -1, rx: -1 };
            setLatest({ ready: true, cpu: 0, memBytes: 0 });
        }
    }, [status]);

    useWebsocketEvent(SocketEvent.STATS, (data: string) => {
        let values: any = {};
        try {
            values = JSON.parse(data);
        } catch {
            return;
        }
        const cpuVal = values.cpu_absolute || 0;
        const memBytes = values.memory_bytes || 0;
        setLatest({ ready: true, cpu: cpuVal, memBytes });

        const rxNow = values.network?.rx_bytes ?? 0;
        const txNow = values.network?.tx_bytes ?? 0;
        const rxDelta = previous.current.rx < 0 ? 0 : Math.max(0, rxNow - previous.current.rx);
        const txDelta = previous.current.tx < 0 ? 0 : Math.max(0, txNow - previous.current.tx);
        previous.current = { rx: rxNow, tx: txNow };

        cpuChartRef.current?.push(cpuVal);
        memChartRef.current?.push(memBytes / (1024 * 1024));
        netChartRef.current?.push([rxDelta, txDelta]);
    });

    const isOffline = status === 'offline' || status === null;

    return (
        <>
            <StaggerWrap $delayMs={180}>
                <ChartBlock
                    title={'CPU Trend'}
                    icon={<LuminolIcon icon={Cpu} size={14} reducedMotion={'always'} />}
                    legend={<LegendPill>{isOffline ? 'Offline' : `${latest.cpu.toFixed(1)}%`}</LegendPill>}
                >
                    <SmoothTelemetryChart
                        ref={cpuChartRef}
                        series={CPU_SERIES}
                        suggestedMax={cpuSuggestedMax}
                        formatTick={formatCpuTick}
                    />
                </ChartBlock>
            </StaggerWrap>

            <StaggerWrap $delayMs={220}>
                <ChartBlock
                    title={'Memory Trend'}
                    icon={<LuminolIcon icon={MemoryStick} size={14} reducedMotion={'always'} />}
                    legend={<LegendPill>{isOffline ? 'Offline' : bytesToString(latest.memBytes)}</LegendPill>}
                >
                    <SmoothTelemetryChart
                        ref={memChartRef}
                        series={MEM_SERIES}
                        suggestedMax={memSuggestedMax}
                        formatTick={formatMemTick}
                    />
                </ChartBlock>
            </StaggerWrap>

            <StaggerWrap $delayMs={260}>
                <ChartBlock
                    title={'Network Throughput'}
                    icon={<LuminolIcon icon={ArrowDownUp} size={14} reducedMotion={'always'} />}
                    legend={
                        <NetLegendGroup>
                            <Tooltip arrow content={'Inbound'}>
                                <NetDot $color={'#38bdf8'}>
                                    <LuminolIcon icon={CloudDownload} size={13.5} reducedMotion={'always'} />
                                    <span>In</span>
                                </NetDot>
                            </Tooltip>
                            <Tooltip arrow content={'Outbound'}>
                                <NetDot $color={'#f59e0b'}>
                                    <LuminolIcon icon={CloudUpload} size={13.5} reducedMotion={'always'} />
                                    <span>Out</span>
                                </NetDot>
                            </Tooltip>
                        </NetLegendGroup>
                    }
                >
                    <SmoothTelemetryChart
                        ref={netChartRef}
                        series={NET_SERIES}
                        suggestedMax={65536}
                        formatTick={formatNetTick}
                    />
                </ChartBlock>
            </StaggerWrap>
        </>
    );
};
