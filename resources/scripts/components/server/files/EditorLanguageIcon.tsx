import React from 'react';
import styled from 'styled-components/macro';

const Badge = styled.span<{ $bg: string; $fg?: string }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 17px;
    height: 17px;
    flex: none;
    border-radius: 4px;
    background: ${(props) => props.$bg};
    color: ${(props) => props.$fg || '#ffffff'};
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-size: 8.5px;
    font-weight: 700;
    line-height: 1;
    letter-spacing: -0.03em;
    user-select: none;

    svg {
        width: 12px;
        height: 12px;
        display: block;
    }
`;

const DbIcon: React.FC<{ color: string }> = ({ color }) => (
    <Badge $bg={'rgba(255, 255, 255, 0.06)'} $fg={color}>
        <svg viewBox={'0 0 16 16'} fill={'none'}>
            <ellipse cx={'8'} cy={'3.6'} rx={'4.8'} ry={'1.9'} stroke={'currentColor'} strokeWidth={'1.4'} />
            <path
                d={'M3.2 3.6v8.8c0 1.05 2.15 1.9 4.8 1.9s4.8-.85 4.8-1.9V3.6'}
                stroke={'currentColor'}
                strokeWidth={'1.4'}
            />
            <path d={'M3.2 8c0 1.05 2.15 1.9 4.8 1.9s4.8-.85 4.8-1.9'} stroke={'currentColor'} strokeWidth={'1.4'} />
        </svg>
    </Badge>
);

const EditorLanguageIcon: React.FC<{ mime: string; name: string }> = ({ mime, name }) => {
    const key = name.toLowerCase();

    if (key === 'javascript') {
        return (
            <Badge $bg={'#f7df1e'} $fg={'#141414'}>
                JS
            </Badge>
        );
    }
    if (key === 'typescript') {
        return (
            <Badge $bg={'#3178c6'} $fg={'#ffffff'}>
                TS
            </Badge>
        );
    }
    if (key === 'json') {
        return (
            <Badge $bg={'rgba(251, 191, 36, 0.16)'} $fg={'#fbbf24'}>
                {'{}'}
            </Badge>
        );
    }
    if (key === 'yaml') {
        return (
            <Badge $bg={'rgba(244, 63, 94, 0.18)'} $fg={'#fb7185'}>
                YML
            </Badge>
        );
    }
    if (key === 'toml') {
        return (
            <Badge $bg={'rgba(163, 230, 53, 0.16)'} $fg={'#a3e635'}>
                [T]
            </Badge>
        );
    }
    if (key === 'properties') {
        return (
            <Badge $bg={'rgba(167, 139, 250, 0.16)'} $fg={'#c4b5fd'}>
                <svg viewBox={'0 0 16 16'} fill={'none'}>
                    <path
                        d={'M2.5 4.5h11M2.5 8h11M2.5 11.5h11'}
                        stroke={'currentColor'}
                        strokeWidth={'1.4'}
                        strokeLinecap={'round'}
                    />
                    <circle cx={'5.5'} cy={'4.5'} r={'1.5'} fill={'currentColor'} />
                    <circle cx={'10.5'} cy={'8'} r={'1.5'} fill={'currentColor'} />
                    <circle cx={'6.5'} cy={'11.5'} r={'1.5'} fill={'currentColor'} />
                </svg>
            </Badge>
        );
    }
    if (key === 'html') {
        return (
            <Badge $bg={'#e34f26'} $fg={'#ffffff'}>
                {'<>'}
            </Badge>
        );
    }
    if (key === 'xml') {
        return (
            <Badge $bg={'rgba(251, 146, 60, 0.18)'} $fg={'#fb923c'}>
                {'</>'}
            </Badge>
        );
    }
    if (key === 'css') {
        return (
            <Badge $bg={'#264de4'} $fg={'#ffffff'}>
                #
            </Badge>
        );
    }
    if (key === 'scss' || key === 'sass') {
        return (
            <Badge $bg={'rgba(236, 72, 153, 0.2)'} $fg={'#f472b6'}>
                S
            </Badge>
        );
    }
    if (key === 'php') {
        return (
            <Badge $bg={'#777bb3'} $fg={'#ffffff'}>
                php
            </Badge>
        );
    }
    if (key === 'python') {
        return (
            <Badge $bg={'rgba(56, 189, 248, 0.16)'}>
                <svg viewBox={'0 0 16 16'} fill={'none'}>
                    <path
                        d={
                            'M7.8 2C5.4 2 5 3 5 4.3V6h3v.6H4.2C2.9 6.6 2 7.5 2 9.2c0 1.7.9 2.6 2.2 2.6h1.3v-1.7c0-1.2.9-2.1 2.1-2.1h3c.9 0 1.6-.7 1.6-1.6V4.3C12.2 2.9 10.4 2 7.8 2Z'
                        }
                        fill={'#38bdf8'}
                    />
                    <path
                        d={
                            'M8.2 14c2.4 0 2.8-1 2.8-2.3V10H8v-.6h3.8c1.3 0 2.2-.9 2.2-2.6 0-1.7-.9-2.6-2.2-2.6h-1.3v1.7c0 1.2-.9 2.1-2.1 2.1h-3c-.9 0-1.6.7-1.6 1.6v2.1C3.8 13.1 5.6 14 8.2 14Z'
                        }
                        fill={'#facc15'}
                    />
                </svg>
            </Badge>
        );
    }
    if (key === 'shell') {
        return (
            <Badge $bg={'rgba(74, 222, 128, 0.16)'} $fg={'#4ade80'}>
                $_
            </Badge>
        );
    }
    if (key === 'dockerfile') {
        return (
            <Badge $bg={'rgba(14, 165, 233, 0.18)'} $fg={'#38bdf8'}>
                <svg viewBox={'0 0 16 16'} fill={'currentColor'}>
                    <rect x={'3'} y={'6'} width={'2'} height={'1.8'} rx={'0.3'} />
                    <rect x={'5.5'} y={'6'} width={'2'} height={'1.8'} rx={'0.3'} />
                    <rect x={'8'} y={'6'} width={'2'} height={'1.8'} rx={'0.3'} />
                    <rect x={'5.5'} y={'3.8'} width={'2'} height={'1.8'} rx={'0.3'} />
                    <rect x={'8'} y={'3.8'} width={'2'} height={'1.8'} rx={'0.3'} />
                    <path
                        d={
                            'M1.8 8.5h9.8c.7 0 1.3-.3 1.8-.9.5.4.8 1 .7 1.7-.2.9-1 1.4-1.8 1.4-.5 1.8-2.1 3-4.8 3-3.1 0-5.3-1.6-5.7-5.2Z'
                        }
                    />
                </svg>
            </Badge>
        );
    }
    if (key === 'vue') {
        return (
            <Badge $bg={'rgba(66, 184, 131, 0.16)'}>
                <svg viewBox={'0 0 16 16'} fill={'none'}>
                    <path d={'M1.8 3h2.6L8 9.2 11.6 3h2.6L8 13.6 1.8 3Z'} fill={'#42b883'} />
                    <path d={'M4.4 3h2.1L8 5.6 9.5 3h2.1L8 9.3 4.4 3Z'} fill={'#35495e'} />
                </svg>
            </Badge>
        );
    }
    if (key === 'lua') {
        return (
            <Badge $bg={'rgba(59, 130, 246, 0.18)'} $fg={'#60a5fa'}>
                <svg viewBox={'0 0 16 16'} fill={'currentColor'}>
                    <circle cx={'7.5'} cy={'8.8'} r={'4.5'} />
                    <circle cx={'9.2'} cy={'7.2'} r={'1.3'} fill={'#1c1c1c'} />
                    <circle cx={'12.6'} cy={'3.4'} r={'1.5'} />
                </svg>
            </Badge>
        );
    }
    if (key === 'golang') {
        return (
            <Badge $bg={'#00add8'} $fg={'#0a0a0a'}>
                GO
            </Badge>
        );
    }
    if (key === 'rust') {
        return (
            <Badge $bg={'rgba(251, 146, 60, 0.2)'} $fg={'#fb923c'}>
                RS
            </Badge>
        );
    }
    if (key === 'ruby') {
        return (
            <Badge $bg={'rgba(244, 63, 94, 0.18)'} $fg={'#fb7185'}>
                <svg viewBox={'0 0 16 16'} fill={'currentColor'}>
                    <path d={'M4.5 2.8h7l2.7 3.4L8 13.5 1.8 6.2l2.7-3.4Z'} />
                </svg>
            </Badge>
        );
    }
    if (key === 'c') {
        return (
            <Badge $bg={'#3b82f6'} $fg={'#ffffff'}>
                C
            </Badge>
        );
    }
    if (key === 'c++') {
        return (
            <Badge $bg={'#2563eb'} $fg={'#ffffff'}>
                C+
            </Badge>
        );
    }
    if (key === 'c#') {
        return (
            <Badge $bg={'#9333ea'} $fg={'#ffffff'}>
                C#
            </Badge>
        );
    }
    if (key === 'markdown' || key === 'git markdown') {
        return (
            <Badge $bg={'rgba(148, 163, 184, 0.18)'} $fg={'#cbd5e1'}>
                MD
            </Badge>
        );
    }
    if (key === 'nginx') {
        return (
            <Badge $bg={'rgba(34, 197, 94, 0.18)'} $fg={'#4ade80'}>
                N
            </Badge>
        );
    }
    if (key === 'diff') {
        return (
            <Badge $bg={'rgba(74, 222, 128, 0.16)'} $fg={'#4ade80'}>
                ±
            </Badge>
        );
    }
    if (key === 'http') {
        return (
            <Badge $bg={'rgba(56, 189, 248, 0.16)'} $fg={'#38bdf8'}>
                <svg viewBox={'0 0 16 16'} fill={'none'}>
                    <circle cx={'8'} cy={'8'} r={'5.5'} stroke={'currentColor'} strokeWidth={'1.35'} />
                    <path
                        d={'M2.7 8h10.6M8 2.5c1.7 1.6 1.7 9.4 0 11M8 2.5c-1.7 1.6-1.7 9.4 0 11'}
                        stroke={'currentColor'}
                        strokeWidth={'1.2'}
                    />
                </svg>
            </Badge>
        );
    }
    if (key === 'pug') {
        return (
            <Badge $bg={'rgba(217, 119, 6, 0.2)'} $fg={'#fbbf24'}>
                P
            </Badge>
        );
    }
    if (mime.includes('sql') || key.includes('sql') || key === 'mariadb' || key === 'cql') {
        const dbColor =
            key === 'postgresql'
                ? '#38bdf8'
                : key === 'mysql'
                ? '#f59e0b'
                : key === 'mariadb'
                ? '#c084fc'
                : key === 'ms sql'
                ? '#f87171'
                : '#22d3ee';
        return <DbIcon color={dbColor} />;
    }

    return (
        <Badge $bg={'rgba(163, 163, 163, 0.14)'} $fg={'#a3a3a3'}>
            <svg viewBox={'0 0 16 16'} fill={'none'}>
                <path
                    d={'M4 2.5h5.5L12.5 5.5v8H4v-11Z'}
                    stroke={'currentColor'}
                    strokeWidth={'1.35'}
                    strokeLinejoin={'round'}
                />
                <path d={'M6 8h4M6 10.5h4'} stroke={'currentColor'} strokeWidth={'1.3'} strokeLinecap={'round'} />
            </svg>
        </Badge>
    );
};

export default EditorLanguageIcon;
