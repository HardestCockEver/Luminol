import React, { useState } from 'react';
import styled from 'styled-components/macro';
import { Trash2 } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { useFlashKey } from '@/plugins/useFlash';
import { deleteSSHKey, useSSHKeys } from '@/api/account/ssh-keys';
import { Dialog } from '@/components/elements/dialog';
import Code from '@/components/elements/Code';

const DeleteButton = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 32px;
    height: 32px;
    padding: 0;
    color: var(--luminol-text-muted, #a3a3a3);
    font-family: inherit;
    background: var(--luminol-surface, #202020);
    border: 1px solid var(--luminol-border-subtle, #383838);
    border-radius: 8px;
    cursor: pointer;
    transition: color 140ms ease, background-color 140ms ease, border-color 140ms ease;

    &:hover {
        color: var(--luminol-danger-text, #fca5a5);
        background: var(--luminol-danger-bg, #292929);
        border-color: var(--luminol-danger-border, #713f3f);
    }

    &:focus-visible {
        outline: 2px solid var(--luminol-primary);
        outline-offset: 2px;
    }
`;

const KeyName = styled(Code)`
    white-space: normal;
    overflow-wrap: anywhere;
`;

export default ({ name, fingerprint }: { name: string; fingerprint: string }) => {
    const { clearAndAddHttpError } = useFlashKey('account');
    const [visible, setVisible] = useState(false);
    const { mutate } = useSSHKeys();

    const onClick = () => {
        clearAndAddHttpError();

        Promise.all([
            mutate((data) => data?.filter((value) => value.fingerprint !== fingerprint), false),
            deleteSSHKey(fingerprint),
        ]).catch((error) => {
            mutate(undefined, true).catch(console.error);
            clearAndAddHttpError(error);
        });
    };

    return (
        <>
            <Dialog.Confirm
                open={visible}
                title={'Delete SSH Key'}
                confirm={'Delete Key'}
                onConfirmed={onClick}
                onClose={() => setVisible(false)}
            >
                Removing the <KeyName>{name}</KeyName> SSH key will invalidate its usage across the Panel.
            </Dialog.Confirm>
            <DeleteButton
                type={'button'}
                aria-label={`Delete SSH key ${name}`}
                title={`Delete SSH key ${name}`}
                onClick={() => setVisible(true)}
            >
                <span aria-hidden={'true'}>
                    <LuminolIcon icon={Trash2} size={15} reducedMotion={'always'} />
                </span>
            </DeleteButton>
        </>
    );
};
