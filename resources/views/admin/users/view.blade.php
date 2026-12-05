@extends('layouts.admin')

@section('title')
    {{ $user->username }}
@endsection

@section('content-header')
    <h1>{{ $user->name_first }} {{ $user->name_last }}<small>{{ $user->username }} &middot; Manage profile, avatar, security, and preferences.</small></h1>
    <ol class="breadcrumb">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li><a href="{{ route('admin.users') }}">Users</a></li>
        <li class="active">{{ $user->username }}</li>
    </ol>
@endsection

@section('content')
<div class="lm-identity-bar">
    <div class="lm-identity-left">
        <span
            id="userHeroAvatar"
            class="lm-identity-avatar"
            title="Click to zoom avatar"
        >
            <img src="{{ $user->display_avatar_url }}" alt="{{ $user->username }}" />
        </span>
        <div class="lm-identity-meta">
            <div class="lm-identity-title">
                <span>{{ $user->username }}</span>
                @if($user->root_admin)
                    <span class="lm-badge lm-badge-warning">Admin</span>
                @else
                    <span class="lm-badge">User</span>
                @endif
                @if($user->use_totp)
                    <span class="lm-badge lm-badge-success">2FA Enabled</span>
                @endif
            </div>
            <p class="lm-identity-sub">{{ $user->email }} &middot; <code>{{ $user->uuid }}</code></p>
            <p class="lm-identity-muted">
                Joined {{ $user->created_at ? $user->created_at->format('M j, Y') : '—' }}
                &middot; {{ $user->avatar_url ? 'Custom avatar' : 'Default avatar' }}
                &middot; {{ $user->servers->count() }} server(s)
            </p>
        </div>
    </div>

    <div class="lm-identity-actions">
        <button type="button" class="btn btn-sm btn-default" data-avatar-zoom-target="#userHeroAvatar">
            View avatar
        </button>

        <form id="adminAvatarUploadForm" action="{{ route('admin.users.avatar.update', $user->id) }}" method="POST" enctype="multipart/form-data" style="margin:0; display:inline-flex;">
            {!! csrf_field() !!}
            <input
                type="file"
                id="adminAvatarFileInput"
                name="avatar"
                accept="image/png,image/jpeg,image/webp,image/gif"
                style="display:none;"
                onchange="if(this.files && this.files.length){ document.getElementById('adminAvatarUploadForm').submit(); }"
            />
            <button type="button" class="btn btn-sm btn-default" onclick="document.getElementById('adminAvatarFileInput').click();">
                Change avatar
            </button>
        </form>

        @if($user->avatar_url)
            <form action="{{ route('admin.users.avatar.delete', $user->id) }}" method="POST" style="margin:0; display:inline-flex;" data-lm-confirm-title="Remove avatar?" data-lm-confirm="Remove custom avatar for {{ $user->username }} and revert to the default Luminol avatar?">
                {!! csrf_field() !!}
                {!! method_field('DELETE') !!}
                <button type="submit" class="btn btn-sm btn-danger">
                    Remove avatar
                </button>
            </form>
        @endif
    </div>
</div>

<div class="modal fade" id="avatarPreviewModal" tabindex="-1" role="dialog" aria-labelledby="avatarPreviewModalLabel">
    <div class="modal-dialog modal-sm" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true">&times;</span></button>
                <h4 class="modal-title" id="avatarPreviewModalLabel">{{ $user->username }}</h4>
            </div>
            <div class="modal-body text-center" style="padding:24px;">
                <img
                    src="{{ $user->display_avatar_url }}"
                    alt="{{ $user->username }}"
                    style="width:168px; height:168px; border-radius:999px; object-fit:cover; box-shadow:0 0 0 3px var(--luminol-border);"
                />
                <p class="text-muted" style="margin-top:14px; margin-bottom:0;">
                    {{ $user->avatar_url ? 'Custom uploaded avatar' : 'Generated Luminol avatar' }}
                </p>
            </div>
            <div class="modal-footer" style="display:flex; justify-content:space-between; align-items:center;">
                @if($user->avatar_url)
                    <a href="{{ $user->avatar_url }}" target="_blank" rel="noreferrer" class="btn btn-xs btn-default">Open image</a>
                @else
                    <span></span>
                @endif
                <button type="button" class="btn btn-xs btn-default" data-dismiss="modal">Close</button>
            </div>
        </div>
    </div>
