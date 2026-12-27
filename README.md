# 3POINT42 Ultimate Community Bot

A modular Discord.js v14 bot with PostgreSQL persistence and an OAuth2 dashboard.

## Features in this project

- **Help menu:** `/help` opens an emoji-labelled category select menu with command summaries.
- **Welcome / goodbye:** configurable messages, welcome channel, and goodbye channel. Placeholders: `{user}`, `{username}`, `{server}`, `{memberCount}`.
- **Join-to-create voice rooms:** configure a lobby voice channel using `/jointocreate setup`; members joining it receive a temporary voice room. The owner can use `/voice-name` and `/voice-limit`.
- **Tickets:** `/ticket-panel` posts a create-ticket button; private ticket channels, support-role access, close button, and transcript-free close action.
- **Music:** play/search, pause, resume, skip, stop, queue, volume. Spotify links are recognized as metadata/search queries and matched to a separately playable source where available; Spotify protected streams are not extracted.
- **Moderation:** warn, warnings, timeout, kick, ban, purge, slowmode.
- **Security basics:** message spam / mention flood checks and join-burst alerts. These are guardrails, not a full anti-nuke rollback system.
- **XP and leaderboards:** message XP, voice time, rank, all-time and weekly message / voice leaderboards.
- **Staff tools:** private staff notes and moderation case log.
- **Utilities:** avatar, userinfo, serverinfo, poll, ping.
- **Dashboard:** Discord OAuth2 login, guild selection, welcome/goodbye settings, leaderboard view.

## Requirements

- Node.js 20.11+
- PostgreSQL 14+
- Discord application + bot
- FFmpeg available on PATH for voice playback
- Enable **Server Members Intent**, **Message Content Intent**, and **Guild Voice States Intent** in the Developer Portal.

## Install and run

1. Create a PostgreSQL database named `point42` (or change `DATABASE_URL`).
2. Copy `.env.example` to `.env` and fill in your credentials.
3. Install packages: `npm install`
4. Register slash commands: `npm run deploy`
5. Start bot and dashboard: `npm start`
6. Open `http://localhost:3000`.

Invite the bot using OAuth2 scopes `bot` and `applications.commands`. Grant only the permissions it needs: View Channels, Send Messages, Embed Links, Read Message History, Manage Messages, Moderate Members, Kick Members, Ban Members, Manage Channels, Connect, Speak.

## OAuth2 dashboard setup

Set `CLIENT_SECRET` and `DASHBOARD_URL`. Add this redirect URL to your Discord application's OAuth2 redirect URLs:

`http://localhost:3000/auth/discord/callback`

For public deployment, use HTTPS and the matching public callback URL. The included Express memory session store is for single-process development only; use a persistent session store and add CSRF protection before production deployment.

## Music / Spotify note

Spotify URLs can identify a track and supply metadata. The bot searches for an available playable match (such as a YouTube result) using configured extractors. It does not log into Spotify, bypass DRM, or stream Spotify's protected audio. Provider extractors can change and may need maintenance.

## Production checklist

- Replace the development session store with Redis or PostgreSQL-backed sessions.
- Use HTTPS, CSRF protection, secure cookies, and rate limiting on dashboard routes.
- Back up PostgreSQL and monitor logs.
- Review moderation permissions, role hierarchy, anti-spam thresholds, and ticket permissions.
- Test everything in a private server before inviting it to a large community.
- Do not commit `.env` or share bot tokens.
