import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide';
import styled from 'styled-components/macro';
import { ServerContext } from '@/state/server';
import Modal from '@/components/elements/Modal';
import tw from 'twin.macro';
import { Button } from '@/components/elements/button/index';
import FlashMessageRender from '@/components/FlashMessageRender';
import useFlash from '@/plugins/useFlash';
import { SocketEvent } from '@/components/server/events';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

const Header = styled.div`
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding-bottom: 14px;
    margin: 0 28px 14px 0;
    border-bottom: 1px solid var(--luminol-border-subtle, #1f1f1f);

    h2 {
        margin: 0;
        color: var(--luminol-text, #f0f0f0);
        font-size: 16px;
        font-weight: 600;
        line-height: 22px;
    }

    p {
        margin: 3px 0 0;
        color: var(--luminol-text-muted, #9ca3af);
        font-size: 13px;
        line-height: 18px;
    }
`;

const HeaderIcon = styled.div`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex: none;
    border-radius: 8px;
    background: rgba(var(--luminol-primary-rgb), 0.14);
    color: var(--luminol-primary);
`;

const Footer = styled.div`
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--luminol-border-subtle, #1f1f1f);
`;

const HytaleOauthRequireFeature = () => {
    const [visible, setVisible] = useState(false);
    const [link, setLink] = useState('');

    const status = ServerContext.useStoreState((state) => state.status.value);
    const { clearFlashes } = useFlash();
    const { connected, instance } = ServerContext.useStoreState((state) => state.socket);

    useEffect(() => {
        if (!connected || !instance || status === 'running') return;

        const listener = (line: string) => {
            if (line.match(/https:\/\/oauth\.accounts\.hytale\.com\/oauth2\/device\/verify\?user_code=(.*)/i)) {
                setLink(line);
                setVisible(true);
            }
        };

        instance.addListener(SocketEvent.CONSOLE_OUTPUT, listener);

        return () => {
            instance.removeListener(SocketEvent.CONSOLE_OUTPUT, listener);
        };
    }, [connected, instance, status]);

    useEffect(() => {
        clearFlashes('feature:hytaleOauth');
    }, []);

    const handleLogin = () => {
        if (link) {
            window.open(link, '_blank', 'noopener,noreferrer');
            setVisible(false);
            setLink('');
        }
    };

    return (
        <Modal
            visible={visible}
            onDismissed={() => {
                setVisible(false);
                setLink('');
            }}
            closeOnBackground={false}
            showSpinnerOverlay={false}
        >
            <Header>
                <HeaderIcon>
                    <LuminolIcon icon={ShieldCheck} size={17} reducedMotion={'always'} />
                </HeaderIcon>
                <div>
                    <h2>Authentication Required</h2>
                    <p>Sign in with your Hytale account to authorize server file downloads.</p>
                </div>
            </Header>
            <FlashMessageRender key={'feature:hytaleOauth'} css={tw`mb-4`} />
            <p css={tw`text-sm`}>
                You need to authenticate with your Hytale account to download or update server files. Click below to
                continue in a new tab.
            </p>
            <Footer>
                <Button.Text type={'button'} onClick={() => setVisible(false)}>
                    Cancel
                </Button.Text>
                <Button type={'button'} onClick={handleLogin}>
                    Log in
                </Button>
            </Footer>
        </Modal>
    );
};

export default HytaleOauthRequireFeature;
