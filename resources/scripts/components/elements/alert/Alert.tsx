import React from 'react';
import { Alert as AntAlert } from 'antd';

interface AlertProps {
    type: 'warning' | 'danger';
    className?: string;
    children: React.ReactNode;
}

export default ({ type, className, children }: AlertProps) => {
    return (
        <AntAlert className={className} type={type === 'danger' ? 'error' : 'warning'} showIcon message={children} />
    );
};
