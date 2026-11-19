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
    Promise.resolve()
      .then(() => getEpisodeType(message))
      .then((episodeType) => sendResponse(episodeType))
      .catch((err) => {
        console.log("Could not get episode type Error: ", err);
        sendResponse("Could not get episode type Error: ", err);
    });

    return true; //so that chrome does not close the port before getting the data
  }


});

// Link extractor
function extractLink(message){
  //removes potential error causing html lines such as onclick=
  const safeHtml = message.html.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, '');
  const doc = new DOMParser().parseFromString(safeHtml, "text/html");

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

async function getEpisodeType(message){
  let episodeType = null;
  //removes potential error causing html lines such as onclick=
  const safeHtml = message.html.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, '');
  const doc = new DOMParser().parseFromString(safeHtml, "text/html");

    console.log("doc: ", doc);
    const allEpisodes = Array.from(doc.querySelectorAll("#Condensed span.Episodes a"));
    const targetText = message.linkText.trim().toLowerCase();
    const targetNum = Number(targetText);

    
    try{
      console.log("In Get EpisodeType try");
      let episode = allEpisodes.find(
        (a) => a.textContent.trim() === targetText
      );

      if(episode === undefined){
        const dashElements = allEpisodes.filter(
          (a) => a.textContent.trim().includes("-")
        );

        for(element of dashElements){
            const numbers = element.textContent.trim().match(/(\d+)/g);
            if(numbers.length>=2 && numbers[0] <= targetNum &&  numbers[1].toString() >= targetNum){
              episode = element;
              console.log("found: ", element);
              break;
            }
        }

      }

      
      const episodeParent = episode?.parentElement?.parentElement;

      episodeType = episodeParent
        ?.querySelector("span.Label")
        ?.textContent.replace("Episodes:", "")
        .trim();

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
