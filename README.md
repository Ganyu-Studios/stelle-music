<h1 align="center">🌟 STELLE 🌟</h1>

### 🏠 [Homepage](https://github.com/Ganyu-Studios/stelle-music)

- This is the home of `Stelle`, a feature-rich Discord music bot built on [`Seyfert`](https://github.com/tiramisulabs/seyfert) and powered by [`hoshimi`](https://www.npmjs.com/package/hoshimi) (Lavalink).

### 🐐 What is Stelle?

Stelle was created with the purpose of exploring, learning and using the possibilities offered by [`Seyfert`](https://github.com/tiramisulabs/seyfert), a new library to interact with the Discord API.

[![Invite](https://img.shields.io/badge/Add%20the%20bot-%235865F2.svg?style=for-the-badge&logo=discord&logoColor=white)](https://discord.com/oauth2/authorize?client_id=1241085977544359968&permissions=36793408&integration_type=0&scope=bot+applications.commands)
[![Server](https://img.shields.io/badge/Support%20Server-%235865F2.svg?style=for-the-badge&logo=discord&logoColor=white)](https://discord.com/invite/4JmKY8wgB6)

![Stelle](https://i.imgur.com/cDBZPmd.png)

She has been created with the following technologies:

![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white) ![Seyfert](https://img.shields.io/badge/seyfert-%23CB3837.svg?style=for-the-badge&logo=npm&logoColor=white) ![Lavalink](<https://img.shields.io/badge/Lavalink%20(hoshimi)-%23ff624a.svg?style=for-the-badge&logo=&logoColor=white>) ![MongoDB](https://img.shields.io/badge/MongoDB-%234ea94b.svg?style=for-the-badge&logo=mongodb&logoColor=white) ![Prisma](https://img.shields.io/badge/Prisma-1a202c?style=for-the-badge&logo=prisma&logoColor=white) ![Redis](https://img.shields.io/badge/redis-%23DD0031.svg?style=for-the-badge&logo=redis&logoColor=white) ![Bun](https://img.shields.io/badge/bun-%23000000.svg?style=for-the-badge&logo=bun&logoColor=white) ![veslint](https://img.shields.io/badge/veslint-lint-%234B32D6.svg?style=for-the-badge) ![oxfmt](https://img.shields.io/badge/oxfmt-format-%23ff3e00.svg?style=for-the-badge)

## 📖 Table of Contents

- [🐐 What is Stelle?](#-what-is-stelle)
- [🔰 Features](#-features)
- [🚀 Quick start](#-quick-start)
- [📦 Wiki](#-wiki)
- [🤝 Contributing](#-contributing)
- [⭐️ Show your support](#️-show-your-support)
- [🔎 FAQ](#-faq)
- [📝 License](#-license)

## 🔰 Features

Stelle packs a full music experience, and more:

### 🎵 Music

- 🎶 **PLAYBACK**: Play from multiple sources with search **autocomplete**, a full **queue**, plus `loop`, `shuffle`, `seek`, `move`, `volume` and more.
- ♾️ **AUTOPLAY**: Keeps the music going with related tracks when the queue runs dry.
- 📜 **LYRICS**: Live lyrics for the currently playing track.
- 📂 **PLAYLISTS**: Save, manage and load your own playlists, public or private.
- 🕒 **24/7**: Keep Stelle in the voice channel around the clock, with auto-pause and auto-reconnect.
- 📺 **REQUEST CHANNEL**: A dedicated channel with a now-playing panel and controls.
- 🖼️ **NOW-PLAYING BANNER**: A custom image rendered for the current track.
- 🎧 **MUSIC QUIZ**: A guess-the-song game — Stelle plays snippets while players race to name the **title** and **artist**, with a live leaderboard.

### ⚙️ Core

- ⚡ **NO HANDLERS**: Stelle wires everything for you, you just have to implement it.
- 🗄️ **DATABASE**: `Prisma` as `ORM` over `MongoDB`, with a `Redis`-backed queue store and a [configurable cache](https://github.com/Ganyu-Studios/stelle-music/wiki/Configuration#%EF%B8%8F-cache): in-memory, `Redis` or your own adapter.
- ♻️ **SESSION RESUME**: Players survive a bot or Lavalink node restart.
- 🐳 **DOCKER**: Self-host the bot, `MongoDB` and `Redis` with one command.
- 🌐 **LOCALIZATION**: Switch the locale to your liking (English & Spanish included).
- ⌨️ **COMMANDS**: Both `slash` and `prefix` commands out of the box.
- 🧊 **COOLDOWN**: Anti-spam on commands.
- 🕹️ **CONTROL**: Stelle provides a necessary (_that I consider_) control over the music.

- Want to see more? Add the bot and see!

## 🚀 Quick start

You need [Bun](https://bun.sh/docs/installation) 1.4.4 or newer, a `MongoDB` database, a `Redis` server and a [Lavalink](https://lavalink.dev) node.

```bash
git clone https://github.com/Ganyu-Studios/stelle-music.git
cd stelle-music
bun install
```

1. Copy `.env.example` to `.env` and fill it in.
2. Create `src/config/local.config.ts` from `default.config.ts`, and set your Lavalink nodes, developer ids and channels.
3. Set up the database and start the bot:

```bash
bun run db
bun run start
```

Prefer containers? `docker compose up -d --build` also brings up `MongoDB` and `Redis`; see the [Docker guide](https://github.com/Ganyu-Studios/stelle-music/wiki/Docker).

> Coming from v3.x? Read the [upgrade guide](https://github.com/Ganyu-Studios/stelle-music/wiki/Upgrading) first: the runtime, the config and the database schema changed.

## 📦 Wiki!

- Stelle now has a wiki! Everything related to the bot, including setup and self-hosting, is shown in the [wiki](https://github.com/Ganyu-Studios/stelle-music/wiki).

## 🤝 Contributing

Contributions, issues and feature requests are welcome!<br />Feel free to check the [issues page](https://github.com/Ganyu-Studios/stelle-music/issues).

Also [PR's](https://github.com/Ganyu-Studios/stelle-music/pulls) are really appreciated!

See [CONTRIBUTING](/CONTRIBUTING.md) for more.

## ⭐️ Show your support

Give a ⭐️ if this project helped you!<br/>
If you would like to support the development of Stelle, you can make a donation via the following platforms:

[![Ko-Fi](https://img.shields.io/badge/Ko--fi-F16061?style=for-the-badge&logo=ko-fi&logoColor=white)](https://ko-fi.com/justevil)

## 🔎 FAQ

There are some [FAQs](https://github.com/Ganyu-Studios/stelle-music/wiki/FAQ) (Frequently Asked Questions).

## 📝 License

Copyright © 2024–2026 [Ganyu Studios](https://github.com/Ganyu-Studios).

This project is [MIT](LICENSE) licensed.

- _The character and assets are not my property, property of miHoYo Co. Ltd. (HoYoverse)_

> _Made with 🐐❤️💪... A project made by the community, for the community._
