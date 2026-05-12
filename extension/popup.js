const resultCard = document.getElementById("resultCard");
const labelEl = document.getElementById("resultLabel");
const confidenceEl = document.getElementById("resultConfidence");
const confidenceFill = document.getElementById("confidenceFill");
const messageEl = document.getElementById("resultMessage");
const pageStateEl = document.getElementById("pageState");
const statusTextEl = document.getElementById("statusText");
const refreshButton = document.getElementById("refreshButton");

const UI_BY_LABEL = {
  VALID: {
    state: "state-valid",
    status: "Likely reliable",
    message: "The article pattern is closer to verified news in the training data."
  },
  HOAX: {
    state: "state-hoax",
    status: "High risk",
    message: "The article pattern is closer to hoax content in the training data."
  },
  "NEED VERIFICATION": {
    state: "state-warning",
    status: "Needs review",
    message: "The article needs more source checking before you trust it."
  }
};

function setCardState(state) {
  resultCard.className = `verdict-card ${state}`;
}

function setConfidence(confidence) {
  if (confidence == null) {
    confidenceEl.textContent = "-";
    confidenceFill.style.width = "0%";
    return;
  }

  const percentage = Math.max(0, Math.min(100, Math.round(confidence * 100)));
  confidenceEl.textContent = `${percentage}%`;
  confidenceFill.style.width = `${percentage}%`;
}

function updateUi(result) {
  if (!result) {
    setCardState("state-idle");
    labelEl.textContent = "No scan yet";
    statusTextEl.textContent = "Waiting";
    pageStateEl.textContent = "Current page scan";
    messageEl.textContent = "Open a news article, then refresh the analysis.";
    setConfidence(null);
    return;
  }

  if (!result.success) {
    setCardState("state-error");
    labelEl.textContent = "Error";
    statusTextEl.textContent = "Connection failed";
    pageStateEl.textContent = "Backend unavailable";
    messageEl.textContent = result.error || "Unable to analyze this page.";
    setConfidence(null);
    return;
  }

  const label = result.label || "NEED VERIFICATION";
  const config = UI_BY_LABEL[label] || UI_BY_LABEL["NEED VERIFICATION"];

  setCardState(config.state);
  labelEl.textContent = label;
  statusTextEl.textContent = config.status;
  pageStateEl.textContent = "Analysis complete";
  messageEl.textContent = config.message;
  setConfidence(result.confidence);
}

function requestLatestResult() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || !tabs[0]?.id) {
      updateUi(null);
      return;
    }

    chrome.runtime.sendMessage({ type: "GET_LATEST_RESULT", tabId: tabs[0].id }, (response) => {
      if (!response || !response.result) {
        updateUi(null);
        return;
      }
      updateUi(response.result);
    });
  });
}

refreshButton.addEventListener("click", () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (!tabs || !tabs[0]?.id) {
      return;
    }

    refreshButton.disabled = true;
    setCardState("state-loading");
    labelEl.textContent = "Scanning";
    statusTextEl.textContent = "Analyzing page";
    pageStateEl.textContent = "Reading article text";
    messageEl.textContent = "Checking the current page against the trained model.";
    setConfidence(null);

    chrome.tabs.sendMessage(tabs[0].id, { type: "REFRESH_EXTRACTION" }, (reply) => {
      if (chrome.runtime.lastError) {
        updateUi({
          success: false,
          error: "Could not refresh this page. Try reloading the tab first."
        });
        refreshButton.disabled = false;
        return;
      }

      if (reply?.result) {
        updateUi(reply.result);
      } else {
        requestLatestResult();
      }
      refreshButton.disabled = false;
    });
  });
});

document.addEventListener("DOMContentLoaded", requestLatestResult);
