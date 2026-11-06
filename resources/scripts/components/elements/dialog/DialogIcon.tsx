import React, { useContext, useEffect } from 'react';
import { CircleCheck, Info, ShieldAlert, TriangleAlert } from 'lucide';
import classNames from 'classnames';
import { DialogContext, DialogIconProps } from './';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

const icons = {
    danger: ShieldAlert,
    warning: TriangleAlert,
    success: CircleCheck,
    info: Info,
};

export default ({ type, position, className }: DialogIconProps) => {
    const { setIcon, setIconPosition } = useContext(DialogContext);

    useEffect(() => {
        setIcon(
            <div className={classNames('luminol-dialog__icon', `luminol-dialog__icon--${type}`, className)}>
                <LuminolIcon icon={icons[type]} size={24} />
            </div>
        );
    }, [type, className, setIcon]);

    useEffect(() => {
        setIconPosition(position);
    }, [position, setIconPosition]);

    return null;
};
