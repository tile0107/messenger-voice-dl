const modeSelect = document.getElementById("modeSelect");
const popupControls = document.getElementById("popupControls");
const floatingHint = document.getElementById("floatingHint");
const downloadBtn = document.getElementById("downloadBtn");

function updateUIForMode(mode) {
  if (mode === "popup") {
    popupControls.style.display = "block";
    floatingHint.style.display = "none";
    checkAudioStatus();
  } else {
    popupControls.style.display = "none";
    floatingHint.style.display = "block";
  }
}

function checkAudioStatus() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeTab = tabs[0];
    if (!activeTab) return;

    chrome.tabs.sendMessage(activeTab.id, { action: "GET_STATUS" }, (response) => {
      if (chrome.runtime.lastError || !response) {
        downloadBtn.disabled = true;
        downloadBtn.classList.remove("ready");
        downloadBtn.innerText = "Otwórz kartę z Messengerem";
        return;
      }

      if (response.ready) {
        downloadBtn.disabled = false;
        downloadBtn.classList.add("ready");
        downloadBtn.innerText = "⬇ Pobierz głosówkę (.wav)";
      } else {
        downloadBtn.disabled = true;
        downloadBtn.classList.remove("ready");
        downloadBtn.innerText = "⬇ Brak głosówki (kliknij Play)";
      }
    });
  });
}

// Wczytaj zapisany tryb
chrome.storage.local.get(["uiMode"], (res) => {
  const mode = res.uiMode || "floating";
  modeSelect.value = mode;
  updateUIForMode(mode);
});

// Zapisz zmianę z rozwijanej listy
modeSelect.addEventListener("change", () => {
  const selectedMode = modeSelect.value;
  chrome.storage.local.set({ uiMode: selectedMode }, () => {
    updateUIForMode(selectedMode);
  });
});

// Obsługa kliknięcia pobierania w popupie
downloadBtn.addEventListener("click", () => {
  if (downloadBtn.disabled) return;
  downloadBtn.innerText = "⏳ Konwertowanie do WAV...";

  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const activeTab = tabs[0];
    if (!activeTab) return;

    chrome.tabs.sendMessage(activeTab.id, { action: "TRIGGER_DOWNLOAD" }, () => {
      downloadBtn.innerText = "⬇ Pobierz głosówkę (.wav)";
    });
  });
});