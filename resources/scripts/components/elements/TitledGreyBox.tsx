import React, { memo } from 'react';
import { Card, Typography } from 'antd';
import { LuminolFontAwesomeIcon } from '@/components/elements/Icon';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import isEqual from 'react-fast-compare';

interface Props {
    icon?: IconDefinition;
    title: string | React.ReactNode;
    className?: string;
    children: React.ReactNode;
}

const TitledGreyBox = ({ icon, title, children, className }: Props) => (
    <Card
        className={`luminol-titled-box ${className || ''}`.trim()}
        title={
            typeof title === 'string' ? (
                <Typography.Text className={'luminol-titled-box__title'}>
                    {icon && <LuminolFontAwesomeIcon icon={icon} className={'luminol-titled-box__icon'} />}
                    {title}
                </Typography.Text>
            ) : (
                title
            )
        }
        styles={{ body: { padding: 16 } }}
    >
        {children}
    </Card>
);

export default memo(TitledGreyBox, isEqual);
