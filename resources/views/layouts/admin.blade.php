<!DOCTYPE html>
<html lang="en" data-luminol-admin-mode="dark">
    <head>
        <meta charset="utf-8">
        <meta http-equiv="X-UA-Compatible" content="IE=edge">
        <title>{{ config('app.name', 'Luminol') }} Admin — @yield('title')</title>
        <meta content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" name="viewport">
        <meta name="_token" content="{{ csrf_token() }}">

        <link rel="apple-touch-icon" sizes="180x180" href="/favicons/apple-touch-icon.png">
        <link rel="icon" type="image/png" href="/favicons/favicon-32x32.png" sizes="32x32">
        <link rel="icon" type="image/png" href="/favicons/favicon-16x16.png" sizes="16x16">
        <link rel="manifest" href="/favicons/manifest.json">
        <link rel="mask-icon" href="/favicons/safari-pinned-tab.svg" color="#0ea5e9">
        <link rel="shortcut icon" href="/favicons/favicon.ico">
        <meta name="msapplication-config" content="/favicons/browserconfig.xml">
        <meta name="theme-color" content="#111113">

        <script>
            (function () {
                try {
                    var serverPref = @json(optional(Auth::user())->resolvedPreferences()['theme'] ?? null);
                    var raw = window.localStorage.getItem('luminol:preferences:v1');
                    var parsed = raw ? JSON.parse(raw) : null;
                    var pref = (parsed && parsed.theme) ? parsed.theme : (serverPref || 'dark');
                    var mode = pref === 'light'
                        ? 'light'
                        : (pref === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
                    document.documentElement.setAttribute('data-luminol-admin-mode', mode);
                } catch (e) {
                    document.documentElement.setAttribute('data-luminol-admin-mode', 'dark');
                }
            })();
        </script>

        @include('layouts.scripts')

        @section('scripts')
            {!! Theme::css('vendor/select2/select2.min.css?t={cache-version}') !!}
            {!! Theme::css('vendor/bootstrap/bootstrap.min.css?t={cache-version}') !!}
            {!! Theme::css('vendor/adminlte/admin.min.css?t={cache-version}') !!}
            {!! Theme::css('vendor/adminlte/colors/skin-blue.min.css?t={cache-version}') !!}
            {!! Theme::css('vendor/sweetalert/sweetalert.min.css?t={cache-version}') !!}
            {!! Theme::css('vendor/animate/animate.min.css?t={cache-version}') !!}
            {!! Theme::css('css/pterodactyl.css?t={cache-version}') !!}
            <link rel="preconnect" href="https://fonts.googleapis.com">
            <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/4.7.0/css/font-awesome.min.css">
            <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/ionicons/2.0.1/css/ionicons.min.css">
            {!! Theme::css('css/luminol-admin.css?t=' . config('app.version', '0.1') . '.2') !!}
        @show
    </head>
    <body class="hold-transition skin-blue fixed sidebar-mini luminol-admin-body">
        @php
            $currentRoute = Route::currentRouteName() ?? '';
            $authUser = Auth::user();
        @endphp
        <div class="wrapper">
            <header class="main-header luminol-admin-header">
                <a href="{{ route('admin.index') }}" class="logo luminol-brand-link">
                    <span class="logo-mini"><b>L</b></span>
                    <span class="logo-lg">
                        <span class="lm-brand-dot"></span>
                        <span class="lm-brand-title">{{ config('app.name', 'Luminol') }}</span>
                        <span class="lm-brand-chip">Admin</span>
                    </span>
                </a>
                <nav class="navbar navbar-static-top">
                    <a href="#" class="sidebar-toggle" data-toggle="push-menu" role="button" title="Toggle sidebar">
                        <span class="sr-only">Toggle navigation</span>
                        <span class="icon-bar"></span>
                        <span class="icon-bar"></span>
                        <span class="icon-bar"></span>
                    </a>
                    <div class="navbar-custom-menu">
                        <ul class="nav navbar-nav lm-header-actions">
                            <li>
                                <a href="#" id="luminolAdminThemeToggle" class="lm-header-icon-btn" data-toggle="tooltip" data-placement="bottom" title="Switch Dark / Light theme">
                                    <i class="fa fa-adjust"></i>
                                </a>
                            </li>
                            <li>
                                <a href="{{ route('index') }}" class="lm-header-pill-btn" data-toggle="tooltip" data-placement="bottom" title="Return to Client Panel">
                                    <i class="fa fa-th-large"></i>
                                    <span class="hidden-xs">Client Panel</span>
                                </a>
                            </li>
                            @if($authUser)
                                <li class="user-menu">
                                    <a href="{{ route('admin.users.view', $authUser->id) }}" class="lm-header-user" data-toggle="tooltip" data-placement="bottom" title="Manage your admin profile">
                                        <img src="{{ $authUser->display_avatar_url }}" class="user-image lm-header-avatar" alt="{{ $authUser->username }}">
                                        <span class="hidden-xs">{{ $authUser->username }}</span>
                                    </a>
                                </li>
                            @endif
                            <li>
                                <a href="{{ route('auth.logout') }}" id="logoutButton" class="lm-header-icon-btn lm-header-logout" data-toggle="tooltip" data-placement="bottom" title="Sign Out">
                                    <i class="fa fa-sign-out"></i>
                                </a>
                            </li>
                        </ul>
                    </div>
                </nav>
            </header>

            <aside class="main-sidebar luminol-admin-sidebar">
                <section class="sidebar">
                    <ul class="sidebar-menu" data-widget="tree">
                        <li class="header">OVERVIEW &amp; SYSTEM</li>
                        <li class="{{ $currentRoute === 'admin.index' ? 'active' : '' }}">
                            <a href="{{ route('admin.index') }}">
                                <i class="fa fa-compass"></i> <span>Dashboard</span>
                            </a>
                        </li>
                        <li class="{{ starts_with($currentRoute, 'admin.settings') ? 'active' : '' }}">
                            <a href="{{ route('admin.settings') }}">
                                <i class="fa fa-sliders"></i> <span>Panel Settings</span>
                            </a>
                        </li>
                        <li class="{{ starts_with($currentRoute, 'admin.api') ? 'active' : '' }}">
                            <a href="{{ route('admin.api.index') }}">
                                <i class="fa fa-key"></i> <span>Application API</span>
                            </a>
                        </li>

                        <li class="header">INFRASTRUCTURE</li>
                        <li class="{{ starts_with($currentRoute, 'admin.locations') ? 'active' : '' }}">
                            <a href="{{ route('admin.locations') }}">
                                <i class="fa fa-globe"></i> <span>Locations</span>
                            </a>
                        </li>
                        <li class="{{ starts_with($currentRoute, 'admin.nodes') ? 'active' : '' }}">
                            <a href="{{ route('admin.nodes') }}">
                                <i class="fa fa-sitemap"></i> <span>Nodes (Wings)</span>
                            </a>
                        </li>
                        <li class="{{ starts_with($currentRoute, 'admin.databases') ? 'active' : '' }}">
                            <a href="{{ route('admin.databases') }}">
                                <i class="fa fa-database"></i> <span>Database Hosts</span>
                            </a>
                        </li>
                        <li class="{{ starts_with($currentRoute, 'admin.mounts') ? 'active' : '' }}">
                            <a href="{{ route('admin.mounts') }}">
                                <i class="fa fa-hdd-o"></i> <span>Mounts</span>
                            </a>
                        </li>

                        <li class="header">ACCOUNTS &amp; SERVERS</li>
                        <li class="{{ starts_with($currentRoute, 'admin.servers') ? 'active' : '' }}">
                            <a href="{{ route('admin.servers') }}">
                                <i class="fa fa-server"></i> <span>Servers</span>
                            </a>
                        </li>
                        <li class="{{ starts_with($currentRoute, 'admin.users') ? 'active' : '' }}">
                            <a href="{{ route('admin.users') }}">
                                <i class="fa fa-users"></i> <span>Users</span>
                            </a>
                        </li>

                        <li class="header">SERVICE CATALOG</li>
                        <li class="{{ starts_with($currentRoute, 'admin.nests') ? 'active' : '' }}">
                            <a href="{{ route('admin.nests') }}">
                                <i class="fa fa-cubes"></i> <span>Nests &amp; Eggs</span>
                            </a>
                        </li>
                    </ul>
                </section>
            </aside>

            <div class="content-wrapper">
                <section class="content-header">
                    @yield('content-header')
                </section>
                <section class="content">
                    <div class="row">
                        <div class="col-xs-12">
                            @if (count($errors) > 0)
                                <div class="alert alert-danger">
                                    <strong>Validation Error</strong> — Please check the fields below:
                                    <ul style="margin-top:6px;margin-bottom:0;padding-left:18px;">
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
                        </div>
                    </div>
                    @yield('content')
                </section>
            </div>

            <footer class="main-footer luminol-admin-footer">
                <div class="pull-right small lm-footer-meta">
                    <span><i class="fa fa-fw fa-code-fork"></i> v{{ config('app.version', '0.1') }}</span>
                    <span class="lm-dot-sep">&middot;</span>
                    <span><i class="fa fa-fw fa-clock-o"></i> {{ round(microtime(true) - LARAVEL_START, 3) }}s</span>
                </div>
                <span class="lm-footer-brand">Luminol <strong>(Alpha)</strong></span>
            </footer>
        </div>

        @section('footer-scripts')
            <script src="/js/keyboard.polyfill.js" type="application/javascript"></script>
            <script>keyboardeventKeyPolyfill.polyfill();</script>

            {!! Theme::js('vendor/jquery/jquery.min.js?t={cache-version}') !!}
            {!! Theme::js('vendor/sweetalert/sweetalert.min.js?t={cache-version}') !!}
            {!! Theme::js('vendor/bootstrap/bootstrap.min.js?t={cache-version}') !!}
            {!! Theme::js('vendor/slimscroll/jquery.slimscroll.min.js?t={cache-version}') !!}
            {!! Theme::js('vendor/adminlte/app.min.js?t={cache-version}') !!}
            {!! Theme::js('vendor/bootstrap-notify/bootstrap-notify.min.js?t={cache-version}') !!}
            {!! Theme::js('vendor/select2/select2.full.min.js?t={cache-version}') !!}
            {!! Theme::js('js/admin/functions.js?t={cache-version}') !!}
            <script src="/js/autocomplete.js" type="application/javascript"></script>

            @if(optional(Auth::user())->root_admin)
                <script>
                    $('#logoutButton').on('click', function (event) {
                        event.preventDefault();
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
                </script>
            @endif

            <script>
                $(function () {
                    $('[data-toggle="tooltip"]').tooltip();

                    $('#luminolAdminThemeToggle').on('click', function (e) {
                        e.preventDefault();
                        var html = document.documentElement;
                        var next = html.getAttribute('data-luminol-admin-mode') === 'light' ? 'dark' : 'light';
                        html.setAttribute('data-luminol-admin-mode', next);
                        try {
                            var raw = window.localStorage.getItem('luminol:preferences:v1');
                            var prefs = raw ? JSON.parse(raw) : {};
                            prefs.theme = next;
                            window.localStorage.setItem('luminol:preferences:v1', JSON.stringify(prefs));
                        } catch (err) {}
                    });
                });
            </script>
        @show
    </body>
</html>
