import React, { useContext, useEffect, useState } from 'react';
import asDialog from '@/hoc/asDialog';
import { Dialog, DialogWrapperContext } from '@/components/elements/dialog';
import { Button } from '@/components/elements/button/index';
import { Input } from '@/components/elements/inputs';
import Tooltip from '@/components/elements/tooltip/Tooltip';
import FlashMessageRender from '@/components/FlashMessageRender';
import { useFlashKey } from '@/plugins/useFlash';
import { createPasskey, getPasskeyRegistrationOptions } from '@/api/account/passkeys';
import {
    isWebAuthnCancelled,
    startPasskeyRegistration,
    suggestPasskeyName,
    webauthnErrorToHuman,
} from '@/lib/webauthn';
import { Passkey } from '@definitions/user';

interface Props {
    onCreated: (passkey: Passkey) => void;
}

const SetupPasskeyDialog = ({ onCreated }: Props) => {
    const [submitting, setSubmitting] = useState(false);
    const [name, setName] = useState(() => suggestPasskeyName());
    const [password, setPassword] = useState('');
    const { clearFlashes, clearAndAddHttpError, addError } = useFlashKey('account:passkeys:modal');
    const { close, setProps } = useContext(DialogWrapperContext);

    useEffect(() => {
        clearFlashes();
    }, []);

    useEffect(() => {
        setProps((state) => ({ ...state, preventExternalClose: submitting }));
    }, [submitting]);

    const submit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        e.stopPropagation();

        if (submitting || !name.trim() || !password.length) return;

        setSubmitting(true);
        clearFlashes();

        try {
            const options = await getPasskeyRegistrationOptions(password);
            const credential = await startPasskeyRegistration(options);
            const created = await createPasskey(name.trim(), password, credential);
            onCreated(created);
            close();
        } catch (error) {
            if (isWebAuthnCancelled(error)) {
                setSubmitting(false);
                return;
            }
            if (error instanceof Error && 'isAxiosError' in error) {
                clearAndAddHttpError(error);
            } else {
                addError(webauthnErrorToHuman(error));
            }
            setSubmitting(false);
        }
    };

    return (
        <form id={'setup-passkey-form'} className={'mt-2'} onSubmit={submit}>
            <FlashMessageRender byKey={'account:passkeys:modal'} className={'mb-4'} />
            <label htmlFor={'passkey-name'} className={'block pb-1'}>
                Passkey name
            </label>
            <Input.Text
                id={'passkey-name'}
                variant={Input.Text.Variants.Loose}
                value={name}
                maxLength={191}
                placeholder={'e.g. MacBook Touch ID, iPhone, YubiKey'}
                autoComplete={'off'}
                disabled={submitting}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.currentTarget.value)}
            />
            <label htmlFor={'passkey-password'} className={'block mt-3 pb-1'}>
                Account password
            </label>
            <Input.Text
                id={'passkey-password'}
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
                    disabled={name.trim().length > 0 && password.length > 0}
                    content={'Enter a name for this passkey and your account password to continue.'}
                >
                    <Button
                        type={'submit'}
                        form={'setup-passkey-form'}
                        disabled={submitting || !name.trim().length || !password.length}
                    >
                        {submitting ? 'Waiting for device…' : 'Create passkey'}
                    </Button>
                </Tooltip>
            </Dialog.Footer>
        </form>
    );
};

export default asDialog({
    title: 'Add a Passkey',
    description:
        'Use Touch ID, Face ID, Windows Hello, or a security key to sign in to your account without typing a password.',
})(SetupPasskeyDialog);
