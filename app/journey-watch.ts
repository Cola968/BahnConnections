import type { LiveJourney, LiveJourneyLeg } from "./live-journey";
import { journeyDisruption } from "./transfer-safety.ts";

const legKey = (leg:LiveJourneyLeg) => leg.tripId ?? `${leg.name}|${leg.scheduledStartTime}`;

/** The same physical journey in a newer search result, or null when the source no longer lists it. */
export function findSameJourney(watched:LiveJourney, results:LiveJourney[]):LiveJourney|null {
  const signature = (journey:LiveJourney) => journey.transitLegs.map(legKey).join(">");
  const wanted = signature(watched);
  return results.find(journey => signature(journey) === wanted) ?? null;
}

const clock = (value:string) => new Intl.DateTimeFormat("de-DE", { timeZone:"Europe/Berlin", hour:"2-digit", minute:"2-digit" }).format(new Date(value));
const delay = (scheduled:string, actual:string) => Math.round((Date.parse(actual) - Date.parse(scheduled)) / 60_000);

/** Only reports what the provider states. A missing prediction never counts as "on time again". */
export function journeyChanges(before:LiveJourney, after:LiveJourney):string[] {
  const changes:string[] = [];
  after.transitLegs.forEach((leg, index) => {
    const old = before.transitLegs[index];
    if (!old || legKey(old) !== legKey(leg)) return;
    if (leg.cancelled && !old.cancelled) { changes.push(`${leg.name} fällt aus.`); return; }
    for (const [end, label] of [["from", "Abfahrt"], ["to", "Ankunft"]] as const) {
      const stop = leg[end], previous = old[end];
      if (stop.cancelled && !previous.cancelled) changes.push(`${leg.name}: Halt ${stop.name} entfällt.`);
      if (stop.track && previous.track && stop.track !== previous.track) changes.push(`${leg.name}: ${label} in ${stop.name} jetzt Gleis ${stop.track} (vorher ${previous.track}).`);
    }
    if (leg.realtime) {
      const was = old.realtime ? delay(old.scheduledStartTime, old.startTime) : 0;
      const now = delay(leg.scheduledStartTime, leg.startTime);
      if (Math.abs(now - was) >= 3) changes.push(`${leg.name}: Abfahrt ${leg.from.name} jetzt ${clock(leg.startTime)} (${now > 0 ? `+${now}` : now} Min.).`);
    }
  });
  const problem = journeyDisruption(after);
  if (problem?.kind === "missed" && journeyDisruption(before)?.kind !== "missed") changes.push(problem.message);
  return changes;
}
