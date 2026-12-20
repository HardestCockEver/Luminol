# Luminol Panel — AI & Developer Handoff Guide

> Last updated: **2026-12-21** (based on `origin/main` commit `d91dfc9`)

This document gives any incoming AI assistant or developer full context on **Luminol Panel** (`v0.1 Alpha`) so work can continue immediately without rediscovering architecture, visual rules, or past pitfalls.

---

## 1. Project Identity & Environment

- **Project**: **Luminol Panel** (`v0.1 Alpha`) — standalone full-source fork of Pterodactyl Panel `v1.15.3`.
- **Workspace Path**: `/var/www/pterodactyl`
- **Git Remote**: `origin` -> `https://github.com/HardestCockEver/Luminol.git` (active branch: `main`)
- **Live Domain**: `https://luminol.knualabs.icu`
- **Tech Stack**:
  - **Backend**: PHP `8.3` + Laravel `12` (`app/`, `config/`, `routes/`, `resources/views/`)
  - **Client Frontend**: React `19`, TypeScript `5.1`, Webpack `5`, Ant Design `6.6.7`, Lucide icons (`LuminolIcon` via `morphicons`), `styled-components` `v5.3.11` (`styled-components/macro`), Tailwind CSS `3`, Easy-Peasy state store (`resources/scripts/`)
  - **Admin Frontend**: Blade templates (`resources/views/admin/`, `resources/views/layouts/admin.blade.php`) + custom zero-reload SPA router + unified stylesheet (`public/themes/pterodactyl/css/luminol-admin.css`) matching the Client UI 1:1.
- **Node Toolchain**: Node `v24.22.1` / npm `11.19.1` lives in `/root/.nvm/versions/node/v24.22.1/bin` (not always in default shell `PATH`).

---

## 2. Build, Cache, & Deploy Commands

Always run typecheck + production Webpack build after editing anything in `resources/scripts/` or `tailwind.config.js`:

```bash
export PATH="/root/.nvm/versions/node/v24.22.1/bin:$PATH"
npm run tsc && npm run build:production
```

After frontend builds or Blade/PHP edits:

```bash
php artisan config:clear
php artisan view:clear
chown -R www-data:www-data public/assets storage bootstrap/cache
```

For PHP changes, always lint modified files before committing:

```bash
php -l path/to/File.php
```

> **Note**: Production build takes ~75–85 seconds and emits hashed bundles into `public/assets/` (gitignored; served directly on the server).

---

## 3. Implemented Features & Key File Map

### A. Theme Engine, Typography & Quantum-Glass
- **Themes**: `Dark` (default), `Black OLED` (`html[data-luminol-mode='oled']`), `Light` (`html[data-luminol-mode='light']`), `System`, plus `High Contrast` (`data-luminol-contrast='high'`).
- **Quantum-Glass Background (`Experimental`)**:
  - Attribute: `html[data-luminol-glass='on']`.
  - Design rule: **Borderless frosted glass** (`border: 0`, translucent tint matched to Dark / OLED / Light via `--luminol-glass-bg`, `--luminol-glass-filter`, `--luminol-glass-shadow`). Never blur unfocused page backdrops/masks (`backdrop-filter: none` on modal/drawer scrims).
  - Toggle confirmation modal in `AccountPreferencesContainer.tsx` locks background scroll on both ON and OFF toggles.
- **Typography**:
  - Default UI font is **`Geist Variable`** (`uiFont: 'geist'`), with `Inter` and `System` options; default code font is **`JetBrains Mono Variable`** (`editorFont: 'jetbrains-mono'`).
  - Numbers in telemetry, Cron rows, Chmod badges, and permission counters use `font-variant-numeric: tabular-nums`.
  - Legacy uppercase Pterodactyl form labels (`SCHEDULE NAME`, `MINUTE`, etc.) were replaced with clean sentence/title case in `Label.tsx` and schedule/file/user views.
- **Key Files**:
  - `resources/scripts/assets/css/GlobalStylesheet.ts`
  - `resources/scripts/components/luminol/LuminolPreferences.tsx`
  - `resources/scripts/components/luminol/LuminolTheme.tsx`
  - `resources/scripts/components/dashboard/AccountPreferencesContainer.tsx`
  - `tailwind.config.js`
  - `resources/views/templates/wrapper.blade.php` (early no-flash theme/glass hydration script)

