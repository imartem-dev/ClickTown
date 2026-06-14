export const TELEMETRY_KEY = "rapid-maker-dev-telemetry-v1";

export function createTelemetry(ctx) {
  const store = loadStore();
  if (!store.activeRunId) startRun("load");

  function startRun(reason = "reset") {
    const runId = `run_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
    store.activeRunId = runId;
    store.runs.unshift({
      runId,
      startedAt: new Date().toISOString(),
      reason,
    });
    store.runs = store.runs.slice(0, 80);
    saveStore(store);
    log("run_start", { reason });
    return runId;
  }

  function log(type, data = {}) {
    const event = {
      id: `evt_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
      runId: store.activeRunId,
      at: new Date().toISOString(),
      t: Math.round(performance.now()),
      type,
      stage: ctx.state?.stage || 1,
      warmup: (ctx.state?.stage || 1) <= 2,
      data,
    };
    store.events.push(event);
    if (store.events.length > 6000) store.events = store.events.slice(-6000);
    saveStore(store);
    return event;
  }

  function resetAll() {
    localStorage.removeItem(TELEMETRY_KEY);
  }

  return {
    log,
    resetAll,
    startRun,
  };
}

function loadStore() {
  try {
    const parsed = JSON.parse(localStorage.getItem(TELEMETRY_KEY));
    if (parsed?.schema === 1 && Array.isArray(parsed.events) && Array.isArray(parsed.runs)) return parsed;
  } catch {
    // Keep telemetry non-fatal for the game.
  }
  return { schema: 1, activeRunId: null, runs: [], events: [] };
}

function saveStore(store) {
  try {
    localStorage.setItem(TELEMETRY_KEY, JSON.stringify(store));
  } catch {
    // Telemetry is a dev aid; full storage must not break gameplay.
  }
}
