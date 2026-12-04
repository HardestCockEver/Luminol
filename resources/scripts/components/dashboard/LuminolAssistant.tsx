import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styled, { keyframes } from 'styled-components/macro';
import { ArrowUp, Check, Copy, RotateCcw, Sparkles, Square, Trash2 } from 'lucide';
import Avatar from '@/components/Avatar';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { useLuminolPreferences } from '@/components/luminol/LuminolPreferences';
import { AiChatMessage, streamLuminolAiChat } from '@/api/ai/streamLuminolAiChat';

export interface LuminolAssistantProps {
    open: boolean;
    onRequestClose: () => void;
}

interface ChatTurn {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    error?: string;
}

const DOUBLE_TAP_MS = 800;
const MAX_TAP_DISTANCE_PX = 80;
const EXIT_DURATION_MS = 460;

const shouldAutoFocusDesktop = (): boolean => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia?.('(pointer: coarse), (hover: none), (max-width: 768px)').matches) {
        return false;
    }
    if (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0 && window.innerWidth <= 1024) {
        return false;
    }
    return true;
};

const promptFlowSlide = keyframes`
    0% {
        transform: translate3d(0%, 0, 0);
    }
    100% {
        transform: translate3d(-50%, 0, 0);
    }
`;

const PROMPT_SEAMLESS_GRADIENT = `linear-gradient(
    90deg,
    #38bdf8 0%,
    #6366f1 8.333%,
    #a855f7 16.667%,
    #ec4899 25%,
    #fb7185 33.333%,
    #818cf8 41.667%,
    #38bdf8 50%,
    #6366f1 58.333%,
    #a855f7 66.667%,
    #ec4899 75%,
    #fb7185 83.333%,
    #818cf8 91.667%,
    #38bdf8 100%
)`;

const assistantOrbitWaveA = keyframes`
    0% {
        transform: translate3d(-47%, -52%, 0) rotate(0deg) scale3d(1.06, 0.95, 1);
    }
    25% {
        transform: translate3d(-52%, -53%, 0) rotate(90deg) scale3d(0.95, 1.06, 1);
    }
    50% {
        transform: translate3d(-53%, -48%, 0) rotate(180deg) scale3d(1.06, 0.96, 1);
    }
    75% {
        transform: translate3d(-48%, -47%, 0) rotate(270deg) scale3d(0.96, 1.05, 1);
    }
    100% {
        transform: translate3d(-47%, -52%, 0) rotate(360deg) scale3d(1.06, 0.95, 1);
    }
`;

const assistantOrbitWaveB = keyframes`
    0% {
        transform: translate3d(-53%, -48%, 0) rotate(360deg) scale3d(0.95, 1.06, 1);
    }
    33% {
        transform: translate3d(-47%, -53%, 0) rotate(240deg) scale3d(1.07, 0.94, 1);
    }
    66% {
        transform: translate3d(-52%, -47%, 0) rotate(120deg) scale3d(0.96, 1.05, 1);
    }
    100% {
        transform: translate3d(-53%, -48%, 0) rotate(0deg) scale3d(0.95, 1.06, 1);
    }
`;

const assistantScreenBassPulse = keyframes`
    0%, 100% {
        opacity: 0.62;
        transform: scale3d(1, 1, 1);
    }
    14% {
        opacity: 0.96;
        transform: scale3d(0.992, 0.992, 1);
    }
    28% {
        opacity: 0.72;
        transform: scale3d(0.998, 0.998, 1);
    }
    42% {
        opacity: 0.88;
        transform: scale3d(0.994, 0.994, 1);
    }
    72% {
        opacity: 0.58;
        transform: scale3d(1, 1, 1);
    }
`;

const promptUnfoldBloom = keyframes`
    0% {
        opacity: 0;
        transform: translate3d(0, 38px, 0) scale3d(0.64, 0.78, 1);
    }
    54% {
        opacity: 1;
        transform: translate3d(0, -5px, 0) scale3d(1.034, 1.02, 1);
    }
    78% {
        opacity: 1;
        transform: translate3d(0, 1.5px, 0) scale3d(0.993, 0.996, 1);
    }
    100% {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale3d(1, 1, 1);
    }
`;

const promptFoldOut = keyframes`
    0% {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale3d(1, 1, 1);
    }
    100% {
        opacity: 0;
        transform: translate3d(0, 26px, 0) scale3d(0.76, 0.85, 1);
    }
`;

const bassSubThump = keyframes`
    0%, 100% {
        opacity: 0.34;
        transform: scale3d(0.985, 0.92, 1);
    }
    12% {
        opacity: 0.92;
        transform: scale3d(1.042, 1.28, 1);
    }
    26% {
        opacity: 0.52;
        transform: scale3d(1.005, 1.04, 1);
    }
    40% {
        opacity: 0.8;
        transform: scale3d(1.03, 1.2, 1);
    }
    70% {
        opacity: 0.3;
        transform: scale3d(0.982, 0.9, 1);
    }
`;

