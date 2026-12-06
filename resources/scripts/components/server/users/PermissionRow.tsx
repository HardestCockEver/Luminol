import React from 'react';
import styled from 'styled-components/macro';
import { useField } from 'formik';
import { useStoreState } from 'easy-peasy';
import Checkbox from '@/components/elements/Checkbox';

const ACRONYMS = new Set(['sftp', 'ssh', 'ip', '2fa', 'id', 'api']);

const formatPermTitle = (pkey: string): string =>
    pkey
        .split(/[-_]/)
        .map((part) => (ACRONYMS.has(part.toLowerCase()) ? part.toUpperCase() : part.charAt(0).toUpperCase() + part.slice(1)))
        .join(' ');

const RowLabel = styled.label<{ $disabled: boolean; $checked: boolean }>`
    display: flex;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
    padding: 10px 11px;
    border-radius: 8px;
    background: ${(props) =>
        props.$checked ? 'rgba(var(--luminol-primary-rgb), 0.08)' : 'var(--luminol-elevated, #202020)'};
    border: 1px solid
        ${(props) =>
            props.$checked ? 'rgba(var(--luminol-primary-rgb), 0.3)' : 'var(--luminol-border-subtle, #2a2a2a)'};
    opacity: ${(props) => (props.$disabled ? 0.45 : 1)};
    cursor: ${(props) => (props.$disabled ? 'not-allowed' : 'pointer')};
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 130ms ease, border-color 130ms ease;

    &:hover {
        background: ${(props) =>
            props.$disabled
                ? props.$checked
                    ? 'rgba(var(--luminol-primary-rgb), 0.08)'
                    : 'var(--luminol-elevated, #202020)'
                : props.$checked
                ? 'rgba(var(--luminol-primary-rgb), 0.13)'
                : 'var(--luminol-hover, #262626)'};
        border-color: ${(props) =>
            props.$disabled
                ? 'var(--luminol-border-subtle, #2a2a2a)'
                : props.$checked
                ? 'rgba(var(--luminol-primary-rgb), 0.42)'
                : 'var(--luminol-border, #383838)'};
    }
`;

const CheckboxSlot = styled.div`
    padding-top: 1px;
    flex: none;
`;

const TitleLine = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 4px 8px;
    min-width: 0;
`;

const KeyTitle = styled.span`
    font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    letter-spacing: -0.01em;
    color: var(--luminol-text, #ededed);
`;

const KeySlug = styled.span`
    font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    font-size: 11px;
    line-height: 15px;
    color: var(--luminol-text-muted, #787878);
    white-space: nowrap;
`;

const KeyDescription = styled.p`
    margin: 3px 0 0;
    font-size: 12px;
    line-height: 16.5px;
    color: var(--luminol-text-muted, #9ca3af);
`;

interface Props {
    permission: string;
    disabled: boolean;
}

const PermissionRow = ({ permission, disabled }: Props) => {
    const [key, pkey] = permission.split('.', 2);
    const permissions = useStoreState((state) => state.permissions.data);
    const [{ value }] = useField<string[]>('permissions');
    const isChecked = Array.isArray(value) && value.includes(permission);

    return (
        <RowLabel htmlFor={`permission_${permission}`} $disabled={disabled} $checked={isChecked}>
            <CheckboxSlot>
                <Checkbox id={`permission_${permission}`} name={'permissions'} value={permission} disabled={disabled} />
            </CheckboxSlot>
            <div className={'min-w-0 flex-1'}>
                <TitleLine>
                    <KeyTitle>{formatPermTitle(pkey)}</KeyTitle>
                    <KeySlug>{pkey}</KeySlug>
                </TitleLine>
                {permissions[key].keys[pkey].length > 0 && (
                    <KeyDescription>{permissions[key].keys[pkey]}</KeyDescription>
                )}
            </div>
        </RowLabel>
    );
};

export default PermissionRow;
