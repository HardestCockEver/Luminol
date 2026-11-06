import React, { useEffect, useRef, useState } from 'react';
import { Progress } from 'antd';
import { useStoreActions, useStoreState } from 'easy-peasy';
import colors from '@/assets/luminol-colors.json';

type Timer = ReturnType<typeof setTimeout>;

export default () => {
    const [fading, setFading] = useState(false);
    const progress = useStoreState((state) => state.progress.progress);
    const continuous = useStoreState((state) => state.progress.continuous);
    const setProgress = useStoreActions((actions) => actions.progress.setProgress);

    const latestProgress = useRef(progress);
    latestProgress.current = progress;

    useEffect(() => {
        if (!continuous) return;

        const interval = setInterval(() => {
            const current = latestProgress.current || 0;
            if (current < 90) {
                setProgress(Math.min(90, current + Math.max(0.25, (90 - current) * 0.06)));
            }
        }, 240);

        return () => clearInterval(interval);
    }, [continuous, setProgress]);

    useEffect(() => {
        setFading(false);
        if (continuous || progress !== 100) return;

        const fadeTimeout: Timer = setTimeout(() => setFading(true), 400);
        const resetTimeout: Timer = setTimeout(() => setProgress(undefined), 650);

        return () => {
            clearTimeout(fadeTimeout);
            clearTimeout(resetTimeout);
        };
    }, [continuous, progress, setProgress]);

    const visible = !fading && (continuous || (progress || 0) > 0);

    return (
        <div
            className={`luminol-progress-bar${visible ? ' luminol-progress-bar--visible' : ''}`}
            aria-hidden={!visible}
        >
            <Progress
                aria-label={'Loading'}
                percent={progress || 0}
                showInfo={false}
                size={['100%', 2]}
                strokeColor={colors.accent[500]}
                railColor={'transparent'}
                strokeLinecap={'butt'}
                status={'normal'}
            />
        </div>
    );
};
