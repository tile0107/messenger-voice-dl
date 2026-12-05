# Messenger Voice Downloader

A lightweight, privacy-focused Chromium browser extension (Manifest V3) that allows you to download voice messages from Facebook Messenger (`messenger.com` and `facebook.com`)—including **end-to-end encrypted (E2EE)** chats—and automatically saves them as universal, uncompressed **`.wav`** audio files.

Unlike standard DOM-based downloaders that break every time Meta updates its UI classes, this extension intercepts audio streams directly at the browser API and network layers.

---

## Features

* **Universal `.wav` Output:** Automatically decodes captured audio streams (whether originally `.ogg`/Opus, `.mp4`/AAC, or raw Web Audio buffers) into clean, 16-bit PCM `.wav` files playable on any device or audio editor.
* **Works with E2EE Chats:** Hooks directly into the browser's `AudioContext` and `HTMLMediaElement` APIs to capture decrypted voice messages in real time.
* **CDN Stream Fallback:** Intercepts direct `audio/*` streams from Meta's CDN (`fbcdn.net`) when standard playback is used.
* **Draggable Floating Widget:** Features a clean, non-intrusive floating UI bar with a drag handle (`⠿`). Move it anywhere on your screen—its position is automatically saved in `localStorage`.
* **UI-Change Resistant:** Does not rely on fragile CSS selectors or DOM injection inside message bubbles.
* **100% Local & Private:** Zero external servers, zero analytics, and minimal required permissions. All audio decoding and `.wav` encoding happen locally inside your browser.

---

## How It Works

Modern Messenger web clients often avoid standard `<audio>` tags with direct file URLs—especially in encrypted chats—and instead stream `.ogg` blobs or decode audio chunks in memory using the Web Audio API. This extension uses a hybrid three-layer pipeline:

1. **Main-World Audio Interception (`inject.js`):** Hooks into `AudioContext.prototype.decodeAudioData` and `HTMLMediaElement.prototype.play` inside the page's main execution context to capture voice messages (>1.2s) the moment playback starts.
2. **Network Header Sniffing (`background.js`):** Listens to `webRequest.onHeadersReceived` on `*.fbcdn.net/*` for responses with a `Content-Type: audio/*` header, stripping byte-range parameters (`bytestart`/`byteend`) to retrieve the complete audio stream.
3. **In-Browser WAV Transcoder & Floating UI (`content.js`):** Renders a persistent, draggable widget on top of the page. When you click the active download button, it decodes the captured audio buffer via `AudioContext` and encodes it into a standard 16-bit PCM `.wav` file (`messenger_voice_YYYY-MM-DDTHH-MM-SS.wav`).

---

## Project Structure

```text
messenger-voice-dl/
├── manifest.json    # Extension configuration and permissions (Manifest V3)
├── background.js    # Service worker for network header sniffing and CORS-free stream fetching
├── content.js       # Injects main-world script, transcodes audio to .wav, and manages the floating UI
├── inject.js        # Hooks into Web Audio API & HTMLMediaElement to capture E2EE audio
└── README.md        # Documentation
```

---

## Installation (Developer Mode)

Because this extension is self-hosted and not distributed through the Chrome Web Store, you can install it manually in any Chromium-based browser (**Google Chrome**, **Microsoft Edge**, **Brave**, **Vivaldi**, **Opera**):

1. **Download or Clone the Repository:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/messenger-voice-downloader.git
   ```
   *(Alternatively, click **Code -> Download ZIP** on GitHub and extract the archive to a permanent folder on your computer).*

2. **Open the Browser Extensions Page:**
   * **Google Chrome:** Navigate to `chrome://extensions`
   * **Microsoft Edge:** Navigate to `edge://extensions`
   * **Brave:** Navigate to `brave://extensions`

3. **Enable Developer Mode:**
   * Toggle the **Developer mode** switch on (typically located in the top-right or bottom-left corner of the page).

4. **Load the Extension:**
   * Click **Load unpacked** (or *Załaduj nierozpakowane*).
   * Select the `messenger-voice-dl` folder containing `manifest.json`.

5. **Reload Messenger:**
   * Open [Messenger](https://www.messenger.com/) or [Facebook](https://www.facebook.com/) (or press `F5` to refresh the tab if it is already open).

---

## Usage

1. Open any conversation on `messenger.com` or `facebook.com`.
2. Locate the floating widget in the top-left area of the screen (`⠿ ⬇ Brak głosówki (kliknij Play)`).
   * *Tip:* Grab the **`⠿`** handle on the left side of the widget to drag and position it wherever you prefer.
3. Click **Play** on the voice message you want to save.
4. Once the widget turns blue (`⬇ Pobierz głosówkę (.wav)`), click it to convert and download the `.wav` audio file directly to your default Downloads folder.

---

## Permissions Explained

* `webRequest` & `*://*.fbcdn.net/*`: Detects incoming audio streams from Meta's CDN.
* `downloads`: Saves the converted `.wav` file to your computer.
* `*://*.messenger.com/*` & `*://*.facebook.com/*`: Injects the floating download widget and audio capture hooks into Messenger tabs.