import React, { useEffect, useImperativeHandle, useRef } from 'react';
import styled from 'styled-components/macro';
import { hexToRgba } from '@/lib/helpers';

export interface TelemetrySeriesConfig {
    label: string;
    color: string;
}

export interface SmoothTelemetryChartHandle {
    push: (values: number | number[]) => void;
    clear: () => void;
}

export interface SmoothTelemetryChartProps {
    series: TelemetrySeriesConfig[];
    suggestedMax?: number;
    formatTick: (value: number) => string;
    height?: number;
}

interface SamplePoint {
    t: number;
    values: number[];
}

const ChartViewport = styled.div<{ $height: number }>`
    position: relative;
    width: 100%;
    height: ${(p) => p.$height}px;
    user-select: none;
`;

const StyledCanvas = styled.canvas`
    display: block;
    width: 100%;
    height: 100%;
`;

const WINDOW_MS = 19000;
const MAX_BUFFER = 48;

const easeOutQuart = (x: number): number => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 4);

const drawMonotoneSpline = (ctx: CanvasRenderingContext2D, pts: Array<{ x: number; y: number }>) => {
    const n = pts.length;
    if (n === 0) return;
    ctx.moveTo(pts[0].x, pts[0].y);
    if (n === 1) return;
    if (n === 2) {
        ctx.lineTo(pts[1].x, pts[1].y);
        return;
    }

    const dx: number[] = [];
    const dy: number[] = [];
    const m: number[] = [];
    for (let i = 0; i < n - 1; i++) {
        const dxi = Math.max(0.0001, pts[i + 1].x - pts[i].x);
        const dyi = pts[i + 1].y - pts[i].y;
        dx.push(dxi);
        dy.push(dyi);
        m.push(dyi / dxi);
    }

    const tangents: number[] = [m[0]];
    for (let i = 1; i < n - 1; i++) {
        if (m[i - 1] * m[i] <= 0) {
            tangents.push(0);
        } else {
            const common = dx[i - 1] + dx[i];
            tangents.push((3 * common) / ((common + dx[i]) / m[i - 1] + (common + dx[i - 1]) / m[i]));
        }
    }
    tangents.push(m[n - 2]);

    for (let i = 0; i < n - 1; i++) {
        const seg = dx[i] / 3;
        ctx.bezierCurveTo(
            pts[i].x + seg,
            pts[i].y + tangents[i] * seg,
            pts[i + 1].x - seg,
            pts[i + 1].y - tangents[i + 1] * seg,
            pts[i + 1].x,
            pts[i + 1].y
        );
    }
};

const interpolateAtTime = (samples: SamplePoint[], targetT: number, seriesIdx: number): number => {
    const len = samples.length;
    if (len === 0) return 0;
    if (targetT <= samples[0].t) return samples[0].values[seriesIdx] ?? 0;
    if (targetT >= samples[len - 1].t) return samples[len - 1].values[seriesIdx] ?? 0;

    for (let i = len - 2; i >= 0; i--) {
        const a = samples[i];
        const b = samples[i + 1];
        if (targetT >= a.t && targetT <= b.t) {
            const span = Math.max(1, b.t - a.t);
            const ratio = (targetT - a.t) / span;
            // Smoothstep easing between samples for liquid vertical transitions.
            const smooth = ratio * ratio * (3 - 2 * ratio);
            const va = a.values[seriesIdx] ?? 0;
            const vb = b.values[seriesIdx] ?? 0;
            return va + (vb - va) * smooth;
        }
    }

    return samples[len - 1].values[seriesIdx] ?? 0;
};

