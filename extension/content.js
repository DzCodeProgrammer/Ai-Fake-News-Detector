const MAX_TEXT_LENGTH = 6000;
const MIN_TEXT_LENGTH = 120;
const DEBOUNCE_MS = 1200;
let lastPrediction = null;
let observer = null;

function debounce(fn, delay) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

function isElementVisible(element) {
  const style = window.getComputedStyle(element);
  return (
    style.visibility !== "hidden" &&
    style.display !== "none" &&
    style.opacity !== "0" &&
    element.offsetParent !== null
  );
}

function extractVisibleText(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement;
      if (!parent || !node.nodeValue.trim()) {
        return NodeFilter.FILTER_REJECT;
      }

      const excludedTags = ["SCRIPT", "STYLE", "NOSCRIPT", "IFRAME", "OBJECT", "SVG", "META", "HEAD", "TITLE", "LINK"];
      if (excludedTags.includes(parent.tagName)) {
        return NodeFilter.FILTER_REJECT;
      }

      if (!isElementVisible(parent)) {
        return NodeFilter.FILTER_REJECT;
      }

      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const lines = [];
  while (walker.nextNode()) {
    const text = walker.currentNode.nodeValue.replace(/\s+/g, " ").trim();
    if (text && text.length > 10) {
      lines.push(text);
    }
    if (lines.join(" ").length > MAX_TEXT_LENGTH) {
      break;
    }
  }
  return lines.join(" ").slice(0, MAX_TEXT_LENGTH);
}

function createBadge() {
  let badge = document.getElementById("ai-fake-news-badge");
  if (badge) {
    return badge;
  }

  badge = document.createElement("div");
  badge.id = "ai-fake-news-badge";
  badge.style.position = "fixed";
  badge.style.top = "16px";
  badge.style.right = "16px";
  badge.style.zIndex = "999999";
  badge.style.padding = "10px 14px";
  badge.style.borderRadius = "999px";
  badge.style.color = "#111";
  badge.style.fontFamily = "Segoe UI, Arial, sans-serif";
  badge.style.fontSize = "13px";
  badge.style.fontWeight = "700";
  badge.style.boxShadow = "0 12px 40px rgba(0,0,0,0.18)";
  badge.style.transition = "transform 0.25s ease, opacity 0.25s ease";
  badge.style.opacity = "0";
  badge.style.transform = "translateY(-20px)";
  badge.style.maxWidth = "220px";
  badge.style.lineHeight = "1.4";
  badge.style.whiteSpace = "pre-wrap";
  badge.style.pointerEvents = "none";
  document.body.appendChild(badge);

  requestAnimationFrame(() => {
    badge.style.opacity = "1";
    badge.style.transform = "translateY(0)";
  });

  return badge;
}

function renderBadge(label, confidence, color, subtitle = "") {
  const badge = createBadge();
  badge.textContent = `${label}${confidence != null ? ` · ${Math.round(confidence * 100)}%` : ""}`;
  if (subtitle) {
    badge.textContent += `\n${subtitle}`;
  }
  badge.style.background = color;
  badge.style.color = label === "HOAX" ? "#111" : "#111";
}

function handlePredictionResult(response) {
  if (!response) {
    renderBadge("NO DATA", null, "#6c757d", "No text found on page");
    return;
  }

  if (!response.success) {
    renderBadge("ERROR", null, "#b02a37", response.error ?? "Request failed");
    return;
  }

  const { label, confidence } = response;
  let color = "#f8d44c";
  if (label === "VALID") color = "#4bb543";
  if (label === "HOAX") color = "#d9534f";
  renderBadge(label, confidence, color, "AI Fake News Detector");
  lastPrediction = response;
}

function sendPageTextForPrediction() {
  const text = extractVisibleText(document.body);
  if (!text || text.length < MIN_TEXT_LENGTH) {
    renderBadge("NO DATA", null, "#6c757d", "Waiting for page text");
    return;
  }

  renderBadge("LOADING", null, "#adb5bd", "Analyzing content...");

  chrome.runtime.sendMessage({ type: "TEXT_FOR_PREDICTION", text }, (response) => {
    handlePredictionResult(response);
  });
}

const schedulePrediction = debounce(() => {
  if (document.readyState === "complete" || document.readyState === "interactive") {
    sendPageTextForPrediction();
  }
}, DEBOUNCE_MS);

function startObserver() {
  if (observer) return;
  observer = new MutationObserver(schedulePrediction);
  observer.observe(document.body, { childList: true, subtree: true });
}

window.addEventListener("DOMContentLoaded", () => {
  schedulePrediction();
  startObserver();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "REFRESH_EXTRACTION") {
    schedulePrediction();
    sendResponse({ refreshed: true });
    return true;
  }
  return false;
});
