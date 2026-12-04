import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ITerminalOptions, Terminal } from 'xterm';
import { FitAddon } from 'xterm-addon-fit';
import { SearchAddon } from 'xterm-addon-search';
import { SearchBarAddon } from 'xterm-addon-search-bar';
import { WebLinksAddon } from 'xterm-addon-web-links';
import { Unicode11Addon } from 'xterm-addon-unicode11';
import styled from 'styled-components/macro';
import { ScrollDownHelperAddon } from '@/plugins/XtermScrollDownHelperAddon';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import { ServerContext } from '@/state/server';
import { usePermissions } from '@/plugins/usePermissions';
import { theme as th } from 'twin.macro';
import useEventListener from '@/plugins/useEventListener';
import { debounce } from 'debounce';
import { usePersistedState } from '@/plugins/usePersistedState';
import { SocketEvent, SocketRequest } from '@/components/server/events';
import { ChevronsRight, CornerDownLeft, Search, Trash2 } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { resolveEditorFontStack, useLuminolPreferences } from '@/components/luminol/LuminolPreferences';

import 'xterm/css/xterm.css';
import styles from './style.module.css';

const buildTermTheme = (mode: 'dark' | 'oled' | 'light') => {
    if (mode === 'light') {
        return {
            background: '#ffffff',
            foreground: '#18181b',
            cursor: 'transparent',
            black: '#18181b',
            red: '#dc2626',
            green: '#16a34a',
            yellow: '#ca8a04',
            blue: '#2563eb',
            magenta: '#9333ea',
            cyan: '#0891b2',
            white: '#3f3f46',
            brightBlack: 'rgba(24, 24, 27, 0.35)',
            brightRed: '#ef4444',
            brightGreen: '#22c55e',
            brightYellow: '#d97706',
            brightBlue: '#3b82f6',
            brightMagenta: '#a855f7',
            brightCyan: '#06b6d4',
            brightWhite: '#09090b',
            selection: 'rgba(26, 124, 240, 0.2)',
        };
    }

    return {
        background: mode === 'oled' ? '#000000' : '#141414',
        foreground: '#e5e5e5',
        cursor: 'transparent',
        black: mode === 'oled' ? '#000000' : th`colors.black`.toString(),
        red: '#E54B4B',
        green: '#9ECE58',
        yellow: '#FAED70',
        blue: '#396FE2',
        magenta: '#BB80B3',
        cyan: '#2DDAFD',
        white: '#d4d4d8',
        brightBlack: 'rgba(255, 255, 255, 0.24)',
        brightRed: '#FF5370',
        brightGreen: '#C3E88D',
        brightYellow: '#FFCB6B',
        brightBlue: '#82AAFF',
        brightMagenta: '#C792EA',
        brightCyan: '#89DDFF',
        brightWhite: '#ffffff',
        selection: '#FAF089',
    };
};

const terminalProps: ITerminalOptions = {
    disableStdin: true,
    cursorStyle: 'underline',
    allowTransparency: true,
    fontSize: 12,
    fontFamily: th('fontFamily.mono'),
    rows: 30,
    theme: buildTermTheme('dark'),
};

const ConsoleCard = styled.div`
    position: relative;
    display: flex;
    flex-direction: column;
    width: 100%;
    border-radius: 12px;
    overflow: hidden;
    background: var(--luminol-background, #141414);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);

    html[data-luminol-mode='light'] & {
        background: #ffffff;
    }
`;

