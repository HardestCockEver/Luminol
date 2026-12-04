import React, { useContext, useEffect, useState } from 'react';
import asDialog from '@/hoc/asDialog';
import { Dialog, DialogWrapperContext } from '@/components/elements/dialog';
import { Button } from '@/components/elements/button/index';
import { Input } from '@/components/elements/inputs';
import Tooltip from '@/components/elements/tooltip/Tooltip';
import FlashMessageRender from '@/components/FlashMessageRender';
import { useFlashKey } from '@/plugins/useFlash';
import { deletePasskey } from '@/api/account/passkeys';
import { Passkey } from '@definitions/user';

interface Props {
    passkey: Passkey;
    onDeleted: (id: number) => void;
}

const DeletePasskeyDialog = ({ passkey, onDeleted }: Props) => {
    const [submitting, setSubmitting] = useState(false);
    const [password, setPassword] = useState('');
    const { clearFlashes, clearAndAddHttpError } = useFlashKey('account:passkeys:delete');
    const { close, setProps } = useContext(DialogWrapperContext);

    useEffect(() => {
        clearFlashes();
    }, []);

    useEffect(() => {
        setProps((state) => ({ ...state, preventExternalClose: submitting }));
    }, [submitting]);

    const submit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        e.stopPropagation();

        if (submitting || !password.length) return;

        setSubmitting(true);
        clearFlashes();

        deletePasskey(passkey.id, password)
            .then(() => {
                onDeleted(passkey.id);
                close();
            })
            .catch((error) => {
                clearAndAddHttpError(error);
                setSubmitting(false);
            });
    };

    return (
        <form id={'delete-passkey-form'} className={'mt-2'} onSubmit={submit}>
            <FlashMessageRender byKey={'account:passkeys:delete'} className={'mb-4'} />
            <p className={'mb-3'}>
                Confirm your account password to remove <strong>{passkey.name}</strong>.
            </p>
            <label className={'block pb-1'} htmlFor={'delete-passkey-password'}>
                Account password
            </label>
            <Input.Text
                id={'delete-passkey-password'}
                type={'password'}
                variant={Input.Text.Variants.Loose}
                value={password}
                autoComplete={'current-password'}
                disabled={submitting}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPassword(e.currentTarget.value)}
            />
            <Dialog.Footer>
                <Button.Text onClick={close} disabled={submitting}>
                    Cancel
                </Button.Text>
                <Tooltip
                    delay={100}
                    disabled={password.length > 0}
                    content={'You must enter your account password to remove this passkey.'}
                >
                    <Button.Danger
                        type={'submit'}
                        form={'delete-passkey-form'}
                        disabled={submitting || !password.length}
                    >
                        Remove passkey
                    </Button.Danger>
                </Tooltip>
            </Dialog.Footer>
        </form>
    );
};

export default asDialog({
    title: 'Remove Passkey',
    description: 'Once removed, this passkey can no longer be used to sign in to your account.',
})(DeletePasskeyDialog);
