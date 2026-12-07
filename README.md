# Anime Filler Blocker (Firefox Extension)

A browser extension that detects filler episodes on Crunchyroll and displays a warning when a filler episode begins playing.

## Website

[Add link here]

## Overview

Anime Filler Blocker is a Firefox browser extension that identifies filler episodes on Crunchyroll and notifies users when they begin watching one.

The extension uses anime episode data collected from [Anime Filler List](https://www.animefillerlist.com/shows), which is periodically scraped using a separate script and hosted through a static GitHub API that I maintain. When an episode begins playing on Crunchyroll, the extension retrieves its episode information and compares it against the collected data to determine whether it is filler.

## Cross-Browser Compatibility

This project is a Firefox port of the Chrome extension. It shares the same core functionality and features, with browser-specific configuration in manifest.json to accommodate Firefox's WebExtension implementation.

## Tech Stack

- **JavaScript:** Web scraping, data processing, API requests, and browser extension functionality.
- **HTML/CSS:** Popup interface and warning visualization.
- **Firefox WebExtension APIs:** Background processing, local caching, and interaction with Crunchyroll.
- **GitHub:** Hosting the static episode data API.

## Features

- **Automatic Filler Detection:** Identifies filler episodes by comparing the currently playing Crunchyroll episode against a database of anime episode classifications.
- **Real-Time Warnings:** Displays a warning when a filler episode begins playing.
- **Related Episode Grouping:** Shows the range of consecutive filler episodes associated with the current episode rather than displaying unrelated filler episodes.
- **Persistent Data Caching:** Stores retrieved episode data in the browser's cache to reduce unnecessary API requests.
- **Automatic Data Updates:** Refreshes the cached episode database weekly to keep episode classifications up to date.
- **User-Controlled Playback:** Allows users to dismiss the warning and either skip the filler episodes manually or continue watching.

## How It Works

The extension uses the same episode detection, data retrieval, caching, and warning mechanisms as the Chrome version.

The primary difference is the browser-specific configuration in `manifest.json`, which adapts the extension to Firefox's WebExtension implementation.

## Project Structure

```text
CSS/
├── content.css
└── styles.css
background/
└── fillerSearch.js
constants/
└── links.js
images/
├── FillerBlockerLogo.jpg
└── warning_symbol.jpg
popup/
├── blockerPopup.html
├── fillerPopup.js
└── popup.js
manifest.json
README.md
```

## Other Versions

- [Chrome Extension](https://github.com/P1zzamn-Caleb/Anime_Filler_Blocker_Chrome_Extension/tree/main)

## Author

Created by Caleb Ellis.

Episode classification data sourced from [Anime Filler List](https://www.animefillerlist.com/shows).</WritingBlock
