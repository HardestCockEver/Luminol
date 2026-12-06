import { fileBitsToString } from '@/helpers';
import useFileManagerSwr from '@/plugins/useFileManagerSwr';
import React, { useEffect, useState } from 'react';
import Modal, { RequiredModalProps } from '@/components/elements/Modal';
import { Form, Formik, FormikHelpers } from 'formik';
import Field from '@/components/elements/Field';
import chmodFiles from '@/api/server/files/chmodFiles';
import { ServerContext } from '@/state/server';
import styled from 'styled-components/macro';
import { Button } from '@/components/elements/button/index';
import useFlash from '@/plugins/useFlash';
import { ChevronDown, SlidersHorizontal } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { FileActionCheckbox } from '@/components/server/files/SelectFileCheckbox';

interface FormikValues {
    mode: string;
}

interface File {
    file: string;
    mode: string;
}

type OwnProps = RequiredModalProps & { files: File[] };

const ModalHeader = styled.div`
    margin: 0 28px 14px 0;

    h3 {
        margin: 0;
        color: var(--luminol-text, #ededed);
        font-size: 16px;
        font-weight: 600;
        line-height: 22px;
    }

    p {
        margin: 4px 0 0;
        color: var(--luminol-text-muted, #9ca3af);
        font-size: 13px;
        line-height: 18px;
        overflow-wrap: anywhere;
    }
`;

const ModeRow = styled.div`
    display: flex;
    align-items: flex-end;
    gap: 8px;
`;

const ModeInputWrap = styled.div`
    flex: 1;
    min-width: 0;
`;

const SymbolicBadge = styled.span`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 38px;
    padding: 0 10px;
    background: var(--luminol-hover, #1b1b1b);
    border: 1px solid var(--luminol-border-subtle, transparent);
    border-radius: 8px;
    color: var(--luminol-text-secondary, #d4d4d4);
    font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    font-variant-numeric: tabular-nums;
    font-size: 12.5px;
    font-weight: 500;
    letter-spacing: 0.02em;
    white-space: nowrap;
`;

const AdvancedToggle = styled.button<{ $open: boolean }>`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    height: 36px;
    margin-top: 12px;
    padding: 0 12px;
    background: var(--luminol-hover, #1a1a1a);
    border: 1px solid var(--luminol-border-subtle, transparent);
    border-radius: 8px;
    color: var(--luminol-text-secondary, #d4d4d4);
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 140ms ease, color 140ms ease;

    &:hover,
    &:focus-visible {
        background: var(--luminol-border-subtle, #232323);
        color: var(--luminol-text, #ffffff);
        outline: none;
    }

    .toggle-left {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
        flex: 1;
        overflow: hidden;

        span {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
    }

    .toggle-chevron {
        display: inline-flex;
        flex: none;
        color: var(--luminol-text-muted, #8a8a8a);
        transform: ${(props) => (props.$open ? 'rotate(180deg)' : 'rotate(0deg)')};
        transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
    }
`;

const AdvancedCollapse = styled.div<{ $open: boolean }>`
    display: grid;
    grid-template-rows: ${(props) => (props.$open ? '1fr' : '0fr')};
    opacity: ${(props) => (props.$open ? 1 : 0)};
    margin-top: ${(props) => (props.$open ? '8px' : '0px')};
    pointer-events: ${(props) => (props.$open ? 'auto' : 'none')};
    transition: grid-template-rows 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 190ms ease,
        margin-top 240ms cubic-bezier(0.22, 1, 0.36, 1);

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`;

const AdvancedCollapseInner = styled.div`
    min-height: 0;
    overflow: hidden;
`;

const AdvancedPanel = styled.div`
    padding: 12px;
    background: var(--luminol-hover, #1a1a1a);
    border: 1px solid var(--luminol-border-subtle, transparent);
    border-radius: 8px;
`;

const MatrixGrid = styled.div`
    display: grid;
    grid-template-columns: minmax(58px, 0.9fr) repeat(3, minmax(0, 1fr));
    align-items: center;
    row-gap: 8px;
    column-gap: 4px;
`;

