import React, { memo, useCallback } from 'react';
import { useField } from 'formik';
import styled from 'styled-components/macro';
import isEqual from 'react-fast-compare';
import { FileActionCheckbox } from '@/components/server/files/SelectFileCheckbox';

interface Props {
    isEditable: boolean;
    title: string;
    permissions: string[];
    className?: string;
}

const SectionCard = styled.div`
    background: var(--luminol-hover, #181818);
    border: 1px solid var(--luminol-border-subtle, transparent);
    border-radius: 8px;
    overflow: hidden;
`;

const SectionHeader = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 10px 14px;
    background: var(--luminol-surface, #1f1f1f);
    border-bottom: 1px solid var(--luminol-border-subtle, transparent);
`;

const TitleGroup = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
`;

const CategoryName = styled.span`
    font-size: 12.5px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--luminol-text, #ededed);
`;

const CountPill = styled.span<{ $active: boolean }>`
    display: inline-flex;
    align-items: center;
    padding: 1px 7px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 500;
    background: ${(props) =>
        props.$active ? 'rgba(var(--luminol-primary-rgb), 0.16)' : 'var(--luminol-hover, #242424)'};
    color: ${(props) => (props.$active ? 'var(--luminol-primary-light)' : 'var(--luminol-text-muted, #8a8a8a)')};
`;

const SelectGroupLabel = styled.label`
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 12px;
    color: var(--luminol-text-muted, #a3a3a3);
    cursor: pointer;
    user-select: none;

    &:hover {
        color: var(--luminol-text, #ededed);
    }
`;

const SectionBody = styled.div`
    padding: 12px 14px;
`;

const PermissionTitleBox: React.FC<Props> = memo(({ isEditable, title, permissions, className, children }) => {
    const [{ value }, , { setValue }] = useField<string[]>('permissions');

    const selectedCount = permissions.filter((p) => value.includes(p)).length;
    const allChecked = permissions.length > 0 && selectedCount === permissions.length;

    const onCheckboxClicked = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            if (e.currentTarget.checked) {
                setValue([...value, ...permissions.filter((p) => !value.includes(p))]);
            } else {
                setValue(value.filter((p) => !permissions.includes(p)));
            }
        },
        [permissions, setValue, value]
    );

    return (
        <SectionCard className={className}>
            <SectionHeader>
                <TitleGroup>
                    <CategoryName>{title}</CategoryName>
                    <CountPill $active={selectedCount > 0}>
                        {selectedCount} / {permissions.length}
                    </CountPill>
                </TitleGroup>
                {isEditable && (
                    <SelectGroupLabel>
                        <span>All</span>
                        <FileActionCheckbox
                            checked={allChecked}
                            aria-label={`Toggle all ${title} permissions`}
                            onChange={onCheckboxClicked}
                        />
                    </SelectGroupLabel>
                )}
            </SectionHeader>
            <SectionBody>{children}</SectionBody>
        </SectionCard>
    );
}, isEqual);

export default PermissionTitleBox;
