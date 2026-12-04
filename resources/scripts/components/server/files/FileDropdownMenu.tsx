import React, { memo, useEffect, useRef, useState } from 'react';
import {
    ClipboardCopy,
    Copy,
    Download,
    Ellipsis,
    FileArchive,
    FilePenLine,
    FolderInput,
    FolderOpen,
    PackageOpen,
    Pencil,
    SlidersHorizontal,
    Trash2,
} from 'lucide';
import copy from 'copy-to-clipboard';
import { useHistory } from 'react-router-dom';
import RenameFileModal from '@/components/server/files/RenameFileModal';
import { ServerContext } from '@/state/server';
import { join } from 'pathe';
import { cleanDirectoryPath, encodePathSegments } from '@/helpers';
import deleteFiles from '@/api/server/files/deleteFiles';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import copyFile from '@/api/server/files/copyFile';
import Can from '@/components/elements/Can';
import getFileDownloadUrl from '@/api/server/files/getFileDownloadUrl';
import useFlash from '@/plugins/useFlash';
import loadDirectory, { FileObject } from '@/api/server/files/loadDirectory';
import useFileManagerSwr from '@/plugins/useFileManagerSwr';
import DropdownMenu, {
    DropdownButtonRow,
    DropdownDivider,
    DropdownMenuHandle,
} from '@/components/elements/DropdownMenu';
import styled from 'styled-components/macro';
import useEventListener from '@/plugins/useEventListener';
import compressFiles from '@/api/server/files/compressFiles';
import decompressFiles from '@/api/server/files/decompressFiles';
import {
    DELETE_ANIMATION_MS,
    markArchiveCreated,
    markFileDownloading,
    markFilesCreated,
    markFilesDeleting,
} from '@/components/server/files/archiveHighlight';
import isEqual from 'react-fast-compare';
import ChmodFileModal from '@/components/server/files/ChmodFileModal';
import { Dialog } from '@/components/elements/dialog';
import { CopyToast } from '@/components/elements/SensitiveIp';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import type { IconInput } from '@/components/luminol/types';

type ModalType = 'rename' | 'move' | 'chmod';

