"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { LiveJourney, LiveJourneyLeg } from "./live-journey";
import { sortJourneys, walkingMinutes, type JourneySort } from "./journey-tools";
import { assessTransfer } from "./v60-transfer-assessment.ts";
import { journeyStatus } from "./journey-status";
import { formatDuration } from "./network-data";
import { compactStationLabel, serviceBadgeStyle, type RailCategory } from "./transit-style";
import { JourneyTimeRange } from "./journey-time-range";
import { RealtimeTime } from "./realtime-time";
import { RealtimePlatform } from "./realtime-platform";
import { UiIcon } from "./ui-icon";

const stationName = (name:string) => compactStationLabel(name) ?? name;
const day = (value:string) => new Intl.DateTimeFormat("de-DE", { timeZone:"Europe/Berlin", weekday:"short", day:"numeric", month:"long" }).format(new Date(value));
const changesLabel = (count:number) => count ? `${count} Umstieg${count > 1 ? "e" : ""}` : "Direkt";
const lineStyle = (leg:LiveJourneyLeg) => serviceBadgeStyle(leg.category as RailCategory, leg.routeColor, leg.routeTextColor, leg.name, `${leg.operator ?? ""} ${leg.from.name} ${leg.to.name}`);

/** Trains in their own line colour, sized by travel time. */
function JourneyStrip({ journey }:{ journey:LiveJourney }) {
  return <span className="jr-strip">{journey.transitLegs.map((leg, index) =>
    <span key={`${leg.tripId ?? leg.name}-${index}`} data-cancelled={leg.cancelled || undefined} style={{ ...lineStyle(leg), flexGrow:Math.max(1, leg.durationSeconds / 60) }}>{leg.name}</span>)}</span>;
}

function LegDetail({ leg }:{ leg:LiveJourneyLeg }) {
  const [open, setOpen] = useState(false);
  const between = Math.max(0, leg.stops.length - 2);
  const listed = leg.stops.length > 1;
  const stops = listed ? leg.stops : [leg.from, leg.to];
  const lastIndex = stops.length - 1;
  return <article className="jr-leg" style={{ "--line-color":lineStyle(leg).backgroundColor } as CSSProperties}>
    <ol className="jr-stops">{stops.map((stop, index) => {
      const end = index === 0 || index === lastIndex;
      if (!end && !open) return null;
      // Without a planned time the stop stays "unknown"; it is never shown as on time.
      const planned = index === lastIndex ? stop.scheduledArrival ?? (listed ? undefined : leg.scheduledEndTime) : stop.scheduledDeparture ?? stop.scheduledArrival ?? (listed ? undefined : leg.scheduledStartTime);
      const actual = index === lastIndex ? stop.arrival ?? leg.endTime : stop.departure ?? stop.arrival ?? (index === 0 ? leg.startTime : undefined);
      return <li key={`${stop.name}-${index}`} className={end ? "jr-stop jr-stop-end" : "jr-stop"}>
        <RealtimeTime scheduled={planned} actual={actual} realtime={leg.realtime} cancelled={stop.cancelled || leg.cancelled} cancellationLabel={leg.cancelled ? "Fahrtabschnitt entfällt" : "Halt entfällt"} compact />
        <i aria-hidden="true" />
        <b>{stationName(stop.name)}</b>
        <RealtimePlatform scheduled={stop.scheduledTrack} actual={stop.track} />
        {index === 0 && <div className="jr-train">
          <p><span className="jr-line" style={lineStyle(leg)}>{leg.name}</span>{leg.headsign && <span>Richtung {stationName(leg.headsign)}</span>}{leg.cancelled && <strong>Fällt aus</strong>}</p>
          {leg.alerts.slice(0, 2).map((alert, alertIndex) => <p className="jr-alert" key={`${alert.header}-${alertIndex}`}>{alert.header}</p>)}
          <p className="jr-train-meta">{formatDuration(Math.round(leg.durationSeconds / 60))}{between > 0
            ? <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}>{between === 1 ? "1 Zwischenhalt" : `${between} Zwischenhalte`}<UiIcon name="chevron" width="16" height="16" /></button>
            : <span>ohne Zwischenhalt</span>}</p>
        </div>}
      </li>;
    })}</ol>
  </article>;
}

