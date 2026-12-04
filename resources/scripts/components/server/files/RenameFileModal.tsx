import React, { useEffect, useState } from 'react';
import Modal, { RequiredModalProps } from '@/components/elements/Modal';
import { Form, Formik, FormikHelpers } from 'formik';
import Field from '@/components/elements/Field';
import { basename, dirname, join, resolve } from 'pathe';
import renameFiles from '@/api/server/files/renameFiles';
import { ServerContext } from '@/state/server';
import styled from 'styled-components/macro';
import { Button } from '@/components/elements/button/index';
import useFileManagerSwr from '@/plugins/useFileManagerSwr';
import useFlash from '@/plugins/useFlash';
import {
    markFileRenamed,
    markFilesCreated,
    markFilesMovingOut,
    MOVE_OUT_ANIMATION_MS,
} from '@/components/server/files/archiveHighlight';

interface FormikValues {
    name: string;
}

type OwnProps = RequiredModalProps & { files: string[]; useMoveTerminology?: boolean };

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
        color: var(--luminol-text-muted, #a3a3a3);
        font-size: 13px;
        line-height: 18px;
    }
`;

const LocationPreview = styled.p`
    margin: 10px 0 0;
    padding: 8px 10px;
    background: var(--luminol-hover, #1a1a1a);
    border: 1px solid var(--luminol-border-subtle, transparent);
    border-radius: 6px;
    color: var(--luminol-text-muted, #a3a3a3);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 12px;
    line-height: 18px;
    overflow-wrap: anywhere;

    strong {
        color: var(--luminol-text, #d4d4d4);
        font-family: var(--luminol-font, Inter, system-ui, sans-serif);
        font-weight: 500;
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
    border-top: 1px solid var(--luminol-border-subtle, #202020);
`;

const RenameFileModal = ({ files, useMoveTerminology, visible, onDismissed, ...props }: OwnProps) => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { data: currentFiles, mutate } = useFileManagerSwr();
    const { clearFlashes, clearAndAddHttpError } = useFlash();
    const directory = ServerContext.useStoreState((state) => state.files.directory);
    const setSelectedFiles = ServerContext.useStoreActions((actions) => actions.files.setSelectedFiles);
    const [localOpen, setLocalOpen] = useState(visible);

    useEffect(() => {
        setLocalOpen(visible);
    }, [visible]);

    const submit = ({ name }: FormikValues, { setSubmitting }: FormikHelpers<FormikValues>) => {
        clearFlashes('files');

        const trimmed = name.trim();
        const currentDir = resolve('/', directory);

        const data =
            useMoveTerminology && files.length > 1
                ? files.map((f) => ({ from: f, to: join(trimmed, f) }))
                : files.map((f) => ({ from: f, to: trimmed }));

        const existingDirNames = new Set((currentFiles || []).filter((item) => !item.isFile).map((item) => item.name));

        const movedOut: string[] = [];
        const renamedInPlace: Array<{ from: string; to: string }> = [];

        data.forEach((entry) => {
            const resolvedTarget = resolve(currentDir, entry.to);
            const targetDir = dirname(resolvedTarget);
            const targetBase = basename(resolvedTarget);
            const movesIntoExistingSubdir =
                Boolean(useMoveTerminology) &&
                files.length === 1 &&
                (trimmed.endsWith('/') ||
                    (targetDir === currentDir && existingDirNames.has(targetBase) && targetBase !== entry.from));

            if (targetDir !== currentDir || movesIntoExistingSubdir) {
                movedOut.push(entry.from);
            } else {
                renamedInPlace.push({ from: entry.from, to: targetBase });
            }
        });

        setSelectedFiles([]);
        setLocalOpen(false);

        let removeTimer: number | undefined;

        if (movedOut.length > 0) {
            markFilesMovingOut(movedOut);
            removeTimer = window.setTimeout(() => {
                mutate((items) => (items || []).filter((f) => !movedOut.includes(f.name)), false);
            }, MOVE_OUT_ANIMATION_MS);
        }

        if (renamedInPlace.length > 0) {
            const renameMap = new Map(renamedInPlace.map((r) => [r.from, r.to]));
            if (useMoveTerminology) {
                markFilesCreated(renamedInPlace.map((r) => r.to));
            } else {
                renamedInPlace.forEach((r) => markFileRenamed(r.from, r.to));
            }
            mutate(
                (items) =>
                    (items || []).map((f) => {
                        const nextName = renameMap.get(f.name);
                        if (!nextName) return f;
                        return {
                            ...f,
                            name: nextName,
                            key: `${f.isFile ? 'file' : 'dir'}_${nextName}`,
                        };
                    }),
                false
            );
        }

        renameFiles(uuid, directory, data)
            .then((): Promise<any> => {
                if (movedOut.length > 0) {
                    return new Promise((res) => {
                        window.setTimeout(() => {
                            mutate().then(res);
                        }, MOVE_OUT_ANIMATION_MS);
                    });
                }
                return files.length > 0 ? mutate() : Promise.resolve();
            })
            .catch((error) => {
                if (removeTimer !== undefined) {
                    window.clearTimeout(removeTimer);
                }
                mutate();
                setSubmitting(false);
                clearAndAddHttpError({ key: 'files', error });
            });
    };

    return (
        <Formik onSubmit={submit} initialValues={{ name: files.length > 1 ? '' : files[0] || '' }}>
            {({ isSubmitting, values }) => (
                <Modal
                    {...props}
                    visible={localOpen}
                    onDismissed={onDismissed}
                    dismissable={!isSubmitting}
                    showSpinnerOverlay={isSubmitting}
                >
                    <Form style={{ margin: 0 }}>
                        <ModalHeader>
                            <h3>{useMoveTerminology ? 'Move' : 'Rename'}</h3>
                            <p>
                                {useMoveTerminology
                                    ? 'Enter the destination path relative to the current directory.'
                                    : 'Enter a new name for this file or folder.'}
                            </p>
                        </ModalHeader>
                        <Field
                            type={'string'}
                            id={'file_name'}
                            name={'name'}
                            label={useMoveTerminology ? 'Destination' : 'Name'}
                            autoFocus
                        />
                        {useMoveTerminology && (
                            <LocationPreview>
                                <strong>New location:</strong> /home/container/
                                {join(directory, values.name).replace(/^(\.\.\/|\/)+/, '')}
                            </LocationPreview>
                        )}
                        <ActionFooter>
                            <Button.Text type={'button'} disabled={isSubmitting} onClick={() => setLocalOpen(false)}>
                                Cancel
                            </Button.Text>
                            <Button type={'submit'} disabled={isSubmitting || !values.name.trim()}>
                                {useMoveTerminology ? 'Move' : 'Rename'}
                            </Button>
                        </ActionFooter>
                    </Form>
                </Modal>
            )}
        </Formik>
    );
};

export default RenameFileModal;