### B. Client Navigation, Dropdowns & Notifications
- **Account Dock Navigation**: `resources/scripts/components/dashboard/AccountNavigation.tsx`
  - Uses true SVG `<mask>` cutouts (prevents solid white icon blocks in Quantum-glass).
  - Active pill uses a smooth `520ms cubic-bezier(0.32, 0.72, 0, 1)` glide with optimistic `0ms` frame start and zero grey click-flash.
- **Dropdowns (Quantum-glass ready)**:
  - `resources/scripts/components/elements/LuminolSelect.tsx` (Select controls)
  - `resources/scripts/components/elements/DropdownMenu.tsx` (3-dots menus for Backup `BackupContextMenu.tsx`, File Manager `FileDropdownMenu.tsx`, Login language selector)
  - `resources/scripts/components/AccountMenu.tsx` (Top-right profile menu)
- **Unified Bottom-Right Compact Horizontal Notifications**:
  - Client: `resources/scripts/components/luminol/LuminolNotificationCenter.tsx`, `resources/scripts/components/elements/SensitiveIp.tsx` (`CopyToast`), `resources/scripts/components/elements/CopyOnClick.tsx`
  - Admin: `resources/views/layouts/admin.blade.php` + `.lm-toast-center` in `public/themes/pterodactyl/css/luminol-admin.css`
  - Auto-dismissing toasts show a `2px` shrinking bottom countdown bar; when `keepErrorsUntilDismissed` is enabled, errors/warnings stay open with a manual `×` close button.

### C. Server Command Center, Transfer, RAM Alerts & Node Socket Status
- **Bento Console & Telemetry**: `resources/scripts/components/server/console/ServerConsoleContainer.tsx`, `ServerDetailsBlock.tsx`, `StatGraphs.tsx`, `SmoothTelemetryChart.tsx`
- **Real-time Server RAM Usage Alerts**: `resources/scripts/components/server/MemoryAlertListener.tsx` (mounted in `ServerRouter.tsx`; triggers warning at `>= 85%` and critical OOM alert at `>= 95%` with 2-sample streak + hysteresis anti-spam).
- **Node Unreachable & Topbar Connection Line**: `resources/scripts/components/server/WebsocketHandler.tsx`
  - Disconnected state shows a looping `2px` red topbar line + bottom-right Quantum-glass Node Unreachable notification card with Retry & auto-reconnect.
  - Reconnecting/connected triggers a `2px` green `0% -> 100%` loading sweep.
- **Server Transfer & Conflict States**: `resources/scripts/components/server/ConflictStateRenderer.tsx`, `resources/scripts/components/elements/ScreenBlock.tsx`, `app/Transformers/Api/Client/ServerTransformer.php` (live Source -> Destination pipeline, elapsed timer, step pills, `TRANSFER_LOGS` stream).

### D. Luminol AI Assistant
- **File**: `resources/scripts/components/dashboard/LuminolAssistant.tsx` (+ backend `AiAssistantController.php` & `resources/scripts/api/ai/streamLuminolAiChat.ts`).
- **Layout**: Open, **borderless, top-down full-height editorial conversation canvas** (NO bottom box, NO colored chat-bubble boxes, NO per-message avatars or logos).
  - Idle: only ambient screen aura (`AmbientGlowViewport` / `OptimizeCleanFrame`) + bottom glowing prompt composer.
  - Active (`turns.length > 0`): blurred atmospheric backdrop (`ConversationBackdrop`), user question moves to the top as a clean bold heading (`UserPromptHeading`), AI answer streams directly beneath in open prose (`AssistantProse`), separated by subtle hairline dividers, with minimal top floating controls (`+ Mới`, `×` / `Esc` / double-tap outside) and inline `Sao chép` / `Tạo lại` buttons.

