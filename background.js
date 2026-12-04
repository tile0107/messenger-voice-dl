chrome.webRequest.onHeadersReceived.addListener(
  (details) => {
    if (!details.responseHeaders) return;
    const ct = details.responseHeaders.find((h) => h.name.toLowerCase() === "content-type");
    if (ct && ct.value && ct.value.toLowerCase().startsWith("audio/")) {
      const cleanUrl = details.url
        .replace(/&bytestart=\d+/, "")
        .replace(/&byteend=\d+/, "");

      if (details.tabId > 0) {
        chrome.tabs.sendMessage(details.tabId, {
          action: "AUDIO_FOUND",
          url: cleanUrl,
          ext: "mp4"
        }).catch(() => {});
      }
    }
  },
  { urls: ["*://*.fbcdn.net/*"] },
  ["responseHeaders"]
);

chrome.runtime.onMessage.addListener((request) => {
  if (request.action === "DOWNLOAD_AUDIO" && request.url) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
    chrome.downloads.download({
      url: request.url,
      filename: `messenger_voice_${timestamp}.${request.ext || "mp4"}`,
      saveAs: false
    });
  }
});
