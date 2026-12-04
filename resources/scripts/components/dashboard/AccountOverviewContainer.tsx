import * as React from 'react';
import { useStoreState } from 'easy-peasy';
import { CircleUserRound, Fingerprint, KeyRound, Mail, ShieldCheck } from 'lucide';
import styled from 'styled-components/macro';
import { useLocation } from 'react-router-dom';
import UpdatePasswordForm from '@/components/dashboard/forms/UpdatePasswordForm';
import UpdateEmailAddressForm from '@/components/dashboard/forms/UpdateEmailAddressForm';
import ConfigureTwoFactorForm from '@/components/dashboard/forms/ConfigureTwoFactorForm';
import ConfigurePasskeysForm from '@/components/dashboard/forms/ConfigurePasskeysForm';
import PageContentBlock from '@/components/elements/PageContentBlock';
import FlashMessageRender from '@/components/FlashMessageRender';
import MessageBox from '@/components/MessageBox';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { ApplicationStore } from '@/state';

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
    align-items: center;
    gap: 12px;
    margin-bottom: 16px;
    padding: 12px 16px;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border, #383838);
    border-radius: 10px;

    > span {
        display: flex;
        flex: none;
        color: var(--luminol-text-secondary, #a3a3a3);
    }

    > div {
        min-width: 0;
    }

    p {
        margin: 0;
        overflow-wrap: anywhere;
        color: var(--luminol-text-secondary, #a3a3a3);
        font-size: 12px;
        line-height: 18px;
    }

    strong {
        color: var(--luminol-text, #ededed);
        font-size: var(--luminol-ui-font-size, 13px);
        font-weight: 500;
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
    const user = useStoreState((state: ApplicationStore) => state.user.data);

    return (
        <AccountPage title={'Account Settings'}>
            <PageHeader>
                <h1>
                    <LuminolIcon icon={CircleUserRound} size={19} reducedMotion={'always'} />
                    Account settings
                </h1>
                <p>Manage your sign-in details and keep your account secure.</p>
            </PageHeader>

            {user && (
                <Identity>
                    <span aria-hidden={'true'}>
                        <LuminolIcon icon={CircleUserRound} size={22} reducedMotion={'always'} />
                    </span>
                    <div>
                        <p>
                            Signed in as <strong>{user.username}</strong>
                        </p>
                        <p>{user.email}</p>
                    </div>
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
