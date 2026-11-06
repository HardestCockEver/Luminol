import React, { forwardRef } from 'react';

interface Props {
    children: React.ReactNode | ((opts: { active: boolean; disabled: boolean }) => JSX.Element);
    danger?: boolean;
    disabled?: boolean;
    className?: string;
    icon?: React.ReactNode;
    onClick?: (e: React.MouseEvent) => void;
}

const DropdownItem = forwardRef<HTMLAnchorElement, Props>(({ children }, ref) => {
    void ref;
    void children;
    return null;
});

DropdownItem.displayName = 'LuminolDropdownItem';

export type { Props as DropdownItemProps };
export default DropdownItem;
