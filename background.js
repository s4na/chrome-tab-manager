const WARNING_THRESHOLD = 50;
const NOTIFICATION_ID = "tab-count-warning";
const WARNED_FLAG_KEY = "hasWarned";
const REFRESH_DEBOUNCE_MS = 200;

let hasWarnedPromise = null;
let refreshTimer = null;

function getHasWarned() {
  if (!hasWarnedPromise) {
    hasWarnedPromise = chrome.storage.session
      .get(WARNED_FLAG_KEY)
      .then((r) => r[WARNED_FLAG_KEY] ?? false);
  }
  return hasWarnedPromise;
}

function setHasWarned(v) {
  hasWarnedPromise = Promise.resolve(v);
  return chrome.storage.session.set({ [WARNED_FLAG_KEY]: v });
}

async function updateBadge(count) {
  const text = count > 0 ? String(count) : "";
  await chrome.action.setBadgeText({ text });
  const color = count >= WARNING_THRESHOLD ? "#d93025" : "#1a73e8";
  await chrome.action.setBadgeBackgroundColor({ color });
}

async function maybeNotify(count) {
  const hasWarned = await getHasWarned();
  if (count >= WARNING_THRESHOLD) {
    if (!hasWarned) {
      chrome.notifications.create(NOTIFICATION_ID, {
        type: "basic",
        iconUrl: "icon.png",
        title: "タブが開きすぎです",
        message: `現在 ${count} 個のタブが開いています (しきい値: ${WARNING_THRESHOLD})。整理してください。`,
        priority: 2,
      });
      await setHasWarned(true);
    }
  } else if (hasWarned) {
    await setHasWarned(false);
  }
}

async function refresh() {
  const tabs = await chrome.tabs.query({});
  const count = tabs.length;
  await updateBadge(count);
  await maybeNotify(count);
}

function scheduleRefresh() {
  if (refreshTimer) return;
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    refresh();
  }, REFRESH_DEBOUNCE_MS);
}

chrome.runtime.onInstalled.addListener(refresh);
chrome.runtime.onStartup.addListener(refresh);
chrome.tabs.onCreated.addListener(scheduleRefresh);
chrome.tabs.onRemoved.addListener(scheduleRefresh);
