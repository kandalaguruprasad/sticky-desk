<p align="center"><img src="docs/icon.png" width="96" alt="Sticky Desk icon"></p>

<p align="center"><a href="https://github.com/kandalaguruprasad/sticky-desk/actions"><img src="https://github.com/kandalaguruprasad/sticky-desk/actions/workflows/build.yml/badge.svg" alt="build"></a></p>

<h1 align="center">Sticky Desk</h1>

<p align="center">Colourful sticky notes and a 90-day countdown that live on your Windows desktop, behind your other apps.</p>

![Sticky notes and the 90-day widget on a Windows desktop](docs/desk.png)

<sub>Pictures are made from the real app screens with made-up example data. The desktop around them is a drawing.</sub>

## What it does
- Sticky notes with colours, bold, titles, checkboxes and bullet lists
- Notes stay on the desktop layer and never cover your other apps
- Move and resize them like widgets; 📌 locks a note in place
- A 90-day widget with a countdown, three phases, today's plan and a calendar
- Saves automatically and can start with Windows (tray menu)

## Screenshots

**Notes** with checkboxes, lists and the colour menu

![Three notes, one with the colour menu open](docs/notes.png)

**90-day widget**: countdown and today's plan, then the calendar

![The widget showing today and the calendar](docs/widget.png)

## How it works
```mermaid
flowchart LR
  A[Start app] --> B[Read notes.json]
  B --> C[Open one window per note]
  C --> D[Keep windows behind other apps]
  C --> E[You type, move or resize] --> F[Save to notes.json]
```

## Install
### Ready-to-use download
1. Download the zip from the [latest release](https://github.com/kandalaguruprasad/sticky-desk/releases/latest).
2. Unzip it and run `StickyDesk.exe`.

The app is not code-signed, so Windows may show a "Windows protected your PC" warning.

### From the source code
You need Windows 10 or 11 and [Node.js](https://nodejs.org) (LTS or newer).

```
npm ci
npm start
npm test     # checks that the code parses and the example plan is valid
npm run build
```
`npm run build` makes a ready-to-run folder in `dist`. If npm asks you to approve install scripts, approve `electron` and `koffi`.

## How to use
- Right-click or click the yellow tray icon: new note, 90-day widget, show all notes, start with Windows, quit.
- The widget shows an example plan. To use your own, edit `plan-data.js`. Phase and week names are at the top of `roadmap.html`.

## Security and privacy
- Everything stays on your PC, in `%APPDATA%\sticky-desk`. The app sends nothing over the internet.
- Notes are saved as plain text, not encrypted. Do not put passwords in them.

## Limits
- Windows only.
- No sync between computers. Copy `notes.json` yourself to back up your notes.
- The automated test is small. Window behaviour is checked by hand.
- Built on Electron 33, which has known security advisories. These apps load only their own local screens, but the version should be updated.

## Built with AI
**What I did:** I had the idea, chose what it should do and how it should look, tried it, and asked for changes.

**What Claude (Anthropic's AI) did:** wrote the code for this version, the tests, this README and the pictures.

I am not a programmer. Please read the code and the limits before you rely on it.

## Licence
[MIT](LICENSE).
