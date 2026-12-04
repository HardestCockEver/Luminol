@extends('layouts.admin')

@section('title')
    Users
@endsection

@section('content-header')
    <h1>Users<small>Manage accounts, avatars, security credentials, and preferences.</small></h1>
    <ol class="breadcrumb">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">Users</li>
    </ol>
@endsection

@section('content')
<div class="box">
    <div class="box-header with-border">
        <h3 class="box-title">All Users ({{ $users->total() }})</h3>
        <div class="box-tools">
            <form action="{{ route('admin.users') }}" method="GET" style="margin:0;">
                <div class="input-group input-group-sm" style="width: 260px;">
                    <input type="text" name="query" class="form-control" value="{{ $search ?? request()->input('query') }}" placeholder="Search users…">
                    <div class="input-group-btn">
                        <button type="submit" class="btn btn-default" aria-label="Search"><i class="fa fa-search"></i></button>
                    </div>
                </div>
            </form>
            <a href="{{ route('admin.users.new') }}" class="btn btn-sm btn-primary" style="height:34px;">Create User</a>
        </div>
    </div>
    <div class="box-body table-responsive no-padding">
        <table class="table table-hover">
            <thead>
                <tr>
                    <th>ID</th>
                    <th>User</th>
                    <th>Name</th>
                    <th class="text-center">Security</th>
                    <th class="text-center">Preferences</th>
                    <th class="text-center" data-toggle="tooltip" title="Servers owned by this user">Owned</th>
                    <th class="text-center" data-toggle="tooltip" title="Servers accessible as a subuser">Subuser</th>
                    <th class="text-right"></th>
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
                            <div style="display:flex; align-items:center; gap:10px;">
                                <a href="{{ route('admin.users.view', $user->id) }}" style="display:inline-flex; flex:none;">
                                    <img src="{{ $user->display_avatar_url }}" class="lm-avatar-row-img" alt="{{ $user->username }}" />
                                </a>
                                <div style="min-width:0;">
                                    <div style="display:flex; align-items:center; gap:6px;">
                                        <a href="{{ route('admin.users.view', $user->id) }}">{{ $user->username }}</a>
                                        @if($user->root_admin)
                                            <span class="lm-badge lm-badge-warning">Admin</span>
                                        @endif
                                    </div>
                                    <div class="text-muted" style="font-size:11.5px;">{{ $user->email }}</div>
                                </div>
                            </div>
                        </td>
                        <td>{{ $user->name_first }} {{ $user->name_last }}</td>
                        <td class="text-center">
                            @if($user->use_totp)
                                <span class="lm-badge lm-badge-success">2FA</span>
                            @else
                                <span class="lm-badge">No 2FA</span>
                            @endif
                            @if(($user->passkeys_count ?? 0) > 0)
                                <span class="lm-badge" title="Passkeys">{{ $user->passkeys_count }} passkey{{ $user->passkeys_count > 1 ? 's' : '' }}</span>
                            @endif
                        </td>
                        <td class="text-center">
                            <span class="lm-badge">{{ ucfirst($uPrefs['theme']) }} &middot; {{ ucfirst($uPrefs['sidebarStyle']) }}</span>
                        </td>
                        <td class="text-center">
                            <a href="{{ route('admin.servers', ['filter[owner_id]' => $user->id]) }}"><code>{{ $user->servers_count }}</code></a>
                        </td>
                        <td class="text-center"><code>{{ $user->subuser_of_count }}</code></td>
                        <td class="text-right">
                            <a href="{{ route('admin.users.view', $user->id) }}" class="btn btn-xs btn-default">Manage</a>
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
    @if($users->hasPages())
        <div class="box-footer text-center">
            {!! $users->appends(['query' => Request::input('query')])->render() !!}
        </div>
    @endif
</div>
@endsection
