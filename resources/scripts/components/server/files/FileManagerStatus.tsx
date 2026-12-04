import React, { useContext, useEffect, useRef, useState } from 'react';
import styled from 'styled-components/macro';
import { ServerContext } from '@/state/server';
import { Check, CloudUpload, X } from 'lucide';
import asDialog from '@/hoc/asDialog';
import { Dialog, DialogWrapperContext } from '@/components/elements/dialog';
import { Button } from '@/components/elements/button/index';
import Code from '@/components/elements/Code';
import { useSignal } from '@preact/signals-react';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { bytesToString } from '@/lib/formatters';

type BarPhase = 'uploading' | 'completing' | 'canceling';

const CollapseShell = styled.div<{ $expanded: boolean }>`
    display: grid;
    grid-template-rows: ${(props) => (props.$expanded ? '1fr' : '0fr')};
    opacity: ${(props) => (props.$expanded ? 1 : 0)};
    transform: ${(props) => (props.$expanded ? 'translateY(0) scale(1)' : 'translateY(-6px) scale(0.99)')};
    margin-bottom: ${(props) => (props.$expanded ? '12px' : '0px')};
    pointer-events: ${(props) => (props.$expanded ? 'auto' : 'none')};
    transition: grid-template-rows 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 210ms ease,
        transform 240ms cubic-bezier(0.22, 1, 0.36, 1), margin-bottom 240ms cubic-bezier(0.22, 1, 0.36, 1);

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`;

const CollapseInner = styled.div`
    overflow: hidden;
    min-height: 0;
`;

const BannerWrap = styled.div<{ $phase: BarPhase }>`
    width: 100%;
    padding: 10px 12px;
    background: var(--luminol-surface, #1a1a1a);
    border: 1px solid
        ${(props) =>
            props.$phase === 'canceling'
                ? 'var(--luminol-danger-border, rgba(244, 63, 94, 0.32))'
                : props.$phase === 'completing'
                ? 'rgba(var(--luminol-primary-rgb), 0.32)'
                : 'var(--luminol-border-subtle, #2a2a2a)'};
    border-radius: 8px;
    box-sizing: border-box;
    cursor: ${(props) => (props.$phase === 'uploading' ? 'pointer' : 'default')};
    -webkit-tap-highlight-color: transparent;
    transition: border-color 180ms ease, background-color 140ms ease;

    &:hover {
        background: ${(props) =>
            props.$phase === 'uploading' ? 'var(--luminol-hover, #1e1e1e)' : 'var(--luminol-surface, #1a1a1a)'};
        border-color: ${(props) =>
            props.$phase === 'canceling'
                ? 'var(--luminol-danger-border, rgba(244, 63, 94, 0.32))'
                : props.$phase === 'completing'
                ? 'rgba(var(--luminol-primary-rgb), 0.32)'
                : 'var(--luminol-border, #363636)'};
    }
`;

const BannerHeader = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 8px;
`;

const BannerTitleGroup = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
`;

const UploadBadge = styled.span<{ $phase: BarPhase }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    flex: none;
    border-radius: 6px;
    background: ${(props) =>
        props.$phase === 'canceling'
            ? 'var(--luminol-danger-bg, rgba(244, 63, 94, 0.14))'
            : 'rgba(var(--luminol-primary-rgb), 0.14)'};
    color: ${(props) =>
        props.$phase === 'canceling' ? 'var(--luminol-danger-text, #fb7185)' : 'var(--luminol-primary)'};
    transition: background-color 180ms ease, color 180ms ease;
`;

const BannerTitle = styled.span<{ $phase: BarPhase }>`
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    color: ${(props) =>
        props.$phase === 'canceling' ? 'var(--luminol-danger-text, #fda4af)' : 'var(--luminol-text, #f0f0f0)'};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: color 160ms ease;
`;

const BannerMeta = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    flex: none;
    font-size: 12px;
    line-height: 16px;
    color: var(--luminol-text-muted, #9ca3af);
    font-variant-numeric: tabular-nums;
`;

const PercentText = styled.span<{ $phase?: BarPhase }>`
    font-weight: 600;
    color: ${(props) =>
        props.$phase === 'canceling' ? 'var(--luminol-danger-text, #fda4af)' : 'var(--luminol-text, #f5f5f5)'};
`;

