@extends('layouts.admin')

@section('title')
    Dashboard
@endsection

@section('content-header')
    <h1>Luminol Overview<small>Infrastructure, users, and runtime health at a glance.</small></h1>
    <ol class="breadcrumb">
        <li><a href="{{ route('admin.index') }}">Admin</a></li>
        <li class="active">Dashboard</li>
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

<div class="lm-user-hero" style="margin-bottom: 18px;">
    <div class="lm-user-hero-left">
        <div class="lm-stat-icon" style="width: 46px; height: 46px; border-radius: 12px; font-size: 20px;">
            <i class="fa fa-bolt"></i>
        </div>
        <div>
            <div style="display:flex; align-items:center; flex-wrap:wrap; gap:8px;">
                <span style="font-size:16px; font-weight:600; color:var(--lm-text);">
                    Luminol Panel <code>v{{ $currentVer }}</code>
                </span>
                <span class="lm-pill">Alpha</span>
                @if($isLatest)
                    <span class="lm-pill lm-pill-ok"><i class="fa fa-check-circle"></i> Up to date</span>
                @else
                    <span class="lm-pill lm-pill-admin"><i class="fa fa-arrow-circle-up"></i> Update available: v{{ $latestVer }}</span>
                @endif
            </div>
            <div style="margin-top:4px; font-size:12.5px; color:var(--lm-text-secondary);">
                @if($isLatest)
                    Checked against <a href="{{ $version->getGithubUrl() }}" target="_blank" rel="noreferrer">{{ $version->getGithubRepo() }}</a> releases &middot; Wings compatible daemon target: <code>{{ $version->getDaemon() }}</code>
                @else
                    Luminol <strong>v{{ $latestVer }}</strong> is available on GitHub Releases &mdash;
                    <a href="{{ $version->getReleaseUrl() }}" target="_blank" rel="noreferrer">View release notes &amp; download</a>.
                @endif
            </div>
        </div>
    </div>
    <div style="display:flex; flex-wrap:wrap; gap:8px;">
        <a href="{{ route('admin.servers.new') }}" class="btn btn-sm btn-primary"><i class="fa fa-plus"></i> New Server</a>
        <a href="{{ route('admin.users.new') }}" class="btn btn-sm btn-default"><i class="fa fa-user-plus"></i> New User</a>
        <a href="{{ route('admin.nodes.new') }}" class="btn btn-sm btn-default"><i class="fa fa-sitemap"></i> Add Node</a>
        <a href="{{ route('admin.settings') }}" class="btn btn-sm btn-default"><i class="fa fa-sliders"></i> Settings</a>
        <a href="{{ $version->getGithubUrl() }}" target="_blank" rel="noreferrer" class="btn btn-sm btn-default"><i class="fa fa-github"></i> Luminol GitHub</a>
    </div>
</div>

<div class="lm-bento-grid">
    <div class="lm-stat-card">
        <div>
            <div class="lm-stat-label">Total Servers</div>
            <div class="lm-stat-value">{{ number_format($stats['servers_total']) }}</div>
            <div class="lm-stat-sub">
                @if($stats['servers_suspended'] > 0)
                    <span style="color:var(--lm-danger);">{{ $stats['servers_suspended'] }} suspended</span>
                @else
                    All instances active
                @endif
            </div>
        </div>
        <span class="lm-stat-icon"><i class="fa fa-server"></i></span>
    </div>

    <div class="lm-stat-card">
        <div>
            <div class="lm-stat-label">Registered Users</div>
            <div class="lm-stat-value">{{ number_format($stats['users_total']) }}</div>
            <div class="lm-stat-sub">{{ $stats['users_admins'] }} admins &middot; {{ $stats['users_2fa'] }} with 2FA</div>
        </div>
        <span class="lm-stat-icon"><i class="fa fa-users"></i></span>
    </div>

    <div class="lm-stat-card">
        <div>
            <div class="lm-stat-label">Wings Nodes</div>
            <div class="lm-stat-value">{{ number_format($stats['nodes_total']) }}</div>
            <div class="lm-stat-sub">{{ $stats['allocations_assigned'] }} / {{ $stats['allocations_total'] }} ports &middot; {{ $ramGb }} GB RAM</div>
        </div>
        <span class="lm-stat-icon"><i class="fa fa-sitemap"></i></span>
    </div>

    <div class="lm-stat-card">
        <div>
            <div class="lm-stat-label">Databases &amp; Backups</div>
            <div class="lm-stat-value">{{ number_format($stats['databases_total']) }}</div>
            <div class="lm-stat-sub">{{ number_format($stats['backups_total']) }} stored snapshots &middot; {{ $diskGb }} GB disk pool</div>
        </div>
        <span class="lm-stat-icon"><i class="fa fa-database"></i></span>
    </div>
