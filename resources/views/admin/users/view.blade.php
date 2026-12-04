@extends('layouts.admin')

@section('title')
    Manage User: {{ $user->username }}
@endsection

@section('content-header')
    <h1>{{ $user->name_first }} {{ $user->name_last }}<small>{{ '@' . $user->username }}</small></h1>
    <ol class="breadcrumb">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li><a href="{{ route('admin.users') }}">Users</a></li>
        <li class="active">{{ $user->username }}</li>
    </ol>
@endsection

@section('content')
{{-- Profile & Avatar Hero --}}
<div class="lm-user-hero">
    <div class="lm-user-hero-left">
        <img
            src="{{ $user->display_avatar_url }}"
            alt="{{ $user->username }}"
            class="lm-avatar-xl"
            data-toggle="modal"
            data-target="#avatarPreviewModal"
            title="Click to inspect full avatar"
        />
        <div style="min-width:0;">
            <div style="display:flex; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="font-size:17px; font-weight:600; color:var(--lm-text);">{{ $user->username }}</span>
                @if($user->root_admin)
                    <span class="lm-pill lm-pill-admin"><i class="fa fa-star"></i> Root Admin</span>
                @else
                    <span class="lm-pill">Standard User</span>
                @endif
                @if($user->use_totp)
                    <span class="lm-pill lm-pill-ok"><i class="fa fa-shield"></i> 2FA Enabled</span>
                @endif
                @if($user->avatar_url)
                    <span class="lm-pill"><i class="fa fa-picture-o"></i> Custom Avatar</span>
                @else
                    <span class="lm-pill">Default Beam Avatar</span>
                @endif
            </div>
            <div style="margin-top:4px; color:var(--lm-text-secondary); font-size:13px;">
                {{ $user->email }} &middot; <code>{{ $user->uuid }}</code>
            </div>
            <div style="margin-top:3px; color:var(--lm-text-muted); font-size:11.5px;">
                Joined {{ $user->created_at ? $user->created_at->format('M j, Y H:i') : '—' }}
                &middot; {{ $user->servers->count() }} owned server(s)
            </div>
        </div>
    </div>

    <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
        <button type="button" class="btn btn-sm btn-default" data-toggle="modal" data-target="#avatarPreviewModal">
            <i class="fa fa-eye"></i> View Avatar
        </button>

        <form id="adminAvatarUploadForm" action="{{ route('admin.users.avatar.update', $user->id) }}" method="POST" enctype="multipart/form-data" style="margin:0; display:inline-block;">
            {!! csrf_field() !!}
            <input
                type="file"
                id="adminAvatarFileInput"
                name="avatar"
                accept="image/png,image/jpeg,image/webp,image/gif"
                style="display:none;"
                onchange="if(this.files && this.files.length){ document.getElementById('adminAvatarUploadForm').submit(); }"
            />
            <button type="button" class="btn btn-sm btn-primary" onclick="document.getElementById('adminAvatarFileInput').click();">
                <i class="fa fa-upload"></i> Change Avatar
            </button>
        </form>

        @if($user->avatar_url)
            <form action="{{ route('admin.users.avatar.delete', $user->id) }}" method="POST" style="margin:0; display:inline-block;" onsubmit="return confirm('Remove custom avatar for {{ $user->username }} and revert to default?');">
                {!! csrf_field() !!}
                {!! method_field('DELETE') !!}
                <button type="submit" class="btn btn-sm btn-danger">
                    <i class="fa fa-trash"></i> Remove Avatar
                </button>
            </form>
        @endif
    </div>
</div>

