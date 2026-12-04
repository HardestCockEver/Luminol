@extends('layouts.admin')

@section('title')
    Users
@endsection

@section('content-header')
    <h1>Users<small>Manage accounts, avatars, security credentials, and Luminol preferences.</small></h1>
    <ol class="breadcrumb">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">Users</li>
    </ol>
@endsection

@section('content')
<div class="row">
    <div class="col-xs-12">
        <div class="box box-primary">
            <div class="box-header with-border" style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:10px;">
                <h3 class="box-title">User Directory ({{ $users->total() }})</h3>
                <div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">
                    <form action="{{ route('admin.users') }}" method="GET" style="margin:0;">
                        <div class="input-group input-group-sm" style="width: 260px;">
                            <input type="text" name="query" class="form-control" value="{{ $search ?? request()->input('query') }}" placeholder="Search username, email, UUID…">
                            <div class="input-group-btn">
                                <button type="submit" class="btn btn-default"><i class="fa fa-search"></i></button>
                            </div>
                        </div>
                    </form>
                    <a href="{{ route('admin.users.new') }}" class="btn btn-sm btn-primary"><i class="fa fa-user-plus"></i> Create New</a>
                </div>
            </div>
            <div class="box-body table-responsive no-padding">
                <table class="table table-hover">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>User</th>
                            <th>Full Name</th>
                            <th class="text-center">Security</th>
                            <th class="text-center">Theme</th>
                            <th class="text-center" data-toggle="tooltip" title="Servers owned by this user">Owned</th>
                            <th class="text-center" data-toggle="tooltip" title="Servers accessible as a subuser">Subuser</th>
                            <th class="text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach ($users as $user)
                            @php
                                $uPrefs = $user->resolvedPreferences();
                            @endphp
                            <tr>
                                <td><code>#{{ $user->id }}</code></td>
                                <td>
                                    <div style="display:flex; align-items:center; gap:11px;">
                                        <a href="{{ route('admin.users.view', $user->id) }}" style="position:relative; display:inline-block; flex:none;">
                                            <img src="{{ $user->display_avatar_url }}" class="lm-avatar-sm" style="width:34px; height:34px;" alt="{{ $user->username }}" />
                                            @if($user->avatar_url)
                                                <span title="Custom avatar uploaded" style="position:absolute; right:-2px; bottom:-2px; width:10px; height:10px; border-radius:999px; background:var(--lm-primary); border:2px solid var(--lm-surface);"></span>
                                            @endif
                                        </a>
                                        <div style="min-width:0;">
                                            <div style="display:flex; align-items:center; gap:6px;">
                                                <a href="{{ route('admin.users.view', $user->id) }}" style="font-weight:600;">{{ $user->username }}</a>
                                                @if($user->root_admin)
                                                    <span class="lm-pill lm-pill-admin" style="padding:1px 6px; font-size:10px;"><i class="fa fa-star"></i> Admin</span>
                                                @endif
                                            </div>
                                            <div class="text-muted" style="font-size:12px;">{{ $user->email }}</div>
                                        </div>
                                    </div>
                                </td>
                                <td>{{ $user->name_first }} {{ $user->name_last }}</td>
                                <td class="text-center">
                                    @if($user->use_totp)
                                        <span class="label label-success" data-toggle="tooltip" title="2FA Enabled"><i class="fa fa-lock"></i> 2FA</span>
                                    @else
                                        <span class="label label-default" data-toggle="tooltip" title="2FA Disabled"><i class="fa fa-unlock"></i> No 2FA</span>
                                    @endif
                                    @if(($user->passkeys_count ?? 0) > 0)
                                        <span class="label label-info" data-toggle="tooltip" title="Registered Passkeys"><i class="fa fa-key"></i> {{ $user->passkeys_count }}</span>
                                    @endif
                                </td>
                                <td class="text-center">
                                    <span class="lm-pill">{{ ucfirst($uPrefs['theme']) }} &middot; {{ ucfirst($uPrefs['sidebarStyle']) }}</span>
                                </td>
                                <td class="text-center">
                                    <a href="{{ route('admin.servers', ['filter[owner_id]' => $user->id]) }}"><code>{{ $user->servers_count }}</code></a>
                                </td>
                                <td class="text-center"><code>{{ $user->subuser_of_count }}</code></td>
                                <td class="text-right">
                                    <a href="{{ route('admin.users.view', $user->id) }}" class="btn btn-xs btn-default">
                                        <i class="fa fa-sliders"></i> Manage
                                    </a>
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
            @if($users->hasPages())
                <div class="box-footer with-border">
                    <div class="col-md-12 text-center">{!! $users->appends(['query' => Request::input('query')])->render() !!}</div>
                </div>
            @endif
        </div>
    </div>
</div>
@endsection
