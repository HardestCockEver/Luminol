import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import styled, { css, keyframes } from 'styled-components/macro';
import {
    ArchiveRestore,
    ArrowLeft,
    ArrowRightLeft,
    CheckCircle2,
    Clock,
    Cpu,
    HardDrive,
    Loader2,
    MemoryStick,
    Server as ServerIcon,
    Terminal,
    Wrench,
} from 'lucide';
import { ServerContext } from '@/state/server';
import PageContentBlock from '@/components/elements/PageContentBlock';
import ScreenBlock from '@/components/elements/ScreenBlock';
import useWebsocketEvent from '@/plugins/useWebsocketEvent';
import { SocketEvent } from '@/components/server/events';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { bytesToString, mbToBytes } from '@/lib/formatters';

// eslint-disable-next-line no-control-regex
const ANSI_REGEX = /\x1b\[[0-9;]*[a-zA-Z]/g;

const cleanLogLine = (raw: string): string => raw.replace(ANSI_REGEX, '').replace(/\r/g, '').trimEnd();

const formatElapsed = (startedAtIso: string | null | undefined, nowMs: number): string => {
    if (!startedAtIso) return 'Just started';
    const startMs = Date.parse(startedAtIso);
    if (!Number.isFinite(startMs)) return 'In progress';
    const totalSec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
};

const fadeUp = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 8px, 0);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0);
    }
`;

const pulseDot = keyframes`
    0%, 100% {
        opacity: 1;
        transform: scale(1);
    }
    50% {
        opacity: 0.45;
        transform: scale(0.86);
    }
`;

const beamSlide = keyframes`
    0% {
        transform: translateX(-100%);
    }
    100% {
        transform: translateX(260%);
    }
`;

const spin360 = keyframes`
    to {
        transform: rotate(360deg);
    }
`;

const Wrapper = styled.div`
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-width: 920px;
    margin: 0 auto;
    font-family: var(--luminol-ui-font, 'Inter Variable', Inter, system-ui, sans-serif);
    animation: ${fadeUp} 260ms cubic-bezier(0.16, 1, 0.3, 1) both;

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const SurfaceCard = styled.section`
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    border-radius: 13px;
    padding: 16px 18px;

    @media (max-width: 600px) {
        padding: 14px;
    }
`;

const TopBar = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: 12px;
`;

const TitleCluster = styled.div`
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
`;

const HeaderIconBadge = styled.div<{ $tone?: 'blue' | 'amber' }>`
    width: 40px;
    height: 40px;
    border-radius: 10px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    background: ${(p) => (p.$tone === 'amber' ? 'rgba(245, 158, 11, 0.14)' : 'rgba(51, 153, 255, 0.14)')};
    color: ${(p) => (p.$tone === 'amber' ? '#f59e0b' : '#3399ff')};
