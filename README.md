# Luminol Panel

**Luminol** is a custom, full-source fork of [Pterodactyl® Panel](https://github.com/pterodactyl/panel) (currently based on **v1.15.3**), featuring a native redesigned React 19 + TypeScript + Ant Design 6 frontend built directly into `resources/scripts/`.

## Key Highlights

- **Native Luminol UI (Dark, Light & High-Contrast)** — Full CSS variable palette (`GlobalStylesheet.ts` + dynamic `tailwind.config.js`), customizable interface & editor fonts (`Inter`, `Geist`, `Roboto Mono`, `JetBrains Mono`), and persistent `Default` / `Simple` (icon-only) sidebars.
- **Bento Server Command Center** — Redesigned `/server/:id` console layout with 60fps spline telemetry charts (`SmoothTelemetryChart.tsx`), inline resource gauges, and responsive command dock.
- **Luminol Assistant** — Built-in streaming assistant overlay (`LuminolSiriAi.tsx` + `AiAssistantController.php`) with `Modern` and `Optimize` visual modes.
- **WebAuthn Passkeys & Automated System Backups** — Native passkey login/registration (`UserPasskey`, `PasskeyController`) and scheduled system snapshots (`RunSystemBackupsCommand`, `SystemBackupsSection`).
- **Pterodactyl v1.15.3 Core** — Includes upstream security fixes and full Wings 1.x compatibility.

## Building from Source

Requirements:
- PHP `8.2` / `8.3` + Composer 2
- Node.js `>= 22` + Yarn (`1.x`) or npm

```bash
# 1. Install PHP & frontend dependencies
composer install --no-dev --optimize-autoloader
yarn install --frozen-lockfile

# 2. Typecheck & build production frontend assets into public/assets/
yarn tsc
yarn build:production

# 3. Run database migrations & clear caches
php artisan migrate --force
php artisan view:clear
php artisan config:clear
php artisan queue:restart
```

## Configuration (`.env`)

Copy `.env.example` to `.env` and configure your database, Redis, and optional Luminol Assistant endpoint:

```dotenv
LUMINOL_AI_BASE_URL=https://api.openai.com/v1
LUMINOL_AI_API_KEY=
LUMINOL_AI_MODEL=gpt-4o-mini
```

## Upstream & License

Forked from [pterodactyl/panel](https://github.com/pterodactyl/panel) (`v1.15.3`).
Released under the [MIT License](./LICENSE.md).
