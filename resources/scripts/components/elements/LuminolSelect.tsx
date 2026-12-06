import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styled, { css, keyframes } from 'styled-components/macro';
import { Check, ChevronDown, ChevronsUpDown, Search } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

export interface SelectOption {
    value: string;
    label: string;
    icon?: React.ReactNode;
    disabled?: boolean;
}

interface Props {
    id?: string;
    name?: string;
    value: string;
    options: SelectOption[];
    onChange: (value: string) => void;
    searchable?: boolean;
    disabled?: boolean;
    hideChevron?: boolean;
    compact?: boolean;
    chevron?: 'single' | 'double';
    ariaLabel?: string;
    className?: string;
    placeholder?: string;
}

interface PopupPosition {
    left: number;
    top?: number;
    bottom?: number;
    minWidth: number;
    maxWidth: number;
    listMaxHeight: number;
    upward: boolean;
}

const CLOSE_DURATION_MS = 135;

const openDown = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, -6px, 0) scale(0.96);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const openUp = keyframes`
    from {
        opacity: 0;
        transform: translate3d(0, 6px, 0) scale(0.96);
    }
    to {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
`;

const closeDown = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
    to {
        opacity: 0;
        transform: translate3d(0, -5px, 0) scale(0.97);
    }
`;

const closeUp = keyframes`
    from {
        opacity: 1;
        transform: translate3d(0, 0, 0) scale(1);
    }
    to {
        opacity: 0;
        transform: translate3d(0, 5px, 0) scale(0.97);
    }
`;

const Wrapper = styled.div`
    position: relative;
    width: 100%;
