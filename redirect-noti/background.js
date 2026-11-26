import { saveToHistory } from "./history.js";

const CLICK_EXPIRY_MS = 30_000;
const CLIENT_REDIRECT_SETTLE_MS = 120;
const MESSAGE_RETRY_DELAYS_MS = [60, 160, 400];

// One pending click per tab is enough: a later click supersedes an older one.
const pendingClicks = new Map();

function urlsMatch(left, right) {
  try {
    const a = new URL(left);
    const b = new URL(right);
    // A fragment-only change is not a network navigation / redirect.
    a.hash = "";
    b.hash = "";
    return a.href === b.href;
  } catch {
    return left === right;
  }
}

function isFresh(session) {
  return Date.now() - session.clickedAt < CLICK_EXPIRY_MS;
}

function getSession(tabId) {
  const session = pendingClicks.get(tabId);
  if (!session || !isFresh(session)) {
    discardSession(tabId);
    return undefined;
  }
  return session;
}

function discardSession(tabId) {
  const session = pendingClicks.get(tabId);
  if (session?.reportTimer) clearTimeout(session.reportTimer);
  pendingClicks.delete(tabId);
}

function cleanUrl(url) {
  try {
    return new URL(url).href;
  } catch {
    return url;
  }
}

async function showRedirect(tabId, record, retryDelays = MESSAGE_RETRY_DELAYS_MS) {
  try {
    await chrome.tabs.sendMessage(tabId, {
      type: "redirect-detected",
      record
    });
  } catch {
    const [nextDelay, ...remainingDelays] = retryDelays;
    if (nextDelay === undefined) return;

    // onCommitted may precede document_start by a few milliseconds. Retry only
    // while the tab is still showing the same final URL, so a later navigation
    // never receives an old alert.
    setTimeout(async () => {
      try {
        const tab = await chrome.tabs.get(tabId);
        if (!urlsMatch(tab.url, record.finalUrl)) return;
      } catch {
        return;
      }
      void showRedirect(tabId, record, remainingDelays);
    }, nextDelay);
  }
}

function addHop(session, from, to, kind) {
  if (!from || !to || urlsMatch(from, to)) return;

  const previous = session.hops.at(-1);
  if (previous && urlsMatch(previous.from, from) && urlsMatch(previous.to, to)) return;

  session.hops.push({ from: cleanUrl(from), to: cleanUrl(to), kind });
  session.lastUrl = cleanUrl(to);
}

function reportRedirect(tabId, session) {
  if (pendingClicks.get(tabId) !== session || session.reported || session.hops.length === 0) return;

  session.reported = true;
  const record = {
    initialUrl: session.clickedUrl,
    finalUrl: session.lastUrl,
    hops: session.hops,
    detectedAt: new Date().toISOString()
  };

  // Alert first. History persistence is intentionally off the critical path.
  void showRedirect(tabId, record);
  saveToHistory(record);
  discardSession(tabId);
}

function scheduleClientRedirectReport(tabId, session) {
  if (session.reportTimer) clearTimeout(session.reportTimer);
  session.reportTimer = setTimeout(() => reportRedirect(tabId, session), CLIENT_REDIRECT_SETTLE_MS);
}

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type !== "link-click" || !sender.tab?.id) return;

  const url = cleanUrl(message.url);
  if (!/^https?:/i.test(url)) return;

  discardSession(sender.tab.id);
  pendingClicks.set(sender.tab.id, {
    clickedUrl: url,
    clickedAt: Date.now(),
    navigationStarted: false,
    awaitingClientRedirect: false,
    reported: false,
    lastUrl: url,
    hops: []
  });
});

