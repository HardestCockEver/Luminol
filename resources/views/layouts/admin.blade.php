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
        <link rel="manifest" href="/favicons/manifest.json">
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
                    var mode = prefTheme === 'light'
                        ? 'light'
                        : (prefTheme === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
                    var root = document.documentElement;
                    root.setAttribute('data-luminol-mode', mode);
                    root.setAttribute('data-luminol-sidebar', sidebarStyle === 'simple' ? 'simple' : 'default');
                    root.style.colorScheme = mode;
                } catch (e) {
                    document.documentElement.setAttribute('data-luminol-mode', 'dark');
                }
            })();
        </script>

        @include('layouts.scripts')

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
            {!! Theme::css('css/luminol-admin.css?t=' . config('app.version', '0.1') . '.8') !!}
        @show
    </head>
    <body class="luminol-admin">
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
                <button type="button" id="lmThemeToggle" class="lm-topbar-icon-btn" title="Switch Dark / Light theme" aria-label="Switch theme">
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
                        <div id="lmProfileMenu" class="lm-dropdown-panel" role="menu" aria-hidden="true">
                            <div class="lm-dropdown-identity">
                                <span class="lm-dropdown-avatar">
                                    <img src="{{ $authUser->display_avatar_url }}" alt="{{ $authUser->username }}">
                                </span>
                                <div class="lm-dropdown-identity-text">
                                    <p class="lm-dropdown-name">{{ $authUser->username }}</p>
                                    <p class="lm-dropdown-email">{{ $authUser->email }}</p>
                                </div>
                            </div>
                            <div class="lm-dropdown-sep"></div>
                            <a href="{{ route('index') }}" class="lm-dropdown-item" role="menuitem">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
                                <span>Client Panel</span>
                            </a>
                            <a href="/account" class="lm-dropdown-item" role="menuitem">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="10" r="3"/><path d="M7 20.662V19a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v1.662"/></svg>
                                <span>Account Settings</span>
                            </a>
                            <a href="/account/preferences" class="lm-dropdown-item" role="menuitem">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>
                                <span>Preferences</span>
                            </a>
                            <div class="lm-dropdown-sep"></div>
                            <button type="button" class="lm-dropdown-item lm-dropdown-danger js-logout-trigger" role="menuitem">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/></svg>
                                <span>Log Out</span>
                            </button>
                        </div>
                    </div>
                @endif
            </div>
        </header>

        {{-- Shell: 1:1 with Client Dashboard Shell (AppSidebar.tsx + Main Content) --}}
        <div class="lm-shell">
            <div id="lmSidebarBackdrop" class="lm-sidebar-backdrop" aria-hidden="true"></div>

            <aside id="lmAdminSidebar" class="lm-sidebar" aria-label="Admin navigation">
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
                            <a href="{{ route('admin.index') }}" class="lm-nav-item {{ $currentRoute === 'admin.index' ? 'active' : '' }}" title="Overview">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>
                                <span class="lm-nav-text">Overview</span>
                            </a>
                            <a href="{{ route('admin.settings') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.settings') ? 'active' : '' }}" title="Settings">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><line x1="21" x2="14" y1="4" y2="4"/><line x1="10" x2="3" y1="4" y2="4"/><line x1="21" x2="12" y1="12" y2="12"/><line x1="8" x2="3" y1="12" y2="12"/><line x1="21" x2="16" y1="20" y2="20"/><line x1="12" x2="3" y1="20" y2="20"/><line x1="14" x2="14" y1="2" y2="6"/><line x1="8" x2="8" y1="10" y2="14"/><line x1="16" x2="16" y1="18" y2="22"/></svg>
                                <span class="lm-nav-text">Settings</span>
                            </a>
                            <a href="{{ route('admin.api.index') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.api') ? 'active' : '' }}" title="Application API">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>
                                <span class="lm-nav-text">Application API</span>
                            </a>
                        </div>

                        <div class="lm-nav-group">
                            <span class="lm-nav-label">Management</span>
                            <a href="{{ route('admin.servers') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.servers') ? 'active' : '' }}" title="Servers">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/></svg>
                                <span class="lm-nav-text">Servers</span>
                            </a>
                            <a href="{{ route('admin.users') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.users') ? 'active' : '' }}" title="Users">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                                <span class="lm-nav-text">Users</span>
                            </a>
                            <a href="{{ route('admin.nodes') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.nodes') ? 'active' : '' }}" title="Nodes">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/></svg>
                                <span class="lm-nav-text">Nodes</span>
                            </a>
                            <a href="{{ route('admin.locations') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.locations') ? 'active' : '' }}" title="Locations">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>
                                <span class="lm-nav-text">Locations</span>
                            </a>
                            <a href="{{ route('admin.databases') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.databases') ? 'active' : '' }}" title="Databases">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5V19A9 3 0 0 0 21 19V5"/><path d="M3 12A9 3 0 0 0 21 12"/></svg>
                                <span class="lm-nav-text">Databases</span>
                            </a>
                        </div>

                        <div class="lm-nav-group">
                            <span class="lm-nav-label">Service Management</span>
                            <a href="{{ route('admin.mounts') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.mounts') ? 'active' : '' }}" title="Mounts">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>
                                <span class="lm-nav-text">Mounts</span>
                            </a>
                            <a href="{{ route('admin.nests') }}" class="lm-nav-item {{ starts_with($currentRoute, 'admin.nests') ? 'active' : '' }}" title="Nests">
                                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>
                                <span class="lm-nav-text">Nests</span>
                            </a>
                        </div>

                        <div class="lm-nav-group">
                            <span class="lm-nav-label">Workspace</span>
                            <a href="{{ route('index') }}" class="lm-nav-item" title="Back to Client Panel">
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

            <main class="lm-main">
                <div class="lm-page-container">
                    <header class="content-header">
                        @yield('content-header')
                    </header>

                    <section class="content">
                        @if (count($errors) > 0)
                            <div class="alert alert-danger">
                                <strong>Could not save changes:</strong>
                                <ul style="margin:6px 0 0; padding-left:18px;">
                                    @foreach ($errors->all() as $error)
                                        <li>{{ $error }}</li>
                                    @endforeach
                                </ul>
                            </div>
                        @endif
                        @foreach (Alert::getMessages() as $type => $messages)
                            @foreach ($messages as $message)
                                <div class="alert alert-{{ $type }} alert-dismissable" role="alert">
                                    <button type="button" class="close" data-dismiss="alert" aria-label="Close"><span aria-hidden="true">&times;</span></button>
                                    {{ $message }}
                                </div>
                            @endforeach
                        @endforeach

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
                    var sidebar = document.getElementById('lmAdminSidebar');
                    var backdrop = document.getElementById('lmSidebarBackdrop');
                    var toggleBtn = document.getElementById('lmSidebarToggle');
                    var closeBtn = document.getElementById('lmSidebarClose');
                    var profileBtn = document.getElementById('lmProfileTrigger');
                    var profileMenu = document.getElementById('lmProfileMenu');
                    var themeBtn = document.getElementById('lmThemeToggle');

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
                        closeBtn.addEventListener('click', function () {
                            setSidebarOpen(false);
                        });
                    }
                    if (backdrop) {
                        backdrop.addEventListener('click', function () {
                            setSidebarOpen(false);
                        });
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
                            var next = root.getAttribute('data-luminol-mode') === 'light' ? 'dark' : 'light';
                            root.setAttribute('data-luminol-mode', next);
                            root.style.colorScheme = next;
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
                            title: 'Do you want to log out?',
                            type: 'warning',
                            showCancelButton: true,
                            confirmButtonColor: '#ef4444',
                            cancelButtonColor: '#3f3f46',
                            confirmButtonText: 'Log out'
                        }, function () {
                            $.ajax({
                                type: 'POST',
                                url: '{{ route('auth.logout') }}',
                                data: { _token: '{{ csrf_token() }}' },
                                complete: function () {
                                    window.location.href = '{{ route('auth.login') }}';
                                }
                            });
                        });
                    });

                    $(function () {
                        $('[data-toggle="tooltip"]').tooltip();
                    });
                })();
            </script>
        @show
    </body>
</html>
