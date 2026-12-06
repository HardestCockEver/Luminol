import React from 'react';
import { Link } from 'react-router-dom';
import styled, { keyframes } from 'styled-components/macro';
import { AlertTriangle, ArrowLeft, Compass, RefreshCw } from 'lucide';
import PageContentBlock from '@/components/elements/PageContentBlock';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

interface BaseProps {
    title: string;
    image?: string;
    message: string;
    tone?: 'neutral' | 'warning' | 'danger';
    onRetry?: () => void;
    onBack?: () => void;
}

interface PropsWithRetry extends BaseProps {
    onRetry?: () => void;
    onBack?: never;
}

interface PropsWithBack extends BaseProps {
    onBack?: () => void;
    onRetry?: never;
}

export type ScreenBlockProps = PropsWithBack | PropsWithRetry;

const cardArrive = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 8px, 0) scale(0.98);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const Stage = styled.div`
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: min(62vh, 520px);
    padding: 24px 8px;
    font-family: var(--luminol-ui-font, 'Inter Variable', Inter, system-ui, sans-serif);
`;

const Card = styled.section`
    width: min(440px, 100%);
    padding: 28px 24px 24px;
    border-radius: 14px;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    gap: 10px;
    animation: ${cardArrive} 240ms cubic-bezier(0.16, 1, 0.3, 1) both;

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }
`;

const IconBadge = styled.div<{ $tone: 'neutral' | 'warning' | 'danger' }>`
    width: 46px;
    height: 46px;
    border-radius: 12px;
    display: grid;
    place-items: center;
    margin-bottom: 4px;
    background: ${(p) =>
        p.$tone === 'danger'
            ? 'rgba(244, 63, 94, 0.13)'
            : p.$tone === 'warning'
            ? 'rgba(245, 158, 11, 0.13)'
            : 'rgba(51, 153, 255, 0.13)'};
    color: ${(p) => (p.$tone === 'danger' ? '#f43f5e' : p.$tone === 'warning' ? '#f59e0b' : '#3399ff')};
`;

const Title = styled.h2`
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    line-height: 24px;
    letter-spacing: -0.02em;
    color: var(--luminol-text, #f0f0f0);
`;

const Message = styled.p`
    margin: 0;
    max-width: 340px;
    font-size: 13px;
    line-height: 19px;
    color: var(--luminol-text-secondary, #a8a8a8);
`;

const ActionsRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-top: 8px;
`;

const ActionBtn = styled.button`
    appearance: none;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 34px;
    padding: 0 13px;
    border-radius: 8px;
    border: 1px solid var(--luminol-border-subtle, #2e2e2e);
    background: var(--luminol-hover, #262626);
    color: var(--luminol-text, #f0f0f0);
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 500;
    cursor: pointer;
    text-decoration: none;
    transition: background-color 140ms ease, border-color 140ms ease, transform 120ms ease;

    &:hover {
        background: var(--luminol-border-subtle, #303030);
        border-color: var(--luminol-border, #3a3a3a);
    }

    &:active {
        transform: scale(0.97);
    }
`;

const HomeLink = styled(Link)`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 34px;
    padding: 0 13px;
    border-radius: 8px;
    border: 1px solid var(--luminol-border-subtle, #2e2e2e);
    background: var(--luminol-hover, #262626);
    color: var(--luminol-text, #f0f0f0);
    font-family: inherit;
    font-size: 12.5px;
    font-weight: 500;
    text-decoration: none;
    transition: background-color 140ms ease, border-color 140ms ease;

    &:hover {
        background: var(--luminol-border-subtle, #303030);
        color: var(--luminol-text, #ffffff);
    }
`;

const ScreenBlock = ({ title, message, tone = 'neutral', onBack, onRetry }: ScreenBlockProps) => {
    const isNotFound = title === '404' || title.toLowerCase().includes('not found');
    const resolvedTone = isNotFound ? 'neutral' : tone;

    return (
        <PageContentBlock>
            <Stage>
                <Card>
                    <IconBadge $tone={resolvedTone} aria-hidden={'true'}>
                        <LuminolIcon
                            icon={isNotFound ? Compass : AlertTriangle}
                            size={22}
                            reducedMotion={'always'}
                        />
                    </IconBadge>
                    <Title>{title}</Title>
                    <Message>{message}</Message>
                    <ActionsRow>
                        {typeof onRetry === 'function' && (
                            <ActionBtn type={'button'} onClick={onRetry} data-luminol-ripple='false'>
                                <LuminolIcon icon={RefreshCw} size={14} reducedMotion={'always'} />
                                <span>Try again</span>
                            </ActionBtn>
                        )}
                        {typeof onBack === 'function' ? (
                            <ActionBtn type={'button'} onClick={onBack} data-luminol-ripple='false'>
                                <LuminolIcon icon={ArrowLeft} size={14} reducedMotion={'always'} />
                                <span>Go back</span>
                            </ActionBtn>
                        ) : (
                            <HomeLink to={'/'}>
                                <LuminolIcon icon={ArrowLeft} size={14} reducedMotion={'always'} />
                                <span>Back to Dashboard</span>
                            </HomeLink>
                        )}
                    </ActionsRow>
                </Card>
            </Stage>
        </PageContentBlock>
    );
};

type ServerErrorProps = (Omit<PropsWithBack, 'image' | 'title'> | Omit<PropsWithRetry, 'image' | 'title'>) & {
    title?: string;
};

const ServerError = ({ title, ...props }: ServerErrorProps) => (
    <ScreenBlock title={title || 'Something went wrong'} tone={'danger'} {...props} />
);

const NotFound = ({ title, message, onBack }: Partial<Pick<ScreenBlockProps, 'title' | 'message' | 'onBack'>>) => (
    <ScreenBlock
        title={title || '404 — Page Not Found'}
        tone={'neutral'}
        message={message || 'The requested resource could not be found.'}
        onBack={onBack}
    />
);

export { ServerError, NotFound };
export default ScreenBlock;
