import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
import '@fontsource-variable/geist/wght.css';
import '@fontsource-variable/roboto-mono/wght.css';
import '@fontsource-variable/jetbrains-mono/wght.css';
import { resetAccountPreferences, saveAccountPreferences } from '@/api/account/preferences';

export type LuminolThemeSetting = 'system' | 'dark' | 'oled' | 'light';
export type LuminolResolvedTheme = 'dark' | 'oled' | 'light';
export type LuminolSidebarStyleSetting = 'default' | 'simple';
export type LuminolVisualModeSetting = 'modern' | 'optimize';
export type LuminolContrastSetting = 'off' | 'system' | 'on';
export type LuminolChatWidthSetting = 'compact' | 'default' | 'wide' | 'full';
export type LuminolUiFontSetting = 'inter' | 'geist' | 'system';
export type LuminolEditorFontSetting = 'system' | 'roboto-mono' | 'jetbrains-mono';

export interface LuminolPreferencesState {
    theme: LuminolThemeSetting;
    sidebarStyle: LuminolSidebarStyleSetting;
    quantumGlass: boolean;
    visualMode: LuminolVisualModeSetting;
    highContrast: LuminolContrastSetting;
    keepErrorsUntilDismissed: boolean;
    chatWidth: LuminolChatWidthSetting;
    uiFont: LuminolUiFontSetting;
    uiFontSize: number;
    editorFont: LuminolEditorFontSetting;
    editorFontSize: number;
    editorLineWrap: boolean;
}

export const DEFAULT_PREFERENCES: LuminolPreferencesState = {
    theme: 'dark',
    sidebarStyle: 'default',
    quantumGlass: false,
    visualMode: 'modern',
    highContrast: 'off',
    keepErrorsUntilDismissed: true,
    chatWidth: 'default',
    uiFont: 'geist',
    uiFontSize: 13,
    editorFont: 'jetbrains-mono',
    editorFontSize: 13,
    editorLineWrap: true,
};

const STORAGE_KEY = 'luminol:preferences:v1';

export const resolveUiFontStack = (uiFont: LuminolUiFontSetting): string => {
    switch (uiFont) {
        case 'inter':
            return "'Inter Variable', Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
        case 'system':
            return "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
        case 'geist':
        default:
            return "'Geist Variable', Geist, system-ui, -apple-system, 'Segoe UI', sans-serif";
    }
};

export const resolveEditorFontStack = (editorFont: LuminolEditorFontSetting): string => {
    switch (editorFont) {
        case 'roboto-mono':
            return "'Roboto Mono Variable', 'Roboto Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        case 'jetbrains-mono':
            return "'JetBrains Mono Variable', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
        case 'system':
        default:
            return "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace";
    }
};

export const resolveChatMaxWidthPx = (chatWidth: LuminolChatWidthSetting): number => {
    switch (chatWidth) {
        case 'compact':
            return 500;
        case 'wide':
            return 780;
        case 'full':
            return 960;
        case 'default':
        default:
            return 620;
    }
};

const clampInt = (val: unknown, min: number, max: number, fallback: number): number => {
    const num = typeof val === 'number' ? val : Number(val);
    if (!Number.isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, Math.round(num)));
};

const parsePreferencesObject = (parsed: Record<string, unknown>): LuminolPreferencesState => ({
    theme:
        parsed.theme === 'system' || parsed.theme === 'dark' || parsed.theme === 'oled' || parsed.theme === 'light'
            ? parsed.theme
            : DEFAULT_PREFERENCES.theme,
    sidebarStyle:
        parsed.sidebarStyle === 'default' || parsed.sidebarStyle === 'simple'
            ? parsed.sidebarStyle
            : DEFAULT_PREFERENCES.sidebarStyle,
    quantumGlass: typeof parsed.quantumGlass === 'boolean' ? parsed.quantumGlass : DEFAULT_PREFERENCES.quantumGlass,
    visualMode:
        parsed.visualMode === 'modern' || parsed.visualMode === 'optimize'
            ? parsed.visualMode
            : DEFAULT_PREFERENCES.visualMode,
    highContrast:
        parsed.highContrast === 'off' || parsed.highContrast === 'system' || parsed.highContrast === 'on'
            ? parsed.highContrast
            : DEFAULT_PREFERENCES.highContrast,
    keepErrorsUntilDismissed:
        typeof parsed.keepErrorsUntilDismissed === 'boolean'
            ? parsed.keepErrorsUntilDismissed
            : DEFAULT_PREFERENCES.keepErrorsUntilDismissed,
    chatWidth:
        parsed.chatWidth === 'compact' ||
        parsed.chatWidth === 'default' ||
        parsed.chatWidth === 'wide' ||
        parsed.chatWidth === 'full'
            ? parsed.chatWidth
            : DEFAULT_PREFERENCES.chatWidth,
    uiFont:
        parsed.uiFont === 'inter' || parsed.uiFont === 'geist' || parsed.uiFont === 'system'
            ? parsed.uiFont
            : DEFAULT_PREFERENCES.uiFont,
    uiFontSize: clampInt(parsed.uiFontSize, 12, 16, DEFAULT_PREFERENCES.uiFontSize),
    editorFont:
        parsed.editorFont === 'system' || parsed.editorFont === 'roboto-mono' || parsed.editorFont === 'jetbrains-mono'
            ? parsed.editorFont
            : DEFAULT_PREFERENCES.editorFont,
    editorFontSize: clampInt(parsed.editorFontSize, 11, 20, DEFAULT_PREFERENCES.editorFontSize),
    editorLineWrap:
        typeof parsed.editorLineWrap === 'boolean' ? parsed.editorLineWrap : DEFAULT_PREFERENCES.editorLineWrap,
});

