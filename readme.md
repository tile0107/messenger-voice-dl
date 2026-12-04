# Messenger Voice Downloader

A lightweight, privacy-focused Chromium browser extension (Manifest V3) that allows you to download voice messages from Facebook Messenger (`messenger.com` and `facebook.com`), including **end-to-end encrypted (E2EE)** chats.

Unlike standard DOM-based downloaders that break every time Meta updates its UI classes, this extension intercepts audio streams directly at the browser API and network layers.

---

## ✨ Features

* **Works with E2EE Chats:** Captures decrypted audio buffers directly from the browser's Web Audio API (`AudioContext.decodeAudioData`) and converts them into lossless `.wav` files on the fly.
* **CDN Stream Fallback:** Intercepts direct `audio/mp4` streams from Meta's CDN (`fbcdn.net`) when standard playback is used.
* **Draggable Floating Widget:** Features a clean, non-intrusive floating UI bar with a drag handle (`⠿`). Move it anywhere on your screen—its position is automatically saved in `localStorage`.
* **UI-Change Resistant:** Does not rely on fragile CSS selectors or DOM injection inside message bubbles.
* **100% Local & Private:** Zero external servers, zero analytics, and minimal required permissions. All audio processing happens locally in your browser.

---

## 🛠️ How It Works

Modern Messenger web clients often avoid standard `<audio>` tags with direct file URLs—especially in encrypted chats—and instead decode audio chunks in memory using Web Audio API. This extension uses a hybrid three-layer approach:

1. **Main-World Audio Interception (`inject.js`):** Hooks into `AudioContext.prototype.decodeAudioData` and `HTMLMediaElement.prototype.play` inside the page's main execution context. When a voice message (>1.2s) is decoded for playback, it encodes the PCM buffer into a `.wav` Blob URL.
2. **Network Header Sniffing (`background.js`):** Listens to `webRequest.onHeadersReceived` on `*.fbcdn.net/*` for responses with a `Content-Type: audio/*` header, stripping byte-range parameters (`bytestart`/`byteend`) to grab the full audio file.
3. **Floating UI & Download Manager (`content.js`):** Renders a persistent, draggable widget on top of the page. Once an audio stream is captured, the button turns blue—clicking it saves the file directly to your default Downloads folder with a timestamped filename (`messenger_voice_YYYY-MM-DDTHH-MM-SS.wav` or `.mp4`).

---

## 📂 Project Structure

```text
messenger-voice-dl/
├── manifest.json    # Extension configuration and permissions (Manifest V3)
├── background.js    # Service worker for network header sniffing and file downloads
├── content.js       # Injects main-world script and manages the draggable floating UI
└── inject.js        # Hooks into Web Audio API & HTMLMediaElement to capture E2EE audio
```

---

## 🚀 Installation (Developer Mode)

Since this extension is unpacked and self-hosted, you can install it in any Chromium-based browser (**Google Chrome**, **Microsoft Edge**, **Brave**, **Vivaldi**, **Opera**):

1. **Download or Clone the Repository:**
   ```bash
   git clone https://github.com/YOUR_USERNAME/messenger-voice-downloader.git
   ```
   *(Or click **Code -> Download ZIP** on GitHub and extract the folder).*

2. **Open Browser Extensions Page:**
   * **Chrome:** Navigate to `chrome://extensions`
   * **Edge:** Navigate to `edge://extensions`
   * **Brave:** Navigate to `brave://extensions`

3. **Enable Developer Mode:**
   * Toggle the **Developer mode** switch (usually in the top-right or bottom-left corner).

4. **Load the Extension:**
   * Click **Load unpacked** (or *Załaduj nierozpakowane*).
   * Select the `messenger-voice-dl` folder containing `manifest.json`.

---

## 📖 Usage

1. Open [Messenger](https://www.messenger.com/) or [Facebook](https://www.facebook.com/) (refresh the tab if it was already open).
2. You will see a small dark widget at the top-left of the screen (`⠿ ⬇ Brak głosówki (kliknij Play)`).
   * *Tip:* Grab the **`⠿`** handle on the left side of the widget to drag and position it wherever you prefer.
3. Click **Play** on any voice message you want to save.
4. The widget button will immediately turn **blue** (`⬇ Pobierz głosówkę (.wav)`).
5. Click the button to download the audio file directly to your computer.

---

## 🔒 Privacy & Permissions

* `webRequest`: Used solely to inspect `Content-Type` response headers on `*.fbcdn.net/*` to identify audio streams.
* `downloads`: Used to trigger the native browser download dialog/save action when you click the download button.
* `host_permissions` (`messenger.com`, `facebook.com`, `fbcdn.net`): Restricts the extension strictly to Messenger and its media CDN. No data ever leaves your machine.

---

## 📄 License

MIT License — feel free to modify, fork, and distribute.