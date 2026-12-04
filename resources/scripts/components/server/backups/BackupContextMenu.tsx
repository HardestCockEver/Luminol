import React, { useState } from 'react';
import { Download, Ellipsis, Lock, RotateCcw, Trash2, Unlock } from 'lucide';
import styled from 'styled-components/macro';
import { useStoreState } from 'easy-peasy';
import DropdownMenu, { DropdownButtonRow, DropdownDivider } from '@/components/elements/DropdownMenu';
import getBackupDownloadUrl from '@/api/server/backups/getBackupDownloadUrl';
import useFlash from '@/plugins/useFlash';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import deleteBackup from '@/api/server/backups/deleteBackup';
import Can from '@/components/elements/Can';
import getServerBackups from '@/api/swr/getServerBackups';
import getServerSystemBackups from '@/api/swr/getServerSystemBackups';
import { ServerBackup } from '@/api/server/types';
import { ServerContext } from '@/state/server';
import { FileActionCheckbox } from '@/components/server/files/SelectFileCheckbox';
import { restoreServerBackup } from '@/api/server/backups';
import http, { httpErrorToHuman } from '@/api/http';
import { Dialog } from '@/components/elements/dialog';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

interface Props {
    backup: ServerBackup;
}

const TriggerButton = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--luminol-text-muted, #a3a3a3);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: color 120ms ease, background-color 120ms ease;

    &:hover,
    &:focus-visible {
        color: var(--luminol-text, #ffffff);
        background: var(--luminol-hover, #2a2a2a);
        outline: none;
    }
`;

const TruncateOptionBox = styled.label`
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 14px;
    padding: 10px 12px;
    background: var(--luminol-hover, #1a1a1a);
    border: 1px solid var(--luminol-border-subtle, transparent);
    border-radius: 8px;
    color: var(--luminol-text, #e5e5e5);
    font-size: 13px;
    line-height: 18px;
    cursor: pointer;
    user-select: none;
`;

export default ({ backup }: Props) => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const setServerFromState = ServerContext.useStoreActions((actions) => actions.server.setServerFromState);
    const rootAdmin = useStoreState((state) => state.user.data!.rootAdmin);
    const [modal, setModal] = useState('');
    const [loading, setLoading] = useState(false);
    const [truncate, setTruncate] = useState(false);
    const { clearFlashes, clearAndAddHttpError } = useFlash();
    const { mutate: mutateUserBackups } = getServerBackups();
    const { mutate: mutateSystemBackups } = getServerSystemBackups();

    const canManageEntry = !backup.isSystem || rootAdmin;

    const doDownload = () => {
        setLoading(true);
        clearFlashes('backups');
        getBackupDownloadUrl(uuid, backup.uuid)
            .then((url) => {
                // @ts-expect-error this is valid
                window.location = url;
            })
            .catch((error) => {
                console.error(error);
                clearAndAddHttpError({ key: 'backups', error });
            })
            .then(() => setLoading(false));
    };

    const doDeletion = () => {
        setLoading(true);
        clearFlashes('backups');
        deleteBackup(uuid, backup.uuid)
            .then(async () => {
                if (backup.isSystem) {
                    await mutateSystemBackups(
                        (data) => ({ ...data, items: (data?.items || []).filter((b) => b.uuid !== backup.uuid) }),
                        false
                    );
                    return;
                }

                await mutateUserBackups(
                    (data) => ({
                        ...data,
                        items: (data?.items || []).filter((b) => b.uuid !== backup.uuid),
                        backupCount: Math.max(0, (data?.backupCount || 1) - 1),
                    }),
                    false
                );
            })
            .catch((error) => {
                console.error(error);
                clearAndAddHttpError({ key: 'backups', error });
                setLoading(false);
                setModal('');
            });
    };

    const doRestorationAction = () => {
        setLoading(true);
        clearFlashes('backups');
        restoreServerBackup(uuid, backup.uuid, truncate)
            .then(() =>
                setServerFromState((s) => ({
                    ...s,
                    status: 'restoring_backup',
                }))
            )
            .catch((error) => {
                console.error(error);
                clearAndAddHttpError({ key: 'backups', error });
            })
            .then(() => setLoading(false))
            .then(() => setModal(''));
    };

    const onLockToggle = () => {
        if (backup.isLocked && modal !== 'unlock') {
            return setModal('unlock');
        }

        http.post(`/api/client/servers/${uuid}/backups/${backup.uuid}/lock`)
            .then(async () => {
                if (backup.isSystem) {
                    await mutateSystemBackups(
                        (data) => ({
                            ...data,
                            items: (data?.items || []).map((b) =>
                                b.uuid !== backup.uuid ? b : { ...b, isLocked: !b.isLocked }
                            ),
                        }),
                        false
                    );
                    return;
                }

                await mutateUserBackups(
                    (data) => ({
                        ...data,
                        items: (data?.items || []).map((b) =>
                            b.uuid !== backup.uuid ? b : { ...b, isLocked: !b.isLocked }
                        ),
                    }),
                    false
                );
            })
            .catch((error) => alert(httpErrorToHuman(error)))
            .then(() => setModal(''));
    };

    return (
        <>
            <Dialog.Confirm
                open={modal === 'unlock'}
                onClose={() => setModal('')}
                title={`Unlock "${backup.name}"`}
                onConfirmed={onLockToggle}
            >
                This backup will no longer be protected from automated or accidental deletions.
            </Dialog.Confirm>
            <Dialog.Confirm
                open={modal === 'restore'}
                onClose={() => setModal('')}
                confirm={'Restore'}
                title={`Restore "${backup.name}"`}
                onConfirmed={() => doRestorationAction()}
            >
                <p>
                    Your server will be stopped. You will not be able to control the power state, access the file
                    manager, or create additional backups until completed.
                </p>
                <TruncateOptionBox htmlFor={`restore_truncate_${backup.uuid}`}>
                    <FileActionCheckbox
                        id={`restore_truncate_${backup.uuid}`}
                        checked={truncate}
                        onChange={() => setTruncate((s) => !s)}
                    />
                    <span>Delete all existing server files before restoring this backup.</span>
                </TruncateOptionBox>
            </Dialog.Confirm>
            <Dialog.Confirm
                title={`Delete "${backup.name}"`}
                confirm={'Delete'}
                open={modal === 'delete'}
                onClose={() => setModal('')}
                onConfirmed={doDeletion}
            >
                This is a permanent operation. The backup cannot be recovered once deleted.
            </Dialog.Confirm>
            <SpinnerOverlay visible={loading} fixed />
            {backup.isSuccessful ? (
                <DropdownMenu
                    renderToggle={(onClick) => (
                        <TriggerButton
                            type={'button'}
                            aria-label={`Actions for ${backup.name}`}
                            data-luminol-ripple='false'
                            onClick={onClick}
                        >
                            <LuminolIcon icon={Ellipsis} size={16} reducedMotion={'always'} />
                        </TriggerButton>
                    )}
                >
                    <Can action={'backup.download'}>
                        <DropdownButtonRow type={'button'} data-luminol-ripple='false' onClick={doDownload}>
                            <LuminolIcon icon={Download} size={14} reducedMotion={'always'} />
                            <span>Download</span>
                        </DropdownButtonRow>
                    </Can>
                    <Can action={'backup.restore'}>
                        <DropdownButtonRow
                            type={'button'}
                            data-luminol-ripple='false'
                            onClick={() => setModal('restore')}
                        >
                            <LuminolIcon icon={RotateCcw} size={14} reducedMotion={'always'} />
                            <span>Restore</span>
                        </DropdownButtonRow>
                    </Can>
                    {canManageEntry && (
                        <Can action={'backup.delete'}>
                            <DropdownButtonRow type={'button'} data-luminol-ripple='false' onClick={onLockToggle}>
                                <LuminolIcon
                                    icon={backup.isLocked ? Unlock : Lock}
                                    size={14}
                                    reducedMotion={'always'}
                                />
                                <span>{backup.isLocked ? 'Unlock' : 'Lock'}</span>
                            </DropdownButtonRow>
                            {!backup.isLocked && (
                                <>
                                    <DropdownDivider />
                                    <DropdownButtonRow
                                        type={'button'}
                                        danger
                                        data-luminol-ripple='false'
                                        onClick={() => setModal('delete')}
                                    >
                                        <LuminolIcon icon={Trash2} size={14} reducedMotion={'always'} />
                                        <span>Delete</span>
                                    </DropdownButtonRow>
                                </>
                            )}
                        </Can>
                    )}
                </DropdownMenu>
            ) : canManageEntry ? (
                <TriggerButton
                    type={'button'}
                    aria-label={'Delete failed backup'}
                    data-luminol-ripple='false'
                    onClick={() => setModal('delete')}
                >
                    <LuminolIcon icon={Trash2} size={15} reducedMotion={'always'} />
                </TriggerButton>
            ) : null}
        </>
    );
};
