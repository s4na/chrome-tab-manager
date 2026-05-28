const WARNING_THRESHOLD = 50;
const NOTIFICATION_ID = "tab-count-warning";
const WARNED_FLAG_KEY = "hasWarned";

async function countAllTabs() {
  const tabs = await chrome.tabs.query({});
  return tabs.length;
}

async function updateBadge(count) {
  const text = count > 0 ? String(count) : "";
  await chrome.action.setBadgeText({ text });
  const color = count >= WARNING_THRESHOLD ? "#d93025" : "#1a73e8";
  await chrome.action.setBadgeBackgroundColor({ color });
}

async function maybeNotify(count) {
  const { [WARNED_FLAG_KEY]: hasWarned = false } =
    await chrome.storage.session.get(WARNED_FLAG_KEY);

  if (count >= WARNING_THRESHOLD) {
    if (!hasWarned) {
      chrome.notifications.create(NOTIFICATION_ID, {
        type: "basic",
        iconUrl: "icon.png",
        title: "タブが開きすぎです",
        message: `現在 ${count} 個のタブが開いています (しきい値: ${WARNING_THRESHOLD})。整理してください。`,
        priority: 2,
      });
      await chrome.storage.session.set({ [WARNED_FLAG_KEY]: true });
    }
  } else if (hasWarned) {
    await chrome.storage.session.set({ [WARNED_FLAG_KEY]: false });
  }
}

async function refresh() {
  const count = await countAllTabs();
  await updateBadge(count);
  await maybeNotify(count);
}

chrome.runtime.onInstalled.addListener(refresh);
chrome.runtime.onStartup.addListener(refresh);
chrome.tabs.onCreated.addListener(refresh);
chrome.tabs.onRemoved.addListener(refresh);
chrome.windows.onCreated.addListener(refresh);
chrome.windows.onRemoved.addListener(refresh);
