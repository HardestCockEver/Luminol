import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import BoringAvatar, { AvatarProps } from 'boring-avatars';
import styled from 'styled-components/macro';
import { X } from 'lucide';
import { useStoreState } from '@/state/hooks';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

const palette = ['#FFAD08', '#EDD75A', '#73B06F', '#0C8F8F', '#587291'];

type Props = Omit<AvatarProps, 'colors'> & {
    src?: string | null;
    previewable?: boolean;
    label?: string;
};

const InteractiveWrap = styled.span`
    display: inline-flex;
    width: 100%;
    height: 100%;
    border-radius: 999px;
    cursor: zoom-in;
    -webkit-tap-highlight-color: transparent;
    transition: transform 150ms cubic-bezier(0.22, 1, 0.36, 1), filter 150ms ease;

    &:hover {
        filter: brightness(1.06);
    }

    &:active {
        transform: scale(0.95);
    }
`;

const LightboxBackdrop = styled.div<{ $visible: boolean }>`
    position: fixed;
    inset: 0;
    z-index: 2600;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    background: rgba(0, 0, 0, 0.82);
    -webkit-backdrop-filter: blur(8px);
    backdrop-filter: blur(8px);
    opacity: ${(p) => (p.$visible ? 1 : 0)};
    cursor: zoom-out;
    transition: opacity ${(p) => (p.$visible ? '260ms ease' : '210ms ease')};

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`;

const LightboxClose = styled.button`
    position: fixed;
    top: 16px;
    right: 16px;
    z-index: 2610;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    padding: 0;
    border: 1px solid rgba(255, 255, 255, 0.14);
    border-radius: 999px;
    background: rgba(24, 24, 24, 0.75);
    color: #f0f0f0;
    cursor: pointer;
    transition: background-color 140ms ease, transform 140ms ease;

    &:hover {
        background: rgba(42, 42, 42, 0.92);
    }

    &:active {
        transform: scale(0.94);
    }
`;

const LightboxStage = styled.div`
    position: relative;
    border-radius: 999px;
    overflow: hidden;
    box-shadow: 0 28px 72px rgba(0, 0, 0, 0.72), 0 0 0 2px rgba(255, 255, 255, 0.14);
    background: #1c1c1c;
    cursor: default;
    will-change: transform, opacity;
    backface-visibility: hidden;

    svg,
    img {
        width: 100% !important;
        height: 100% !important;
        object-fit: cover;
        display: block;
    }
`;

const LightboxCaption = styled.div<{ $visible: boolean }>`
    margin-top: 16px;
    padding: 5px 14px;
    border-radius: 999px;
    background: rgba(24, 24, 24, 0.78);
    border: 1px solid rgba(255, 255, 255, 0.12);
    color: #f0f0f0;
    font-size: 13px;
    font-weight: 500;
    letter-spacing: -0.01em;
    pointer-events: none;
    opacity: ${(p) => (p.$visible ? 1 : 0)};
    transform: translate3d(0, ${(p) => (p.$visible ? '0' : '6px')}, 0);
    transition: opacity 200ms ease 60ms, transform 220ms cubic-bezier(0.16, 1, 0.3, 1) 60ms;
`;

const getTargetSize = () => {
    if (typeof window === 'undefined') return 256;
    return Math.min(264, Math.round(Math.min(window.innerWidth, window.innerHeight) * 0.68));
};

const computeDelta = (el: HTMLElement | null, targetSize: number) => {
    if (!el || typeof window === 'undefined') {
        return { dx: 0, dy: 0, scale: 0.84, valid: false };
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
        return { dx: 0, dy: 0, scale: 0.84, valid: false };
    }
    const cx = window.innerWidth / 2;
    const cy = window.innerHeight / 2;
    const sx = rect.left + rect.width / 2;
    const sy = rect.top + rect.height / 2;
    return {
        dx: sx - cx,
        dy: sy - cy,
        scale: Math.max(0.08, rect.width / targetSize),
        valid: true,
    };
};

const renderGraphic = (
    src: string | null | undefined,
    failed: boolean,
    onFail: () => void,
    variant: AvatarProps['variant'],
    size: AvatarProps['size'],
    rest: Omit<AvatarProps, 'colors' | 'variant' | 'size'>
) => {
    if (src && !failed) {
        const cssSize = typeof size === 'number' ? `${size}px` : size || '100%';
        return (
            <img
                src={src}
                alt={''}
                style={{
                    width: cssSize,
                    height: cssSize,
                    objectFit: 'cover',
                    display: 'block',
                }}
                onError={onFail}
            />
        );
    }

    return <BoringAvatar colors={palette} variant={variant} size={size} {...rest} />;
};