</div>

<div class="lm-split-grid">
    {{-- LEFT COLUMN: Account Details & Security --}}
    <div class="lm-stack">
        <form action="{{ route('admin.users.view', $user->id) }}" method="POST">
            <div class="box no-margin-bottom">
                <div class="box-header with-border">
                    <h3 class="box-title">Account Details</h3>
                </div>
                <div class="box-body">
                    <div class="row">
                        <div class="form-group col-sm-6">
                            <label for="email" class="control-label">Email Address</label>
                            <input type="email" id="email" name="email" value="{{ old('email', $user->email) }}" class="form-control form-autocomplete-stop">
                        </div>
                        <div class="form-group col-sm-6">
                            <label for="username" class="control-label">Username</label>
                            <input type="text" id="username" name="username" value="{{ old('username', $user->username) }}" class="form-control form-autocomplete-stop">
                        </div>
                    </div>
                    <div class="row">
                        <div class="form-group col-sm-6">
                            <label for="name_first" class="control-label">First Name</label>
                            <input type="text" id="name_first" name="name_first" value="{{ old('name_first', $user->name_first) }}" class="form-control form-autocomplete-stop">
                        </div>
                        <div class="form-group col-sm-6">
                            <label for="name_last" class="control-label">Last Name</label>
                            <input type="text" id="name_last" name="name_last" value="{{ old('name_last', $user->name_last) }}" class="form-control form-autocomplete-stop">
                        </div>
                    </div>
                    <div class="row">
                        <div class="form-group col-sm-6">
                            <label class="control-label">Language</label>
                            <select name="language" class="form-control">
                                @foreach($languages as $key => $value)
                                    <option value="{{ $key }}" @if($user->language === $key) selected @endif>{{ $value }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div class="form-group col-sm-6">
                            <label for="root_admin" class="control-label">Administrator</label>
                            <select id="root_admin" name="root_admin" class="form-control">
                                <option value="0">@lang('strings.no')</option>
                                <option value="1" {{ $user->root_admin ? 'selected="selected"' : '' }}>@lang('strings.yes')</option>
                            </select>
                        </div>
                    </div>

                    <hr>

                    <div class="alert alert-success" style="display:none; margin-bottom:10px;" id="gen_pass"></div>
                    <div class="form-group no-margin-bottom">
                        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:5px;">
                            <label for="password" class="control-label" style="margin:0;">New Password <span class="text-muted">(optional)</span></label>
                            <button type="button" id="gen_pass_bttn" class="btn btn-xs btn-default">Generate</button>
                        </div>
                        <input type="password" id="password" name="password" class="form-control form-autocomplete-stop" placeholder="Leave blank to keep existing password">
                    </div>
                </div>
                <div class="box-footer text-right">
                    {!! csrf_field() !!}
                    {!! method_field('PATCH') !!}
                    <button type="submit" class="btn btn-sm btn-primary">Save changes</button>
                </div>
            </div>
        </form>

        <div class="box no-margin-bottom">
            <div class="box-header with-border">
                <h3 class="box-title">Security &amp; Credentials</h3>
            </div>
            <div class="box-body">
                <div class="lm-item-row" style="margin-bottom:14px;">
                    <div>
                        <strong style="display:block; font-size:13px;">Two-Step Verification</strong>
                        <span class="text-muted">
                            {{ $user->use_totp ? 'Authenticator app verification is active.' : 'Two-step verification is not enabled.' }}
                        </span>
                    </div>
                    @if($user->use_totp)
                        <form action="{{ route('admin.users.two-factor.disable', $user->id) }}" method="POST" style="margin:0;" data-lm-confirm-title="Disable Two-Step Verification?" data-lm-confirm="Disable authenticator 2FA for {{ $user->username }}?">
                            {!! csrf_field() !!}
                            {!! method_field('DELETE') !!}
                            <button type="submit" class="btn btn-xs btn-danger">Disable 2FA</button>
                        </form>
                    @else
                        <span class="lm-badge">Off</span>
                    @endif
                </div>

                <div style="margin-bottom:14px;">
                    <label class="control-label">Passkeys ({{ $user->passkeys->count() }})</label>
                    @forelse($user->passkeys as $pk)
                        <div class="lm-item-row">
                            <div style="min-width:0;">
                                <strong style="font-size:12.5px;">{{ $pk->name }}</strong>
                                <div class="text-muted">
                                    Added {{ $pk->created_at ? $pk->created_at->format('M j, Y') : '—' }}
                                    @if($pk->last_used_at)
                                        &middot; Used {{ $pk->last_used_at->diffForHumans() }}
                                    @endif
                                </div>
                            </div>
                            <form action="{{ route('admin.users.passkeys.delete', [$user->id, $pk->id]) }}" method="POST" style="margin:0;" data-lm-confirm-title="Remove passkey?" data-lm-confirm="Remove passkey {{ $pk->name }} from {{ $user->username }}'s account?">
                                {!! csrf_field() !!}
                                {!! method_field('DELETE') !!}
                                <button type="submit" class="btn btn-xs btn-danger">Remove</button>
                            </form>
                        </div>
                    @empty
                        <p class="text-muted small">No passkeys registered.</p>
                    @endforelse
                </div>

                <div style="margin-bottom:14px;">
                    <label class="control-label">API Credentials ({{ $user->apiKeys->count() }})</label>
                    @forelse($user->apiKeys as $apiKey)
                        <div class="lm-item-row">
                            <div style="min-width:0;">
                                <code>{{ $apiKey->identifier }}</code>
                                <span style="margin-left:6px; font-size:12.5px;">{{ $apiKey->memo ?: 'No description' }}</span>
                                <div class="text-muted">
                                    Last used: {{ $apiKey->last_used_at ? $apiKey->last_used_at->diffForHumans() : 'Never' }}
                                </div>
                            </div>
                            <form action="{{ route('admin.users.api-keys.delete', [$user->id, $apiKey->identifier]) }}" method="POST" style="margin:0;" data-lm-confirm-title="Revoke API key?" data-lm-confirm="Permanently revoke Client API key {{ $apiKey->identifier }}?">
                                {!! csrf_field() !!}
                                {!! method_field('DELETE') !!}
                                <button type="submit" class="btn btn-xs btn-danger">Revoke</button>
                            </form>
                        </div>
                    @empty
                        <p class="text-muted small">No Client API keys created.</p>
                    @endforelse
                </div>

                <div>
                    <label class="control-label">SSH Keys ({{ $user->sshKeys->count() }})</label>
                    @forelse($user->sshKeys as $ssh)
                        <div class="lm-item-row">
                            <div style="min-width:0;">
                                <strong style="font-size:12.5px;">{{ $ssh->name }}</strong>
                                <div class="text-muted" style="word-break:break-all;"><code>SHA256:{{ $ssh->fingerprint }}</code></div>
                            </div>
                            <form action="{{ route('admin.users.ssh-keys.delete', [$user->id, $ssh->id]) }}" method="POST" style="margin:0;" data-lm-confirm-title="Remove SSH key?" data-lm-confirm="Remove SSH public key {{ $ssh->name }} from {{ $user->username }}'s account?">
                                {!! csrf_field() !!}
                                {!! method_field('DELETE') !!}
                                <button type="submit" class="btn btn-xs btn-danger">Remove</button>
                            </form>
                        </div>
                    @empty
                        <p class="text-muted small">No SSH public keys added.</p>
                    @endforelse
                </div>
            </div>
        </div>
    </div>

    {{-- RIGHT COLUMN: Preferences, Owned Servers & Delete --}}
    <div class="lm-stack">
        <div class="box no-margin-bottom">
            <div class="box-header with-border">
                <h3 class="box-title">Preferences</h3>
                <div class="box-tools">
                    @if($hasCustomPreferences)
                        <span class="lm-badge lm-badge-success">Customized</span>
                    @else
                        <span class="lm-badge">Defaults</span>
                    @endif
                </div>
            </div>
            <form action="{{ route('admin.users.preferences.update', $user->id) }}" method="POST">
                {!! csrf_field() !!}
                {!! method_field('PATCH') !!}
                <div class="box-body">
                    <div class="row">
                        <div class="form-group col-sm-6">
                            <label class="control-label">Theme</label>
                            <select name="theme" class="form-control">
                                <option value="system" @if($preferences['theme'] === 'system') selected @endif>System</option>
                                <option value="dark" @if($preferences['theme'] === 'dark') selected @endif>Dark</option>
                                <option value="oled" @if($preferences['theme'] === 'oled') selected @endif>Black OLED</option>
                                <option value="light" @if($preferences['theme'] === 'light') selected @endif>Light</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-6">
                            <label class="control-label">Sidebar style</label>
                            <select name="sidebarStyle" class="form-control">
                                <option value="default" @if($preferences['sidebarStyle'] === 'default') selected @endif>Default</option>
                                <option value="simple" @if($preferences['sidebarStyle'] === 'simple') selected @endif>Simple (Icon only)</option>
                            </select>
                        </div>
                    </div>

                    <div class="row">
                        <div class="form-group col-sm-6">
                            <label class="control-label">Assistant effects</label>
                            <select name="visualMode" class="form-control">
                                <option value="modern" @if($preferences['visualMode'] === 'modern') selected @endif>Modern</option>
                                <option value="optimize" @if($preferences['visualMode'] === 'optimize') selected @endif>Optimize</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-6">
                            <label class="control-label">High contrast</label>
                            <select name="highContrast" class="form-control">
                                <option value="off" @if($preferences['highContrast'] === 'off') selected @endif>Off</option>
                                <option value="system" @if($preferences['highContrast'] === 'system') selected @endif>System</option>
                                <option value="on" @if($preferences['highContrast'] === 'on') selected @endif>On</option>
                            </select>
                        </div>
                    </div>

                    <div class="row">
                        <div class="form-group col-sm-6">
                            <label class="control-label">Assistant chat width</label>
                            <select name="chatWidth" class="form-control">
                                <option value="compact" @if($preferences['chatWidth'] === 'compact') selected @endif>Compact</option>
                                <option value="default" @if($preferences['chatWidth'] === 'default') selected @endif>Default</option>
                                <option value="wide" @if($preferences['chatWidth'] === 'wide') selected @endif>Wide</option>
                                <option value="full" @if($preferences['chatWidth'] === 'full') selected @endif>Full</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-6">
                            <label class="control-label">Interface font</label>
                            <select name="uiFont" class="form-control">
                                <option value="inter" @if($preferences['uiFont'] === 'inter') selected @endif>Inter</option>
                                <option value="geist" @if($preferences['uiFont'] === 'geist') selected @endif>Geist</option>
                                <option value="system" @if($preferences['uiFont'] === 'system') selected @endif>System</option>
                            </select>
                        </div>
                    </div>

                    <div class="row">
                        <div class="form-group col-sm-4">
                            <label class="control-label">UI font size</label>
                            <input type="number" min="12" max="16" name="uiFontSize" value="{{ $preferences['uiFontSize'] }}" class="form-control">
                        </div>
                        <div class="form-group col-sm-4">
                            <label class="control-label">Editor font</label>
                            <select name="editorFont" class="form-control">
                                <option value="system" @if($preferences['editorFont'] === 'system') selected @endif>System</option>
                                <option value="roboto-mono" @if($preferences['editorFont'] === 'roboto-mono') selected @endif>Roboto Mono</option>
                                <option value="jetbrains-mono" @if($preferences['editorFont'] === 'jetbrains-mono') selected @endif>JetBrains Mono</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-4">
                            <label class="control-label">Code size</label>
                            <input type="number" min="11" max="20" name="editorFontSize" value="{{ $preferences['editorFontSize'] }}" class="form-control">
                        </div>
                    </div>

                    <div class="row">
                        <div class="form-group col-sm-4 no-margin-bottom">
                            <label class="control-label">Quantum-glass <span class="text-muted">(Experimental)</span></label>
                            <select name="quantumGlass" class="form-control">
                                <option value="0" @if(empty($preferences['quantumGlass'])) selected @endif>Disabled</option>
                                <option value="1" @if(!empty($preferences['quantumGlass'])) selected @endif>Enabled</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-4 no-margin-bottom">
                            <label class="control-label">Error notifications</label>
                            <select name="keepErrorsUntilDismissed" class="form-control">
                                <option value="1" @if($preferences['keepErrorsUntilDismissed']) selected @endif>Keep until dismissed</option>
                                <option value="0" @if(!$preferences['keepErrorsUntilDismissed']) selected @endif>Auto-dismiss</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-4 no-margin-bottom">
                            <label class="control-label">Editor line wrap</label>
                            <select name="editorLineWrap" class="form-control">
                                <option value="1" @if($preferences['editorLineWrap']) selected @endif>Enabled</option>
                                <option value="0" @if(!$preferences['editorLineWrap']) selected @endif>Disabled</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="box-footer" style="display:flex; justify-content:space-between; align-items:center;">
                    <button type="submit" name="reset_preferences" value="1" class="btn btn-sm btn-default">
                        Reset defaults
                    </button>
                    <button type="submit" class="btn btn-sm btn-primary">
                        Save preferences
                    </button>
                </div>
            </form>
        </div>

        <div class="box no-margin-bottom">
            <div class="box-header with-border">
                <h3 class="box-title">Owned Servers ({{ $user->servers->count() }})</h3>
            </div>
            <div class="box-body table-responsive no-padding">
                <table class="table table-hover">
                    <thead>
                        <tr>
                            <th>Server</th>
                            <th>Node</th>
                            <th class="text-right"></th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse($user->servers as $srv)
                            <tr>
                                <td>
                                    <a href="{{ route('admin.servers.view', $srv->id) }}">{{ $srv->name }}</a>
                                    <div class="text-muted" style="font-size:11.5px;"><code>{{ $srv->uuidShort }}</code></div>
                                </td>
                                <td>{{ optional($srv->node)->name ?? '—' }}</td>
                                <td class="text-right">
                                    <a href="{{ route('admin.servers.view', $srv->id) }}" class="btn btn-xs btn-default">Manage</a>
                                    <a href="/server/{{ $srv->uuidShort }}" target="_blank" class="btn btn-xs btn-default">Console</a>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="3" class="text-center text-muted" style="padding:18px;">No servers owned by this user.</td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>

        <div class="box no-margin-bottom">
            <div class="box-header with-border">
                <h3 class="box-title">Delete User</h3>
            </div>
            <div class="box-body">
                <p class="no-margin text-muted">All servers owned by this account must be transferred or removed before deleting this user.</p>
            </div>
            <div class="box-footer text-right">
                <form action="{{ route('admin.users.delete', $user->id) }}" method="POST" style="margin:0;" data-lm-confirm-title="Delete user account?" data-lm-confirm="Permanently delete user {{ $user->username }}? This action cannot be undone.">
                    {!! csrf_field() !!}
                    {!! method_field('DELETE') !!}
                    <button id="delete" type="submit" class="btn btn-sm btn-danger" {{ $user->servers->count() < 1 ? '' : 'disabled' }}>
                        Delete user
                    </button>
                </form>
            </div>
        </div>
    </div>
</div>
@endsection

@section('footer-scripts')
    @parent
    <script>
        $('#gen_pass_bttn').on('click', function (event) {
            event.preventDefault();
            var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*';
            var generated = '';
            var randomValues = new Uint32Array(18);
            if (window.crypto && window.crypto.getRandomValues) {
                window.crypto.getRandomValues(randomValues);
                for (var i = 0; i < randomValues.length; i++) {
                    generated += chars[randomValues[i] % chars.length];
                }
            } else {
                for (var j = 0; j < 18; j++) {
                    generated += chars.charAt(Math.floor(Math.random() * chars.length));
                }
            }
            $('#password').val(generated);
            $('#gen_pass').html('<strong>Generated Password:</strong> <code>' + $('<div>').text(generated).html() + '</code>').slideDown(150);
        });
    </script>
@endsection
