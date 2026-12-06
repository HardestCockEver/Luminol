import React from 'react';
import { Schedule } from '@/api/server/schedules/getServerSchedules';
import classNames from 'classnames';

interface Props {
    cron: Schedule['cron'];
    className?: string;
}

const ScheduleCronRow = ({ cron, className }: Props) => (
    <div className={classNames('flex', className)} style={{ fontVariantNumeric: 'tabular-nums' }}>
        <div className={'w-1/5 sm:w-auto text-center'}>
            <p className={'font-medium text-sm'}>{cron.minute}</p>
            <p className={'text-xs text-neutral-500 mt-0.5'}>Minute</p>
        </div>
        <div className={'w-1/5 sm:w-auto text-center ml-4'}>
            <p className={'font-medium text-sm'}>{cron.hour}</p>
            <p className={'text-xs text-neutral-500 mt-0.5'}>Hour</p>
        </div>
        <div className={'w-1/5 sm:w-auto text-center ml-4'}>
            <p className={'font-medium text-sm'}>{cron.dayOfMonth}</p>
            <p className={'text-xs text-neutral-500 mt-0.5'}>Day (Month)</p>
        </div>
        <div className={'w-1/5 sm:w-auto text-center ml-4'}>
            <p className={'font-medium text-sm'}>{cron.month}</p>
            <p className={'text-xs text-neutral-500 mt-0.5'}>Month</p>
        </div>
        <div className={'w-1/5 sm:w-auto text-center ml-4'}>
            <p className={'font-medium text-sm'}>{cron.dayOfWeek}</p>
            <p className={'text-xs text-neutral-500 mt-0.5'}>Day (Week)</p>
        </div>
    </div>
);

export default ScheduleCronRow;