const TopBar = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    height: 36px;
    padding: 0 10px 0 13px;
    background: var(--luminol-surface, #1a1a1a);
    border-bottom: 1px solid var(--luminol-border-subtle, #262626);

    html[data-luminol-mode='light'] & {
        background: #fafafa;
    }
`;

const TopLeft = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
`;

const ConnDot = styled.span<{ $connected: boolean }>`
    width: 7px;
    height: 7px;
    border-radius: 999px;
    flex: none;
    background: ${(p) => (p.$connected ? '#22c55e' : '#f59e0b')};
`;

const TopTitle = styled.span`
    color: var(--luminol-text, #e5e5e5);
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
`;

const ContainerTag = styled.span`
    color: var(--luminol-text-muted, #737373);
    font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: 11px;
    line-height: 15px;

    @media (max-width: 520px) {
        display: none;
    }
`;

const TopActions = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 3px;
`;

const IconBtn = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--luminol-text-muted, #8f8f8f);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: color 120ms ease, background-color 120ms ease;

    &:hover {
        color: var(--luminol-text, #f0f0f0);
        background: var(--luminol-hover, #262626);
    }
`;

const ViewportBox = styled.div`
    height: clamp(300px, 46vh, 470px);
    padding: 6px 8px;
    background: var(--luminol-background, #141414);

    html[data-luminol-mode='light'] & {
        background: #ffffff;
    }
`;

const CommandBar = styled.div`
    position: relative;
    display: flex;
    align-items: center;
    height: 40px;
    padding: 0 6px 0 11px;
    background: var(--luminol-surface, #1a1a1a);
    border-top: 1px solid var(--luminol-border-subtle, #262626);
    transition: border-color 140ms ease;

    html[data-luminol-mode='light'] & {
        background: #fafafa;
    }

    &:focus-within {
        border-top-color: rgba(var(--luminol-primary-rgb), 0.55);
    }
`;

const PromptGlyph = styled.span`
    display: inline-flex;
    align-items: center;
    flex: none;
    color: var(--luminol-text-muted, #8f8f8f);
    margin-right: 8px;
`;

const CommandField = styled.input`
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--luminol-text, #f0f0f0);
    font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: var(--luminol-code-font-size, 13px);
    outline: none;

    &::placeholder {
        color: var(--luminol-text-muted, #6b6b6b);
    }

    &:disabled {
        opacity: 0.5;
    }
`;

const SendCommandBtn = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 28px;
    height: 28px;
    padding: 0;
    margin-left: 6px;
    border: 0;
    border-radius: 6px;
    background: var(--luminol-hover, #252525);
    color: var(--luminol-text-secondary, #d4d4d4);
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease, opacity 120ms ease;

    &:hover:not(:disabled) {
        background: var(--luminol-primary);
        color: var(--luminol-on-primary, #ffffff);
    }

    &:disabled {
        opacity: 0.35;
        cursor: default;
    }
`;

export default () => {
    const TERMINAL_PRELUDE = '\u001b[1m\u001b[33mcontainer@luminol~ \u001b[0m';
    const ref = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const { preferences, resolvedTheme } = useLuminolPreferences();
    const terminal = useMemo(
        () =>
            new Terminal({
                ...terminalProps,
                theme: buildTermTheme(resolvedTheme),
                fontFamily: resolveEditorFontStack(preferences.editorFont),
                fontSize: Math.max(11, preferences.editorFontSize - 1),
            }),
        []
    );
    const fitAddon = useMemo(() => new FitAddon(), []);
    const searchAddon = useMemo(() => new SearchAddon(), []);
    const searchBar = useMemo(() => new SearchBarAddon({ searchAddon }), [searchAddon]);
    const webLinksAddon = useMemo(() => new WebLinksAddon(), []);
    const unicode11Addon = useMemo(() => new Unicode11Addon(), []);
    const scrollDownHelperAddon = useMemo(() => new ScrollDownHelperAddon(), []);

    const { connected, instance } = ServerContext.useStoreState((state) => state.socket);
    const [canSendCommands] = usePermissions(['control.console']);
    const serverId = ServerContext.useStoreState((state) => state.server.data!.id);
    const isTransferring = ServerContext.useStoreState((state) => state.server.data!.isTransferring);
    const [history, setHistory] = usePersistedState<string[]>(`${serverId}:command_history`, []);
    const [historyIndex, setHistoryIndex] = useState(-1);

    const zIndex = `
    .xterm-search-bar__addon {
        z-index: 10;
    }`;

    const handleConsoleOutput = (line: string, prelude = false) =>
        terminal.writeln((prelude ? TERMINAL_PRELUDE : '') + line.replace(/(?:\r\n|\r|\n)$/im, '') + '\u001b[0m');

    const handleTransferStatus = (status: string) => {
        if (status === 'failure') {
            terminal.writeln(TERMINAL_PRELUDE + 'Transfer has failed.\u001b[0m');
        }
    };

    const handleDaemonErrorOutput = (line: string) =>
        terminal.writeln(
            TERMINAL_PRELUDE + '\u001b[1m\u001b[41m' + line.replace(/(?:\r\n|\r|\n)$/im, '') + '\u001b[0m'
        );

    const handlePowerChangeEvent = (state: string) =>
        terminal.writeln(TERMINAL_PRELUDE + 'Server marked as ' + state + '...\u001b[0m');

    const dispatchCommand = () => {
        const inputEl = inputRef.current;
        if (!inputEl) return;
        const command = inputEl.value;
        if (!command.length) return;

        setHistory((prevHistory) => [command, ...prevHistory!].slice(0, 32));
        setHistoryIndex(-1);
        instance && instance.send('send command', command);
        inputEl.value = '';
    };

    const handleCommandKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'ArrowUp') {
            const newIndex = Math.min(historyIndex + 1, history!.length - 1);
            setHistoryIndex(newIndex);
            e.currentTarget.value = history![newIndex] || '';
            e.preventDefault();
        }

        if (e.key === 'ArrowDown') {
            const newIndex = Math.max(historyIndex - 1, -1);
            setHistoryIndex(newIndex);
            e.currentTarget.value = history![newIndex] || '';
        }

        if (e.key === 'Enter' && e.currentTarget.value.length > 0) {
            dispatchCommand();
        }
    };

    useEffect(() => {
        if (connected && ref.current && !terminal.element) {
            terminal.loadAddon(fitAddon);
            terminal.loadAddon(searchAddon);
            terminal.loadAddon(searchBar);
            terminal.loadAddon(webLinksAddon);
            terminal.loadAddon(unicode11Addon);
            terminal.loadAddon(scrollDownHelperAddon);

            terminal.open(ref.current);
            terminal.unicode.activeVersion = '11';

            fitAddon.fit();
            searchBar.addNewStyle(zIndex);

            terminal.attachCustomKeyEventHandler((e: KeyboardEvent) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
                    document.execCommand('copy');
                    return false;
                } else if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
                    e.preventDefault();
                    searchBar.show();
                    return false;
                } else if (e.key === 'Escape') {
                    searchBar.hidden();
                }
                return true;
            });
        }
    }, [terminal, connected]);

    useEffect(() => {
        terminal.setOption('theme', buildTermTheme(resolvedTheme));
        terminal.setOption('fontFamily', resolveEditorFontStack(preferences.editorFont));
        terminal.setOption('fontSize', Math.max(11, preferences.editorFontSize - 1));
        if (terminal.element) {
            fitAddon.fit();
        }
    }, [terminal, fitAddon, resolvedTheme, preferences.editorFont, preferences.editorFontSize]);

    useEventListener(
        'resize',
        debounce(() => {
            if (terminal.element) {
                fitAddon.fit();
            }
        }, 100)
    );

    useEffect(() => {
        const listeners: Record<string, (s: string) => void> = {
            [SocketEvent.STATUS]: handlePowerChangeEvent,
            [SocketEvent.CONSOLE_OUTPUT]: handleConsoleOutput,
            [SocketEvent.INSTALL_OUTPUT]: handleConsoleOutput,
            [SocketEvent.TRANSFER_LOGS]: handleConsoleOutput,
            [SocketEvent.TRANSFER_STATUS]: handleTransferStatus,
            [SocketEvent.DAEMON_MESSAGE]: (line) => handleConsoleOutput(line, true),
            [SocketEvent.DAEMON_ERROR]: handleDaemonErrorOutput,
        };

        if (connected && instance) {
            if (!isTransferring) {
                terminal.clear();
            }

            Object.keys(listeners).forEach((key: string) => {
                instance.addListener(key, listeners[key]);
            });
            instance.send(SocketRequest.SEND_LOGS);
        }

        return () => {
            if (instance) {
                Object.keys(listeners).forEach((key: string) => {
                    instance.removeListener(key, listeners[key]);
                });
            }
        };
    }, [connected, instance]);

    return (
        <ConsoleCard className={styles.terminal}>
            <SpinnerOverlay visible={!connected} size={'large'} />
            <TopBar>
                <TopLeft>
                    <ConnDot $connected={connected} />
                    <TopTitle>Console</TopTitle>
                    <ContainerTag>{serverId}</ContainerTag>
                </TopLeft>
                <TopActions>
                    <IconBtn
                        type={'button'}
                        title={'Search logs (Ctrl+F)'}
                        aria-label={'Search console logs'}
                        data-luminol-ripple='false'
                        onClick={() => searchBar.show()}
                    >
                        <LuminolIcon icon={Search} size={13.5} reducedMotion={'always'} />
                    </IconBtn>
                    <IconBtn
                        type={'button'}
                        title={'Clear console view'}
                        aria-label={'Clear console'}
                        data-luminol-ripple='false'
                        onClick={() => terminal.clear()}
                    >
                        <LuminolIcon icon={Trash2} size={13.5} reducedMotion={'always'} />
                    </IconBtn>
                </TopActions>
            </TopBar>
            <ViewportBox>
                <div id={styles.terminal} ref={ref} style={{ height: '100%' }} />
            </ViewportBox>
            {canSendCommands && (
                <CommandBar>
                    <PromptGlyph aria-hidden={'true'}>
                        <LuminolIcon icon={ChevronsRight} size={15} reducedMotion={'always'} />
                    </PromptGlyph>
                    <CommandField
                        ref={inputRef}
                        type={'text'}
                        placeholder={'Type a server command…'}
                        aria-label={'Console command input.'}
                        disabled={!instance || !connected}
                        onKeyDown={handleCommandKeyDown}
                        autoCorrect={'off'}
                        autoCapitalize={'none'}
                    />
                    <SendCommandBtn
                        type={'button'}
                        title={'Send command'}
                        aria-label={'Send command'}
                        disabled={!instance || !connected}
                        data-luminol-ripple='false'
                        onClick={dispatchCommand}
                    >
                        <LuminolIcon icon={CornerDownLeft} size={14} reducedMotion={'always'} />
                    </SendCommandBtn>
                </CommandBar>
            )}
        </ConsoleCard>
    );
};
