import type { LiveJourney } from "./live-journey";
import { journeyDisruption, transferAt } from "./transfer-safety.ts";

const minutesBetween = (from:string, to:string) => Math.round((Date.parse(to) - Date.parse(from)) / 60_000);

/** One sentence per connection. It only claims punctuality where the source reports realtime. */
export function journeyStatus(journey:LiveJourney):{ tone:"danger" | "warning" | "ok" | "schedule"; text:string } {
  const problem = journeyDisruption(journey);
  if (problem) return { tone:"danger", text:problem.kind === "missed" ? "Anschluss wird voraussichtlich verpasst" : "Fahrt fällt ganz oder teilweise aus" };
  if (journey.cancelled) return { tone:"danger", text:"Fahrt fällt ganz oder teilweise aus" };
  const first = journey.legs[0], last = journey.legs.at(-1);
  const signed = (minutes:number) => `${minutes > 0 ? "+" : "−"}${Math.abs(minutes)} Min.`;
  const parts:string[] = [];
  // Leg times fall back to the current time when the source has no plan, so ask the stops themselves.
  const known = Boolean((first?.from.scheduledDeparture ?? first?.stops[0]?.scheduledDeparture) && (last?.to.scheduledArrival ?? last?.stops.at(-1)?.scheduledArrival));
  let late = false;
  if (first?.realtime) {
    const delay = minutesBetween(journey.scheduledStartTime, journey.startTime);
    if (delay) { parts.push(`Abfahrt ${signed(delay)}`); late ||= delay > 0; }
  }
  if (last?.realtime) {
    const delay = minutesBetween(journey.scheduledEndTime, journey.endTime);
    if (delay) { parts.push(`Ankunft ${signed(delay)}`); late ||= delay > 0; }
  }
  const tight = journey.transitLegs.some((_, index) => transferAt(journey, index)?.level === "tight");
  if (tight) parts.push("Knapper Umstieg");
  if (parts.length) return { tone:late || tight ? "warning" : "ok", text:parts.join(", ") };
  return known && first?.realtime && last?.realtime ? { tone:"ok", text:"Pünktlich" } : { tone:"schedule", text:"Nach Fahrplan" };
}