export const readStoredPreferences = (): LuminolPreferencesState => {
    if (typeof window === 'undefined') return DEFAULT_PREFERENCES;

    try {
        const winUser = (window as unknown as { PterodactylUser?: { preferences?: unknown } }).PterodactylUser;
        if (winUser && winUser.preferences && typeof winUser.preferences === 'object') {
            const hydrated = parsePreferencesObject(winUser.preferences as Record<string, unknown>);
            try {
                window.localStorage.setItem(STORAGE_KEY, JSON.stringify(hydrated));
            } catch {
                // Ignore storage quota errors.
            }
            return hydrated;
        }

        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_PREFERENCES;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return DEFAULT_PREFERENCES;

        return parsePreferencesObject(parsed as Record<string, unknown>);
    } catch {
        return DEFAULT_PREFERENCES;
    }
};

const detectSystemTheme = (): LuminolResolvedTheme => {
    if (typeof window === 'undefined' || !window.matchMedia) {
        return 'dark';
    }
    // Default is dark unless the operating system explicitly reports light mode.
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
};

const detectSystemHighContrast = (): boolean => {
    if (typeof window === 'undefined' || !window.matchMedia) {
        return false;
    }
    return window.matchMedia('(prefers-contrast: more)').matches;
};

const applyPreferencesToDocument = (
    prefs: LuminolPreferencesState,
    resolvedTheme: LuminolResolvedTheme,
    resolvedHighContrast: boolean
) => {
    if (typeof document === 'undefined') return;

    const root = document.documentElement;
    root.setAttribute('data-luminol-mode', resolvedTheme);
    root.setAttribute('data-luminol-sidebar', prefs.sidebarStyle);
    root.setAttribute('data-luminol-glass', prefs.quantumGlass ? 'on' : 'off');
    root.setAttribute('data-luminol-visual', prefs.visualMode);
    root.setAttribute('data-luminol-contrast', resolvedHighContrast ? 'high' : 'normal');
    root.style.colorScheme = resolvedTheme === 'light' ? 'light' : 'dark';
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
        metaTheme.setAttribute(
            'content',
            resolvedTheme === 'oled' ? '#000000' : resolvedTheme === 'light' ? '#f5f5f7' : '#141414'
        );
    }
    root.style.setProperty('--luminol-ui-font', resolveUiFontStack(prefs.uiFont));
    root.style.setProperty('--luminol-ui-font-size', `${prefs.uiFontSize}px`);
    root.style.setProperty('--luminol-code-font', resolveEditorFontStack(prefs.editorFont));
    root.style.setProperty('--luminol-code-font-size', `${prefs.editorFontSize}px`);
    root.style.setProperty('--luminol-chat-max-width', `${resolveChatMaxWidthPx(prefs.chatWidth)}px`);
};

// Apply stored preferences before first React paint to eliminate theme/font flash on reload.
if (typeof document !== 'undefined') {
    const initial = readStoredPreferences();
    const initialTheme: LuminolResolvedTheme = initial.theme === 'system' ? detectSystemTheme() : initial.theme;
    const initialContrast =
        initial.highContrast === 'on' || (initial.highContrast === 'system' && detectSystemHighContrast());
    applyPreferencesToDocument(initial, initialTheme, initialContrast);
}

export interface LuminolPreferencesContextValue {
    preferences: LuminolPreferencesState;
    resolvedTheme: LuminolResolvedTheme;
    resolvedHighContrast: boolean;
    updatePreference: <K extends keyof LuminolPreferencesState>(key: K, value: LuminolPreferencesState[K]) => void;
    resetPreference: <K extends keyof LuminolPreferencesState>(key: K) => void;
    resetAllPreferences: () => void;
}

const LuminolPreferencesContext = createContext<LuminolPreferencesContextValue>({
    preferences: DEFAULT_PREFERENCES,
    resolvedTheme: 'dark',
    resolvedHighContrast: false,
    updatePreference: () => undefined,
    resetPreference: () => undefined,
    resetAllPreferences: () => undefined,
});

