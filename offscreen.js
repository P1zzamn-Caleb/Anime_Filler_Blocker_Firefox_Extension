chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("actuallly not in");
  if (message.target !== "offscreen") return;

  console.log("in");

  // extracts desired link
  if (message.action === "extractLink") {
    const fullUrl = extractLink(message);
    sendResponse({ url: fullUrl });
  }

  if(message.action == "getEpisodeType"){
    const episodeType = getEpisodeType(message);
    sendResponse(episodeType);
  }


});

// Link extractor
function extractLink(message){
  const parser = new DOMParser();
    const doc = parser.parseFromString(message.html, "text/html");
    const allLinks = Array.from(doc.querySelectorAll("a"));
    const targetText = message.linkText.trim().toLowerCase();

    // Find exact match (case-insensitive)
    let linkEl = allLinks.find(
      (a) => a.textContent.trim().toLowerCase() === targetText
    );

    if (!linkEl) {
        linkEl = allLinks.find((a) =>
            a.textContent.trim().toLowerCase().startsWith(targetText + " (")
        );
    }

    const rawHref = linkEl ? linkEl.getAttribute("href") : null;
    const fullUrl = rawHref ? new URL(rawHref, message.baseUrl).href : null;
    
    console.log("fullURL", fullUrl);

    return fullUrl;
}

function getEpisodeType(message){
  let episodeType = null;
  const parser = new DOMParser();
    const doc = parser.parseFromString(message.html, "text/html");
    const allEpisodes = Array.from(doc.querySelectorAll("a"));
    const targetText = message.linkText.trim().toLowerCase();

    
    try{
      console.log("In Get EpisodeType try");
    let episode = allEpisodes.find(
      (a) => a.textContent.trim() === targetText
    );
    console.log("getEpisode after find");

    console.log("Episode: ", episode);

    const episodeParent = episode?.parentElement;
    episodeType = episodeParent?.textContent.trim();

  } catch(error){
    console.log("getEpisodeType error");
    throw error;
  }
    

    return episodeType;
}

// Helper to ensure the hidden offscreen document is ready
async function ensureOffscreen() {
  console.log("in ensureOffscreen");
  if (!(await chrome.offscreen.hasDocument())) {
    console.log("begin if ensureOffscreen");
    try {
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["DOM_PARSER"],
      justification: "Parse fetched HTML silently without opening visible tabs"
    });
  }catch(error){
    console.log("Error: ", error);
    throw error;
    
  }
    console.log("end if ensureOffscreen");
  }
  console.log("out of ensureOffscreen");
}
