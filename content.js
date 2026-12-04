let currentAudioUrl = null;
let currentAudioExt = "wav";
let lastWavTimestamp = 0;

const script = document.createElement("script");
script.src = chrome.runtime.getURL("inject.js");
script.onload = function () {
  this.remove();
};
(document.head || document.documentElement).appendChild(script);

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
    display: "flex",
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

  dlBtn.addEventListener("click", async (e) => {
    e.stopPropagation();
    if (!currentAudioUrl) return;

    if (currentAudioUrl.startsWith("blob:")) {
      try {
        const res = await fetch(currentAudioUrl);
        const blob = await res.blob();
        const finalExt = blob.type.includes("wav") ? "wav" : (currentAudioExt || "mp4");
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
        a.href = objectUrl;
        a.download = `messenger_voice_${timestamp}.${finalExt}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(objectUrl);
      } catch (err) {
        console.error("Błąd pobierania blob:", err);
      }
    } else {
      chrome.runtime.sendMessage({
        action: "DOWNLOAD_AUDIO",
        url: currentAudioUrl,
        ext: currentAudioExt
      });
    }
  });
}

function updateButtonState(url, ext) {
  if (ext === "mp4" && (Date.now() - lastWavTimestamp) < 2000) {
    return;
  }
  if (ext === "wav") {
    lastWavTimestamp = Date.now();
  }

  currentAudioUrl = url;
  currentAudioExt = ext || "mp4";

  const box = document.getElementById("msg-voice-dl-box");
  const dlBtn = document.getElementById("msg-voice-dl-btn");
  if (!box || !dlBtn) return;

  dlBtn.innerText = `⬇ Pobierz głosówkę (.${currentAudioExt})`;
  dlBtn.style.setProperty("background-color", "#0084ff", "important");
  dlBtn.style.setProperty("color", "#ffffff", "important");
  dlBtn.style.setProperty("cursor", "pointer", "important");
  box.style.setProperty("border-color", "#0084ff", "important");
}

window.addEventListener("message", (event) => {
  if (event.source !== window || !event.data) return;
  if (event.data.source === "MSG_VOICE_DL_CAPTURE" && event.data.url) {
    updateButtonState(event.data.url, event.data.ext);
  }
});

chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "AUDIO_FOUND" && message.url) {
    updateButtonState(message.url, message.ext);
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
