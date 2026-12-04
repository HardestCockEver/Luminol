import React, { useState } from 'react';
import { Button } from 'antd';
import { Search } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import useEventListener from '@/plugins/useEventListener';
import SearchModal from '@/components/dashboard/search/SearchModal';
import Tooltip from '@/components/elements/tooltip/Tooltip';
import styled from 'styled-components/macro';

const SearchButton = styled(Button)`
    display: inline-flex !important;
    align-items: center;
    justify-content: center;
    min-width: 3rem;
    height: 3rem;
    margin-left: 0.25rem;
    color: var(--luminol-text-secondary) !important;
    border-radius: 8px !important;

    &:hover,
    &:focus-visible {
        color: var(--luminol-text) !important;
        background: var(--luminol-hover) !important;
    }
`;

export default () => {
    const [visible, setVisible] = useState(false);

    useEventListener('keydown', (e: KeyboardEvent) => {
        if (['input', 'textarea'].indexOf(((e.target as HTMLElement).tagName || 'input').toLowerCase()) < 0) {
            if (!visible && e.metaKey && e.key.toLowerCase() === '/') {
                setVisible(true);
            }
        }
    });

    return (
        <>
            {visible && <SearchModal appear visible={visible} onDismissed={() => setVisible(false)} />}
            <Tooltip placement={'bottom'} content={'Search'}>
                <SearchButton
                    type={'text'}
                    data-luminol-ripple='true'
                    icon={<LuminolIcon icon={Search} size={18} />}
                    aria-label={'Search'}
                    onClick={() => setVisible(true)}
                />
            </Tooltip>
        </>
    );
};
