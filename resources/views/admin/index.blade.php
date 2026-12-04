@extends('layouts.admin')

@section('title')
    Overview
@endsection

@section('content-header')
    <h1>Overview<small>System health, release status, and recent activity.</small></h1>
    <ol class="breadcrumb">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">Overview</li>
    </ol>
@endsection

@section('content')
@php
    $isLatest = $version->isLatestPanel();
    $currentVer = config('app.version', '0.1');
    $latestVer = $version->getPanel();
    $ramGb = round(($stats['memory_total_mb'] ?? 0) / 1024, 1);
    $diskGb = round(($stats['disk_total_mb'] ?? 0) / 1024, 1);
@endphp

<div class="lm-identity-bar">
    <div class="lm-identity-left">
        <div class="lm-identity-meta">
            <div class="lm-identity-title">
                <span>Luminol Panel</span>
                <code>v{{ $currentVer }}</code>
                <span class="lm-badge">Alpha</span>
                @if($isLatest)
                    <span class="lm-badge lm-badge-success">Up to date</span>
                @else
                    <span class="lm-badge lm-badge-warning">Update available &middot; v{{ $latestVer }}</span>
                @endif
            </div>
            <p class="lm-identity-sub">
                @if($isLatest)
                    Release channel synced with <a href="{{ $version->getGithubUrl() }}" target="_blank" rel="noreferrer" style="text-decoration:underline;">{{ $version->getGithubRepo() }}</a> &middot; Wings target <code>{{ $version->getDaemon() }}</code>
                @else
                    Luminol <strong>v{{ $latestVer }}</strong> is available on GitHub Releases &mdash;
                    <a href="{{ $version->getReleaseUrl() }}" target="_blank" rel="noreferrer" style="text-decoration:underline;">View release notes</a>
                @endif
            </p>
        </div>
    </div>

    <div class="lm-identity-actions">
        <a href="{{ route('admin.servers.new') }}" class="btn btn-sm btn-primary">New Server</a>
        <a href="{{ route('admin.users.new') }}" class="btn btn-sm btn-default">New User</a>
        <a href="{{ route('admin.nodes.new') }}" class="btn btn-sm btn-default">New Node</a>
        <a href="{{ route('admin.settings') }}" class="btn btn-sm btn-default">Settings</a>
        <a href="{{ $version->getGithubUrl() }}" target="_blank" rel="noreferrer" class="btn btn-sm btn-default">GitHub</a>
    </div>
</div>

<div class="lm-stats-grid">
    <div class="lm-stat">
        <div class="lm-stat-label">Servers</div>
        <div class="lm-stat-value">{{ number_format($stats['servers_total']) }}</div>
        <div class="lm-stat-meta">
            @if($stats['servers_suspended'] > 0)
                <span class="text-danger">{{ $stats['servers_suspended'] }} suspended</span>
            @else
                All instances active
            @endif
        </div>
    </div>

    <div class="lm-stat">
        <div class="lm-stat-label">Users</div>
        <div class="lm-stat-value">{{ number_format($stats['users_total']) }}</div>
        <div class="lm-stat-meta">{{ $stats['users_admins'] }} admins &middot; {{ $stats['users_2fa'] }} with 2FA</div>
    </div>

    <div class="lm-stat">
        <div class="lm-stat-label">Nodes</div>
        <div class="lm-stat-value">{{ number_format($stats['nodes_total']) }}</div>
        <div class="lm-stat-meta">{{ $stats['allocations_assigned'] }}/{{ $stats['allocations_total'] }} ports &middot; {{ $ramGb }} GB RAM</div>
    </div>

    <div class="lm-stat">
        <div class="lm-stat-label">Databases</div>
        <div class="lm-stat-value">{{ number_format($stats['databases_total']) }}</div>
        <div class="lm-stat-meta">{{ number_format($stats['backups_total']) }} backups &middot; {{ $diskGb }} GB disk</div>
    </div>
</div>