`;

const Trigger = styled.button<{ $open: boolean; $compact?: boolean }>`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    width: 100%;
    min-height: ${(props) => (props.$compact ? '32px' : '38px')};
    padding: ${(props) => (props.$compact ? '0 10px' : '0 10px 0 9px')};
    background: var(--luminol-control, #1f1f1f);
    border: 1px solid
        ${(props) =>
            props.$open
                ? 'rgba(var(--luminol-primary-rgb), 0.7)'
                : 'var(--luminol-border-subtle, var(--luminol-border, #2e2e2e))'};
    border-radius: 8px;
    color: var(--luminol-text, #ededed);
    font-family: inherit;
    font-size: var(--luminol-ui-font-size, 13px);
    font-weight: 400;
    line-height: 18px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: border-color 140ms ease, background-color 140ms ease, opacity 140ms ease;

    &:hover:not(:disabled) {
        border-color: ${(props) =>
            props.$open ? 'rgba(var(--luminol-primary-rgb), 0.8)' : 'var(--luminol-border, #3a3a3a)'};
    }

    &:focus-visible {
        outline: none;
        border-color: var(--luminol-primary);
    }

    &:disabled {
        opacity: 0.55;
        cursor: not-allowed;
    }
`;

const TriggerLabel = styled.span<{ $muted?: boolean }>`
    flex: 1;
    min-width: 0;
    text-align: left;
    color: ${(props) => (props.$muted ? 'var(--luminol-text-muted, #737373)' : 'inherit')};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const TriggerChevron = styled.span<{ $open: boolean; $single?: boolean }>`
    display: inline-flex;
    flex: none;
    color: ${(props) => (props.$open ? 'var(--luminol-text, #ededed)' : 'var(--luminol-text-muted, #a3a3a3)')};
    transform: ${(props) =>
        props.$single ? (props.$open ? 'rotate(180deg)' : 'rotate(0deg)') : props.$open ? 'scale(1.06)' : 'scale(1)'};
    transition: color 150ms ease, transform 160ms cubic-bezier(0.16, 1, 0.3, 1);
`;

const Popup = styled.div<{ $ready: boolean; $closing: boolean; $upward: boolean }>`
    position: fixed;
    z-index: 1120;
    box-sizing: border-box;
    background: var(--luminol-elevated, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, var(--luminol-border, #2e2e2e));
    border-radius: 8px;
    box-shadow: 0 14px 36px rgba(0, 0, 0, 0.36);
    padding: 4px;
    transform-origin: ${(props) => (props.$upward ? 'bottom center' : 'top center')};
    opacity: ${(props) => (props.$ready ? 1 : 0)};
    pointer-events: ${(props) => (!props.$ready || props.$closing ? 'none' : 'auto')};
    will-change: transform, opacity;
    animation: ${(props) =>
        !props.$ready
            ? 'none'
            : props.$closing
            ? props.$upward
                ? css`
                      ${closeUp} ${CLOSE_DURATION_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both
                  `
                : css`
                      ${closeDown} ${CLOSE_DURATION_MS}ms cubic-bezier(0.4, 0, 0.2, 1) both
                  `
            : props.$upward
            ? css`
                  ${openUp} 175ms cubic-bezier(0.16, 1, 0.3, 1) both
              `
            : css`
                  ${openDown} 175ms cubic-bezier(0.16, 1, 0.3, 1) both
              `};

    @media (prefers-reduced-motion: reduce) {
        animation: none;
    }

    html[data-luminol-glass='on'] & {
        background: var(--luminol-glass-bg);
        border: 0 !important;
        box-shadow: var(--luminol-glass-shadow, 0 24px 54px rgba(0, 0, 0, 0.48));
        -webkit-backdrop-filter: var(--luminol-glass-filter, blur(14px) saturate(180%) brightness(1.06));
        backdrop-filter: var(--luminol-glass-filter, blur(14px) saturate(180%) brightness(1.06));
    }
`;

const SearchRow = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    height: 36px;
    padding: 4px 8px 0;
    margin-top: 4px;
    border-top: 1px solid var(--luminol-border-subtle, #2a2a2a);
    color: var(--luminol-text-muted, #a3a3a3);

    html[data-luminol-glass='on'] & {
        border-top-color: var(--luminol-glass-divider, rgba(255, 255, 255, 0.08));
    }
`;

const SearchInput = styled.input`
    flex: 1;
    min-width: 0;
    height: 100%;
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

const OptionList = styled.div`
    overflow-y: auto;
    outline: none;
    padding-right: 2px;
    scrollbar-width: thin;
    scrollbar-color: rgba(128, 128, 128, 0.35) transparent;

    &::-webkit-scrollbar {
        width: 4px;
        height: 4px;
    }

    &::-webkit-scrollbar-track,
    &::-webkit-scrollbar-track-piece {
        background: transparent;
        margin: 2px 0;
    }

    &::-webkit-scrollbar-thumb {
        border: 0;
        border-radius: 999px;
        background: rgba(128, 128, 128, 0.35);
        -webkit-box-shadow: none;
        box-shadow: none;
    }

    &::-webkit-scrollbar-thumb:hover {
        background: rgba(128, 128, 128, 0.5);
    }
`;

const OptionItem = styled.div<{ $highlighted: boolean; $disabled?: boolean }>`
    display: flex;
    align-items: center;
    gap: 7px;
    min-height: 30px;
    padding: 4px 7px;
    border-radius: 6px;
    font-size: var(--luminol-ui-font-size, 13px);
    line-height: 18px;
    color: ${(props) =>
        props.$disabled
            ? 'var(--luminol-text-muted, #666666)'
            : props.$highlighted
            ? 'var(--luminol-text, #ffffff)'
            : 'var(--luminol-text-secondary, #d4d4d4)'};
    background: ${(props) =>
        !props.$disabled && props.$highlighted ? 'var(--luminol-hover, #262626)' : 'transparent'};
    cursor: ${(props) => (props.$disabled ? 'not-allowed' : 'pointer')};
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 100ms ease, color 100ms ease;

    html[data-luminol-glass='on'] & {
        background: ${(props) =>
            !props.$disabled && props.$highlighted ? 'var(--luminol-glass-hover, rgba(255, 255, 255, 0.075))' : 'transparent'};
    }
`;

const OptionLabel = styled.span`
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const CheckSlot = styled.span`
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 14px;
    height: 14px;
    color: var(--luminol-primary);
`;

const EmptyRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: center;
    height: 36px;
    padding: 0 10px;
    font-size: 13px;
    color: #737373;
`;

const VIEWPORT_MARGIN = 8;

const DEFAULT_POSITION: PopupPosition = {
    left: VIEWPORT_MARGIN,
    top: VIEWPORT_MARGIN,
    bottom: undefined,
    minWidth: 190,
    maxWidth: 360,
    listMaxHeight: 264,
    upward: false,
};

const scrollOptionIntoList = (listEl: HTMLDivElement | null, index: number) => {
    if (!listEl) return;
    const target = listEl.querySelector<HTMLElement>(`[data-option-index="${index}"]`);
    if (!target) return;

    const itemTop = target.offsetTop;
    const itemBottom = itemTop + target.offsetHeight;
    if (itemTop < listEl.scrollTop) {
        listEl.scrollTop = itemTop;
    } else if (itemBottom > listEl.scrollTop + listEl.clientHeight) {
        listEl.scrollTop = itemBottom - listEl.clientHeight;
    }
};

const LuminolSelect = ({
    id,
    name,
    value,
    options,
    onChange,
    searchable = false,
    disabled = false,
    hideChevron = false,
    compact = false,
    chevron = 'double',
    ariaLabel,
    className,
    placeholder = 'Select…',
}: Props) => {
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);
    const [ready, setReady] = useState(false);
    const [closing, setClosing] = useState(false);
    const [query, setQuery] = useState('');
    const [highlighted, setHighlighted] = useState(0);
    const [position, setPosition] = useState<PopupPosition>(DEFAULT_POSITION);

    const wrapperRef = useRef<HTMLDivElement>(null);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const popupRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const openedByKeyboardRef = useRef(false);
    const closeTimerRef = useRef<number | null>(null);

    const selectedOption = useMemo(() => options.find((opt) => opt.value === value), [options, value]);

    const filtered = useMemo(() => {
        const trimmed = query.trim().toLowerCase();
        if (!trimmed) return options;
        return options.filter((opt) => opt.label.toLowerCase().includes(trimmed));
    }, [options, query]);

    const clearCloseTimer = useCallback(() => {
        if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    }, []);

    useEffect(() => () => clearCloseTimer(), [clearCloseTimer]);

    const updatePosition = useCallback(() => {
        if (!triggerRef.current) return;

        const rect = triggerRef.current.getBoundingClientRect();
        const vv = typeof window !== 'undefined' ? window.visualViewport : null;
        const viewportLeft = vv ? vv.offsetLeft : 0;
        const viewportTop = vv ? vv.offsetTop : 0;
        const vw = vv ? vv.width : document.documentElement.clientWidth || window.innerWidth;
        const vh = vv ? vv.height : window.innerHeight;

        const viewportMaxWidth = Math.round(Math.max(160, vw - VIEWPORT_MARGIN * 2));
        const minWidth = Math.min(Math.max(Math.round(rect.width), 190), viewportMaxWidth);
        const maxWidth = Math.min(Math.max(Math.round(rect.width), 360), viewportMaxWidth);

        const measuredWidth = popupRef.current ? Math.min(popupRef.current.offsetWidth, maxWidth) : minWidth;
        const minLeft = viewportLeft + VIEWPORT_MARGIN;
        const maxLeft = Math.max(minLeft, viewportLeft + vw - measuredWidth - VIEWPORT_MARGIN);
        const left = Math.round(Math.min(Math.max(rect.left, minLeft), maxLeft));

        const estimatedRowsHeight = Math.min(264, Math.max(1, filtered.length) * 30);
        const chromeHeight = searchable ? 50 : 10;
        const desiredPopupHeight = estimatedRowsHeight + chromeHeight;

        const spaceBelow = viewportTop + vh - rect.bottom - VIEWPORT_MARGIN - 6;
        const spaceAbove = rect.top - viewportTop - VIEWPORT_MARGIN - 6;
        const upward = spaceBelow < Math.min(220, desiredPopupHeight) && spaceAbove > spaceBelow;
        const availableHeight = upward ? spaceAbove : spaceBelow;
        const listMaxHeight = Math.round(Math.max(96, Math.min(264, availableHeight - chromeHeight)));
        const top = upward ? undefined : Math.round(Math.max(viewportTop + VIEWPORT_MARGIN, rect.bottom + 6));
        const bottom = upward ? Math.round(Math.max(VIEWPORT_MARGIN, window.innerHeight - rect.top + 6)) : undefined;

        setPosition((prev) => {
            if (
                prev.left === left &&
                prev.top === top &&
                prev.bottom === bottom &&
                prev.minWidth === minWidth &&
                prev.maxWidth === maxWidth &&
                prev.listMaxHeight === listMaxHeight &&
                prev.upward === upward
            ) {
                return prev;
            }
            return {
                left,
                top,
                bottom,
                minWidth,
                maxWidth,
                listMaxHeight,
                upward,
            };
        });
    }, [filtered.length, searchable]);

    const close = useCallback(
        (refocusTrigger = false) => {
            clearCloseTimer();
            setOpen(false);
            setClosing(true);
            openedByKeyboardRef.current = false;
            if (refocusTrigger) {
                triggerRef.current?.focus({ preventScroll: true });
            }
            closeTimerRef.current = window.setTimeout(() => {
                setMounted(false);
                setClosing(false);
                setReady(false);
                setQuery('');
                closeTimerRef.current = null;
            }, CLOSE_DURATION_MS);
        },
        [clearCloseTimer]
    );

    const openMenu = (viaKeyboard = false) => {
        if (disabled) return;
        clearCloseTimer();
        setClosing(false);
        setReady(false);
        setQuery('');
        openedByKeyboardRef.current = viaKeyboard;
        const selectedIndex = options.findIndex((opt) => opt.value === value && !opt.disabled);
        const firstEnabled = options.findIndex((opt) => !opt.disabled);
        setHighlighted(selectedIndex >= 0 ? selectedIndex : Math.max(0, firstEnabled));
        setMounted(true);
        setOpen(true);
    };

    useEffect(() => {
        if (disabled && open) {
            close(false);
        }
    }, [disabled, open, close]);

    // Measure synchronously after the unscaled popup mounts in the DOM and BEFORE the browser paints Frame 1.
    useLayoutEffect(() => {
        if (!open) return;
        updatePosition();
        setReady(true);
        if (openedByKeyboardRef.current) {
            listRef.current?.focus({ preventScroll: true });
            openedByKeyboardRef.current = false;
        }
    }, [open, filtered.length, updatePosition]);

    useLayoutEffect(() => {
        if (!open) return;
        scrollOptionIntoList(listRef.current, highlighted);
    }, [highlighted, open]);

    useEffect(() => {
        if (!open) return undefined;

        const onPointerDown = (event: PointerEvent) => {
            const target = event.target as Node | null;
            if (target && !wrapperRef.current?.contains(target) && !popupRef.current?.contains(target)) {
                close(false);
            }
        };

        const onScroll = (event: Event) => {
            if (popupRef.current && event.target instanceof Node && popupRef.current.contains(event.target)) {
                return;
            }
            updatePosition();
        };

        document.addEventListener('pointerdown', onPointerDown, true);
        window.addEventListener('resize', updatePosition);
        window.addEventListener('scroll', onScroll, true);
        window.visualViewport?.addEventListener('resize', updatePosition);
        window.visualViewport?.addEventListener('scroll', updatePosition);

        return () => {
            document.removeEventListener('pointerdown', onPointerDown, true);
            window.removeEventListener('resize', updatePosition);
            window.removeEventListener('scroll', onScroll, true);
            window.visualViewport?.removeEventListener('resize', updatePosition);
            window.visualViewport?.removeEventListener('scroll', updatePosition);
        };
    }, [open, close, updatePosition]);

    useEffect(() => {
        if (!open) return;
        setHighlighted((prev) => {
            if (filtered.length === 0) return 0;
            return Math.min(prev, filtered.length - 1);
        });
    }, [filtered.length, open]);

    const selectOption = (option: SelectOption) => {
        if (option.disabled) return;
        onChange(option.value);
        close(false);
    };

    const onTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
        if (disabled) return;
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (!open) {
                openMenu(true);
            }
        } else if (event.key === 'Escape' && open) {
            event.preventDefault();
            close(true);
        }
    };

    const onPopupKeyDown = (event: React.KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            close(true);
            return;
        }
        if (event.key === 'Tab') {
            close(false);
            return;
        }
        if (filtered.length === 0) return;

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setHighlighted((prev) => (prev + 1) % filtered.length);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setHighlighted((prev) => (prev - 1 + filtered.length) % filtered.length);
        } else if (event.key === 'Enter') {
            event.preventDefault();
            const chosen = filtered[highlighted];
            if (chosen && !chosen.disabled) {
                selectOption(chosen);
            }
        }
    };

    return (
        <Wrapper ref={wrapperRef} className={`${className || ''} luminol-select`.trim()}>
            <Trigger
                ref={triggerRef}
                id={id}
                name={name}
                type={'button'}
                disabled={disabled}
                $open={open}
                $compact={compact}
                aria-label={ariaLabel}
                aria-haspopup={'listbox'}
                aria-expanded={open}
                data-luminol-ripple='false'
                onClick={() => (open ? close(false) : openMenu(false))}
                onKeyDown={onTriggerKeyDown}
            >
                {selectedOption?.icon && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', flex: 'none' }}>
                        {selectedOption.icon}
                    </span>
                )}
                <TriggerLabel $muted={!selectedOption}>
                    {selectedOption ? selectedOption.label : placeholder}
                </TriggerLabel>
                {!hideChevron && (
                    <TriggerChevron
                        className={'luminol-select-chevron'}
                        $open={open}
                        $single={chevron === 'single'}
                        aria-hidden={'true'}
                    >
                        <LuminolIcon
                            icon={chevron === 'single' ? ChevronDown : ChevronsUpDown}
                            size={14}
                            reducedMotion={'always'}
                        />
                    </TriggerChevron>
                )}
            </Trigger>
            {mounted &&
                typeof document !== 'undefined' &&
                createPortal(
                    <Popup
                        ref={popupRef}
                        $ready={ready}
                        $closing={closing}
                        $upward={position.upward}
                        data-luminol-ripple='false'
                        style={{
                            left: position.left,
                            top: position.top,
                            bottom: position.bottom,
                            minWidth: position.minWidth,
                            maxWidth: position.maxWidth,
                        }}
                        onKeyDown={onPopupKeyDown}
                    >
                        <OptionList
                            ref={listRef}
                            role={'listbox'}
                            tabIndex={0}
                            style={{ maxHeight: position.listMaxHeight }}
                        >
                            {filtered.length === 0 ? (
                                <EmptyRow>No results</EmptyRow>
                            ) : (
                                filtered.map((option, index) => {
                                    const isSelected = option.value === value;
                                    return (
                                        <OptionItem
                                            key={`${option.label}_${option.value}`}
                                            role={'option'}
                                            aria-selected={isSelected}
                                            aria-disabled={option.disabled}
                                            data-option-index={index}
                                            $highlighted={index === highlighted}
                                            $disabled={option.disabled}
                                            onMouseEnter={() => {
                                                if (!option.disabled) setHighlighted(index);
                                            }}
                                            onClick={() => selectOption(option)}
                                        >
                                            {option.icon && (
                                                <span
                                                    style={{
                                                        display: 'inline-flex',
                                                        alignItems: 'center',
                                                        flex: 'none',
                                                    }}
                                                >
                                                    {option.icon}
                                                </span>
                                            )}
                                            <OptionLabel>{option.label}</OptionLabel>
                                            <CheckSlot aria-hidden={'true'}>
                                                {isSelected && (
                                                    <LuminolIcon icon={Check} size={14} reducedMotion={'always'} />
                                                )}
                                            </CheckSlot>
                                        </OptionItem>
                                    );
                                })
                            )}
                        </OptionList>
                        {searchable && (
                            <SearchRow>
                                <LuminolIcon icon={Search} size={13} reducedMotion={'always'} />
                                <SearchInput
                                    ref={searchRef}
                                    type={'text'}
                                    value={query}
                                    placeholder={'Search…'}
                                    aria-label={'Search options'}
                                    onChange={(e) => {
                                        setQuery(e.currentTarget.value);
                                        setHighlighted(0);
                                    }}
                                />
                            </SearchRow>
                        )}
                    </Popup>,
                    document.body
                )}
        </Wrapper>
    );
};

export default LuminolSelect;
