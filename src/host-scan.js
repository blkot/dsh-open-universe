import { setImmediate as yieldHost } from "node:timers/promises";
import { sessionCollector, collectSessions, report } from "./data.js";

export async function scan(
  controller,
  query,
  signal,
  progress,
  { cutoff, zone },
  retry,
) {
  const { items } = await controller.list({}, signal);
  async function readOne(id) {
    await yieldHost(undefined, { signal });
    const observation = await query.observeSession(id, {
      signal,
      projectionMode: "none",
    });
    try {
      const { header, events } = observation;
      if (
        header.id !== id ||
        header.cwd === undefined ||
        header.origin === "side" ||
        header.origin === "subagent"
      )
        throw Error("Session no longer visible");
      const collector = sessionCollector(cutoff);
      for (const event of events) collector.add({ event });
      return collector.finish();
    } finally {
      observation[Symbol.dispose]();
    }
  }
  const { all, genesis, failed, sessions, resume } = await collectSessions(
    items,
    signal,
    progress,
    readOne,
    retry,
  );
  return { stats: report(all, 2026, genesis, zone), failed, sessions, resume };
}
