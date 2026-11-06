import React, { forwardRef, useImperativeHandle, useState } from 'react';
import { Dropdown as AntDropdown } from 'antd';
import styled from 'styled-components/macro';
import { luminolDropdownProps } from '@/components/luminol/LuminolTheme';

interface Props {
    children: React.ReactNode;
    renderToggle: (onClick: (e: React.MouseEvent<any, MouseEvent>) => void) => React.ReactElement;
}

export const DropdownButtonRow = styled.button<{ danger?: boolean }>`
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    padding: 0.625rem 0.75rem;
    overflow: hidden;
    color: ${(props) => (props.danger ? '#fb7185' : '#cbd5e1')};
    text-align: left;
    background: transparent;
    border: 0;
    border-radius: 10px;
    cursor: pointer;
    transition: color 150ms ease, background 150ms ease;

    &:hover {
        color: ${(props) => (props.danger ? '#fecdd3' : '#f8fafc')};
        background: ${(props) => (props.danger ? 'rgba(244, 63, 94, 0.14)' : 'rgba(255, 255, 255, 0.06)')};
    }
`;

export interface DropdownMenuHandle {
    triggerMenu: (posX?: number) => void;
}

const DropdownMenu = forwardRef<DropdownMenuHandle, Props>(({ children, renderToggle }, ref) => {
    const [open, setOpen] = useState(false);

    useImperativeHandle(ref, () => ({
        triggerMenu: () => setOpen((visible) => !visible),
    }));

    const onClick = (event: React.MouseEvent<any, MouseEvent>) => {
        event.preventDefault();
        setOpen((visible) => !visible);
    };

    return (
        <AntDropdown
            {...luminolDropdownProps}
            open={open}
            onOpenChange={setOpen}
            trigger={[]}
            placement={'bottomRight'}
            popupRender={() => (
                <div className={'luminol-context-menu'} onClick={() => setOpen(false)}>
                    {children}
                </div>
            )}
        >
            {renderToggle(onClick)}
        </AntDropdown>
    );
});

DropdownMenu.displayName = 'LuminolDropdownMenu';

export default DropdownMenu;
