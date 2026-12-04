import React, { useEffect } from 'react';
import styled from 'styled-components/macro';
import { KeyRound, List, Plus } from 'lucide';
import FlashMessageRender from '@/components/FlashMessageRender';
import PageContentBlock from '@/components/elements/PageContentBlock';
import { useSSHKeys } from '@/api/account/ssh-keys';
import { useFlashKey } from '@/plugins/useFlash';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { format } from 'date-fns';
import CreateSSHKeyForm from '@/components/dashboard/ssh/CreateSSHKeyForm';
import DeleteSSHKeyButton from '@/components/dashboard/ssh/DeleteSSHKeyButton';
import { KeyCardSkeletonList } from '@/components/elements/SkeletonShimmer';

const SSHPage = styled(PageContentBlock)`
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

const Flashes = styled(FlashMessageRender)`
    margin-bottom: 16px;
`;

const SettingsGrid = styled.div`
    display: grid;
    align-items: start;
    gap: 16px;
    margin-bottom: 16px;

    @media (min-width: 900px) {
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
`;

const Panel = styled.section`
    min-width: 0;
    padding: 16px;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #383838);
    border-radius: 12px;
`;

const SectionHeader = styled.header`
    margin-bottom: 16px;

    h2 {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0;
        color: var(--luminol-text, #ededed);
        font-size: 15px;
        font-weight: 600;
        line-height: 22px;
    }

    h2 > span {
        display: flex;
        flex: none;
        color: var(--luminol-text-muted, #a3a3a3);
    }

    p {
        margin: 5px 0 0;
        color: var(--luminol-text-secondary, #a3a3a3);
        font-size: var(--luminol-ui-font-size, 13px);
        line-height: 20px;
    }
`;

const KeyList = styled.ul`
    display: grid;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
`;

const KeyRow = styled.li`
    display: flex;
    align-items: flex-start;
    gap: 10px;
    min-width: 0;
    padding: 12px;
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

    h3 {
        margin: 0;
        overflow-wrap: anywhere;
        color: var(--luminol-text, #ededed);
        font-size: 13px;
        font-weight: 500;
        line-height: 20px;
    }

    code {
        display: block;
        margin-top: 4px;
        overflow-wrap: anywhere;
        color: var(--luminol-text-secondary, #a3a3a3);
        font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);
        font-size: 11px;
        line-height: 17px;
    }

    p {
        margin: 6px 0 0;
        color: var(--luminol-text-muted, #a3a3a3);
        font-size: 12px;
        line-height: 18px;
    }
`;

const ListMessage = styled.p`
    margin: 0;
    padding: 12px;
    color: var(--luminol-text-secondary, #a3a3a3);
    font-size: var(--luminol-ui-font-size, 13px);
    line-height: 20px;
    background: var(--luminol-hover, #202020);
    border: 1px dashed var(--luminol-border, #383838);
    border-radius: 8px;
`;

export default () => {
    const { clearAndAddHttpError } = useFlashKey('account');
    const { data, isValidating, error } = useSSHKeys({
        revalidateOnMount: true,
        revalidateOnFocus: false,
    });

    useEffect(() => {
        clearAndAddHttpError(error);
    }, [error]);

    return (
        <SSHPage title={'SSH Keys'}>
            <PageHeader>
                <h1>
                    <LuminolIcon icon={KeyRound} size={18} reducedMotion={'always'} />
                    SSH keys
                </h1>
                <p>Manage the public keys used to access your servers over SFTP.</p>
            </PageHeader>
            <Flashes byKey={'account'} />
            <SettingsGrid>
                <Panel aria-labelledby={'ssh-create-title'}>
                    <SectionHeader>
                        <h2 id={'ssh-create-title'}>
                            <span aria-hidden={'true'}>
                                <LuminolIcon icon={Plus} size={18} reducedMotion={'always'} />
                            </span>
                            Add SSH key
                        </h2>
                        <p>Give your key a name so you can recognize it later.</p>
                    </SectionHeader>
                    <CreateSSHKeyForm />
                </Panel>
                <Panel aria-labelledby={'ssh-list-title'} aria-busy={!data && isValidating}>
                    <SectionHeader>
                        <h2 id={'ssh-list-title'}>
                            <span aria-hidden={'true'}>
                                <LuminolIcon icon={List} size={18} reducedMotion={'always'} />
                            </span>
                            Saved keys
                        </h2>
                        <p>Remove keys you no longer use or trust.</p>
                    </SectionHeader>
                    {!data ? (
                        error ? (
                            <ListMessage role={'status'}>Unable to load your SSH keys. Please try again.</ListMessage>
                        ) : (
                            <KeyCardSkeletonList count={3} />
                        )
                    ) : !data.length ? (
                        <ListMessage>No SSH keys yet. Add a public key to get started.</ListMessage>
                    ) : (
                        <KeyList>
                            {data.map((key) => (
                                <KeyRow key={key.fingerprint}>
                                    <span aria-hidden={'true'}>
                                        <LuminolIcon icon={KeyRound} size={16} reducedMotion={'always'} />
                                    </span>
                                    <div>
                                        <h3>{key.name}</h3>
                                        <code>SHA256:{key.fingerprint}</code>
                                        <p>
                                            Added{' '}
                                            <time dateTime={key.createdAt.toISOString()}>
                                                {format(key.createdAt, 'MMM d, yyyy HH:mm')}
                                            </time>
                                        </p>
                                    </div>
                                    <DeleteSSHKeyButton name={key.name} fingerprint={key.fingerprint} />
                                </KeyRow>
                            ))}
                        </KeyList>
                    )}
                </Panel>
            </SettingsGrid>
        </SSHPage>
    );
};
