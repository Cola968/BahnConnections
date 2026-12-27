import type { LiveJourney, LiveJourneyLeg } from "./live-journey";
import { parseSavedRoutes, type SavedRoute } from "./saved-routes.ts";

export const RECENT_SEARCHES_KEY = "bahnconnections-recent-searches";
export const LAST_RESULT_KEY = "bahnconnections-last-result";
const MAX_AGE_MS = 36 * 3_600_000;

export type StoredResult = { savedAt:string; from:SavedRoute["from"]; to:SavedRoute["to"]; journeys:LiveJourney[] };

export function addRecentSearch(recent:SavedRoute[], from:SavedRoute["from"], to:SavedRoute["to"]):SavedRoute[] {
  const [entry] = parseSavedRoutes([{ from, to, createdAt:new Date().toISOString() }]);
  return entry ? [entry, ...recent.filter(item => item.id !== entry.id)].slice(0, 5) : recent;
}

/** A stored prediction is not live any more: show the timetable only. */
function withoutRealtime(leg:LiveJourneyLeg):LiveJourneyLeg {
  return { ...leg, realtime:false, startTime:leg.scheduledStartTime, endTime:leg.scheduledEndTime };
}

export function serializeResult(from:SavedRoute["from"], to:SavedRoute["to"], journeys:LiveJourney[], now = new Date()):string {
  // Geometry and alerts are large or short-lived; neither is needed to read a timetable offline.
  const slim = (leg:LiveJourneyLeg):LiveJourneyLeg => ({ ...leg, points:[], alerts:[] });
  return JSON.stringify({ savedAt:now.toISOString(), from, to, journeys:journeys.slice(0, 6).map(journey => ({ ...journey, legs:journey.legs.map(slim), transitLegs:journey.transitLegs.map(slim) })) });
}

export function parseStoredResult(raw:string|null, now = Date.now()):StoredResult|null {
  try {
    const value = JSON.parse(raw ?? "null") as StoredResult|null;
    const age = now - Date.parse(value?.savedAt ?? "");
    if (!value || !(age >= 0 && age <= MAX_AGE_MS) || !Array.isArray(value.journeys)) return null;
    const [route] = parseSavedRoutes([{ from:value.from, to:value.to }]);
    const journeys = value.journeys.filter(journey => Array.isArray(journey?.legs) && Array.isArray(journey?.transitLegs) && journey.transitLegs.length > 0)
      .map(journey => ({ ...journey, realtime:false, realtimeStatus:"schedule" as const, startTime:journey.scheduledStartTime, endTime:journey.scheduledEndTime, legs:journey.legs.map(withoutRealtime), transitLegs:journey.transitLegs.map(withoutRealtime) }));
    return route && journeys.length ? { savedAt:value.savedAt, from:route.from, to:route.to, journeys } : null;
  } catch { return null; }
}
