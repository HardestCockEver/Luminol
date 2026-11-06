import React from 'react';
import { Card, Typography } from 'antd';
import FlashMessageRender from '@/components/FlashMessageRender';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';

type Props = Readonly<
    React.HTMLAttributes<HTMLDivElement> & {
        title?: string;
        borderColor?: string;
        showFlashes?: string | boolean;
        showLoadingOverlay?: boolean;
    }
>;

const ContentBox = ({ title, borderColor, showFlashes, showLoadingOverlay, children, ...props }: Props) => (
    <div {...props}>
        {title && (
            <Typography.Title level={2} className={'luminol-content-box__title'}>
                {title}
            </Typography.Title>
        )}
        {showFlashes && (
            <FlashMessageRender byKey={typeof showFlashes === 'string' ? showFlashes : undefined} className={'mb-4'} />
        )}
        <Card
            className={'luminol-content-box'}
            styles={{ body: { position: 'relative', padding: 20 } }}
            style={borderColor ? { borderTop: `4px solid ${borderColor}` } : undefined}
        >
            <SpinnerOverlay visible={showLoadingOverlay || false} />
            {children}
        </Card>
    </div>
);

export default ContentBox;
