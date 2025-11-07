chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "triggerLogin") {
    console.log("[Background] Received credentials:", message.payload);

    // Open reporting portal in a new tab
    chrome.tabs.create(
      { url: "https://report.insight.gov.in/reporting-webapp/login" },
      (newTab) => {
        console.log("[Background] Opened new tab:", newTab.id);

        // Wait for the page to load, then send credentials
        chrome.tabs.onUpdated.addListener(function listener(tabId, info) {
          if (tabId === newTab.id && info.status === "complete") {
            console.log("[Background] Page loaded, sending credentials");

            chrome.tabs.sendMessage(newTab.id, {
              action: "performLogin",
              payload: message.payload
            });

            // remove listener after sending once
            chrome.tabs.onUpdated.removeListener(listener);
          }
        });
      }
    );
  }
});
