import React from 'react';
import { Pagination as AntPagination, Typography } from 'antd';
import { PaginationDataSet } from '@/api/http';
import classNames from 'classnames';

interface Props {
    className?: string;
    pagination: PaginationDataSet;
    onPageSelect: (page: number) => void;
}

const PaginationFooter = ({ pagination, className, onPageSelect }: Props) => {
    const start = (pagination.currentPage - 1) * pagination.perPage;
    const end = (pagination.currentPage - 1) * pagination.perPage + pagination.count;

    const { currentPage: current } = pagination;

    if (pagination.total === 0) {
        return null;
    }

    return (
        <div className={classNames('flex items-center justify-between my-2', className)}>
            <Typography.Text type={'secondary'} className={'text-sm'}>
                Showing&nbsp;
                <strong>{Math.max(start, Math.min(pagination.total, 1))}</strong>
                &nbsp;to&nbsp;
                <strong>{end}</strong> of&nbsp;
                <strong>{pagination.total}</strong> results.
            </Typography.Text>
            {pagination.totalPages > 1 && (
                <AntPagination
                    current={current}
                    pageSize={pagination.perPage}
                    total={pagination.total}
                    showSizeChanger={false}
                    size={'small'}
                    onChange={onPageSelect}
                    data-luminol-ripple='true'
                />
            )}
        </div>
    );
};

export default PaginationFooter;
