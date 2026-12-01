
// waits for DOM to be fully loaded and parsed before adding 
// the check for if the close button has been pressed or not
document.addEventListener("DOMContentLoaded", async() => {
  
  const closeBtn = document.getElementById("closeFillerWarning");

  const data = await chrome.storage.local.get("fillerEpisode");
  const displayEl = document.getElementById("episode-display");

  
  if (displayEl && data.fillerEpisode) {
    displayEl.textContent = data.fillerEpisode;
  }

   chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.fillerEpisode && displayEl) {
      displayEl.textContent = changes.fillerEpisode.newValue || "";
    }
  });

  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      // posts a message to the pop
      window.parent.postMessage({ action: "closeFillerWarning" }, globalThis.crunchyRollBaseURL);
      console.log("Close button message sent.")
    });
  }
});