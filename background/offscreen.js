// Searches for the episode and sends its type back if
// episode is found
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.target !== "offscreen") return;

  // extracts desired link
  if (message.action === "extractLink") {
    const fullUrl = extractLink(message);
    sendResponse({ url: fullUrl });
  }

  // Sends episodeType if episode is found
  if(message.action == "getEpisodeType"){
    Promise.resolve()
      .then(() => getEpisodeType(message))
      .then((episodeType) => sendResponse(episodeType))
      .catch((err) => {
        console.log("Could not get episode type Error: ", err);
        sendResponse("Could not get episode type Error: ", err);
    });

    //so that chrome does not close the port before getting the data
    return true; 
  }


});

// Link extractor
function extractLink(message){
  //removes potential error causing html lines
  const safeHtml = message.html.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, '');
  
  // creates a DOM from the given HTML string
  const doc = new DOMParser().parseFromString(safeHtml, "text/html");

    // gets all links from document
    const allLinks = Array.from(doc.querySelectorAll("a"));
    const targetText = message.linkText.trim().toLowerCase();

    // Finds the match to the targetText (seriesName)
    let linkEl = allLinks.find(
      (a) => a.textContent.trim().toLowerCase() === targetText
    );

    // If their is no exact match, it looks for extra parentheses
    // as the seriesName on the website often has parentheses and the
    // name in Japanese aterwards
    if (!linkEl) {
        linkEl = allLinks.find((a) =>
            a.textContent.trim().toLowerCase().startsWith(targetText + " (")
        );
    }

    // Gets URL that goes to the episode list of the series
    const rawHref = linkEl ? linkEl.getAttribute("href") : null;
    const fullUrl = rawHref ? new URL(rawHref, message.baseUrl).href : null;
    
    console.log("fullURL", fullUrl);

    return fullUrl;
}

// Gets the episodeType through the information contained on the 
// Website page
async function getEpisodeType(message){
  let episodeType = null;
  let episode = null;
  //removes potential error causing html lines
  const safeHtml = message.html.replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]*)/gi, '');

  // creates a DOM from the given HTML string
  const doc = new DOMParser().parseFromString(safeHtml, "text/html");

    console.log("doc: ", doc);

    // gets a list of all episode numbers listed on the website page
    const allEpisodes = Array.from(doc.querySelectorAll("#Condensed span.Episodes a"));

    const targetText = message.linkText.trim().toLowerCase();
    const targetNum = Number(targetText);

    
    try{
      // tries to find an exact match to the episode number
      episode = allEpisodes.find(
        (a) => a.textContent.trim() === targetText
      );

      //if there is no exact match to the episode number,
      // search to see if it is contained in a range, as
      // the episodes are often listed as 23-34 or something like that
      // if they are consecutively the same type
      if(episode === undefined){
        // gets all text elements with a "-" in it
        const dashElements = allEpisodes.filter(
          (a) => a.textContent.trim().includes("-")
        );

        // searches for the episode number within the ranges contained in 
        // the dash elements
        for(element of dashElements){
            const numbers = element.textContent.trim().match(/(\d+)/g);
            if(numbers.length>=2 && numbers[0] <= targetNum &&  numbers[1].toString() >= targetNum){
              episode = element;
              console.log("found: ", element);
              break;
            }
        }

      }
      
      // gets episode type if episode number is found
      const episodeParent = episode?.parentElement?.parentElement;
      episodeType = episodeParent
        ?.querySelector("span.Label")
        ?.textContent.replace("Episodes:", "")
        .trim();

    } catch(error){
      console.log("getEpisodeType error: ", error);
      throw error;
    }
    
    // returns episode type and episode, if the episode was not found 
    // it passes back the episode number that was origionally passed into it
    return { episodeType, episode: episode ? episode?.textContent?.toString().trim() : targetText.toString() };
}


