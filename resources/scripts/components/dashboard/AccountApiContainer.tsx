import React, { useEffect, useState } from 'react';
import { KeyRound, List, Plus, Trash2 } from 'lucide';
import styled from 'styled-components/macro';
import CreateApiKeyForm from '@/components/dashboard/forms/CreateApiKeyForm';
import getApiKeys, { ApiKey } from '@/api/account/getApiKeys';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import deleteApiKey from '@/api/account/deleteApiKey';
import FlashMessageRender from '@/components/FlashMessageRender';
import { format } from 'date-fns';
import PageContentBlock from '@/components/elements/PageContentBlock';
import { Dialog } from '@/components/elements/dialog';
import { useFlashKey } from '@/plugins/useFlash';
import Code from '@/components/elements/Code';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { KeyCardSkeletonList } from '@/components/elements/SkeletonShimmer';

const AccountPage = styled(PageContentBlock)`
    max-width: 1040px;
    color: var(--luminol-text, #ededed);
    font-family: var(--luminol-account-font, 'Geist Variable', system-ui, sans-serif);
    background: var(--luminol-background, #141414);

    @media (min-width: 1080px) {
        margin-right: auto;
        margin-left: auto;
    }
`;

const PageHeader = styled.header`
    margin-bottom: 16px;

    h1 {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0;
        color: var(--luminol-text, #ededed);
        font-size: 18px;
        font-weight: 600;
        line-height: 26px;
        letter-spacing: -0.02em;
    }

    p {
        margin: 4px 0 0;
        color: var(--luminol-text-secondary, #a3a3a3);
        font-size: var(--luminol-ui-font-size, 13px);
        line-height: 20px;
    }
`;

const SettingsGrid = styled.div`
    display: grid;
    align-items: start;
    gap: 16px;
    margin-bottom: 16px;

    @media (min-width: 900px) {
        grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
    }
`;

const SettingsSection = styled.section`
    position: relative;
    min-width: 0;
    padding: 18px;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #383838);
    border-radius: 12px;

    @media (max-width: 479px) {
        padding: 16px;
    }
`;

const SectionHeader = styled.header`
    margin-bottom: 14px;

    h2 {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0;
        color: var(--luminol-text, #ededed);
        font-size: 15px;
        font-weight: 600;
        line-height: 22px;
        letter-spacing: -0.01em;
    }

    p {
        margin: 4px 0 0;
        color: var(--luminol-text-secondary, #a3a3a3);
        font-size: var(--luminol-ui-font-size, 13px);
        line-height: 20px;
    }
`;

const Icon = styled.span`
    display: flex;
    flex: none;
    color: var(--luminol-text-muted, #a3a3a3);
`;

const KeyList = styled.ul`
    margin: 0;
    padding: 0;
    list-style: none;
`;

const KeyRow = styled.li`
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 12px 0;
    border-top: 1px solid var(--luminol-border-subtle, #383838);

    &:first-child {
        padding-top: 0;
        border-top: 0;
    }

    &:last-child {
        padding-bottom: 0;
    }
`;

const KeyDetails = styled.div`
    min-width: 0;
    flex: 1;
    font-size: var(--luminol-ui-font-size, 13px);
    line-height: 20px;
    overflow-wrap: anywhere;

    p {
        margin: 0;
        color: var(--luminol-text, #ededed);
    }

    code,
    small {
        color: var(--luminol-text-secondary, #a3a3a3);
        font-size: 12px;
        line-height: 18px;
    }

    code {
        display: block;
        margin: 2px 0;
        font-family: var(--luminol-code-font, monospace);
    }
`;

const DeleteButton = styled.button`
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 6px 9px;
    border: 1px solid var(--luminol-danger-border, rgba(244, 63, 94, 0.34));
    border-radius: 6px;
    background: var(--luminol-danger-bg, rgba(244, 63, 94, 0.14));
    color: var(--luminol-danger-text, #fca5a5);
    font-family: inherit;
    font-size: 12px;
    line-height: 18px;
    cursor: pointer;
    transition: background-color 140ms ease, opacity 140ms ease;

    &:not(:disabled):hover {
        opacity: 0.88;
    }

    &:focus-visible {
        outline: 2px solid var(--luminol-primary);
        outline-offset: 2px;
    }

    &:disabled {
        opacity: 0.45;
        cursor: not-allowed;
    }
`;