function TransferRow({ journey, index }:{ journey:LiveJourney; index:number }) {
  if (!journey.transitLegs[index + 1]) return null;
  const { status, waitMinutes, walkMinutes, bufferMinutes, walkProvided, label, detail } = assessTransfer(journey, index);
  const missed = status === "missed";
  const counted = waitMinutes !== null && bufferMinutes !== null;
  // Without a reported walk the time between trains is all we know, so no verdict is given.
  const verdict = !walkProvided ? "Gleisweg nicht angegeben" : missed ? `Dir fehlen ${Math.abs(bufferMinutes ?? 0)} Min.` : `${status === "tight" ? "Nur " : ""}${bufferMinutes} Min. Reserve`;
  return <div className="jr-transfer" data-level={missed || status === "cancelled" ? "missed" : status === "tight" ? "tight" : "ok"}>
    <b>{missed ? "Anschluss wird voraussichtlich verpasst" : counted ? `${waitMinutes} Min. Umstieg` : label}</b>
    <span>{counted ? `${verdict}${walkMinutes > 0 ? `, ${walkMinutes} Min. Fußweg eingerechnet` : ""}` : detail}</span>
  </div>;
}

export function JourneyResults({ journeys, selected, from, to, limit, stored, notice, actions, onSelect, onMore, onChange, onEarlier, onLater }:{
  journeys:LiveJourney[]; selected:LiveJourney; from:string; to:string; limit:number; stored:boolean;
  /** Shown above the itinerary of the selected connection, e.g. a disruption. */
  notice?:ReactNode; actions?:ReactNode;
  onSelect:(journey:LiveJourney) => void; onMore:() => void; onChange:() => void; onEarlier:() => void; onLater:() => void;
}) {
  const [order, setOrder] = useState<JourneySort>("recommended");
  const selectedRow = useRef<HTMLLIElement>(null);
  const shownId = useRef(selected.id);
  useEffect(() => {
    // The previous itinerary collapses above the new one, so bring the chosen row back to the top.
    if (shownId.current === selected.id) return;
    shownId.current = selected.id;
    selectedRow.current?.scrollIntoView({ block:"start" });
  }, [selected.id]);
  const listed = journeys.some(journey => journey.id === selected.id) ? journeys : [selected, ...journeys];
  const sorted = sortJourneys(listed, order);
  const visible = sorted.slice(0, limit);
  if (!visible.some(journey => journey.id === selected.id)) visible.push(selected);
  const walking = walkingMinutes(selected);
  return <div className="jr">
    <header className="jr-head">
      <h1>{stationName(from)}<span className="sr-only"> nach </span><span aria-hidden="true"> – </span>{stationName(to)}</h1>
      <p>{day(selected.startTime)}</p>
      <button type="button" className="jr-change" onClick={onChange} aria-label="Suche und Reiseoptionen ändern">Ändern</button>
    </header>
    <div className="jr-tools">
      <button type="button" onClick={onEarlier} disabled={stored}>Früher</button>
      {listed.length > 1 && <label><span className="sr-only">Sortieren nach</span><select value={order} onChange={event => setOrder(event.target.value as JourneySort)}><option value="recommended">Empfohlen</option><option value="arrival">Früheste Ankunft</option><option value="duration">Kürzeste Reisezeit</option><option value="changes">Wenigste Umstiege</option><option value="walking">Wenigster Fußweg</option><option value="transfer">Mehr Umstiegszeit</option></select></label>}
      <button type="button" onClick={onLater} disabled={stored}>Später</button>
    </div>
    <ol className="jr-list">{visible.map(journey => {
      const active = journey.id === selected.id;
      const status = stored ? { tone:"schedule", text:"Gespeicherter Fahrplan" } : journeyStatus(journey);
      const platform = journey.transitLegs[0]?.from;
      return <li key={journey.id} ref={active ? selectedRow : undefined} className={active ? "jr-item selected" : "jr-item"}>
        <button type="button" className="jr-row" aria-expanded={active} onClick={() => { if (!active) onSelect(journey); }}>
          <JourneyTimeRange journey={journey} />
          <span className="jr-facts"><span>{formatDuration(Math.round(journey.durationSeconds / 60))}</span><span>{changesLabel(journey.transfers)}</span></span>
          <JourneyStrip journey={journey} />
          <span className="jr-status" data-tone={status.tone}>{status.text}</span>
          {platform && (platform.track || platform.scheduledTrack) && <RealtimePlatform scheduled={platform.scheduledTrack} actual={platform.track} />}
        </button>
        {active && <div className="jr-detail">
          {notice}
          {journey.transitLegs.map((leg, index) => <div key={`${leg.tripId ?? leg.name}-${index}`}><LegDetail leg={leg} /><TransferRow journey={journey} index={index} /></div>)}
          {walking > 0 && <p className="jr-note">Die Reisezeit enthält {walking} Min. Fußweg.</p>}
          {actions}
        </div>}
      </li>;
    })}</ol>
    {sorted.length > limit && <button type="button" className="jr-more" onClick={onMore}>Weitere Verbindungen anzeigen</button>}
  </div>;
}
