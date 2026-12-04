import * as React from 'react';
import { useRef, useState } from 'react';
import { CircleUserRound, Fingerprint, ImagePlus, KeyRound, Mail, ShieldCheck, Trash2 } from 'lucide';
import styled from 'styled-components/macro';
import { useLocation } from 'react-router-dom';
import UpdatePasswordForm from '@/components/dashboard/forms/UpdatePasswordForm';
import UpdateEmailAddressForm from '@/components/dashboard/forms/UpdateEmailAddressForm';
import ConfigureTwoFactorForm from '@/components/dashboard/forms/ConfigureTwoFactorForm';
import ConfigurePasskeysForm from '@/components/dashboard/forms/ConfigurePasskeysForm';
import PageContentBlock from '@/components/elements/PageContentBlock';
import FlashMessageRender from '@/components/FlashMessageRender';
import MessageBox from '@/components/MessageBox';
import Avatar from '@/components/Avatar';
import { deleteAccountAvatar, uploadAccountAvatar } from '@/api/account/avatar';
import { httpErrorToHuman } from '@/api/http';
import useFlash from '@/plugins/useFlash';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { useStoreActions, useStoreState } from '@/state/hooks';

const AccountPage = styled(PageContentBlock)`
    max-width: 1040px;
    color: var(--luminol-text, #ededed);
    font-family: var(--luminol-ui-font, 'Geist Variable', system-ui, sans-serif);
    background: var(--luminol-background, #141414);

    input,
    button,
    select,
    textarea {
        font-family: inherit;
    }

    label {
        font-family: inherit;
        font-size: 12px;
        font-weight: 500;
        letter-spacing: normal;
        text-transform: none;
    }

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
        letter-spacing: -0.025em;
    }

    p {
        margin: 4px 0 0;
        color: var(--luminol-text-secondary, #a3a3a3);
        font-size: var(--luminol-ui-font-size, 13px);
        line-height: 20px;
    }
`;

const Identity = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 14px;
    margin-bottom: 16px;
    padding: 14px 18px;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #383838);
    border-radius: 12px;
`;

const IdentityLeft = styled.div`
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
    flex: 1 1 240px;