// Clicking a target=_blank link causes its navigation to occur in a new tab.
// Move the tracked click to that tab when Chrome reports the navigation target.
chrome.webNavigation.onCreatedNavigationTarget.addListener((details) => {
  const source = getSession(details.sourceTabId);
  if (source && urlsMatch(details.url, source.clickedUrl)) {
    pendingClicks.delete(details.sourceTabId);
    source.navigationStarted = true;
    discardSession(details.tabId);
    pendingClicks.set(details.tabId, source);
    return;
  }

  // The browser's “Open link in new tab” command has no page click event for a
  // content script to observe. Its initial URL is the link the user chose.
  if (details.sourceFrameId !== 0 || !/^https?:/i.test(details.url)) return;

  discardSession(details.tabId);
  pendingClicks.set(details.tabId, {
    clickedUrl: cleanUrl(details.url),
    clickedAt: Date.now(),
    navigationStarted: true,
    awaitingClientRedirect: false,
    reported: false,
    lastUrl: cleanUrl(details.url),
    hops: []
  });
});

chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  if (details.frameId !== 0) return;

  const session = getSession(details.tabId);
  if (!session) return;

  // Keep the last completed page intact until onCommitted tells us whether this
  // next navigation is a client redirect or an unrelated user navigation.
  if (session.awaitingClientRedirect) return;

  // Do not associate an unrelated navigation with an older click.
  if (!session.navigationStarted && !urlsMatch(details.url, session.clickedUrl)) return;

  session.navigationStarted = true;
  session.lastUrl = cleanUrl(details.url);
});

// This gives exact server-side redirect locations, including multi-hop short URLs.
chrome.webRequest.onBeforeRedirect.addListener(
  (details) => {
    if (details.frameId !== 0) return;

    const session = getSession(details.tabId);
    if (!session) return;

    // webRequest and webNavigation callbacks have no guaranteed cross-API
    // ordering. If the redirect callback arrives first, its source must still
    // be the URL the user clicked before it can start this tracked navigation.
    if (!session.navigationStarted && !urlsMatch(details.url, session.clickedUrl)) return;

    session.navigationStarted = true;
    addHop(session, details.url, details.redirectUrl, "server");
  },
  { urls: ["<all_urls>"], types: ["main_frame"] }
);

// Meta refreshes and location.assign()/replace() appear here as client redirects.
chrome.webNavigation.onCommitted.addListener((details) => {
  if (details.frameId !== 0) return;

  const session = getSession(details.tabId);
  if (!session || !session.navigationStarted) return;

  const isClientRedirect = details.transitionQualifiers?.includes("client_redirect");
  if (session.awaitingClientRedirect && !isClientRedirect) {
    discardSession(details.tabId);
    return;
  }

  if (isClientRedirect) {
    addHop(session, session.lastUrl, details.url, "client");
    session.awaitingClientRedirect = false;
  }

  session.lastUrl = cleanUrl(details.url);

  if (session.hops.length > 0) {
    if (isClientRedirect) {
      // Allow a brief window for a chain of client-side redirects to settle.
      scheduleClientRedirectReport(details.tabId, session);
    } else {
      // A server redirect is complete once Chrome commits the final document.
      reportRedirect(details.tabId, session);
    }
  }
});

chrome.webNavigation.onCompleted.addListener((details) => {
  if (details.frameId !== 0) return;

  const session = getSession(details.tabId);
  if (!session || !session.navigationStarted) return;

  session.lastUrl = cleanUrl(details.url);

  if (session.hops.length === 0) {
    // A page can finish loading and then use meta refresh or location.replace().
    // Hold the click briefly (up to CLICK_EXPIRY_MS) so the next committed
    // navigation can be recognised as a client redirect. A normal later
    // navigation clears this record in the onCommitted handler above.
    session.awaitingClientRedirect = true;
    return;
  }

  // Fallback for the rare case where webRequest arrives after onCommitted.
  // A pending timer belongs to a client-side redirect chain and must settle.
  if (!session.reportTimer) reportRedirect(details.tabId, session);
});

chrome.webNavigation.onErrorOccurred.addListener((details) => {
  if (details.frameId === 0) discardSession(details.tabId);
});

chrome.tabs.onRemoved.addListener((tabId) => discardSession(tabId));
