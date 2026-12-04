export const ARCHIVED_FILE_EVENT = 'luminol:archive-created';
export const DELETING_FILES_EVENT = 'luminol:files-deleting';
export const MOVING_OUT_FILES_EVENT = 'luminol:files-moving-out';
export const DOWNLOADING_FILE_EVENT = 'luminol:file-downloading';
export const RENAMED_FILE_EVENT = 'luminol:file-renamed';
export const ARCHIVE_ANIMATION_MS = 780;
export const DOWNLOAD_ANIMATION_MS = 680;
export const RENAME_TEXT_ANIMATION_MS = 540;
export const DELETE_ANIMATION_MS = 580;
export const MOVE_OUT_ANIMATION_MS = 560;

export interface RenameDetail {
    from: string;
    to: string;
}

const recentCreated = new Map<string, number>();
const recentRenamed = new Map<string, { from: string; timestamp: number }>();
const EXPIRY_MS = 4000;

export const markFilesCreated = (fileNames: string[]): void => {
    if (fileNames.length === 0) return;

    const now = Date.now();
    recentCreated.forEach((timestamp, key) => {
        if (now - timestamp > EXPIRY_MS) {
            recentCreated.delete(key);
        }
    });

    fileNames.forEach((name) => {
        recentCreated.set(name, now);
    });

    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent<string[]>(ARCHIVED_FILE_EVENT, { detail: fileNames }));
        window.requestAnimationFrame(() => {
            const unconsumed = fileNames.filter((name) => recentCreated.has(name));
            if (unconsumed.length > 0) {
                window.dispatchEvent(new CustomEvent<string[]>(ARCHIVED_FILE_EVENT, { detail: unconsumed }));
            }
        });
    }
};

export const markArchiveCreated = (fileName: string): void => {
    markFilesCreated([fileName]);
};

export const consumeArchiveHighlight = (fileName: string): boolean => {
    const timestamp = recentCreated.get(fileName);
    if (!timestamp) return false;

    recentCreated.delete(fileName);
    return Date.now() - timestamp <= EXPIRY_MS;
};

export const markFilesDeleting = (fileNames: string[]): void => {
    if (typeof window === 'undefined' || fileNames.length === 0) return;

    window.dispatchEvent(new CustomEvent<string[]>(DELETING_FILES_EVENT, { detail: fileNames }));
};

export const markFilesMovingOut = (fileNames: string[]): void => {
    if (typeof window === 'undefined' || fileNames.length === 0) return;

    window.dispatchEvent(new CustomEvent<string[]>(MOVING_OUT_FILES_EVENT, { detail: fileNames }));
};

export const markFileDownloading = (fileName: string): void => {
    if (typeof window === 'undefined' || !fileName) return;

    window.dispatchEvent(new CustomEvent<string>(DOWNLOADING_FILE_EVENT, { detail: fileName }));
};

export const markFileRenamed = (from: string, to: string): void => {
    if (!to || from === to) return;

    const now = Date.now();
    recentRenamed.forEach((entry, key) => {
        if (now - entry.timestamp > EXPIRY_MS) {
            recentRenamed.delete(key);
        }
    });

    recentRenamed.set(to, { from, timestamp: now });

    if (typeof window !== 'undefined') {
        const detail: RenameDetail = { from, to };
        window.dispatchEvent(new CustomEvent<RenameDetail>(RENAMED_FILE_EVENT, { detail }));
        window.requestAnimationFrame(() => {
            if (recentRenamed.has(to)) {
                window.dispatchEvent(new CustomEvent<RenameDetail>(RENAMED_FILE_EVENT, { detail }));
            }
        });
    }
};

export const consumeRenameHighlight = (fileName: string): string | null => {
    const entry = recentRenamed.get(fileName);
    if (!entry) return null;

    recentRenamed.delete(fileName);
    return Date.now() - entry.timestamp <= EXPIRY_MS ? entry.from : null;
};
