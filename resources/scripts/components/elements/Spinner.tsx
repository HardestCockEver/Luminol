import React, { Suspense } from 'react';
import { Spin } from 'antd';
import type { SpinProps } from 'antd';
import ErrorBoundary from '@/components/elements/ErrorBoundary';

export type SpinnerSize = 'small' | 'base' | 'large';

interface Props {
    size?: SpinnerSize;
    centered?: boolean;
    isBlue?: boolean;
    fullscreen?: boolean;
}

interface SuspenseProps extends Props {
    children: React.ReactNode;
}

interface Spinner extends React.FC<Props> {
    Size: Record<'SMALL' | 'BASE' | 'LARGE', SpinnerSize>;
    Suspense: React.FC<SuspenseProps>;
}

const spinSize: Record<SpinnerSize, SpinProps['size']> = {
    small: 'small',
    base: 'medium',
    large: 'large',
};

const Spinner: Spinner = ({ centered, fullscreen = false, size = 'base' }) => {
    const spinner = (
        <Spin
            size={spinSize[size]}
            fullscreen={fullscreen}
            className={fullscreen ? 'luminol-page-spinner' : undefined}
            styles={fullscreen ? { root: { background: 'var(--luminol-background)' } } : undefined}
            aria-label={'Loading'}
        />
    );

    return centered && !fullscreen ? <div className={'luminol-spinner'}>{spinner}</div> : spinner;
};
Spinner.displayName = 'Spinner';

Spinner.Size = {
    SMALL: 'small',
    BASE: 'base',
    LARGE: 'large',
};

Spinner.Suspense = ({ children, centered = true, size = Spinner.Size.LARGE, ...props }) => (
    <Suspense fallback={<Spinner centered={centered} size={size} {...props} />}>
        <ErrorBoundary>{children}</ErrorBoundary>
    </Suspense>
);
Spinner.Suspense.displayName = 'Spinner.Suspense';

export default Spinner;
