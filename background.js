chrome.webRequest.onHeadersReceived.addListener(
  (details) => {
    if (!details.responseHeaders) return;
    const ct = details.responseHeaders.find((h) => h.name.toLowerCase() === "content-type");
    if (ct && ct.value && ct.value.toLowerCase().startsWith("audio/")) {
      const cleanUrl = details.url
        .replace(/&bytestart=\d+/, "")
        .replace(/&byteend=\d+/, "");

      if (details.tabId > 0) {
        setBadgeReady(details.tabId, true);
        chrome.tabs.sendMessage(details.tabId, {
          action: "AUDIO_FOUND",
          url: cleanUrl
        }).catch(() => {});
      }
    }
  },
  { urls: ["*://*.fbcdn.net/*"] },
  ["responseHeaders"]
);

function setBadgeReady(tabId, isReady) {
  if (isReady) {
    chrome.action.setBadgeText({ text: "WAV", tabId });
    chrome.action.setBadgeBackgroundColor({ color: "#0084ff", tabId });
  } else {
    chrome.action.setBadgeText({ text: "", tabId });
  }
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "AUDIO_STATE_CHANGED" && sender.tab) {
    setBadgeReady(sender.tab.id, request.ready);
    return;
  }

  if (request.action === "FETCH_AUDIO_BASE64" && request.url) {
    fetch(request.url)
      .then((res) => res.arrayBuffer())
      .then((buf) => {
        const bytes = new Uint8Array(buf);
        let binary = "";
        for (let i = 0; i < bytes.byteLength; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        sendResponse({ ok: true, base64: btoa(binary) });
      })
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true;
  }
});