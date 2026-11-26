const HISTORY_LIMIT = 25;
const MANUAL_RETENTION = "manual";
const CLEANUP_ALARM = "redirect-history-cleanup";
const DAY_MS = 24 * 60 * 60 * 1000;
const RETENTION_DAYS = new Map([
  ["1-day", 1],
  ["7-days", 7],
  ["30-days", 30]
]);
const RETENTION_MONTHS = new Map([
  ["3-months", 3],
  ["1-year", 12]
]);

let pendingUpdate = Promise.resolve();

function expirationTime(detectedAt, retention) {
  const date = new Date(detectedAt);
  const days = RETENTION_DAYS.get(retention);
  if (days) return date.getTime() + days * DAY_MS;

  // Clamp to the last day of the target month for dates such as November 30.
  const day = date.getUTCDate();
  const month = date.getUTCMonth() + RETENTION_MONTHS.get(retention);
  date.setUTCMonth(month + 1, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return date.getTime();
}

async function updateCleanupAlarm(retention) {
  const alarm = await chrome.alarms.get(CLEANUP_ALARM);
  if (retention === MANUAL_RETENTION) {
    if (alarm) await chrome.alarms.clear(CLEANUP_ALARM);
  } else if (!alarm) {
    await chrome.alarms.create(CLEANUP_ALARM, { periodInMinutes: 60 });
  }
}

async function updateHistory({ record, retention, clear = false, restoreAlarm = false }) {
  const { redirectHistory, historyRetention } = await chrome.storage.local.get({
    redirectHistory: [],
    historyRetention: MANUAL_RETENTION
  });
  const activeRetention = retention ?? historyRetention;

  let records = clear ? [] : redirectHistory;
  if (record) records = [record, ...records];
  if (RETENTION_DAYS.has(activeRetention) || RETENTION_MONTHS.has(activeRetention)) {
    const now = Date.now();
    records = records.filter((entry) => expirationTime(entry.detectedAt, activeRetention) > now);
  }
  records = records.slice(0, HISTORY_LIMIT);

  const changes = {};
  if (record || records.length !== redirectHistory.length) changes.redirectHistory = records;
  if (activeRetention !== historyRetention) changes.historyRetention = activeRetention;
  if (Object.keys(changes).length) await chrome.storage.local.set(changes);

  if (retention !== undefined || restoreAlarm) await updateCleanupAlarm(activeRetention);
}

function queueHistoryUpdate(options = {}) {
  // Manual clears, retention changes, and new redirects share a single writer.
  const update = pendingUpdate.then(() => updateHistory(options));
  pendingUpdate = update.catch((error) => console.warn("Could not update redirect history", error));
  return update;
}

export function saveToHistory(record) {
  void queueHistoryUpdate({ record });
}

function restoreHistoryCleanup() {
  void queueHistoryUpdate({ restoreAlarm: true });
}

chrome.runtime.onStartup.addListener(restoreHistoryCleanup);
chrome.runtime.onInstalled.addListener(restoreHistoryCleanup);
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === CLEANUP_ALARM) void queueHistoryUpdate();
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  let options;
  switch (message?.type) {
    case "refresh-history":
      break;
    case "clear-history":
      options = { clear: true };
      break;
    case "set-history-retention": {
      const { retention } = message;
      if (retention !== MANUAL_RETENTION && !RETENTION_DAYS.has(retention) && !RETENTION_MONTHS.has(retention)) {
        sendResponse(false);
        return;
      }
      options = { retention };
      break;
    }
    default:
      return;
  }

  queueHistoryUpdate(options).then(() => sendResponse(true), () => sendResponse(false));
  return true;
});

// Chrome may drop alarms across browser sessions or extension updates.
restoreHistoryCleanup();
