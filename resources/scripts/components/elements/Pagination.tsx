import React from 'react';
import { Pagination as AntPagination } from 'antd';
import { PaginatedResult } from '@/api/http';
import tw from 'twin.macro';

interface RenderFuncProps<T> {
    items: T[];
    isLastPage: boolean;
    isFirstPage: boolean;
}

interface Props<T> {
    data: PaginatedResult<T>;
    showGoToLast?: boolean;
    showGoToFirst?: boolean;
    onPageSelect: (page: number) => void;
    children: (props: RenderFuncProps<T>) => React.ReactNode;
}

function Pagination<T>({ data: { items, pagination }, onPageSelect, children }: Props<T>) {
    const isFirstPage = pagination.currentPage === 1;
    const isLastPage = pagination.currentPage >= pagination.totalPages;

    return (
        <>
            {children({ items, isFirstPage, isLastPage })}
            {pagination.totalPages > 1 && (
                <div css={tw`mt-4 flex justify-center`}>
                    <AntPagination
                        current={pagination.currentPage}
                        pageSize={1}
                        total={pagination.totalPages}
                        showSizeChanger={false}
                        onChange={onPageSelect}
                        data-luminol-ripple='true'
                    />
                </div>
            )}
        </>
    );
}

export default Pagination;
