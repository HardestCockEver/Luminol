import React from 'react';
import Icon from '@/components/elements/Icon';
import { IconDefinition } from '@fortawesome/free-solid-svg-icons';
import classNames from 'classnames';
import styles from './style.module.css';
import useFitText from 'use-fit-text';
import CopyOnClick from '@/components/elements/CopyOnClick';

interface StatBlockProps {
    title: string;
    copyOnClick?: string;
    onClick?: (event: React.MouseEvent<HTMLDivElement>) => void;
    color?: string | undefined;
    icon: IconDefinition;
    children: React.ReactNode;
    className?: string;
}

export default ({ title, copyOnClick, onClick, icon, color, className, children }: StatBlockProps) => {
    const { fontSize, ref } = useFitText({ minFontSize: 8, maxFontSize: 500 });

    const block = (
        <div
            onClick={onClick}
            className={classNames(styles.stat_block, { 'cursor-pointer': Boolean(onClick) }, className)}
        >
            <div className={classNames(styles.status_bar, color || 'bg-gray-700')} />
            <div className={classNames(styles.icon, color || 'bg-gray-700')}>
                <Icon
                    icon={icon}
                    className={classNames({
                        'text-gray-100': !color || color === 'bg-gray-700',
                        'text-gray-50': color && color !== 'bg-gray-700',
                    })}
                />
            </div>
            <div className={'flex flex-col justify-center min-w-0 w-full'}>
                <p className={'font-header font-medium leading-tight text-xs md:text-sm text-gray-200'}>{title}</p>
                <div
                    ref={ref}
                    className={'h-[1.75rem] w-full font-semibold text-gray-50 whitespace-nowrap overflow-visible'}
                    style={{ fontSize }}
                >
                    {children}
                </div>
            </div>
        </div>
    );

    return copyOnClick ? <CopyOnClick text={copyOnClick}>{block}</CopyOnClick> : block;
};
