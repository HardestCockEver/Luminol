import React, { memo, useCallback } from 'react';
import { useField } from 'formik';
import styled from 'styled-components/macro';
import isEqual from 'react-fast-compare';
import { FileActionCheckbox } from '@/components/server/files/SelectFileCheckbox';

interface Props {
    isEditable: boolean;
    title: string;
    description?: string;
    permissions: string[];
    className?: string;
}

const CATEGORY_LABELS: Record<string, string> = {
    control: 'Power & Console',
    user: 'Subusers',
    file: 'File Manager',
    backup: 'Backups',
    allocation: 'Network Allocations',
    startup: 'Startup Parameters',
    database: 'Databases',
    schedule: 'Schedules',
    settings: 'Server Settings',
    activity: 'Activity Logs',
};

const formatCategoryName = (raw: string): string =>
    CATEGORY_LABELS[raw.toLowerCase()] || raw.charAt(0).toUpperCase() + raw.slice(1);

const SectionCard = styled.div`
    flex: none;
    background: var(--luminol-surface, #181818);
    border: 1px solid var(--luminol-border-subtle, #262626);
    border-radius: 10px;
    overflow: hidden;
`;

const SectionHeader = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 12px;
    background: var(--luminol-hover, #1f1f1f);
    border-bottom: 1px solid var(--luminol-border-subtle, #262626);
`;

const TitleGroup = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 7px;
    min-width: 0;
    flex: 1;
`;

const CategoryName = styled.span`
    font-size: 13.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--luminol-text, #ededed);
`;

const CategorySubtitle = styled.p`
    margin: 0 0 10px;
    font-size: 12px;
    line-height: 17px;
    color: var(--luminol-text-muted, #8f8f8f);
`;

const CountPill = styled.span<{ $active: boolean }>`
    display: inline-flex;
    align-items: center;
    padding: 1px 7px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    background: ${(props) =>
        props.$active ? 'rgba(var(--luminol-primary-rgb), 0.16)' : 'var(--luminol-surface, #242424)'};
    color: ${(props) => (props.$active ? 'var(--luminol-primary-light)' : 'var(--luminol-text-muted, #8a8a8a)')};
`;

const SelectGroupLabel = styled.label`
    display: inline-flex;
    align-items: center;
    gap: 7px;
    flex: none;
    padding: 4px 6px;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 500;
    color: var(--luminol-text-secondary, #a3a3a3);
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: color 120ms ease, background-color 120ms ease;

    &:hover {
        color: var(--luminol-text, #ededed);
        background: var(--luminol-surface, rgba(255, 255, 255, 0.04));
    }
`;

const SectionContent = styled.div`
    padding: 10px 12px 12px;
`;

const PermissionsGrid = styled.div`
    display: grid;
    grid-template-columns: 1fr;
    gap: 8px;

    @media (min-width: 560px) {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
`;

const PermissionTitleBox: React.FC<Props> = memo(
    ({ isEditable, title, description, permissions, className, children }) => {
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
                        <CategoryName>{formatCategoryName(title)}</CategoryName>
                        <CountPill $active={selectedCount > 0}>
                            {selectedCount} / {permissions.length}
                        </CountPill>
                    </TitleGroup>
                    {isEditable && (
                        <SelectGroupLabel>
                            <span>Select all</span>
                            <FileActionCheckbox
                                checked={allChecked}
                                aria-label={`Toggle all ${title} permissions`}
                                onChange={onCheckboxClicked}
                            />
                        </SelectGroupLabel>
                    )}
                </SectionHeader>
                <SectionContent>
                    {description && <CategorySubtitle>{description}</CategorySubtitle>}
                    <PermissionsGrid>{children}</PermissionsGrid>
                </SectionContent>
            </SectionCard>
        );
    },
    isEqual
);

export default PermissionTitleBox;
