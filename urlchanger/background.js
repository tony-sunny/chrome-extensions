const RESOURCE_TYPES = [
  "main_frame", "sub_frame", "stylesheet", "script", "image", "font",
  "object", "xmlhttprequest", "ping", "csp_report", "media", "websocket", "other"
];

function hostOf(input) {
  try {
    return new URL(input.includes("://") ? input : `https://${input}`).hostname;
  } catch {
    return null;
  }
}

// Converts a stored redirect into a Chrome declarativeNetRequest (DNR) rule.
function toDnrRule(redirect) {
  const fromHost = hostOf(redirect.from);
  const toHost = hostOf(redirect.to);
  if (!fromHost || !toHost) return null;

  return {
    id: redirect.id,
    priority: 1,
    action: {
      type: "redirect",
      redirect: { transform: { host: toHost } }
    },
    condition: {
      requestDomains: [fromHost],
      resourceTypes: RESOURCE_TYPES
    }
  };
}

async function syncRules() {
  const { redirects = [] } = await chrome.storage.local.get("redirects");
  const existing = await chrome.declarativeNetRequest.getDynamicRules();

  const addRules = redirects
    .filter((r) => r.enabled !== false)
    .map(toDnrRule)
    .filter(Boolean);

  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: existing.map((r) => r.id),
    addRules
  });
}

chrome.runtime.onInstalled.addListener(syncRules);
chrome.runtime.onStartup.addListener(syncRules);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.redirects) {
    syncRules();
  }
});
