import React from 'react';
import { Button } from 'antd';
import { ChevronDown } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

interface Props {
    className?: string;
    animate?: boolean;
    children: React.ReactNode;
}

const DropdownButton: React.FC<Props> = ({ className, children }) => (
    <Button
        className={className}
        type={'text'}
        icon={typeof children === 'string' ? undefined : undefined}
        data-luminol-ripple='false'
    >
        {typeof children === 'string' ? (
            <span className={'luminol-dropdown-button__content'}>
                {children}
                <LuminolIcon icon={ChevronDown} size={16} />
            </span>
        ) : (
            children
        )}
    </Button>
);

DropdownButton.displayName = 'LuminolDropdownButton';

export default DropdownButton;
