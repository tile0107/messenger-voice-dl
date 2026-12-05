let currentAudioUrl = null;
let isCurrentAlreadyWav = false;
let currentMode = "floating"; // "floating" lub "popup"

const script = document.createElement("script");
script.src = chrome.runtime.getURL("inject.js");
script.onload = function () {
  this.remove();
};
(document.head || document.documentElement).appendChild(script);

// Wczytaj zapisany tryb przy starcie
chrome.storage.local.get(["uiMode"], (res) => {
  currentMode = res.uiMode || "floating";
  applyWidgetVisibility();
});

// Nasłuchuj zmiany trybu z okienka popup
chrome.storage.onChanged.addListener((changes) => {
  if (changes.uiMode) {
    currentMode = changes.uiMode.newValue;
    applyWidgetVisibility();
  }
});

function applyWidgetVisibility() {
  const box = document.getElementById("msg-voice-dl-box");
  if (!box) return;
  box.style.display = currentMode === "floating" ? "flex" : "none";
}

function audioBufferToWavBlob(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1;
  const bitDepth = 16;
  const samples = buffer.length;
  const blockAlign = (numChannels * bitDepth) / 8;
  const byteRate = sampleRate * blockAlign;
  const dataSize = samples * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(8, "WAVE");
  writeString(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, "data");
  view.setUint32(40, dataSize, true);

  let offset = 44;
  const channels = [];
  for (let i = 0; i < numChannels; i++) {
    channels.push(buffer.getChannelData(i));
  }

  for (let i = 0; i < samples; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      let sample = Math.max(-1, Math.min(1, channels[ch][i]));
      sample = sample < 0 ? sample * 0x8000 : sample * 0x7fff;
      view.setInt16(offset, sample, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: "audio/wav" });
}

async function convertArrayBufferToWav(arrayBuffer) {
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  try {
    const decodedBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    return audioBufferToWavBlob(decodedBuffer);
  } finally {
    await audioCtx.close();
  }
}

function triggerBlobDownload(blob) {
  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  a.href = objectUrl;
  a.download = `messenger_voice_${timestamp}.wav`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

async function downloadCurrentAudio() {
  if (!currentAudioUrl) return false;

  const dlBtn = document.getElementById("msg-voice-dl-btn");
  const prevText = dlBtn ? dlBtn.innerText : "";
  if (dlBtn) dlBtn.innerText = "⏳ Konwertowanie do WAV...";

  try {
    if (currentAudioUrl.startsWith("blob:")) {
      const res = await fetch(currentAudioUrl);
      const blob = await res.blob();
      if (isCurrentAlreadyWav || blob.type.includes("wav")) {
        triggerBlobDownload(blob);
      } else {
        const arrayBuffer = await blob.arrayBuffer();
        const wavBlob = await convertArrayBufferToWav(arrayBuffer);
        triggerBlobDownload(wavBlob);
      }
    } else {
      const response = await chrome.runtime.sendMessage({
        action: "FETCH_AUDIO_BASE64",
        url: currentAudioUrl
      });
      if (response && response.ok && response.base64) {
        const binary = atob(response.base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const wavBlob = await convertArrayBufferToWav(bytes.buffer);
        triggerBlobDownload(wavBlob);
      }
    }
    return true;
  } catch (err) {
    console.error("Błąd konwersji do WAV:", err);
    return false;
  } finally {
    if (dlBtn) dlBtn.innerText = prevText;
  }
}

function createDownloadWidget() {
  if (document.getElementById("msg-voice-dl-box")) return;

  const savedPos = JSON.parse(localStorage.getItem("msg_voice_dl_pos") || "null");

  const box = document.createElement("div");
  box.id = "msg-voice-dl-box";
  Object.assign(box.style, {
    position: "fixed",
    top: savedPos ? savedPos.top : "14px",
    left: savedPos ? savedPos.left : "160px",
    zIndex: "2147483647",
    display: currentMode === "floating" ? "flex" : "none",
    alignItems: "center",
    backgroundColor: "#2b2d31",
    border: "1px solid #4e5058",
    borderRadius: "8px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.45)",
    fontFamily: "system-ui, -apple-system, sans-serif",
    fontSize: "12px",
    fontWeight: "600",
    userSelect: "none",
    overflow: "hidden"
  });

  const dragHandle = document.createElement("div");
  dragHandle.innerText = "⠿";
  dragHandle.title = "Złap tutaj i przeciągnij w dowolne miejsce";
  Object.assign(dragHandle.style, {
    padding: "8px 10px",
    backgroundColor: "#1e1f22",
    color: "#b5bac1",
    cursor: "move",
    borderRight: "1px solid #4e5058",
    fontSize: "14px",
    lineHeight: "1"
  });

  const dlBtn = document.createElement("div");
  dlBtn.id = "msg-voice-dl-btn";
  dlBtn.innerText = "⬇ Brak głosówki (kliknij Play)";
  Object.assign(dlBtn.style, {
    padding: "8px 12px",
    color: "#949ba4",
    cursor: "not-allowed",
    whiteSpace: "nowrap"
  });

  box.appendChild(dragHandle);
  box.appendChild(dlBtn);
  document.body.appendChild(box);

  let isDragging = false;
  let offsetX = 0;
  let offsetY = 0;

  dragHandle.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    isDragging = true;
    const rect = box.getBoundingClientRect();
    offsetX = e.clientX - rect.left;
    offsetY = e.clientY - rect.top;
  }, true);

  window.addEventListener("mousemove", (e) => {
    if (!isDragging) return;
    e.preventDefault();
    e.stopPropagation();
    const x = Math.max(0, Math.min(window.innerWidth - box.offsetWidth, e.clientX - offsetX));
    const y = Math.max(0, Math.min(window.innerHeight - box.offsetHeight, e.clientY - offsetY));
    box.style.left = `${x}px`;
    box.style.top = `${y}px`;
  }, true);

  window.addEventListener("mouseup", () => {
    if (!isDragging) return;
    isDragging = false;
    localStorage.setItem("msg_voice_dl_pos", JSON.stringify({
      top: box.style.top,
      left: box.style.left
    }));
  }, true);

  dlBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    downloadCurrentAudio();
  });
}

