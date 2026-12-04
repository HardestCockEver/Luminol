import styled from 'styled-components/macro';
import tw from 'twin.macro';

export default styled.div<{ $hoverable?: boolean }>`
    ${tw`flex no-underline text-neutral-200 items-center p-4 transition-colors duration-150 overflow-hidden`};
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    border-radius: 8px;

    ${(props) =>
        props.$hoverable !== false &&
        `
        &:hover {
            border-color: var(--luminol-border, #3a3a3a);
        }
    `};

    & .icon {
        width: 2.5rem;
        height: 2.5rem;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 6px;
        background: var(--luminol-hover, #242424);
        color: var(--luminol-text-secondary, #a3a3a3);
    }
`;
