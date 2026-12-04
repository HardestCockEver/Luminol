import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Server } from '@/api/server/getServer';
import getServers from '@/api/getServers';
import ServerRow from '@/components/dashboard/ServerRow';
import Spinner from '@/components/elements/Spinner';
import PageContentBlock from '@/components/elements/PageContentBlock';
import useFlash from '@/plugins/useFlash';
import { useStoreState } from 'easy-peasy';
import { usePersistedState } from '@/plugins/usePersistedState';
import Switch from '@/components/elements/Switch';
import tw from 'twin.macro';
import styled from 'styled-components/macro';
import useSWR from 'swr';
import { PaginatedResult } from '@/api/http';
import Pagination from '@/components/elements/Pagination';
import { useLocation } from 'react-router-dom';
import { Search, X } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { ip } from '@/lib/formatters';

const SearchBar = styled.div`
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    height: 38px;
    margin-bottom: 12px;
    padding: 0 10px 0 12px;
    background: var(--luminol-surface, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, #2a2a2a);
    border-radius: 8px;
    transition: border-color 140ms ease, background-color 140ms ease;

    &:hover {
        border-color: var(--luminol-border, #3a3a3a);
    }

    &:focus-within {
        border-color: var(--luminol-primary);
    }
`;

const SearchIconWrap = styled.span`
    display: inline-flex;
    flex: none;
    color: var(--luminol-text-muted, #8a8a8a);
    margin-right: 8px;
`;

const SearchInput = styled.input`
    flex: 1;
    min-width: 0;
    height: 100%;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--luminol-text, #ededed);
    font-size: var(--luminol-ui-font-size, 13px);
    line-height: 18px;
    outline: none;

    &::placeholder {
        color: var(--luminol-text-muted, #737373);
    }
`;

const ClearButton = styled.button`
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    margin-left: 6px;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--luminol-text-muted, #8a8a8a);
    cursor: pointer;

    &:hover,
    &:focus-visible {
        color: var(--luminol-text, #ededed);
        background: var(--luminol-hover, #262626);
        outline: none;
    }
`;

const FilterToggleRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-bottom: 12px;
`;

const FilterToggleLabel = styled.label`
    margin: 0;
    color: var(--luminol-text-secondary, #a3a3a3);
    font-family: 'Geist Variable', Geist, 'SF Mono', ui-monospace, system-ui, sans-serif;
    font-size: 12.5px;
    font-weight: 500;
    line-height: 18px;
    letter-spacing: -0.015em;
    cursor: pointer;
    user-select: none;
    transition: color 140ms ease;

    &:hover {
        color: var(--luminol-text, #ededed);
    }
`;

const matchesQuery = (server: Server, rawQuery: string): boolean => {
    const q = rawQuery.trim().toLowerCase();
    if (!q) return true;

    if (
        server.name.toLowerCase().includes(q) ||
        (server.description && server.description.toLowerCase().includes(q)) ||
        server.uuid.toLowerCase().includes(q) ||
        server.id.toLowerCase().includes(q) ||
        (server.node && server.node.toLowerCase().includes(q))
    ) {
        return true;
    }

    return server.allocations.some((alloc) => {
        const host = `${alloc.alias || ip(alloc.ip)}:${alloc.port}`.toLowerCase();
        const rawHost = `${ip(alloc.ip)}:${alloc.port}`.toLowerCase();
        return host.includes(q) || rawHost.includes(q);
    });
};

export default () => {
    const { search } = useLocation();
    const defaultPage = Number(new URLSearchParams(search).get('page') || '1');

    const [page, setPage] = useState(!isNaN(defaultPage) && defaultPage > 0 ? defaultPage : 1);
    const [searchQuery, setSearchQuery] = useState('');
    const [debouncedQuery, setDebouncedQuery] = useState('');
    const { clearFlashes, clearAndAddHttpError } = useFlash();
    const uuid = useStoreState((state) => state.user.data!.uuid);
    const rootAdmin = useStoreState((state) => state.user.data!.rootAdmin);
    const [showOnlyAdmin, setShowOnlyAdmin] = usePersistedState(`${uuid}:show_all_servers`, false);

    useEffect(() => {
        const trimmed = searchQuery.trim().toLowerCase();
        const timer = window.setTimeout(() => {
            setDebouncedQuery(trimmed);
        }, 200);

        return () => window.clearTimeout(timer);
    }, [searchQuery]);

    const { data: servers, error } = useSWR<PaginatedResult<Server>>(
        ['/api/client/servers', showOnlyAdmin && rootAdmin, page, debouncedQuery],
        () =>
            getServers({
                page,
                query: debouncedQuery || undefined,
                type: showOnlyAdmin && rootAdmin ? 'admin' : undefined,
            })
    );

    // Keep the previous result mounted while SWR revalidates a new search key so typing never flashes a full-page spinner.
    const lastServersRef = useRef<PaginatedResult<Server> | undefined>(undefined);
    if (servers) {
        lastServersRef.current = servers;
    }
    const resolvedServers = servers ?? lastServersRef.current;

    const filteredServers = useMemo<PaginatedResult<Server> | undefined>(() => {
        if (!resolvedServers) return undefined;
        if (!searchQuery.trim()) return resolvedServers;

        return {
            ...resolvedServers,
            items: resolvedServers.items.filter((server) => matchesQuery(server, searchQuery)),
        };
    }, [resolvedServers, searchQuery]);

    useEffect(() => {
        setPage(1);
    }, [showOnlyAdmin, debouncedQuery]);

    useEffect(() => {
        if (!servers) return;
        if (servers.pagination.currentPage > 1 && !servers.items.length) {
            setPage(1);
        }
    }, [servers?.pagination.currentPage]);

    useEffect(() => {
        // Don't use react-router to handle changing this part of the URL, otherwise it
        // triggers a needless re-render. We just want to track this in the URL incase the
        // user refreshes the page.
        window.history.replaceState(null, document.title, `/${page <= 1 ? '' : `?page=${page}`}`);
    }, [page]);

    useEffect(() => {
        if (error) clearAndAddHttpError({ key: 'dashboard', error });
        if (!error) clearFlashes('dashboard');
    }, [error]);

    return (
        <PageContentBlock title={'Dashboard'} showFlashKey={'dashboard'} fullHeight>
            <div data-dashboard-main-content={'true'}>
                <SearchBar>
                    <SearchIconWrap aria-hidden={'true'}>
                        <LuminolIcon icon={Search} size={15} reducedMotion={'always'} />
                    </SearchIconWrap>
                    <SearchInput
                        type={'text'}
                        value={searchQuery}
                        placeholder={'Search servers by name, address, or ID…'}
                        aria-label={'Search servers'}
                        autoComplete={'off'}
                        spellCheck={false}
                        onChange={(e) => setSearchQuery(e.currentTarget.value)}
                    />
                    {searchQuery.length > 0 && (
                        <ClearButton
                            type={'button'}
                            aria-label={'Clear search'}
                            data-luminol-ripple='false'
                            onClick={() => setSearchQuery('')}
                        >
                            <LuminolIcon icon={X} size={14} reducedMotion={'always'} />
                        </ClearButton>
                    )}
                </SearchBar>
                {rootAdmin && (
                    <FilterToggleRow>
                        <FilterToggleLabel htmlFor={'show_all_servers'}>
                            {showOnlyAdmin ? "Showing others' servers" : 'Showing your servers'}
                        </FilterToggleLabel>
                        <Switch
                            name={'show_all_servers'}
                            defaultChecked={showOnlyAdmin}
                            onChange={() => setShowOnlyAdmin((s) => !s)}
                        />
                    </FilterToggleRow>
                )}
                {!filteredServers ? (
                    <Spinner fullscreen size={'large'} />
                ) : (
                    <Pagination data={filteredServers} onPageSelect={setPage}>
                        {({ items }) =>
                            items.length > 0 ? (
                                <div className={'grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'}>
                                    {items.map((server) => (
                                        <ServerRow key={server.uuid} server={server} />
                                    ))}
                                </div>
                            ) : (
                                <p css={tw`text-center text-sm text-neutral-400`}>
                                    {searchQuery.trim()
                                        ? 'No servers matched your search.'
                                        : showOnlyAdmin
                                        ? 'There are no other servers to display.'
                                        : 'There are no servers associated with your account.'}
                                </p>
                            )
                        }
                    </Pagination>
                )}
            </div>
        </PageContentBlock>
    );
};
