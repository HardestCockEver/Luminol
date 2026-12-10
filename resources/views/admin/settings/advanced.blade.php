@extends('layouts.admin')
@include('partials/admin.settings.nav', ['activeTab' => 'advanced'])

@section('title')
    Advanced Settings
@endsection

@section('content-header')
    <h1>Advanced Settings<small>Configure advanced security, HTTP, and allocation settings for Luminol.</small></h1>
    <ol class="breadcrumb">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">Settings</li>
    </ol>
@endsection

@section('content')
    @yield('settings::nav')
    @php
        $captchaEnabled = old('recaptcha:enabled', config('recaptcha.enabled') ? 'true' : 'false');
        $captchaEnabledBool = ($captchaEnabled === true || $captchaEnabled === 'true' || $captchaEnabled === '1' || $captchaEnabled === 1);
        $captchaProvider = old('recaptcha:provider', config('recaptcha.provider', 'recaptcha'));
        if (!in_array($captchaProvider, ['recaptcha', 'hcaptcha', 'turnstile'], true)) {
            $captchaProvider = 'recaptcha';
        }
    @endphp
    <div class="row">
        <div class="col-xs-12">
            <form action="" method="POST">
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">CAPTCHA Protection</h3>
                    </div>
                    <div class="box-body">
                        <div class="row">
                            <div class="form-group col-md-6">
                                <label class="control-label">Status</label>
                                <div>
                                    <select class="form-control" name="recaptcha:enabled" id="lmCaptchaEnabled">
                                        <option value="true" @if($captchaEnabledBool) selected @endif>Enabled</option>
                                        <option value="false" @if(!$captchaEnabledBool) selected @endif>Disabled</option>
                                    </select>
                                    <p class="text-muted small">Protect login and password reset endpoints against automated credential stuffing and brute-force attacks.</p>
                                </div>
                            </div>
                            <div class="form-group col-md-6">
                                <label class="control-label">CAPTCHA Provider</label>
                                <div>
                                    <select class="form-control" name="recaptcha:provider" id="lmCaptchaProvider">
                                        <option value="recaptcha" @if($captchaProvider === 'recaptcha') selected @endif>Google reCAPTCHA (v2 Invisible)</option>
                                        <option value="hcaptcha" @if($captchaProvider === 'hcaptcha') selected @endif>hCaptcha</option>
                                        <option value="turnstile" @if($captchaProvider === 'turnstile') selected @endif>Cloudflare Turnstile</option>
                                    </select>
                                    <p class="text-muted small">Choose which verification provider is rendered on the authentication pages.</p>
                                </div>
                            </div>
                        </div>

                        <div class="row lm-captcha-provider-panel" data-captcha-panel="recaptcha" @if($captchaProvider !== 'recaptcha') style="display: none;" @endif>
                            <div class="form-group col-md-6">
                                <label class="control-label">reCAPTCHA Site Key</label>
                                <div>
                                    <input type="text" class="form-control" name="recaptcha:website_key" value="{{ old('recaptcha:website_key', config('recaptcha.website_key')) }}" placeholder="6Lc...">
                                    <p class="text-muted small">Public reCAPTCHA v2 (Invisible) site key from the <a href="https://www.google.com/recaptcha/admin" target="_blank" rel="noreferrer noopener">Google reCAPTCHA Admin Console</a>.</p>
                                </div>
                            </div>
                            <div class="form-group col-md-6">
                                <label class="control-label">reCAPTCHA Secret Key</label>
                                <div>
                                    <input type="text" class="form-control" name="recaptcha:secret_key" value="{{ old('recaptcha:secret_key', config('recaptcha.secret_key')) }}" placeholder="6Lc...">
                                    <p class="text-muted small">Used for server-side verification between your Panel and Google. Keep this key private.</p>
                                </div>
                            </div>
                        </div>

                        <div class="row lm-captcha-provider-panel" data-captcha-panel="hcaptcha" @if($captchaProvider !== 'hcaptcha') style="display: none;" @endif>
                            <div class="form-group col-md-6">
                                <label class="control-label">hCaptcha Site Key</label>
                                <div>
                                    <input type="text" class="form-control" name="recaptcha:hcaptcha:website_key" value="{{ old('recaptcha:hcaptcha:website_key', config('recaptcha.hcaptcha.website_key')) }}" placeholder="10000000-ffff-ffff-ffff-000000000001">
                                    <p class="text-muted small">Public site key created in your <a href="https://dashboard.hcaptcha.com" target="_blank" rel="noreferrer noopener">hCaptcha Dashboard</a>.</p>
                                </div>
                            </div>
                            <div class="form-group col-md-6">
                                <label class="control-label">hCaptcha Secret Key</label>
                                <div>
                                    <input type="text" class="form-control" name="recaptcha:hcaptcha:secret_key" value="{{ old('recaptcha:hcaptcha:secret_key', config('recaptcha.hcaptcha.secret_key')) }}" placeholder="0x0000000000000000000000000000000000000000">
                                    <p class="text-muted small">Account secret key used for server-side verification with hCaptcha. Keep this key private.</p>
                                </div>
                            </div>
                        </div>

                        <div class="row lm-captcha-provider-panel" data-captcha-panel="turnstile" @if($captchaProvider !== 'turnstile') style="display: none;" @endif>
                            <div class="form-group col-md-6">
                                <label class="control-label">Turnstile Site Key</label>
                                <div>
                                    <input type="text" class="form-control" name="recaptcha:turnstile:website_key" value="{{ old('recaptcha:turnstile:website_key', config('recaptcha.turnstile.website_key')) }}" placeholder="0x4AAAAAAA...">
                                    <p class="text-muted small">Widget site key (Managed, Non-interactive, or Invisible) from <a href="https://dash.cloudflare.com/?to=/:account/turnstile" target="_blank" rel="noreferrer noopener">Cloudflare Turnstile</a>.</p>
                                </div>
                            </div>
                            <div class="form-group col-md-6">
                                <label class="control-label">Turnstile Secret Key</label>
                                <div>
                                    <input type="text" class="form-control" name="recaptcha:turnstile:secret_key" value="{{ old('recaptcha:turnstile:secret_key', config('recaptcha.turnstile.secret_key')) }}" placeholder="0x4AAAAAAA...">
                                    <p class="text-muted small">Widget secret key used for server-side verification with Cloudflare. Keep this key private.</p>
                                </div>
                            </div>
                        </div>

                        @if($showRecaptchaWarning)
                            <div class="row" id="lmRecaptchaDefaultWarning" @if(!$captchaEnabledBool || $captchaProvider !== 'recaptcha') style="display: none;" @endif>
                                <div class="col-xs-12">
                                    <div class="alert alert-warning no-margin">
                                        You are currently using reCAPTCHA keys that were shipped with this Panel. For improved security it is recommended to <a href="https://www.google.com/recaptcha/admin" target="_blank" rel="noreferrer noopener">generate new invisible reCAPTCHA keys</a> tied specifically to your website, or switch to Cloudflare Turnstile / hCaptcha.
                                    </div>
                                </div>
                            </div>
                        @endif
                    </div>
                </div>
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">HTTP Connections</h3>
                    </div>
                    <div class="box-body">
                        <div class="row">
                            <div class="form-group col-md-6">
                                <label class="control-label">Connection Timeout</label>
                                <div>
                                    <input type="number" required class="form-control" name="pterodactyl:guzzle:connect_timeout" value="{{ old('pterodactyl:guzzle:connect_timeout', config('pterodactyl.guzzle.connect_timeout')) }}">
                                    <p class="text-muted small">The amount of time in seconds to wait for a connection to be opened before throwing an error.</p>
                                </div>
                            </div>
                            <div class="form-group col-md-6">
                                <label class="control-label">Request Timeout</label>
                                <div>
                                    <input type="number" required class="form-control" name="pterodactyl:guzzle:timeout" value="{{ old('pterodactyl:guzzle:timeout', config('pterodactyl.guzzle.timeout')) }}">
                                    <p class="text-muted small">The amount of time in seconds to wait for a request to be completed before throwing an error.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="box">
                    <div class="box-header with-border">
                        <h3 class="box-title">Automatic Allocation Creation</h3>
                    </div>
                    <div class="box-body">
                        <div class="row">
                            <div class="form-group col-md-4">
                                <label class="control-label">Status</label>
                                <div>
                                    <select class="form-control" name="pterodactyl:client_features:allocations:enabled">
                                        <option value="false">Disabled</option>
                                        <option value="true" @if(old('pterodactyl:client_features:allocations:enabled', config('pterodactyl.client_features.allocations.enabled'))) selected @endif>Enabled</option>
                                    </select>
                                    <p class="text-muted small">If enabled users will have the option to automatically create new allocations for their server via the frontend.</p>
                                </div>
                            </div>
                            <div class="form-group col-md-4">
                                <label class="control-label">Starting Port</label>
                                <div>
                                    <input type="number" class="form-control" name="pterodactyl:client_features:allocations:range_start" value="{{ old('pterodactyl:client_features:allocations:range_start', config('pterodactyl.client_features.allocations.range_start')) }}">
                                    <p class="text-muted small">The starting port in the range that can be automatically allocated.</p>
                                </div>
                            </div>
                            <div class="form-group col-md-4">
                                <label class="control-label">Ending Port</label>
                                <div>
                                    <input type="number" class="form-control" name="pterodactyl:client_features:allocations:range_end" value="{{ old('pterodactyl:client_features:allocations:range_end', config('pterodactyl.client_features.allocations.range_end')) }}">
                                    <p class="text-muted small">The ending port in the range that can be automatically allocated.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="box box-primary">
                    <div class="box-footer">
                        {{ csrf_field() }}
                        <button type="submit" name="_method" value="PATCH" class="btn btn-sm btn-primary pull-right">Save</button>
                    </div>
                </div>
            </form>
        </div>
    </div>
