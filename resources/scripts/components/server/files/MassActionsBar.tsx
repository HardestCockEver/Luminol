import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { FileArchive, FolderInput, Trash2 } from 'lucide';
import Fade from '@/components/elements/Fade';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import useFileManagerSwr from '@/plugins/useFileManagerSwr';
import useFlash from '@/plugins/useFlash';
import compressFiles from '@/api/server/files/compressFiles';
import { DELETE_ANIMATION_MS, markArchiveCreated, markFilesDeleting } from '@/components/server/files/archiveHighlight';
import { ServerContext } from '@/state/server';
import deleteFiles from '@/api/server/files/deleteFiles';
import RenameFileModal from '@/components/server/files/RenameFileModal';
import Portal from '@/components/elements/Portal';
import { Dialog } from '@/components/elements/dialog';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

const DockOuter = styled.div`
    pointer-events: none;
    position: fixed;
    right: 12px;
    bottom: calc(20px + env(safe-area-inset-bottom, 0px));
    left: 12px;
    z-index: 50;
    display: flex;
    justify-content: center;
`;

const DockBar = styled.div`
    pointer-events: auto;
    display: flex;
    align-items: stretch;
    gap: 5px;
    padding: 5px;
    background: var(--luminol-elevated, #181818);
    border: 1px solid var(--luminol-border, #2e2e2e);
    border-radius: 12px;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.24);
`;

const ActionTile = styled.button<{ $danger?: boolean }>`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 88px;
    min-height: 64px;
    padding: 10px 18px;
    border-radius: 8px;
    border: 1px solid
        ${(props) =>
            props.$danger
                ? 'var(--luminol-danger-border, rgba(244, 63, 94, 0.28))'
                : 'var(--luminol-border-subtle, #2c2c2c)'};
    background: ${(props) =>
        props.$danger ? 'var(--luminol-danger-bg, rgba(244, 63, 94, 0.1))' : 'var(--luminol-hover, #222222)'};
    color: ${(props) => (props.$danger ? 'var(--luminol-danger-text, #fda4af)' : 'var(--luminol-text, #ededed)')};
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
    cursor: pointer;
    transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease;

    svg {
        flex: none;
        color: ${(props) =>
            props.$danger ? 'var(--luminol-danger-text, #fb7185)' : 'var(--luminol-text-secondary, #d4d4d4)'};
        transition: color 140ms ease, transform 140ms ease;
    }

    &:hover {
        background: ${(props) => (props.$danger ? 'rgba(244, 63, 94, 0.18)' : 'var(--luminol-border-subtle, #2a2a2a)')};
        border-color: ${(props) => (props.$danger ? 'rgba(244, 63, 94, 0.45)' : 'var(--luminol-border, #3d3d3d)')};
        color: ${(props) => (props.$danger ? 'var(--luminol-danger-text, #fecdd3)' : 'var(--luminol-text, #ffffff)')};

        svg {
            color: ${(props) => (props.$danger ? 'var(--luminol-danger-text, #fda4af)' : 'var(--luminol-primary)')};
            transform: translateY(-1px);
        }
    }

    &:active {
        transform: scale(0.96);
    }

    &:focus-visible {
        outline: 2px solid rgba(var(--luminol-primary-rgb), 0.5);
        outline-offset: 2px;
    }

    @media (min-width: 640px) {
        min-width: 104px;
        min-height: 68px;
        padding: 12px 22px;
    }
`;

const MassActionsBar = () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);

    const { mutate } = useFileManagerSwr();
    const { clearFlashes, clearAndAddHttpError } = useFlash();
    const [loading, setLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [showConfirm, setShowConfirm] = useState(false);
    const [showMove, setShowMove] = useState(false);
    const directory = ServerContext.useStoreState((state) => state.files.directory);

    const selectedFiles = ServerContext.useStoreState((state) => state.files.selectedFiles);
    const setSelectedFiles = ServerContext.useStoreActions((actions) => actions.files.setSelectedFiles);

    useEffect(() => {
        if (!loading) setLoadingMessage('');
    }, [loading]);

    const onClickCompress = () => {
        setLoading(true);
        clearFlashes('files');
        setLoadingMessage('Archiving files...');

        compressFiles(uuid, directory, selectedFiles)
            .then((created) => {
                markArchiveCreated(created.name);
                return mutate((items) =>
                    items ? [...items.filter((i) => i.name !== created.name), created] : [created]
                );
            })
            .then(() => setSelectedFiles([]))
            .catch((error) => clearAndAddHttpError({ key: 'files', error }))
            .then(() => setLoading(false));
    };

    const onClickConfirmDeletion = () => {
        const targets = [...selectedFiles];
        setShowConfirm(false);
        clearFlashes('files');
        setSelectedFiles([]);
        markFilesDeleting(targets);

        const removeTimer = window.setTimeout(() => {
            mutate((files) => files.filter((f) => targets.indexOf(f.name) < 0), false);
        }, DELETE_ANIMATION_MS);

        deleteFiles(uuid, directory, targets).catch((error) => {
            window.clearTimeout(removeTimer);
            mutate();
            clearAndAddHttpError({ key: 'files', error });
        });
    };

    return (
        <>
            <SpinnerOverlay visible={loading} size={'large'} fixed>
                {loadingMessage}
            </SpinnerOverlay>
            <Dialog.Confirm
                title={'Delete Files'}
                open={showConfirm}
                confirm={'Delete'}
                onClose={() => setShowConfirm(false)}
                onConfirmed={onClickConfirmDeletion}
            >
                <p className={'mb-2'}>
                    Are you sure you want to delete&nbsp;
                    <span className={'font-semibold text-gray-50'}>{selectedFiles.length} files</span>? This is a
                    permanent action and the files cannot be recovered.
                </p>
                {selectedFiles.slice(0, 15).map((file) => (
                    <li key={file}>{file}</li>
                ))}
                {selectedFiles.length > 15 && <li>and {selectedFiles.length - 15} others</li>}
            </Dialog.Confirm>
            {showMove && (
                <RenameFileModal
                    files={selectedFiles}
                    visible
                    appear
                    useMoveTerminology
                    onDismissed={() => setShowMove(false)}
                />
            )}
            <Portal>
                <DockOuter>
                    <Fade timeout={120} in={selectedFiles.length > 0} unmountOnExit>
                        <DockBar role={'toolbar'} aria-label={'Selected file actions'}>
                            <ActionTile type={'button'} data-luminol-ripple='false' onClick={() => setShowMove(true)}>
                                <LuminolIcon icon={FolderInput} size={22} reducedMotion={'always'} />
                                <span>Move</span>
                            </ActionTile>
                            <ActionTile type={'button'} data-luminol-ripple='false' onClick={onClickCompress}>
                                <LuminolIcon icon={FileArchive} size={22} reducedMotion={'always'} />
                                <span>Archive</span>
                            </ActionTile>
                            <ActionTile
                                type={'button'}
                                $danger
                                data-luminol-ripple='false'
                                onClick={() => setShowConfirm(true)}
                            >
                                <LuminolIcon icon={Trash2} size={22} reducedMotion={'always'} />
                                <span>Delete</span>
                            </ActionTile>
                        </DockBar>
                    </Fade>
                </DockOuter>
            </Portal>
        </>
    );
};

export default MassActionsBar;
