import React from 'react';
import styled, { keyframes } from 'styled-components/macro';

const shimmerWave = keyframes`
    0% {
        transform: translate3d(-100%, 0, 0);
    }
    100% {
        transform: translate3d(100%, 0, 0);
    }
`;

export const ShimmerBlock = styled.span<{
    $width?: string;
    $height?: string;
    $radius?: string;
}>`
    position: relative;
    display: block;
    width: ${(props) => props.$width || '100%'};
    height: ${(props) => props.$height || '12px'};
    border-radius: ${(props) => props.$radius || '6px'};
    background: var(--luminol-hover, #252525);
    overflow: hidden;

    &::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 255, 255, 0.08) 50%,
            rgba(255, 255, 255, 0) 100%
        );
        will-change: transform;
        animation: ${shimmerWave} 1.35s cubic-bezier(0.4, 0, 0.2, 1) infinite;
    }

    html[data-luminol-mode='light'] &::after {
        background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 255, 255, 0.65) 50%,
            rgba(255, 255, 255, 0) 100%
        );
    }

    @media (prefers-reduced-motion: reduce) {
        &::after {
            animation: none;
        }
    }
`;

const KeySkeletonStack = styled.div`
    display: grid;
    gap: 10px;
`;

const KeySkeletonCard = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 12px;
    background: var(--luminol-elevated, #202020);
    border: 1px solid var(--luminol-border-subtle, #303030);
    border-radius: 10px;
`;

const KeySkeletonBody = styled.div`
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 7px;
`;

export const KeyCardSkeletonList: React.FC<{ count?: number }> = ({ count = 3 }) => (
    <KeySkeletonStack role={'status'} aria-label={'Loading items'}>
        {Array.from({ length: count }).map((_, idx) => (
            <KeySkeletonCard key={idx}>
                <KeySkeletonBody>
                    <ShimmerBlock $width={idx % 2 === 0 ? '44%' : '56%'} $height={'13px'} />
                    <ShimmerBlock $width={idx % 2 === 0 ? '74%' : '66%'} $height={'18px'} $radius={'5px'} />
                    <ShimmerBlock $width={'34%'} $height={'10px'} />
                </KeySkeletonBody>
                <ShimmerBlock $width={'58px'} $height={'30px'} $radius={'7px'} />
            </KeySkeletonCard>
        ))}
    </KeySkeletonStack>
);

const ActivitySurface = styled.div`
    overflow: hidden;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border, #2e2e2e);
    border-radius: 10px;
`;

const ActivityRow = styled.div`
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 16px;
    border-bottom: 1px solid var(--luminol-border, #2e2e2e);

    &:last-child {
        border-bottom: 0;
    }
`;

const AvatarCircle = styled(ShimmerBlock)`
    display: none;
    flex: none;
    width: 40px;
    height: 40px;
    border-radius: 999px;

    @media (min-width: 640px) {
        display: block;
    }
`;

const ActivityLines = styled.div`
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
`;

const TITLE_WIDTHS = ['38%', '46%', '34%', '42%', '36%', '44%'];
const DESC_WIDTHS = ['72%', '60%', '78%', '66%', '70%', '58%'];

export const ActivityLogSkeletonList: React.FC<{ count?: number }> = ({ count = 6 }) => (
    <ActivitySurface role={'status'} aria-label={'Loading activity logs'}>
        {Array.from({ length: count }).map((_, idx) => (
            <ActivityRow key={idx}>
                <AvatarCircle />
                <ActivityLines>
                    <ShimmerBlock $width={TITLE_WIDTHS[idx % TITLE_WIDTHS.length]} $height={'13px'} />
                    <ShimmerBlock $width={DESC_WIDTHS[idx % DESC_WIDTHS.length]} $height={'12px'} />
                    <ShimmerBlock $width={'26%'} $height={'10px'} />
                </ActivityLines>
            </ActivityRow>
        ))}
    </ActivitySurface>
);
