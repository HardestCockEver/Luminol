import React, { useEffect, useState } from 'react';
import styled, { css } from 'styled-components/macro';
import { Play, RotateCw, Skull, Square } from 'lucide';
import Can from '@/components/elements/Can';
import { ServerContext } from '@/state/server';
import { PowerAction } from '@/components/server/console/ServerConsoleContainer';
import { Dialog } from '@/components/elements/dialog';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

interface PowerButtonProps {
    className?: string;
}

const Group = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
`;

const ActionBtn = styled.button<{ $variant: 'start' | 'restart' | 'stop' | 'kill' }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 34px;
    padding: 0 13px;
    border-radius: 8px;
    border: 1px solid transparent;
    font-family: inherit;
    font-size: var(--luminol-ui-font-size, 13px);
    font-weight: 500;
    line-height: 18px;
    cursor: pointer;
    white-space: nowrap;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 140ms ease, color 140ms ease, border-color 140ms ease, transform 120ms ease,
        opacity 140ms ease;

    ${(p) =>
        p.$variant === 'start'
            ? css`
                  background: var(--luminol-primary);
                  color: var(--luminol-on-primary, #06101f);

                  &:hover:not(:disabled) {
                      background: var(--luminol-primary-hover);
                  }
              `
            : p.$variant === 'restart'
            ? css`
                  background: var(--luminol-hover, #262626);
                  border-color: var(--luminol-border-subtle, #303030);
                  color: var(--luminol-text, #ededed);

                  &:hover:not(:disabled) {
                      background: var(--luminol-border-subtle, #303030);
                  }
              `
            : p.$variant === 'kill'
            ? css`
                  background: rgba(244, 63, 94, 0.22);
                  border-color: rgba(244, 63, 94, 0.35);
                  color: #fda4af;

                  html[data-luminol-mode='light'] & {
                      color: #be123c;
                  }

                  &:hover:not(:disabled) {
                      background: rgba(244, 63, 94, 0.32);
                  }
              `
            : css`
                  background: rgba(244, 63, 94, 0.14);
                  border-color: rgba(244, 63, 94, 0.22);
                  color: #fb7185;

                  html[data-luminol-mode='light'] & {
                      color: #e11d48;
                  }

                  &:hover:not(:disabled) {
                      background: rgba(244, 63, 94, 0.24);
                  }
              `}

    &:active:not(:disabled) {
        transform: scale(0.97);
    }

    &:disabled {
        opacity: 0.38;
        cursor: not-allowed;
    }

    @media (max-width: 520px) {
        flex: 1 1 0;
        padding: 0 10px;
    }
`;

export default ({ className }: PowerButtonProps) => {
    const [open, setOpen] = useState(false);
    const status = ServerContext.useStoreState((state) => state.status.value);
    const instance = ServerContext.useStoreState((state) => state.socket.instance);

    const killable = status === 'stopping';

    const onButtonClick = (
        action: PowerAction | 'kill-confirmed',
        e?: React.MouseEvent<HTMLButtonElement, MouseEvent>
    ): void => {
        e?.preventDefault();
        if (action === 'kill') {
            setOpen(true);
            return;
        }

        if (instance) {
            setOpen(false);
            instance.send('set state', action === 'kill-confirmed' ? 'kill' : action);
        }
    };

    useEffect(() => {
        if (status === 'offline') {
            setOpen(false);
        }
    }, [status]);

    return (
        <Group className={className}>
            <Dialog.Confirm
                open={open}
                hideCloseIcon
                onClose={() => setOpen(false)}
                title={'Forcibly Stop Process'}
                confirm={'Continue'}
                onConfirmed={() => onButtonClick('kill-confirmed')}
            >
                Forcibly stopping a server can lead to data corruption.
            </Dialog.Confirm>
            <Can action={'control.start'}>
                <ActionBtn
                    type={'button'}
                    $variant={'start'}
                    data-luminol-ripple='false'
                    disabled={status !== 'offline'}
                    onClick={(e) => onButtonClick('start', e)}
                >
                    <LuminolIcon icon={Play} size={14} reducedMotion={'always'} />
                    <span>Start</span>
                </ActionBtn>
            </Can>
            <Can action={'control.restart'}>
                <ActionBtn
                    type={'button'}
                    $variant={'restart'}
                    data-luminol-ripple='false'
                    disabled={!status}
                    onClick={(e) => onButtonClick('restart', e)}
                >
                    <LuminolIcon icon={RotateCw} size={14} reducedMotion={'always'} />
                    <span>Restart</span>
                </ActionBtn>
            </Can>
            <Can action={'control.stop'}>
                <ActionBtn
                    type={'button'}
                    $variant={killable ? 'kill' : 'stop'}
                    data-luminol-ripple='false'
                    disabled={status === 'offline'}
                    onClick={(e) => onButtonClick(killable ? 'kill' : 'stop', e)}
                >
                    <LuminolIcon icon={killable ? Skull : Square} size={14} reducedMotion={'always'} />
                    <span>{killable ? 'Kill' : 'Stop'}</span>
                </ActionBtn>
            </Can>
        </Group>
    );
};