### E. Redesigned Popups / Modals & Subuser Mobile Fix
- **Base Modals**: `resources/scripts/components/elements/Modal.tsx` (supports `maxWidth` prop, slim `5px` scrollbar), `resources/scripts/components/elements/dialog/Dialog.tsx`, `resources/scripts/components/elements/ConfirmationModal.tsx`.
- **Subuser Invite/Manage Modal**: `resources/scripts/components/server/users/EditSubuserModal.tsx`, `PermissionTitleBox.tsx`, `PermissionRow.tsx`
  - `680px` desktop width, live permission search filter, 2-column grid on desktop (`>= 560px`) / 1-column on mobile, `autoFocus` disabled on touch devices, and block-level scroll container so cards never collapse on mobile.
- **Refreshed Legacy Modals**: `EditScheduleModal.tsx`, `TaskDetailsModal.tsx`, `DatabaseRow.tsx`, `ApiKeyModal.tsx`, `SearchModal.tsx`, `ChmodFileModal.tsx`, `RenameFileModal.tsx`, `FileNameModal.tsx`, `JavaVersionModalFeature.tsx`, `GSLTokenModalFeature.tsx`, `PIDLimitModalFeature.tsx`, `EulaModalFeature.tsx`, `SteamDiskSpaceFeature.tsx`, `HytaleOauthRequireFeature.tsx`.

### F. Admin Panel SPA Router, Popovers & Multi-Provider CAPTCHA
- **Admin SPA Shell**: `resources/views/layouts/admin.blade.php` + `public/themes/pterodactyl/css/luminol-admin.css`
  - Zero-reload History API router with top progress bar, custom select menus (`upgradePageSelects`), sliding tab gliders (`upgradePageGliders`), avatar zoom lightbox, and styled Bootstrap 3 popovers/tooltips (including the Node FQDN `Why?` pill in `resources/views/admin/nodes/view/settings.blade.php` and `resources/views/admin/nodes/new.blade.php`).
- **Multi-Provider CAPTCHA (Admin → Settings → Advanced)**:
  - Supports **Google reCAPTCHA (v2 Invisible)**, **hCaptcha**, and **Cloudflare Turnstile** with independent per-provider Site Key & Secret Key storage.
  - Backend: `config/recaptcha.php`, `app/Providers/SettingsServiceProvider.php`, `app/Http/Requests/Admin/Settings/AdvancedSettingsFormRequest.php`, `app/Http/Controllers/Admin/Settings/AdvancedController.php`, `app/Http/ViewComposers/AssetComposer.php`, `app/Http/Middleware/VerifyReCaptcha.php`.
  - Frontend: `resources/scripts/components/auth/CaptchaWidget.tsx`, `LoginContainer.tsx`, `ForgotPasswordContainer.tsx`, `resources/scripts/state/settings.ts`, `resources/scripts/api/auth/login.ts`, `requestPasswordResetEmail.ts`.
  - Safety behavior: If a provider is selected with empty keys, `AssetComposer` & `VerifyReCaptcha` fail open so admins are never locked out of login.

### G. PWA & Passkeys & System Backups
- **PWA**: `public/manifest.json` + `public/sw.js` registered in `wrapper.blade.php`.
- **Passkeys**: `UserPasskey`, `PasskeyController`, `SetupPasskeyDialog.tsx`, `DeletePasskeyDialog.tsx`, `ConfigurePasskeysForm.tsx`.
- **System Backups**: `RunSystemBackupsCommand`, `SystemBackupsSection`.

---

## 4. Critical Technical Gotchas (Read Before Editing!)

1. **`styled-components` v5.3.11 Single-`&` Selector Bug**:
   - **NEVER** write `html[...] & { prop: ${(p) => ...} }` with a single `&` on components that render multiple sibling instances with different prop values (e.g. dropdown options, nav items).
   - In `styled-components` 5.3.11, single `&` inside an ancestor selector expands to the shared static component class (`.sc-xxxx`), causing the last-rendered instance's dynamic CSS to overwrite ALL siblings!
   - **Always use double ampersand `html[...] && { ... }`** or CSS custom properties (`--var`) whenever dynamic `${(p) => ...}` interpolations appear inside an ancestor selector.
2. **Flexbox Shrink Trap Inside Scrollable Modals (Mobile)**:
   - Never put cards with `overflow: hidden` directly inside a `display: flex; flex-direction: column; overflow-y: auto` scroll wrapper without `flex: none` (or better, use `display: block` with `& > * + * { margin-top: ... }` like `PermissionsScroll` in `EditSubuserModal.tsx`). Otherwise mobile Chrome/Brave shrinks child cards down to just their header bar.
