import React, { useEffect, useState } from 'react';

type Duration = `duration-${number}`;

interface Props {
    as?: React.ElementType;
    duration?: Duration | [Duration, Duration];
    show: boolean;
    children: React.ReactNode;
}

const parseDuration = (value: Duration) => Number(value.replace('duration-', '')) || 200;

export default ({ children, duration, as: Component = 'div', show }: Props) => {
    const [enterDuration, exitDuration]: [Duration, Duration] = Array.isArray(duration)
        ? duration
        : !duration
        ? ['duration-200', 'duration-100']
        : [duration, duration];

    const [mounted, setMounted] = useState(show);

    useEffect(() => {
        if (show) {
            setMounted(true);
            return undefined;
        }

        const timeout = window.setTimeout(() => setMounted(false), parseDuration(exitDuration));
        return () => window.clearTimeout(timeout);
    }, [show, exitDuration]);

    if (!mounted) return null;

    return React.createElement(
        Component,
        {
            style: {
                opacity: show ? 1 : 0,
                transition: `opacity ${parseDuration(show ? enterDuration : exitDuration)}ms ease-${
                    show ? 'out' : 'in'
                }`,
            },
        },
        children
    );
};
