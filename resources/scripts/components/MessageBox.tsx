import * as React from 'react';
import { Alert } from 'antd';

export type FlashMessageType = 'success' | 'info' | 'warning' | 'error';

interface Props {
    title?: string;
    children: string;
    type?: FlashMessageType;
}

const MessageBox = ({ title, children, type = 'info' }: Props) => (
    <Alert className={'luminol-message-box'} type={type} message={title} description={children} showIcon />
);
MessageBox.displayName = 'MessageBox';

export default MessageBox;
