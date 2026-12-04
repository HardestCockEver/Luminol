import React, { useEffect, useRef } from 'react';
import styled from 'styled-components/macro';

interface Props {
    variant: 'white' | 'white-exit' | 'yellow' | 'blue' | 'red';
    durationMs: number;
}

const Canvas = styled.canvas<{ $underContent?: boolean }>`
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    z-index: ${(props) => (props.$underContent ? 0 : 26)};
    pointer-events: none;
    border-radius: inherit;
    image-rendering: pixelated;
`;

const cellJitter = (col: number, row: number): number => {
    const n = Math.sin(col * 127.1 + row * 311.7) * 43758.5453123;
    return n - Math.floor(n);
};

const PixelWipeOverlay: React.FC<Props> = ({ variant, durationMs }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return undefined;

        if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return undefined;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) return undefined;

        const isLight =
            typeof document !== 'undefined' && document.documentElement.getAttribute('data-luminol-mode') === 'light';
        const neutralRgb = isLight ? '14, 165, 233' : '255, 255, 255';

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(1, Math.round(rect.width));
        const height = Math.max(1, Math.round(rect.height));

        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.scale(dpr, dpr);
        ctx.imageSmoothingEnabled = false;

        // Small crisp 4x4 pixel blocks on a 5px grid (1px gap between blocks).
        const step = 5;
        const pixelSize = 4;
        const cols = Math.ceil(width / step);
        const rows = Math.ceil(height / step);
        const invCols = 1 / Math.max(1, cols - 1);

        const start = performance.now();
        let frameId = 0;

        const renderFrame = (now: number) => {
            const t = Math.min(1, (now - start) / durationMs);
            ctx.clearRect(0, 0, width, height);

            if (variant === 'white') {
                // Phase 1 (0 -> 0.64): tiny white pixels race horizontally left -> right, filling to the very end.
                // Phase 2 (0.64 -> 1.0): filled pixels sparkle/dissolve out to reveal the file row.
                if (t <= 0.64) {
                    const fillProgress = (t / 0.64) * 1.22;

                    for (let c = 0; c < cols; c++) {
                        const u = c * invCols;
                        if (u > fillProgress) break;

                        const px = c * step;
                        for (let r = 0; r < rows; r++) {
                            const jitter = cellJitter(c, r);
                            const threshold = u + jitter * 0.2;
                            if (fillProgress >= threshold) {
                                const age = fillProgress - threshold;
                                const alpha = age < 0.14 ? 0.92 : 0.34 + jitter * 0.24;
                                ctx.fillStyle = `rgba(${neutralRgb}, ${alpha.toFixed(2)})`;
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            }
                        }
                    }
                } else {
                    const dissolve = (t - 0.64) / 0.36;

                    for (let c = 0; c < cols; c++) {
                        const u = c * invCols;
                        const px = c * step;
                        for (let r = 0; r < rows; r++) {
                            const jitter = cellJitter(c, r);
                            const clearAt = u * 0.35 + jitter * 0.65;
                            if (dissolve < clearAt) {
                                const alpha = (1 - dissolve) * (0.38 + jitter * 0.24);
                                ctx.fillStyle = `rgba(${neutralRgb}, ${alpha.toFixed(2)})`;
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            }
                        }
                    }
                }
            } else if (variant === 'white-exit') {
                // Move-out (white-exit): tiny white pixels race horizontally left -> right to the end,
                // then scatter out as the row glides away into the destination folder.
                if (t <= 0.8) {
                    const fillProgress = (t / 0.8) * 1.2;

                    for (let c = 0; c < cols; c++) {
                        const u = c * invCols;
                        if (u > fillProgress) break;

                        const px = c * step;
                        for (let r = 0; r < rows; r++) {
                            const jitter = cellJitter(c, r);
                            const threshold = u + jitter * 0.18;
                            if (fillProgress >= threshold) {
                                const age = fillProgress - threshold;
                                const alpha = age < 0.14 ? 0.94 : 0.44 + jitter * 0.26;
                                ctx.fillStyle = `rgba(${neutralRgb}, ${alpha.toFixed(2)})`;
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            }
                        }
                    }
                } else {
                    const fade = (t - 0.8) / 0.2;

                    for (let c = 0; c < cols; c++) {
                        const px = c * step;
                        for (let r = 0; r < rows; r++) {
                            const jitter = cellJitter(c, r);
                            if (fade < 0.35 + jitter * 0.65) {
                                const alpha = (1 - fade) * (0.55 + jitter * 0.25);
                                ctx.fillStyle = `rgba(${neutralRgb}, ${alpha.toFixed(2)})`;
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            }
                        }
                    }
                }
            } else if (variant === 'yellow') {
                // Download (yellow): a crisp golden-yellow pixel band glides smoothly left -> right
                // underneath the row content without ever covering or hiding the text.
                const bandWidth = 0.28;
                const head = -0.02 + t * (1 + bandWidth + 0.14);

                for (let c = 0; c < cols; c++) {
                    const u = c * invCols;
                    const px = c * step;

                    if (u > head + 0.04 || u < head - bandWidth - 0.12) {
                        continue;
                    }

                    for (let r = 0; r < rows; r++) {
                        const jitter = cellJitter(c, r);
                        const localHead = head - jitter * 0.09;
                        const distBehind = localHead - u;

                        if (distBehind >= 0 && distBehind <= bandWidth) {
                            const progressInBand = 1 - distBehind / bandWidth;
                            if (distBehind < 0.035) {
                                ctx.fillStyle = 'rgba(254, 240, 138, 0.52)';
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            } else if (progressInBand > jitter * 0.55) {
                                const alpha = (0.14 + progressInBand * 0.34).toFixed(2);
                                ctx.fillStyle = `rgba(250, 204, 21, ${alpha})`;
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            }
                        }
                    }
                }
            } else if (variant === 'blue') {
                // Backup complete (ocean blue): a crisp ocean-blue pixel wave sweeps horizontally
                // left -> right underneath the backup card content without hiding its text.
                const bandWidth = 0.3;
                const head = -0.02 + t * (1 + bandWidth + 0.14);

                for (let c = 0; c < cols; c++) {
                    const u = c * invCols;
                    const px = c * step;

                    if (u > head + 0.04 || u < head - bandWidth - 0.12) {
                        continue;
                    }

                    for (let r = 0; r < rows; r++) {
                        const jitter = cellJitter(c, r);
                        const localHead = head - jitter * 0.09;
                        const distBehind = localHead - u;

                        if (distBehind >= 0 && distBehind <= bandWidth) {
                            const progressInBand = 1 - distBehind / bandWidth;
                            if (distBehind < 0.04) {
                                ctx.fillStyle = 'rgba(125, 211, 252, 0.6)';
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            } else if (progressInBand > jitter * 0.52) {
                                const alpha = (0.16 + progressInBand * 0.38).toFixed(2);
                                ctx.fillStyle = `rgba(14, 165, 233, ${alpha})`;
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            }
                        }
                    }
                }
            } else {
                // Delete (red): tiny red pixels race horizontally left -> right, filling the entire row to the end,
                // then scatter slightly right before the row is removed.
                if (t <= 0.82) {
                    const fillProgress = (t / 0.82) * 1.2;

                    for (let c = 0; c < cols; c++) {
                        const u = c * invCols;
                        if (u > fillProgress) break;

                        const px = c * step;
                        for (let r = 0; r < rows; r++) {
                            const jitter = cellJitter(c, r);
                            const threshold = u + jitter * 0.18;
                            if (fillProgress >= threshold) {
                                const age = fillProgress - threshold;
                                if (age < 0.14) {
                                    ctx.fillStyle = 'rgba(255, 92, 106, 0.95)';
                                } else {
                                    const alpha = 0.52 + jitter * 0.28;
                                    ctx.fillStyle = `rgba(239, 68, 68, ${alpha.toFixed(2)})`;
                                }
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            }
                        }
                    }
                } else {
                    const fade = (t - 0.82) / 0.18;

                    for (let c = 0; c < cols; c++) {
                        const px = c * step;
                        for (let r = 0; r < rows; r++) {
                            const jitter = cellJitter(c, r);
                            if (fade < 0.35 + jitter * 0.65) {
                                const alpha = (1 - fade) * (0.6 + jitter * 0.25);
                                ctx.fillStyle = `rgba(239, 68, 68, ${alpha.toFixed(2)})`;
                                ctx.fillRect(px, r * step, pixelSize, pixelSize);
                            }
                        }
                    }
                }
            }

            if (t < 1) {
                frameId = window.requestAnimationFrame(renderFrame);
            }
        };

        frameId = window.requestAnimationFrame(renderFrame);

        return () => window.cancelAnimationFrame(frameId);
    }, [variant, durationMs]);

    return <Canvas ref={canvasRef} $underContent={variant === 'yellow' || variant === 'blue'} aria-hidden={'true'} />;
};

export default PixelWipeOverlay;
