import React, { useState } from 'react';
import styled from 'styled-components/macro';
import { Info, Minus, Plus, RotateCcw, SlidersHorizontal } from 'lucide';
import PageContentBlock from '@/components/elements/PageContentBlock';
import LuminolSelect, { SelectOption } from '@/components/elements/LuminolSelect';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import {
    DEFAULT_PREFERENCES,
    LuminolChatWidthSetting,
    LuminolContrastSetting,
    LuminolEditorFontSetting,
    LuminolPreferencesState,
    LuminolSidebarStyleSetting,
    LuminolThemeSetting,
    LuminolUiFontSetting,
    LuminolVisualModeSetting,
    useLuminolPreferences,
} from '@/components/luminol/LuminolPreferences';

const PreferencesPage = styled(PageContentBlock)`
    max-width: 780px;
    color: var(--luminol-text, #ededed);
    font-family: var(--luminol-ui-font, 'Inter Variable', Inter, system-ui, sans-serif);

    @media (min-width: 860px) {
        margin-right: auto;
        margin-left: auto;
    }
`;

const HeaderRow = styled.header`
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 16px;
`;

const HeaderText = styled.div`
    min-width: 0;

    h1 {
        display: flex;
        align-items: center;
        gap: 8px;
        margin: 0;
        color: var(--luminol-text, #f0f0f0);
        font-size: 18px;
        font-weight: 600;
        line-height: 26px;
        letter-spacing: -0.02em;
    }

    p {
        margin: 4px 0 0;
        color: var(--luminol-text-muted, #8e8e8e);
        font-size: var(--luminol-ui-font-size, 13px);
        line-height: 19px;
    }
`;