`;

const IdentityAvatarFrame = styled.span`
    display: block;
    flex: none;
    width: 56px;
    height: 56px;
    border-radius: 999px;
    overflow: hidden;
    box-shadow: 0 0 0 2px var(--luminol-surface, #1c1c1c), 0 0 0 3px var(--luminol-border, #383838);
`;

const IdentityMeta = styled.div`
    min-width: 0;

    p {
        margin: 0;
        overflow-wrap: anywhere;
        color: var(--luminol-text-secondary, #a3a3a3);
        font-size: 12.5px;
        line-height: 18px;
    }

    strong {
        color: var(--luminol-text, #ededed);
        font-size: 14px;
        font-weight: 600;
    }

    small {
        display: block;
        margin-top: 2px;
        color: var(--luminol-text-muted, #8a8a8a);
        font-size: 11.5px;
    }
`;

const AvatarActions = styled.div`
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
`;

const AvatarButton = styled.button<{ $danger?: boolean }>`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 34px;
    padding: 0 12px;
    border-radius: 8px;
    border: 1px solid
        ${(p) =>
            p.$danger
                ? 'var(--luminol-danger-border, rgba(244, 63, 94, 0.34))'
                : 'var(--luminol-border-subtle, #2e2e2e)'};
    background: ${(p) =>
        p.$danger ? 'var(--luminol-danger-bg, rgba(244, 63, 94, 0.12))' : 'var(--luminol-hover, #242424)'};
    color: ${(p) => (p.$danger ? 'var(--luminol-danger-text, #fca5a5)' : 'var(--luminol-text, #f0f0f0)')};
    font-size: 12.5px;
    font-weight: 500;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease, opacity 140ms ease;

    &:hover:not(:disabled) {
        background: ${(p) => (p.$danger ? 'rgba(244, 63, 94, 0.2)' : 'var(--luminol-border-subtle, #2e2e2e)')};
        border-color: ${(p) => (p.$danger ? 'rgba(244, 63, 94, 0.5)' : 'var(--luminol-border, #3a3a3a)')};
    }

    &:disabled {
        opacity: 0.55;
        cursor: not-allowed;
    }
`;

const RequiredNotice = styled.div`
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

const SettingsColumn = styled.div`
    display: grid;
    min-width: 0;
    gap: 16px;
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
        letter-spacing: -0.01em;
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

const SectionFlashes = styled(FlashMessageRender)`
    margin-bottom: 14px;
`;

export default () => {
    const { state } = useLocation<undefined | { twoFactorRedirect?: boolean }>();
    const user = useStoreState((state) => state.user.data);
    const updateUserData = useStoreActions((actions) => actions.user.updateUserData);
    const { addError, clearFlashes } = useFlash();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [avatarBusy, setAvatarBusy] = useState(false);

    const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;

        clearFlashes('account:avatar');
        if (file.size > 4 * 1024 * 1024) {
            addError({ key: 'account:avatar', message: 'Avatar image must be 4 MB or smaller.' });
            return;
        }

        setAvatarBusy(true);
        try {
            const avatarUrl = await uploadAccountAvatar(file);
            updateUserData({ avatarUrl });
        } catch (error) {
            addError({ key: 'account:avatar', message: httpErrorToHuman(error) });
        } finally {
            setAvatarBusy(false);
        }
    };

    const handleAvatarRemove = async () => {
        clearFlashes('account:avatar');
        setAvatarBusy(true);
        try {
            await deleteAccountAvatar();
            updateUserData({ avatarUrl: null });
        } catch (error) {
            addError({ key: 'account:avatar', message: httpErrorToHuman(error) });
        } finally {
            setAvatarBusy(false);
        }
    };

    return (
        <AccountPage title={'Account Settings'}>
            <PageHeader>
                <h1>
                    <LuminolIcon icon={CircleUserRound} size={19} reducedMotion={'always'} />
                    Account settings
                </h1>
                <p>Manage your profile avatar, sign-in details, and account security.</p>
            </PageHeader>

            <SectionFlashes byKey={'account:avatar'} />

            {user && (
                <Identity>
                    <IdentityLeft>
                        <IdentityAvatarFrame aria-hidden={'true'}>
                            <Avatar.User size={56} />
                        </IdentityAvatarFrame>
                        <IdentityMeta>
                            <p>
                                Signed in as <strong>{user.username}</strong>
                            </p>
                            <p>{user.email}</p>
                            <small>
                                {user.avatarUrl
                                    ? 'Custom profile avatar · PNG, JPG, WebP, or GIF up to 4 MB'
                                    : 'Using default Luminol avatar · PNG, JPG, WebP, or GIF up to 4 MB'}
                            </small>
                        </IdentityMeta>
                    </IdentityLeft>
                    <AvatarActions>
                        <input
                            ref={fileInputRef}
                            type={'file'}
                            accept={'image/png,image/jpeg,image/webp,image/gif'}
                            style={{ display: 'none' }}
                            onChange={handleAvatarChange}
                        />
                        <AvatarButton
                            type={'button'}
                            disabled={avatarBusy}
                            data-luminol-ripple='false'
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <LuminolIcon icon={ImagePlus} size={15} reducedMotion={'always'} />
                            <span>{avatarBusy ? 'Saving…' : 'Change avatar'}</span>
                        </AvatarButton>
                        {user.avatarUrl && (
                            <AvatarButton
                                type={'button'}
                                $danger
                                disabled={avatarBusy}
                                data-luminol-ripple='false'
                                onClick={handleAvatarRemove}
                            >
                                <LuminolIcon icon={Trash2} size={14} reducedMotion={'always'} />
                                <span>Remove avatar</span>
                            </AvatarButton>
                        )}
                    </AvatarActions>
                </Identity>
            )}

            {state?.twoFactorRedirect && (
                <RequiredNotice>
                    <MessageBox title={'2-Factor Required'} type={'error'}>
                        Your account must have two-factor authentication enabled in order to continue.
                    </MessageBox>
                </RequiredNotice>
            )}

            <SettingsGrid>
                <SettingsColumn>
                    <SettingsSection aria-labelledby={'account-password-title'}>
                        <SectionHeader>
                            <h2 id={'account-password-title'}>
                                <span aria-hidden={'true'}>
                                    <LuminolIcon icon={KeyRound} size={18} reducedMotion={'always'} />
                                </span>
                                Password
                            </h2>
                            <p>Choose a strong password you don&apos;t use elsewhere.</p>
                        </SectionHeader>
                        <SectionFlashes byKey={'account:password'} />
                        <UpdatePasswordForm />
                    </SettingsSection>

                    <SettingsSection aria-labelledby={'account-passkeys-title'}>
                        <SectionHeader>
                            <h2 id={'account-passkeys-title'}>
                                <span aria-hidden={'true'}>
                                    <LuminolIcon icon={Fingerprint} size={18} reducedMotion={'always'} />
                                </span>
                                Passkeys
                            </h2>
                            <p>Sign in faster using biometrics, device PIN, or a hardware security key.</p>
                        </SectionHeader>
                        <SectionFlashes byKey={'account:passkeys'} />
                        <ConfigurePasskeysForm />
                    </SettingsSection>
                </SettingsColumn>

                <SettingsColumn>
                    <SettingsSection aria-labelledby={'account-email-title'}>
                        <SectionHeader>
                            <h2 id={'account-email-title'}>
                                <span aria-hidden={'true'}>
                                    <LuminolIcon icon={Mail} size={18} reducedMotion={'always'} />
                                </span>
                                Email address
                            </h2>
                            <p>Update the email address associated with your account.</p>
                        </SectionHeader>
                        <SectionFlashes byKey={'account:email'} />
                        <UpdateEmailAddressForm />
                    </SettingsSection>

                    <SettingsSection aria-labelledby={'account-security-title'}>
                        <SectionHeader>
                            <h2 id={'account-security-title'}>
                                <span aria-hidden={'true'}>
                                    <LuminolIcon icon={ShieldCheck} size={18} reducedMotion={'always'} />
                                </span>
                                Two-step verification
                            </h2>
                            <p>Add an extra layer of protection to your account.</p>
                        </SectionHeader>
                        <SectionFlashes byKey={'account:two-step'} />
                        <ConfigureTwoFactorForm />
                    </SettingsSection>
                </SettingsColumn>
            </SettingsGrid>
        </AccountPage>
    );
};