const bassKickSnap = keyframes`
    0%, 100% {
        opacity: 0.36;
        transform: scale3d(0.994, 0.97, 1);
    }
    11% {
        opacity: 0.96;
        transform: scale3d(1.02, 1.14, 1);
    }
    25% {
        opacity: 0.46;
        transform: scale3d(1.002, 1.01, 1);
    }
    39% {
        opacity: 0.84;
        transform: scale3d(1.015, 1.1, 1);
    }
    68% {
        opacity: 0.32;
        transform: scale3d(0.992, 0.96, 1);
    }
`;

const dotPulse = keyframes`
    0%, 80%, 100% {
        transform: scale3d(0.72, 0.72, 1);
        opacity: 0.4;
    }
    40% {
        transform: scale3d(1.08, 1.08, 1);
        opacity: 1;
    }
`;

const OutsideShield = styled.div<{ $interactive: boolean }>`
    position: fixed;
    inset: 0;
    z-index: 1180;
    pointer-events: ${(p) => (p.$interactive ? 'auto' : 'none')};
    background: transparent;
    user-select: none;
    touch-action: manipulation;
    overscroll-behavior: none;
    -webkit-tap-highlight-color: transparent;
`;

const AmbientGlowViewport = styled.div<{ $entered: boolean; $streaming: boolean }>`
    position: fixed;
    inset: 0;
    z-index: 1190;
    pointer-events: none;
    overflow: hidden;
    opacity: ${(p) => (p.$entered ? 1 : 0)};
    transition: opacity ${(p) => (p.$entered ? '460ms' : '380ms')} cubic-bezier(0.22, 1, 0.36, 1);
    will-change: opacity;
`;

const AmbientDeepAuraBlur = styled.div<{ $energetic: boolean }>`
    position: absolute;
    inset: 0;
    filter: blur(28px);
    mix-blend-mode: screen;
    animation: ${assistantScreenBassPulse} ${(p) => (p.$energetic ? '1.08s' : '2.15s')}
        cubic-bezier(0.22, 0.61, 0.36, 1) infinite;
    will-change: transform, opacity;

    @media (max-width: 640px) {
        filter: blur(20px);
    }
`;

const AmbientDeepAuraRing = styled.div`
    position: absolute;
    inset: -16px;
    padding: 30px;
    border-radius: 58px;
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;

    @media (max-width: 640px) {
        inset: -14px;
        padding: 23px;
        border-radius: 44px;
    }
`;

const AmbientMidRibbonBlur = styled.div<{ $streaming: boolean }>`
    position: absolute;
    inset: 0;
    opacity: ${(p) => (p.$streaming ? 0.98 : 0.88)};
    filter: blur(10px);
    mix-blend-mode: screen;
    transition: opacity 280ms ease;

    @media (max-width: 640px) {
        filter: blur(8px);
    }
`;

const AmbientMidRibbonRing = styled.div`
    position: absolute;
    inset: -12px;
    padding: 18px;
    border-radius: 40px;
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;

    @media (max-width: 640px) {
        inset: -10px;
        padding: 15px;
        border-radius: 32px;
    }
`;

const AmbientSpecularCoreBlur = styled.div`
    position: absolute;
    inset: 0;
    opacity: 0.94;
    filter: blur(1px) saturate(1.2) brightness(1.26);
`;

const AmbientSpecularCoreRing = styled.div`
    position: absolute;
    inset: -4px;
    padding: 6.5px;
    border-radius: 16px;
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask-composite: exclude;
`;

const AmbientLiquidWaveA = styled.div<{ $fast?: boolean }>`
    position: absolute;
    top: 50%;
    left: 50%;
    width: 245vmax;
    height: 245vmax;
    background: conic-gradient(
        from 0deg at 50% 50%,
        #2ecfff 0deg,
        #4d79ff 56deg,
        #9d50ff 114deg,
        #f042ff 174deg,
        #ff4f7b 232deg,
        #ff8a3d 284deg,
        #b84dff 326deg,
        #2ecfff 360deg
    );
    animation: ${assistantOrbitWaveA} ${(p) => (p.$fast ? '4.4s' : '8.6s')} linear infinite;
    will-change: transform;
`;

const AmbientLiquidWaveB = styled.div<{ $fast?: boolean }>`
    position: absolute;
    top: 50%;
    left: 50%;
    width: 245vmax;
    height: 245vmax;
    opacity: 0.68;
    mix-blend-mode: screen;
    background: conic-gradient(
        from 155deg at 50% 50%,
        #ff4791 0deg,
        #35d4ff 88deg,
        #8b5cf6 178deg,
        #ff7b39 262deg,
        #e04aff 322deg,
        #ff4791 360deg
    );
    animation: ${assistantOrbitWaveB} ${(p) => (p.$fast ? '6.2s' : '12.4s')} linear infinite;
    will-change: transform;
`;

const OptimizeCleanFrame = styled.div<{ $streaming: boolean }>`
    position: absolute;
    inset: 0;
    border: 1.5px solid ${(p) => (p.$streaming ? 'rgba(228, 228, 235, 0.38)' : 'rgba(200, 200, 210, 0.18)')};
    box-shadow: inset 0 0 28px ${(p) => (p.$streaming ? 'rgba(255, 255, 255, 0.08)' : 'rgba(255, 255, 255, 0.035)')};
    transition: border-color 220ms ease, box-shadow 220ms ease;
`;

