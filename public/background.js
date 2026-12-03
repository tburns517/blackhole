const ALLOWED_HOSTS = ['zillow.com', 'realtor.com', 'homes.com', 'redfin.com'];

function isAllowed(url) {
  try {
    const { hostname } = new URL(url);
    return ALLOWED_HOSTS.some((host) => hostname === host || hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

chrome.tabs.onUpdated.addListener((tabId, info, tab) => {
  if (!tab.url) return;
  if (isAllowed(tab.url)) {
    // Tab-specific options don't inherit the manifest's default_path, so it must be repeated here.
    chrome.sidePanel.setOptions({ tabId, path: 'index.html', enabled: true });
  } else {
    chrome.sidePanel.setOptions({ tabId, enabled: false });
  }
});
