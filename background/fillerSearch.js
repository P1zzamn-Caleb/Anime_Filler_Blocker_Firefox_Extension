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

  // Searches a filler list github API (which I'm hosting on github) to see what type of episode it is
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





// searches for filler episodes using the github API I'm hosting on github
async function fillerSearch(episodeNumber, seriesName){
    let receivedEpisode = null;
    const animeData = await getAnimeData();
    
    // returns null if seriesName does not exist
    if(seriesName == null){ return null; }

    seriesName = seriesName.toLowerCase();

    // searches for episode number if it is defined
    if(episodeNumber != null){

      // Finds the match to the seriesName
      let show = animeData?.find(
        item => item.title.toLowerCase() === seriesName
      );

      // If their is no exact match, it looks for extra parentheses
      // as the seriesName on the website often has parentheses and the
      // name in Japanese aterwards
      if (!show) {
          show = animeData?.find(item => 
            item.title.toLowerCase().startsWith(seriesName + " (")
          );
      }

      receivedEpisode = show.episodeList.find(episode =>
        episode.episodeNumber == episodeNumber
      );

      if(receivedEpisode.episodeType?.trim() == "Filler"){
        await chrome.storage.local.set({ fillerEpisode: receivedEpisode.episodePopupDisplayNumber });
      }
        
    }

    
    // returns true if filler, false otherwise
    return (receivedEpisode.episodeType?.trim() == "Filler");
}

async function getAnimeData(){
  const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
  const ANIME_DATA_URL = "https://P1zzamn-Caleb.github.io/Anime_Filler_Data_Scraper/anime_data.json";

  // gets anime data from cache as well the last fetched date
  const { cachedAnimeData, lastFetched } = await chrome.storage.local.get([
    "cachedAnimeData",
    "lastFetched"
  ]);

  // checks if the data needs to be renewed (is renewed if its been over a week)
  const now = Date.now();
  const isFresh = Array.isArray(cachedAnimeData) && cachedAnimeData.length > 0 && lastFetched && (now - lastFetched < ONE_WEEK_MS);

  // returns pre cached data if it is fresh
  if (isFresh) {
    return cachedAnimeData;
  }

  // if the data is old, fetch it from the github api
  try {
    const response = await fetch(ANIME_DATA_URL); 
    if(!response.ok) throw new Error(`HTTP error: ${response.status}`);

    const freshData = await response.json();

     // set new data and new last fetched date in chrome cache
     if (Array.isArray(freshData) && freshData.length > 0) {
      await chrome.storage.local.set({
        cachedAnimeData: freshData,
        lastFetched: now
      });

      // return new data
      return freshData;
    } 
  } catch (error) {
      console.error("Failed to fetch updated anime data:", error);
    }

    // returns data from cache if there was an error getting new data
  return cachedAnimeData || [];
}