{{-- Full Avatar Preview Modal --}}
<div class="modal fade" id="avatarPreviewModal" tabindex="-1" role="dialog" aria-labelledby="avatarPreviewModalLabel">
    <div class="modal-dialog modal-sm" role="document">
        <div class="modal-content">
            <div class="modal-header">
                <button type="button" class="close" data-dismiss="modal" aria-label="Close"><span aria-hidden="true" style="color:var(--lm-text);">&times;</span></button>
                <h4 class="modal-title" id="avatarPreviewModalLabel" style="font-size:15px; font-weight:600;">{{ $user->username }}'s Avatar</h4>
            </div>
            <div class="modal-body text-center" style="padding:24px;">
                <img
                    src="{{ $user->display_avatar_url }}"
                    alt="{{ $user->username }}"
                    style="width:176px; height:176px; border-radius:999px; object-fit:cover; box-shadow:0 0 0 4px var(--lm-border);"
                />
                <p class="text-muted" style="margin-top:14px; margin-bottom:0; font-size:12px;">
                    @if($user->avatar_url)
                        Custom uploaded image (<code>{{ $user->avatar_url }}</code>)
                    @else
                        Generated Luminol Beam avatar from UUID
                    @endif
                </p>
            </div>
            <div class="modal-footer" style="display:flex; justify-content:space-between;">
                @if($user->avatar_url)
                    <a href="{{ $user->avatar_url }}" target="_blank" rel="noreferrer" class="btn btn-xs btn-default">Open Original</a>
                @else
                    <span></span>
                @endif
                <button type="button" class="btn btn-xs btn-default" data-dismiss="modal">Close</button>
            </div>
        </div>
    </div>
</div>

