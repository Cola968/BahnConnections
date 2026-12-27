import type { LiveJourney, LiveJourneyStop } from "./live-journey";

/** Spare minutes below these limits are flagged. They are product thresholds, not operator guarantees. */
export const TRANSFER_SPARE = { tight:4, comfortable:10 } as const;

export type TransferLevel = "missed" | "tight" | "ok" | "good";
export type Transfer = {
  index:number;
  /** Signed: negative means the next train leaves before this one arrives. */
  waitMinutes:number;
  walkMinutes:number;
  spareMinutes:number;
  level:TransferLevel;
  station:LiveJourneyStop;
  arrival:string;
};

export function transferAt(journey:LiveJourney, index:number):Transfer|null {
  const previous = journey.transitLegs[index], next = journey.transitLegs[index + 1];
  if (!previous || !next) return null;
  const arrival = Date.parse(previous.endTime), departure = Date.parse(next.startTime);
  if (!Number.isFinite(arrival) || !Number.isFinite(departure)) return null;
  const walkSeconds = journey.legs.slice(journey.legs.indexOf(previous) + 1, journey.legs.indexOf(next))
    .reduce((sum, leg) => sum + (leg.category === "walk" ? Math.max(0, leg.durationSeconds) : 0), 0);
  const waitMinutes = Math.round((departure - arrival) / 60_000);
  const walkMinutes = Math.ceil(walkSeconds / 60);
  const spareMinutes = waitMinutes - walkMinutes;
  const level:TransferLevel = spareMinutes < 0 ? "missed" : spareMinutes < TRANSFER_SPARE.tight ? "tight" : spareMinutes < TRANSFER_SPARE.comfortable ? "ok" : "good";
  return { index, waitMinutes, walkMinutes, spareMinutes, level, station:previous.to, arrival:previous.endTime };
}

export const transfers = (journey:LiveJourney):Transfer[] =>
  journey.transitLegs.slice(0, -1).flatMap((_, index) => transferAt(journey, index) ?? []);

export type Disruption = { kind:"cancelled" | "missed"; from:LiveJourneyStop; after:string; message:string };

/** First problem that makes the journey unusable, with the place to search again from. */
export function journeyDisruption(journey:LiveJourney):Disruption|null {
  for (let index = 0; index < journey.transitLegs.length; index += 1) {
    const leg = journey.transitLegs[index];
    if (leg.cancelled || leg.from.cancelled || leg.to.cancelled) {
      return { kind:"cancelled", from:leg.from, after:index ? journey.transitLegs[index - 1].endTime : leg.scheduledStartTime, message:`${leg.name} fällt ganz oder an deinem Halt aus.` };
    }
    const change = transferAt(journey, index);
    if (change?.level === "missed") {
      return { kind:"missed", from:change.station, after:change.arrival, message:`Anschluss an ${journey.transitLegs[index + 1].name} wird voraussichtlich verpasst.` };
    }
  }
  return null;
}