3. **Quantum-Glass Surface Discipline**:
   - Quantum-glass surfaces (`data-luminol-glass='on'`) must remain **borderless** (`border: 0 !important`), translucent (`var(--luminol-glass-bg)`), and use `var(--luminol-glass-filter)`.
   - Never apply `backdrop-filter` to full-screen modal/sidebar overlay masks (`ModalMask`, `Backdrop`, `.sweet-overlay`).
4. **Admin Blade Scripts & SPA Navigation**:
   - Inline `<script>` tags inside `@section('footer-scripts')` in Admin pages are re-executed by the SPA router in `resources/views/layouts/admin.blade.php`. Wrap page scripts in an IIFE `(function () { ... })();` and ensure `hydrateCurrentPage()` / `teardownCurrentPage()` clean up any global popovers, tooltips, or timers.
5. **Easy-Peasy Typing**:
   - Always type `useStoreActions((actions: Actions<ApplicationStore>) => ...)` (not `(actions: ApplicationStore)`) to avoid `TS2349` build errors.
6. **Git Cleanliness & Local Excluded Files**:
   - `.git/info/exclude` intentionally ignores `/public/notify-preview.html` and `/a.jpg` (the user frequently drops screenshots at `/var/www/pterodactyl/a.jpg` for visual bug reports).
   - Never commit `.env`, `a.jpg`, `public/notify-preview.html`, or `panel.tar.gz`.

---

## 5. User Preferences & Communication Conventions

- **Language**: Respond concisely in **Vietnamese** unless the user writes in English.
- **File References**: Always use clickable `file://` markdown links (e.g. `[EditSubuserModal.tsx](file:///var/www/pterodactyl/resources/scripts/components/server/users/EditSubuserModal.tsx)`).
- **Screenshots**: When the user says `"xem anh a.jpg"`, inspect `/var/www/pterodactyl/a.jpg` directly.
- **Design Taste**:
  - Minimalist, borderless/subtle-border modern aesthetic across `Dark`, `Black OLED`, and `Light` modes.
  - Zero harsh browser focus rings, zero grey tap/click flashes, smooth silky motion curves (`cubic-bezier(0.16, 1, 0.3, 1)` / `cubic-bezier(0.32, 0.72, 0, 1)`).
  - For **Luminol AI**, never revert to chat-bubble boxes, avatars/logos, or a bottom boxed chat container.
- **Workflow**: After code changes, always run `npm run tsc && npm run build:production` (when frontend files changed) and/or `php -l` (when PHP files changed), clear caches, fix `www-data` ownership, commit clearly, and push to `origin/main`.

---

## 6. Recent Commit History (Latest First)

- `d91dfc9` / `1334d10` — Multi-provider CAPTCHA (`reCAPTCHA`, `hCaptcha`, `Cloudflare Turnstile`) in Admin Advanced Settings + Auth frontend & middleware.
- `e7461b3` — Fix Subuser modal mobile Flexbox clipping, wrapping, and slim modal scrollbars.
- `ecf6305` — Unify Geist typography & `tabular-nums`, redesign Subuser & legacy modals, Quantum-glass 3-dots menus (`Backup` & `File Manager`), and Admin Node `Why?` popovers.
- `9f7f3a7` — Redesign Luminol AI into a borderless top-down conversation canvas.
- `e36e812` — Fix `LuminolSelect` Quantum-glass option collision (`&&` / CSS var) & smooth 520ms `AccountNavigation` glide.
- `293d602` — Redesign Server Transfer screen, add RAM alerts (`MemoryAlertListener`), Node socket topbar indicator (`WebsocketHandler`), and dropdown Quantum-glass.
- `5045a84` / `47c496d` — Bottom-right compact horizontal Quantum-glass notifications + Account dock SVG `<mask>` fix.
- `ce8a11d`..`00a502c` — Experimental Quantum-glass background option + Dark/OLED/Light surface tuning.
- `25083ec` — Zero-reload Admin SPA navigation router with History API.
