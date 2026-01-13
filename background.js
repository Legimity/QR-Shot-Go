/* Create a context menu entry to open the popup window. */
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: "qr-shot-go-open",
      title: "截图识别二维码",
      contexts: ["all"]
    });
  });
});

function openCaptureWindow() {
  chrome.windows.create({
    url: chrome.runtime.getURL("popup.html"),
    type: "popup",
    width: 420,
    height: 520
  });
}

chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== "qr-shot-go-open") {
    return;
  }

  openCaptureWindow();
});

chrome.action.onClicked.addListener(() => {
  openCaptureWindow();
});
