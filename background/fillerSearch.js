// creating offscreen doc promise to be shared
// so that ensuring only one offscreen document 
// is created works properly
let creatingPromise = null;

// Handles bug that causes the extension to not work
// when it is installed while crunchyroll is already open
chrome.runtime.onInstalled.addListener(async () => {
  const tabs = await chrome.tabs.query({ url: "https://*.crunchyroll.com/*" });

  for (const tab of tabs) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["/popup/fillerPopup.js"] 
      });
    } catch (err) {
      console.warn(`Could not inject into tab ${tab.id}:`, err);
    }
  }
});

// Calls the function to decide whether or not to show the filler popup
// every time a tab is updated or created
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url && tab.url.startsWith("https://www.crunchyroll.com/watch/")) {
    console.log("[BEEP BEEP]")
    fillerBlock(tabId);
  }
});

// calls popup to warn of filler by taking the results from getCrunchyrollData, 
// passing them into fillerSearch, and using the results from fillerSearch to
// decide whether or not to show the pop up
async function fillerBlock(tabId) {
  //calls function to get data from crunchyroll website
  const { episodeNumber, episodeName, seriesName } = await getCrunchyrollData(tabId);
  console.log("[BEEP BEEP] Extracted data:", { episodeNumber, episodeName, seriesName });

  // Searches a filler list API to see what type of episode it is
  console.log("Searching for series:", seriesName);
  const isFiller = await fillerSearch(episodeNumber, seriesName, episodeName);
  console.log("Is filler?", isFiller);

  // shows warning popup if the episode is filler
  if(isFiller){
    const blockerOpened = await showIframePopup(tabId);

    console.log("isSent?", blockerOpened);
  }

  // ensures that all awaits are finished before exiting the function
  return true;
}

// sends message to chrome to open the filler warning popup
async function showIframePopup(tabId) {
  try{
    return await chrome.tabs.sendMessage(tabId, {
        target: "fillerBlock",
        action: "openWarning",
        data: "Crunchyroll Filler Warning Popup"
    });
  }catch(error){
    console.log("Error in Iframepopup: ", error);
    return false;
  }
}

//gets data required from crunchyroll to compare if the episode is filler or not
async function getCrunchyrollData(tabId) {
  try {
    //sets response equal to result of function
    const response = await chrome.scripting.executeScript({
      target: { tabId: tabId },
      func: () => {
        return new Promise((resolve) => {
          let attempts = 0;
          const interval = setInterval(() => {
            attempts++;
            // initializing variables
            let episodeName = null;
            let seriesName = null;
            let episodeNumber = null;

            // Sets script to an arraz of data inside of the script type "application/ld+json"
            const scripts = document.querySelectorAll('script[type="application/ld+json"]');
            for (const script of scripts) {
              try {
                //parses the html data textContent into a JSON called data
                const data = JSON.parse(script.textContent);

                // searches for the series name data
                if (data["@type"] === "BreadcrumbList" && Array.isArray(data.itemListElement)) {
                  const seriesItem = data.itemListElement.find(item => item.position === 3);
                  if (seriesItem) {
                    seriesName = seriesItem.name;
                  }
                }

                //searches for the episode name data
                if (data["@type"] === "VideoObject" && data.name) {
                  episodeName = data.name;
                }
              } catch (err) {}
            }

            // searches for E[episode number] and sets episodeNumber equal to it if it exists
            const heading = document.querySelector("h1");
            if (heading) {
              const match = heading.innerText.trim().match(/^E(\d+)/);
              episodeNumber = match ? Number(match[1]) : null;
            }

            //returns the values gained from this function as we have the data, 
            // or give up after ~8 seconds
            if ((seriesName && episodeNumber !== null) || attempts >= 16) {
                clearInterval(interval);
                resolve({ episodeNumber, episodeName, seriesName });
            }
        }, 500);
      }); 
    } 
  });

    // Return the result from the injected script
    if (response && response[0] && response[0].result) {
      return response[0].result;
    }

    
  } catch (err) {
    console.log("Could not read tab:", err);
  }

  //returns null if the tab could not be read
  return { episodeNumber: null, episodeName: null, seriesName: null };
}





// searches for filler episodes using the animefiller list website
// and an offscreen document
async function fillerSearch(episodeNumber, seriesName, episodeName){
    await ensureOffscreen();

    const mainURL="https://www.animefillerlist.com/shows";
    let episodeType = null;
    let response = null;
    const SeriesRes = await fetch(mainURL);
    if (!SeriesRes.ok) throw new Error(`Main page error: ${SeriesRes.status}`);
    const seriesHtml = await SeriesRes.text();
    
    // returns null if seriesName does not exist
    if(seriesName == null){ return null; }

    // searches for episode number if it is defined
    if(episodeNumber != null){

        // gets series link from the main website
        response = await chrome.runtime.sendMessage({
            target: "offscreen",
            action: "extractLink",
            html: seriesHtml,
            linkText: seriesName,
            baseUrl: mainURL
        });

        // if series link is found, search for matching episode number and
        // what it is classified as
        if(response != null && response.url != null){

            // gets Html Doc from the series website
            const episodesRes = await fetch(response.url);
            if (!episodesRes.ok) throw new Error(`Episode page error: ${SeriesRes.status}`);
            const episodesHtml = await episodesRes.text();

            await ensureOffscreen();

            // gets episode type if found by searching through the HTML doc
            try{
              episodeType = await chrome.runtime.sendMessage({
                target: "offscreen",
                action: "getEpisodeType",
                html: episodesHtml,
                linkText: episodeNumber.toString(),
                baseUrl: response.url
            });
            }catch(error){
              console.log("Error in getting epsiode type", error);
            }

            // sets the episode number in the HTML if it is filler
           if(episodeType?.episodeType?.trim() == "Filler" && episodeType?.episode){
              await chrome.storage.local.set({ fillerEpisode: episodeType.episode });
           }
        }
        console.log("EpisodeType: ", episodeType);
    }

    
    // returns true if filler, false otherwise
    return (episodeType?.episodeType?.trim() == "Filler");
}

// Helper to ensure the hidden offscreen document is ready
async function ensureOffscreen() {
  // waits for offscreen document if it already exists 
  // rather than creating a duplicate
  if (creatingPromise) {
    await creatingPromise;
    return;
  }

  creatingPromise = (async() => {
    try {
      // Check if the document already exists
      const existingContexts = await chrome.runtime.getContexts({
        contextTypes: ["OFFSCREEN_DOCUMENT"],
        documentUrls: [chrome.runtime.getURL("background/offscreen.html")]
      });

      if (existingContexts.length > 0) {
        return;
      }  

      // starts creating the offscreen document and locks promise 
      // if offscreen document does not already exist
      await chrome.offscreen.createDocument({
        url: "background/offscreen.html",
        reasons: ["DOM_PARSER"],
        justification: "Parse fetched HTML silently without opening visible tabs"
      });
    } finally {
      // Clear the lock when done
      creatingPromise = null;
    }
  })();

  await creatingPromise;
}