const _Avatar = ({ variant = 'beam', src, size, previewable = true, label, ...props }: Props) => {
    const [failed, setFailed] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [visible, setVisible] = useState(false);
    const [targetSize, setTargetSize] = useState(getTargetSize);
    const [stageStyle, setStageStyle] = useState<React.CSSProperties>({});

    const wrapRef = useRef<HTMLSpanElement>(null);
    const closeTimerRef = useRef<number | null>(null);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    useEffect(() => {
        return () => {
            if (closeTimerRef.current !== null) {
                window.clearTimeout(closeTimerRef.current);
            }
        };
    }, []);

    const closePreview = useCallback(() => {
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
        }
        const sizeNow = getTargetSize();
        const delta = computeDelta(wrapRef.current, sizeNow);
        setVisible(false);
        setStageStyle({
            width: `${sizeNow}px`,
            height: `${sizeNow}px`,
            opacity: delta.valid ? 0.35 : 0,
            transform: delta.valid
                ? `translate3d(${delta.dx}px, ${delta.dy}px, 0) scale(${delta.scale})`
                : 'translate3d(0, 8px, 0) scale(0.86)',
            transition: 'transform 240ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms ease',
        });

        closeTimerRef.current = window.setTimeout(() => {
            setMounted(false);
            closeTimerRef.current = null;
        }, 245);
    }, []);

    const openPreview = useCallback((e: React.MouseEvent<HTMLElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }

        const sizeNow = getTargetSize();
        const delta = computeDelta(wrapRef.current, sizeNow);
        setTargetSize(sizeNow);
        setStageStyle({
            width: `${sizeNow}px`,
            height: `${sizeNow}px`,
            opacity: 0.85,
            transform: `translate3d(${delta.dx}px, ${delta.dy}px, 0) scale(${delta.scale})`,
            transition: 'none',
        });
        setMounted(true);

        window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
                setVisible(true);
                setStageStyle({
                    width: `${sizeNow}px`,
                    height: `${sizeNow}px`,
                    opacity: 1,
                    transform: 'translate3d(0, 0, 0) scale(1)',
                    transition: 'transform 360ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease',
                });
            });
        });
    }, []);

    useEffect(() => {
        if (!mounted) return undefined;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                e.stopImmediatePropagation();
                closePreview();
            }
        };

        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
    }, [mounted, closePreview]);

    const content = renderGraphic(src, failed, () => setFailed(true), variant, size, props);

    if (!previewable) {
        return content;
    }

    return (
        <>
            <InteractiveWrap
                ref={wrapRef}
                role={'button'}
                tabIndex={0}
                aria-label={label ? `View ${label} avatar` : 'View avatar'}
                onClick={openPreview}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        e.stopPropagation();
                        openPreview(e as unknown as React.MouseEvent<HTMLElement>);
                    }
                }}
            >
                {content}
            </InteractiveWrap>
            {mounted &&
                typeof document !== 'undefined' &&
                createPortal(
                    <LightboxBackdrop
                        $visible={visible}
                        data-luminol-avatar-lightbox={'true'}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                            e.stopPropagation();
                            closePreview();
                        }}
                    >
                        <LightboxClose
                            type={'button'}
                            aria-label={'Close avatar preview'}
                            onClick={(e) => {
                                e.stopPropagation();
                                closePreview();
                            }}
                        >
                            <LuminolIcon icon={X} size={17} reducedMotion={'always'} />
                        </LightboxClose>
                        <LightboxStage style={stageStyle} onClick={(e) => e.stopPropagation()}>
                            {renderGraphic(src, failed, () => setFailed(true), variant, targetSize, props)}
                        </LightboxStage>
                        {label && <LightboxCaption $visible={visible}>{label}</LightboxCaption>}
                    </LightboxBackdrop>,
                    document.body
                )}
        </>
    );
};

const _UserAvatar = ({ variant = 'beam', src, label, ...props }: Omit<Props, 'name'>) => {
    const uuid = useStoreState((state) => state.user.data?.uuid);
    const username = useStoreState((state) => state.user.data?.username);
    const avatarUrl = useStoreState((state) => state.user.data?.avatarUrl);

    return (
        <_Avatar
            name={uuid || 'system'}
            src={src !== undefined ? src : avatarUrl}
            label={label !== undefined ? label : username}
            variant={variant}
            {...props}
        />
    );
};

_Avatar.displayName = 'Avatar';
_UserAvatar.displayName = 'Avatar.User';

const Avatar = Object.assign(_Avatar, {
    User: _UserAvatar,
});

export default Avatar;