const TriggerButton = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    margin-right: 6px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--luminol-text-muted, #a3a3a3);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: color 120ms ease, background-color 120ms ease;

    &:hover,
    &:focus-visible,
    &.ant-dropdown-open {
        color: var(--luminol-text, #ffffff);
        background: var(--luminol-hover, #2a2a2a);
        outline: none;
    }
`;

interface RowProps {
    icon: IconInput;
    title: string;
    danger?: boolean;
    onClick: () => void;
}

const MenuAction = ({ icon, title, danger, onClick }: RowProps) => (
    <DropdownButtonRow type={'button'} danger={danger} data-luminol-ripple='false' onClick={onClick}>
        <LuminolIcon icon={icon} size={14} reducedMotion={'always'} />
        <span>{title}</span>
    </DropdownButtonRow>
);

const FileDropdownMenu = ({ file }: { file: FileObject }) => {
    const onClickRef = useRef<DropdownMenuHandle>(null);
    const [showSpinner, setShowSpinner] = useState(false);
    const [modal, setModal] = useState<ModalType | null>(null);
    const [showConfirmation, setShowConfirmation] = useState(false);
    const [copiedPath, setCopiedPath] = useState<string | null>(null);
    const [lastCopiedPath, setLastCopiedPath] = useState('');

    const history = useHistory();
    const serverId = ServerContext.useStoreState((state) => state.server.data!.id);
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { data: currentFiles, mutate } = useFileManagerSwr();
    const { clearAndAddHttpError, clearFlashes } = useFlash();
    const directory = ServerContext.useStoreState((state) => state.files.directory);

    useEventListener(`pterodactyl:files:ctx:${file.key}`, (e: CustomEvent) => {
        if (onClickRef.current) {
            onClickRef.current.triggerMenu(e.detail);
        }
    });

    useEffect(() => {
        if (!copiedPath) return undefined;
        const timer = window.setTimeout(() => setCopiedPath(null), 2000);
        return () => window.clearTimeout(timer);
    }, [copiedPath]);

    const fullPath = join(directory, file.name);
    const encodedHash = encodePathSegments(fullPath);

    const doOpenFolder = () => {
        history.push(`/server/${serverId}/files#${encodedHash}`);
    };

    const doEditFile = () => {
        history.push(`/server/${serverId}/files/edit#${encodedHash}`);
    };

    const doCopyPath = () => {
        copy(fullPath);
        setLastCopiedPath(fullPath);
        setCopiedPath(fullPath);
    };

    const doDeletion = () => {
        clearFlashes('files');
        setShowConfirmation(false);
        markFilesDeleting([file.name]);

        const removeTimer = window.setTimeout(() => {
            mutate((files) => files.filter((f) => f.key !== file.key), false);
        }, DELETE_ANIMATION_MS);

        deleteFiles(uuid, directory, [file.name]).catch((error) => {
            window.clearTimeout(removeTimer);
            mutate();
            clearAndAddHttpError({ key: 'files', error });
        });
    };

    const doCopy = () => {
        const beforeNames = new Set((currentFiles || []).map((f) => f.name));
        setShowSpinner(true);
        clearFlashes('files');

        copyFile(uuid, fullPath)
            .then(async () => {
                const updated = await loadDirectory(uuid, cleanDirectoryPath(directory));
                const created = updated.filter((f) => !beforeNames.has(f.name)).map((f) => f.name);
                if (created.length > 0) {
                    markFilesCreated(created);
                }
                setShowSpinner(false);
                await mutate(updated, false);
            })
            .catch((error) => {
                setShowSpinner(false);
                clearAndAddHttpError({ key: 'files', error });
            });
    };

    const doDownload = () => {
        clearFlashes('files');
        markFileDownloading(file.name);

        getFileDownloadUrl(uuid, fullPath)
            .then((url) => {
                const anchor = document.createElement('a');
                anchor.href = url;
                anchor.rel = 'noopener';
                anchor.style.display = 'none';
                document.body.appendChild(anchor);
                anchor.click();
                document.body.removeChild(anchor);
            })
            .catch((error) => clearAndAddHttpError({ key: 'files', error }));
    };

    const doArchive = () => {
        setShowSpinner(true);
        clearFlashes('files');

        compressFiles(uuid, directory, [file.name])
            .then((created) => {
                setShowSpinner(false);
                markArchiveCreated(created.name);
                return mutate((items) =>
                    items ? [...items.filter((i) => i.name !== created.name), created] : [created]
                );
            })
            .catch((error) => {
                setShowSpinner(false);
                clearAndAddHttpError({ key: 'files', error });
            });
    };

    const doUnarchive = () => {
        const beforeSnapshot = new Map(
            (currentFiles || []).map((f) => [f.name, { mtime: f.modifiedAt.getTime(), size: f.size }])
        );
        setShowSpinner(true);
        clearFlashes('files');

        decompressFiles(uuid, directory, file.name)
            .then(async () => {
                const updated = await loadDirectory(uuid, cleanDirectoryPath(directory));
                const extracted = updated
                    .filter((f) => {
                        if (f.name === file.name) return false;
                        const prev = beforeSnapshot.get(f.name);
                        if (!prev) return true;
                        return f.modifiedAt.getTime() !== prev.mtime || f.size !== prev.size;
                    })
                    .map((f) => f.name);
                if (extracted.length > 0) {
                    markFilesCreated(extracted);
                }
                setShowSpinner(false);
                await mutate(updated, false);
            })
            .catch((error) => {
                setShowSpinner(false);
                clearAndAddHttpError({ key: 'files', error });
            });
    };

    return (
        <>
            <Dialog.Confirm
                open={showConfirmation}
                onClose={() => setShowConfirmation(false)}
                title={`Delete ${file.isFile ? 'File' : 'Directory'}`}
                confirm={'Delete'}
                onConfirmed={doDeletion}
            >
                You will not be able to recover the contents of&nbsp;
                <span className={'font-semibold text-gray-50'}>{file.name}</span> once deleted.
            </Dialog.Confirm>
            {modal ? (
                modal === 'chmod' ? (
                    <ChmodFileModal
                        visible
                        appear
                        files={[{ file: file.name, mode: file.modeBits }]}
                        onDismissed={() => setModal(null)}
                    />
                ) : (
                    <RenameFileModal
                        visible
                        appear
                        files={[file.name]}
                        useMoveTerminology={modal === 'move'}
                        onDismissed={() => setModal(null)}
                    />
                )
            ) : null}
            <SpinnerOverlay visible={showSpinner} fixed size={'large'} />
            <CopyToast visible={Boolean(copiedPath)} message={`Copied "${lastCopiedPath}" to clipboard.`} />
            <DropdownMenu
                ref={onClickRef}
                renderToggle={(onClick) => (
                    <TriggerButton
                        type={'button'}
                        aria-label={`Actions for ${file.name}`}
                        data-luminol-ripple='false'
                        onClick={onClick}
                    >
                        <LuminolIcon icon={Ellipsis} size={16} reducedMotion={'always'} />
                    </TriggerButton>
                )}
            >
                {!file.isFile && (
                    <Can action={'file.read'}>
                        <MenuAction onClick={doOpenFolder} icon={FolderOpen} title={'Open'} />
                    </Can>
                )}
                {file.isFile && file.isEditable() && (
                    <Can action={'file.read-content'}>
                        <MenuAction onClick={doEditFile} icon={FilePenLine} title={'Edit'} />
                    </Can>
                )}
                <Can action={'file.update'}>
                    <MenuAction onClick={() => setModal('rename')} icon={Pencil} title={'Rename'} />
                    <MenuAction onClick={() => setModal('move')} icon={FolderInput} title={'Move'} />
                    <MenuAction onClick={() => setModal('chmod')} icon={SlidersHorizontal} title={'Permissions'} />
                </Can>
                {file.isFile && (
                    <Can action={'file.create'}>
                        <MenuAction onClick={doCopy} icon={Copy} title={'Copy'} />
                    </Can>
                )}
                <MenuAction onClick={doCopyPath} icon={ClipboardCopy} title={'Copy Path'} />
                {file.isArchiveType() ? (
                    <Can action={['file.archive', 'file.create']} matchAny>
                        <MenuAction onClick={doUnarchive} icon={PackageOpen} title={'Unarchive'} />
                    </Can>
                ) : (
                    <Can action={'file.archive'}>
                        <MenuAction onClick={doArchive} icon={FileArchive} title={'Archive'} />
                    </Can>
                )}
                {file.isFile && <MenuAction onClick={doDownload} icon={Download} title={'Download'} />}
                <Can action={'file.delete'}>
                    <DropdownDivider />
                    <MenuAction onClick={() => setShowConfirmation(true)} icon={Trash2} title={'Delete'} danger />
                </Can>
            </DropdownMenu>
        </>
    );
};

export default memo(FileDropdownMenu, isEqual);