const DockPositioner = styled.div<{ $interactive: boolean; $keyboardOpen: boolean }>`
    position: fixed;
    left: 50%;
    bottom: ${(p) => (p.$keyboardOpen ? '10px' : 'calc(22px + env(safe-area-inset-bottom, 0px))')};
    z-index: 1200;
    width: min(var(--luminol-chat-max-width, 620px), calc(100vw - 24px));
    pointer-events: ${(p) => (p.$interactive ? 'auto' : 'none')};
    transform: translate3d(-50%, calc(-1 * var(--ai-kb-offset, 0px)), 0);
    transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1), bottom 220ms cubic-bezier(0.22, 1, 0.36, 1),
        width 220ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: transform;
`;

const DockStageAnim = styled.div<{ $closing: boolean; $optimize: boolean }>`
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-family: 'Geist Variable', Geist, system-ui, -apple-system, sans-serif;
    transform-origin: 50% 100%;
    animation: ${(p) => (p.$closing ? promptFoldOut : promptUnfoldBloom)}
        ${(p) => (p.$optimize ? '210ms' : p.$closing ? '340ms' : '520ms')}
        ${(p) => (p.$closing ? 'cubic-bezier(0.32, 0, 0.67, 0)' : 'cubic-bezier(0.22, 1, 0.36, 1)')} both;
    will-change: transform, opacity;
`;

const ChatPanel = styled.div`
    position: relative;
    z-index: 2;
    display: flex;
    flex-direction: column;
    max-height: min(54vh, 430px, calc(var(--ai-vv-height, 100vh) - 108px));
    min-height: 92px;
    background: #0c0c0f;
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 18px;
    box-shadow: 0 24px 64px rgba(0, 0, 0, 0.8);
    overflow: hidden;

    html[data-luminol-mode='oled'] & {
        background: #000000;
        border-color: #1c1c1c;
    }
`;

const ChatHeader = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 9px 12px 9px 14px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.07);
    background: #141418;

    html[data-luminol-mode='oled'] & {
        background: #070708;
        border-bottom-color: #181818;
    }
`;

const ChatHeaderBrand = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12.5px;
    font-weight: 600;
    color: #f5f5f5;
    letter-spacing: -0.01em;
`;

const HeaderClearButton = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 26px;
    padding: 0 8px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: #8f8f8f;
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    transition: color 140ms ease, background-color 140ms ease;

    &:hover:not(:disabled) {
        color: #f5f5f5;
        background: rgba(255, 255, 255, 0.07);
    }

    &:disabled {
        opacity: 0.4;
        cursor: not-allowed;
    }
`;

const ChatScroll = styled.div`
    flex: 1;
    overflow-y: auto;
    padding: 14px 14px 16px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: rgba(255, 255, 255, 0.16) transparent;

    &::-webkit-scrollbar {
        width: 4px;
    }

    &::-webkit-scrollbar-track {
        background: transparent;
    }

    &::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.16);
        border-radius: 999px;
    }
`;

const UserBubbleRow = styled.div`
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 5px;
    margin-top: 2px;
`;

const SenderMeta = styled.div<{ $align?: 'left' | 'right' }>`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0 2px;
    font-size: 11px;
    font-weight: 600;
    line-height: 15px;
    letter-spacing: 0.01em;
    color: ${(p) => (p.$align === 'right' ? '#7dd3fc' : '#c4b5fd')};
    user-select: none;
`;

const SenderUserAvatar = styled.span`
    display: inline-flex;
    width: 16px;
    height: 16px;
    border-radius: 999px;
    overflow: hidden;
    box-shadow: 0 0 0 1px rgba(125, 211, 252, 0.45);
`;

const UserBubble = styled.div`
    max-width: 84%;
    padding: 9.5px 14px;
    border-radius: 16px 4px 16px 16px;
    background: linear-gradient(145deg, rgba(14, 165, 233, 0.24) 0%, rgba(2, 132, 199, 0.14) 100%);
    border: 1px solid rgba(56, 189, 248, 0.36);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(186, 230, 253, 0.12);
    color: #f8fafc;
    font-size: 13.5px;
    line-height: 1.5;
    white-space: pre-wrap;
    word-break: break-word;
`;

const AssistantRow = styled.div`
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 5px;
    margin-top: 2px;
`;

const MiniAssistantOrb = styled.span<{ $active?: boolean }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 18px;
    height: 18px;
    border-radius: 6px;
    background: ${(p) => (p.$active ? 'rgba(168, 85, 247, 0.24)' : 'rgba(168, 85, 247, 0.14)')};
    border: 1px solid ${(p) => (p.$active ? 'rgba(192, 132, 252, 0.45)' : 'rgba(192, 132, 252, 0.24)')};
    color: ${(p) => (p.$active ? '#e9d5ff' : '#c4b5fd')};
    transition: color 200ms ease, background-color 200ms ease, border-color 200ms ease;
`;

