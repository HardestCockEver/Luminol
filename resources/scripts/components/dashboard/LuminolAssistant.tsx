import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styled, { keyframes } from 'styled-components/macro';
import { ArrowUp, Check, Copy, Plus, RotateCcw, Sparkles, Square, X } from 'lucide';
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

const thinkingShimmerSweep = keyframes`
    0% {
        background-position: 100% 50%;
    }
    100% {
        background-position: 0% 50%;
    }
`;

const exchangeRiseIn = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 14px, 0);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0);
    }
`;

const liveDotPulse = keyframes`
    0%, 100% {
        opacity: 0.45;
        transform: scale(0.88);
    }
    50% {
        opacity: 1;
        transform: scale(1.12);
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
    width: min(var(--luminol-chat-max-width, 620px), calc(100vw - 28px));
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

const ConversationBackdrop = styled.div<{ $visible: boolean; $optimize: boolean }>`
    position: fixed;
    inset: 0;
    z-index: 1185;
    pointer-events: none;
    opacity: ${(p) => (p.$visible ? 1 : 0)};
    background: ${(p) => (p.$optimize ? 'rgba(9, 9, 12, 0.94)' : 'rgba(9, 9, 12, 0.8)')};
    backdrop-filter: ${(p) => (p.$optimize ? 'none' : 'blur(28px) saturate(145%)')};
    -webkit-backdrop-filter: ${(p) => (p.$optimize ? 'none' : 'blur(28px) saturate(145%)')};
    transition: opacity 320ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: opacity;

    html[data-luminol-mode='oled'] && {
        background: ${(p) => (p.$optimize ? 'rgba(0, 0, 0, 0.96)' : 'rgba(0, 0, 0, 0.88)')};
    }

    html[data-luminol-mode='light'] && {
        background: ${(p) => (p.$optimize ? 'rgba(248, 250, 252, 0.96)' : 'rgba(248, 250, 252, 0.86)')};
    }
`;

const ConversationViewport = styled.div<{ $visible: boolean }>`
    position: fixed;
    left: 0;
    right: 0;
    top: var(--ai-vv-top, 0px);
    height: var(--ai-vv-height, 100dvh);
    z-index: 1195;
    display: flex;
    flex-direction: column;
    pointer-events: none;
    font-family: 'Geist Variable', Geist, system-ui, -apple-system, sans-serif;
    opacity: ${(p) => (p.$visible ? 1 : 0)};
    transform: ${(p) => (p.$visible ? 'translate3d(0, 0, 0)' : 'translate3d(0, -10px, 0)')};
    transition: opacity 280ms cubic-bezier(0.22, 1, 0.36, 1), transform 320ms cubic-bezier(0.22, 1, 0.36, 1);
    will-change: opacity, transform;
`;

const TopFloatingBar = styled.div`
    flex: none;
    display: flex;
    justify-content: center;
    padding: calc(16px + env(safe-area-inset-top, 0px)) 14px 8px;
    pointer-events: none;
    z-index: 2;
`;

const TopFloatingInner = styled.div`
    width: min(var(--luminol-chat-max-width, 620px), calc(100vw - 28px));
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
`;

const TopStageLabel = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 7px;
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.01em;
    color: rgba(161, 161, 170, 0.82);
    user-select: none;

    html[data-luminol-mode='light'] && {
        color: rgba(71, 85, 105, 0.82);
    }
`;

const LiveStatusDot = styled.span`
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background: #a855f7;
    box-shadow: 0 0 8px rgba(168, 85, 247, 0.7);
    animation: ${liveDotPulse} 1.3s ease-in-out infinite;
`;

const TopActionsGroup = styled.div<{ $interactive: boolean }>`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    pointer-events: ${(p) => (p.$interactive ? 'auto' : 'none')};
`;

const TopGhostPill = styled.button<{ $iconOnly?: boolean }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 5px;
    height: 28px;
    width: ${(p) => (p.$iconOnly ? '28px' : 'auto')};
    padding: ${(p) => (p.$iconOnly ? '0' : '0 10px')};
    border: 0;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.06);
    color: #a1a1aa;
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: color 150ms ease, background-color 150ms ease, transform 140ms ease;

    &:hover:not(:disabled) {
        color: #fafafa;
        background: rgba(255, 255, 255, 0.12);
    }

    &:active:not(:disabled) {
        transform: scale(0.96);
    }

    &:disabled {
        opacity: 0.36;
        cursor: not-allowed;
    }

    html[data-luminol-mode='light'] && {
        background: rgba(15, 23, 42, 0.06);
        color: #475569;
    }

    html[data-luminol-mode='light'] &&:hover:not(:disabled) {
        color: #0f172a;
        background: rgba(15, 23, 42, 0.11);
    }
`;

const StreamScrollArea = styled.div<{ $interactive: boolean; $keyboardOpen: boolean }>`
    flex: 1;
    min-height: 0;
    width: 100%;
    overflow-y: auto;
    overflow-x: hidden;
    pointer-events: ${(p) => (p.$interactive ? 'auto' : 'none')};
    padding: 6px 14px ${(p) => (p.$keyboardOpen ? '92px' : 'calc(132px + env(safe-area-inset-bottom, 0px))')};
    overscroll-behavior: contain;
    scrollbar-width: thin;
    scrollbar-color: rgba(255, 255, 255, 0.15) transparent;
    -webkit-mask-image: linear-gradient(
        to bottom,
        transparent 0px,
        #000 18px,
        #000 calc(100% - ${(p) => (p.$keyboardOpen ? '72px' : '106px')}),
        transparent 100%
    );
    mask-image: linear-gradient(
        to bottom,
        transparent 0px,
        #000 18px,
        #000 calc(100% - ${(p) => (p.$keyboardOpen ? '72px' : '106px')}),
        transparent 100%
    );

    &::-webkit-scrollbar {
        width: 4px;
    }

    &::-webkit-scrollbar-track {
        background: transparent;
    }

    &::-webkit-scrollbar-thumb {
        background: rgba(255, 255, 255, 0.15);
        border-radius: 999px;
    }

    html[data-luminol-mode='light'] && {
        scrollbar-color: rgba(15, 23, 42, 0.18) transparent;
    }

    html[data-luminol-mode='light'] &&::-webkit-scrollbar-thumb {
        background: rgba(15, 23, 42, 0.18);
    }
`;

const ExchangeColumn = styled.div`
    width: min(var(--luminol-chat-max-width, 620px), calc(100vw - 28px));
    margin: 0 auto;
    display: flex;
    flex-direction: column;
`;

const ExchangeBlock = styled.article`
    --exchange-divider: rgba(255, 255, 255, 0.08);
    padding: 24px 0 26px;
    animation: ${exchangeRiseIn} 300ms cubic-bezier(0.22, 1, 0.36, 1) both;

    html[data-luminol-mode='light'] && {
        --exchange-divider: rgba(15, 23, 42, 0.09);
    }

    &:first-child {
        padding-top: 10px;
    }

    & + & {
        border-top: 1px solid var(--exchange-divider);
    }
`;

const UserPromptHeading = styled.h2`
    margin: 0;
    font-size: 19px;
    font-weight: 600;
    line-height: 1.42;
    letter-spacing: -0.022em;
    color: #fafafa;
    white-space: pre-wrap;
    word-break: break-word;

    @media (max-width: 640px) {
        font-size: 17px;
    }

    html[data-luminol-mode='light'] && {
        color: #0f172a;
    }
`;

const AssistantProse = styled.div`
    margin-top: 14px;
    min-width: 0;
    color: #d4d4d8;
    font-size: 14.5px;
    line-height: 1.72;
    letter-spacing: -0.006em;
    word-break: break-word;

    html[data-luminol-mode='oled'] && {
        color: #e2e2e7;
    }

    html[data-luminol-mode='light'] && {
        color: #334155;
    }

    p {
        margin: 0 0 12px;
        color: inherit;
    }

    p:last-child {
        margin-bottom: 0;
    }

    p.luminol-md-heading {
        font-size: 15.5px;
        font-weight: 600;
        letter-spacing: -0.015em;
        color: #fafafa;
        margin: 16px 0 8px;
    }

    html[data-luminol-mode='light'] && p.luminol-md-heading {
        color: #0f172a;
    }

    ul,
    ol {
        margin: 6px 0 12px;
        padding-left: 20px;
    }

    li {
        margin: 4px 0;
    }

    strong {
        color: #ffffff;
        font-weight: 600;
    }

    html[data-luminol-mode='light'] && strong {
        color: #0f172a;
    }

    code.luminol-inline-code {
        padding: 2px 6px;
        border-radius: 5px;
        background: rgba(255, 255, 255, 0.08);
        color: #f4f4f5;
        font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);
        font-size: calc(var(--luminol-code-font-size, 13px) - 0.5px);
    }

    html[data-luminol-mode='light'] && code.luminol-inline-code {
        background: rgba(15, 23, 42, 0.07);
        color: #0f172a;
    }
`;

const ThinkingShimmer = styled.span`
    display: inline-block;
    font-size: 13.5px;
    font-weight: 500;
    letter-spacing: -0.005em;
    background: linear-gradient(
        90deg,
        rgba(161, 161, 170, 0.45) 0%,
        rgba(244, 244, 245, 0.95) 50%,
        rgba(161, 161, 170, 0.45) 100%
    );
    background-size: 220% 100%;
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    animation: ${thinkingShimmerSweep} 1.6s linear infinite;
    user-select: none;

    html[data-luminol-mode='light'] && {
        background: linear-gradient(
            90deg,
            rgba(100, 116, 139, 0.45) 0%,
            rgba(15, 23, 42, 0.92) 50%,
            rgba(100, 116, 139, 0.45) 100%
        );
        background-size: 220% 100%;
        -webkit-background-clip: text;
        background-clip: text;
        color: transparent;
    }
`;

const ExchangeFooter = styled.div`
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: 12px;
    margin-left: -6px;
`;

const InlineActionBtn = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 26px;
    padding: 0 7px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: rgba(161, 161, 170, 0.72);
    font-family: inherit;
    font-size: 11.5px;
    font-weight: 500;
    cursor: pointer;
    transition: color 140ms ease, background-color 140ms ease;

    &:hover:not(:disabled) {
        color: #f4f4f5;
        background: rgba(255, 255, 255, 0.07);
    }

    &:disabled {
        opacity: 0.35;
        cursor: not-allowed;
    }

    html[data-luminol-mode='light'] && {
        color: rgba(100, 116, 139, 0.82);
    }

    html[data-luminol-mode='light'] &&:hover:not(:disabled) {
        color: #0f172a;
        background: rgba(15, 23, 42, 0.06);
    }
`;

const CodeBlockWrap = styled.div`
    margin: 12px 0;
    border-radius: 11px;
    background: rgba(12, 12, 15, 0.88);
    border: 1px solid rgba(255, 255, 255, 0.08);
    overflow: hidden;

    html[data-luminol-mode='oled'] && {
        background: #070709;
        border-color: rgba(255, 255, 255, 0.09);
    }

    html[data-luminol-mode='light'] && {
        background: #f1f5f9;
        border-color: rgba(15, 23, 42, 0.09);
    }
`;

const CodeBlockHeader = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px 12px;
    background: rgba(255, 255, 255, 0.03);
    border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    font-size: 11px;
    color: #8f8f96;
    font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);

    html[data-luminol-mode='light'] && {
        background: rgba(15, 23, 42, 0.035);
        border-bottom-color: rgba(15, 23, 42, 0.07);
        color: #64748b;
    }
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

    html[data-luminol-mode='light'] && {
        color: #64748b;
    }

    html[data-luminol-mode='light'] &&:hover {
        color: #0f172a;
        background: rgba(15, 23, 42, 0.08);
    }
`;

const CodePre = styled.pre`
    margin: 0;
    padding: 11px 13px;
    overflow-x: auto;
    font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);
    font-size: calc(var(--luminol-code-font-size, 13px) - 0.5px);
    line-height: 1.55;
    color: #e4e4e7;
    scrollbar-width: thin;

    html[data-luminol-mode='light'] && {
        color: #1e293b;
    }
`;

const ErrorBanner = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 9px 12px;
    border-radius: 10px;
    background: rgba(244, 63, 94, 0.12);
    color: #fda4af;
    font-size: 13px;

    html[data-luminol-mode='light'] && {
        background: rgba(244, 63, 94, 0.1);
        color: #be123c;
    }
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

    html[data-luminol-mode='light'] && {
        background: rgba(15, 23, 42, 0.08);
        color: #0f172a;
    }

    html[data-luminol-mode='light'] &&:hover {
        background: rgba(15, 23, 42, 0.14);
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

    html[data-luminol-mode='light'] && {
        background: ${(p) => (p.$optimize ? (p.$focused || p.$streaming ? '#94a3b8' : '#cbd5e1') : '#e2e8f0')};
        box-shadow: ${(p) => (p.$optimize ? '0 10px 26px rgba(15, 23, 42, 0.12)' : '0 18px 44px rgba(15, 23, 42, 0.16)')};
    }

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

    html[data-luminol-mode='oled'] && {
        background: #000000;
    }

    html[data-luminol-mode='light'] && {
        background: #ffffff;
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

    html[data-luminol-mode='light'] && {
        color: ${(p) => (p.$active ? '#6366f1' : '#64748b')};
    }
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

    html[data-luminol-mode='light'] && {
        color: #0f172a;
    }

    html[data-luminol-mode='light'] &&::placeholder {
        color: #94a3b8;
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

    html[data-luminol-mode='light'] && {
        background: ${(p) => (p.$stop ? '#0f172a' : p.$active ? '#0f172a' : '#f1f5f9')};
        color: ${(p) => (p.$stop ? '#ffffff' : p.$active ? '#ffffff' : '#94a3b8')};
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

    html[data-luminol-mode='light'] && {
        color: rgba(15, 23, 42, 0.48);
    }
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
                    <p key={`h-${keyIdx++}`} className={'luminol-md-heading'}>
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

interface ExchangeItem {
    id: string;
    user?: ChatTurn;
    assistant?: ChatTurn;
}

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
    const [copiedTurnId, setCopiedTurnId] = useState<string | null>(null);

    const dockRef = useRef<HTMLDivElement | null>(null);
    const viewportRef = useRef<HTMLDivElement | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement | null>(null);
    const scrollRef = useRef<HTMLDivElement | null>(null);
    const focusedRef = useRef(false);
    const stickToBottomRef = useRef(true);
    const abortRef = useRef<AbortController | null>(null);
    const copyTimerRef = useRef<number | null>(null);
    const lastOutsideTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

    const exchanges = useMemo<ExchangeItem[]>(() => {
        const grouped: ExchangeItem[] = [];
        for (let i = 0; i < turns.length; i++) {
            const curr = turns[i];
            if (curr.role === 'user') {
                const next = turns[i + 1];
                if (next && next.role === 'assistant') {
                    grouped.push({ id: curr.id, user: curr, assistant: next });
                    i++;
                } else {
                    grouped.push({ id: curr.id, user: curr });
                }
            } else {
                grouped.push({ id: curr.id, assistant: curr });
            }
        }
        return grouped;
    }, [turns]);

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

    const hasConversation = turns.length > 0;

    useEffect(() => {
        if (!mounted || typeof window === 'undefined') return;

        const vv = window.visualViewport;

        const updateViewport = () => {
            const dockEl = dockRef.current;
            const vpEl = viewportRef.current;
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

            if (vpEl) {
                vpEl.style.setProperty('--ai-vv-top', `${Math.round(vvOffsetTop)}px`);
                vpEl.style.setProperty('--ai-vv-height', `${Math.round(vvHeight)}px`);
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
    }, [mounted, hasConversation]);

    useEffect(() => {
        if (!open || typeof window === 'undefined') return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' && !e.defaultPrevented) {
                onRequestClose();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onRequestClose]);

    useEffect(() => {
        return () => {
            abortRef.current?.abort();
            if (copyTimerRef.current) {
                window.clearTimeout(copyTimerRef.current);
            }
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

    const handleCopyTurn = (turnId: string, text: string) => {
        if (!navigator.clipboard || !text) return;
        navigator.clipboard.writeText(text).then(() => {
            setCopiedTurnId(turnId);
            if (copyTimerRef.current) {
                window.clearTimeout(copyTimerRef.current);
            }
            copyTimerRef.current = window.setTimeout(() => {
                setCopiedTurnId((prev) => (prev === turnId ? null : prev));
            }, 1600);
        });
    };

    if (!mounted || typeof document === 'undefined') {
        return null;
    }

    const canSend = prompt.trim().length > 0 && !streaming;
    const energetic = streaming || focused || prompt.trim().length > 0;

    return createPortal(
        <>
            <OutsideShield $interactive={open} onClick={handleOutsideShieldClick} aria-hidden={'true'} />
            <ConversationBackdrop
                $visible={entered && hasConversation}
                $optimize={isOptimize}
                aria-hidden={'true'}
            />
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
            {hasConversation && (
                <ConversationViewport ref={viewportRef} $visible={entered}>
                    <TopFloatingBar>
                        <TopFloatingInner>
                            <TopStageLabel>
                                {streaming && <LiveStatusDot aria-hidden={'true'} />}
                                <span>{streaming ? 'Luminol AI · Đang trả lời' : 'Luminol AI'}</span>
                            </TopStageLabel>
                            <TopActionsGroup $interactive={open}>
                                <TopGhostPill
                                    type={'button'}
                                    disabled={streaming}
                                    onClick={handleClear}
                                    title={'Đoạn hội thoại mới'}
                                >
                                    <LuminolIcon icon={Plus} size={13} reducedMotion={'always'} />
                                    <span>Mới</span>
                                </TopGhostPill>
                                <TopGhostPill
                                    type={'button'}
                                    $iconOnly={true}
                                    onClick={onRequestClose}
                                    aria-label={'Đóng Luminol AI'}
                                    title={'Đóng (Esc)'}
                                >
                                    <LuminolIcon icon={X} size={14} reducedMotion={'always'} />
                                </TopGhostPill>
                            </TopActionsGroup>
                        </TopFloatingInner>
                    </TopFloatingBar>
                    <StreamScrollArea
                        ref={scrollRef}
                        $interactive={open}
                        $keyboardOpen={keyboardOpen}
                        onScroll={handleScroll}
                        onClick={handleOutsideShieldClick}
                    >
                        <ExchangeColumn>
                            {exchanges.map((ex, idx) => {
                                const aTurn = ex.assistant;
                                const isLast = idx === exchanges.length - 1;
                                const isActiveStream = streaming && isLast;

                                return (
                                    <ExchangeBlock key={ex.id} onClick={(e) => e.stopPropagation()}>
                                        {ex.user && <UserPromptHeading>{ex.user.content}</UserPromptHeading>}
                                        {aTurn && (
                                            <AssistantProse>
                                                {aTurn.content ? (
                                                    renderAssistantMarkdown(aTurn.content)
                                                ) : aTurn.error ? null : (
                                                    <ThinkingShimmer aria-label={'Đang trả lời'}>
                                                        Đang suy nghĩ…
                                                    </ThinkingShimmer>
                                                )}
                                                {aTurn.error && (
                                                    <ErrorBanner>
                                                        <span>{aTurn.error}</span>
                                                        <RetryButton
                                                            type={'button'}
                                                            onClick={() => handleRetry(aTurn.id)}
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
                                                {aTurn.content && !aTurn.error && !isActiveStream && (
                                                    <ExchangeFooter>
                                                        <InlineActionBtn
                                                            type={'button'}
                                                            onClick={() => handleCopyTurn(aTurn.id, aTurn.content)}
                                                        >
                                                            <LuminolIcon
                                                                icon={copiedTurnId === aTurn.id ? Check : Copy}
                                                                size={12}
                                                                reducedMotion={'always'}
                                                            />
                                                            <span>
                                                                {copiedTurnId === aTurn.id ? 'Đã chép' : 'Sao chép'}
                                                            </span>
                                                        </InlineActionBtn>
                                                        <InlineActionBtn
                                                            type={'button'}
                                                            disabled={streaming}
                                                            onClick={() => handleRetry(aTurn.id)}
                                                        >
                                                            <LuminolIcon
                                                                icon={RotateCcw}
                                                                size={12}
                                                                reducedMotion={'always'}
                                                            />
                                                            <span>Tạo lại</span>
                                                        </InlineActionBtn>
                                                    </ExchangeFooter>
                                                )}
                                            </AssistantProse>
                                        )}
                                    </ExchangeBlock>
                                );
                            })}
                        </ExchangeColumn>
                    </StreamScrollArea>
                </ConversationViewport>
            )}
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
                    {!keyboardOpen && !hasConversation && (
                        <DismissHint>Chạm đúp ra ngoài (0.8s) để thoát</DismissHint>
                    )}
                </DockStageAnim>
            </DockPositioner>
        </>,
        document.body
    );
};

export default LuminolAssistant;
