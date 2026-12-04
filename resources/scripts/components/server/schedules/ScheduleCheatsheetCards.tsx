import React from 'react';
import styled from 'styled-components/macro';

const Grid = styled.div`
    display: grid;
    grid-template-columns: 1fr;
    gap: 10px;
    margin-top: 12px;

    @media (min-width: 640px) {
        grid-template-columns: 1fr 1fr;
    }
`;

const Panel = styled.div`
    background: var(--luminol-surface, #141414);
    border: 1px solid var(--luminol-border-subtle, transparent);
    border-radius: 8px;
    overflow: hidden;
`;

const PanelHeader = styled.div`
    padding: 8px 12px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--luminol-text-muted, #9ca3af);
    background: var(--luminol-hover, #202020);
    border-bottom: 1px solid var(--luminol-border-subtle, transparent);
`;

const Row = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 7px 12px;
    font-size: 12px;
    line-height: 16px;
    border-bottom: 1px solid var(--luminol-border-subtle, #1e1e1e);

    &:last-child {
        border-bottom: 0;
    }
`;

const Expr = styled.code`
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    color: var(--luminol-text, #f0f0f0);
    background: var(--luminol-hover, #202020);
    padding: 1px 6px;
    border-radius: 4px;
    font-size: 11.5px;
`;

const Desc = styled.span`
    color: var(--luminol-text-muted, #9ca3af);
    text-align: right;
`;

export default () => (
    <Grid>
        <Panel>
            <PanelHeader>Examples</PanelHeader>
            <Row>
                <Expr>*/5 * * * *</Expr>
                <Desc>every 5 minutes</Desc>
            </Row>
            <Row>
                <Expr>0 */1 * * *</Expr>
                <Desc>every hour</Desc>
            </Row>
            <Row>
                <Expr>0 */6 * * *</Expr>
                <Desc>every 6 hours</Desc>
            </Row>
            <Row>
                <Expr>0 0 * * *</Expr>
                <Desc>once a day (00:00)</Desc>
            </Row>
            <Row>
                <Expr>0 0 * * MON</Expr>
                <Desc>every Monday</Desc>
            </Row>
        </Panel>
        <Panel>
            <PanelHeader>Syntax Operators</PanelHeader>
            <Row>
                <Expr>*</Expr>
                <Desc>any value</Desc>
            </Row>
            <Row>
                <Expr>,</Expr>
                <Desc>value list (e.g. 1,15)</Desc>
            </Row>
            <Row>
                <Expr>-</Expr>
                <Desc>range (e.g. 8-12)</Desc>
            </Row>
            <Row>
                <Expr>/</Expr>
                <Desc>step interval (e.g. */5)</Desc>
            </Row>
        </Panel>
    </Grid>
);