<div class="row">
    {{-- LEFT COLUMN: Identity, Password, Role & Account Security --}}
    <div class="col-md-6">
        <form action="{{ route('admin.users.view', $user->id) }}" method="POST">
            <div class="box box-primary">
                <div class="box-header with-border">
                    <h3 class="box-title"><i class="fa fa-id-card-o" style="margin-right:6px; color:var(--lm-primary);"></i> Account Details &amp; Role</h3>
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
                            <label class="control-label">Default Language</label>
                            <select name="language" class="form-control">
                                @foreach($languages as $key => $value)
                                    <option value="{{ $key }}" @if($user->language === $key) selected @endif>{{ $value }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div class="form-group col-sm-6">
                            <label for="root_admin" class="control-label">Administrator Access</label>
                            <select id="root_admin" name="root_admin" class="form-control">
                                <option value="0">@lang('strings.no')</option>
                                <option value="1" {{ $user->root_admin ? 'selected="selected"' : '' }}>@lang('strings.yes')</option>
                            </select>
                        </div>
                    </div>

                    <hr style="border-color:var(--lm-border-subtle); margin:10px 0 14px;">

                    <div class="alert alert-success" style="display:none; margin-bottom:10px;" id="gen_pass"></div>
                    <div class="form-group no-margin-bottom">
                        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:5px;">
                            <label for="password" class="control-label" style="margin:0;">New Password <span class="text-muted" style="font-weight:400;">(optional)</span></label>
                            <button type="button" id="gen_pass_bttn" class="btn btn-xs btn-default"><i class="fa fa-random"></i> Generate Password</button>
                        </div>
                        <input type="password" id="password" name="password" class="form-control form-autocomplete-stop" placeholder="Leave blank to keep current password">
                    </div>
                </div>
                <div class="box-footer text-right">
                    {!! csrf_field() !!}
                    {!! method_field('PATCH') !!}
                    <button type="submit" class="btn btn-sm btn-primary"><i class="fa fa-check"></i> Save Account Changes</button>
                </div>
            </div>
        </form>

        {{-- Account Security: 2FA, Passkeys, API Keys, SSH Keys --}}
        <div class="box">
            <div class="box-header with-border">
                <h3 class="box-title"><i class="fa fa-shield" style="margin-right:6px; color:var(--lm-primary);"></i> Security, Passkeys, API &amp; SSH Keys</h3>
            </div>
            <div class="box-body">
                {{-- 2FA --}}
                <div class="lm-item-row" style="margin-bottom:14px;">
                    <div>
                        <strong style="display:block; font-size:13px;">Two-Step Verification (TOTP)</strong>
                        <span class="text-muted" style="font-size:12px;">
                            @if($user->use_totp)
                                Active on this account. You can disable 2FA if the user lost their authenticator device.
                            @else
                                Currently disabled on this account.
                            @endif
                        </span>
                    </div>
                    @if($user->use_totp)
                        <form action="{{ route('admin.users.two-factor.disable', $user->id) }}" method="POST" style="margin:0;" onsubmit="return confirm('Disable 2FA for {{ $user->username }}?');">
                            {!! csrf_field() !!}
                            {!! method_field('DELETE') !!}
                            <button type="submit" class="btn btn-xs btn-danger">Disable 2FA</button>
                        </form>
                    @else
                        <span class="lm-pill">Off</span>
                    @endif
                </div>

                {{-- Passkeys --}}
                <div style="margin-bottom:14px;">
                    <label class="control-label">Passkeys ({{ $user->passkeys->count() }})</label>
                    @forelse($user->passkeys as $pk)
                        <div class="lm-item-row">
                            <div style="min-width:0;">
                                <strong style="font-size:12.5px;">{{ $pk->name }}</strong>
                                <div class="text-muted" style="font-size:11.5px;">
                                    Added {{ $pk->created_at ? $pk->created_at->format('M j, Y') : '—' }}
                                    @if($pk->last_used_at)
                                        &middot; Last used {{ $pk->last_used_at->diffForHumans() }}
                                    @endif
                                </div>
                            </div>
                            <form action="{{ route('admin.users.passkeys.delete', [$user->id, $pk->id]) }}" method="POST" style="margin:0;" onsubmit="return confirm('Remove passkey {{ $pk->name }}?');">
                                {!! csrf_field() !!}
                                {!! method_field('DELETE') !!}
                                <button type="submit" class="btn btn-xs btn-danger"><i class="fa fa-trash"></i></button>
                            </form>
                        </div>
                    @empty
                        <p class="text-muted small" style="margin:0;">No passkeys registered.</p>
                    @endforelse
                </div>

                {{-- Client API Keys --}}
                <div style="margin-bottom:14px;">
                    <label class="control-label">Client API Credentials ({{ $user->apiKeys->count() }})</label>
                    @forelse($user->apiKeys as $apiKey)
                        <div class="lm-item-row">
                            <div style="min-width:0;">
                                <code>{{ $apiKey->identifier }}</code>
                                <span style="margin-left:6px; font-size:12.5px;">{{ $apiKey->memo ?: 'No description' }}</span>
                                <div class="text-muted" style="font-size:11.5px;">
                                    Last used: {{ $apiKey->last_used_at ? $apiKey->last_used_at->diffForHumans() : 'Never' }}
                                </div>
                            </div>
                            <form action="{{ route('admin.users.api-keys.delete', [$user->id, $apiKey->identifier]) }}" method="POST" style="margin:0;" onsubmit="return confirm('Revoke API key {{ $apiKey->identifier }}?');">
                                {!! csrf_field() !!}
                                {!! method_field('DELETE') !!}
                                <button type="submit" class="btn btn-xs btn-danger">Revoke</button>
                            </form>
                        </div>
                    @empty
                        <p class="text-muted small" style="margin:0;">No Client API keys created.</p>
                    @endforelse
                </div>

                {{-- SSH Keys --}}
                <div>
                    <label class="control-label">SSH Keys ({{ $user->sshKeys->count() }})</label>
                    @forelse($user->sshKeys as $ssh)
                        <div class="lm-item-row">
                            <div style="min-width:0;">
                                <strong style="font-size:12.5px;">{{ $ssh->name }}</strong>
                                <div class="text-muted" style="font-size:11px; word-break:break-all;"><code>SHA256:{{ $ssh->fingerprint }}</code></div>
                            </div>
                            <form action="{{ route('admin.users.ssh-keys.delete', [$user->id, $ssh->id]) }}" method="POST" style="margin:0;" onsubmit="return confirm('Remove SSH key {{ $ssh->name }}?');">
                                {!! csrf_field() !!}
                                {!! method_field('DELETE') !!}
                                <button type="submit" class="btn btn-xs btn-danger"><i class="fa fa-trash"></i></button>
                            </form>
                        </div>
                    @empty
                        <p class="text-muted small" style="margin:0;">No SSH public keys added.</p>
                    @endforelse
                </div>
            </div>
        </div>
    </div>

    {{-- RIGHT COLUMN: Luminol Preferences & Associated Servers --}}
    <div class="col-md-6">
        <div class="box box-primary">
            <div class="box-header with-border" style="display:flex; align-items:center; justify-content:space-between;">
                <h3 class="box-title"><i class="fa fa-sliders" style="margin-right:6px; color:var(--lm-primary);"></i> Luminol Preferences</h3>
                @if($hasCustomPreferences)
                    <span class="lm-pill lm-pill-ok">Customized</span>
                @else
                    <span class="lm-pill">Using Defaults</span>
                @endif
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
                                <option value="light" @if($preferences['theme'] === 'light') selected @endif>Light</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-6">
                            <label class="control-label">Sidebar Style</label>
                            <select name="sidebarStyle" class="form-control">
                                <option value="default" @if($preferences['sidebarStyle'] === 'default') selected @endif>Default (Full Labels)</option>
                                <option value="simple" @if($preferences['sidebarStyle'] === 'simple') selected @endif>Simple (Icon Only)</option>
                            </select>
                        </div>
                    </div>

                    <div class="row">
                        <div class="form-group col-sm-6">
                            <label class="control-label">Luminol Assistant Effects</label>
                            <select name="visualMode" class="form-control">
                                <option value="modern" @if($preferences['visualMode'] === 'modern') selected @endif>Modern</option>
                                <option value="optimize" @if($preferences['visualMode'] === 'optimize') selected @endif>Optimize</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-6">
                            <label class="control-label">High Contrast Mode</label>
                            <select name="highContrast" class="form-control">
                                <option value="off" @if($preferences['highContrast'] === 'off') selected @endif>Off</option>
                                <option value="system" @if($preferences['highContrast'] === 'system') selected @endif>System</option>
                                <option value="on" @if($preferences['highContrast'] === 'on') selected @endif>On</option>
                            </select>
                        </div>
                    </div>

                    <div class="row">
                        <div class="form-group col-sm-6">
                            <label class="control-label">Assistant Chat Width</label>
                            <select name="chatWidth" class="form-control">
                                <option value="compact" @if($preferences['chatWidth'] === 'compact') selected @endif>Compact</option>
                                <option value="default" @if($preferences['chatWidth'] === 'default') selected @endif>Default</option>
                                <option value="wide" @if($preferences['chatWidth'] === 'wide') selected @endif>Wide</option>
                                <option value="full" @if($preferences['chatWidth'] === 'full') selected @endif>Full</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-6">
                            <label class="control-label">Interface Font</label>
                            <select name="uiFont" class="form-control">
                                <option value="inter" @if($preferences['uiFont'] === 'inter') selected @endif>Inter</option>
                                <option value="geist" @if($preferences['uiFont'] === 'geist') selected @endif>Geist</option>
                                <option value="system" @if($preferences['uiFont'] === 'system') selected @endif>System</option>
                            </select>
                        </div>
                    </div>

                    <div class="row">
                        <div class="form-group col-sm-4">
                            <label class="control-label">UI Font Size (12–16)</label>
                            <input type="number" min="12" max="16" name="uiFontSize" value="{{ $preferences['uiFontSize'] }}" class="form-control">
                        </div>
                        <div class="form-group col-sm-4">
                            <label class="control-label">File Editor Font</label>
                            <select name="editorFont" class="form-control">
                                <option value="system" @if($preferences['editorFont'] === 'system') selected @endif>System</option>
                                <option value="roboto-mono" @if($preferences['editorFont'] === 'roboto-mono') selected @endif>Roboto Mono</option>
                                <option value="jetbrains-mono" @if($preferences['editorFont'] === 'jetbrains-mono') selected @endif>JetBrains Mono</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-4">
                            <label class="control-label">Code Size (11–20)</label>
                            <input type="number" min="11" max="20" name="editorFontSize" value="{{ $preferences['editorFontSize'] }}" class="form-control">
                        </div>
                    </div>

                    <div class="row">
                        <div class="form-group col-sm-6 no-margin-bottom">
                            <label class="control-label">Keep Error Notifications</label>
                            <select name="keepErrorsUntilDismissed" class="form-control">
                                <option value="1" @if($preferences['keepErrorsUntilDismissed']) selected @endif>Until dismissed (On)</option>
                                <option value="0" @if(!$preferences['keepErrorsUntilDismissed']) selected @endif>Auto-hide (Off)</option>
                            </select>
                        </div>
                        <div class="form-group col-sm-6 no-margin-bottom">
                            <label class="control-label">Wrap Editor Lines</label>
                            <select name="editorLineWrap" class="form-control">
                                <option value="1" @if($preferences['editorLineWrap']) selected @endif>Enabled</option>
                                <option value="0" @if(!$preferences['editorLineWrap']) selected @endif>Disabled</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div class="box-footer" style="display:flex; justify-content:space-between; align-items:center;">
                    <button type="submit" name="reset_preferences" value="1" class="btn btn-sm btn-default">
                        <i class="fa fa-undo"></i> Reset to Defaults
                    </button>
                    <button type="submit" class="btn btn-sm btn-primary">
                        <i class="fa fa-save"></i> Save Preferences
                    </button>
                </div>
            </form>
        </div>

        {{-- Owned Servers --}}
        <div class="box">
            <div class="box-header with-border">
                <h3 class="box-title"><i class="fa fa-server" style="margin-right:6px; color:var(--lm-primary);"></i> Owned Servers ({{ $user->servers->count() }})</h3>
            </div>
            <div class="box-body no-padding">
                <table class="table table-hover">
                    <thead>
                        <tr>
                            <th>Server</th>
                            <th>Node</th>
                            <th class="text-right">Quick Links</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse($user->servers as $srv)
                            <tr>
                                <td>
                                    <a href="{{ route('admin.servers.view', $srv->id) }}" style="font-weight:600;">{{ $srv->name }}</a>
                                    <div class="text-muted" style="font-size:11px;"><code>{{ $srv->uuidShort }}</code></div>
                                </td>
                                <td>{{ optional($srv->node)->name ?? '—' }}</td>
                                <td class="text-right">
                                    <a href="{{ route('admin.servers.view', $srv->id) }}" class="btn btn-xs btn-default">Admin</a>
                                    <a href="/server/{{ $srv->uuidShort }}" target="_blank" class="btn btn-xs btn-default"><i class="fa fa-external-link"></i> Console</a>
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="3" class="text-center text-muted" style="padding:18px;">This user does not own any servers.</td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>

        {{-- Danger Zone: Delete User --}}
        <div class="box box-danger">
            <div class="box-header with-border">
                <h3 class="box-title">Delete User Account</h3>
            </div>
            <div class="box-body">
                <p class="no-margin text-muted">There must be no servers owned by this account before it can be permanently deleted.</p>
            </div>
            <div class="box-footer text-right">
                <form action="{{ route('admin.users.delete', $user->id) }}" method="POST" style="margin:0;" onsubmit="return confirm('Permanently delete user {{ $user->username }}?');">
                    {!! csrf_field() !!}
                    {!! method_field('DELETE') !!}
                    <button id="delete" type="submit" class="btn btn-sm btn-danger" {{ $user->servers->count() < 1 ? '' : 'disabled' }}>
                        <i class="fa fa-trash"></i> Delete User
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