const EmptyState = styled.p`
    margin: 0;
    color: var(--luminol-text-muted, #a3a3a3);
    font-size: var(--luminol-ui-font-size, 13px);
    line-height: 20px;
`;

export default () => {
    const [deleteIdentifier, setDeleteIdentifier] = useState('');
    const [keys, setKeys] = useState<ApiKey[]>([]);
    const [initialLoading, setInitialLoading] = useState(true);
    const [deleting, setDeleting] = useState(false);
    const { clearAndAddHttpError } = useFlashKey('account');

    useEffect(() => {
        getApiKeys()
            .then((keys) => setKeys(keys))
            .catch((error) => clearAndAddHttpError(error))
            .then(() => setInitialLoading(false));
    }, []);

    const doDeletion = (identifier: string) => {
        setDeleting(true);

        clearAndAddHttpError();
        deleteApiKey(identifier)
            .then(() => setKeys((s) => [...(s || []).filter((key) => key.identifier !== identifier)]))
            .catch((error) => clearAndAddHttpError(error))
            .then(() => {
                setDeleting(false);
                setDeleteIdentifier('');
            });
    };

    return (
        <AccountPage title={'Account API'}>
            <PageHeader>
                <h1>
                    <Icon aria-hidden={'true'}>
                        <LuminolIcon icon={KeyRound} size={18} reducedMotion={'always'} />
                    </Icon>
                    API keys
                </h1>
                <p>Create and manage keys for the client API.</p>
            </PageHeader>
            <FlashMessageRender byKey={'account'} />
            <SettingsGrid>
                <SettingsSection aria-labelledby={'account-create-api-title'}>
                    <SectionHeader>
                        <h2 id={'account-create-api-title'}>
                            <Icon aria-hidden={'true'}>
                                <LuminolIcon icon={Plus} size={17} reducedMotion={'always'} />
                            </Icon>
                            Create API key
                        </h2>
                        <p>Name your key and optionally restrict its IP addresses.</p>
                    </SectionHeader>
                    <CreateApiKeyForm onKeyCreated={(key) => setKeys((s) => [...s!, key])} />
                </SettingsSection>
                <SettingsSection aria-labelledby={'account-api-keys-title'} aria-busy={initialLoading || deleting}>
                    <SpinnerOverlay visible={deleting} />
                    <SectionHeader>
                        <h2 id={'account-api-keys-title'}>
                            <Icon aria-hidden={'true'}>
                                <LuminolIcon icon={List} size={17} reducedMotion={'always'} />
                            </Icon>
                            Your keys
                        </h2>
                        <p>Delete keys you no longer use to revoke their access.</p>
                    </SectionHeader>
                    <Dialog.Confirm
                        title={'Delete API key'}
                        confirm={'Delete key'}
                        open={!!deleteIdentifier}
                        onClose={() => setDeleteIdentifier('')}
                        onConfirmed={() => doDeletion(deleteIdentifier)}
                    >
                        All requests using the <Code>{deleteIdentifier}</Code> key will be invalidated.
                    </Dialog.Confirm>
                    {initialLoading ? (
                        <KeyCardSkeletonList count={3} />
                    ) : keys.length === 0 ? (
                        <EmptyState>No API keys exist for this account.</EmptyState>
                    ) : (
                        <KeyList>
                            {keys.map((key) => (
                                <KeyRow key={key.identifier}>
                                    <KeyDetails>
                                        <p>{key.description}</p>
                                        <code>{key.identifier}</code>
                                        <small>
                                            Last used:{' '}
                                            {key.lastUsedAt ? format(key.lastUsedAt, 'MMM do, yyyy HH:mm') : 'Never'}
                                        </small>
                                    </KeyDetails>
                                    <DeleteButton
                                        type={'button'}
                                        aria-label={`Delete API key: ${key.description} (${key.identifier})`}
                                        disabled={deleting}
                                        onClick={() => setDeleteIdentifier(key.identifier)}
                                    >
                                        <span aria-hidden={'true'}>
                                            <LuminolIcon icon={Trash2} size={14} reducedMotion={'always'} />
                                        </span>
                                        Delete
                                    </DeleteButton>
                                </KeyRow>
                            ))}
                        </KeyList>
                    )}
                </SettingsSection>
            </SettingsGrid>
        </AccountPage>
    );
};