const SmoothTelemetryChart = React.forwardRef<SmoothTelemetryChartHandle, SmoothTelemetryChartProps>(
    ({ series, suggestedMax = 100, formatTick, height = 148 }, ref) => {
        const wrapRef = useRef<HTMLDivElement | null>(null);
        const canvasRef = useRef<HTMLCanvasElement | null>(null);

        const samplesRef = useRef<SamplePoint[]>([]);
        const avgIntervalRef = useRef<number>(1000);
        const renderHeadRef = useRef<number>(0);
        const displayMaxRef = useRef<number>(Math.max(1, suggestedMax || 10));
        const firstArrivalAtRef = useRef<number>(0);

        const seriesRef = useRef(series);
        seriesRef.current = series;
        const suggestedMaxRef = useRef(suggestedMax);
        suggestedMaxRef.current = suggestedMax;
        const formatTickRef = useRef(formatTick);
        formatTickRef.current = formatTick;

        useImperativeHandle(
            ref,
            () => ({
                push: (incoming: number | number[]) => {
                    const now = performance.now();
                    const arr = (Array.isArray(incoming) ? incoming : [incoming]).map((v) =>
                        Number.isFinite(v) ? Math.max(0, v) : 0
                    );
                    const list = samplesRef.current;

                    if (list.length === 0) {
                        firstArrivalAtRef.current = now;
                        // Seed an anchor point one interval earlier so the curve immediately glides smoothly.
                        list.push({ t: now - 1000, values: arr });
                        list.push({ t: now, values: arr });
                        renderHeadRef.current = now - 1000;
                        return;
                    }

                    const prevT = list[list.length - 1].t;
                    const dt = now - prevT;
                    if (dt > 120 && dt < 5000) {
                        avgIntervalRef.current = avgIntervalRef.current * 0.78 + dt * 0.22;
                    }

                    list.push({ t: now, values: arr });
                    while (list.length > MAX_BUFFER) {
                        list.shift();
                    }
                },
                clear: () => {
                    samplesRef.current = [];
                    firstArrivalAtRef.current = 0;
                    renderHeadRef.current = 0;
                },
            }),
            []
        );

        useEffect(() => {
            const canvas = canvasRef.current;
            const wrap = wrapRef.current;
            if (!canvas || !wrap) return undefined;

            let widthPx = wrap.clientWidth || 300;
            let heightPx = wrap.clientHeight || height;
            let dpr = Math.min(window.devicePixelRatio || 1, 2);

            const syncSize = () => {
                if (!wrap || !canvas) return;
                widthPx = Math.max(120, wrap.clientWidth);
                heightPx = Math.max(80, wrap.clientHeight);
                dpr = Math.min(window.devicePixelRatio || 1, 2);
                canvas.width = Math.round(widthPx * dpr);
                canvas.height = Math.round(heightPx * dpr);
            };

            syncSize();

            let ro: ResizeObserver | null = null;
            if (typeof ResizeObserver !== 'undefined') {
                ro = new ResizeObserver(syncSize);
                ro.observe(wrap);
            } else {
                window.addEventListener('resize', syncSize);
            }

            let rafId = 0;
            let prevFrameTime = performance.now();

            const renderFrame = (now: number) => {
                const dt = Math.min(64, Math.max(1, now - prevFrameTime));
                prevFrameTime = now;

                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.save();
                    ctx.scale(dpr, dpr);
                    ctx.clearRect(0, 0, widthPx, heightPx);

                    const isLight = document.documentElement.getAttribute('data-luminol-mode') === 'light';
                    const gridColor = isLight ? 'rgba(24, 24, 27, 0.08)' : 'rgba(255, 255, 255, 0.065)';
                    const tickColor = isLight ? '#71717a' : '#8a8a93';

                    const samples = samplesRef.current;
                    const activeSeries = seriesRef.current;
                    const baseMax = suggestedMaxRef.current || 0;

                    let peakInWindow = 0;
                    for (let i = 0; i < samples.length; i++) {
                        for (let s = 0; s < activeSeries.length; s++) {
                            const val = samples[i].values[s] ?? 0;
                            if (val > peakInWindow) peakInWindow = val;
                        }
                    }

                    const rawTargetMax = Math.max(baseMax > 0 ? baseMax : 10, peakInWindow * 1.15, 1);
                    displayMaxRef.current += (rawTargetMax - displayMaxRef.current) * (1 - Math.exp(-dt / 220));
                    const yMax = Math.max(1, displayMaxRef.current);

                    ctx.font = "400 10.5px 'Inter Variable', Inter, system-ui, sans-serif";
                    const topLabel = formatTickRef.current(yMax);
                    const midLabel = formatTickRef.current(yMax / 2);
                    const zeroLabel = formatTickRef.current(0);
                    const maxLabelW = Math.max(
                        ctx.measureText(topLabel).width,
                        ctx.measureText(midLabel).width,
                        ctx.measureText(zeroLabel).width
                    );

                    const padLeft = Math.ceil(maxLabelW) + 10;
                    const padRight = 8;
                    const padTop = 8;
                    const padBottom = 8;
                    const plotW = Math.max(40, widthPx - padLeft - padRight);
                    const plotH = Math.max(40, heightPx - padTop - padBottom);

                    // Horizontal grid lines & Y-axis labels.
                    ctx.lineWidth = 1;
                    ctx.textAlign = 'right';
                    ctx.textBaseline = 'middle';

                    const ticks = [
                        { ratio: 1, text: topLabel },
                        { ratio: 0.5, text: midLabel },
                        { ratio: 0, text: zeroLabel },
                    ];

                    for (const t of ticks) {
                        const y = Math.round(padTop + plotH * (1 - t.ratio)) + 0.5;
                        ctx.strokeStyle = gridColor;
                        ctx.beginPath();
                        ctx.moveTo(padLeft, y);
                        ctx.lineTo(padLeft + plotW, y);
                        ctx.stroke();

                        ctx.fillStyle = tickColor;
                        ctx.fillText(t.text, padLeft - 7, y);
                    }

                    if (samples.length >= 2) {
                        const latestT = samples[samples.length - 1].t;
                        const lag = Math.min(1800, Math.max(550, avgIntervalRef.current * 0.95));
                        const desiredHead = Math.min(latestT, now - lag);

                        if (renderHeadRef.current === 0) {
                            renderHeadRef.current = desiredHead;
                        } else if (desiredHead > renderHeadRef.current) {
                            renderHeadRef.current += (desiredHead - renderHeadRef.current) * (1 - Math.exp(-dt / 95));
                        } else {
                            renderHeadRef.current += (desiredHead - renderHeadRef.current) * (1 - Math.exp(-dt / 240));
                        }

                        const headT = renderHeadRef.current;
                        const startT = headT - WINDOW_MS;
                        const entranceScale = firstArrivalAtRef.current
                            ? easeOutQuart((now - firstArrivalAtRef.current) / 680)
                            : 1;

                        const baselineY = padTop + plotH;

                        ctx.save();
                        ctx.beginPath();
                        ctx.rect(padLeft, padTop - 4, plotW + 6, plotH + 8);
                        ctx.clip();

                        for (let sIdx = 0; sIdx < activeSeries.length; sIdx++) {
                            const cfg = activeSeries[sIdx];
                            const pts: Array<{ x: number; y: number }> = [];

                            const startVal = interpolateAtTime(samples, startT, sIdx);
                            pts.push({
                                x: padLeft,
                                y: baselineY - Math.min(1, (startVal / yMax) * entranceScale) * plotH,
                            });

                            for (let i = 0; i < samples.length; i++) {
                                const sp = samples[i];
                                if (sp.t <= startT || sp.t >= headT) continue;
                                const x = padLeft + ((sp.t - startT) / WINDOW_MS) * plotW;
                                const v = sp.values[sIdx] ?? 0;
                                const y = baselineY - Math.min(1, (v / yMax) * entranceScale) * plotH;
                                if (x - pts[pts.length - 1].x >= 1.5) {
                                    pts.push({ x, y });
                                }
                            }

                            const endVal = interpolateAtTime(samples, headT, sIdx);
                            const endX = padLeft + plotW;
                            const endY = baselineY - Math.min(1, (endVal / yMax) * entranceScale) * plotH;
                            pts.push({ x: endX, y: endY });

                            // Gradient area fill beneath curve.
                            const grad = ctx.createLinearGradient(0, padTop, 0, baselineY);
                            grad.addColorStop(0, hexToRgba(cfg.color, isLight ? 0.2 : 0.24));
                            grad.addColorStop(1, hexToRgba(cfg.color, 0.0));

                            ctx.beginPath();
                            drawMonotoneSpline(ctx, pts);
                            ctx.lineTo(endX, baselineY);
                            ctx.lineTo(padLeft, baselineY);
                            ctx.closePath();
                            ctx.fillStyle = grad;
                            ctx.fill();

                            // Smooth anti-aliased stroke.
                            ctx.beginPath();
                            drawMonotoneSpline(ctx, pts);
                            ctx.strokeStyle = cfg.color;
                            ctx.lineWidth = 1.9;
                            ctx.lineJoin = 'round';
                            ctx.lineCap = 'round';
                            ctx.stroke();

                            // Live leading pulse dot at right edge.
                            ctx.beginPath();
                            ctx.arc(endX - 1.5, endY, 5.5, 0, Math.PI * 2);
                            ctx.fillStyle = hexToRgba(cfg.color, 0.22);
                            ctx.fill();

                            ctx.beginPath();
                            ctx.arc(endX - 1.5, endY, 2.5, 0, Math.PI * 2);
                            ctx.fillStyle = cfg.color;
                            ctx.fill();
                        }

                        ctx.restore();
                    }

                    ctx.restore();
                }

                rafId = window.requestAnimationFrame(renderFrame);
            };

            rafId = window.requestAnimationFrame(renderFrame);

            return () => {
                if (rafId) window.cancelAnimationFrame(rafId);
                if (ro) {
                    ro.disconnect();
                } else {
                    window.removeEventListener('resize', syncSize);
                }
            };
        }, [height]);

        return (
            <ChartViewport ref={wrapRef} $height={height}>
                <StyledCanvas ref={canvasRef} />
            </ChartViewport>
        );
    }
);

SmoothTelemetryChart.displayName = 'SmoothTelemetryChart';

export default SmoothTelemetryChart;
