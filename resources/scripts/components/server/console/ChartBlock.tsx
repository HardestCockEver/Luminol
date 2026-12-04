import React from 'react';
import styled from 'styled-components/macro';

interface ChartBlockProps {
    title: string;
    icon?: React.ReactNode;
    legend?: React.ReactNode;
    children: React.ReactNode;
}

const Card = styled.div`
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 12px 14px 10px;
    border-radius: 11px;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    min-width: 0;
    transition: border-color 150ms ease;

    &:hover {
        border-color: var(--luminol-border, #383838);
    }
`;

const Header = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
`;

const TitleWrap = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 7px;
    color: var(--luminol-text-secondary, #a3a3a3);
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;

    svg {
        color: var(--luminol-text-muted, #828282);
        flex: none;
    }
`;

const LegendSlot = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 11.5px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    color: var(--luminol-text, #ededed);
`;

const CanvasWrap = styled.div`
    position: relative;
    z-index: 1;
    width: 100%;
`;

export default ({ title, icon, legend, children }: ChartBlockProps) => (
    <Card>
        <Header>
            <TitleWrap>
                {icon}
                <span>{title}</span>
            </TitleWrap>
            {legend && <LegendSlot>{legend}</LegendSlot>}
        </Header>
        <CanvasWrap>{children}</CanvasWrap>
    </Card>
);
