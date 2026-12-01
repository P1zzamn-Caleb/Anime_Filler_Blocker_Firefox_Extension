// Listen for the close request sent from inside blockerPopup.html
window.addEventListener("message", (event) => {
  if (event.data?.action === "closeFillerWarning") {
    const existingFrame = document.getElementById("ext-popup-frame");
    if (existingFrame) existingFrame.remove();
  }
});

// Shows Filler popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if(message.target != "fillerBlock") return;

  if(message.action == "openWarning"){

    if (document.getElementById("ext-popup-frame")) return;

    const iframe = document.createElement("iframe");
    iframe.id = "ext-popup-frame";
    iframe.src = chrome.runtime.getURL("/popup/blockerPopup.html");

    document.body.appendChild(iframe);

    // Send the payload to the iframe once loaded
    iframe.onload = () => {
      iframe.contentWindow.postMessage(message.data, globalThis.crunchyRollBaseURL);
    };

    sendResponse(true);
  }else{
    sendResponse(false);
  }
});