const IconCancelButton = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: var(--luminol-text-muted, #8a8a8a);
    cursor: pointer;
    flex: none;
    -webkit-tap-highlight-color: transparent;
    transition: color 120ms ease, background-color 120ms ease;

    &:hover {
        color: var(--luminol-danger-text, #fda4af);
        background: var(--luminol-danger-bg, rgba(244, 63, 94, 0.14));
    }
`;

const TrackShell = styled.div<{ $height?: number }>`
    position: relative;
    width: 100%;
    height: ${(props) => props.$height ?? 12}px;
    border-radius: 4px;
    background: var(--luminol-hover, #111111);
    border: 1px solid var(--luminol-border-subtle, #262626);
    overflow: hidden;
    box-sizing: border-box;
`;

const TrackCanvas = styled.canvas`
    display: block;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
`;

const UploadItemCard = styled.div`
    padding: 10px 12px;
    background: var(--luminol-hover, #161616);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    border-radius: 8px;
`;

const UploadItemTop = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 8px;
`;

const cellJitter = (col: number, row: number): number => {
    const n = Math.sin(col * 127.1 + row * 311.7) * 43758.5453123;
    return n - Math.floor(n);
};

interface PixelProgressBarProps {
    progress: number;
    height?: number;
    phase?: BarPhase;
}

export const PixelProgressBar: React.FC<PixelProgressBarProps> = ({ progress, height = 12, phase = 'uploading' }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const targetRef = useRef(Math.min(1, Math.max(0, progress / 100)));
    const displayedRef = useRef(Math.min(1, Math.max(0, progress / 100)));
    const phaseRef = useRef<BarPhase>(phase);
    const phaseStartRef = useRef<number>(typeof performance !== 'undefined' ? performance.now() : 0);

    targetRef.current = Math.min(1, Math.max(0, progress / 100));
    if (phaseRef.current !== phase) {
        phaseRef.current = phase;
        phaseStartRef.current = typeof performance !== 'undefined' ? performance.now() : 0;
    }

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;

        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        const reducedMotion =
            typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        const isLight =
            typeof document !== 'undefined' && document.documentElement.getAttribute('data-luminol-mode') === 'light';
        const rootRgb =
            (typeof window !== 'undefined' &&
                window.getComputedStyle(document.documentElement).getPropertyValue('--luminol-primary-rgb').trim()) ||
            '56, 189, 248';

        let width = 1;
        let innerHeight = 1;
        let dpr = 1;

        const syncSize = () => {
            const rect = canvas.getBoundingClientRect();
            const nextWidth = Math.max(1, Math.round(rect.width));
            const nextHeight = Math.max(1, Math.round(rect.height));
            const nextDpr = Math.min(window.devicePixelRatio || 1, 2);

            if (nextWidth !== width || nextHeight !== innerHeight || nextDpr !== dpr) {
                width = nextWidth;
                innerHeight = nextHeight;
                dpr = nextDpr;
                canvas.width = Math.round(width * dpr);
                canvas.height = Math.round(innerHeight * dpr);
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                ctx.imageSmoothingEnabled = false;
            }
        };

        syncSize();

        const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => syncSize()) : null;
        observer?.observe(canvas);

        let frameId = 0;

        const render = (now: number) => {
            syncSize();
            ctx.clearRect(0, 0, width, innerHeight);

            const currentPhase = phaseRef.current;
            const phaseElapsed = Math.max(0, now - phaseStartRef.current);

            const target = currentPhase === 'completing' ? 1 : targetRef.current;
            const current = displayedRef.current;
            const smoothed =
                reducedMotion || currentPhase === 'canceling' ? current : current + (target - current) * 0.24;
            displayedRef.current =
                currentPhase === 'canceling' ? current : Math.abs(target - smoothed) < 0.001 ? target : smoothed;

            const step = 4;
            const pixelSize = 3;
            const cols = Math.max(1, Math.ceil(width / step));
            const rows = Math.max(1, Math.ceil(innerHeight / step));
            const ratio = displayedRef.current;
            const filledFloat = ratio * cols;
            const filledCols = ratio > 0 ? Math.max(1, Math.floor(filledFloat)) : 0;

            if (currentPhase === 'canceling') {
                // Dissolve filled pixels in rose-red scatter before collapsing smoothly.
                const dissolve = Math.min(1, phaseElapsed / 300);

                for (let c = 0; c < cols; c++) {
                    const px = c * step;
                    for (let r = 0; r < rows; r++) {
                        if (c < filledCols) {
                            const jitter = cellJitter(c, r);
                            const threshold = jitter * 0.78 + (1 - c / Math.max(1, filledCols)) * 0.22;
                            if (dissolve < threshold) {
                                const alpha = (1 - dissolve) * (0.58 + jitter * 0.34);
                                ctx.fillStyle = `rgba(244, 63, 94, ${alpha.toFixed(2)})`;
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            }
                        } else {
                            ctx.fillStyle = `rgba(255, 255, 255, ${(0.03 * (1 - dissolve)).toFixed(3)})`;
                            ctx.fillRect(px, r * step, pixelSize, pixelSize);
                        }
                    }
                }
            } else if (currentPhase === 'completing') {
                // Bright white-cyan pixel sweep across 100% before collapsing smoothly.
                const shimmer = Math.min(1, phaseElapsed / 240);

                for (let c = 0; c < cols; c++) {
                    const u = c / Math.max(1, cols - 1);
                    const px = c * step;
                    for (let r = 0; r < rows; r++) {
                        const jitter = cellJitter(c, r);
                        const flash = Math.max(0, 1 - Math.abs(u - shimmer * 1.15) * 3.2);
                        if (flash > 0.35) {
                            ctx.fillStyle = `rgba(255, 255, 255, ${(0.65 + flash * 0.3).toFixed(2)})`;
                        } else {
                            const alpha = 0.72 + jitter * 0.22;
                            ctx.fillStyle = `rgba(${rootRgb}, ${alpha.toFixed(2)})`;
                        }
                        ctx.fillRect(px, r * step, pixelSize, pixelSize);
                    }
                }
            } else {
                const sec = now * 0.001;
                const waveSpan = Math.max(16, Math.round(cols * 0.22));
                const cycleCols = cols + waveSpan * 2;
                const waveHeadA = ((sec * 52) % cycleCols) - waveSpan;
                const waveHeadB = ((sec * 52 + cycleCols * 0.5) % cycleCols) - waveSpan;
                const tick = Math.floor(sec * 14);

                for (let c = 0; c < cols; c++) {
                    const px = c * step;

                    if (c < filledCols) {
                        const distFromEdge = filledCols - 1 - c;

                        for (let r = 0; r < rows; r++) {
                            const jitter = cellJitter(c, r);
                            const rowOffset = (jitter - 0.5) * 3.2;
                            const distA = waveHeadA - (c + rowOffset);
                            const distB = waveHeadB - (c + rowOffset);

                            let waveBoost = 0;
                            if (!reducedMotion) {
                                if (distA >= 0 && distA < waveSpan) {
                                    waveBoost = Math.max(waveBoost, 1 - distA / waveSpan);
                                }
                                if (distB >= 0 && distB < waveSpan) {
                                    waveBoost = Math.max(waveBoost, (1 - distB / waveSpan) * 0.85);
                                }
                            }

                            if (distFromEdge === 0 && ratio < 0.995) {
                                const spark = cellJitter(c + tick, r);
                                ctx.fillStyle = spark > 0.28 ? 'rgba(255, 255, 255, 0.96)' : `rgba(${rootRgb}, 0.95)`;
                            } else if (distFromEdge <= 2 && ratio < 0.995) {
                                ctx.fillStyle = jitter > 0.45 ? 'rgba(224, 242, 254, 0.92)' : `rgba(${rootRgb}, 0.9)`;
                            } else if (waveBoost > 0.72 && jitter > 0.22) {
                                ctx.fillStyle = `rgba(255, 255, 255, ${(0.68 + waveBoost * 0.28).toFixed(2)})`;
                            } else if (waveBoost > 0.32) {
                                ctx.fillStyle = `rgba(186, 230, 253, ${(0.55 + waveBoost * 0.35).toFixed(2)})`;
                            } else {
                                const alpha = 0.64 + jitter * 0.24;
                                ctx.fillStyle = `rgba(${rootRgb}, ${alpha.toFixed(2)})`;
                            }

                            ctx.fillRect(px, r * step, pixelSize, pixelSize);
                        }
                    } else {
                        const ahead = c - filledCols;
                        for (let r = 0; r < rows; r++) {
                            if (!reducedMotion && ratio > 0 && ratio < 0.99 && ahead <= 2) {
                                const spark = cellJitter(c * 3 + tick, r * 7);
                                if (spark > 0.62 + ahead * 0.14) {
                                    ctx.fillStyle =
                                        ahead === 0 ? 'rgba(255, 255, 255, 0.82)' : `rgba(${rootRgb}, 0.48)`;
                                    ctx.fillRect(px, r * step, pixelSize, pixelSize);
                                    continue;
                                }
                            }

                            const streamPulse = !reducedMotion ? cellJitter(c - Math.floor(sec * 18), r) > 0.93 : false;
                            ctx.fillStyle = streamPulse
                                ? isLight
                                    ? 'rgba(15, 23, 42, 0.14)'
                                    : 'rgba(255, 255, 255, 0.11)'
                                : isLight
                                ? 'rgba(15, 23, 42, 0.05)'
                                : 'rgba(255, 255, 255, 0.035)';
                            ctx.fillRect(px, r * step, pixelSize, pixelSize);
                        }
                    }
                }
            }

            if (!reducedMotion) {
                frameId = window.requestAnimationFrame(render);
            }
        };

        frameId = window.requestAnimationFrame(render);

        return () => {
            window.cancelAnimationFrame(frameId);
            observer?.disconnect();
        };
    }, [height]);

    return (
        <TrackShell
            $height={height}
            role={'progressbar'}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(progress)}
        >
            <TrackCanvas ref={canvasRef} />
        </TrackShell>
    );
};

interface FileUploadListProps {
    onUserCancelAll?: () => void;
}

const FileUploadList: React.FC<FileUploadListProps> = ({ onUserCancelAll }) => {
    const { close } = useContext(DialogWrapperContext);
    const cancelFileUpload = ServerContext.useStoreActions((actions) => actions.files.cancelFileUpload);
    const clearFileUploads = ServerContext.useStoreActions((actions) => actions.files.clearFileUploads);
    const uploads = ServerContext.useStoreState((state) =>
        Object.entries(state.files.uploads).sort(([a], [b]) => a.localeCompare(b))
    );

    return (
        <div className={'space-y-2.5 mt-4'}>
            {uploads.map(([name, file]) => {
                const safeTotal = Math.max(1, file.total);
                const safeLoaded = Math.min(safeTotal, Math.max(0, file.loaded));
                const pct = Math.min(100, Math.max(0, (safeLoaded / safeTotal) * 100));

                return (
                    <UploadItemCard key={name}>
                        <UploadItemTop>
                            <Code className={'flex-1 truncate'}>{name}</Code>
                            <BannerMeta>
                                <span>
                                    {bytesToString(safeLoaded)} / {bytesToString(file.total)}
                                </span>
                                <PercentText>{Math.round(pct)}%</PercentText>
                            </BannerMeta>
                            <IconCancelButton
                                type={'button'}
                                title={`Cancel ${name}`}
                                aria-label={`Cancel ${name}`}
                                data-luminol-ripple='false'
                                onClick={() => {
                                    if (uploads.length === 1) {
                                        onUserCancelAll?.();
                                    }
                                    cancelFileUpload(name);
                                }}
                            >
                                <LuminolIcon icon={X} size={16} reducedMotion={'always'} />
                            </IconCancelButton>
                        </UploadItemTop>
                        <PixelProgressBar progress={pct} height={10} />
                    </UploadItemCard>
                );
            })}
            <Dialog.Footer>
                <Button.Danger
                    variant={Button.Variants.Secondary}
                    onClick={() => {
                        onUserCancelAll?.();
                        clearFileUploads();
                        close();
                    }}
                >
                    Cancel Uploads
                </Button.Danger>
                <Button.Text onClick={close}>Close</Button.Text>
            </Dialog.Footer>
        </div>
    );
};

const FileUploadListDialog = asDialog({
    title: 'File Uploads',
    description: 'The following files are being uploaded to your server.',
})(FileUploadList);

interface Snapshot {
    label: string;
    uploadedBytes: number;
    totalBytes: number;
    percent: number;
}

export default () => {
    const open = useSignal(false);
    const clearFileUploads = ServerContext.useStoreActions((actions) => actions.files.clearFileUploads);

    const uploads = ServerContext.useStoreState((state) => state.files.uploads);
    const entries = Object.entries(uploads);
    const count = entries.length;

    const totalBytes = entries.reduce((sum, [, file]) => sum + file.total, 0);
    const uploadedBytes = entries.reduce((sum, [, file]) => sum + Math.min(file.total, Math.max(0, file.loaded)), 0);
    const overallPercent = totalBytes > 0 ? Math.min(100, Math.max(0, (uploadedBytes / totalBytes) * 100)) : 0;

    const [mounted, setMounted] = useState(count > 0);
    const [expanded, setExpanded] = useState(count > 0);
    const [phase, setPhase] = useState<BarPhase>('uploading');
    const wasCanceledRef = useRef(false);
    const prevCountRef = useRef(count);
    const snapshotRef = useRef<Snapshot>({
        label: '',
        uploadedBytes: 0,
        totalBytes: 0,
        percent: 0,
    });

    if (count > 0) {
        const nextLabel =
            count === 1
                ? `Uploading ${entries[0][0]}`
                : `Uploading ${count} files (${entries
                      .slice(0, 2)
                      .map(([n]) => n)
                      .join(', ')}${count > 2 ? '...' : ''})`;

        snapshotRef.current = {
            label: nextLabel,
            uploadedBytes,
            totalBytes,
            percent: overallPercent,
        };
    }

    useEffect(() => {
        let collapseTimer: number | undefined;
        let unmountTimer: number | undefined;
        let rafId: number | undefined;

        if (count > 0) {
            wasCanceledRef.current = false;
            setPhase('uploading');
            setMounted(true);
            rafId = window.requestAnimationFrame(() => {
                setExpanded(true);
            });
        } else if (prevCountRef.current > 0) {
            open.value = false;
            const canceled = wasCanceledRef.current || snapshotRef.current.percent < 99;
            wasCanceledRef.current = false;

            if (canceled) {
                setPhase('canceling');
                collapseTimer = window.setTimeout(() => {
                    setExpanded(false);
                }, 280);
                unmountTimer = window.setTimeout(() => {
                    setMounted(false);
                    setPhase('uploading');
                }, 530);
            } else {
                snapshotRef.current = {
                    ...snapshotRef.current,
                    uploadedBytes: snapshotRef.current.totalBytes,
                    percent: 100,
                };
                setPhase('completing');
                collapseTimer = window.setTimeout(() => {
                    setExpanded(false);
                }, 200);
                unmountTimer = window.setTimeout(() => {
                    setMounted(false);
                    setPhase('uploading');
                }, 450);
            }
        }

        prevCountRef.current = count;

        return () => {
            if (rafId !== undefined) window.cancelAnimationFrame(rafId);
            if (collapseTimer !== undefined) window.clearTimeout(collapseTimer);
            if (unmountTimer !== undefined) window.clearTimeout(unmountTimer);
        };
    }, [count]);

    const display = snapshotRef.current;
    const statusTitle =
        phase === 'canceling' ? 'Upload canceled' : phase === 'completing' ? 'Upload complete' : display.label;

    return (
        <>
            {mounted && (
                <CollapseShell $expanded={expanded}>
                    <CollapseInner>
                        <BannerWrap
                            $phase={phase}
                            role={'button'}
                            tabIndex={phase === 'uploading' ? 0 : -1}
                            title={phase === 'uploading' ? 'Click to view upload details' : undefined}
                            data-luminol-ripple='false'
                            onClick={() => {
                                if (phase === 'uploading' && count > 0) {
                                    open.value = true;
                                }
                            }}
                            onKeyDown={(e) => {
                                if (phase === 'uploading' && count > 0 && (e.key === 'Enter' || e.key === ' ')) {
                                    e.preventDefault();
                                    open.value = true;
                                }
                            }}
                        >
                            <BannerHeader>
                                <BannerTitleGroup>
                                    <UploadBadge $phase={phase}>
                                        <LuminolIcon
                                            icon={
                                                phase === 'canceling' ? X : phase === 'completing' ? Check : CloudUpload
                                            }
                                            size={14}
                                            reducedMotion={'always'}
                                        />
                                    </UploadBadge>
                                    <BannerTitle $phase={phase}>{statusTitle}</BannerTitle>
                                </BannerTitleGroup>
                                <BannerMeta>
                                    {phase !== 'canceling' && (
                                        <span className={'hidden sm:inline'}>
                                            {bytesToString(display.uploadedBytes)} / {bytesToString(display.totalBytes)}
                                        </span>
                                    )}
                                    <PercentText $phase={phase}>
                                        {phase === 'canceling' ? 'Canceled' : `${Math.round(display.percent)}%`}
                                    </PercentText>
                                    {phase === 'uploading' && count > 0 && (
                                        <IconCancelButton
                                            type={'button'}
                                            title={'Cancel uploads'}
                                            aria-label={'Cancel uploads'}
                                            data-luminol-ripple='false'
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                wasCanceledRef.current = true;
                                                clearFileUploads();
                                            }}
                                        >
                                            <LuminolIcon icon={X} size={15} reducedMotion={'always'} />
                                        </IconCancelButton>
                                    )}
                                </BannerMeta>
                            </BannerHeader>
                            <PixelProgressBar progress={display.percent} height={12} phase={phase} />
                        </BannerWrap>
                    </CollapseInner>
                </CollapseShell>
            )}
            <FileUploadListDialog
                open={open.value}
                onClose={() => (open.value = false)}
                onUserCancelAll={() => {
                    wasCanceledRef.current = true;
                }}
            />
        </>
    );
};
