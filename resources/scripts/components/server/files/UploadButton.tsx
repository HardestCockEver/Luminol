import axios, { AxiosProgressEvent } from 'axios';
import getFileUploadUrl from '@/api/server/files/getFileUploadUrl';
import tw from 'twin.macro';
import { Button } from '@/components/elements/button/index';
import React, { useEffect, useRef } from 'react';
import { ModalMask } from '@/components/elements/Modal';
import Fade from '@/components/elements/Fade';
import useEventListener from '@/plugins/useEventListener';
import { useFlashKey } from '@/plugins/useFlash';
import useFileManagerSwr from '@/plugins/useFileManagerSwr';
import { ServerContext } from '@/state/server';
import { WithClassname } from '@/components/types';
import Portal from '@/components/elements/Portal';
import { CloudUpload } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { useSignal } from '@preact/signals-react';
import { markFilesCreated } from '@/components/server/files/archiveHighlight';

function isFileOrDirectory(event: DragEvent): boolean {
    if (!event.dataTransfer?.types) {
        return false;
    }

    return event.dataTransfer.types.some((value) => value.toLowerCase() === 'files');
}

function isUploadCanceled(error: unknown): boolean {
    if (axios.isCancel(error)) {
        return true;
    }

    if (!error || typeof error !== 'object') {
        return false;
    }

    const candidate = error as { code?: string; name?: string; message?: string };
    return (
        candidate.code === 'ERR_CANCELED' ||
        candidate.name === 'CanceledError' ||
        candidate.name === 'AbortError' ||
        candidate.message === 'canceled'
    );
}

export default ({ className }: WithClassname) => {
    const fileUploadInput = useRef<HTMLInputElement>(null);

    const visible = useSignal(false);
    const timeouts = useSignal<NodeJS.Timeout[]>([]);

    const { mutate } = useFileManagerSwr();
    const { addError, clearAndAddHttpError } = useFlashKey('files');

    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const directory = ServerContext.useStoreState((state) => state.files.directory);
    const { clearFileUploads, removeFileUpload, pushFileUpload, setUploadProgress } = ServerContext.useStoreActions(
        (actions) => actions.files
    );

    useEventListener(
        'dragenter',
        (e) => {
            e.preventDefault();
            e.stopPropagation();
            if (isFileOrDirectory(e)) {
                visible.value = true;
            }
        },
        { capture: true }
    );

    useEventListener('dragexit', () => (visible.value = false), { capture: true });

    useEventListener('keydown', () => (visible.value = false));

    useEffect(() => {
        return () => timeouts.value.forEach(clearTimeout);
    }, []);

    const onUploadProgress = (data: AxiosProgressEvent, name: string, total: number) => {
        setUploadProgress({ name, loaded: Math.min(total, data.loaded) });
    };

    const onFileSubmission = (files: FileList) => {
        clearAndAddHttpError();
        const list = Array.from(files);
        if (list.some((file) => !file.type && (!file.size || file.size === 4096))) {
            return addError('Folder uploads are not supported.', 'Error');
        }

        const uploads = list.map((file) => {
            const controller = new AbortController();
            pushFileUpload({
                name: file.name,
                data: { abort: controller, loaded: 0, total: file.size },
            });

            return () =>
                getFileUploadUrl(uuid)
                    .then((url) => {
                        if (controller.signal.aborted) {
                            removeFileUpload(file.name);
                            return false;
                        }

                        return axios
                            .post(
                                url,
                                { files: file },
                                {
                                    signal: controller.signal,
                                    headers: { 'Content-Type': 'multipart/form-data' },
                                    params: { directory },
                                    onUploadProgress: (data) => onUploadProgress(data, file.name, file.size),
                                }
                            )
                            .then(() => {
                                setUploadProgress({ name: file.name, loaded: file.size });
                                timeouts.value.push(setTimeout(() => removeFileUpload(file.name), 280));
                                return true;
                            });
                    })
                    .catch((error) => {
                        if (controller.signal.aborted || isUploadCanceled(error)) {
                            removeFileUpload(file.name);
                            return false;
                        }

                        throw error;
                    });
        });

        Promise.all(uploads.map((fn) => fn()))
            .then(async (results) => {
                const uploadedNames = list.filter((_, idx) => results[idx]).map((f) => f.name);
                if (uploadedNames.length > 0) {
                    markFilesCreated(uploadedNames);
                    await mutate();
                }
            })
            .catch((error) => {
                if (isUploadCanceled(error)) {
                    return;
                }

                clearFileUploads();
                clearAndAddHttpError(error);
            });
    };

    return (
        <>
            <Portal>
                <Fade appear in={visible.value} timeout={75} key={'upload_modal_mask'} unmountOnExit>
                    <ModalMask
                        onClick={() => (visible.value = false)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();

                            visible.value = false;
                            if (!e.dataTransfer?.files.length) return;

                            onFileSubmission(e.dataTransfer.files);
                        }}
                    >
                        <div className={'w-full flex items-center justify-center pointer-events-none'}>
                            <div
                                className={
                                    'flex items-center space-x-4 w-full rounded-lg p-6 mx-10 max-w-sm shadow-2xl'
                                }
                                style={{
                                    background: 'var(--luminol-elevated, #1c1c1c)',
                                    border: '1px solid var(--luminol-border, #3a3a3a)',
                                    color: 'var(--luminol-text, #f0f0f0)',
                                }}
                            >
                                <LuminolIcon icon={CloudUpload} size={40} className={'flex-shrink-0'} />
                                <p className={'font-header flex-1 text-lg text-neutral-100 text-center'}>
                                    Drag and drop files to upload.
                                </p>
                            </div>
                        </div>
                    </ModalMask>
                </Fade>
            </Portal>
            <input
                type={'file'}
                ref={fileUploadInput}
                css={tw`hidden`}
                onChange={(e) => {
                    if (!e.currentTarget.files) return;

                    onFileSubmission(e.currentTarget.files);
                    if (fileUploadInput.current) {
                        fileUploadInput.current.files = null;
                    }
                }}
                multiple
            />
            <Button className={className} onClick={() => fileUploadInput.current && fileUploadInput.current.click()}>
                Upload
            </Button>
        </>
    );
};
