chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log("actuallly not in");
  if (message.target !== "offscreen") return;

  console.log("in");

  // Link extractor
  if (message.action === "extractLink") {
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

    console.log("linkEl", linkEl);
    const rawHref = linkEl ? linkEl.getAttribute("href") : null;
    console.log("rawHref", rawHref);
    const fullUrl = rawHref ? new URL(rawHref, message.baseUrl).href : null;
    console.log("fullURL", fullUrl);
    sendResponse({ url: fullUrl });
  }
});

// Helper to ensure the hidden offscreen document is ready
async function ensureOffscreen() {
  console.log("in ensureOffscreen");
  if (!(await chrome.offscreen.hasDocument())) {
    console.log("begin if ensureOffscreen");
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["DOM_PARSER"],
      justification: "Parse fetched HTML silently without opening visible tabs"
    });
    console.log("end if ensureOffscreen");
  }
  console.log("out of ensureOffscreen");
}
