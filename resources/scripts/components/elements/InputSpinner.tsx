import React from 'react';
import Spinner from '@/components/elements/Spinner';
import Fade from '@/components/elements/Fade';
import tw from 'twin.macro';
import styled, { css } from 'styled-components/macro';

const Container = styled.div<{ visible?: boolean }>`
    ${tw`relative w-full`};

    ${(props) =>
        props.visible &&
        css`
            & .luminol-select-chevron {
                opacity: 0;
            }
        `};
`;

const SpinnerSlot = styled.div`
    position: absolute;
    top: 0;
    right: 0;
    z-index: 2;
    height: 100%;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    padding-right: 10px;
    pointer-events: none;
`;

const InputSpinner = ({ visible, children }: { visible: boolean; children: React.ReactNode }) => (
    <Container visible={visible}>
        <Fade appear unmountOnExit in={visible} timeout={150}>
            <SpinnerSlot>
                <Spinner size={'small'} />
            </SpinnerSlot>
        </Fade>
        {children}
    </Container>
);

export default InputSpinner;