const AssistantContent = styled.div`
    width: 100%;
    max-width: 94%;
    min-width: 0;
    padding: 11px 14px;
    border-radius: 4px 16px 16px 16px;
    background: #16161b;
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-left: 2.5px solid rgba(168, 85, 247, 0.65);
    box-shadow: 0 6px 18px rgba(0, 0, 0, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.03);

    html[data-luminol-mode='oled'] & {
        background: #09090b;
        border-color: #1d1d22;
        border-left: 2.5px solid rgba(168, 85, 247, 0.65);
    }
    color: #e5e5ea;
    font-size: 13.5px;
    line-height: 1.58;
    word-break: break-word;

    p {
        margin: 0 0 8px;
        color: inherit;
    }

    p:last-child {
        margin-bottom: 0;
    }

    ul,
    ol {
        margin: 4px 0 8px;
        padding-left: 18px;
    }

    li {
        margin: 2px 0;
    }

    strong {
        color: #ffffff;
        font-weight: 600;
    }

    code.luminol-inline-code {
        padding: 1.5px 5.5px;
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.09);
        color: #f5f5f5;
        font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);
        font-size: calc(var(--luminol-code-font-size, 13px) - 1px);
    }
`;

const CodeBlockWrap = styled.div`
    margin: 8px 0;
    border-radius: 10px;
    background: #09090b;
    border: 1px solid rgba(255, 255, 255, 0.08);
    overflow: hidden;
`;

const CodeBlockHeader = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 5px 10px;
    background: #121216;
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    font-size: 11px;
    color: #8f8f8f;
    font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);
`;

const CodeCopyBtn = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 6px;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: #a1a1aa;
    font-family: 'Geist Variable', Geist, system-ui, sans-serif;
    font-size: 11px;
    cursor: pointer;
    transition: color 120ms ease, background-color 140ms ease;

    &:hover {
        color: #ffffff;
        background: rgba(255, 255, 255, 0.08);
    }
`;

const CodePre = styled.pre`
    margin: 0;
    padding: 10px 12px;
    overflow-x: auto;
    font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: calc(var(--luminol-code-font-size, 13px) - 1px);
    line-height: 1.5;
    color: #e4e4e7;
    scrollbar-width: thin;
`;

