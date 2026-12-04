import { LuminolFontAwesomeIcon } from '@/components/elements/Icon';
import { faFileAlt, faFileArchive, faFileImport, faFolder } from '@fortawesome/free-solid-svg-icons';
import { encodePathSegments } from '@/helpers';
import { differenceInHours, format, formatDistanceToNow } from 'date-fns';
import React, { memo, useEffect, useState } from 'react';
import { FileObject } from '@/api/server/files/loadDirectory';
import FileDropdownMenu from '@/components/server/files/FileDropdownMenu';
import { ServerContext } from '@/state/server';
import { NavLink, useRouteMatch } from 'react-router-dom';
import tw from 'twin.macro';
import isEqual from 'react-fast-compare';
import SelectFileCheckbox from '@/components/server/files/SelectFileCheckbox';
import { usePermissions } from '@/plugins/usePermissions';
import { join } from 'pathe';
import { bytesToString } from '@/lib/formatters';
import classNames from 'classnames';
import {
    ARCHIVE_ANIMATION_MS,
    ARCHIVED_FILE_EVENT,
    consumeArchiveHighlight,
    consumeRenameHighlight,
    DELETE_ANIMATION_MS,
    DELETING_FILES_EVENT,
    DOWNLOAD_ANIMATION_MS,
    DOWNLOADING_FILE_EVENT,
    MOVE_OUT_ANIMATION_MS,
    MOVING_OUT_FILES_EVENT,
    RENAMED_FILE_EVENT,
    RenameDetail,
} from '@/components/server/files/archiveHighlight';
import PixelWipeOverlay from '@/components/server/files/PixelWipeOverlay';
import RenameTextEffect from '@/components/server/files/RenameTextEffect';
import styles from './style.module.css';

const Clickable: React.FC<{ file: FileObject }> = memo(({ file, children }) => {
    const [canRead] = usePermissions(['file.read']);
    const [canReadContents] = usePermissions(['file.read-content']);
    const directory = ServerContext.useStoreState((state) => state.files.directory);

    const match = useRouteMatch();

    return (file.isFile && (!file.isEditable() || !canReadContents)) || (!file.isFile && !canRead) ? (
        <div className={styles.details}>{children}</div>
    ) : (
        <NavLink
            className={styles.details}
            to={`${match.url}${file.isFile ? '/edit' : ''}#${encodePathSegments(join(directory, file.name))}`}
        >
            {children}
        </NavLink>
    );
}, isEqual);

