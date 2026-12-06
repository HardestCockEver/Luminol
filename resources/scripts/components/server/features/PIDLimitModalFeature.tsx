import React, { useEffect, useState } from 'react';
import { TriangleAlert } from 'lucide';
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
    background: rgba(245, 158, 11, 0.14);
    color: #fbbf24;
`;

const Footer = styled.div`
    display: flex;
    justify-content: flex-end;
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--luminol-border-subtle, #1f1f1f);
`;

const PIDLimitModalFeature = () => {
    const [visible, setVisible] = useState(false);
    const [loading] = useState(false);

    const status = ServerContext.useStoreState((state) => state.status.value);
    const { clearFlashes } = useFlash();
    const { connected, instance } = ServerContext.useStoreState((state) => state.socket);
    const isAdmin = useStoreState((state) => state.user.data!.rootAdmin);

    useEffect(() => {
        if (!connected || !instance || status === 'running') return;

        const errors = [
            'pthread_create failed',
            'failed to create thread',
            'unable to create thread',
            'unable to create native thread',
            'unable to create new native thread',
            'exception in thread "craft async scheduler management thread"',
        ];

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
        clearFlashes('feature:pidLimit');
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
                    <LuminolIcon icon={TriangleAlert} size={17} reducedMotion={'always'} />
                </HeaderIcon>
                <div>
                    <h2>{isAdmin ? 'Memory or Process Limit Reached' : 'Resource Limit Reached'}</h2>
                    <p>This container exceeded its allocated thread or memory ceiling.</p>
                </div>
            </Header>
            <FlashMessageRender key={'feature:pidLimit'} css={tw`mb-4`} />
            {isAdmin ? (
                <>
                    <p css={tw`text-sm`}>
                        Increasing <code css={tw`font-mono bg-neutral-900 px-1.5 py-0.5 rounded`}>container_pid_limit</code>{' '}
                        in the Wings configuration (<code css={tw`font-mono bg-neutral-900 px-1.5 py-0.5 rounded`}>config.yml</code>)
                        might help resolve this issue.
                    </p>
                    <p css={tw`mt-3 text-xs text-neutral-400`}>
                        Note: Wings must be restarted for configuration file changes to take effect.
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
                        This server is attempting to use more resources than allocated. Please contact the administrator
                        with the error below:
                    </p>
                    <p css={tw`mt-3`}>
                        <code css={tw`font-mono text-xs bg-neutral-900 px-2 py-1 rounded block`}>
                            pthread_create failed, Possibly out of memory or process/resource limits reached
                        </code>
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

export default PIDLimitModalFeature;
