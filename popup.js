const captureBtn = document.getElementById("captureBtn");
const statusEl = document.getElementById("status");
const resultEl = document.getElementById("result");
const resultTextEl = document.getElementById("resultText");
const openBtn = document.getElementById("openBtn");
const copyBtn = document.getElementById("copyBtn");
const canvas = document.getElementById("captureCanvas");
const ctx = canvas.getContext("2d");

let latestResult = "";
let focusLockId = null;
let focusWindowId = null;

function setStatus(message) {
  statusEl.textContent = message;
}

function showResult(text, isUrl) {
  latestResult = text;
  resultTextEl.textContent = text;
  resultEl.classList.add("visible");
  openBtn.style.display = isUrl ? "inline-flex" : "none";
}

function resetResult() {
  latestResult = "";
  resultEl.classList.remove("visible");
}

async function startFocusLock() {
  if (focusLockId) {
    return;
  }

  try {
    const currentWindow = await chrome.windows.getCurrent();
    focusWindowId = currentWindow.id;
  } catch (error) {
    return;
  }

  focusLockId = setInterval(() => {
    if (focusWindowId == null) {
      return;
    }
    chrome.windows.update(focusWindowId, { focused: true });
  }, 800);
}

function stopFocusLock() {
  if (focusLockId) {
    clearInterval(focusLockId);
    focusLockId = null;
  }
  focusWindowId = null;
}

async function captureAndScan() {
  resetResult();
  setStatus("等待选择窗口或区域...");

  let stream;
  try {
    // Ask the user to pick a screen/window/tab to capture.
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { cursor: "always" },
      audio: false
    });
  } catch (error) {
    setStatus("截图已取消。");
    return;
  }

  try {
    const video = document.createElement("video");
    video.srcObject = stream;

    await video.play();
    await startFocusLock();

    // Draw the current frame to canvas for QR decoding.
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const qrCode = jsQR(imageData.data, imageData.width, imageData.height);

    if (!qrCode) {
      setStatus("未识别到二维码。");
      return;
    }

    const resultText = qrCode.data.trim();
    const isUrl = /^https?:\/\//i.test(resultText);

    if (isUrl) {
      setStatus("识别到网址，可直接打开。");
    } else {
      setStatus("识别到二维码内容。");
    }

    showResult(resultText, isUrl);
  } finally {
    if (stream) {
      // Stop all tracks to release capture permission.
      stream.getTracks().forEach((track) => track.stop());
    }
  }
}

captureBtn.addEventListener("click", () => {
  setStatus("准备截图...");
  captureAndScan();
});

openBtn.addEventListener("click", () => {
  if (!latestResult) {
    return;
  }

  stopFocusLock();
  chrome.tabs.create({ url: latestResult });
  window.close();
});

copyBtn.addEventListener("click", async () => {
  if (!latestResult) {
    return;
  }

  try {
    stopFocusLock();
    await navigator.clipboard.writeText(latestResult);
    setStatus("已复制识别结果。");
    window.close();
  } catch (error) {
    setStatus("复制失败，请手动复制。");
  }
});

window.addEventListener("beforeunload", () => {
  stopFocusLock();
});
