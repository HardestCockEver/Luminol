<!DOCTYPE html>
<html lang="en" data-luminol-mode="dark" data-luminol-sidebar="default">
    <head>
        <meta charset="utf-8">
        <meta http-equiv="X-UA-Compatible" content="IE=edge">
        <title>{{ config('app.name', 'Luminol') }} - @yield('title')</title>
        <meta content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" name="viewport">
        <meta name="_token" content="{{ csrf_token() }}">

        <link rel="apple-touch-icon" sizes="180x180" href="/favicons/apple-touch-icon.png">
        <link rel="icon" type="image/png" href="/favicons/favicon-32x32.png" sizes="32x32">
        <link rel="icon" type="image/png" href="/favicons/favicon-16x16.png" sizes="16x16">
        <link rel="manifest" href="/manifest.json">
        <meta name="mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-capable" content="yes">
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
        <meta name="apple-mobile-web-app-title" content="{{ config('app.name', 'Luminol') }}">
        <link rel="mask-icon" href="/favicons/safari-pinned-tab.svg" color="#3399ff">
        <link rel="shortcut icon" href="/favicons/favicon.ico">
        <meta name="msapplication-config" content="/favicons/browserconfig.xml">
        <meta name="theme-color" content="#141414">

        <script>
            (function () {
                try {
                    var serverPrefs = @json(optional(Auth::user())->resolvedPreferences() ?? []);
                    var raw = window.localStorage.getItem('luminol:preferences:v1');
                    var parsed = raw ? JSON.parse(raw) : null;
                    var prefTheme = (parsed && parsed.theme) ? parsed.theme : (serverPrefs.theme || 'dark');
                    var sidebarStyle = (parsed && parsed.sidebarStyle) ? parsed.sidebarStyle : (serverPrefs.sidebarStyle || 'default');
                    var mode = prefTheme === 'oled'
                        ? 'oled'
                        : prefTheme === 'light'
                        ? 'light'
                        : (prefTheme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
                    var root = document.documentElement;
                    var prefGlass = (parsed && typeof parsed.quantumGlass === 'boolean')
                        ? parsed.quantumGlass
                        : Boolean(serverPrefs && serverPrefs.quantumGlass);
                    root.setAttribute('data-luminol-mode', mode);
                    root.setAttribute('data-luminol-sidebar', sidebarStyle === 'simple' ? 'simple' : 'default');
                    root.setAttribute('data-luminol-glass', prefGlass ? 'on' : 'off');
                    root.style.colorScheme = mode === 'light' ? 'light' : 'dark';
                    var metaTheme = document.querySelector('meta[name="theme-color"]');
                    if (metaTheme) {
                        metaTheme.setAttribute('content', mode === 'oled' ? '#000000' : mode === 'light' ? '#f5f5f7' : '#141414');
                    }
                } catch (e) {
                    document.documentElement.setAttribute('data-luminol-mode', 'dark');
                }

                if ('serviceWorker' in navigator) {
                    window.addEventListener('load', function () {
                        navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
                    });
                }
            })();
        </script>

        <div id="lmHeadData">@include('layouts.scripts')</div>

        @section('scripts')
            {!! Theme::css('vendor/select2/select2.min.css?t={cache-version}') !!}
            {!! Theme::css('vendor/bootstrap/bootstrap.min.css?t={cache-version}') !!}
            {!! Theme::css('vendor/sweetalert/sweetalert.min.css?t={cache-version}') !!}
            {!! Theme::css('vendor/animate/animate.min.css?t={cache-version}') !!}
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css">
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/ionicons/2.0.1/css/ionicons.min.css">
            {!! Theme::css('css/luminol-admin.css?t=' . config('app.version', '0.1') . '.21') !!}
        @show
    </head>
    <body class="luminol-admin">
        <div id="lmProgressBar" class="lm-progress-bar is-visible" aria-hidden="true">
            <div id="lmProgressTrack" class="lm-progress-bar-track" style="width: 35%;"></div>
        </div>
        <div id="lmFullscreenLoader" class="lm-fullscreen-loader" aria-hidden="true">
            <span class="lm-spin-dots lm-spin-lg"><i></i><i></i><i></i><i></i></span>
        </div>
        @php
            $currentRoute = Route::currentRouteName() ?? '';
            $authUser = Auth::user();
        @endphp

        {{-- Topbar: 1:1 with Client NavigationBar.tsx --}}
        <header class="lm-topbar">
            <button type="button" id="lmSidebarToggle" class="lm-topbar-toggle" aria-label="Toggle navigation sidebar" aria-expanded="false" aria-controls="lmAdminSidebar">
                <svg class="lm-panel-open-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <rect width="18" height="18" x="3" y="3" rx="2"/>
                    <path d="M9 3v18"/>
                    <path d="m14 9 3 3-3 3"/>
                </svg>
                <svg class="lm-panel-close-icon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                    <rect width="18" height="18" x="3" y="3" rx="2"/>
                    <path d="M9 3v18"/>
                    <path d="m16 15-3-3 3-3"/>
                </svg>
            </button>

            <a href="{{ route('admin.index') }}" class="lm-topbar-brand">{{ config('app.name', 'Luminol') }}</a>

            <div class="lm-topbar-nav">
                <button type="button" id="lmThemeToggle" class="lm-topbar-icon-btn" title="Switch Dark / Black OLED / Light theme" aria-label="Switch theme">
                    <svg class="lm-icon-moon" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
                    </svg>
                    <svg class="lm-icon-sun" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="4"/>
                        <path d="M12 2v2M12 20v2m-7.07-14.93 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
                    </svg>
                </button>

                @if($authUser)
                    <div class="lm-profile-dropdown">
                        <button type="button" id="lmProfileTrigger" class="lm-topbar-icon-btn" aria-haspopup="menu" aria-expanded="false" aria-label="Account">
                            <span class="lm-topbar-avatar-ring">
                                <img src="{{ $authUser->display_avatar_url }}" alt="{{ $authUser->username }}">
                            </span>
                        </button>
                    </div>
                @endif
            </div>
        </header>

        @if($authUser)
            <div id="lmProfileMenu" class="lm-dropdown-panel" role="menu" aria-hidden="true">
                <div class="lm-dropdown-identity" style="--item-idx:0;">
                    <span class="lm-dropdown-avatar">
                        <img src="{{ $authUser->display_avatar_url }}" alt="{{ $authUser->username }}">
                    </span>
                    <div class="lm-dropdown-identity-text">
                        <p class="lm-dropdown-name">{{ $authUser->username }}</p>
                        <p class="lm-dropdown-email">{{ $authUser->email }}</p>
                    </div>
                </div>
                <div class="lm-dropdown-sep"></div>
                <a href="/account" class="lm-dropdown-item" role="menuitem" style="--item-idx:1;">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662"/></svg>
                    <span>Account Settings</span>
                </a>
                <a href="/account/preferences" class="lm-dropdown-item" role="menuitem" style="--item-idx:2;">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>
                    <span>Preferences</span>
                </a>
                <a href="/account/api" class="lm-dropdown-item" role="menuitem" style="--item-idx:3;">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" x2="20" y1="19" y2="19"/></svg>
                    <span>API Credentials</span>
                </a>
                <a href="/account/ssh" class="lm-dropdown-item" role="menuitem" style="--item-idx:4;">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>
                    <span>SSH Keys</span>
                </a>
                <a href="/account/activity" class="lm-dropdown-item" role="menuitem" style="--item-idx:5;">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/></svg>
                    <span>Activity</span>
                </a>
                <a href="{{ route('index') }}" class="lm-dropdown-item" role="menuitem" style="--item-idx:6;">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
                    <span>Client Panel</span>
                    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>
                </a>
                <div class="lm-dropdown-sep"></div>
                <button type="button" class="lm-dropdown-item lm-dropdown-danger js-logout-trigger" role="menuitem" style="--item-idx:7;">
                    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
                    <span>Log Out</span>
                </button>
            </div>
        @endif

        {{-- Shell: 1:1 with Client Dashboard Shell (AppSidebar.tsx + Main Content) --}}
        <div class="lm-shell">
            <div id="lmSidebarBackdrop" class="lm-sidebar-backdrop" aria-hidden="true"></div>

            @php
                $authPrefs = $authUser ? $authUser->resolvedPreferences() : ['theme' => 'dark', 'sidebarStyle' => 'default', 'quantumGlass' => false, 'keepErrorsUntilDismissed' => true];
            @endphp
            <aside id="lmAdminSidebar" class="lm-sidebar" aria-label="Admin navigation" data-auth-theme="{{ $authPrefs['theme'] }}" data-auth-sidebar="{{ $authPrefs['sidebarStyle'] }}" data-auth-glass="{{ !empty($authPrefs['quantumGlass']) ? 'on' : 'off' }}" data-auth-keep-errors="{{ !isset($authPrefs['keepErrorsUntilDismissed']) || $authPrefs['keepErrorsUntilDismissed'] ? '1' : '0' }}">
                <div class="lm-sidebar-inner">
                    <div class="lm-sidebar-brandbar">
                        <a href="{{ route('admin.index') }}" class="lm-sidebar-brandlink">{{ config('app.name', 'Luminol') }}</a>
                        <button type="button" id="lmSidebarClose" class="lm-sidebar-close" aria-label="Close navigation">
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                        </button>
                    </div>

                    @if($authUser)
                        <div class="lm-sidebar-user">
                            <div class="lm-sidebar-user-row">
                                <div class="lm-sidebar-avatar-wrap" title="{{ $authUser->username }} ({{ $authUser->email }})">
                                    <span class="lm-sidebar-avatar-frame">
                                        <img src="{{ $authUser->display_avatar_url }}" alt="{{ $authUser->username }}">
                                    </span>
                                    <span class="lm-sidebar-online-dot"></span>
                                </div>
                                <div class="lm-sidebar-user-text">
                                    <span class="lm-sidebar-eyebrow">Account</span>
                                    <p class="lm-sidebar-username" title="{{ $authUser->username }}">{{ $authUser->username }}</p>
                                    <p class="lm-sidebar-useremail" title="{{ $authUser->email }}">{{ $authUser->email }}</p>
                                </div>
                            </div>
                        </div>
                    @endif

                    <nav class="lm-sidebar-nav">
                        <div class="lm-nav-group">
                            <span class="lm-nav-label">Overview</span>
                            <a href="{{ route('admin.index') }}" class="lm-nav-item {{ $currentRoute === 'admin.index' ? 'active' : '' }}" data-route-prefix="admin.index" title="Overview">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
                                <span class="lm-nav-text">Overview</span>
                            </a>
                            <a href="{{ route('admin.settings') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.settings') ? 'active' : '' }}" data-route-prefix="admin.settings" title="Settings">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>
                                <span class="lm-nav-text">Settings</span>
                            </a>
                            <a href="{{ route('admin.api.index') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.api') ? 'active' : '' }}" data-route-prefix="admin.api" title="Application API">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                                <span class="lm-nav-text">Application API</span>
                            </a>
                        </div>

                        <div class="lm-nav-group">
                            <span class="lm-nav-label">Management</span>
                            <a href="{{ route('admin.servers') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.servers') ? 'active' : '' }}" data-route-prefix="admin.servers" title="Servers">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/></svg>
                                <span class="lm-nav-text">Servers</span>
                            </a>
                            <a href="{{ route('admin.users') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.users') ? 'active' : '' }}" data-route-prefix="admin.users" title="Users">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                                <span class="lm-nav-text">Users</span>
                            </a>
                            <a href="{{ route('admin.nodes') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.nodes') ? 'active' : '' }}" data-route-prefix="admin.nodes" title="Nodes">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/></svg>
                                <span class="lm-nav-text">Nodes</span>
                            </a>
                            <a href="{{ route('admin.locations') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.locations') ? 'active' : '' }}" data-route-prefix="admin.locations" title="Locations">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
                                <span class="lm-nav-text">Locations</span>
                            </a>
                            <a href="{{ route('admin.databases') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.databases') ? 'active' : '' }}" data-route-prefix="admin.databases" title="Databases">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></svg>
                                <span class="lm-nav-text">Databases</span>
                            </a>
                        </div>

                        <div class="lm-nav-group">
                            <span class="lm-nav-label">Service Management</span>
                            <a href="{{ route('admin.mounts') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.mounts') ? 'active' : '' }}" data-route-prefix="admin.mounts" title="Mounts">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                                <span class="lm-nav-text">Mounts</span>
                            </a>
                            <a href="{{ route('admin.nests') }}" class="lm-nav-item {{ (starts_with($currentRoute, 'admin.nests') || starts_with($currentRoute, 'admin.eggs')) ? 'active' : '' }}" data-route-prefix="admin.nests" title="Nests">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
                                <span class="lm-nav-text">Nests</span>
                            </a>
                        </div>

                        <div class="lm-nav-group">
                            <span class="lm-nav-label">Workspace</span>
                            <a href="{{ route('index') }}" class="lm-nav-item" data-no-spa="1" title="Back to Client Panel">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>
                                <span class="lm-nav-text">Client Panel</span>
                            </a>
                        </div>

                        <div class="lm-sidebar-footer">
                            <button type="button" id="logoutButton" class="lm-nav-item lm-nav-logout js-logout-trigger" title="Log Out">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
                                <span class="lm-nav-text">Log Out</span>
                            </button>
                        </div>
                    </nav>
                </div>
            </aside>

            <main id="lmMain" class="lm-main">
                <div id="lmContentLoader" class="lm-content-loader" aria-hidden="true">
                    <span class="lm-spin-dots"><i></i><i></i><i></i><i></i></span>
                </div>
                <div id="lmPageContainer" class="lm-page-container">
                    <header class="content-header">
                        @yield('content-header')
                    </header>

                    <section class="content">
                        <div class="lm-flash-payloads" hidden style="display:none !important;">
                            @if (count($errors) > 0)
                                <div data-lm-flash="error" data-lm-flash-title="Could not save changes">{{ implode(' • ', $errors->all()) }}</div>
                            @endif
                            @foreach (Alert::getMessages() as $type => $messages)
                                @foreach ($messages as $message)
                                    <div data-lm-flash="{{ $type === 'danger' ? 'error' : $type }}">{{ $message }}</div>
                                @endforeach
                            @endforeach
                        </div>

                        @yield('content')
                    </section>

                    <footer class="lm-page-footer">
                        Luminol <span>(Alpha)</span> &middot; v{{ config('app.version', '0.1') }}
                    </footer>
                </div>
            </main>
        </div>

        @section('footer-scripts')
            <script src="/js/keyboard.polyfill.js" type="application/javascript"></script>
            <script>keyboardeventKeyPolyfill.polyfill();</script>

            {!! Theme::js('vendor/jquery/jquery.min.js?t={cache-version}') !!}
            {!! Theme::js('vendor/sweetalert/sweetalert.min.js?t={cache-version}') !!}
            {!! Theme::js('vendor/bootstrap/bootstrap.min.js?t={cache-version}') !!}
            {!! Theme::js('vendor/bootstrap-notify/bootstrap-notify.min.js?t={cache-version}') !!}
            {!! Theme::js('vendor/select2/select2.full.min.js?t={cache-version}') !!}
            {!! Theme::js('js/admin/functions.js?t={cache-version}') !!}
            <script src="/js/autocomplete.js" type="application/javascript"></script>

            <script>
                (function () {
                    var _rawSetTimeout = window.setTimeout.bind(window);
                    var _rawClearTimeout = window.clearTimeout.bind(window);
                    var _rawSetInterval = window.setInterval.bind(window);
                    var _rawClearInterval = window.clearInterval.bind(window);

                    // Track page-level timers & XHRs so SPA navigation tears down recurring loops cleanly
                    var pageTimeouts = new Set();
                    var pageIntervals = new Set();
                    var pageXhrs = new Set();

                    window.setTimeout = function (fn, delay) {
                        var args = Array.prototype.slice.call(arguments, 2);
                        var id = _rawSetTimeout(function () {
                            pageTimeouts.delete(id);
                            if (typeof fn === 'function') fn.apply(window, args);
                        }, delay);
                        pageTimeouts.add(id);
                        return id;
                    };
                    window.clearTimeout = function (id) {
                        pageTimeouts.delete(id);
                        return _rawClearTimeout(id);
                    };
                    window.setInterval = function (fn, delay) {
                        var args = Array.prototype.slice.call(arguments, 2);
                        var id = _rawSetInterval(function () {
                            if (typeof fn === 'function') fn.apply(window, args);
                        }, delay);
                        pageIntervals.add(id);
                        return id;
                    };
                    window.clearInterval = function (id) {
                        pageIntervals.delete(id);
                        return _rawClearInterval(id);
                    };

                    var GLIDE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
                    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

                    var sidebar = document.getElementById('lmAdminSidebar');
                    var sidebarNav = sidebar ? sidebar.querySelector('.lm-sidebar-nav') : null;
                    var backdrop = document.getElementById('lmSidebarBackdrop');
                    var toggleBtn = document.getElementById('lmSidebarToggle');
                    var closeBtn = document.getElementById('lmSidebarClose');
                    var profileBtn = document.getElementById('lmProfileTrigger');
                    var profileMenu = document.getElementById('lmProfileMenu');
                    var themeBtn = document.getElementById('lmThemeToggle');
                    var progressBar = document.getElementById('lmProgressBar');
                    var progressTrack = document.getElementById('lmProgressTrack');
                    var mainEl = document.getElementById('lmMain');
                    var contentLoader = document.getElementById('lmContentLoader');
                    var fullscreenLoader = document.getElementById('lmFullscreenLoader');
                    var lastClickedSubmitBtn = null;

                    /* ----------------------------------------------------------
                     * 1. Top Progress Bar & Centered 4-Dot Spinner
                     * ---------------------------------------------------------- */
                    var lmProgress = (function () {
                        var current = 35;
                        var trickleTimer = null;
                        var hideTimer = null;
                        var resetTimer = null;
                        var spinnerTimer = null;

                        function setWidth(pct) {
                            current = pct;
                            if (progressTrack) progressTrack.style.width = pct + '%';
                        }

                        function start(withContentSpinner) {
                            if (hideTimer) { _rawClearTimeout(hideTimer); hideTimer = null; }
                            if (resetTimer) { _rawClearTimeout(resetTimer); resetTimer = null; }
                            if (trickleTimer) { _rawClearInterval(trickleTimer); trickleTimer = null; }
                            if (spinnerTimer) { _rawClearTimeout(spinnerTimer); spinnerTimer = null; }

                            if (progressBar) {
                                progressBar.style.transition = 'opacity 140ms ease';
                                progressBar.classList.add('is-visible');
                            }
                            if (progressTrack) {
                                progressTrack.style.transition = 'none';
                                setWidth(18);
                                void progressTrack.offsetWidth;
                                progressTrack.style.transition = 'width 320ms cubic-bezier(0.22, 0.61, 0.36, 1)';
                                setWidth(40);
                            }

                            trickleTimer = _rawSetInterval(function () {
                                if (current < 90) {
                                    setWidth(Math.min(90, current + Math.max(0.6, (90 - current) * 0.08)));
                                }
                            }, 200);

                            if (withContentSpinner) {
                                spinnerTimer = _rawSetTimeout(function () {
                                    if (mainEl) mainEl.classList.add('is-loading');
                                    if (contentLoader) contentLoader.classList.add('is-visible');
                                }, 95);
                            }
                        }

                        function done() {
                            if (trickleTimer) { _rawClearInterval(trickleTimer); trickleTimer = null; }
                            if (spinnerTimer) { _rawClearTimeout(spinnerTimer); spinnerTimer = null; }
                            if (mainEl) mainEl.classList.remove('is-loading');
                            if (contentLoader) contentLoader.classList.remove('is-visible');
                            if (fullscreenLoader) fullscreenLoader.classList.remove('is-visible');

                            setWidth(100);
                            hideTimer = _rawSetTimeout(function () {
                                if (progressBar) progressBar.classList.remove('is-visible');
                            }, 220);
                            resetTimer = _rawSetTimeout(function () {
                                if (progressTrack) {
                                    progressTrack.style.transition = 'none';
                                    setWidth(0);
                                }
                            }, 440);
                        }

                        return { start: start, done: done };
                    })();

                    if (document.readyState === 'complete') {
                        lmProgress.done();
                    } else {
                        window.addEventListener('load', function () { lmProgress.done(); });
                        _rawSetTimeout(function () { lmProgress.done(); }, 800);
                    }

                    /* ----------------------------------------------------------
                     * 2. Shell Controls: Sidebar Drawer, Profile Menu, Theme, Logout
                     * ---------------------------------------------------------- */
                    function setSidebarOpen(open) {
                        if (!sidebar || !backdrop) return;
                        sidebar.classList.toggle('is-open', open);
                        backdrop.classList.toggle('is-open', open);
                        if (toggleBtn) {
                            toggleBtn.classList.toggle('is-open', open);
                            toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
                        }
                        document.body.style.overflow = open && window.innerWidth < 1024 ? 'hidden' : '';
                    }

                    if (toggleBtn) {
                        toggleBtn.addEventListener('click', function () {
                            setSidebarOpen(!sidebar.classList.contains('is-open'));
                        });
                    }
                    if (closeBtn) {
                        closeBtn.addEventListener('click', function () { setSidebarOpen(false); });
                    }
                    if (backdrop) {
                        backdrop.addEventListener('click', function () { setSidebarOpen(false); });
                    }

                    function setProfileOpen(open) {
                        if (!profileMenu || !profileBtn) return;
                        profileMenu.classList.toggle('is-open', open);
                        profileMenu.setAttribute('aria-hidden', open ? 'false' : 'true');
                        profileBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
                    }

                    if (profileBtn && profileMenu) {
                        profileBtn.addEventListener('click', function (e) {
                            e.stopPropagation();
                            setProfileOpen(!profileMenu.classList.contains('is-open'));
                        });
                        document.addEventListener('click', function (e) {
                            if (e.target && e.target.closest && e.target.closest('.lm-avatar-lightbox')) return;
                            if (!profileMenu.contains(e.target) && e.target !== profileBtn) {
                                setProfileOpen(false);
                            }
                        });
                    }

                    document.addEventListener('keydown', function (e) {
                        if (e.key === 'Escape') {
                            setSidebarOpen(false);
                            setProfileOpen(false);
                        }
                    });

                    window.addEventListener('resize', function () {
                        if (window.innerWidth >= 1024) {
                            document.body.style.overflow = '';
                        }
                    });

                    if (themeBtn) {
                        themeBtn.addEventListener('click', function () {
                            var root = document.documentElement;
                            var cur = root.getAttribute('data-luminol-mode') || 'dark';
                            var next = cur === 'dark' ? 'oled' : (cur === 'oled' ? 'light' : 'dark');
                            root.setAttribute('data-luminol-mode', next);
                            root.style.colorScheme = next === 'light' ? 'light' : 'dark';
                            var metaTheme = document.querySelector('meta[name="theme-color"]');
                            if (metaTheme) {
                                metaTheme.setAttribute('content', next === 'oled' ? '#000000' : next === 'light' ? '#f5f5f7' : '#141414');
                            }
                            try {
                                var raw = window.localStorage.getItem('luminol:preferences:v1');
                                var prefs = raw ? JSON.parse(raw) : {};
                                prefs.theme = next;
                                window.localStorage.setItem('luminol:preferences:v1', JSON.stringify(prefs));
                            } catch (err) {}
                        });
                    }

                    $('.js-logout-trigger').on('click', function (event) {
                        event.preventDefault();
                        setProfileOpen(false);
                        swal({
                            title: 'Log out of Luminol?',
                            text: 'You will be signed out of your current session.',
                            type: 'warning',
                            showCancelButton: true,
                            confirmButtonColor: '#e11d48',
                            confirmButtonText: 'Log out',
                            cancelButtonText: 'Cancel'
                        }, function () {
                            if (fullscreenLoader) fullscreenLoader.classList.add('is-visible');
                            lmProgress.start(false);
                            $.ajax({
                                type: 'POST',
                                url: '{{ route('auth.logout') }}',
                                data: { _token: document.querySelector('meta[name="_token"]').getAttribute('content') },
                                complete: function () {
                                    window.location.href = '{{ route('auth.login') }}';
                                }
                            });
                        });
                    });

                    // Strip Bootstrap 3 stuck .focus class after pointer click
                    document.addEventListener('click', function (e) {
                        var btn = e.target && e.target.closest ? e.target.closest('.btn') : null;
                        if (btn) {
                            _rawSetTimeout(function () {
                                btn.classList.remove('focus');
                                if (document.activeElement === btn && btn.blur) btn.blur();
                            }, 0);
                        }
                    });

                    /* ----------------------------------------------------------
                     * 3. Sidebar Vertical Sliding Glider (Persistent Across SPA Swaps)
                     * ---------------------------------------------------------- */
                    var sbGlider = null;
                    function getNavRelOffset(item) {
                        var navRect = sidebarNav.getBoundingClientRect();
                        var itemRect = item.getBoundingClientRect();
                        return {
                            left: Math.round(itemRect.left - navRect.left),
                            top: Math.round(itemRect.top - navRect.top),
                            width: Math.round(itemRect.width),
                            height: Math.round(itemRect.height)
                        };
                    }

                    function moveSidebarGlider(item, animate) {
                        if (!sidebarNav || !sbGlider) return;
                        if (!item || item.offsetWidth === 0) {
                            sbGlider.style.opacity = '0';
                            return;
                        }
                        var pos = getNavRelOffset(item);
                        sbGlider.style.transition = (animate && !reduceMotion)
                            ? 'transform 340ms ' + GLIDE_EASE + ', width 240ms ' + GLIDE_EASE + ', height 240ms ' + GLIDE_EASE + ', opacity 150ms ease'
                            : 'none';
                        sbGlider.style.opacity = '1';
                        sbGlider.style.width = pos.width + 'px';
                        sbGlider.style.height = pos.height + 'px';
                        sbGlider.style.transform = 'translate3d(' + pos.left + 'px, ' + pos.top + 'px, 0)';
                    }

                    if (sidebarNav) {
                        sbGlider = document.createElement('span');
                        sbGlider.className = 'lm-sidebar-glider';
                        sbGlider.setAttribute('aria-hidden', 'true');
                        sidebarNav.insertBefore(sbGlider, sidebarNav.firstChild);
                        sidebarNav.classList.add('has-lm-glider');
                        moveSidebarGlider(sidebarNav.querySelector('.lm-nav-item.active'), false);

                        if (window.ResizeObserver) {
                            new ResizeObserver(function () {
                                moveSidebarGlider(sidebarNav.querySelector('.lm-nav-item.active'), false);
                            }).observe(sidebarNav);
                        }
                    }

                    /* ----------------------------------------------------------
                     * 4. LuminolSelect Controller (1:1 with LuminolSelect.tsx)
                     * ---------------------------------------------------------- */
                    var activeSelectDropdown = null;

                    function closeActiveSelectDropdown() {
                        if (!activeSelectDropdown) return;
                        var closing = activeSelectDropdown;
                        activeSelectDropdown = null;
                        closing.trigger.classList.remove('is-open');
                        closing.trigger.setAttribute('aria-expanded', 'false');
                        closing.menu.classList.add('is-closing');
                        _rawSetTimeout(function () {
                            if (closing.menu.parentNode) {
                                closing.menu.parentNode.removeChild(closing.menu);
                            }
                        }, 140);
                    }

                    function positionSelectMenu(trigger, menu, listEl, searchable) {
                        var rect = trigger.getBoundingClientRect();
                        var vw = document.documentElement.clientWidth || window.innerWidth;
                        var vh = window.innerHeight;
                        var margin = 8;
                        var viewportMaxW = Math.max(160, vw - margin * 2);
                        var minW = Math.min(Math.max(Math.round(rect.width), 190), viewportMaxW);
                        var maxW = Math.min(Math.max(Math.round(rect.width), 360), viewportMaxW);

                        menu.style.minWidth = minW + 'px';
                        menu.style.maxWidth = maxW + 'px';

                        var measuredW = Math.min(menu.offsetWidth || minW, maxW);
                        var left = Math.round(Math.min(Math.max(rect.left, margin), Math.max(margin, vw - measuredW - margin)));
                        var chromeH = searchable ? 48 : 10;
                        var desiredH = Math.min(264, (listEl ? listEl.scrollHeight : 180)) + chromeH;

                        var spaceBelow = vh - rect.bottom - margin - 6;
                        var spaceAbove = rect.top - margin - 6;
                        var upward = spaceBelow < Math.min(220, desiredH) && spaceAbove > spaceBelow;
                        var availH = upward ? spaceAbove : spaceBelow;
                        var listMaxH = Math.round(Math.max(96, Math.min(264, availH - chromeH)));

                        if (listEl) listEl.style.maxHeight = listMaxH + 'px';
                        menu.classList.toggle('is-upward', upward);
                        menu.style.left = left + 'px';
                        if (upward) {
                            menu.style.top = 'auto';
                            menu.style.bottom = Math.round(Math.max(margin, vh - rect.top + 6)) + 'px';
                        } else {
                            menu.style.bottom = 'auto';
                            menu.style.top = Math.round(Math.max(margin, rect.bottom + 6)) + 'px';
                        }
                    }

                    function upgradePageSelects(scopeEl) {
                        var root = scopeEl || document;
                        root.querySelectorAll('select.form-control').forEach(function (select) {
                            if (
                                select.multiple ||
                                select.classList.contains('select2-hidden-accessible') ||
                                select.hasAttribute('data-native-select') ||
                                select.getAttribute('data-lm-select') === '1'
                            ) {
                                return;
                            }

                            select.setAttribute('data-lm-select', '1');
                            select.style.display = 'none';

                            var wrapper = document.createElement('div');
                            wrapper.className = 'lm-select';

                            var trigger = document.createElement('button');
                            trigger.type = 'button';
                            trigger.className = 'lm-select-trigger';
                            trigger.setAttribute('aria-haspopup', 'listbox');
                            trigger.setAttribute('aria-expanded', 'false');
                            trigger.disabled = select.disabled;

                            var labelSpan = document.createElement('span');
                            labelSpan.className = 'lm-select-label';

                            var chevronWrap = document.createElement('span');
                            chevronWrap.className = 'lm-select-chevron';
                            chevronWrap.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7 15 5 5 5-5"/><path d="m7 9 5-5 5 5"/></svg>';

                            function syncLabel() {
                                var opt = select.options[select.selectedIndex];
                                labelSpan.textContent = opt ? opt.textContent : '';
                                trigger.disabled = select.disabled;
                            }

                            syncLabel();
                            trigger.appendChild(labelSpan);
                            trigger.appendChild(chevronWrap);
                            wrapper.appendChild(trigger);
                            select.parentNode.insertBefore(wrapper, select.nextSibling);

                            $(select).on('change.lmSelect', syncLabel);

                            trigger.addEventListener('click', function (e) {
                                e.preventDefault();
                                e.stopPropagation();
                                if (trigger.disabled) return;

                                if (activeSelectDropdown && activeSelectDropdown.trigger === trigger) {
                                    closeActiveSelectDropdown();
                                    return;
                                }

                                closeActiveSelectDropdown();

                                var searchable = select.options.length >= 7;
                                var menu = document.createElement('div');
                                menu.className = 'lm-select-menu';

                                var listEl = document.createElement('div');
                                listEl.className = 'lm-select-list';
                                listEl.setAttribute('role', 'listbox');
                                menu.appendChild(listEl);

                                var highlightedIdx = Math.max(0, select.selectedIndex);
                                var renderedButtons = [];

                                function setHighlighted(i) {
                                    highlightedIdx = i;
                                    renderedButtons.forEach(function (entry, k) {
                                        entry.btn.classList.toggle('is-highlighted', k === i);
                                    });
                                }

                                function renderOptions(queryStr) {
                                    listEl.innerHTML = '';
                                    renderedButtons = [];
                                    var q = (queryStr || '').trim().toLowerCase();

                                    Array.prototype.forEach.call(select.options, function (opt, origIdx) {
                                        if (opt.disabled && opt.hidden) return;
                                        var labelTxt = opt.textContent || '';
                                        if (q && labelTxt.toLowerCase().indexOf(q) === -1) return;

                                        var curRenderIdx = renderedButtons.length;
                                        var isSel = origIdx === select.selectedIndex;
                                        var item = document.createElement('button');
                                        item.type = 'button';
                                        item.className = 'lm-select-option' + (isSel ? ' is-selected' : '');
                                        item.setAttribute('role', 'option');
                                        item.setAttribute('aria-selected', isSel ? 'true' : 'false');
                                        item.disabled = opt.disabled;

                                        var txt = document.createElement('span');
                                        txt.className = 'lm-select-option-text';
                                        txt.textContent = labelTxt;

                                        var checkSlot = document.createElement('span');
                                        checkSlot.className = 'lm-select-check';
                                        checkSlot.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>';

                                        item.appendChild(txt);
                                        item.appendChild(checkSlot);

                                        item.addEventListener('mouseenter', function () {
                                            if (!opt.disabled) setHighlighted(curRenderIdx);
                                        });

                                        item.addEventListener('click', function (ev) {
                                            ev.preventDefault();
                                            ev.stopPropagation();
                                            if (opt.disabled) return;
                                            if (select.selectedIndex !== origIdx) {
                                                select.selectedIndex = origIdx;
                                                syncLabel();
                                                select.dispatchEvent(new Event('change', { bubbles: true }));
                                                $(select).trigger('change');
                                            }
                                            closeActiveSelectDropdown();
                                        });

                                        renderedButtons.push({ btn: item, origIdx: origIdx, disabled: opt.disabled });
                                        listEl.appendChild(item);
                                    });

                                    if (renderedButtons.length === 0) {
                                        var empty = document.createElement('div');
                                        empty.className = 'lm-select-empty';
                                        empty.textContent = 'No results';
                                        listEl.appendChild(empty);
                                    } else {
                                        var selRenderIdx = 0;
                                        renderedButtons.forEach(function (entry, k) {
                                            if (entry.origIdx === select.selectedIndex) selRenderIdx = k;
                                        });
                                        setHighlighted(q ? 0 : selRenderIdx);
                                    }
                                }

                                renderOptions('');

                                var searchInput = null;
                                if (searchable) {
                                    var sRow = document.createElement('div');
                                    sRow.className = 'lm-select-search-row';
                                    sRow.innerHTML = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';
                                    searchInput = document.createElement('input');
                                    searchInput.type = 'text';
                                    searchInput.className = 'lm-select-search-input';
                                    searchInput.placeholder = 'Search…';
                                    searchInput.setAttribute('aria-label', 'Search options');
                                    searchInput.addEventListener('input', function () {
                                        renderOptions(searchInput.value);
                                        positionSelectMenu(trigger, menu, listEl, searchable);
                                    });
                                    sRow.appendChild(searchInput);
                                    menu.appendChild(sRow);
                                }

                                menu.addEventListener('keydown', function (ke) {
                                    if (ke.key === 'ArrowDown' && renderedButtons.length) {
                                        ke.preventDefault();
                                        var next = (highlightedIdx + 1) % renderedButtons.length;
                                        setHighlighted(next);
                                        renderedButtons[next].btn.scrollIntoView({ block: 'nearest' });
                                    } else if (ke.key === 'ArrowUp' && renderedButtons.length) {
                                        ke.preventDefault();
                                        var prev = (highlightedIdx - 1 + renderedButtons.length) % renderedButtons.length;
                                        setHighlighted(prev);
                                        renderedButtons[prev].btn.scrollIntoView({ block: 'nearest' });
                                    } else if (ke.key === 'Enter' && renderedButtons[highlightedIdx]) {
                                        ke.preventDefault();
                                        renderedButtons[highlightedIdx].btn.click();
                                    }
                                });

                                document.body.appendChild(menu);
                                positionSelectMenu(trigger, menu, listEl, searchable);
                                trigger.classList.add('is-open');
                                trigger.setAttribute('aria-expanded', 'true');
                                activeSelectDropdown = { trigger: trigger, menu: menu, listEl: listEl, searchable: searchable };

                                var selectedEl = listEl.querySelector('.is-selected');
                                if (selectedEl && selectedEl.scrollIntoView) {
                                    selectedEl.scrollIntoView({ block: 'nearest' });
                                }
                                if (searchInput) {
                                    searchInput.focus({ preventScroll: true });
                                }
                            });
                        });
                    }

                    document.addEventListener('pointerdown', function (e) {
                        if (!activeSelectDropdown) return;
                        if (!activeSelectDropdown.trigger.contains(e.target) && !activeSelectDropdown.menu.contains(e.target)) {
                            closeActiveSelectDropdown();
                        }
                    }, true);

                    document.addEventListener('keydown', function (e) {
                        if (e.key === 'Escape' && activeSelectDropdown) {
                            closeActiveSelectDropdown();
                        }
                    });

                    window.addEventListener('resize', function () {
                        if (activeSelectDropdown) {
                            positionSelectMenu(activeSelectDropdown.trigger, activeSelectDropdown.menu, activeSelectDropdown.listEl, activeSelectDropdown.searchable);
                        }
                    });

                    window.addEventListener('scroll', function (e) {
                        if (!activeSelectDropdown) return;
                        if (activeSelectDropdown.menu.contains(e.target)) return;
                        positionSelectMenu(activeSelectDropdown.trigger, activeSelectDropdown.menu, activeSelectDropdown.listEl, activeSelectDropdown.searchable);
                    }, true);

                    /* ----------------------------------------------------------
                     * 5. Page Segmented Button & Tab Gliders
                     * ---------------------------------------------------------- */
                    function computeTabSig(tabList, listIdx) {
                        var links = Array.prototype.slice.call(tabList.querySelectorAll('li > a'));
                        return 'lm:tab-glide:' + listIdx + ':' + links.map(function (a) {
                            return (a.textContent || '').trim();
                        }).join('|');
                    }

                    function upgradePageGliders(scopeEl) {
                        var root = scopeEl || document;

                        root.querySelectorAll('.btn-group[data-toggle="buttons"]').forEach(function (group) {
                            if (group.querySelector('.lm-segmented-glider')) return;
                            var glider = document.createElement('span');
                            glider.className = 'lm-segmented-glider';
                            glider.setAttribute('aria-hidden', 'true');
                            group.insertBefore(glider, group.firstChild);
                            group.classList.add('has-lm-glider');

                            function syncSegmented(animate) {
                                var active = group.querySelector('.btn.active');
                                if (!active || active.offsetWidth === 0) {
                                    glider.style.opacity = '0';
                                    return;
                                }
                                glider.style.transition = (animate && !reduceMotion)
                                    ? 'transform 360ms ' + GLIDE_EASE + ', width 360ms ' + GLIDE_EASE + ', height 220ms ease, opacity 150ms ease'
                                    : 'none';
                                glider.style.opacity = '1';
                                glider.style.width = active.offsetWidth + 'px';
                                glider.style.height = active.offsetHeight + 'px';
                                glider.style.transform = 'translate3d(' + active.offsetLeft + 'px, ' + active.offsetTop + 'px, 0)';
                            }

                            syncSegmented(false);

                            group.addEventListener('click', function (e) {
                                var targetBtn = e.target.closest ? e.target.closest('.btn') : null;
                                if (!targetBtn || !group.contains(targetBtn)) return;
                                requestAnimationFrame(function () { syncSegmented(true); });
                            });

                            if (window.ResizeObserver) {
                                new ResizeObserver(function () { syncSegmented(false); }).observe(group);
                            }
                        });

                        root.querySelectorAll('.nav-tabs-custom > .nav-tabs').forEach(function (tabList, listIdx) {
                            if (tabList.querySelector('.lm-tab-glider')) return;
                            var sig = computeTabSig(tabList, listIdx);

                            var glider = document.createElement('span');
                            glider.className = 'lm-tab-glider';
                            glider.setAttribute('aria-hidden', 'true');
                            tabList.insertBefore(glider, tabList.firstChild);
                            tabList.classList.add('has-lm-glider');

                            function moveTabGlider(li, animate) {
                                var anchor = li ? li.querySelector('a') : null;
                                if (!li || !anchor || li.offsetWidth === 0) {
                                    glider.style.opacity = '0';
                                    return;
                                }
                                glider.classList.toggle('is-danger', li.classList.contains('tab-danger'));
                                glider.style.transition = (animate && !reduceMotion)
                                    ? 'transform 380ms ' + GLIDE_EASE + ', width 380ms ' + GLIDE_EASE + ', background-color 200ms ease, border-color 200ms ease, opacity 150ms ease'
                                    : 'none';
                                glider.style.opacity = '1';
                                glider.style.width = li.offsetWidth + 'px';
                                glider.style.height = li.offsetHeight + 'px';
                                glider.style.transform = 'translate3d(' + li.offsetLeft + 'px, ' + li.offsetTop + 'px, 0)';
                            }

                            var currentActive = tabList.querySelector('li.active');
                            var animatedFromPrev = false;
                            try {
                                var rawPrev = window.sessionStorage.getItem(sig);
                                if (rawPrev && currentActive && !reduceMotion) {
                                    var prev = JSON.parse(rawPrev);
                                    window.sessionStorage.removeItem(sig);
                                    if (prev && (Date.now() - prev.ts) < 2500 && Math.abs(prev.left - currentActive.offsetLeft) > 2) {
                                        glider.style.transition = 'none';
                                        glider.style.opacity = '1';
                                        glider.style.width = prev.width + 'px';
                                        glider.style.height = prev.height + 'px';
                                        glider.style.transform = 'translate3d(' + prev.left + 'px, ' + prev.top + 'px, 0)';
                                        void glider.offsetWidth;
                                        moveTabGlider(currentActive, true);
                                        animatedFromPrev = true;
                                    }
                                }
                            } catch (err) {}

                            if (!animatedFromPrev) {
                                moveTabGlider(currentActive, false);
                            }

                            $(tabList).on('shown.bs.tab', 'a[data-toggle="tab"]', function (e) {
                                var li = e.target && e.target.parentNode;
                                if (li) moveTabGlider(li, true);
                            });

                            if (window.ResizeObserver) {
                                new ResizeObserver(function () {
                                    moveTabGlider(tabList.querySelector('li.active'), false);
                                }).observe(tabList);
                            }
                        });
                    }

                    /* ----------------------------------------------------------
                     * 6. Shared-Element FLIP Avatar Zoom Lightbox
                     * ---------------------------------------------------------- */
                    (function initAvatarLightbox() {
                        var activeBox = null;

                        function computeDelta(sourceEl, targetSize) {
                            if (!sourceEl) return { dx: 0, dy: 0, scale: 0.84, valid: false };
                            var rect = sourceEl.getBoundingClientRect();
                            if (rect.width <= 0 || rect.height <= 0) return { dx: 0, dy: 0, scale: 0.84, valid: false };
                            var cx = window.innerWidth / 2;
                            var cy = window.innerHeight / 2;
                            return {
                                dx: (rect.left + rect.width / 2) - cx,
                                dy: (rect.top + rect.height / 2) - cy,
                                scale: Math.max(0.08, rect.width / targetSize),
                                valid: true
                            };
                        }

                        function closeAvatarZoom() {
                            if (!activeBox) return;
                            var closing = activeBox;
                            activeBox = null;

                            var sizeNow = Math.min(264, Math.round(Math.min(window.innerWidth, window.innerHeight) * 0.68));
                            var delta = computeDelta(closing.sourceEl, sizeNow);
                            closing.overlay.classList.remove('is-visible');
                            closing.stage.style.transition = 'transform 240ms cubic-bezier(0.4, 0, 0.2, 1), opacity 200ms ease';
                            closing.stage.style.opacity = delta.valid ? '0.35' : '0';
                            closing.stage.style.transform = delta.valid
                                ? 'translate3d(' + delta.dx + 'px, ' + delta.dy + 'px, 0) scale(' + delta.scale + ')'
                                : 'translate3d(0, 8px, 0) scale(0.86)';

                            _rawSetTimeout(function () {
                                if (closing.overlay.parentNode) {
                                    closing.overlay.parentNode.removeChild(closing.overlay);
                                }
                            }, 245);
                        }

                        function openAvatarZoom(sourceEl, src, captionText) {
                            if (!src) return;
                            closeAvatarZoom();

                            var sizeNow = Math.min(264, Math.round(Math.min(window.innerWidth, window.innerHeight) * 0.68));
                            var delta = computeDelta(sourceEl, sizeNow);

                            var overlay = document.createElement('div');
                            overlay.className = 'lm-avatar-lightbox';

                            var closeBtn = document.createElement('button');
                            closeBtn.type = 'button';
                            closeBtn.className = 'lm-avatar-lightbox-close';
                            closeBtn.setAttribute('aria-label', 'Close avatar preview');
                            closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

                            var stage = document.createElement('div');
                            stage.className = 'lm-avatar-lightbox-stage';
                            stage.style.width = sizeNow + 'px';
                            stage.style.height = sizeNow + 'px';
                            stage.style.opacity = '0.85';
                            stage.style.transition = 'none';
                            stage.style.transform = 'translate3d(' + delta.dx + 'px, ' + delta.dy + 'px, 0) scale(' + delta.scale + ')';

                            var img = document.createElement('img');
                            img.src = src;
                            img.alt = captionText || 'Avatar';
                            stage.appendChild(img);

                            overlay.appendChild(closeBtn);
                            overlay.appendChild(stage);

                            if (captionText) {
                                var cap = document.createElement('div');
                                cap.className = 'lm-avatar-lightbox-caption';
                                cap.textContent = captionText;
                                overlay.appendChild(cap);
                            }

                            stage.addEventListener('click', function (ev) { ev.stopPropagation(); });
                            closeBtn.addEventListener('click', function (ev) { ev.stopPropagation(); closeAvatarZoom(); });
                            overlay.addEventListener('click', function (ev) { ev.stopPropagation(); closeAvatarZoom(); });

                            document.body.appendChild(overlay);
                            activeBox = { overlay: overlay, stage: stage, sourceEl: sourceEl };

                            requestAnimationFrame(function () {
                                requestAnimationFrame(function () {
                                    overlay.classList.add('is-visible');
                                    stage.style.transition = 'transform 360ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease';
                                    stage.style.opacity = '1';
                                    stage.style.transform = 'translate3d(0, 0, 0) scale(1)';
                                });
                            });
                        }

                        window.lmOpenAvatarZoom = openAvatarZoom;

                        document.addEventListener('click', function (e) {
                            if (!e.target || !e.target.closest) return;

                            var explicitBtn = e.target.closest('[data-avatar-zoom-target]');
                            if (explicitBtn) {
                                e.preventDefault();
                                e.stopPropagation();
                                var targetSel = explicitBtn.getAttribute('data-avatar-zoom-target');
                                var targetEl = targetSel ? document.querySelector(targetSel) : null;
                                var targetImg = targetEl ? (targetEl.tagName === 'IMG' ? targetEl : targetEl.querySelector('img')) : null;
                                if (targetImg) openAvatarZoom(targetEl, targetImg.src, targetImg.alt || '');
                                return;
                            }

                            if (e.target.closest('#lmProfileTrigger') || e.target.closest('.select2-container') || e.target.closest('.select2-dropdown')) {
                                return;
                            }

                            var avatarFrame = e.target.closest('.lm-dropdown-avatar, .lm-sidebar-avatar-frame, .lm-identity-avatar, .lm-avatar-row-img');
                            if (!avatarFrame) return;

                            var imgEl = avatarFrame.tagName === 'IMG' ? avatarFrame : avatarFrame.querySelector('img');
                            if (!imgEl || !imgEl.src) return;

                            e.preventDefault();
                            e.stopPropagation();
                            openAvatarZoom(avatarFrame, imgEl.src, imgEl.alt || '');
                        }, true);

                        window.addEventListener('keydown', function (e) {
                            if (e.key === 'Escape' && activeBox) {
                                e.preventDefault();
                                e.stopImmediatePropagation();
                                closeAvatarZoom();
                            }
                        }, true);
                    })();

                    /* ----------------------------------------------------------
                     * 7. jQuery AJAX Progress Tracking
                     * ---------------------------------------------------------- */
                    $(document).on('ajaxSend', function (_event, xhr, settings) {
                        var u = (settings && settings.url) ? String(settings.url) : '';
                        if (u.indexOf('/auth/logout') === -1) {
                            pageXhrs.add(xhr);
                        }
                        if (u.indexOf('/api/system') !== -1 || u.indexOf('/system-information') !== -1) return;
                        lmProgress.start(false);
                    });

                    $(document).on('ajaxComplete', function (_event, xhr, settings) {
                        pageXhrs.delete(xhr);
                        var u = (settings && settings.url) ? String(settings.url) : '';
                        if (u.indexOf('/api/system') !== -1 || u.indexOf('/system-information') !== -1 || u.indexOf('/auth/logout') !== -1) return;
                        lmProgress.done();
                    });

                    /* ----------------------------------------------------------
                     * 8. Zero-Reload Admin SPA Router (history.pushState + fetch)
                     * ---------------------------------------------------------- */
                    var loadedVendorScripts = new Set();
                    var controllerScriptCache = new Map();
                    var activeNavAbort = null;

                    document.querySelectorAll('script[src]').forEach(function (s) {
                        try {
                            loadedVendorScripts.add(new URL(s.src, window.location.origin).pathname);
                        } catch (e) {}
                    });

                    var toastCenterEl = document.createElement('div');
                    toastCenterEl.id = 'lmToastCenter';
                    toastCenterEl.className = 'lm-toast-center';
                    document.body.appendChild(toastCenterEl);

                    function resolveKeepErrorsPref() {
                        try {
                            var raw = window.localStorage.getItem('luminol:preferences:v1');
                            if (raw) {
                                var parsed = JSON.parse(raw);
                                if (parsed && typeof parsed.keepErrorsUntilDismissed === 'boolean') {
                                    return parsed.keepErrorsUntilDismissed;
                                }
                            }
                        } catch (e) {}
                        if (sidebar && sidebar.getAttribute('data-auth-keep-errors') === '0') {
                            return false;
                        }
                        return true;
                    }

                    function getFlashSvg(type) {
                        if (type === 'success') {
                            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path class="lm-notif-draw" d="M20 6 9 17l-5-5"/></svg>';
                        }
                        if (type === 'warning') {
                            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path class="lm-notif-draw" d="M12 9v4"/><path d="M12 17h.01"/><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/></svg>';
                        }
                        if (type === 'error') {
                            return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path class="lm-notif-draw" d="M18 6 6 18"/><path class="lm-notif-draw" d="m6 6 12 12"/></svg>';
                        }
                        return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';
                    }

                    function showAdminNotification(type, message, customTitle) {
                        if (!message) return;
                        var normType = (type === 'danger' || type === 'error') ? 'error' : (type === 'warning' ? 'warning' : (type === 'success' ? 'success' : 'info'));
                        var isErrOrWarn = normType === 'error' || normType === 'warning';
                        var manualOnly = isErrOrWarn && resolveKeepErrorsPref();
                        var durationMs = isErrOrWarn ? 6000 : 3600;
                        var title = customTitle || (normType === 'success' ? 'Success' : (normType === 'warning' ? 'Warning' : (normType === 'error' ? 'Error' : 'Notification')));

                        var card = document.createElement('div');
                        card.className = 'lm-center-notif' + (manualOnly ? '' : ' is-clickable');
                        card.setAttribute('data-type', normType);
                        card.setAttribute('role', isErrOrWarn ? 'alert' : 'status');

                        var iconBox = document.createElement('div');
                        iconBox.className = 'lm-center-notif-icon';
                        iconBox.innerHTML = getFlashSvg(normType);

                        var body = document.createElement('div');
                        body.className = 'lm-center-notif-body';
                        var titleEl = document.createElement('p');
                        titleEl.className = 'lm-center-notif-title';
                        titleEl.textContent = title;
                        var descEl = document.createElement('p');
                        descEl.className = 'lm-center-notif-desc';
                        descEl.textContent = message;
                        body.appendChild(titleEl);
                        body.appendChild(descEl);

                        card.appendChild(iconBox);
                        card.appendChild(body);

                        var dismissed = false;
                        var autoTimer = null;
                        function dismissCard() {
                            if (dismissed) return;
                            dismissed = true;
                            if (autoTimer) _rawClearTimeout(autoTimer);
                            card.classList.add('is-closing');
                            _rawSetTimeout(function () {
                                if (card.parentNode) card.parentNode.removeChild(card);
                            }, 185);
                        }

                        if (manualOnly) {
                            var closeBtn = document.createElement('button');
                            closeBtn.type = 'button';
                            closeBtn.className = 'lm-center-notif-close';
                            closeBtn.setAttribute('aria-label', 'Dismiss notification');
                            closeBtn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';
                            closeBtn.addEventListener('click', function (ev) {
                                ev.stopPropagation();
                                dismissCard();
                            });
                            card.appendChild(closeBtn);
                        } else {
                            var track = document.createElement('div');
                            track.className = 'lm-center-notif-track';
                            var bar = document.createElement('div');
                            bar.className = 'lm-center-notif-bar';
                            bar.style.animationDuration = durationMs + 'ms';
                            track.appendChild(bar);
                            card.appendChild(track);
                            card.addEventListener('click', dismissCard);
                            autoTimer = _rawSetTimeout(dismissCard, durationMs);
                        }

                        toastCenterEl.appendChild(card);
                    }

                    function harvestAdminFlashes(root) {
                        var scope = root || document;
                        var wrappers = scope.querySelectorAll('.lm-flash-payloads');
                        wrappers.forEach(function (wrap) {
                            wrap.querySelectorAll('[data-lm-flash]').forEach(function (el) {
                                var t = el.getAttribute('data-lm-flash') || 'info';
                                var ttl = el.getAttribute('data-lm-flash-title') || '';
                                var msg = (el.textContent || '').trim();
                                if (msg) showAdminNotification(t, msg, ttl);
                            });
                            if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
                        });
                    }

                    harvestAdminFlashes(document);

                    function hydrateCurrentPage() {
                        var container = document.getElementById('lmPageContainer');
                        harvestAdminFlashes(container);
                        $('[data-toggle="tooltip"]').tooltip({ container: 'body' });
                        $('[data-toggle="popover"]').popover({ container: 'body', placement: 'top' });
                        _rawSetTimeout(function () {
                            upgradePageSelects(container);
                            upgradePageGliders(container);
                        }, 0);
                    }

                    function teardownCurrentPage() {
                        pageTimeouts.forEach(function (id) { _rawClearTimeout(id); });
                        pageTimeouts.clear();
                        pageIntervals.forEach(function (id) { _rawClearInterval(id); });
                        pageIntervals.clear();
                        pageXhrs.forEach(function (xhr) {
                            try { if (xhr && xhr.readyState !== 4) xhr.abort(); } catch (e) {}
                        });
                        pageXhrs.clear();

                        closeActiveSelectDropdown();
                        $('.tooltip, .popover').remove();
                        $('.select2-container--open').each(function () {
                            try { $(this).prev('select').select2('close'); } catch (e) {}
                        });
                        $('.modal-backdrop').remove();
                        document.body.classList.remove('modal-open');
                        document.body.style.paddingRight = '';
                    }

                    function loadExternalScriptOnce(srcUrl) {
                        return new Promise(function (resolve) {
                            var pathname = '';
                            try { pathname = new URL(srcUrl, window.location.origin).pathname; } catch (e) {}

                            // Page controller scripts under /js/admin/ (e.g. new-server.js, transfer.js) run in isolated function scope
                            if (pathname.indexOf('/js/admin/') !== -1 && pathname.indexOf('functions.js') === -1) {
                                if (controllerScriptCache.has(srcUrl)) {
                                    try { (new Function(controllerScriptCache.get(srcUrl)))(); } catch (err) { console.error(err); }
                                    resolve();
                                    return;
                                }
                                fetch(srcUrl, { credentials: 'same-origin' })
                                    .then(function (r) { return r.text(); })
                                    .then(function (code) {
                                        controllerScriptCache.set(srcUrl, code);
                                        try { (new Function(code))(); } catch (err) { console.error(err); }
                                        resolve();
                                    })
                                    .catch(function () { resolve(); });
                                return;
                            }

                            if (pathname && loadedVendorScripts.has(pathname)) {
                                resolve();
                                return;
                            }

                            var s = document.createElement('script');
                            s.src = srcUrl;
                            s.onload = function () {
                                if (pathname) loadedVendorScripts.add(pathname);
                                resolve();
                            };
                            s.onerror = function () { resolve(); };
                            document.body.appendChild(s);
                        });
                    }

                    function runPageScriptsFromDoc(doc) {
                        // 1. Update dynamic <head> stylesheets (e.g. fontawesome animation)
                        doc.querySelectorAll('head link[rel="stylesheet"]').forEach(function (lnk) {
                            var href = lnk.getAttribute('href');
                            if (!href) return;
                            if (!document.querySelector('head link[href="' + href.replace(/"/g, '\\"') + '"]')) {
                                var clone = document.createElement('link');
                                clone.rel = 'stylesheet';
                                clone.href = href;
                                document.head.appendChild(clone);
                            }
                        });

                        // 2. Execute window.Pterodactyl data binder inside #lmHeadData
                        var newHeadData = doc.getElementById('lmHeadData');
                        if (newHeadData) {
                            newHeadData.querySelectorAll('script').forEach(function (sc) {
                                if (!sc.src && sc.textContent) {
                                    try { (new Function(sc.textContent))(); } catch (err) { console.error(err); }
                                }
                            });
                        }

                        // 3. Collect child @section('footer-scripts') after #lmPageScriptsMarker
                        var marker = doc.getElementById('lmPageScriptsMarker');
                        var scriptsToRun = [];
                        if (marker) {
                            var node = marker.nextElementSibling;
                            while (node) {
                                if (node.tagName === 'SCRIPT') scriptsToRun.push(node);
                                node = node.nextElementSibling;
                            }
                        }

                        return scriptsToRun.reduce(function (chain, sc) {
                            return chain.then(function () {
                                var src = sc.getAttribute('src');
                                if (src) {
                                    return loadExternalScriptOnce(src);
                                }
                                var code = sc.textContent || '';
                                if (code.trim()) {
                                    try {
                                        (new Function(code))();
                                    } catch (err) {
                                        console.error(err);
                                    }
                                }
                                return Promise.resolve();
                            });
                        }, Promise.resolve());
                    }

                    function isAdminUrl(urlObj) {
                        return urlObj.origin === window.location.origin &&
                            (urlObj.pathname === '/admin' || urlObj.pathname.indexOf('/admin/') === 0) &&
                            urlObj.pathname.indexOf('/export') === -1;
                    }

                    function snapshotCurrentTabPositions(container) {
                        if (!container) return;
                        container.querySelectorAll('.nav-tabs-custom > .nav-tabs').forEach(function (tabList, idx) {
                            var activeLi = tabList.querySelector('li.active');
                            if (!activeLi || activeLi.offsetWidth === 0) return;
                            var sig = computeTabSig(tabList, idx);
                            try {
                                window.sessionStorage.setItem(sig, JSON.stringify({
                                    left: activeLi.offsetLeft,
                                    top: activeLi.offsetTop,
                                    width: activeLi.offsetWidth,
                                    height: activeLi.offsetHeight,
                                    ts: Date.now()
                                }));
                            } catch (e) {}
                        });
                    }

                    function syncShellFromDoc(doc) {
                        if (doc.title) document.title = doc.title;

                        var newToken = doc.querySelector('meta[name="_token"]');
                        var curToken = document.querySelector('meta[name="_token"]');
                        if (newToken && curToken) {
                            curToken.setAttribute('content', newToken.getAttribute('content') || '');
                        }

                        var newBrand = doc.querySelector('.lm-topbar-brand');
                        if (newBrand) {
                            var brandTxt = newBrand.textContent || '';
                            document.querySelectorAll('.lm-topbar-brand, .lm-sidebar-brandlink').forEach(function (el) {
                                el.textContent = brandTxt;
                            });
                        }

                        var newAvatarImg = doc.querySelector('#lmProfileTrigger img');
                        if (newAvatarImg && newAvatarImg.getAttribute('src')) {
                            var freshSrc = newAvatarImg.getAttribute('src');
                            document.querySelectorAll('#lmProfileTrigger img, #lmProfileMenu .lm-dropdown-avatar img, .lm-sidebar-avatar-frame img').forEach(function (img) {
                                img.setAttribute('src', freshSrc);
                            });
                        }

                        if (sidebarNav) {
                            var docSidebar = doc.getElementById('lmAdminSidebar');
                            if (docSidebar && sidebar) {
                                var prevAuthTheme = sidebar.getAttribute('data-auth-theme');
                                var nextAuthTheme = docSidebar.getAttribute('data-auth-theme');
                                var prevAuthSb = sidebar.getAttribute('data-auth-sidebar');
                                var nextAuthSb = docSidebar.getAttribute('data-auth-sidebar');
                                var prevAuthGlass = sidebar.getAttribute('data-auth-glass');
                                var nextAuthGlass = docSidebar.getAttribute('data-auth-glass');
                                var prevKeepErr = sidebar.getAttribute('data-auth-keep-errors');
                                var nextKeepErr = docSidebar.getAttribute('data-auth-keep-errors');

                                if (nextKeepErr && nextKeepErr !== prevKeepErr) {
                                    sidebar.setAttribute('data-auth-keep-errors', nextKeepErr);
                                    try {
                                        var rawK = window.localStorage.getItem('luminol:preferences:v1');
                                        var kObj = rawK ? JSON.parse(rawK) : {};
                                        kObj.keepErrorsUntilDismissed = nextKeepErr === '1';
                                        window.localStorage.setItem('luminol:preferences:v1', JSON.stringify(kObj));
                                    } catch (e) {}
                                }

                                if (nextAuthGlass && nextAuthGlass !== prevAuthGlass) {
                                    sidebar.setAttribute('data-auth-glass', nextAuthGlass);
                                    document.documentElement.setAttribute('data-luminol-glass', nextAuthGlass === 'on' ? 'on' : 'off');
                                    try {
                                        var rawG = window.localStorage.getItem('luminol:preferences:v1');
                                        var gObj = rawG ? JSON.parse(rawG) : {};
                                        gObj.quantumGlass = nextAuthGlass === 'on';
                                        window.localStorage.setItem('luminol:preferences:v1', JSON.stringify(gObj));
                                    } catch (e) {}
                                }

                                if (nextAuthSb && nextAuthSb !== prevAuthSb) {
                                    sidebar.setAttribute('data-auth-sidebar', nextAuthSb);
                                    document.documentElement.setAttribute('data-luminol-sidebar', nextAuthSb === 'simple' ? 'simple' : 'default');
                                    try {
                                        var rawP = window.localStorage.getItem('luminol:preferences:v1');
                                        var pObj = rawP ? JSON.parse(rawP) : {};
                                        pObj.sidebarStyle = nextAuthSb;
                                        window.localStorage.setItem('luminol:preferences:v1', JSON.stringify(pObj));
                                    } catch (e) {}
                                }
                                if (nextAuthTheme && nextAuthTheme !== prevAuthTheme) {
                                    sidebar.setAttribute('data-auth-theme', nextAuthTheme);
                                    var resolvedM = nextAuthTheme === 'oled' ? 'oled' : (nextAuthTheme === 'light' ? 'light' : (nextAuthTheme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
                                    document.documentElement.setAttribute('data-luminol-mode', resolvedM);
                                    document.documentElement.style.colorScheme = resolvedM === 'light' ? 'light' : 'dark';
                                    try {
                                        var rawT = window.localStorage.getItem('luminol:preferences:v1');
                                        var tObj = rawT ? JSON.parse(rawT) : {};
                                        tObj.theme = nextAuthTheme;
                                        window.localStorage.setItem('luminol:preferences:v1', JSON.stringify(tObj));
                                    } catch (e) {}
                                }

                                var docActive = docSidebar.querySelector('.lm-nav-item.active');
                                var prefix = docActive ? docActive.getAttribute('data-route-prefix') : null;
                                var matched = null;
                                sidebarNav.querySelectorAll('a.lm-nav-item').forEach(function (item) {
                                    var isMatch = prefix && item.getAttribute('data-route-prefix') === prefix;
                                    item.classList.toggle('active', Boolean(isMatch));
                                    if (isMatch) matched = item;
                                });
                                moveSidebarGlider(matched, true);
                            }
                        }
                    }

                    function spaNavigate(targetUrl, opts) {
                        opts = opts || {};
                        var method = (opts.method || 'GET').toUpperCase();

                        if (activeNavAbort) {
                            activeNavAbort.abort();
                            activeNavAbort = null;
                        }
                        var abortCtrl = window.AbortController ? new AbortController() : null;
                        activeNavAbort = abortCtrl;

                        setSidebarOpen(false);
                        setProfileOpen(false);
                        lmProgress.start(method === 'GET');

                        var fetchOpts = {
                            method: method,
                            credentials: 'same-origin',
                            redirect: 'follow',
                            headers: { 'X-Luminol-Spa': '1' }
                        };
                        if (opts.body) fetchOpts.body = opts.body;
                        if (abortCtrl) fetchOpts.signal = abortCtrl.signal;

                        return fetch(targetUrl, fetchOpts)
                            .then(function (res) {
                                var ct = (res.headers.get('content-type') || '').toLowerCase();
                                var finalUrlObj;
                                try { finalUrlObj = new URL(res.url || targetUrl, window.location.origin); } catch (e) {}

                                if (!finalUrlObj || !isAdminUrl(finalUrlObj) || ct.indexOf('text/html') === -1) {
                                    window.location.href = res.url || targetUrl;
                                    return null;
                                }

                                return res.text().then(function (html) {
                                    return { html: html, finalUrl: finalUrlObj.href, pathnameChanged: finalUrlObj.pathname !== window.location.pathname };
                                });
                            })
                            .then(function (payload) {
                                if (!payload) return;
                                activeNavAbort = null;

                                var parser = new DOMParser();
                                var doc = parser.parseFromString(payload.html, 'text/html');
                                var newPageContainer = doc.getElementById('lmPageContainer');
                                var curPageContainer = document.getElementById('lmPageContainer');

                                if (!newPageContainer || !curPageContainer) {
                                    window.location.href = payload.finalUrl;
                                    return;
                                }

                                var hadTabs = Boolean(curPageContainer.querySelector('.nav-tabs-custom > .nav-tabs'));
                                var hasTabs = Boolean(newPageContainer.querySelector('.nav-tabs-custom > .nav-tabs'));
                                snapshotCurrentTabPositions(curPageContainer);

                                teardownCurrentPage();
                                syncShellFromDoc(doc);

                                curPageContainer.innerHTML = newPageContainer.innerHTML;
                                curPageContainer.style.animation = 'none';
                                void curPageContainer.offsetWidth;
                                curPageContainer.style.animation = '';

                                if (!opts.popstate) {
                                    if (payload.finalUrl === window.location.href) {
                                        window.history.replaceState({ lmSpa: true }, '', payload.finalUrl);
                                    } else {
                                        window.history.pushState({ lmSpa: true }, '', payload.finalUrl);
                                    }
                                }

                                if (method === 'GET' && payload.pathnameChanged && !(hadTabs && hasTabs)) {
                                    window.scrollTo(0, 0);
                                }

                                return runPageScriptsFromDoc(doc).then(function () {
                                    hydrateCurrentPage();
                                    lmProgress.done();
                                });
                            })
                            .catch(function (err) {
                                if (err && err.name === 'AbortError') return;
                                lmProgress.done();
                                if (method === 'GET') {
                                    window.location.href = targetUrl;
                                }
                            });
                    }

                    window.history.replaceState({ lmSpa: true }, '', window.location.href);

                    window.addEventListener('popstate', function () {
                        var dest;
                        try { dest = new URL(window.location.href); } catch (e) { return; }
                        if (isAdminUrl(dest)) {
                            spaNavigate(dest.href, { popstate: true });
                        }
                    });

                    // Intercept Admin <a> clicks for instant SPA swap
                    document.addEventListener('click', function (e) {
                        var submitTrigger = e.target && e.target.closest ? e.target.closest('button[type="submit"], input[type="submit"]') : null;
                        if (submitTrigger) lastClickedSubmitBtn = submitTrigger;

                        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                        var link = e.target && e.target.closest ? e.target.closest('a[href]') : null;
                        if (!link) return;

                        var rawHref = link.getAttribute('href') || '';
                        if (
                            !rawHref ||
                            rawHref.charAt(0) === '#' ||
                            rawHref.indexOf('javascript:') === 0 ||
                            rawHref.indexOf('mailto:') === 0 ||
                            rawHref.indexOf('tel:') === 0 ||
                            link.hasAttribute('download') ||
                            link.hasAttribute('data-no-spa') ||
                            (link.target && link.target !== '_self') ||
                            link.hasAttribute('data-toggle') ||
                            link.hasAttribute('data-dismiss') ||
                            link.hasAttribute('data-action')
                        ) {
                            return;
                        }

                        var dest;
                        try { dest = new URL(link.href, window.location.origin); } catch (err) { return; }
                        if (dest.origin !== window.location.origin) return;
                        if (dest.pathname === window.location.pathname && dest.search === window.location.search && dest.hash) return;

                        // Leaving /admin (e.g. Client Panel or /account) -> normal navigation with progress bar
                        if (!isAdminUrl(dest)) {
                            setSidebarOpen(false);
                            setProfileOpen(false);
                            lmProgress.start(true);
                            return;
                        }

                        e.preventDefault();

                        if (link.classList.contains('lm-nav-item') && sidebarNav) {
                            sidebarNav.querySelectorAll('.lm-nav-item.active').forEach(function (el) {
                                el.classList.remove('active');
                            });
                            link.classList.add('active');
                            moveSidebarGlider(link, true);
                        }

                        var tabLi = link.closest ? link.closest('.nav-tabs-custom > .nav-tabs > li') : null;
                        if (tabLi && tabLi.parentNode) {
                            var tabList = tabLi.parentNode;
                            snapshotCurrentTabPositions(document.getElementById('lmPageContainer'));
                            var prevTab = tabList.querySelector('li.active');
                            if (prevTab && prevTab !== tabLi) {
                                prevTab.classList.remove('active');
                                tabLi.classList.add('active');
                                var tabGlider = tabList.querySelector('.lm-tab-glider');
                                if (tabGlider) {
                                    tabGlider.classList.toggle('is-danger', tabLi.classList.contains('tab-danger'));
                                    tabGlider.style.transition = !reduceMotion ? 'transform 380ms ' + GLIDE_EASE + ', width 380ms ' + GLIDE_EASE : 'none';
                                    tabGlider.style.width = tabLi.offsetWidth + 'px';
                                    tabGlider.style.height = tabLi.offsetHeight + 'px';
                                    tabGlider.style.transform = 'translate3d(' + tabLi.offsetLeft + 'px, ' + tabLi.offsetTop + 'px, 0)';
                                }
                            }
                        }

                        spaNavigate(dest.href, { method: 'GET' });
                    });

                    // Intercept Admin <form> submissions (GET filters & POST/PATCH/DELETE actions)
                    document.addEventListener('submit', function (e) {
                        if (e.defaultPrevented) return;
                        var form = e.target;
                        if (!form || form.tagName !== 'FORM' || form.hasAttribute('data-no-spa')) return;

                        var confirmText = form.getAttribute('data-lm-confirm');
                        if (confirmText && form.getAttribute('data-lm-confirmed') !== '1') {
                            e.preventDefault();
                            var confirmTitle = form.getAttribute('data-lm-confirm-title') || 'Confirm action';
                            swal({
                                title: confirmTitle,
                                text: confirmText,
                                type: 'warning',
                                showCancelButton: true,
                                confirmButtonColor: '#e11d48',
                                confirmButtonText: 'Confirm',
                                cancelButtonText: 'Cancel'
                            }, function () {
                                form.setAttribute('data-lm-confirmed', '1');
                                var submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
                                if (typeof form.requestSubmit === 'function') {
                                    form.requestSubmit(submitBtn || undefined);
                                } else {
                                    submitFormSpa(form, submitBtn);
                                }
                            });
                            return;
                        }

                        var actionUrl;
                        try { actionUrl = new URL(form.action || window.location.href, window.location.origin); } catch (err) { return; }
                        if (!isAdminUrl(actionUrl)) return;

                        e.preventDefault();
                        var submitter = e.submitter || lastClickedSubmitBtn || form.querySelector('button[type="submit"]');
                        submitFormSpa(form, submitter);
                    });

                    function submitFormSpa(form, submitter) {
                        if (form.getAttribute('data-lm-submitting') === '1') return;
                        form.setAttribute('data-lm-submitting', '1');

                        if (submitter && submitter.classList && submitter.classList.contains('btn')) {
                            submitter.classList.add('is-loading');
                        }

                        var method = (form.getAttribute('method') || 'GET').toUpperCase();
                        var actionUrl = new URL(form.action || window.location.href, window.location.origin);

                        if (method === 'GET') {
                            var fdGet = new FormData(form);
                            var params = new URLSearchParams();
                            fdGet.forEach(function (val, key) {
                                if (typeof val === 'string') params.append(key, val);
                            });
                            if (submitter && submitter.name) {
                                params.set(submitter.name, submitter.value || '');
                            }
                            actionUrl.search = params.toString();
                            spaNavigate(actionUrl.href, { method: 'GET' }).finally(function () {
                                form.removeAttribute('data-lm-submitting');
                                if (submitter && submitter.classList) submitter.classList.remove('is-loading');
                            });
                            return;
                        }

                        var fd;
                        try {
                            fd = submitter ? new FormData(form, submitter) : new FormData(form);
                        } catch (err) {
                            fd = new FormData(form);
                            if (submitter && submitter.name) {
                                fd.append(submitter.name, submitter.value || '');
                            }
                        }

                        spaNavigate(actionUrl.href, { method: 'POST', body: fd }).finally(function () {
                            form.removeAttribute('data-lm-submitting');
                            form.removeAttribute('data-lm-confirmed');
                            if (submitter && submitter.classList) submitter.classList.remove('is-loading');
                        });
                    }

                    // Intercept programmatic avatar file input change to upload via SPA instead of native form.submit()
                    document.addEventListener('change', function (e) {
                        var input = e.target;
                        if (input && input.id === 'adminAvatarFileInput' && input.files && input.files.length) {
                            var form = document.getElementById('adminAvatarUploadForm');
                            if (form) {
                                e.stopImmediatePropagation();
                                submitFormSpa(form, null);
                            }
                        }
                    }, true);

                    $(function () {
                        hydrateCurrentPage();
                    });
                })();
            </script>
            <meta id="lmPageScriptsMarker">
        @show
    </body>
</html>
