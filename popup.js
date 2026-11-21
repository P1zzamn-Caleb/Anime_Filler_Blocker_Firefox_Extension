// Listen for the close request sent from inside blockerPopup.html
window.addEventListener("message", (event) => {
  // Verify the message came from the extension
  if (event.origin !== chrome.runtime.getURL("").slice(0, -1)) return;

  if (event.data?.action === "closeFillerWarning") {
    const existingFrame = document.getElementById("ext-popup-frame");
    if (existingFrame) existingFrame.remove();
  }
});

document.addEventListener("DOMContentLoaded", () => {
    console.log("in close button")
  const closeBtn = document.getElementById("closeFillerWarning");
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      window.parent.postMessage({ action: "closeFillerWarning" }, "*");
      console.log("Close button message sent.")
    });
  }
});