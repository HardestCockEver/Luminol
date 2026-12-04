import React, { useEffect, useState } from 'react';
import { useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import SetupTOTPDialog from '@/components/dashboard/forms/SetupTOTPDialog';
import RecoveryTokensDialog from '@/components/dashboard/forms/RecoveryTokensDialog';
import DisableTOTPDialog from '@/components/dashboard/forms/DisableTOTPDialog';
import { useFlashKey } from '@/plugins/useFlash';

const CompactSettings = styled.div`
    font-family: var(--luminol-account-font, inherit);
    font-size: 13px;
    line-height: 1.5;

    button {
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
        transition: background-color 140ms ease, border-color 140ms ease, opacity 140ms ease;

        &:hover {
            border-color: var(--luminol-text-muted, #5c5c5c);
            background: var(--luminol-border-subtle, #3b3b3b);
        }

        &:focus-visible {
            outline: 2px solid var(--luminol-primary);
            outline-offset: 2px;
        }

        &[data-danger='true'] {
            border-color: var(--luminol-danger-border, #713f3f);
            background: var(--luminol-danger-bg, #303030);
            color: var(--luminol-danger-text, #fca5a5);

            &:hover {
                opacity: 0.88;
            }
        }
    }
`;

export default () => {
    const [tokens, setTokens] = useState<string[]>([]);
    const [visible, setVisible] = useState<'enable' | 'disable' | null>(null);
    const isEnabled = useStoreState((state: ApplicationStore) => state.user.data!.useTotp);
    const { clearAndAddHttpError } = useFlashKey('account:two-step');

    useEffect(() => {
        return () => {
            clearAndAddHttpError();
        };
    }, [visible]);

    const onTokens = (tokens: string[]) => {
        setTokens(tokens);
        setVisible(null);
    };

    return (
        <React.Fragment>
            <SetupTOTPDialog open={visible === 'enable'} onClose={() => setVisible(null)} onTokens={onTokens} />
            <RecoveryTokensDialog tokens={tokens} open={tokens.length > 0} onClose={() => setTokens([])} />
            <DisableTOTPDialog open={visible === 'disable'} onClose={() => setVisible(null)} />
            <CompactSettings>
                <p css={tw`font-medium text-neutral-100`}>{isEnabled ? 'Enabled' : 'Not enabled'}</p>
                <p css={tw`mt-1 text-neutral-400`}>
                    {isEnabled
                        ? 'Your authenticator app adds an extra check at sign-in.'
                        : 'Protect your account with a code from your authenticator app.'}
                </p>
                <div css={tw`mt-3`}>
                    {isEnabled ? (
                        <button type={'button'} data-danger={'true'} onClick={() => setVisible('disable')}>
                            Disable two-step
                        </button>
                    ) : (
                        <button type={'button'} onClick={() => setVisible('enable')}>
                            Enable two-step
                        </button>
                    )}
                </div>
            </CompactSettings>
        </React.Fragment>
    );
};
