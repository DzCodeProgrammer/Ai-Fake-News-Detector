const BACKEND_URL = "http://localhost:8000/predict";
const latestResultByTab = {};
let lastSavedResult = null;

async function fetchPrediction(text) {
  try {
    const response = await fetch(BACKEND_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ text })
    });

    if (!response.ok) {
      const error = await response.text();
      return { success: false, error: `API Error: ${response.status} ${error}` };
    }

    const payload = await response.json();

    if (!payload || !payload.label) {
      throw new Error("Invalid API response");
    }

    return {
      success: true,
      label: payload.label,
      confidence: Number(payload.confidence ?? 0)
    };
  } catch (error) {
    return { success: false, error: error.message || "Network or parsing error" };
  }
}

function persistResult(tabId, result) {
  if (tabId != null) {
    latestResultByTab[tabId] = result;
  }
  lastSavedResult = result;
  chrome.storage.local.set({ latestResult: result });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "TEXT_FOR_PREDICTION") {
    fetchPrediction(message.text).then((result) => {
      if (sender.tab?.id != null && result.success) {
        persistResult(sender.tab.id, result);
      } else if (sender.tab?.id != null) {
        persistResult(sender.tab.id, result);
      }
      sendResponse(result);
    });
    return true;
  }

  if (message?.type === "GET_LATEST_RESULT") {
    const tabId = message.tabId ?? sender.tab?.id;
    if (tabId != null && latestResultByTab[tabId]) {
      sendResponse({ result: latestResultByTab[tabId] });
      return;
    }

    chrome.storage.local.get(["latestResult"], (data) => {
      sendResponse({ result: data.latestResult ?? null });
    });
    return true;
  }

  return false;
});
