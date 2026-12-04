import React from 'react';
import { ServerContext } from '@/state/server';
import styled from 'styled-components/macro';

const CheckboxContainer = styled.span`
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    flex: none;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
`;

const HiddenCheckbox = styled.input`
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    opacity: 0;
    outline: none;
    box-shadow: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
`;

const VisualBox = styled.span<{ $checked?: boolean }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 18px;
    height: 18px;
    border-radius: 5px;
    background: ${(props) => (props.$checked ? 'var(--luminol-primary)' : 'var(--luminol-control, #161616)')};
    border: 1.5px solid ${(props) => (props.$checked ? 'var(--luminol-primary)' : 'var(--luminol-border, #404040)')};
    box-shadow: none;
    color: var(--luminol-on-primary, #06101f);
    pointer-events: none;
    transition: background-color 120ms ease, border-color 120ms ease, transform 120ms ease;

    svg {
        width: 12px;
        height: 12px;
        opacity: ${(props) => (props.$checked ? 1 : 0)};
        transform: ${(props) => (props.$checked ? 'scale(1)' : 'scale(0.6)')};
        transition: opacity 110ms ease, transform 110ms cubic-bezier(0.2, 0.9, 0.3, 1.1);
    }

    @media (hover: hover) and (pointer: fine) {
        ${HiddenCheckbox}:hover + & {
            border-color: ${(props) =>
                props.$checked ? 'var(--luminol-primary-hover)' : 'var(--luminol-text-muted, #666666)'};
            background: ${(props) =>
                props.$checked ? 'var(--luminol-primary-hover)' : 'var(--luminol-hover, #202020)'};
        }
    }

    ${HiddenCheckbox}:focus-visible + & {
        border-color: ${(props) => (props.$checked ? 'var(--luminol-primary-hover)' : '#5a5a5a')};
        box-shadow: none;
    }

    ${HiddenCheckbox}:active + & {
        transform: scale(0.92);
    }
`;

const RowCheckboxLabel = styled.label`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    padding: 8px 12px 8px 16px;
    position: absolute;
    left: 0;
    top: 50%;
    transform: translateY(-50%);
    z-index: 20;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
`;

interface CheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> {
    className?: string;
}

export const FileActionCheckbox = ({ className, checked, onClick, ...props }: CheckboxProps) => (
    <CheckboxContainer className={className}>
        <HiddenCheckbox
            {...props}
            type={'checkbox'}
            checked={checked}
            onClick={(e) => {
                onClick?.(e);
                if (e.detail > 0) {
                    e.currentTarget.blur();
                }
            }}
        />
        <VisualBox $checked={Boolean(checked)} aria-hidden={'true'}>
            <svg viewBox={'0 0 12 12'} fill={'none'}>
                <path
                    d={'M2.25 6.25L4.75 8.75L9.75 3.25'}
                    stroke={'currentColor'}
                    strokeWidth={'2'}
                    strokeLinecap={'round'}
                    strokeLinejoin={'round'}
                />
            </svg>
        </VisualBox>
    </CheckboxContainer>
);

export default ({ name }: { name: string }) => {
    const isChecked = ServerContext.useStoreState((state) => state.files.selectedFiles.indexOf(name) >= 0);
    const appendSelectedFile = ServerContext.useStoreActions((actions) => actions.files.appendSelectedFile);
    const removeSelectedFile = ServerContext.useStoreActions((actions) => actions.files.removeSelectedFile);

    return (
        <RowCheckboxLabel>
            <FileActionCheckbox
                name={'selectedFiles'}
                value={name}
                checked={isChecked}
                aria-label={`Select ${name}`}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                    if (e.currentTarget.checked) {
                        appendSelectedFile(name);
                    } else {
                        removeSelectedFile(name);
                    }
                }}
            />
        </RowCheckboxLabel>
    );
};
