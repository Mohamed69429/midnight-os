# Midnight OS

A moonlit desktop with a tabbed browser, notes, a music player, mini-games and a simulated terminal.

## Choose an edition

**Desktop** runs websites in Chromium views inside Midnight OS. Open the blue compass, enter a URL or search, and press Enter. The start page lets you choose DuckDuckGo, Google, Bing or Wikipedia. A site can still require human verification, restrict sign-in or require device permissions. Camera, microphone and location requests are denied. This project does not include browser extensions, a password manager or automatic browser updates.

**Web** runs from `index.html` on a computer or from a static website on a phone. You can search Wikipedia and open sites that allow embedding. Google requires the desktop edition. The web toolbar tracks addresses you enter, but it cannot read navigation inside other sites. Neither edition sends browsing through a remote proxy.

## Run the desktop edition

On macOS, Windows or Linux, install Node.js 24 with npm. Download the source, extract it and open a terminal in the project folder.

```sh
npm ci
npm start
```

To make an application for the current computer, run `npm run package`. Look in `dist/` for the result. The macOS build is locally signed and has no Apple notarization.

On GitHub, **Actions → Build Midnight OS** packages the desktop editions and static web files. Download the artifact for your operating system and processor from a successful run. Extract the zip and the enclosed tar archive. Build locally if a matching package is unavailable.

## Shortcuts

Use Command on macOS and Ctrl on Windows or Linux.

| Shortcut | Action |
| --- | --- |
| Ctrl + Space | Open the app launcher from the desktop |
| Command/Ctrl + L | Focus the address bar |
| Command/Ctrl + T or W | Open or close a Midnight tab |
| Command/Ctrl + [ or ] | Go back or forward |
| Command/Ctrl + R | Reload |
| Command/Ctrl + F | Find text on the page |
| Command/Ctrl + D | Toggle bookmark |
| Command/Ctrl + plus, minus or 0 | Change or reset zoom |

Use the red, yellow and green controls to close, minimize and maximize windows. Closing Browser closes its tabs. Minimizing keeps them alive.

## Local data

Notes, preferences, scores, bookmarks and website sessions stay in the local profile. Web and desktop profiles are separate. Nothing syncs to GitHub. On a shared computer, sign out of any sites you use. Update the desktop app by installing a newer build.

## Tests

Run `npm test` for URL and search tests. Run `npm run test:desktop` in a graphical session to exercise an isolated profile and a local test website. This checks page isolation, link handling, history, tab switching, find, window layering, bookmarks and cleanup.