const FileObjectRow = ({ file, index }: { file: FileObject; index?: number }) => {
    const [archiveFlash, setArchiveFlash] = useState(() => consumeArchiveHighlight(file.name));
    const [renameOrigin, setRenameOrigin] = useState<string | null>(() => consumeRenameHighlight(file.name));
    const [settled, setSettled] = useState(() => Boolean(renameOrigin || archiveFlash));
    const [downloadingFlash, setDownloadingFlash] = useState(false);
    const [deletingFlash, setDeletingFlash] = useState(false);
    const [movingOutFlash, setMovingOutFlash] = useState(false);

    useEffect(() => {
        if (renameOrigin || archiveFlash) {
            setSettled(true);
        }
    }, [renameOrigin, archiveFlash]);

    useEffect(() => {
        const onArchiveCreated = (event: Event) => {
            const custom = event as CustomEvent<string | string[]>;
            const matched = Array.isArray(custom.detail)
                ? custom.detail.includes(file.name)
                : custom.detail === file.name;
            if (matched) {
                consumeArchiveHighlight(file.name);
                setArchiveFlash(true);
            }
        };

        const onFileRenamed = (event: Event) => {
            const custom = event as CustomEvent<RenameDetail>;
            if (custom.detail?.to === file.name) {
                consumeRenameHighlight(file.name);
                setRenameOrigin(custom.detail.from);
            }
        };

        const onFileDownloading = (event: Event) => {
            const custom = event as CustomEvent<string>;
            if (custom.detail === file.name) {
                setDownloadingFlash(false);
                window.requestAnimationFrame(() => setDownloadingFlash(true));
            }
        };

        const onFilesDeleting = (event: Event) => {
            const custom = event as CustomEvent<string[]>;
            if (Array.isArray(custom.detail) && custom.detail.includes(file.name)) {
                setDeletingFlash(true);
            }
        };

        const onFilesMovingOut = (event: Event) => {
            const custom = event as CustomEvent<string[]>;
            if (Array.isArray(custom.detail) && custom.detail.includes(file.name)) {
                setMovingOutFlash(true);
            }
        };

        window.addEventListener(ARCHIVED_FILE_EVENT, onArchiveCreated);
        window.addEventListener(RENAMED_FILE_EVENT, onFileRenamed);
        window.addEventListener(DOWNLOADING_FILE_EVENT, onFileDownloading);
        window.addEventListener(DELETING_FILES_EVENT, onFilesDeleting);
        window.addEventListener(MOVING_OUT_FILES_EVENT, onFilesMovingOut);
        return () => {
            window.removeEventListener(ARCHIVED_FILE_EVENT, onArchiveCreated);
            window.removeEventListener(RENAMED_FILE_EVENT, onFileRenamed);
            window.removeEventListener(DOWNLOADING_FILE_EVENT, onFileDownloading);
            window.removeEventListener(DELETING_FILES_EVENT, onFilesDeleting);
            window.removeEventListener(MOVING_OUT_FILES_EVENT, onFilesMovingOut);
        };
    }, [file.name]);

    useEffect(() => {
        if (!archiveFlash) return undefined;
        const timer = window.setTimeout(() => setArchiveFlash(false), ARCHIVE_ANIMATION_MS + 40);
        return () => window.clearTimeout(timer);
    }, [archiveFlash]);

    useEffect(() => {
        if (!downloadingFlash) return undefined;
        const timer = window.setTimeout(() => setDownloadingFlash(false), DOWNLOAD_ANIMATION_MS + 40);
        return () => window.clearTimeout(timer);
    }, [downloadingFlash]);

    useEffect(() => {
        if (!deletingFlash) return undefined;
        const timer = window.setTimeout(() => setDeletingFlash(false), DELETE_ANIMATION_MS + 120);
        return () => window.clearTimeout(timer);
    }, [deletingFlash]);

    useEffect(() => {
        if (!movingOutFlash) return undefined;
        const timer = window.setTimeout(() => setMovingOutFlash(false), MOVE_OUT_ANIMATION_MS + 120);
        return () => window.clearTimeout(timer);
    }, [movingOutFlash]);

    return (
        <div
            className={classNames(styles.file_row, {
                [styles.settled]: settled,
                [styles.archive_flash]: archiveFlash,
                [styles.rename_flash]: Boolean(renameOrigin),
                [styles.download_flash]: downloadingFlash,
                [styles.delete_flash]: deletingFlash,
                [styles.move_out_flash]: movingOutFlash,
            })}
            key={file.name}
            style={{ '--row-index': Math.min(index ?? 0, 20) } as React.CSSProperties}
            onAnimationEnd={(e) => {
                if (e.target === e.currentTarget && !settled) {
                    setSettled(true);
                }
            }}
            onContextMenu={(e) => {
                e.preventDefault();
                window.dispatchEvent(new CustomEvent(`pterodactyl:files:ctx:${file.key}`, { detail: e.clientX }));
            }}
        >
            {archiveFlash && <PixelWipeOverlay variant={'white'} durationMs={ARCHIVE_ANIMATION_MS} />}
            {downloadingFlash && <PixelWipeOverlay variant={'yellow'} durationMs={DOWNLOAD_ANIMATION_MS} />}
            {movingOutFlash && <PixelWipeOverlay variant={'white-exit'} durationMs={MOVE_OUT_ANIMATION_MS} />}
            {deletingFlash && <PixelWipeOverlay variant={'red'} durationMs={DELETE_ANIMATION_MS} />}
            <SelectFileCheckbox name={file.name} />
            <Clickable file={file}>
                <div css={tw`flex-none text-neutral-400 ml-6 mr-4 text-lg pl-3`}>
                    {file.isFile ? (
                        <LuminolFontAwesomeIcon
                            icon={file.isSymlink ? faFileImport : file.isArchiveType() ? faFileArchive : faFileAlt}
                        />
                    ) : (
                        <LuminolFontAwesomeIcon icon={faFolder} />
                    )}
                </div>
                <div css={tw`flex-1 truncate`}>
                    {renameOrigin ? (
                        <RenameTextEffect from={renameOrigin} to={file.name} onComplete={() => setRenameOrigin(null)} />
                    ) : (
                        file.name
                    )}
                </div>
                {file.isFile && <div css={tw`w-1/6 text-right mr-4 hidden sm:block`}>{bytesToString(file.size)}</div>}
                <div css={tw`w-1/5 text-right mr-4 hidden md:block`} title={file.modifiedAt.toString()}>
                    {Math.abs(differenceInHours(file.modifiedAt, new Date())) > 48
                        ? format(file.modifiedAt, 'MMM do, yyyy h:mma')
                        : formatDistanceToNow(file.modifiedAt, { addSuffix: true })}
                </div>
            </Clickable>
            <FileDropdownMenu file={file} />
        </div>
    );
};

export default memo(FileObjectRow, (prevProps, nextProps) => {
    if (prevProps.index !== nextProps.index) {
        return false;
    }

    /* eslint-disable @typescript-eslint/no-unused-vars */
    const { isArchiveType, isEditable, ...prevFile } = prevProps.file;
    const { isArchiveType: nextIsArchiveType, isEditable: nextIsEditable, ...nextFile } = nextProps.file;
    /* eslint-enable @typescript-eslint/no-unused-vars */

    return isEqual(prevFile, nextFile);
});
