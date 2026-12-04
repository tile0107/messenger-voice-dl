(function () {
  // Pomocnik: konwersja AudioBuffer (Web Audio API) na plik WAV
  function audioBufferToWav(buffer) {
    const numChannels = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // PCM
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

  function notifyCaptured(url, ext) {
    window.postMessage({
      source: "MSG_VOICE_DL_CAPTURE",
      url: url,
      ext: ext || "mp4"
    }, "*");
  }

  // 1. Przechwyt Web Audio API (główny mechanizm dla E2EE w Messengerze)
  const origDecodeAudioData = AudioContext.prototype.decodeAudioData;
  AudioContext.prototype.decodeAudioData = function (audioData, successCallback, errorCallback) {
    const bufferCopy = audioData.slice(0);

    return origDecodeAudioData.call(this, audioData, (decodedBuffer) => {
      // Ignorujemy krótkie dźwięki powiadomień (< 1.2 sekundy)
      if (decodedBuffer && decodedBuffer.duration > 1.2) {
        try {
          const wavBlob = audioBufferToWav(decodedBuffer);
          const blobUrl = URL.createObjectURL(wavBlob);
          notifyCaptured(blobUrl, "wav");
        } catch (e) {}
      }
      if (successCallback) successCallback(decodedBuffer);
    }, errorCallback);
  };

  // 2. Przechwyt bezpośredniego wywołania .play() na dowolnym elemencie audio/video
  const origPlay = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    const src = this.currentSrc || this.src;
    if (src && (this.tagName === "AUDIO" || (this.duration && this.duration > 1.2))) {
      notifyCaptured(src, "mp4");
    }
    return origPlay.apply(this, arguments);
  };
})();
