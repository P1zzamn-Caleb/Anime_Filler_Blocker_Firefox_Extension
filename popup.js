
//waits for DOM to be fully loaded and parsed
document.addEventListener("DOMContentLoaded", () => {
  console.log("in close button")
  const closeBtn = document.getElementById("closeFillerWarning");
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      // posts a message to the pop
      window.parent.postMessage({ action: "closeFillerWarning" }, globalThis.crunchyRollBaseURL);
      console.log("Close button message sent.")
    });
  }
});