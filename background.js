const WARNING_THRESHOLD = 50;
const NOTIFICATION_ID = "tab-count-warning";
const WARNED_FLAG_KEY = "hasWarned";

let hasWarnedPromise = null;
let refreshQueue = Promise.resolve();

function getHasWarned() {
  if (!hasWarnedPromise) {
    hasWarnedPromise = chrome.storage.local
      .get(WARNED_FLAG_KEY)
      .then((r) => r[WARNED_FLAG_KEY] ?? false);
  }
  return hasWarnedPromise;
}

function setHasWarned(v) {
  hasWarnedPromise = Promise.resolve(v);
  return chrome.storage.local.set({ [WARNED_FLAG_KEY]: v });
}

async function updateBadge(count) {
  const text = count > 0 ? String(count) : "";
  await chrome.action.setBadgeText({ text });
  const color = count >= WARNING_THRESHOLD ? "#d93025" : "#1a73e8";
  await chrome.action.setBadgeBackgroundColor({ color });
}

function createWarningNotification(count) {
  return new Promise((resolve, reject) => {
    chrome.notifications.create(
      NOTIFICATION_ID,
      {
        type: "basic",
        iconUrl: "icon.png",
        title: "タブが開きすぎです",
        message: `現在 ${count} 個のタブが開いています (しきい値: ${WARNING_THRESHOLD})。整理してください。`,
        priority: 2,
      },
      () => {
        const error = chrome.runtime.lastError;
        if (error) {
          reject(new Error(error.message));
        } else {
          resolve();
        }
      },
    );
  });
}

async function maybeNotify(count) {
  const hasWarned = await getHasWarned();
  if (count >= WARNING_THRESHOLD) {
    if (!hasWarned) {
      await createWarningNotification(count);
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

function requestRefresh() {
  const nextRefresh = refreshQueue.catch(() => {}).then(refresh);
  refreshQueue = nextRefresh.catch(() => {});
  return nextRefresh;
}

chrome.runtime.onInstalled.addListener(requestRefresh);
chrome.runtime.onStartup.addListener(requestRefresh);
chrome.tabs.onCreated.addListener(requestRefresh);
chrome.tabs.onRemoved.addListener(requestRefresh);
