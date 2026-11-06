import React from 'react';
import { Tooltip as AntTooltip } from 'antd';
import type { TooltipProps } from 'antd';

type Interaction = 'hover' | 'click' | 'focus';

interface Props {
    rest?: number;
    delay?: number | Partial<{ open: number; close: number }>;
    content?: React.ReactNode;
    title?: React.ReactNode;
    disabled?: boolean;
    arrow?: boolean;
    interactions?: Interaction[];
    placement?: TooltipProps['placement'];
    className?: string;
    children: React.ReactElement;
}

export default ({ children, content, title, disabled, arrow = true, placement = 'top' }: Props) => {
    if (disabled || (!content && !title)) return children;

    return (
        <AntTooltip title={content || title} placement={placement} arrow={arrow}>
            {children}
        </AntTooltip>
    );
};
