chrome.runtime.onInstalled.addListener(function() {
  chrome.contextMenus.create({
    "id": "contextMenu",
    "title": "Sample Context Menu",
    "contexts": ["selection"]
  });
});