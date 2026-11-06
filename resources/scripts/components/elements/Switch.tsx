import React from 'react';
import { Switch as AntSwitch } from 'antd';
import { Space, Typography } from 'antd';

export interface SwitchProps {
    name: string;
    label?: string;
    description?: string;
    defaultChecked?: boolean;
    readOnly?: boolean;
    onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
    children?: React.ReactNode;
}

const Switch = ({ name, label, description, defaultChecked, readOnly, onChange, children }: SwitchProps) => (
    <Space align={'start'} size={'middle'} className={'luminol-switch-row'}>
        <AntSwitch
            id={name}
            defaultChecked={defaultChecked}
            disabled={readOnly}
            onChange={(checked) => {
                if (!onChange) return;
                onChange({ target: { name, checked } } as React.ChangeEvent<HTMLInputElement>);
            }}
            checkedChildren={children}
            data-luminol-ripple='true'
        />
        {(label || description) && (
            <Space direction={'vertical'} size={2}>
                {label && <Typography.Text className={'luminol-switch-label'}>{label}</Typography.Text>}
                {description && <Typography.Text type={'secondary'}>{description}</Typography.Text>}
            </Space>
        )}
    </Space>
);

export default Switch;