const ColHead = styled.span`
    color: var(--luminol-text-muted, #8a8a8a);
    font-size: 11.5px;
    font-weight: 600;
    letter-spacing: -0.01em;
    text-align: center;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const ScopeName = styled.div`
    min-width: 0;
    color: var(--luminol-text, #ededed);
    font-size: 12.5px;
    font-weight: 500;
    line-height: 16px;

    small {
        display: block;
        color: var(--luminol-text-muted, #737373);
        font-size: 10.5px;
        font-weight: 400;
        line-height: 14px;
    }
`;

const CellPill = styled.label<{ $checked: boolean }>`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 32px;
    padding: 4px 6px;
    border-radius: 6px;
    background: ${(props) =>
        props.$checked ? 'rgba(var(--luminol-primary-rgb), 0.14)' : 'var(--luminol-surface, #222222)'};
    border: 1px solid
        ${(props) =>
            props.$checked ? 'rgba(var(--luminol-primary-rgb), 0.32)' : 'var(--luminol-border-subtle, transparent)'};
    color: ${(props) => (props.$checked ? 'var(--luminol-text, #ffffff)' : 'var(--luminol-text-muted, #a3a3a3)')};
    font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    font-variant-numeric: tabular-nums;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;

    &:hover {
        background: ${(props) =>
            props.$checked ? 'rgba(var(--luminol-primary-rgb), 0.22)' : 'var(--luminol-border-subtle, #292929)'};
        color: var(--luminol-text, #ffffff);
    }
`;

const SpecialSection = styled.div`
    margin-top: 12px;
    padding-top: 10px;
    border-top: 1px solid var(--luminol-border-subtle, #242424);
`;

const SpecialTitle = styled.p`
    margin: 0 0 8px;
    color: var(--luminol-text-muted, #8a8a8a);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: -0.01em;
`;

const SpecialGrid = styled.div`
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 6px;
`;

const SpecialPill = styled.label<{ $checked: boolean }>`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-height: 32px;
    padding: 4px 6px;
    min-width: 0;
    border-radius: 6px;
    background: ${(props) =>
        props.$checked ? 'rgba(var(--luminol-primary-rgb), 0.14)' : 'var(--luminol-surface, #222222)'};
    border: 1px solid
        ${(props) =>
            props.$checked ? 'rgba(var(--luminol-primary-rgb), 0.32)' : 'var(--luminol-border-subtle, transparent)'};
    color: ${(props) => (props.$checked ? 'var(--luminol-text, #ffffff)' : 'var(--luminol-text-secondary, #bdbdbd)')};
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;

    &:hover {
        background: ${(props) =>
            props.$checked ? 'rgba(var(--luminol-primary-rgb), 0.22)' : 'var(--luminol-border-subtle, #292929)'};
        color: var(--luminol-text, #ffffff);
    }

    span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
`;

const ActionFooter = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid var(--luminol-border-subtle, #1f1f1f);
`;

const parseOctalBits = (rawMode: string): number => {
    const cleaned = rawMode.trim();
    if (!/^[0-7]{1,4}$/.test(cleaned)) {
        return 0o644;
    }
    return parseInt(cleaned, 8);
};

const formatOctalBits = (bits: number, preferFourDigits: boolean): string => {
    const clamped = bits & 0o7777;
    const special = (clamped >> 9) & 0o7;
    const rwx = clamped & 0o777;
    const rwxStr = rwx.toString(8).padStart(3, '0');

    if (special > 0 || preferFourDigits) {
        return `${special.toString(8)}${rwxStr}`;
    }

    return rwxStr;
};

const scopes: Array<{ label: string; hint: string; shift: number }> = [
    { label: 'Owner', hint: 'User', shift: 6 },
    { label: 'Group', hint: 'Group', shift: 3 },
    { label: 'Others', hint: 'Public', shift: 0 },
];

const permColumns: Array<{ label: string; short: string; mask: number }> = [
    { label: 'Read', short: 'r', mask: 4 },
    { label: 'Write', short: 'w', mask: 2 },
    { label: 'Exec', short: 'x', mask: 1 },
];

const specialFlags: Array<{ label: string; code: string; mask: number }> = [
    { label: 'Setuid', code: '4000', mask: 0o4000 },
    { label: 'Setgid', code: '2000', mask: 0o2000 },
    { label: 'Sticky', code: '1000', mask: 0o1000 },
];

const ChmodFileModal = ({ files, visible, onDismissed, ...props }: OwnProps) => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { mutate } = useFileManagerSwr();
    const { clearFlashes, clearAndAddHttpError } = useFlash();
    const directory = ServerContext.useStoreState((state) => state.files.directory);
    const setSelectedFiles = ServerContext.useStoreActions((actions) => actions.files.setSelectedFiles);
    const [showAdvanced, setShowAdvanced] = useState(true);
    const [localOpen, setLocalOpen] = useState(visible);

    useEffect(() => {
        setLocalOpen(visible);
    }, [visible]);

    const initialMode = files.length > 1 ? '0644' : files[0]?.mode || '0644';

    const submit = ({ mode }: FormikValues, { setSubmitting }: FormikHelpers<FormikValues>) => {
        clearFlashes('files');

        mutate(
            (data) =>
                data.map((f) =>
                    f.name === files[0].file ? { ...f, mode: fileBitsToString(mode, !f.isFile), modeBits: mode } : f
                ),
            false
        );

        const data = files.map((f) => ({ file: f.file, mode }));

        chmodFiles(uuid, directory, data)
            .then((): Promise<any> => (files.length > 0 ? mutate() : Promise.resolve()))
            .then(() => setSelectedFiles([]))
            .catch((error) => {
                mutate();
                setSubmitting(false);
                clearAndAddHttpError({ key: 'files', error });
            })
            .then(() => setLocalOpen(false));
    };

    return (
        <Formik onSubmit={submit} initialValues={{ mode: initialMode }}>
            {({ isSubmitting, values, setFieldValue }) => {
                const bits = parseOctalBits(values.mode);
                const preferFourDigits = values.mode.trim().length >= 4 || initialMode.length >= 4;
                const symbolic = /^[0-7]{1,4}$/.test(values.mode.trim())
                    ? fileBitsToString(values.mode.trim(), false).slice(1)
                    : '---------';

                const toggleMask = (bitMask: number) => {
                    const nextBits = bits ^ bitMask;
                    void setFieldValue('mode', formatOctalBits(nextBits, preferFourDigits));
                };

                return (
                    <Modal
                        {...props}
                        visible={localOpen}
                        onDismissed={onDismissed}
                        dismissable={!isSubmitting}
                        showSpinnerOverlay={isSubmitting}
                    >
                        <Form style={{ margin: 0 }}>
                            <ModalHeader>
                                <h3>File Permissions</h3>
                                <p>
                                    {files.length === 1
                                        ? `Configure access permissions for ${files[0].file}.`
                                        : `Configure access permissions for ${files.length} items.`}
                                </p>
                            </ModalHeader>

                            <ModeRow>
                                <ModeInputWrap>
                                    <Field
                                        type={'string'}
                                        id={'file_mode'}
                                        name={'mode'}
                                        label={'Numeric Mode (Octal)'}
                                        autoFocus
                                    />
                                </ModeInputWrap>
                                <SymbolicBadge title={'Symbolic permissions'}>{symbolic}</SymbolicBadge>
                            </ModeRow>

                            <AdvancedToggle
                                type={'button'}
                                $open={showAdvanced}
                                aria-expanded={showAdvanced}
                                data-luminol-ripple='false'
                                onClick={() => setShowAdvanced((v) => !v)}
                            >
                                <span className={'toggle-left'}>
                                    <LuminolIcon icon={SlidersHorizontal} size={14} reducedMotion={'always'} />
                                    <span>Advanced permissions</span>
                                </span>
                                <span className={'toggle-chevron'} aria-hidden={'true'}>
                                    <LuminolIcon icon={ChevronDown} size={15} reducedMotion={'always'} />
                                </span>
                            </AdvancedToggle>

                            <AdvancedCollapse $open={showAdvanced} aria-hidden={!showAdvanced}>
                                <AdvancedCollapseInner>
                                    <AdvancedPanel>
                                        <MatrixGrid>
                                            <span />
                                            {permColumns.map((col) => (
                                                <ColHead key={col.short}>{col.label}</ColHead>
                                            ))}
                                            {scopes.map((scope) => (
                                                <React.Fragment key={scope.label}>
                                                    <ScopeName>
                                                        {scope.label}
                                                        <small>{scope.hint}</small>
                                                    </ScopeName>
                                                    {permColumns.map((col) => {
                                                        const bitMask = col.mask << scope.shift;
                                                        const checked = (bits & bitMask) !== 0;
                                                        return (
                                                            <CellPill
                                                                key={`${scope.label}-${col.short}`}
                                                                $checked={checked}
                                                            >
                                                                <FileActionCheckbox
                                                                    checked={checked}
                                                                    tabIndex={showAdvanced ? 0 : -1}
                                                                    aria-label={`${scope.label} ${col.label}`}
                                                                    onChange={() => toggleMask(bitMask)}
                                                                />
                                                                <span>{col.short}</span>
                                                            </CellPill>
                                                        );
                                                    })}
                                                </React.Fragment>
                                            ))}
                                        </MatrixGrid>

                                        <SpecialSection>
                                            <SpecialTitle>Special Flags</SpecialTitle>
                                            <SpecialGrid>
                                                {specialFlags.map((flag) => {
                                                    const checked = (bits & flag.mask) !== 0;
                                                    return (
                                                        <SpecialPill
                                                            key={flag.label}
                                                            $checked={checked}
                                                            title={`${flag.label} (${flag.code})`}
                                                        >
                                                            <FileActionCheckbox
                                                                checked={checked}
                                                                tabIndex={showAdvanced ? 0 : -1}
                                                                aria-label={`${flag.label} (${flag.code})`}
                                                                onChange={() => toggleMask(flag.mask)}
                                                            />
                                                            <span>{flag.label}</span>
                                                        </SpecialPill>
                                                    );
                                                })}
                                            </SpecialGrid>
                                        </SpecialSection>
                                    </AdvancedPanel>
                                </AdvancedCollapseInner>
                            </AdvancedCollapse>

                            <ActionFooter>
                                <Button.Text
                                    type={'button'}
                                    disabled={isSubmitting}
                                    onClick={() => setLocalOpen(false)}
                                >
                                    Cancel
                                </Button.Text>
                                <Button
                                    type={'submit'}
                                    disabled={isSubmitting || !/^[0-7]{3,4}$/.test(values.mode.trim())}
                                >
                                    Update
                                </Button>
                            </ActionFooter>
                        </Form>
                    </Modal>
                );
            }}
        </Formik>
    );
};

export default ChmodFileModal;
