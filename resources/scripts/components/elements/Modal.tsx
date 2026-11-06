import React from 'react';
import { Modal as AntModal } from 'antd';
import styled from 'styled-components/macro';
import Spinner from '@/components/elements/Spinner';

export interface RequiredModalProps {
    visible: boolean;
    onDismissed: () => void;
    appear?: boolean;
    top?: boolean;
}

export interface ModalProps extends RequiredModalProps {
    dismissable?: boolean;
    closeOnEscape?: boolean;
    closeOnBackground?: boolean;
    showSpinnerOverlay?: boolean;
}

export const ModalMask = styled.div`
    position: fixed;
    inset: 0;
    z-index: 1050;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: auto;
    padding: 1.5rem;
    background: rgba(2, 6, 23, 0.78);
    backdrop-filter: blur(5px);
`;

const Modal: React.FC<ModalProps> = ({
    visible,
    dismissable = true,
    closeOnEscape = true,
    closeOnBackground = true,
    showSpinnerOverlay,
    top = true,
    onDismissed,
    children,
}) => (
    <AntModal
        open={visible}
        onCancel={onDismissed}
        closable={dismissable && !showSpinnerOverlay}
        keyboard={closeOnEscape && dismissable && !showSpinnerOverlay}
        maskClosable={closeOnBackground && dismissable && !showSpinnerOverlay}
        centered={!top}
        footer={null}
        className={'luminol-modal'}
        destroyOnHidden
    >
        <div className={'luminol-modal__body'}>
            {children}
            {showSpinnerOverlay && (
                <div className={'luminol-modal__loading'}>
                    <Spinner size={Spinner.Size.BASE} />
                </div>
            )}
        </div>
    </AntModal>
);

const PortaledModal: React.FC<ModalProps> = (props) => <Modal {...props} />;

export default PortaledModal;