const ThinkingDots = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 22px;

    span {
        width: 6px;
        height: 6px;
        border-radius: 999px;
        background: linear-gradient(135deg, #38bdf8, #c084fc, #f472b6);
        animation: ${dotPulse} 1.2s ease-in-out infinite;
    }

    span:nth-child(2) {
        animation-delay: 0.16s;
    }

    span:nth-child(3) {
        animation-delay: 0.32s;
    }
`;

const ErrorBanner = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 11px;
    border-radius: 10px;
    background: rgba(244, 63, 94, 0.12);
    color: #fda4af;
    font-size: 12.5px;
`;

const RetryButton = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    flex: none;
    height: 26px;
    padding: 0 9px;
    border: 0;
    border-radius: 7px;
    background: rgba(255, 255, 255, 0.1);
    color: #ffffff;
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;

    &:hover {
        background: rgba(255, 255, 255, 0.16);
    }
`;

const PromptBassWrap = styled.div`
    position: relative;
    z-index: 1;
    overflow: visible;
`;

const PromptBassSubHalo = styled.div<{ $energetic: boolean }>`
    position: absolute;
    inset: -10px -14px;
    z-index: 0;
    border-radius: 32px;
    pointer-events: none;
    overflow: hidden;
    filter: blur(22px);
    mix-blend-mode: screen;
    animation: ${bassSubThump} ${(p) => (p.$energetic ? '0.94s' : '1.76s')} cubic-bezier(0.22, 0.61, 0.36, 1) infinite;
    will-change: transform, opacity;

    &::before {
        content: '';
        position: absolute;
        top: -30%;
        bottom: -30%;
        left: 0;
        width: 200%;
        background: ${PROMPT_SEAMLESS_GRADIENT};
        animation: ${promptFlowSlide} ${(p) => (p.$energetic ? '2.4s' : '4.8s')} linear infinite;
        will-change: transform;
    }
`;

const PromptBassKickHalo = styled.div<{ $energetic: boolean }>`
    position: absolute;
    inset: -3px -5px;
    z-index: 0;
    border-radius: 26px;
    pointer-events: none;
    overflow: hidden;
    filter: blur(8px);
    mix-blend-mode: screen;
    animation: ${bassKickSnap} ${(p) => (p.$energetic ? '0.94s' : '1.76s')} cubic-bezier(0.22, 0.61, 0.36, 1) infinite;
    will-change: transform, opacity;

    &::before {
        content: '';
        position: absolute;
        top: -30%;
        bottom: -30%;
        left: 0;
        width: 200%;
        background: ${PROMPT_SEAMLESS_GRADIENT};
        animation: ${promptFlowSlide} ${(p) => (p.$energetic ? '2.4s' : '4.8s')} linear infinite;
        will-change: transform;
    }
`;

const PromptShellOuter = styled.div<{ $focused: boolean; $streaming: boolean; $optimize: boolean }>`
    position: relative;
    z-index: 1;
    padding: ${(p) => (p.$optimize ? '1px' : '1.5px')};
    border-radius: 22px;
    overflow: hidden;
    background: ${(p) => (p.$optimize ? (p.$focused || p.$streaming ? '#52525b' : '#2a2a2e') : '#222222')};
    box-shadow: ${(p) => (p.$optimize ? '0 10px 28px rgba(0, 0, 0, 0.55)' : '0 20px 52px rgba(0, 0, 0, 0.82)')};
    transition: background-color 180ms ease;

    &::before {
        content: '';
        display: ${(p) => (p.$optimize ? 'none' : 'block')};
        position: absolute;
        top: -30%;
        bottom: -30%;
        left: 0;
        width: 200%;
        background: ${PROMPT_SEAMLESS_GRADIENT};
        opacity: ${(p) => (p.$focused || p.$streaming ? 1 : 0.84)};
        animation: ${promptFlowSlide} ${(p) => (p.$streaming ? '2.4s' : '4.8s')} linear infinite;
        transition: opacity 220ms ease;
        will-change: transform;
    }
`;

const PromptInner = styled.form`
    position: relative;
    z-index: 1;
    display: flex;
    align-items: flex-end;
    gap: 10px;
    padding: 9px 10px 9px 13px;
    border-radius: 20.5px;
    background: #101010;

    html[data-luminol-mode='oled'] & {
        background: #000000;
    }
`;

const OrbWrap = styled.div<{ $active: boolean }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 22px;
    height: 30px;
    margin-bottom: 1px;
    color: ${(p) => (p.$active ? '#ffffff' : '#a3a3a3')};
    transition: color 200ms ease;
`;

const PromptTextarea = styled.textarea`
    flex: 1;
    min-width: 0;
    max-height: 132px;
    padding: 5px 0;
    margin: 0;
    border: 0;
    background: transparent;
    color: #f5f5f5;
    font-family: 'Geist Variable', Geist, system-ui, sans-serif;
    font-size: 14px;
    line-height: 20px;
    resize: none;
    outline: none;
    scrollbar-width: thin;

    @media (max-width: 768px) {
        font-size: 16px;
    }

    &::placeholder {
        color: #787878;
    }
`;

const ActionButton = styled.button<{ $active: boolean; $stop?: boolean }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: ${(p) => (p.$stop ? '#262626' : p.$active ? '#f5f5f5' : '#212121')};
    color: ${(p) => (p.$stop ? '#f5f5f5' : p.$active ? '#0a0a0a' : '#666666')};
    cursor: ${(p) => (p.$active || p.$stop ? 'pointer' : 'default')};
    transition: transform 140ms cubic-bezier(0.22, 1, 0.36, 1), background-color 140ms ease, color 140ms ease;

    &:hover:not(:disabled) {
        transform: scale3d(1.05, 1.05, 1);
    }

    &:active:not(:disabled) {
        transform: scale3d(0.95, 0.95, 1);
    }
`;

const DismissHint = styled.div`
    text-align: center;
    font-size: 11.5px;
    line-height: 16px;
    color: rgba(212, 212, 220, 0.52);
    letter-spacing: -0.01em;
    pointer-events: none;
    user-select: none;
`;

const CodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (!navigator.clipboard) return;
        navigator.clipboard.writeText(code).then(() => {
            setCopied(true);
            window.setTimeout(() => setCopied(false), 1600);
        });
    };

    return (
        <CodeBlockWrap>
            <CodeBlockHeader>
                <span>{language || 'code'}</span>
                <CodeCopyBtn type={'button'} onClick={handleCopy}>
                    <LuminolIcon icon={copied ? Check : Copy} size={12} reducedMotion={'always'} />
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                </CodeCopyBtn>
            </CodeBlockHeader>
            <CodePre>
                <code>{code}</code>
            </CodePre>
        </CodeBlockWrap>
    );
};

const renderInlineTokens = (text: string): React.ReactNode[] => {
    const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);

    return parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
            return (
                <code key={idx} className={'luminol-inline-code'}>
                    {part.slice(1, -1)}
                </code>
            );
        }
        if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
            return <strong key={idx}>{part.slice(2, -2)}</strong>;
        }

        return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
};

const renderAssistantMarkdown = (content: string): React.ReactNode => {
    const blocks: React.ReactNode[] = [];
    const fenceRegex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let keyIdx = 0;

    const pushProse = (prose: string) => {
        const lines = prose.split('\n');
        let listItems: string[] = [];
        let paragraphLines: string[] = [];

        const flushParagraph = () => {
            if (!paragraphLines.length) return;
            const joined = paragraphLines.join('\n').trim();
            paragraphLines = [];
            if (joined) {
                blocks.push(
                    <p key={`p-${keyIdx++}`} style={{ whiteSpace: 'pre-wrap' }}>
                        {renderInlineTokens(joined)}
                    </p>
                );
            }
        };

        const flushList = () => {
            if (!listItems.length) return;
            const items = listItems;
            listItems = [];
            blocks.push(
                <ul key={`ul-${keyIdx++}`}>
                    {items.map((item, i) => (
                        <li key={i}>{renderInlineTokens(item)}</li>
                    ))}
                </ul>
            );
        };

        for (const rawLine of lines) {
            const trimmed = rawLine.trim();
            if (!trimmed) {
                flushParagraph();
                flushList();
                continue;
            }

            const bulletMatch = trimmed.match(/^[-*•]\s+(.*)$/);
            if (bulletMatch) {
                flushParagraph();
                listItems.push(bulletMatch[1]);
                continue;
            }

            const headingMatch = trimmed.match(/^#{1,3}\s+(.*)$/);
            if (headingMatch) {
                flushParagraph();
                flushList();
                blocks.push(
                    <p key={`h-${keyIdx++}`} style={{ fontWeight: 600, color: '#ffffff', marginTop: 4 }}>
                        {renderInlineTokens(headingMatch[1])}
                    </p>
                );
                continue;
            }

            flushList();
            paragraphLines.push(rawLine);
        }

        flushParagraph();
        flushList();
    };

    while ((match = fenceRegex.exec(content)) !== null) {
        if (match.index > lastIndex) {
            pushProse(content.slice(lastIndex, match.index));
        }
        blocks.push(
            <CodeBlock key={`code-${keyIdx++}`} language={match[1] || ''} code={match[2].replace(/\n$/, '')} />
        );
        lastIndex = match.index + match[0].length;
    }

    if (lastIndex < content.length) {
        pushProse(content.slice(lastIndex));
    }

    return blocks;
};

const LuminolAssistant: React.FC<LuminolAssistantProps> = ({ open, onRequestClose }) => {
    const { preferences } = useLuminolPreferences();
    const isOptimize = preferences.visualMode === 'optimize';
    const [mounted, setMounted] = useState(open);
    const [entered, setEntered] = useState(false);
    const [prompt, setPrompt] = useState('');
    const [focused, setFocused] = useState(false);
    const [keyboardOpen, setKeyboardOpen] = useState(false);
    const [streaming, setStreaming] = useState(false);
    const [turns, setTurns] = useState<ChatTurn[]>([]);

    const dockRef = useRef<HTMLDivElement | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const focusedRef = useRef(false);
    const stickToBottomRef = useRef(true);
    const abortRef = useRef<AbortController | null>(null);
    const lastOutsideTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

    useEffect(() => {
        let raf1 = 0;
        let raf2 = 0;
        let closeTimer = 0;

        if (open) {
            lastOutsideTapRef.current = null;
            setMounted(true);
            raf1 = window.requestAnimationFrame(() => {
                raf2 = window.requestAnimationFrame(() => {
                    setEntered(true);
                    if (shouldAutoFocusDesktop()) {
                        textareaRef.current?.focus({ preventScroll: true });
                    }
                });
            });
        } else {
            setEntered(false);
            textareaRef.current?.blur();
            closeTimer = window.setTimeout(() => {
                setMounted(false);
                setKeyboardOpen(false);
            }, EXIT_DURATION_MS);
        }

        return () => {
            if (raf1) window.cancelAnimationFrame(raf1);
            if (raf2) window.cancelAnimationFrame(raf2);
            if (closeTimer) window.clearTimeout(closeTimer);
        };
    }, [open]);

    useEffect(() => {
        if (!mounted || typeof window === 'undefined') return;

        const vv = window.visualViewport;

        const updateViewport = () => {
            const dockEl = dockRef.current;
            const layoutH = window.innerHeight;
            const vvHeight = vv ? vv.height : layoutH;
            const vvOffsetTop = vv ? vv.offsetTop : 0;
            const occludedBottom = Math.max(0, Math.round(layoutH - (vvOffsetTop + vvHeight)));
            const screenRefH = window.screen?.height || layoutH;
            const isKb = occludedBottom > 56 || (focusedRef.current && screenRefH - vvHeight > 160);

            if (dockEl) {
                dockEl.style.setProperty('--ai-kb-offset', `${occludedBottom}px`);
                dockEl.style.setProperty('--ai-vv-height', `${Math.round(vvHeight)}px`);
            }

            setKeyboardOpen((prev) => (prev !== isKb ? isKb : prev));

            if (isKb && stickToBottomRef.current && scrollRef.current) {
                scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
            }
        };

        updateViewport();
        vv?.addEventListener('resize', updateViewport);
        vv?.addEventListener('scroll', updateViewport);
        window.addEventListener('resize', updateViewport);

        return () => {
            vv?.removeEventListener('resize', updateViewport);
            vv?.removeEventListener('scroll', updateViewport);
            window.removeEventListener('resize', updateViewport);
        };
    }, [mounted]);

    useEffect(() => {
        return () => {
            abortRef.current?.abort();
        };
    }, []);

    const syncTextareaHeight = useCallback(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = 'auto';
        el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
    }, []);

    useEffect(() => {
        syncTextareaHeight();
    }, [prompt, syncTextareaHeight]);

    const scrollToBottom = useCallback(() => {
        const scroller = scrollRef.current;
        if (!scroller || !stickToBottomRef.current) return;
        scroller.scrollTop = scroller.scrollHeight;
    }, []);

    useEffect(() => {
        scrollToBottom();
    }, [turns, scrollToBottom]);

    const handleScroll = () => {
        const scroller = scrollRef.current;
        if (!scroller) return;
        const distance = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight;
        stickToBottomRef.current = distance < 64;
    };

    const handleOutsideShieldClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!open) return;

        const now = performance.now();
        const prev = lastOutsideTapRef.current;

        if (
            prev &&
            now - prev.time <= DOUBLE_TAP_MS &&
            Math.hypot(e.clientX - prev.x, e.clientY - prev.y) <= MAX_TAP_DISTANCE_PX
        ) {
            lastOutsideTapRef.current = null;
            onRequestClose();
            return;
        }

        lastOutsideTapRef.current = { time: now, x: e.clientX, y: e.clientY };
    };

    const runAssistantCompletion = useCallback(async (historyForApi: AiChatMessage[], assistantTurnId: string) => {
        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        setStreaming(true);
        stickToBottomRef.current = true;

        try {
            await streamLuminolAiChat({
                messages: historyForApi,
                signal: controller.signal,
                onDelta: (chunk) => {
                    setTurns((prev) =>
                        prev.map((t) => (t.id === assistantTurnId ? { ...t, content: t.content + chunk } : t))
                    );
                },
            });
        } catch (err: any) {
            if (err?.name === 'AbortError') {
                return;
            }
            const errMessage =
                typeof err?.message === 'string' && err.message ? err.message : 'Không thể kết nối Assistant.';
            setTurns((prev) => prev.map((t) => (t.id === assistantTurnId ? { ...t, error: errMessage } : t)));
        } finally {
            if (abortRef.current === controller) {
                abortRef.current = null;
                setStreaming(false);
            }
        }
    }, []);

    const submitQuestion = useCallback(
        (rawText?: string) => {
            const text = (rawText ?? prompt).trim();
            if (!text || streaming) return;

            const userTurn: ChatTurn = {
                id: `u-${Date.now()}`,
                role: 'user',
                content: text,
            };
            const assistantTurnId = `a-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
            const assistantTurn: ChatTurn = {
                id: assistantTurnId,
                role: 'assistant',
                content: '',
            };

            const priorValid: AiChatMessage[] = turns
                .filter((t) => t.content.trim().length > 0 && !t.error)
                .map((t) => ({ role: t.role, content: t.content }));

            const nextHistory: AiChatMessage[] = [...priorValid, { role: 'user', content: text }];

            setPrompt('');
            setTurns((prev) => [...prev, userTurn, assistantTurn]);
            void runAssistantCompletion(nextHistory, assistantTurnId);
        },
        [prompt, streaming, turns, runAssistantCompletion]
    );

    const handleRetry = (assistantTurnId: string) => {
        if (streaming) return;
        const idx = turns.findIndex((t) => t.id === assistantTurnId);
        if (idx <= 0) return;

        const historyUpToHere: AiChatMessage[] = turns
            .slice(0, idx)
            .filter((t) => t.content.trim().length > 0 && !t.error)
            .map((t) => ({ role: t.role, content: t.content }));

        if (!historyUpToHere.length) return;

        setTurns((prev) => prev.map((t) => (t.id === assistantTurnId ? { ...t, content: '', error: undefined } : t)));
        void runAssistantCompletion(historyUpToHere, assistantTurnId);
    };

    const handleStop = () => {
        abortRef.current?.abort();
        abortRef.current = null;
        setStreaming(false);
    };

    const handleClear = () => {
        if (streaming) return;
        setTurns([]);
        if (shouldAutoFocusDesktop()) {
            textareaRef.current?.focus({ preventScroll: true });
        }
    };

    if (!mounted || typeof document === 'undefined') {
        return null;
    }

    const canSend = prompt.trim().length > 0 && !streaming;
    const energetic = streaming || focused || prompt.trim().length > 0;

    return createPortal(
        <>
            <OutsideShield $interactive={open} onClick={handleOutsideShieldClick} aria-hidden={'true'} />
            <AmbientGlowViewport $entered={entered} $streaming={streaming} aria-hidden={'true'}>
                {isOptimize ? (
                    <OptimizeCleanFrame $streaming={streaming} />
                ) : (
                    <>
                        <AmbientDeepAuraBlur $energetic={energetic}>
                            <AmbientDeepAuraRing>
                                <AmbientLiquidWaveA $fast={streaming} />
                                <AmbientLiquidWaveB $fast={streaming} />
                            </AmbientDeepAuraRing>
                        </AmbientDeepAuraBlur>
                        <AmbientMidRibbonBlur $streaming={streaming}>
                            <AmbientMidRibbonRing>
                                <AmbientLiquidWaveA $fast={streaming} />
                                <AmbientLiquidWaveB $fast={streaming} />
                            </AmbientMidRibbonRing>
                        </AmbientMidRibbonBlur>
                        <AmbientSpecularCoreBlur>
                            <AmbientSpecularCoreRing>
                                <AmbientLiquidWaveA $fast={streaming} />
                            </AmbientSpecularCoreRing>
                        </AmbientSpecularCoreBlur>
                    </>
                )}
            </AmbientGlowViewport>
            <DockPositioner
                ref={dockRef}
                $interactive={open}
                $keyboardOpen={keyboardOpen}
                role={'dialog'}
                aria-modal={'true'}
                aria-label={'Luminol Assistant'}
                onClick={(e) => e.stopPropagation()}
            >
                <DockStageAnim $closing={!open} $optimize={isOptimize}>
                    {turns.length > 0 && (
                        <ChatPanel>
                            <ChatHeader>
                                <ChatHeaderBrand>
                                    <MiniAssistantOrb
                                        $active={streaming}
                                        style={{ marginTop: 0, width: 20, height: 20 }}
                                    >
                                        <LuminolIcon icon={Sparkles} size={13} reducedMotion={'always'} />
                                    </MiniAssistantOrb>
                                    <span>Luminol AI</span>
                                </ChatHeaderBrand>
                                <HeaderClearButton
                                    type={'button'}
                                    disabled={streaming}
                                    onClick={handleClear}
                                    title={'Xóa hội thoại'}
                                >
                                    <LuminolIcon icon={Trash2} size={12.5} reducedMotion={'always'} />
                                    <span>Clear</span>
                                </HeaderClearButton>
                            </ChatHeader>
                            <ChatScroll ref={scrollRef} onScroll={handleScroll}>
                                {turns.map((turn, idx) =>
                                    turn.role === 'user' ? (
                                        <UserBubbleRow key={turn.id}>
                                            <SenderMeta $align={'right'}>
                                                <span>You</span>
                                                <SenderUserAvatar aria-hidden={'true'}>
                                                    <Avatar.User size={16} />
                                                </SenderUserAvatar>
                                            </SenderMeta>
                                            <UserBubble>{turn.content}</UserBubble>
                                        </UserBubbleRow>
                                    ) : (
                                        <AssistantRow key={turn.id}>
                                            <SenderMeta $align={'left'}>
                                                <MiniAssistantOrb $active={streaming && idx === turns.length - 1}>
                                                    <LuminolIcon icon={Sparkles} size={11.5} reducedMotion={'always'} />
                                                </MiniAssistantOrb>
                                                <span>Luminol Assistant</span>
                                            </SenderMeta>
                                            <AssistantContent>
                                                {turn.content ? (
                                                    renderAssistantMarkdown(turn.content)
                                                ) : turn.error ? null : (
                                                    <ThinkingDots aria-label={'Đang trả lời'}>
                                                        <span />
                                                        <span />
                                                        <span />
                                                    </ThinkingDots>
                                                )}
                                                {turn.error && (
                                                    <ErrorBanner>
                                                        <span>{turn.error}</span>
                                                        <RetryButton
                                                            type={'button'}
                                                            onClick={() => handleRetry(turn.id)}
                                                        >
                                                            <LuminolIcon
                                                                icon={RotateCcw}
                                                                size={12}
                                                                reducedMotion={'always'}
                                                            />
                                                            <span>Thử lại</span>
                                                        </RetryButton>
                                                    </ErrorBanner>
                                                )}
                                            </AssistantContent>
                                        </AssistantRow>
                                    )
                                )}
                            </ChatScroll>
                        </ChatPanel>
                    )}
                    <PromptBassWrap>
                        {!isOptimize && (
                            <>
                                <PromptBassSubHalo $energetic={energetic} aria-hidden={'true'} />
                                <PromptBassKickHalo $energetic={energetic} aria-hidden={'true'} />
                            </>
                        )}
                        <PromptShellOuter $focused={focused} $streaming={streaming} $optimize={isOptimize}>
                            <PromptInner
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    submitQuestion();
                                }}
                            >
                                <OrbWrap $active={streaming || focused} aria-hidden={'true'}>
                                    <LuminolIcon icon={Sparkles} size={16} reducedMotion={'always'} />
                                </OrbWrap>
                                <PromptTextarea
                                    ref={textareaRef}
                                    rows={1}
                                    value={prompt}
                                    placeholder={'Hỏi Luminol AI…'}
                                    aria-label={'Hỏi Luminol AI'}
                                    onFocus={() => {
                                        focusedRef.current = true;
                                        setFocused(true);
                                    }}
                                    onBlur={() => {
                                        focusedRef.current = false;
                                        setFocused(false);
                                    }}
                                    onChange={(e) => setPrompt(e.currentTarget.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                                            e.preventDefault();
                                            submitQuestion();
                                        }
                                    }}
                                />
                                {streaming ? (
                                    <ActionButton
                                        type={'button'}
                                        $active={true}
                                        $stop={true}
                                        onClick={handleStop}
                                        aria-label={'Dừng trả lời'}
                                    >
                                        <LuminolIcon icon={Square} size={12} reducedMotion={'always'} />
                                    </ActionButton>
                                ) : (
                                    <ActionButton
                                        type={'submit'}
                                        $active={canSend}
                                        disabled={!canSend}
                                        aria-label={'Gửi câu hỏi'}
                                    >
                                        <LuminolIcon icon={ArrowUp} size={16} reducedMotion={'always'} />
                                    </ActionButton>
                                )}
                            </PromptInner>
                        </PromptShellOuter>
                    </PromptBassWrap>
                    {!keyboardOpen && <DismissHint>Chạm đúp ra ngoài (0.8s) để thoát</DismissHint>}
                </DockStageAnim>
            </DockPositioner>
        </>,
        document.body
    );
};

export default LuminolAssistant;
