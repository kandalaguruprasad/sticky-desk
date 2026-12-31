<p align="center"><img src="docs/app-icon.png" width="112" alt="Sticky Desk icon"></p>

<h1 align="center">Sticky Desk</h1>

<p align="center"><b>Sticky notes and a 90-day countdown that live on your Windows desktop, behind your other apps.</b></p>

<p align="center">
<a href="https://github.com/kandalaguruprasad/sticky-desk/actions/workflows/build.yml"><img src="https://github.com/kandalaguruprasad/sticky-desk/actions/workflows/build.yml/badge.svg?branch=main" alt="Build"></a>
<a href="https://github.com/kandalaguruprasad/sticky-desk/releases/latest"><img src="https://img.shields.io/github/v/release/kandalaguruprasad/sticky-desk?label=download&color=2ea44f" alt="Latest release"></a>
<img src="https://img.shields.io/badge/Windows-10%20%7C%2011-0078d4" alt="Windows 10 and 11">
<img src="https://img.shields.io/badge/price-free-2ea44f" alt="Free">
<a href="LICENSE"><img src="https://img.shields.io/badge/licence-MIT-blue" alt="MIT licence"></a>
</p>

<p align="center">
<a href="https://github.com/kandalaguruprasad/sticky-desk/releases/latest"><b>Download</b></a> · <a href="#how-it-works">How it works</a> · <a href="#privacy">Privacy</a> · <a href="#install">Install</a> · <a href="#limits">Limits</a>
</p>

![A desktop with four coloured sticky notes and the 90-day widget](docs/desktop-with-notes.png)

<p align="center"><sub>The notes and the widget are the real app screens with example content. The desktop around them is a drawing.</sub></p>

## What it does

- **Notes on the desktop.** They stay behind your other windows and never cover your work.
- **Simple writing tools.** Titles, bold text, checkboxes, bullet lists and nine colours, or any colour you pick.
- **Place them like widgets.** Move and resize them. 📌 locks a note where it is.
- **A 90-day widget.** Countdown, three phases, today's plan and a calendar where you tick off days.
- **Saves by itself.** It can also start with Windows.

![Three notes, one with the colour menu open](docs/notes-and-menu.png)

![The 90-day widget: countdown and today's plan, then the calendar](docs/widget-90-days.png)

## How it works

```mermaid
flowchart LR
  A[Start the app] --> B[Read notes.json]
  B --> C[Open one small window per note]
  C --> D[Keep the windows behind other apps]
  C --> E[You type, move or resize]
  E --> F[Save to notes.json]
```

### Problems it handles

| Problem | What the app does |
|---|---|
| Notes cover the window you work in | Puts them at the bottom of the window stack |
| The PC stops while saving | Writes a new file first, then swaps it in |
| The notes file is damaged | Keeps a copy of it and never overwrites it silently |
| A second monitor is unplugged | Shows its notes on the screen you have, and remembers their old place |
| A note window crashes or closes | Opens it again by itself |
| You paste a picture from a web page | Does not load it, so the website learns nothing |

## Privacy

- Everything stays on your PC, in `%APPDATA%\sticky-desk`. There is no account and no server.
- **Notes are saved as plain text, not encrypted.** Do not keep passwords in them.
- To back up your notes, copy `notes.json` from that folder.

## Install

**Ready-to-use download**

1. Get `StickyDesk-windows-x64.zip` from the [latest release](https://github.com/kandalaguruprasad/sticky-desk/releases/latest).
2. Unzip it into a folder you want to keep.
3. Run `StickyDesk.exe`. There is no installer. To remove the app, switch off "Start with Windows", quit it and delete the folder.

The app is not code-signed, so Windows may show a "Windows protected your PC" warning. To check that your download is complete, compare it with `SHA256SUMS.txt` from the same page:

```powershell
Get-FileHash StickyDesk-windows-x64.zip
```

## Run from source

You need Windows 10 or 11 and [Node.js](https://nodejs.org) 22.12 or newer.

```powershell
git clone https://github.com/kandalaguruprasad/sticky-desk.git
cd sticky-desk
npm run setup
npm start
```

`npm run build` makes the finished app in the `dist` folder.

## Use it

- Click the note icon in the tray (next to the clock): new note, 90-day widget, show all notes, start with Windows, quit.
- The widget shows an example plan. To use your own, run the app from source and edit `plan-data.js`. The names of the phases and weeks are at the top of `roadmap.html`.

## Tests

```powershell
npm test
npm run test:app
```

`npm test` checks the code and the example plan. `npm run test:app` opens the real app with a temporary folder and runs 10 checks: typing, checkboxes, saving, the widget, lost windows and more. GitHub runs both on every change and also starts the finished app. That the notes stay behind other windows is checked by hand.

## Limits

- Windows only.
- No sync between computers.
- The plan in the widget can be changed only in the code.

## Where things are

| File | What it does |
|---|---|
| `main.js` | Windows, tray menu, saving |
| `note.html` | A sticky note |
| `roadmap.html`, `plan-data.js` | The 90-day widget and its example plan |
| `preload.js` | The small bridge between the windows and the app |
| `test` | Tests |

Made with [Electron](https://www.electronjs.org) and [Koffi](https://koffi.dev), both MIT.

## Built with AI

I am not a programmer. This project shows what I can make by directing an AI.

- **What I did:** had the idea, chose what it should do and how it should look, tried it, and asked for changes.
- **What Claude (Anthropic's AI) did:** wrote the code for this version, the tests, this page and the pictures.

Please read the code and the limits before you rely on it.

## Licence

[MIT](LICENSE). Free to use, change and share.
