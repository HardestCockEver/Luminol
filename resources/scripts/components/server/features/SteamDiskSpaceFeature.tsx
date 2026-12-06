import React, { useEffect, useState } from 'react';
import { HardDrive } from 'lucide';
import styled from 'styled-components/macro';
import { ServerContext } from '@/state/server';
import Modal from '@/components/elements/Modal';
import tw from 'twin.macro';
import { Button } from '@/components/elements/button/index';
import FlashMessageRender from '@/components/FlashMessageRender';
import useFlash from '@/plugins/useFlash';
import { SocketEvent } from '@/components/server/events';
import { useStoreState } from 'easy-peasy';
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
    background: rgba(244, 63, 94, 0.14);
    color: #fb7185;
`;

const Footer = styled.div`
    display: flex;
    justify-content: flex-end;
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--luminol-border-subtle, #1f1f1f);
`;

const SteamDiskSpaceFeature = () => {
    const [visible, setVisible] = useState(false);
    const [loading] = useState(false);

    const status = ServerContext.useStoreState((state) => state.status.value);
    const { clearFlashes } = useFlash();
    const { connected, instance } = ServerContext.useStoreState((state) => state.socket);
    const isAdmin = useStoreState((state) => state.user.data!.rootAdmin);

    useEffect(() => {
        if (!connected || !instance || status === 'running') return;

        const errors = ['steamcmd needs 250mb of free disk space to update', '0x202 after update job'];

        const listener = (line: string) => {
            if (errors.some((p) => line.toLowerCase().includes(p))) {
                setVisible(true);
            }
        };

        instance.addListener(SocketEvent.CONSOLE_OUTPUT, listener);

        return () => {
            instance.removeListener(SocketEvent.CONSOLE_OUTPUT, listener);
        };
    }, [connected, instance, status]);

    useEffect(() => {
        clearFlashes('feature:steamDiskSpace');
    }, []);

    return (
        <Modal
            visible={visible}
            onDismissed={() => setVisible(false)}
            closeOnBackground={false}
            showSpinnerOverlay={loading}
        >
            <Header>
                <HeaderIcon>
                    <LuminolIcon icon={HardDrive} size={17} reducedMotion={'always'} />
                </HeaderIcon>
                <div>
                    <h2>Out of Available Disk Space</h2>
                    <p>Not enough free storage remains to complete installation or updates.</p>
                </div>
            </Header>
            <FlashMessageRender key={'feature:steamDiskSpace'} css={tw`mb-4`} />
            {isAdmin ? (
                <>
                    <p css={tw`text-sm`}>
                        Ensure the machine has enough disk space by running{' '}
                        <code css={tw`font-mono bg-neutral-900 rounded py-0.5 px-1.5`}>df -h</code> on the host node.
                        Delete unused files or expand storage to resolve this issue.
                    </p>
                    <Footer>
                        <Button type={'button'} onClick={() => setVisible(false)}>
                            Close
                        </Button>
                    </Footer>
                </>
            ) : (
                <>
                    <p css={tw`text-sm`}>
                        This server has run out of available disk space and cannot complete the install or update
                        process. Please contact the administrator(s) regarding node disk space.
                    </p>
                    <Footer>
                        <Button type={'button'} onClick={() => setVisible(false)}>
                            Close
                        </Button>
                    </Footer>
                </>
            )}
        </Modal>
    );
};

export default SteamDiskSpaceFeature;
