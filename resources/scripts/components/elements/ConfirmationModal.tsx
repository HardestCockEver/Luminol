import React, { useContext } from 'react';
import { TriangleAlert } from 'lucide';
import styled from 'styled-components/macro';
import { Button } from '@/components/elements/button/index';
import asModal from '@/hoc/asModal';
import ModalContext from '@/context/ModalContext';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

type Props = {
    title: string;
    buttonText: string;
    onConfirmed: () => void;
    showSpinnerOverlay?: boolean;
};

const Header = styled.div`
    display: flex;
    align-items: flex-start;
    gap: 12px;
    margin: 0 28px 12px 0;
`;

const DangerIcon = styled.div`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex: none;
    border-radius: 8px;
    background: rgba(244, 63, 94, 0.14);
    color: #fb7185;
`;

const Title = styled.h2`
    margin: 6px 0 0;
    color: var(--luminol-text, #f0f0f0);
    font-size: 16px;
    font-weight: 600;
    line-height: 22px;
`;

const Body = styled.div`
    color: var(--luminol-text-secondary, #a3a3a3);
    font-size: 13px;
    line-height: 19px;
`;

const Footer = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--luminol-border-subtle, #1f1f1f);
`;

const ConfirmationModal: React.FC<Props> = ({ title, children, buttonText, onConfirmed }) => {
    const { dismiss } = useContext(ModalContext);

    return (
        <>
            <Header>
                <DangerIcon>
                    <LuminolIcon icon={TriangleAlert} size={17} reducedMotion={'always'} />
                </DangerIcon>
                <Title>{title}</Title>
            </Header>
            <Body>{children}</Body>
            <Footer>
                <Button.Text type={'button'} onClick={() => dismiss()}>
                    Cancel
                </Button.Text>
                <Button.Danger type={'button'} onClick={() => onConfirmed()}>
                    {buttonText}
                </Button.Danger>
            </Footer>
        </>
    );
};

ConfirmationModal.displayName = 'ConfirmationModal';

export default asModal<Props>((props) => ({
    showSpinnerOverlay: props.showSpinnerOverlay,
}))(ConfirmationModal);
