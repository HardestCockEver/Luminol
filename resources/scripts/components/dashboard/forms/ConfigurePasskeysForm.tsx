import React, { useEffect, useState } from 'react';
import styled from 'styled-components/macro';
import { Fingerprint, Plus, Trash2 } from 'lucide';
import { format } from 'date-fns';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { usePasskeys } from '@/api/account/passkeys';
import { isPasskeySupported } from '@/lib/webauthn';
import { useFlashKey } from '@/plugins/useFlash';
import { Passkey } from '@definitions/user';
import SetupPasskeyDialog from '@/components/dashboard/forms/SetupPasskeyDialog';
import DeletePasskeyDialog from '@/components/dashboard/forms/DeletePasskeyDialog';
import { KeyCardSkeletonList } from '@/components/elements/SkeletonShimmer';

const Container = styled.div`
    font-family: var(--luminol-account-font, inherit);
    font-size: 13px;
    line-height: 1.5;
`;

const PasskeyList = styled.ul`
    display: grid;
    gap: 10px;
    margin: 0 0 12px;
    padding: 0;
    list-style: none;
`;

const PasskeyRow = styled.li`
    display: flex;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
    padding: 10px 12px;
    background: var(--luminol-hover, #202020);
    border: 1px solid var(--luminol-border-subtle, #383838);
    border-radius: 8px;

    > span {
        display: flex;
        flex: none;
        margin-top: 2px;
        color: var(--luminol-text-muted, #a3a3a3);
    }

    > div {
        flex: 1;
        min-width: 0;
    }
`;

const TitleRow = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;

    h3 {
        margin: 0;
        overflow-wrap: anywhere;
        color: var(--luminol-text, #ededed);
        font-size: 13px;
        font-weight: 500;
        line-height: 20px;
    }
`;

const Badge = styled.span`
    display: inline-flex;
    align-items: center;
    padding: 1px 6px;
    color: var(--luminol-text-secondary, #b0b0b0);
    font-size: 11px;
    font-weight: 500;
    line-height: 16px;
    background: var(--luminol-surface, #2b2b2b);
    border: 1px solid var(--luminol-border, #404040);
    border-radius: 999px;
`;

const MetaText = styled.p`
    margin: 3px 0 0;
    color: var(--luminol-text-muted, #a3a3a3);
    font-size: 12px;
    line-height: 18px;
`;

const EmptyBox = styled.p`
    margin: 0 0 12px;
    padding: 12px;
    color: var(--luminol-text-secondary, #a3a3a3);
    font-size: var(--luminol-ui-font-size, 13px);
    line-height: 20px;
    background: var(--luminol-hover, #202020);
    border: 1px dashed var(--luminol-border, #383838);
    border-radius: 8px;
`;

const ActionButton = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 34px;
    padding: 7px 12px;
    border: 1px solid var(--luminol-border, #454545);
    border-radius: 6px;
    background: var(--luminol-hover, #303030);
    color: var(--luminol-text, #f5f5f5);
    font-family: inherit;
    font-size: var(--luminol-ui-font-size, 13px);
    font-weight: 500;
    line-height: 18px;
    cursor: pointer;
    transition: background-color 140ms ease, border-color 140ms ease;

    &:not(:disabled):hover {
        border-color: var(--luminol-text-muted, #5c5c5c);
        background: var(--luminol-border-subtle, #3b3b3b);
    }

    &:focus-visible {
        outline: 2px solid var(--luminol-primary);
        outline-offset: 2px;
    }

    &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
`;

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

export default () => {
    const supported = isPasskeySupported();
    const [setupOpen, setSetupOpen] = useState(false);
    const [deletingPasskey, setDeletingPasskey] = useState<Passkey | null>(null);
    const { clearAndAddHttpError } = useFlashKey('account:passkeys');

    const { data, error, mutate } = usePasskeys({
        revalidateOnMount: true,
        revalidateOnFocus: false,
    });

    useEffect(() => {
        clearAndAddHttpError(error);
    }, [error]);

    return (
        <Container>
            <SetupPasskeyDialog
                open={setupOpen}
                onClose={() => setSetupOpen(false)}
                onCreated={(created) => {
                    void mutate((items) => [created, ...(items || [])], false);
                }}
            />
            {deletingPasskey && (
                <DeletePasskeyDialog
                    open={Boolean(deletingPasskey)}
                    passkey={deletingPasskey}
                    onClose={() => setDeletingPasskey(null)}
                    onDeleted={(deletedId) => {
                        void mutate((items) => (items || []).filter((item) => item.id !== deletedId), false);
                        setDeletingPasskey(null);
                    }}
                />
            )}

            {!data ? (
                error ? (
                    <EmptyBox role={'status'}>Unable to load passkeys right now.</EmptyBox>
                ) : (
                    <div style={{ marginBottom: 12 }}>
                        <KeyCardSkeletonList count={2} />
                    </div>
                )
            ) : data.length === 0 ? (
                <EmptyBox>No passkeys registered yet. Add one to sign in with biometrics or a security key.</EmptyBox>
            ) : (
                <PasskeyList>
                    {data.map((passkey) => (
                        <PasskeyRow key={passkey.id}>
                            <span aria-hidden={'true'}>
                                <LuminolIcon icon={Fingerprint} size={16} reducedMotion={'always'} />
                            </span>
                            <div>
                                <TitleRow>
                                    <h3>{passkey.name}</h3>
                                    {passkey.backupEligible && <Badge>Synced</Badge>}
                                </TitleRow>
                                <MetaText>
                                    Added{' '}
                                    <time dateTime={passkey.createdAt.toISOString()}>
                                        {format(passkey.createdAt, 'MMM d, yyyy')}
                                    </time>
                                    {passkey.lastUsedAt && (
                                        <>
                                            {' · Last used '}
                                            <time dateTime={passkey.lastUsedAt.toISOString()}>
                                                {format(passkey.lastUsedAt, 'MMM d, yyyy HH:mm')}
                                            </time>
                                        </>
                                    )}
                                </MetaText>
                            </div>
                            <DeleteButton
                                type={'button'}
                                aria-label={`Remove passkey ${passkey.name}`}
                                title={`Remove passkey ${passkey.name}`}
                                onClick={() => setDeletingPasskey(passkey)}
                            >
                                <span aria-hidden={'true'}>
                                    <LuminolIcon icon={Trash2} size={15} reducedMotion={'always'} />
                                </span>
                            </DeleteButton>
                        </PasskeyRow>
                    ))}
                </PasskeyList>
            )}

            {!supported ? (
                <MetaText>Passkeys require a supported browser over a secure HTTPS (or localhost) connection.</MetaText>
            ) : (
                <ActionButton type={'button'} onClick={() => setSetupOpen(true)}>
                    <LuminolIcon icon={Plus} size={15} reducedMotion={'always'} />
                    Add passkey
                </ActionButton>
            )}
        </Container>
    );
};
