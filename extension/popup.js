const labelEl = document.getElementById("resultLabel");
const confidenceEl = document.getElementById("resultConfidence");
const messageEl = document.getElementById("resultMessage");
const refreshButton = document.getElementById("refreshButton");

function updateUi(result) {
  if (!result) {
    labelEl.textContent = "–";
    confidenceEl.textContent = "–";
    messageEl.textContent = "Open a news page to see classification results.";
    return;
  }

  labelEl.textContent = result.label;
  confidenceEl.textContent = result.confidence != null ? `${Math.round(result.confidence * 100)}%` : "–";
  messageEl.textContent = result.success
    ? "The page has been analyzed. Reload if the page content changes."
    : result.error || "Unable to analyze this page.";
}

function requestLatestResult() {
  chrome.runtime.sendMessage({ type: "GET_LATEST_RESULT" }, (response) => {
    if (!response || !response.result) {
      updateUi(null);
      return;
    }
    updateUi(response.result);
  });
}

refreshButton.addEventListener("click", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || !tabs[0]?.id) {
      return;
    }

    chrome.tabs.sendMessage(tabs[0].id, { type: "REFRESH_EXTRACTION" }, (reply) => {
      if (chrome.runtime.lastError) {
        messageEl.textContent = "Could not refresh page analysis. Make sure the page allows content scripts.";
        return;
      }
      messageEl.textContent = "Refreshing analysis…";
      setTimeout(requestLatestResult, 1200);
    });
  });
});

document.addEventListener("DOMContentLoaded", requestLatestResult);
