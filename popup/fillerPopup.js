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

    // if iframe is already open, do nothing
    if (document.getElementById("ext-popup-frame")) return;

    // create iframe
    const iframe = document.createElement("iframe");
    iframe.id = "ext-popup-frame";
    iframe.src = chrome.runtime.getURL("/popup/blockerPopup.html");

    // insert iframe and Send the message to the iframe once loaded
    document.body.appendChild(iframe);
    iframe.onload = () => {
      iframe.contentWindow.postMessage(message.data, globalThis.crunchyRollBaseURL);
    };

    // send true if sent
    sendResponse(true); 
  }else{
    // send false if not sent
    sendResponse(false);
  }
});