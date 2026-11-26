function isTrackableLinkEvent(event) {
  if (event.type === "click") return event.button === 0;
  if (event.type === "auxclick") return event.button === 1;
  if (event.type === "contextmenu") return event.button === 2;
  return false;
}

function trackLinkEvent(event) {
  if (!isTrackableLinkEvent(event)) return;

  const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!link) return;

  let clickedUrl;
  try {
    clickedUrl = new URL(link.href, window.location.href);
  } catch {
    return;
  }

  if (!["http:", "https:"].includes(clickedUrl.protocol)) return;

  // A normal click, Ctrl/Cmd+click, middle-click, and a right-click all record
  // the same candidate URL. The background only reports it after Chrome proves
  // that this URL actually began a navigation and redirected.
  void chrome.runtime.sendMessage({ type: "link-click", url: clickedUrl.href }).catch(() => {});
}

for (const eventName of ["click", "auxclick", "contextmenu"]) {
  document.addEventListener(eventName, trackLinkEvent, true);
}

function displayRedirectAlert(record) {
  document.querySelector("#link-redirect-notifier-host")?.remove();

  const host = document.createElement("div");
  host.id = "link-redirect-notifier-host";
  host.lang = "en";
  host.setAttribute("role", "alert");
  const shadow = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = `
    :host { all: initial; }
    .notice {
      position: fixed; top: 18px; right: 18px; z-index: 2147483647;
      width: min(460px, calc(100vw - 36px)); box-sizing: border-box;
      color: #172033; background: #fff; border: 1px solid #b9d0ff;
      border-left: 5px solid #2563eb; border-radius: 12px;
      box-shadow: 0 14px 36px rgba(15, 23, 42, .24);
      font: 14px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
      padding: 16px 44px 16px 16px;
    }
    h2 { font: 700 16px/1.3 system-ui, -apple-system, "Segoe UI", sans-serif; margin: 0 0 12px; color: #123a8c; }
    .label { font-weight: 700; color: #475569; margin-top: 9px; }
    .url { color: #0f172a; overflow-wrap: anywhere; margin-top: 2px; }
    .arrow { color: #2563eb; margin: 5px 0; font-size: 18px; }
    .detail { color: #64748b; font-size: 12px; margin-top: 12px; }
    button { position: absolute; right: 10px; top: 8px; border: 0; background: transparent; cursor: pointer; color: #475569; font: 26px/1 sans-serif; padding: 5px; }
    button:hover { color: #0f172a; }
  `;

  const card = document.createElement("section");
  card.className = "notice";

  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "×";
  close.title = "Close";
  close.setAttribute("aria-label", "Dismiss redirect alert");
  close.addEventListener("click", () => host.remove());

  const heading = document.createElement("h2");
  heading.textContent = "Redirect detected";

  const fromLabel = document.createElement("div");
  fromLabel.className = "label";
  fromLabel.textContent = "Clicked URL";
  const fromUrl = document.createElement("div");
  fromUrl.className = "url";
  fromUrl.textContent = record.initialUrl;

  const arrow = document.createElement("div");
  arrow.className = "arrow";
  arrow.textContent = "↓";

  const toLabel = document.createElement("div");
  toLabel.className = "label";
  toLabel.textContent = "Destination URL";
  const toUrl = document.createElement("div");
  toUrl.className = "url";
  toUrl.textContent = record.finalUrl;

  const detail = document.createElement("div");
  detail.className = "detail";
  const hopCount = record.hops.length;
  detail.textContent = `${hopCount} ${hopCount === 1 ? "redirect" : "redirects"} detected`;

  card.append(close, heading, fromLabel, fromUrl, arrow, toLabel, toUrl, detail);
  shadow.append(style, card);
  (document.documentElement || document.body).append(host);

  window.setTimeout(() => host.remove(), 15_000);
}

chrome.runtime.onMessage.addListener((message) => {
  if (message?.type === "redirect-detected") displayRedirectAlert(message.record);
});
