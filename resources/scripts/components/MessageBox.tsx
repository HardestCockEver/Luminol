import * as React from 'react';
import { Alert } from 'antd';

export type FlashMessageType = 'success' | 'info' | 'warning' | 'error';

interface Props {
    title?: string;
    children: string;
    type?: FlashMessageType;
    closable?: boolean;
    onClose?: () => void;
}

const MessageBox = ({ title, children, type = 'info', closable = false, onClose }: Props) => (
    <Alert
        className={'luminol-message-box'}
        type={type}
        message={title}
        description={children}
        showIcon
        closable={closable}
        onClose={onClose}
    />
);
MessageBox.displayName = 'MessageBox';

export default MessageBox;