<div class="lm-split-grid lm-split-asym">
    <div class="lm-stack">
        <div class="box no-margin-bottom">
            <div class="box-header with-border">
                <h3 class="box-title">Recent Servers</h3>
                <div class="box-tools">
                    <a href="{{ route('admin.servers') }}" class="btn btn-xs btn-default">View all</a>
                </div>
            </div>
            <div class="box-body table-responsive no-padding">
                <table class="table table-hover">
                    <thead>
                        <tr>
                            <th>Server</th>
                            <th>Owner</th>
                            <th>Node</th>
                            <th>Connection</th>
                            <th class="text-right">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse($recentServers as $srv)
                            <tr>
                                <td>
                                    <a href="{{ route('admin.servers.view', $srv->id) }}">{{ $srv->name }}</a>
                                    <div class="text-muted" style="font-size:11.5px; margin-top:1px;"><code>{{ $srv->uuidShort }}</code></div>
                                </td>
                                <td>
                                    @if($srv->user)
                                        <a href="{{ route('admin.users.view', $srv->user->id) }}">{{ $srv->user->username }}</a>
                                    @else
                                        <span class="text-muted">&mdash;</span>
                                    @endif
                                </td>
                                <td>
                                    @if($srv->node)
                                        <a href="{{ route('admin.nodes.view', $srv->node->id) }}">{{ $srv->node->name }}</a>
                                    @else
                                        <span class="text-muted">&mdash;</span>
                                    @endif
                                </td>
                                <td>
                                    @if($srv->allocation)
                                        <code>{{ $srv->allocation->alias }}:{{ $srv->allocation->port }}</code>
                                    @else
                                        <span class="text-muted">&mdash;</span>
                                    @endif
                                </td>
                                <td class="text-right">
                                    @if($srv->isSuspended())
                                        <span class="label label-danger">Suspended</span>
                                    @elseif(!$srv->isInstalled())
                                        <span class="label label-warning">Installing</span>
                                    @else
                                        <span class="label label-success">Active</span>
                                    @endif
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="5" class="text-center text-muted" style="padding:24px;">No servers created yet.</td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <div class="lm-stack">
        <div class="box no-margin-bottom">
            <div class="box-header with-border">
                <h3 class="box-title">Recent Users</h3>
                <div class="box-tools">
                    <a href="{{ route('admin.users') }}" class="btn btn-xs btn-default">View all</a>
                </div>
            </div>
            <div class="box-body table-responsive no-padding">
                <table class="table table-hover">
                    <thead>
                        <tr>
                            <th>User</th>
                            <th class="text-center">Servers</th>
                            <th class="text-right">Role</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse($recentUsers as $usr)
                            <tr>
                                <td>
                                    <div style="display:flex; align-items:center; gap:10px;">
                                        <img src="{{ $usr->display_avatar_url }}" class="lm-avatar-row-img" alt="{{ $usr->username }}">
                                        <div style="min-width:0;">
                                            <a href="{{ route('admin.users.view', $usr->id) }}" style="display:block; line-height:1.3;">{{ $usr->username }}</a>
                                            <span class="text-muted" style="font-size:11.5px;">{{ $usr->email }}</span>
                                        </div>
                                    </div>
                                </td>
                                <td class="text-center"><code>{{ $usr->servers_count }}</code></td>
                                <td class="text-right">
                                    @if($usr->root_admin)
                                        <span class="lm-badge lm-badge-warning">Admin</span>
                                    @else
                                        <span class="lm-badge">User</span>
                                    @endif
                                </td>
                            </tr>
                        @empty
                            <tr>
                                <td colspan="3" class="text-center text-muted" style="padding:24px;">No users found.</td>
                            </tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>

        <div class="box no-margin-bottom">
            <div class="box-header with-border">
                <h3 class="box-title">Runtime</h3>
            </div>
            <div class="box-body">
                <div class="lm-kv-list">
                    <div class="lm-kv-row">
                        <span class="text-muted">Version</span>
                        <span>Luminol <code>v{{ $currentVer }}</code> <span class="lm-badge">Alpha</span></span>
                    </div>
                    <div class="lm-kv-row">
                        <span class="text-muted">Framework</span>
                        <span><code>PHP {{ PHP_VERSION }}</code> &middot; <code>Laravel {{ app()->version() }}</code></span>
                    </div>
                    <div class="lm-kv-row">
                        <span class="text-muted">Cache / Queue</span>
                        <span><code>{{ config('cache.default') }}</code> / <code>{{ config('queue.default') }}</code></span>
                    </div>
                    <div class="lm-kv-row">
                        <span class="text-muted">Assistant</span>
                        <span>
                            @if(filled(config('services.luminol_ai.api_key')))
                                <span class="lm-badge lm-badge-success">{{ config('services.luminol_ai.model') }}</span>
                            @else
                                <span class="lm-badge">Not configured</span>
                            @endif
                        </span>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>
@endsection
