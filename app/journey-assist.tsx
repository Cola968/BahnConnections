"use client";

import { useEffect, useEffectEvent, useState } from "react";
import { fetchLiveJourneys, type LiveJourney, type LiveJourneyRequest, type LiveJourneyStop } from "./live-journey";
import { findSameJourney, journeyChanges } from "./journey-watch";
import { journeyDisruption } from "./transfer-safety";
import { compactStationLabel } from "./transit-style";
import type { Station } from "./network-data";

const CHECK_EVERY_MS = 120_000;
const signature = (journey:LiveJourney) => journey.transitLegs.map(leg => leg.tripId ?? `${leg.name}|${leg.scheduledStartTime}`).join(">");

export function stationFromStop(stop:LiveJourneyStop, source:LiveJourney["source"]):Station {
  // Only Transitous stop IDs are valid for Transitous; other providers are resolved by name.
  const transitousId = source === "db-transport" ? undefined : stop.id;
  return { id:transitousId ? `motis:${transitousId}` : `stop:${stop.name}`, transitousId, name:stop.name, lat:stop.lat, lon:stop.lon, country:"DE", hub:false };
}

export function DisruptionBox({ journey, onSearchFrom }:{ journey:LiveJourney; onSearchFrom:(from:Station, after:string) => void }) {
  const problem = journeyDisruption(journey);
  if (!problem) return null;
  const station = compactStationLabel(problem.from.name) ?? problem.from.name;
  return <div className="journey-disruption-box" role="alert">
    <p>{problem.message}</p>
    <button type="button" onClick={() => onSearchFrom(stationFromStop(problem.from, journey.source), problem.after)}>Ab {station} neu suchen</button>
  </div>;
}

async function notify(body:string) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const options = { body, tag:"bahnconnections-watch", icon:"/app-icon-192.png" };
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    if (registration) await registration.showNotification("Deine Verbindung hat sich geändert", options);
    else new Notification("Deine Verbindung hat sich geändert", options);
  } catch { /* The in-app list still shows the change. */ }
}

/** Re-checks the selected journey while the app stays open. There is no server push. */
export function JourneyWatch({ journey, request, onUpdate }:{
  journey:LiveJourney; request:Omit<LiveJourneyRequest, "departure" | "arriveBy" | "signal">; onUpdate:(next:LiveJourney) => void;
}) {
  const [watched, setWatched] = useState<string | null>(null);
  const [changes, setChanges] = useState<string[]>([]);
  const [status, setStatus] = useState("");
  const active = watched === signature(journey);

  const check = useEffectEvent(async (signal:AbortSignal) => {
    if (Date.parse(journey.endTime) < Date.now()) { setWatched(null); setStatus("Reise beendet."); return; }
    try {
      const departure = new Date(Date.parse(journey.scheduledStartTime) - 60_000).toISOString();
      const next = findSameJourney(journey, await fetchLiveJourneys({ ...request, departure, arriveBy:false, signal }));
      if (signal.aborted) return;
      if (!next) { setStatus("Die Datenquelle listet diese Fahrt gerade nicht. Bitte am Bahnhof prüfen."); return; }
      const found = journeyChanges(journey, next);
      if (found.length) { setChanges(current => [...found, ...current].slice(0, 6)); void notify(found.join(" ")); }
      onUpdate(next);
      setStatus(`Zuletzt geprüft ${new Date().toLocaleTimeString("de-DE", { hour:"2-digit", minute:"2-digit" })}${next.realtime ? "" : " · keine Echtzeit gemeldet"}`);
    } catch {
      if (!signal.aborted) setStatus("Prüfung fehlgeschlagen. Der angezeigte Stand kann veraltet sein.");
    }
  });

  useEffect(() => {
    if (!active) return;
    const controller = new AbortController();
    const run = () => void check(controller.signal);
    const onVisible = () => { if (!document.hidden) run(); };
    const first = window.setTimeout(run, 0);
    const timer = window.setInterval(run, CHECK_EVERY_MS);
    document.addEventListener("visibilitychange", onVisible);
    return () => { controller.abort(); window.clearTimeout(first); window.clearInterval(timer); document.removeEventListener("visibilitychange", onVisible); };
  }, [active, watched]);

  async function toggle() {
    if (active) { setWatched(null); setStatus(""); return; }
    setChanges([]); setStatus("Wird geprüft …"); setWatched(signature(journey));
    if (typeof Notification !== "undefined" && Notification.permission === "default") await Notification.requestPermission().catch(() => undefined);
  }

  const blocked = typeof Notification === "undefined" || Notification.permission === "denied";
  return <div className="journey-watch">
    <button type="button" aria-pressed={active} onClick={() => void toggle()}>{active ? "Beobachtung beenden" : "Bei Änderungen benachrichtigen"}</button>
    {active && <small>Prüft alle 2 Minuten, solange die App geöffnet ist.{blocked ? " Mitteilungen sind im Browser gesperrt, Änderungen erscheinen nur hier." : ""}</small>}
    {status && <small role="status">{status}</small>}
    {changes.length > 0 && <ul aria-live="polite">{changes.map((change, index) => <li key={`${change}-${index}`}>{change}</li>)}</ul>}
  </div>;
}