`;

const TitleMeta = styled.div`
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 3px;
`;

const TitleRow = styled.div`
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;

    h1 {
        margin: 0;
        font-size: 16.5px;
        font-weight: 600;
        line-height: 22px;
        letter-spacing: -0.02em;
        color: var(--luminol-text, #f0f0f0);
    }
`;

const SubRow = styled.p`
    margin: 0;
    font-size: 12.5px;
    line-height: 18px;
    color: var(--luminol-text-secondary, #a8a8a8);
`;

const LiveBadge = styled.span<{ $tone?: 'blue' | 'amber' | 'green' }>`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 22px;
    padding: 0 9px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 600;
    background: ${(p) =>
        p.$tone === 'green'
            ? 'rgba(16, 185, 129, 0.14)'
            : p.$tone === 'amber'
            ? 'rgba(245, 158, 11, 0.14)'
            : 'rgba(51, 153, 255, 0.14)'};
    color: ${(p) => (p.$tone === 'green' ? '#10b981' : p.$tone === 'amber' ? '#f59e0b' : '#3399ff')};

    &::before {
        content: '';
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: currentColor;
        animation: ${pulseDot} 1.5s ease-in-out infinite;
    }
`;

const RightMeta = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
`;

const TimerChip = styled.span`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 10px;
    border-radius: 8px;
    background: var(--luminol-control, #161616);
    border: 1px solid var(--luminol-border-subtle, #282828);
    color: var(--luminol-text-secondary, #b0b0b0);
    font-family: var(--luminol-code-font, ui-monospace, monospace);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
`;

const BackBtn = styled(Link)`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 32px;
    padding: 0 11px;
    border-radius: 8px;
    background: var(--luminol-hover, #242424);
    border: 1px solid var(--luminol-border-subtle, #2e2e2e);
    color: var(--luminol-text, #f0f0f0);
    font-size: 12px;
    font-weight: 500;
    text-decoration: none;
    transition: background-color 140ms ease, border-color 140ms ease;

    &:hover {
        background: var(--luminol-border-subtle, #303030);
        color: var(--luminol-text, #ffffff);
    }
`;

const PipelineGrid = styled.div`
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(110px, 180px) minmax(0, 1fr);
    align-items: center;
    gap: 12px;
    margin-top: 2px;

    @media (max-width: 680px) {
        grid-template-columns: minmax(0, 1fr);
        gap: 10px;
    }
`;

const NodeBox = styled.div<{ $destination?: boolean }>`
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 13px 14px;
    border-radius: 11px;
    background: var(--luminol-control, #151515);
    border: 1px solid
        ${(p) => (p.$destination ? 'rgba(51, 153, 255, 0.28)' : 'var(--luminol-border-subtle, #262626)')};
    min-width: 0;
`;

const NodeIconWrap = styled.div<{ $destination?: boolean }>`
    width: 36px;
    height: 36px;
    border-radius: 9px;
    display: grid;
    place-items: center;
    flex-shrink: 0;
    background: ${(p) => (p.$destination ? 'rgba(51, 153, 255, 0.14)' : 'var(--luminol-hover, #242424)')};
    color: ${(p) => (p.$destination ? '#3399ff' : 'var(--luminol-text-secondary, #a8a8a8)')};
`;

const NodeText = styled.div`
    min-width: 0;
    flex: 1;
`;

const NodeEyebrow = styled.span`
    display: block;
    font-size: 11px;
    font-weight: 500;
    color: var(--luminol-text-muted, #787878);
    line-height: 15px;
`;

const NodeName = styled.p`
    margin: 1px 0 0;
    font-size: 14px;
    font-weight: 600;
    line-height: 19px;
    color: var(--luminol-text, #f0f0f0);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const StreamBridge = styled.div`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 7px;
    padding: 4px 2px;
`;

const StreamPhaseLabel = styled.span`
    font-size: 11px;
    font-weight: 500;
    color: var(--luminol-primary-light, #59b0ff);
    text-align: center;
    white-space: nowrap;

    html[data-luminol-mode='light'] & {
        color: var(--luminol-primary, #1a7cf0);
    }
`;

const StreamTrack = styled.div`
    position: relative;
    width: 100%;
    height: 4px;
    border-radius: 999px;
    background: var(--luminol-border-subtle, #262626);
    overflow: hidden;
`;

const StreamBeam = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    width: 42%;
    border-radius: 999px;
    background: linear-gradient(90deg, transparent 0%, #3399ff 55%, #8ecbff 100%);
    animation: ${beamSlide} 1.45s cubic-bezier(0.4, 0, 0.2, 1) infinite;
`;

const StepsRow = styled.div`
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin-top: 14px;
    padding-top: 14px;
    border-top: 1px solid var(--luminol-border-subtle, #262626);

    @media (max-width: 640px) {
        grid-template-columns: minmax(0, 1fr);
    }
`;

const StepPill = styled.div<{ $state: 'done' | 'active' | 'pending' }>`
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    border-radius: 9px;
    background: ${(p) =>
        p.$state === 'active'
            ? 'rgba(51, 153, 255, 0.09)'
            : 'var(--luminol-control, rgba(255, 255, 255, 0.02))'};
    border: 1px solid
        ${(p) =>
            p.$state === 'active'
                ? 'rgba(51, 153, 255, 0.26)'
                : 'var(--luminol-border-subtle, #252525)'};
    color: ${(p) =>
        p.$state === 'done'
            ? '#10b981'
            : p.$state === 'active'
            ? 'var(--luminol-text, #f0f0f0)'
            : 'var(--luminol-text-muted, #787878)'};
    font-size: 12px;
    font-weight: 500;

    .spin-icon {
        color: #3399ff;
        animation: ${spin360} 1s linear infinite;
    }
`;

const SpecsStrip = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: 9px;
    background: var(--luminol-control, #151515);
    border: 1px solid var(--luminol-border-subtle, #252525);
    color: var(--luminol-text-secondary, #a8a8a8);
    font-size: 12px;
`;

const SpecItem = styled.span`
    display: inline-flex;
    align-items: center;
    gap: 6px;

    strong {
        color: var(--luminol-text, #f0f0f0);
        font-weight: 600;
    }
`;

const LogCardHeader = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin-bottom: 10px;
`;

const LogCardTitle = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 13px;
    font-weight: 600;
    color: var(--luminol-text, #f0f0f0);
`;

const LogCount = styled.span`
    font-family: var(--luminol-code-font, ui-monospace, monospace);
    font-size: 11.5px;
    color: var(--luminol-text-muted, #787878);
`;

const LogTerminal = styled.div`
    height: 230px;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--luminol-control, #121212);
    border: 1px solid var(--luminol-border-subtle, #242424);
    overflow-y: auto;
    font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, Consolas, monospace);
    font-size: 12px;
    line-height: 1.65;
    color: var(--luminol-text-secondary, #c4c4cc);

    html[data-luminol-mode='oled'] & {
        background: #050505;
    }
`;

const LogLine = styled.div<{ $muted?: boolean }>`
    white-space: pre-wrap;
    word-break: break-word;
    ${(p) =>
        p.$muted &&
        css`
            color: var(--luminol-text-muted, #737373);
            font-style: italic;
        `}
`;

const ServerTransferScreen: React.FC = () => {
    const server = ServerContext.useStoreState((state) => state.server.data!);
    const [phase, setPhase] = useState<'pending' | 'processing' | 'completed'>('processing');
    const [logs, setLogs] = useState<string[]>([]);
    const [nowMs, setNowMs] = useState<number>(() => Date.now());
    const logBoxRef = useRef<HTMLDivElement | null>(null);

    const fromNode = server.transferDetails?.fromNode || server.node || 'Source Node';
    const toNode = server.transferDetails?.toNode || 'Destination Node';
    const startedAt = server.transferDetails?.startedAt || null;

    useEffect(() => {
        const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    useWebsocketEvent(SocketEvent.TRANSFER_STATUS, (status: string) => {
        if (status === 'pending') {
            setPhase('pending');
        } else if (status === 'processing') {
            setPhase('processing');
        } else if (status === 'completed') {
            setPhase('completed');
        }
        setLogs((prev) => [...prev.slice(-199), `[status] Transfer state updated: ${status}`]);
    });

    useWebsocketEvent(SocketEvent.TRANSFER_LOGS, (line: string) => {
        const cleaned = cleanLogLine(line);
        if (!cleaned) return;
        setPhase('processing');
        setLogs((prev) => [...prev.slice(-199), cleaned]);
    });

    useWebsocketEvent(SocketEvent.DAEMON_MESSAGE, (line: string) => {
        const cleaned = cleanLogLine(line);
        if (!cleaned) return;
        setLogs((prev) => [...prev.slice(-199), `[daemon] ${cleaned}`]);
    });

    useEffect(() => {
        const box = logBoxRef.current;
        if (box) {
            box.scrollTop = box.scrollHeight;
        }
    }, [logs]);

    const memoryText = useMemo(
        () => (server.limits.memory !== 0 ? bytesToString(mbToBytes(server.limits.memory)) : 'Unlimited'),
        [server.limits.memory]
    );
    const diskText = useMemo(
        () => (server.limits.disk !== 0 ? bytesToString(mbToBytes(server.limits.disk)) : 'Unlimited'),
        [server.limits.disk]
    );
    const cpuText = useMemo(
        () => (server.limits.cpu !== 0 ? `${server.limits.cpu}%` : 'Unlimited'),
        [server.limits.cpu]
    );

    const phaseLabel =
        phase === 'completed'
            ? 'Finalizing transfer'
            : phase === 'pending'
            ? 'Preparing archive'
            : 'Streaming archive';

    return (
        <PageContentBlock title={'Transferring Server'}>
            <Wrapper>
                <SurfaceCard>
                    <TopBar>
                        <TitleCluster>
                            <HeaderIconBadge aria-hidden={'true'}>
                                <LuminolIcon icon={ArrowRightLeft} size={20} reducedMotion={'always'} />
                            </HeaderIconBadge>
                            <TitleMeta>
                                <TitleRow>
                                    <h1>{server.name}</h1>
                                    <LiveBadge $tone={phase === 'completed' ? 'green' : 'blue'}>
                                        {phase === 'completed' ? 'Completing' : 'Transferring'}
                                    </LiveBadge>
                                </TitleRow>
                                <SubRow>
                                    Server files and allocations are being migrated to a new node. Controls will unlock
                                    automatically once complete.
                                </SubRow>
                            </TitleMeta>
                        </TitleCluster>

                        <RightMeta>
                            <TimerChip title={'Elapsed transfer time'}>
                                <LuminolIcon icon={Clock} size={13.5} reducedMotion={'always'} />
                                <span>{formatElapsed(startedAt, nowMs)}</span>
                            </TimerChip>
                            <BackBtn to={'/'}>
                                <LuminolIcon icon={ArrowLeft} size={14} reducedMotion={'always'} />
                                <span>Dashboard</span>
                            </BackBtn>
                        </RightMeta>
                    </TopBar>
                </SurfaceCard>

                <SurfaceCard>
                    <PipelineGrid>
                        <NodeBox>
                            <NodeIconWrap aria-hidden={'true'}>
                                <LuminolIcon icon={ServerIcon} size={18} reducedMotion={'always'} />
                            </NodeIconWrap>
                            <NodeText>
                                <NodeEyebrow>Source Node</NodeEyebrow>
                                <NodeName title={fromNode}>{fromNode}</NodeName>
                            </NodeText>
                        </NodeBox>

                        <StreamBridge aria-hidden={'true'}>
                            <StreamPhaseLabel>{phaseLabel}</StreamPhaseLabel>
                            <StreamTrack>
                                <StreamBeam />
                            </StreamTrack>
                        </StreamBridge>

                        <NodeBox $destination>
                            <NodeIconWrap $destination aria-hidden={'true'}>
                                <LuminolIcon icon={ServerIcon} size={18} reducedMotion={'always'} />
                            </NodeIconWrap>
                            <NodeText>
                                <NodeEyebrow>Destination Node</NodeEyebrow>
                                <NodeName title={toNode}>{toNode}</NodeName>
                            </NodeText>
                        </NodeBox>
                    </PipelineGrid>

                    <StepsRow>
                        <StepPill $state={'done'}>
                            <LuminolIcon icon={CheckCircle2} size={15} reducedMotion={'always'} />
                            <span>1. Lock &amp; prepare archive</span>
                        </StepPill>
                        <StepPill $state={phase === 'completed' ? 'done' : 'active'}>
                            {phase === 'completed' ? (
                                <LuminolIcon icon={CheckCircle2} size={15} reducedMotion={'always'} />
                            ) : (
                                <LuminolIcon
                                    icon={Loader2}
                                    size={15}
                                    className={'spin-icon'}
                                    reducedMotion={'always'}
                                />
                            )}
                            <span>2. Stream data to {toNode}</span>
                        </StepPill>
                        <StepPill $state={phase === 'completed' ? 'active' : 'pending'}>
                            <LuminolIcon
                                icon={phase === 'completed' ? Loader2 : CheckCircle2}
                                size={15}
                                className={phase === 'completed' ? 'spin-icon' : undefined}
                                reducedMotion={'always'}
                            />
                            <span>3. Switch node &amp; unlock</span>
                        </StepPill>
                    </StepsRow>

                    <SpecsStrip>
                        <SpecItem>
                            <LuminolIcon icon={Cpu} size={14} reducedMotion={'always'} />
                            <span>CPU Limit:</span>
                            <strong>{cpuText}</strong>
                        </SpecItem>
                        <SpecItem>
                            <LuminolIcon icon={MemoryStick} size={14} reducedMotion={'always'} />
                            <span>Memory:</span>
                            <strong>{memoryText}</strong>
                        </SpecItem>
                        <SpecItem>
                            <LuminolIcon icon={HardDrive} size={14} reducedMotion={'always'} />
                            <span>Disk Space:</span>
                            <strong>{diskText}</strong>
                        </SpecItem>
                    </SpecsStrip>
                </SurfaceCard>

                <SurfaceCard>
                    <LogCardHeader>
                        <LogCardTitle>
                            <LuminolIcon icon={Terminal} size={15} reducedMotion={'always'} />
                            <span>Live Transfer Stream</span>
                        </LogCardTitle>
                        <LogCount>{logs.length ? `${logs.length} lines` : 'Listening for daemon stream'}</LogCount>
                    </LogCardHeader>
                    <LogTerminal ref={logBoxRef} role={'log'} aria-live={'polite'}>
                        {logs.length === 0 ? (
                            <LogLine $muted>
                                Connected to transfer monitor — waiting for node daemon progress output...
                            </LogLine>
                        ) : (
                            logs.map((line, idx) => <LogLine key={idx}>{line}</LogLine>)
                        )}
                    </LogTerminal>
                </SurfaceCard>
            </Wrapper>
        </PageContentBlock>
    );
};

const ServerInstallingScreen: React.FC<{ failed?: boolean }> = ({ failed }) => {
    const server = ServerContext.useStoreState((state) => state.server.data!);
    const [logs, setLogs] = useState<string[]>([]);
    const logBoxRef = useRef<HTMLDivElement | null>(null);

    useWebsocketEvent(SocketEvent.INSTALL_OUTPUT, (line: string) => {
        const cleaned = cleanLogLine(line);
        if (!cleaned) return;
        setLogs((prev) => [...prev.slice(-199), cleaned]);
    });

    useEffect(() => {
        const box = logBoxRef.current;
        if (box) {
            box.scrollTop = box.scrollHeight;
        }
    }, [logs]);

    if (failed) {
        return (
            <ScreenBlock
                title={'Installation Failed'}
                tone={'danger'}
                message={'The server installer encountered an error. Please contact an administrator or try reinstalling.'}
            />
        );
    }

    return (
        <PageContentBlock title={'Running Installer'}>
            <Wrapper>
                <SurfaceCard>
                    <TopBar>
                        <TitleCluster>
                            <HeaderIconBadge $tone={'amber'} aria-hidden={'true'}>
                                <LuminolIcon icon={Wrench} size={20} reducedMotion={'always'} />
                            </HeaderIconBadge>
                            <TitleMeta>
                                <TitleRow>
                                    <h1>{server.name}</h1>
                                    <LiveBadge $tone={'amber'}>Installing</LiveBadge>
                                </TitleRow>
                                <SubRow>
                                    Setting up server container and running installation scripts. This page will unlock
                                    automatically once ready.
                                </SubRow>
                            </TitleMeta>
                        </TitleCluster>
                        <RightMeta>
                            <BackBtn to={'/'}>
                                <LuminolIcon icon={ArrowLeft} size={14} reducedMotion={'always'} />
                                <span>Dashboard</span>
                            </BackBtn>
                        </RightMeta>
                    </TopBar>
                </SurfaceCard>

                <SurfaceCard>
                    <LogCardHeader>
                        <LogCardTitle>
                            <LuminolIcon icon={Terminal} size={15} reducedMotion={'always'} />
                            <span>Installer Output</span>
                        </LogCardTitle>
                        <LogCount>{logs.length ? `${logs.length} lines` : 'Running setup script...'}</LogCount>
                    </LogCardHeader>
                    <LogTerminal ref={logBoxRef} role={'log'} aria-live={'polite'}>
                        {logs.length === 0 ? (
                            <LogLine $muted>Waiting for container installer output...</LogLine>
                        ) : (
                            logs.map((line, idx) => <LogLine key={idx}>{line}</LogLine>)
                        )}
                    </LogTerminal>
                </SurfaceCard>
            </Wrapper>
        </PageContentBlock>
    );
};

export default () => {
    const status = ServerContext.useStoreState((state) => state.server.data?.status || null);
    const isTransferring = ServerContext.useStoreState((state) => state.server.data?.isTransferring || false);
    const isNodeUnderMaintenance = ServerContext.useStoreState(
        (state) => state.server.data?.isNodeUnderMaintenance || false
    );

    if (isTransferring) {
        return <ServerTransferScreen />;
    }

    if (status === 'installing') {
        return <ServerInstallingScreen />;
    }

    if (status === 'install_failed' || status === 'reinstall_failed') {
        return <ServerInstallingScreen failed />;
    }

    if (status === 'suspended') {
        return (
            <ScreenBlock
                title={'Server Suspended'}
                tone={'danger'}
                message={'This server is currently suspended and cannot be accessed.'}
            />
        );
    }

    if (isNodeUnderMaintenance) {
        return (
            <ScreenBlock
                title={'Node Under Maintenance'}
                tone={'warning'}
                message={'The node hosting this server is currently undergoing scheduled maintenance.'}
            />
        );
    }

    return (
        <PageContentBlock title={'Restoring Backup'}>
            <Wrapper>
                <SurfaceCard>
                    <TopBar>
                        <TitleCluster>
                            <HeaderIconBadge $tone={'amber'} aria-hidden={'true'}>
                                <LuminolIcon icon={ArchiveRestore} size={20} reducedMotion={'always'} />
                            </HeaderIconBadge>
                            <TitleMeta>
                                <TitleRow>
                                    <h1>Restoring from Backup</h1>
                                    <LiveBadge $tone={'amber'}>Restoring</LiveBadge>
                                </TitleRow>
                                <SubRow>
                                    Your server archive is currently being unpacked and restored. Controls will unlock
                                    in a few moments.
                                </SubRow>
                            </TitleMeta>
                        </TitleCluster>
                        <RightMeta>
                            <BackBtn to={'/'}>
                                <LuminolIcon icon={ArrowLeft} size={14} reducedMotion={'always'} />
                                <span>Dashboard</span>
                            </BackBtn>
                        </RightMeta>
                    </TopBar>
                </SurfaceCard>
            </Wrapper>
        </PageContentBlock>
    );
};