</div>

<div class="row">
    <div class="col-md-7">
        <div class="box">
            <div class="box-header with-border" style="display:flex; align-items:center; justify-content:space-between;">
                <h3 class="box-title"><i class="fa fa-server" style="margin-right:6px; color:var(--lm-primary);"></i> Recent Servers</h3>
                <a href="{{ route('admin.servers') }}" class="btn btn-xs btn-default">View All</a>
            </div>
            <div class="box-body table-responsive no-padding">
                <table class="table table-hover">
                    <thead>
                        <tr>
                            <th>Server</th>
                            <th>Owner</th>
                            <th>Node</th>
                            <th>Allocation</th>
                            <th class="text-right">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        @forelse($recentServers as $srv)
                            <tr>
                                <td>
                                    <a href="{{ route('admin.servers.view', $srv->id) }}" style="font-weight:600;">{{ $srv->name }}</a>
                                    <div class="text-muted" style="font-size:11px;"><code>{{ $srv->uuidShort }}</code></div>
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

    <div class="col-md-5">
        <div class="box">
            <div class="box-header with-border" style="display:flex; align-items:center; justify-content:space-between;">
                <h3 class="box-title"><i class="fa fa-users" style="margin-right:6px; color:var(--lm-primary);"></i> Recent Users</h3>
                <a href="{{ route('admin.users') }}" class="btn btn-xs btn-default">Manage Users</a>
            </div>
            <div class="box-body no-padding">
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
                                        <img src="{{ $usr->display_avatar_url }}" class="lm-avatar-sm" alt="{{ $usr->username }}">
                                        <div style="min-width:0;">
                                            <a href="{{ route('admin.users.view', $usr->id) }}" style="font-weight:600; display:block; line-height:1.25;">{{ $usr->username }}</a>
                                            <span class="text-muted" style="font-size:11.5px;">{{ $usr->email }}</span>
                                        </div>
                                    </div>
                                </td>
                                <td class="text-center"><code>{{ $usr->servers_count }}</code></td>
                                <td class="text-right">
                                    @if($usr->root_admin)
                                        <span class="lm-pill lm-pill-admin"><i class="fa fa-star"></i> Admin</span>
                                    @else
                                        <span class="lm-pill">User</span>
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

        <div class="box">
            <div class="box-header with-border">
                <h3 class="box-title"><i class="fa fa-microchip" style="margin-right:6px; color:var(--lm-primary);"></i> Runtime Environment</h3>
            </div>
            <div class="box-body">
                <div class="lm-kv-row">
                    <span class="text-muted">Panel Build</span>
                    <span><strong>Luminol v{{ $currentVer }}</strong> <span class="lm-pill">Alpha</span></span>
                </div>
                <div class="lm-kv-row">
                    <span class="text-muted">PHP / Laravel</span>
                    <span><code>PHP {{ PHP_VERSION }}</code> &middot; <code>Laravel {{ app()->version() }}</code></span>
                </div>
                <div class="lm-kv-row">
                    <span class="text-muted">Cache &amp; Queue Driver</span>
                    <span><code>{{ config('cache.default') }}</code> / <code>{{ config('queue.default') }}</code></span>
                </div>
                <div class="lm-kv-row">
                    <span class="text-muted">Luminol Assistant</span>
                    <span>
                        @if(filled(config('services.luminol_ai.api_key')))
                            <span class="lm-pill lm-pill-ok">Configured ({{ config('services.luminol_ai.model') }})</span>
                        @else
                            <span class="lm-pill">API key not set</span>
                        @endif
                    </span>
                </div>
            </div>
        </div>
    </div>
</div>
@endsection