export const useLuminolPreferences = (): LuminolPreferencesContextValue => useContext(LuminolPreferencesContext);

export const LuminolPreferencesProvider: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
    const [preferences, setPreferences] = useState<LuminolPreferencesState>(() => readStoredPreferences());
    const [systemTheme, setSystemTheme] = useState<LuminolResolvedTheme>(() => detectSystemTheme());
    const [systemContrast, setSystemContrast] = useState<boolean>(() => detectSystemHighContrast());

    useEffect(() => {
        if (typeof window === 'undefined' || !window.matchMedia) return undefined;

        const schemeMq = window.matchMedia('(prefers-color-scheme: light)');
        const contrastMq = window.matchMedia('(prefers-contrast: more)');

        const onSchemeChange = () => setSystemTheme(schemeMq.matches ? 'light' : 'dark');
        const onContrastChange = () => setSystemContrast(contrastMq.matches);
        const onStorage = (e: StorageEvent) => {
            if (e.key === STORAGE_KEY) {
                setPreferences(readStoredPreferences());
            }
        };

        if (schemeMq.addEventListener) {
            schemeMq.addEventListener('change', onSchemeChange);
            contrastMq.addEventListener('change', onContrastChange);
        } else {
            schemeMq.addListener(onSchemeChange);
            contrastMq.addListener(onContrastChange);
        }
        window.addEventListener('storage', onStorage);

        return () => {
            if (schemeMq.removeEventListener) {
                schemeMq.removeEventListener('change', onSchemeChange);
                contrastMq.removeEventListener('change', onContrastChange);
            } else {
                schemeMq.removeListener(onSchemeChange);
                contrastMq.removeListener(onContrastChange);
            }
            window.removeEventListener('storage', onStorage);
        };
    }, []);

    const resolvedTheme: LuminolResolvedTheme = preferences.theme === 'system' ? systemTheme : preferences.theme;
    const resolvedHighContrast: boolean =
        preferences.highContrast === 'on' || (preferences.highContrast === 'system' && systemContrast);

    useLayoutEffect(() => {
        applyPreferencesToDocument(preferences, resolvedTheme, resolvedHighContrast);
    }, [preferences, resolvedTheme, resolvedHighContrast]);

    const syncTimerRef = useRef<number | null>(null);

    useEffect(
        () => () => {
            if (syncTimerRef.current !== null) {
                window.clearTimeout(syncTimerRef.current);
            }
        },
        []
    );

    const scheduleRemoteSync = useCallback((next: LuminolPreferencesState | null) => {
        if (typeof window === 'undefined') return;
        const isLoggedIn = Boolean((window as unknown as { PterodactylUser?: unknown }).PterodactylUser);
        if (!isLoggedIn) return;

        if (syncTimerRef.current !== null) {
            window.clearTimeout(syncTimerRef.current);
        }

        syncTimerRef.current = window.setTimeout(() => {
            syncTimerRef.current = null;
            const winUser = (window as unknown as { PterodactylUser?: { preferences?: unknown } }).PterodactylUser;
            if (winUser) {
                winUser.preferences = next;
            }
            if (next === null) {
                resetAccountPreferences().catch(() => undefined);
            } else {
                saveAccountPreferences(next).catch(() => undefined);
            }
        }, 300);
    }, []);

    const persist = useCallback((next: LuminolPreferencesState) => {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
            // Ignore storage quota errors in private browsing.
        }
    }, []);

    const updatePreference = useCallback(
        <K extends keyof LuminolPreferencesState>(key: K, value: LuminolPreferencesState[K]) => {
            setPreferences((prev) => {
                if (prev[key] === value) return prev;
                const next = { ...prev, [key]: value };
                persist(next);
                scheduleRemoteSync(next);
                return next;
            });
        },
        [persist, scheduleRemoteSync]
    );

    const resetPreference = useCallback(
        <K extends keyof LuminolPreferencesState>(key: K) => {
            updatePreference(key, DEFAULT_PREFERENCES[key]);
        },
        [updatePreference]
    );

    const resetAllPreferences = useCallback(() => {
        setPreferences(DEFAULT_PREFERENCES);
        persist(DEFAULT_PREFERENCES);
        scheduleRemoteSync(null);
    }, [persist, scheduleRemoteSync]);

    const contextValue = useMemo<LuminolPreferencesContextValue>(
        () => ({
            preferences,
            resolvedTheme,
            resolvedHighContrast,
            updatePreference,
            resetPreference,
            resetAllPreferences,
        }),
        [preferences, resolvedTheme, resolvedHighContrast, updatePreference, resetPreference, resetAllPreferences]
    );

    return <LuminolPreferencesContext.Provider value={contextValue}>{children}</LuminolPreferencesContext.Provider>;
};
