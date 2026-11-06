import React, { useState } from 'react';
import { Modal as AntModal, Typography } from 'antd';
import { DialogContext, IconPosition, RenderDialogProps } from './';

export default ({
    open,
    title,
    description,
    onClose,
    hideCloseIcon,
    preventExternalClose,
    children,
}: RenderDialogProps) => {
    const [icon, setIcon] = useState<React.ReactNode>();
    const [footer, setFooter] = useState<React.ReactNode>();
    const [iconPosition, setIconPosition] = useState<IconPosition>('title');

    const onDialogClose = () => {
        if (!preventExternalClose) onClose();
    };

    return (
        <DialogContext.Provider value={{ setIcon, setFooter, setIconPosition }}>
            <AntModal
                open={open}
                onCancel={onDialogClose}
                closable={!hideCloseIcon}
                footer={footer || null}
                className={'luminol-dialog'}
                destroyOnHidden
                title={
                    title ? (
                        <div className={'luminol-dialog__title'}>
                            {iconPosition === 'title' && icon}
                            <div>
                                <Typography.Title level={4}>{title}</Typography.Title>
                                {description && <Typography.Text type={'secondary'}>{description}</Typography.Text>}
                            </div>
                        </div>
                    ) : null
                }
            >
                <div className={'luminol-dialog__content'}>
                    {iconPosition === 'container' && icon}
                    {children}
                </div>
            </AntModal>
        </DialogContext.Provider>
    );
};
