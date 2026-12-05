<!DOCTYPE html>
<html>
    <head>
        <title>{{ config('app.name', 'Luminol') }}</title>

        @section('meta')
            <meta charset="utf-8">
            <meta http-equiv="X-UA-Compatible" content="IE=edge">
            <meta content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" name="viewport">
            <meta name="csrf-token" content="{{ csrf_token() }}">
            <meta name="robots" content="noindex">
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
        @show

        @section('user-data')
            @if(!is_null(Auth::user()))
                <script>
                    window.PterodactylUser = {!! json_encode(Auth::user()->toVueObject()) !!};
                </script>
            @endif
            @if(!empty($siteConfiguration))
                <script>
                    window.SiteConfiguration = {!! json_encode($siteConfiguration) !!};
                </script>
            @endif
            <script>
                (function () {
                    try {
                        var uPrefs = window.PterodactylUser && window.PterodactylUser.preferences ? window.PterodactylUser.preferences : null;
                        var raw = window.localStorage.getItem('luminol:preferences:v1');
                        var lPrefs = raw ? JSON.parse(raw) : null;
                        var t = (uPrefs && uPrefs.theme) || (lPrefs && lPrefs.theme) || 'dark';
                        var m = t === 'oled'
                            ? 'oled'
                            : (t === 'light'
                                ? 'light'
                                : (t === 'system' && window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
                        var root = document.documentElement;
                        var qGlass = (uPrefs && typeof uPrefs.quantumGlass === 'boolean')
                            ? uPrefs.quantumGlass
                            : Boolean(lPrefs && lPrefs.quantumGlass);
                        root.setAttribute('data-luminol-mode', m);
                        root.setAttribute('data-luminol-glass', qGlass ? 'on' : 'off');
                        root.style.colorScheme = m === 'light' ? 'light' : 'dark';
                        var bg = m === 'oled' ? '#000000' : (m === 'light' ? '#f5f5f7' : '#141414');
                        root.style.backgroundColor = bg;
                        var meta = document.querySelector('meta[name="theme-color"]');
                        if (meta) meta.setAttribute('content', bg);
                    } catch (e) {}
                })();
            </script>
        @show

        @yield('assets')

        @include('layouts.scripts')
        <script>
            if ('serviceWorker' in navigator) {
                window.addEventListener('load', function () {
                    navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(function () {});
                });
            }
        </script>
    </head>
    <body class="{{ $css['body'] ?? 'bg-neutral-50' }}">
        @section('content')
            @yield('above-container')
            @yield('container')
            @yield('below-container')
        @show
        @section('scripts')
            {!! $asset->js('main.js') !!}
        @show
    </body>
</html>
