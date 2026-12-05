
// waits for DOM to be fully loaded and parsed before adding 
// the check for if the close button has been pressed or not
document.addEventListener("DOMContentLoaded", async() => {
  
  const closeBtn = document.getElementById("closeFillerWarning");

  // gets stored fillerEpisode data and sets up the element
  // that will be changed in the html
  const data = await chrome.storage.local.get("fillerEpisode");
  const displayEl = document.getElementById("episode-display");

  // Handles initial state
  // changes the episode numbers in the filler popup to the 
  // numbers gotten from the filler website/github api
  if (displayEl && data.fillerEpisode) {
    displayEl.textContent = data.fillerEpisode;
  }

  // Handles updates to state
  // changes the episode numbers in the filler popup to the 
  // numbers gotten from the filler website/github api
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.fillerEpisode && displayEl) {
      displayEl.textContent = changes.fillerEpisode.newValue || "";
    }
  });

  // manages logic for closing the window
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      // posts a message to the pop
      window.parent.postMessage({ action: "closeFillerWarning" }, globalThis.crunchyRollBaseURL);
      console.log("Close button message sent.")
    });
  }
});