import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import type { Location } from 'history';
import styled, { css, keyframes } from 'styled-components/macro';

export const ACCOUNT_SLIDE_MS = 420;

const ACCOUNT_TAB_ORDER = ['/account', '/account/preferences', '/account/api', '/account/ssh', '/account/activity'];

const normalizePath = (rawPath: string): string => rawPath.replace(/\/+$/, '') || '/';

const resolveTabRank = (rawPath: string): number => {
    const normalized = normalizePath(rawPath);
    const exactIdx = ACCOUNT_TAB_ORDER.indexOf(normalized);
    if (exactIdx >= 0) return exactIdx;
    const prefixIdx = ACCOUNT_TAB_ORDER.findIndex((p) => p !== '/account' && normalized.startsWith(`${p}/`));
    return prefixIdx >= 0 ? prefixIdx : 0;
};

const slideOutLeft = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0%, 0, 0);
    }
    to {
        opacity: 0.4;
        transform: translate3d(-102%, 0, 0);
    }
`;

const slideOutRight = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0%, 0, 0);
    }
    to {
        opacity: 0.4;
        transform: translate3d(102%, 0, 0);
    }
`;

const slideInFromRight = keyframes`
    from {
        opacity: 0.65;
        transform: translate3d(102%, 0, 0);
    }
    to {
        opacity: 1;
        transform: translate3d(0%, 0, 0);
    }
`;

const slideInFromLeft = keyframes`
    from {
        opacity: 0.65;
        transform: translate3d(-102%, 0, 0);
    }
    to {
        opacity: 1;
        transform: translate3d(0%, 0, 0);
    }
`;

const initialArrive = keyframes`
    from {
        opacity: 0;
        transform: scale3d(0.985, 0.985, 1);
    }
    to {
        opacity: 1;
        transform: scale3d(1, 1, 1);
    }
`;

interface NavigationMotion {
    pendingPath: string | null;
    navigate: (path: string) => void;
}

const MotionContext = createContext<NavigationMotion | null>(null);
export const useAccountNavigationMotion = () => useContext(MotionContext);

const SlideViewport = styled.div`
    position: relative;
    display: flow-root;
    width: 100%;
    overflow: hidden;
    overflow: clip;
`;

const OutgoingPane = styled.div<{ $dir: 1 | -1 }>`
    position: absolute;
    display: flow-root;
    top: 0;
    left: 0;
    right: 0;
    width: 100%;
    pointer-events: none;
    user-select: none;
    backface-visibility: hidden;
    will-change: transform, opacity;
    animation: ${(props) =>
        props.$dir > 0
            ? css`
                  ${slideOutLeft} ${ACCOUNT_SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1) forwards
              `
            : css`
                  ${slideOutRight} ${ACCOUNT_SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1) forwards
              `};

    @media (prefers-reduced-motion: reduce) {
        display: none;
        animation: none;
    }
`;

const IncomingPane = styled.div<{ $sliding: boolean; $arriving: boolean; $dir: 1 | -1 }>`
    position: relative;
    display: flow-root;
    width: 100%;
    backface-visibility: hidden;
    will-change: ${(props) => (props.$sliding || props.$arriving ? 'transform, opacity' : 'auto')};
    animation: ${(props) =>
        props.$sliding
            ? props.$dir > 0
                ? css`
                      ${slideInFromRight} ${ACCOUNT_SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1) both
                  `
                : css`
                      ${slideInFromLeft} ${ACCOUNT_SLIDE_MS}ms cubic-bezier(0.22, 1, 0.36, 1) both
                  `
            : props.$arriving
            ? css`
                  ${initialArrive} 280ms cubic-bezier(0.22, 1, 0.36, 1) both
              `
            : 'none'};

    @media (prefers-reduced-motion: reduce) {
        animation: none;
        transform: none;
    }
`;

interface AccountMotionSceneProps {
    renderScene: (sceneLocation: Location) => React.ReactNode;
}

export const AccountMotionScene: React.FC<AccountMotionSceneProps> = ({ renderScene }) => {
    const location = useLocation();
    const [, setTick] = useState(0);
    const [arriving, setArriving] = useState(true);

    const activeLocRef = useRef<Location>(location);
    const outgoingLocRef = useRef<Location | null>(null);
    const dirRef = useRef<1 | -1>(1);
    const animSeqRef = useRef(0);

    const prevNorm = normalizePath(activeLocRef.current.pathname);
    const nextNorm = normalizePath(location.pathname);

    if (nextNorm !== prevNorm) {
        const prevRank = resolveTabRank(prevNorm);
        const nextRank = resolveTabRank(nextNorm);
        dirRef.current = nextRank >= prevRank ? 1 : -1;
        outgoingLocRef.current = activeLocRef.current;
        activeLocRef.current = location;
        animSeqRef.current += 1;
    } else {
        activeLocRef.current = location;
    }

    const currentSeq = animSeqRef.current;
    const isSliding = outgoingLocRef.current !== null;

    useEffect(() => {
        const timer = window.setTimeout(() => setArriving(false), 300);
        return () => window.clearTimeout(timer);
    }, []);

    useEffect(() => {
        if (!outgoingLocRef.current) return undefined;

        const timer = window.setTimeout(() => {
            outgoingLocRef.current = null;
            setTick((n) => n + 1);
        }, ACCOUNT_SLIDE_MS + 16);

        return () => window.clearTimeout(timer);
    }, [currentSeq]);

    return (
        <SlideViewport data-account-scene>
            {outgoingLocRef.current && (
                <OutgoingPane key={`out-${currentSeq}`} $dir={dirRef.current} aria-hidden={'true'}>
                    {renderScene(outgoingLocRef.current)}
                </OutgoingPane>
            )}
            <IncomingPane
                key={normalizePath(activeLocRef.current.pathname)}
                data-account-enter
                $sliding={isSliding}
                $arriving={arriving && !isSliding}
                $dir={dirRef.current}
            >
                {renderScene(activeLocRef.current)}
            </IncomingPane>
        </SlideViewport>
    );
};

export const AccountNavigationMotion: React.FC = ({ children }) => {
    const history = useHistory();
    const { pathname } = useLocation();

    const navigate = useCallback(
        (path: string) => {
            const current = normalizePath(pathname);
            const target = normalizePath(path);
            if (target === current) return;
            history.push(path);
        },
        [history, pathname]
    );

    return <MotionContext.Provider value={{ pendingPath: null, navigate }}>{children}</MotionContext.Provider>;
};
