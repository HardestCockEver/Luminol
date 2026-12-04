import React from 'react';
import styled from 'styled-components/macro';
import { useStoreState } from 'easy-peasy';
import Checkbox from '@/components/elements/Checkbox';

const RowLabel = styled.label<{ $disabled: boolean }>`
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 9px 10px;
    border-radius: 6px;
    background: var(--luminol-surface, #202020);
    border: 1px solid var(--luminol-border-subtle, transparent);
    opacity: ${(props) => (props.$disabled ? 0.45 : 1)};
    cursor: ${(props) => (props.$disabled ? 'not-allowed' : 'pointer')};
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 120ms ease, border-color 120ms ease;

    &:hover {
        background: ${(props) =>
            props.$disabled ? 'var(--luminol-surface, #202020)' : 'var(--luminol-border-subtle, #272727)'};
    }

    & + & {
        margin-top: 6px;
    }
`;

const CheckboxSlot = styled.div`
    padding-top: 1px;
    flex: none;
`;

const KeyTitle = styled.p`
    margin: 0;
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    color: var(--luminol-text, #ededed);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
`;

const KeyDescription = styled.p`
    margin: 2px 0 0;
    font-size: 12px;
    line-height: 17px;
    color: var(--luminol-text-muted, #9ca3af);
`;

interface Props {
    permission: string;
    disabled: boolean;
}

const PermissionRow = ({ permission, disabled }: Props) => {
    const [key, pkey] = permission.split('.', 2);
    const permissions = useStoreState((state) => state.permissions.data);

    return (
        <RowLabel htmlFor={`permission_${permission}`} $disabled={disabled}>
            <CheckboxSlot>
                <Checkbox id={`permission_${permission}`} name={'permissions'} value={permission} disabled={disabled} />
            </CheckboxSlot>
            <div className={'min-w-0 flex-1'}>
                <KeyTitle>{pkey}</KeyTitle>
                {permissions[key].keys[pkey].length > 0 && (
                    <KeyDescription>{permissions[key].keys[pkey]}</KeyDescription>
                )}
            </div>
        </RowLabel>
    );
};

export default PermissionRow;