@endsection

@section('footer-scripts')
    @parent
    <script>
        (function () {
            var statusEl = document.getElementById('lmCaptchaEnabled');
            var providerEl = document.getElementById('lmCaptchaProvider');
            var warningEl = document.getElementById('lmRecaptchaDefaultWarning');
            if (!statusEl || !providerEl) return;

            function syncCaptchaPanels() {
                var isEnabled = statusEl.value === 'true';
                var activeProvider = providerEl.value || 'recaptcha';
                var panels = document.querySelectorAll('.lm-captcha-provider-panel');

                Array.prototype.forEach.call(panels, function (panel) {
                    var isMatch = panel.getAttribute('data-captcha-panel') === activeProvider;
                    panel.style.display = isMatch ? '' : 'none';
                    panel.style.opacity = isEnabled ? '1' : '0.58';

                    Array.prototype.forEach.call(panel.querySelectorAll('input'), function (inp) {
                        inp.required = Boolean(isEnabled && isMatch);
                    });
                });

                if (warningEl) {
                    warningEl.style.display = (isEnabled && activeProvider === 'recaptcha') ? '' : 'none';
                }
            }

            statusEl.addEventListener('change', syncCaptchaPanels);
            providerEl.addEventListener('change', syncCaptchaPanels);
            $(statusEl).on('change', syncCaptchaPanels);
            $(providerEl).on('change', syncCaptchaPanels);
            syncCaptchaPanels();
        })();
    </script>
@endsection
