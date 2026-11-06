import React from 'react';
import Spinner, { SpinnerSize } from '@/components/elements/Spinner';
import Fade from '@/components/elements/Fade';

interface Props {
    visible: boolean;
    fixed?: boolean;
    size?: SpinnerSize;
    backgroundOpacity?: number;
}

const SpinnerOverlay: React.FC<Props> = ({ size, fixed, visible, backgroundOpacity, children }) => (
    <Fade timeout={150} in={visible} unmountOnExit>
        <div
            className={`luminol-spinner-overlay ${fixed ? 'luminol-spinner-overlay--fixed' : ''}`}
            style={{ background: `rgba(var(--luminol-background-rgb), ${backgroundOpacity ?? 0.45})` }}
        >
            <Spinner size={size} />
            {children &&
                (typeof children === 'string' ? (
                    <p className={'luminol-spinner-overlay__label'}>{children}</p>
                ) : (
                    children
                ))}
        </div>
    </Fade>
);

export default SpinnerOverlay;
