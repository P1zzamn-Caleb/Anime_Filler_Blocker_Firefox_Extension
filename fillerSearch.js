chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url && tab.url.startsWith("https://www.crunchyroll.com/watch/")) {
    console.log("[BEEP BEEP]")
    fillerBlock(tabId);
  }
});

// blocks filler by taking the results fomr getCrunchyrollData, passing 
// them into fillerSearch, and using the results from fillerSearch
async function fillerBlock(tabId) {
  //calls function to get data from crunchyroll website
  const { episodeNumber, episodeName, seriesName } = await getCrunchyrollData(tabId);
  console.log("[BEEP BEEP] Extracted data:", { episodeNumber, episodeName, seriesName });

  console.log("Searching for series:", seriesName);
  const isFiller = await fillerSearch(episodeNumber, seriesName, episodeName);
  console.log("Is filler?", isFiller);

  if(isFiller.trim() == "Filler"){
    const blockerOpened = await showIframePopup(tabId);

    console.log("isSent?", blockerOpened);
  }

  return true;
}

async function showIframePopup(tabId) {
  return chrome.tabs.sendMessage(tabId, {
      target: "fillerBlock",
      action: "openWarning",
      data: "Crunchyroll Filler Warning Popup"
  });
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






async function fillerSearch(episodeNumber, seriesName, episodeName){
  await ensureOffscreen();
    const mainURL="https://www.animefillerlist.com/shows";
    let episodeType;
    let response;
    const SeriesRes = await fetch(mainURL);
    if (!SeriesRes.ok) throw new Error(`Main page error: ${SeriesRes.status}`);
    const seriesHtml = await SeriesRes.text();
    
    if(seriesName == null){ return episodeType; }

    if(episodeNumber != null){
        response = await chrome.runtime.sendMessage({
            target: "offscreen",
            action: "extractLink",
            html: seriesHtml,
            linkText: seriesName,
            baseUrl: mainURL
        });


        if(response != null && response.url != null){
            const episodesRes = await fetch(response.url);
            if (!episodesRes.ok) throw new Error(`Episode page error: ${SeriesRes.status}`);
            const episodesHtml = await episodesRes.text();

            episodeType = await chrome.runtime.sendMessage({
              target: "offscreen",
              action: "getEpisodeType",
              html: episodesHtml,
              linkText: episodeNumber.toString(),
              baseUrl: response.url
           });
        }
        console.log("EpisodeType: ", episodeType);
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