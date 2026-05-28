const WARNING_THRESHOLD = 50;

(async () => {
  const tabs = await chrome.tabs.query({});
  const count = tabs.length;
  const countEl = document.getElementById("count");
  const thresholdEl = document.getElementById("threshold");
  countEl.textContent = String(count);
  thresholdEl.textContent = `しきい値: ${WARNING_THRESHOLD}`;
  if (count >= WARNING_THRESHOLD) {
    countEl.classList.add("warn");
  }
})();
