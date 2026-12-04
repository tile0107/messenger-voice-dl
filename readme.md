# Messenger Voice Downloader

A lightweight, privacy-focused Chromium extension (Manifest V3) that allows you to download voice messages from Facebook Messenger (`messenger.com` and `facebook.com`) directly as uncompressed `.wav` audio files.

Built to work reliably across both standard and End-to-End Encrypted (E2EE) conversations without relying on fragile DOM selectors that break whenever Meta updates its UI.

---

## Features

* **Universal `.wav` Output:** Automatically decodes captured audio streams in-browser via the Web Audio API (`AudioContext`) and encodes them into standard 16-bit PCM `.wav` files for maximum compatibility.
* **E2EE Chat Support:** Intercepts audio buffers directly from the browser's audio decoder (`decodeAudioData`) and media player (`HTMLMediaElement.play`), bypassing `blob:` isolation in encrypted chats.
* **DOM-Independent:** Does not inject buttons into individual chat bubbles, making it resilient against Facebook's frequent front-end class and layout changes.
* **Draggable Floating Widget:** Features a compact floating pill with a drag handle (`⠿`) that can be moved anywhere on the screen. Its position is automatically saved in `localStorage`.
* **100% Local & Private:** Zero external servers, zero analytics, and zero data collection. All audio capture and transcoding happen locally inside your browser.

---

## How It Works

Instead of scraping HTML elements, the extension uses a three-layer capture pipeline:

1. **Web Audio API Hook (`inject.js`):** Wraps `AudioContext.prototype.decodeAudioData` in the page's main execution context to capture decoded PCM samples from encrypted voice messages and convert them into `.wav` blobs.
2. **HTML5 Media Hook (`inject.js`):** Wraps `HTMLMediaElement.prototype.play` as a fallback to capture `blob:` or direct media sources played through standard `<audio>` / `<video>` elements.
3. **Network Header Sniffer (`background.js`):** Listens for `audio/*` MIME types from `*.fbcdn.net` via `chrome.webRequest.onHeadersReceived` for legacy/non-encrypted streams.

When you click the download button, `content.js` transcodes any non-WAV stream (such as `.ogg` Opus or `.mp4` AAC) into a clean 16-bit PCM `.wav` file and triggers a local download named `messenger_voice_YYYY-MM-DDTHH-MM-SS.wav`.

---

## Project Structure

```text
messenger-voice-dl/
├── manifest.json    # Extension configuration and permissions (Manifest V3)
├── inject.js        # Main-world hooks for AudioContext and HTMLMediaElement
├── content.js       # Floating UI widget, drag-and-drop logic, and WAV encoder
├── background.js    # Service worker for fbcdn audio stream detection
└── README.md        # Documentation
