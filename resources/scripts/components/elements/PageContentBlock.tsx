import React, { useEffect, useRef } from 'react';
import ContentContainer from '@/components/elements/ContentContainer';
import { CSSTransition } from 'react-transition-group';
import tw from 'twin.macro';
import FlashMessageRender from '@/components/FlashMessageRender';

export interface PageContentBlockProps {
    title?: string;
    className?: string;
    showFlashKey?: string;
    fullHeight?: boolean;
}

const PageContentBlock: React.FC<PageContentBlockProps> = ({
    title,
    showFlashKey,
    className,
    fullHeight,
    children,
}) => {
    const nodeRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (title) {
            document.title = title;
        }
    }, [title]);

    return (
        <CSSTransition nodeRef={nodeRef} timeout={150} classNames={'fade'} appear in>
            <div
                ref={nodeRef}
                style={
                    fullHeight
                        ? {
                              minHeight: 'calc(100vh - 3.25rem)',
                              display: 'flex',
                              flexDirection: 'column',
                          }
                        : undefined
                }
            >
                <div style={fullHeight ? { flex: '0 0 auto' } : undefined}>
                    <ContentContainer css={tw`my-4 sm:my-6`} className={className}>
                        {showFlashKey && <FlashMessageRender byKey={showFlashKey} css={tw`mb-4`} />}
                        {children}
                    </ContentContainer>
                </div>
                {fullHeight && (
                    <div
                        data-dashboard-empty-below={'true'}
                        style={{
                            flex: '1 1 auto',
                            minHeight: 'clamp(110px, 20vh, 240px)',
                            userSelect: 'none',
                        }}
                    />
                )}
                <div style={fullHeight ? { flex: '0 0 auto' } : undefined}>
                    <ContentContainer css={tw`mb-4`}>
                        <p
                            css={tw`text-center text-xs select-none`}
                            style={{
                                color: 'var(--luminol-text-muted, #949494)',
                                fontFamily: "'Geist Variable', Geist, system-ui, sans-serif",
                                letterSpacing: '-0.01em',
                            }}
                        >
                            Luminol{' '}
                            <span style={{ color: 'var(--luminol-text, #ffffff)', fontWeight: 500 }}>(Preview)</span>
                        </p>
                    </ContentContainer>
                </div>
            </div>
        </CSSTransition>
    );
};

export default PageContentBlock;
