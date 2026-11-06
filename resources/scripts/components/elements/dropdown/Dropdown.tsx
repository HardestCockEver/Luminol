import React, { ElementType, useMemo } from 'react';
import { Dropdown as AntDropdown } from 'antd';
import type { MenuProps } from 'antd';
import DropdownItem, { DropdownItemProps } from '@/components/elements/dropdown/DropdownItem';
import DropdownButton from '@/components/elements/dropdown/DropdownButton';
import { luminolDropdownProps } from '@/components/luminol/LuminolTheme';

interface Props {
    as?: ElementType;
    children: React.ReactNode;
}

const DropdownGap: React.FC<{ invisible?: boolean }> = () => null;
DropdownGap.displayName = 'LuminolDropdownGap';

const isTypedElement = (child: React.ReactNode): child is React.ReactElement => React.isValidElement(child);

const Dropdown: React.FC<Props> = ({ children }) => {
    const list = useMemo(() => React.Children.toArray(children), [children]);
    const button = list.find((child) => isTypedElement(child) && child.type === DropdownButton);
    const menuChildren = list.filter((child) => child !== button);

    if (!button) {
        throw new Error('Cannot mount <Dropdown /> component without a child <Dropdown.Button />.');
    }

    const items: MenuProps['items'] = menuChildren
        .map((child, index) => {
            if (isTypedElement(child) && child.type === DropdownGap) {
                return { type: 'divider', key: `divider-${index}` };
            }

            if (!isTypedElement(child) || child.type !== DropdownItem) return null;

            const props = child.props as DropdownItemProps;
            return {
                key: `item-${index}`,
                icon: props.icon,
                danger: props.danger,
                disabled: props.disabled,
                label:
                    typeof props.children === 'function'
                        ? props.children({ active: false, disabled: !!props.disabled })
                        : props.children,
                onClick: (event: { domEvent: MouseEvent }) =>
                    props.onClick?.(event.domEvent as unknown as React.MouseEvent),
            };
        })
        .filter(Boolean) as MenuProps['items'];

    return (
        <AntDropdown {...luminolDropdownProps} menu={{ items }} trigger={['click']} placement={'bottomRight'}>
            {button}
        </AntDropdown>
    );
};

const LuminolDropdown = Object.assign(Dropdown, {
    Button: DropdownButton,
    Item: DropdownItem,
    Gap: DropdownGap,
});

export default LuminolDropdown;
