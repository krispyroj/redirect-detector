const historyElement = document.querySelector("#history");
const emptyElement = document.querySelector("#empty");
const clearButton = document.querySelector("#clear");
const retentionSelect = document.querySelector("#retention");
const errorElement = document.querySelector("#history-error");
let savedRetention = "manual";
let latestRead = 0;

function itemText(className, value) {
  const element = document.createElement("div");
  element.className = className;
  element.textContent = value;
  return element;
}

function render(records) {
  historyElement.replaceChildren();
  emptyElement.hidden = records.length !== 0;
  clearButton.hidden = records.length === 0;

  for (const record of records) {
    const item = document.createElement("li");
    const time = new Date(record.detectedAt).toLocaleString("en", {
      dateStyle: "medium",
      timeStyle: "medium"
    });
    const hopCount = record.hops.length;

    item.append(
      itemText("time", time),
      itemText("label", "Clicked URL"),
      itemText("url", record.initialUrl),
      itemText("arrow", "↓"),
      itemText("label", "Destination URL"),
      itemText("url", record.finalUrl),
      itemText("hop-count", `${hopCount} ${hopCount === 1 ? "redirect" : "redirects"}`)
    );
    historyElement.append(item);
  }
}

async function loadHistory() {
  const read = ++latestRead;
  const { redirectHistory, historyRetention } = await chrome.storage.local.get({
    redirectHistory: [],
    historyRetention: "manual"
  });
  if (read !== latestRead) return;

  savedRetention = historyRetention;
  retentionSelect.value = savedRetention;
  render(redirectHistory);
}

async function runHistoryAction(type, retention) {
  clearButton.disabled = retentionSelect.disabled = true;
  errorElement.hidden = true;
  try {
    const updated = await chrome.runtime.sendMessage({ type, retention });
    if (!updated) throw new Error("History update failed");
    await loadHistory();
  } catch {
    retentionSelect.value = savedRetention;
    errorElement.hidden = false;
  } finally {
    clearButton.disabled = retentionSelect.disabled = false;
  }
}

clearButton.addEventListener("click", () => void runHistoryAction("clear-history"));
retentionSelect.addEventListener("change", () => {
  void runHistoryAction("set-history-retention", retentionSelect.value);
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && (changes.redirectHistory || changes.historyRetention)) {
    void loadHistory().catch(() => { errorElement.hidden = false; });
  }
});

void runHistoryAction("refresh-history");
