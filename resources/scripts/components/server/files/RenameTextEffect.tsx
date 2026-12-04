import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { RENAME_TEXT_ANIMATION_MS } from '@/components/server/files/archiveHighlight';

interface Props {
    from: string;
    to: string;
    onComplete: () => void;
}

interface Segment {
    settled: string;
    head: string;
    tail: string;
}

const PIXEL_GLYPHS = ['█', '▓', '▒', '░', '▪', '▫'];

const Wrap = styled.span`
    display: inline;
    white-space: pre;
`;

const SettledSpan = styled.span`
    color: var(--luminol-text, #ffffff);
`;

const HeadSpan = styled.span`
    color: var(--luminol-primary-light, #7dd3fc);
    background: rgba(var(--luminol-primary-rgb), 0.16);
    border-radius: 2px;
`;

const TailSpan = styled.span`
    color: var(--luminol-text-muted, #737373);
`;

const RenameTextEffect: React.FC<Props> = ({ from, to, onComplete }) => {
    const [segment, setSegment] = useState<Segment>(() => ({
        settled: '',
        head: PIXEL_GLYPHS[0],
        tail: from.slice(1),
    }));

    useEffect(() => {
        if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            onComplete();
            return undefined;
        }

        const maxLen = Math.max(from.length, to.length, 1);
        const start = performance.now();
        let frameId = 0;

        const tick = (now: number) => {
            const elapsed = now - start;
            const t = Math.min(1, elapsed / RENAME_TEXT_ANIMATION_MS);
            const eased = 1 - Math.pow(1 - t, 2.1);

            if (t >= 1) {
                onComplete();
                return;
            }

            const cursor = eased * (maxLen + 2);
            const lockedCount = Math.min(to.length, Math.max(0, Math.floor(cursor)));
            const headSpanWidth = 2;
            const stepSeed = Math.floor(elapsed / 32);

            const settled = to.slice(0, lockedCount);

            let head = '';
            const headEnd = Math.min(maxLen, lockedCount + headSpanWidth);
            for (let i = lockedCount; i < headEnd; i++) {
                const glyphIdx = (i * 5 + stepSeed) % PIXEL_GLYPHS.length;
                head += PIXEL_GLYPHS[glyphIdx];
            }

            const tail = headEnd < from.length ? from.slice(headEnd) : '';

            setSegment({ settled, head, tail });
            frameId = window.requestAnimationFrame(tick);
        };

        frameId = window.requestAnimationFrame(tick);
        return () => window.cancelAnimationFrame(frameId);
    }, [from, to, onComplete]);

    return (
        <Wrap>
            {segment.settled && <SettledSpan>{segment.settled}</SettledSpan>}
            {segment.head && <HeadSpan>{segment.head}</HeadSpan>}
            {segment.tail && <TailSpan>{segment.tail}</TailSpan>}
        </Wrap>
    );
};

export default RenameTextEffect;