function updateButtonState(url, alreadyWav) {
  if (isCurrentAlreadyWav && currentAudioUrl && currentAudioUrl.startsWith("blob:") && !url.startsWith("blob:")) {
    return;
  }

  currentAudioUrl = url;
  isCurrentAlreadyWav = Boolean(alreadyWav);

  // Poinformuj background.js, żeby podświetlił ikonę wtyczki na pasku
  chrome.runtime.sendMessage({ action: "AUDIO_STATE_CHANGED", ready: true }).catch(() => {});

  const box = document.getElementById("msg-voice-dl-box");
  const dlBtn = document.getElementById("msg-voice-dl-btn");
  if (!box || !dlBtn) return;

  dlBtn.innerText = "⬇ Pobierz głosówkę (.wav)";
  dlBtn.style.setProperty("background-color", "#0084ff", "important");
  dlBtn.style.setProperty("color", "#ffffff", "important");
  dlBtn.style.setProperty("cursor", "pointer", "important");
  box.style.setProperty("border-color", "#0084ff", "important");
}

window.addEventListener("message", (event) => {
  if (event.source !== window || !event.data) return;
  if (event.data.source === "MSG_VOICE_DL_CAPTURE" && event.data.url) {
    updateButtonState(event.data.url, event.data.isAlreadyWav);
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "AUDIO_FOUND" && message.url) {
    updateButtonState(message.url, false);
  }
  if (message.action === "GET_STATUS") {
    sendResponse({ ready: Boolean(currentAudioUrl) });
  }
  if (message.action === "TRIGGER_DOWNLOAD") {
    downloadCurrentAudio().then((ok) => sendResponse({ ok }));
    return true;
  }
});

const observer = new MutationObserver(() => {
  if (!document.getElementById("msg-voice-dl-box") && document.body) {
    createDownloadWidget();
  }
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    createDownloadWidget();
    observer.observe(document.body, { childList: true });
  });
} else {
  createDownloadWidget();
  observer.observe(document.body, { childList: true });
}