const ResetAllButton = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex: none;
    height: 30px;
    padding: 0 10px;
    border: 1px solid var(--luminol-border-subtle, #2c2c2c);
    border-radius: 8px;
    background: var(--luminol-surface, #1c1c1c);
    color: var(--luminol-text-secondary, #b0b0b0);
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    transition: color 140ms ease, background-color 140ms ease, border-color 140ms ease;

    &:hover {
        color: var(--luminol-text, #f0f0f0);
        background: var(--luminol-hover, #262626);
        border-color: var(--luminol-border, #3a3a3a);
    }
`;

const PreferencesCard = styled.section`
    background: var(--luminol-surface, #181818);
    border: 1px solid var(--luminol-border-subtle, #262626);
    border-radius: 14px;
    padding: 8px 22px;

    @media (max-width: 600px) {
        padding: 6px 15px;
    }
`;

const PrefRow = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 18px;
    padding: 13px 0;

    @media (max-width: 520px) {
        flex-wrap: wrap;
        gap: 10px;
    }
`;

const PrefMeta = styled.div`
    flex: 1 1 220px;
    min-width: 0;
`;

const PrefTitleRow = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: var(--luminol-text, #f0f0f0);
    font-size: calc(var(--luminol-ui-font-size, 13px) + 0.5px);
    font-weight: 500;
    line-height: 19px;
`;

const PrefDescription = styled.p`
    margin: 2px 0 0;
    color: var(--luminol-text-muted, #8c8c8c);
    font-size: calc(var(--luminol-ui-font-size, 13px) - 0.5px);
    font-weight: 400;
    line-height: 18px;
`;

const InfoWrap = styled.span`
    position: relative;
    display: inline-flex;
    align-items: center;
    color: var(--luminol-text-muted, #7d7d7d);
    cursor: help;

    &:hover {
        color: var(--luminol-text-secondary, #b0b0b0);
    }
`;

const InfoTooltip = styled.span<{ $visible: boolean }>`
    position: absolute;
    left: 50%;
    bottom: calc(100% + 7px);
    z-index: 30;
    width: 230px;
    padding: 7px 10px;
    border-radius: 8px;
    background: var(--luminol-elevated, #222222);
    border: 1px solid var(--luminol-border, #383838);
    box-shadow: 0 10px 26px rgba(0, 0, 0, 0.36);
    color: var(--luminol-text, #f0f0f0);
    font-size: 11.5px;
    font-weight: 400;
    line-height: 16px;
    pointer-events: none;
    opacity: ${(p) => (p.$visible ? 1 : 0)};
    transform: translate3d(-50%, ${(p) => (p.$visible ? '0' : '4px')}, 0);
    transition: opacity 140ms ease, transform 140ms ease;
`;

const ControlGroup = styled.div<{ $wide?: boolean }>`
    display: inline-flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    flex: none;

    @media (max-width: 520px) {
        width: ${(p) => (p.$wide ? '100%' : 'auto')};
    }
`;

const ControlSlot = styled.div<{ $mono?: boolean }>`
    width: 196px;
    font-family: ${(p) => (p.$mono ? 'var(--luminol-code-font, ui-monospace, monospace)' : 'inherit')};

    @media (max-width: 520px) {
        flex: 1;
        width: 100%;
    }
`;

const ResetIconButton = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--luminol-text-muted, #7d7d7d);
    cursor: pointer;
    transition: color 140ms ease, background-color 140ms ease, transform 160ms ease;

    &:hover {
        color: var(--luminol-text, #f0f0f0);
        background: var(--luminol-hover, #262626);
    }

    &:active {
        transform: rotate(-35deg);
    }
`;

const StepperBox = styled.div`
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 196px;
    height: 32px;
    padding: 0 2px;
    border-radius: 8px;
    background: var(--luminol-control, #1c1c1c);
    border: 1px solid var(--luminol-border-subtle, var(--luminol-border, #2e2e2e));
    box-sizing: border-box;
    transition: border-color 140ms ease;

    &:hover {
        border-color: var(--luminol-border, #3a3a3a);
    }

    @media (max-width: 520px) {
        flex: 1;
        width: 100%;
    }
`;

const StepButton = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 26px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--luminol-text-muted, #8e8e8e);
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: color 120ms ease, background-color 120ms ease, opacity 120ms ease;

    &:hover:not(:disabled) {
        color: var(--luminol-text, #f0f0f0);
        background: var(--luminol-hover, #262626);
    }

    &:disabled {
        opacity: 0.32;
        cursor: not-allowed;
    }
`;

const StepValue = styled.span`
    flex: 1;
    text-align: center;
    color: var(--luminol-text, #f0f0f0);
    font-size: var(--luminol-ui-font-size, 13px);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    user-select: none;
`;

const PillSwitch = styled.button<{ $checked: boolean }>`
    position: relative;
    display: inline-flex;
    align-items: center;
    flex: none;
    width: 38px;
    height: 22px;
    padding: 2px;
    border: 1px solid
        ${(p) => (p.$checked ? 'var(--luminol-primary)' : 'var(--luminol-border-subtle, rgba(255, 255, 255, 0.12))')};
    border-radius: 999px;
    background: ${(p) => (p.$checked ? 'var(--luminol-primary)' : 'var(--luminol-hover, #2b2b2b)')};
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 180ms ease, border-color 180ms ease;

    &:focus-visible {
        outline: 2px solid rgba(var(--luminol-primary-rgb), 0.45);
        outline-offset: 2px;
    }
`;

const PillThumb = styled.span<{ $checked: boolean }>`
    width: 16px;
    height: 16px;
    border-radius: 999px;
    background: #ffffff;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
    transform: translate3d(${(p) => (p.$checked ? '16px' : '0px')}, 0, 0);
    transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1);
`;

const THEME_OPTIONS: SelectOption[] = [
    { value: 'system', label: 'System' },
    { value: 'dark', label: 'Dark' },
    { value: 'oled', label: 'Black OLED' },
    { value: 'light', label: 'Light' },
];

const SIDEBAR_STYLE_OPTIONS: SelectOption[] = [
    { value: 'default', label: 'Default' },
    { value: 'simple', label: 'Simple' },
];

const VISUAL_MODE_OPTIONS: SelectOption[] = [
    { value: 'modern', label: 'Modern' },
    { value: 'optimize', label: 'Optimize' },
];

const CONTRAST_OPTIONS: SelectOption[] = [
    { value: 'off', label: 'Off' },
    { value: 'system', label: 'System' },
    { value: 'on', label: 'On' },
];

const CHAT_WIDTH_OPTIONS: SelectOption[] = [
    { value: 'compact', label: 'Compact' },
    { value: 'default', label: 'Default' },
    { value: 'wide', label: 'Wide' },
    { value: 'full', label: 'Full' },
];

const UI_FONT_OPTIONS: SelectOption[] = [
    { value: 'inter', label: 'Inter' },
    { value: 'geist', label: 'Geist' },
    { value: 'system', label: 'System' },
];

const EDITOR_FONT_OPTIONS: SelectOption[] = [
    { value: 'system', label: 'System' },
    { value: 'roboto-mono', label: 'Roboto Mono' },
    { value: 'jetbrains-mono', label: 'JetBrains Mono' },
];

const hasAnyCustomSetting = (prefs: LuminolPreferencesState): boolean =>
    (Object.keys(DEFAULT_PREFERENCES) as Array<keyof LuminolPreferencesState>).some(
        (key) => prefs[key] !== DEFAULT_PREFERENCES[key]
    );

const AccountPreferencesContainer: React.FC = () => {
    const { preferences, updatePreference, resetPreference, resetAllPreferences } = useLuminolPreferences();
    const [showErrorTip, setShowErrorTip] = useState(false);

    const isModified = <K extends keyof LuminolPreferencesState>(key: K): boolean =>
        preferences[key] !== DEFAULT_PREFERENCES[key];

    return (
        <PreferencesPage title={'Preferences'}>
            <HeaderRow>
                <HeaderText>
                    <h1>
                        <LuminolIcon icon={SlidersHorizontal} size={18} reducedMotion={'always'} />
                        <span>Preferences</span>
                    </h1>
                    <p>Customize appearance, interface typography, assistant chat layout, and file editor behavior.</p>
                </HeaderText>
                {hasAnyCustomSetting(preferences) && (
                    <ResetAllButton type={'button'} data-luminol-ripple='false' onClick={resetAllPreferences}>
                        <LuminolIcon icon={RotateCcw} size={13} reducedMotion={'always'} />
                        <span>Reset all</span>
                    </ResetAllButton>
                )}
            </HeaderRow>

            <PreferencesCard aria-label={'Application preferences'}>
                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>Theme</PrefTitleRow>
                        <PrefDescription>Select your preferred color theme</PrefDescription>
                    </PrefMeta>
                    <ControlGroup $wide>
                        {isModified('theme') && (
                            <ResetIconButton
                                type={'button'}
                                title={'Reset theme to Dark'}
                                aria-label={'Reset theme'}
                                data-luminol-ripple='false'
                                onClick={() => resetPreference('theme')}
                            >
                                <LuminolIcon icon={RotateCcw} size={13} reducedMotion={'always'} />
                            </ResetIconButton>
                        )}
                        <ControlSlot>
                            <LuminolSelect
                                compact
                                chevron={'single'}
                                ariaLabel={'Theme'}
                                value={preferences.theme}
                                options={THEME_OPTIONS}
                                onChange={(val) => updatePreference('theme', val as LuminolThemeSetting)}
                            />
                        </ControlSlot>
                    </ControlGroup>
                </PrefRow>

                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>Sidebar style</PrefTitleRow>
                        <PrefDescription>
                            Display full navigation labels (Default) or a compact icon-only sidebar (Simple).
                        </PrefDescription>
                    </PrefMeta>
                    <ControlGroup $wide>
                        {isModified('sidebarStyle') && (
                            <ResetIconButton
                                type={'button'}
                                title={'Reset sidebar style to Default'}
                                aria-label={'Reset sidebar style'}
                                data-luminol-ripple='false'
                                onClick={() => resetPreference('sidebarStyle')}
                            >
                                <LuminolIcon icon={RotateCcw} size={13} reducedMotion={'always'} />
                            </ResetIconButton>
                        )}
                        <ControlSlot>
                            <LuminolSelect
                                compact
                                chevron={'single'}
                                ariaLabel={'Sidebar style'}
                                value={preferences.sidebarStyle}
                                options={SIDEBAR_STYLE_OPTIONS}
                                onChange={(val) => updatePreference('sidebarStyle', val as LuminolSidebarStyleSetting)}
                            />
                        </ControlSlot>
                    </ControlGroup>
                </PrefRow>

                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>Luminol Assistant effects</PrefTitleRow>
                        <PrefDescription>
                            Surrounding screen glow and prompt halo style for Luminol Assistant (Modern full color vs
                            Optimize minimal color &amp; lower lag).
                        </PrefDescription>
                    </PrefMeta>
                    <ControlGroup $wide>
                        {isModified('visualMode') && (
                            <ResetIconButton
                                type={'button'}
                                title={'Reset Luminol Assistant effects to Modern'}
                                aria-label={'Reset Luminol Assistant effects'}
                                data-luminol-ripple='false'
                                onClick={() => resetPreference('visualMode')}
                            >
                                <LuminolIcon icon={RotateCcw} size={13} reducedMotion={'always'} />
                            </ResetIconButton>
                        )}
                        <ControlSlot>
                            <LuminolSelect
                                compact
                                chevron={'single'}
                                ariaLabel={'Luminol Assistant effects'}
                                value={preferences.visualMode}
                                options={VISUAL_MODE_OPTIONS}
                                onChange={(val) => updatePreference('visualMode', val as LuminolVisualModeSetting)}
                            />
                        </ControlSlot>
                    </ControlGroup>
                </PrefRow>

                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>High contrast mode</PrefTitleRow>
                        <PrefDescription>
                            Increase color contrast across the app, or follow your operating system setting.
                        </PrefDescription>
                    </PrefMeta>
                    <ControlGroup $wide>
                        {isModified('highContrast') && (
                            <ResetIconButton
                                type={'button'}
                                title={'Reset high contrast mode'}
                                aria-label={'Reset high contrast mode'}
                                data-luminol-ripple='false'
                                onClick={() => resetPreference('highContrast')}
                            >
                                <LuminolIcon icon={RotateCcw} size={13} reducedMotion={'always'} />
                            </ResetIconButton>
                        )}
                        <ControlSlot>
                            <LuminolSelect
                                compact
                                chevron={'single'}
                                ariaLabel={'High contrast mode'}
                                value={preferences.highContrast}
                                options={CONTRAST_OPTIONS}
                                onChange={(val) => updatePreference('highContrast', val as LuminolContrastSetting)}
                            />
                        </ControlSlot>
                    </ControlGroup>
                </PrefRow>

                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>
                            <span>Keep error notifications until dismissed</span>
                            <InfoWrap
                                tabIndex={0}
                                onMouseEnter={() => setShowErrorTip(true)}
                                onMouseLeave={() => setShowErrorTip(false)}
                                onFocus={() => setShowErrorTip(true)}
                                onBlur={() => setShowErrorTip(false)}
                            >
                                <LuminolIcon icon={Info} size={13.5} reducedMotion={'always'} />
                                <InfoTooltip role={'tooltip'} $visible={showErrorTip}>
                                    When turned off, error and warning banners automatically clear after 6 seconds.
                                </InfoTooltip>
                            </InfoWrap>
                        </PrefTitleRow>
                        <PrefDescription>
                            Error and warning notifications stay on screen until you close them
                        </PrefDescription>
                    </PrefMeta>
                    <ControlGroup>
                        <PillSwitch
                            type={'button'}
                            role={'switch'}
                            aria-checked={preferences.keepErrorsUntilDismissed}
                            aria-label={'Keep error notifications until dismissed'}
                            $checked={preferences.keepErrorsUntilDismissed}
                            data-luminol-ripple='false'
                            onClick={() =>
                                updatePreference('keepErrorsUntilDismissed', !preferences.keepErrorsUntilDismissed)
                            }
                        >
                            <PillThumb $checked={preferences.keepErrorsUntilDismissed} />
                        </PillSwitch>
                    </ControlGroup>
                </PrefRow>

                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>Chat width</PrefTitleRow>
                        <PrefDescription>
                            How wide Luminol Assistant session messages and the composer can grow.
                        </PrefDescription>
                    </PrefMeta>
                    <ControlGroup $wide>
                        {isModified('chatWidth') && (
                            <ResetIconButton
                                type={'button'}
                                title={'Reset chat width'}
                                aria-label={'Reset chat width'}
                                data-luminol-ripple='false'
                                onClick={() => resetPreference('chatWidth')}
                            >
                                <LuminolIcon icon={RotateCcw} size={13} reducedMotion={'always'} />
                            </ResetIconButton>
                        )}
                        <ControlSlot>
                            <LuminolSelect
                                compact
                                chevron={'single'}
                                ariaLabel={'Chat width'}
                                value={preferences.chatWidth}
                                options={CHAT_WIDTH_OPTIONS}
                                onChange={(val) => updatePreference('chatWidth', val as LuminolChatWidthSetting)}
                            />
                        </ControlSlot>
                    </ControlGroup>
                </PrefRow>

                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>Interface font</PrefTitleRow>
                        <PrefDescription>Used for messages, menus, and controls</PrefDescription>
                    </PrefMeta>
                    <ControlGroup $wide>
                        {isModified('uiFont') && (
                            <ResetIconButton
                                type={'button'}
                                title={'Reset interface font'}
                                aria-label={'Reset interface font'}
                                data-luminol-ripple='false'
                                onClick={() => resetPreference('uiFont')}
                            >
                                <LuminolIcon icon={RotateCcw} size={13} reducedMotion={'always'} />
                            </ResetIconButton>
                        )}
                        <ControlSlot>
                            <LuminolSelect
                                compact
                                chevron={'single'}
                                ariaLabel={'Interface font'}
                                value={preferences.uiFont}
                                options={UI_FONT_OPTIONS}
                                onChange={(val) => updatePreference('uiFont', val as LuminolUiFontSetting)}
                            />
                        </ControlSlot>
                    </ControlGroup>
                </PrefRow>

                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>Interface font size</PrefTitleRow>
                        <PrefDescription>Base text size in pixels</PrefDescription>
                    </PrefMeta>
                    <ControlGroup $wide>
                        {isModified('uiFontSize') && (
                            <ResetIconButton
                                type={'button'}
                                title={'Reset interface font size'}
                                aria-label={'Reset interface font size'}
                                data-luminol-ripple='false'
                                onClick={() => resetPreference('uiFontSize')}
                            >
                                <LuminolIcon icon={RotateCcw} size={13} reducedMotion={'always'} />
                            </ResetIconButton>
                        )}
                        <StepperBox role={'group'} aria-label={'Interface font size'}>
                            <StepButton
                                type={'button'}
                                aria-label={'Decrease interface font size'}
                                disabled={preferences.uiFontSize <= 12}
                                data-luminol-ripple='false'
                                onClick={() => updatePreference('uiFontSize', Math.max(12, preferences.uiFontSize - 1))}
                            >
                                <LuminolIcon icon={Minus} size={14} reducedMotion={'always'} />
                            </StepButton>
                            <StepValue>{preferences.uiFontSize}</StepValue>
                            <StepButton
                                type={'button'}
                                aria-label={'Increase interface font size'}
                                disabled={preferences.uiFontSize >= 16}
                                data-luminol-ripple='false'
                                onClick={() => updatePreference('uiFontSize', Math.min(16, preferences.uiFontSize + 1))}
                            >
                                <LuminolIcon icon={Plus} size={14} reducedMotion={'always'} />
                            </StepButton>
                        </StepperBox>
                    </ControlGroup>
                </PrefRow>

                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>File editor font</PrefTitleRow>
                        <PrefDescription>
                            Used for the file editor, code blocks, and server console output
                        </PrefDescription>
                    </PrefMeta>
                    <ControlGroup $wide>
                        {isModified('editorFont') && (
                            <ResetIconButton
                                type={'button'}
                                title={'Reset file editor font'}
                                aria-label={'Reset file editor font'}
                                data-luminol-ripple='false'
                                onClick={() => resetPreference('editorFont')}
                            >
                                <LuminolIcon icon={RotateCcw} size={13} reducedMotion={'always'} />
                            </ResetIconButton>
                        )}
                        <ControlSlot $mono>
                            <LuminolSelect
                                compact
                                chevron={'single'}
                                ariaLabel={'File editor font'}
                                value={preferences.editorFont}
                                options={EDITOR_FONT_OPTIONS}
                                onChange={(val) => updatePreference('editorFont', val as LuminolEditorFontSetting)}
                            />
                        </ControlSlot>
                    </ControlGroup>
                </PrefRow>

                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>Code font size</PrefTitleRow>
                        <PrefDescription>Text size for file editor and code in pixels</PrefDescription>
                    </PrefMeta>
                    <ControlGroup $wide>
                        {isModified('editorFontSize') && (
                            <ResetIconButton
                                type={'button'}
                                title={'Reset code font size'}
                                aria-label={'Reset code font size'}
                                data-luminol-ripple='false'
                                onClick={() => resetPreference('editorFontSize')}
                            >
                                <LuminolIcon icon={RotateCcw} size={13} reducedMotion={'always'} />
                            </ResetIconButton>
                        )}
                        <StepperBox role={'group'} aria-label={'Code font size'}>
                            <StepButton
                                type={'button'}
                                aria-label={'Decrease code font size'}
                                disabled={preferences.editorFontSize <= 11}
                                data-luminol-ripple='false'
                                onClick={() =>
                                    updatePreference('editorFontSize', Math.max(11, preferences.editorFontSize - 1))
                                }
                            >
                                <LuminolIcon icon={Minus} size={14} reducedMotion={'always'} />
                            </StepButton>
                            <StepValue>{preferences.editorFontSize}</StepValue>
                            <StepButton
                                type={'button'}
                                aria-label={'Increase code font size'}
                                disabled={preferences.editorFontSize >= 20}
                                data-luminol-ripple='false'
                                onClick={() =>
                                    updatePreference('editorFontSize', Math.min(20, preferences.editorFontSize + 1))
                                }
                            >
                                <LuminolIcon icon={Plus} size={14} reducedMotion={'always'} />
                            </StepButton>
                        </StepperBox>
                    </ControlGroup>
                </PrefRow>

                <PrefRow>
                    <PrefMeta>
                        <PrefTitleRow>Wrap long lines in file editor</PrefTitleRow>
                        <PrefDescription>
                            Automatically wrap long lines inside the file editor instead of horizontal scrolling
                        </PrefDescription>
                    </PrefMeta>
                    <ControlGroup>
                        <PillSwitch
                            type={'button'}
                            role={'switch'}
                            aria-checked={preferences.editorLineWrap}
                            aria-label={'Wrap long lines in file editor'}
                            $checked={preferences.editorLineWrap}
                            data-luminol-ripple='false'
                            onClick={() => updatePreference('editorLineWrap', !preferences.editorLineWrap)}
                        >
                            <PillThumb $checked={preferences.editorLineWrap} />
                        </PillSwitch>
                    </ControlGroup>
                </PrefRow>
            </PreferencesCard>
        </PreferencesPage>
    );
};

export default AccountPreferencesContainer;
