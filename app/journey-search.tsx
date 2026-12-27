"use client";

import { useRef } from "react";
import { SmartSearch } from "./smart-search";
import { UiIcon } from "./ui-icon";
import type { Station } from "./network-data";
import type { PlannerCategory } from "./live-journey";
import {shiftPlannerDay} from "./journey-tools";

type StationField = { value:string; onChange:(value:string) => void; onSelect:(station:Station) => void };
type SearchOptions = { arriveBy:boolean; maxChanges:0|1|2|3|4|5; transferMinutes:number; wheelchair:boolean; bike:boolean };
export type JourneySearchProps = {
  actionPlacement?:"inline"|"footer";
  onUseLocation?:()=>void; locationLabel?:string; locationLoading?:boolean; language?:"de"|"en";
  stations:Station[]; favoriteIds:string[]; start:StationField; target:StationField;
  departure:string; onDeparture:(value:string) => void; onNow:() => void; onSwap:() => void;
  categories:PlannerCategory[]; onCategory:(category:PlannerCategory) => void;
  options:SearchOptions; onOptions:(options:Partial<SearchOptions>) => void; onResetOptions:()=>void;
  loading:boolean; canSearch:boolean; onSearch:() => void; onDiscover:() => void; onReset:() => void;
  onShare:() => void; shareMessage?:string;
};

function readableLocalDateTime(value:string) {
  const [date,time=""] = value.split("T");
  const [year,month,day] = date.split("-");
  if (!year || !month || !day) return "Datum und Zeit wählen";
  const weekday = new Intl.DateTimeFormat("de-DE", { weekday:"short", timeZone:"UTC" }).format(new Date(`${date}T12:00:00Z`));
  return `${weekday} ${day}.${month}.${year}, ${time.slice(0,5) || "--:--"}`;
}

export function JourneySearch(props:JourneySearchProps) {
  const { options } = props;
  const activeFilters = Number(options.maxChanges !== 5) + Number(options.transferMinutes > 0) + Number(options.wheelchair) + Number(options.bike) + Number(props.categories.length < 5);
  const departurePicker = useRef<HTMLInputElement>(null);
  const readableDeparture = readableLocalDateTime(props.departure);
  const openDeparturePicker = () => {
    const input = departurePicker.current;
    if (!input) return;
    try { input.showPicker(); }
    catch { input.focus(); input.click(); }
  };
  return <>
    <div className="planner-core">
    <div className="route-search-pair">
      <div><div className="planner-origin-heading"><span>{props.language==="en"?"From":"Von"}</span>{props.onUseLocation&&<button type="button" className="planner-origin-location" disabled={props.locationLoading} onClick={props.onUseLocation}><UiIcon name="location"/>{props.locationLoading?"Standort …":props.language==="en"?"Near me":"Mein Standort"}</button>}</div><SmartSearch stations={props.stations} favoriteIds={props.favoriteIds} {...props.start} variant="route" placeholder={props.language==="en"?"Starting station":"Startbahnhof"} ariaLabel="Startbahnhof suchen" liveTransit /></div>
      <button type="button" className="swap-button" onClick={props.onSwap} aria-label="Start und Ziel tauschen"><UiIcon name="swap" width="18" height="18" /></button>
      <div><span>{props.language==="en"?"To":"Nach"}</span><SmartSearch stations={props.stations} favoriteIds={props.favoriteIds} {...props.target} variant="route" placeholder={props.language==="en"?"Destination":"Zielbahnhof"} ariaLabel="Zielbahnhof suchen" liveTransit /></div>
    </div>
    <div className="planner-time-row">
      <div className={`planner-time-mode ${options.arriveBy ? "arrive-by" : "depart-by"}`} role="group" aria-label="Abfahrts- oder Ankunftszeit"><button type="button" aria-pressed={!options.arriveBy} className={!options.arriveBy ? "active" : ""} onClick={() => props.onOptions({arriveBy:false})}>Abfahrt</button><button type="button" aria-pressed={options.arriveBy} className={options.arriveBy ? "active" : ""} onClick={() => props.onOptions({arriveBy:true})}>Ankunft</button></div>
      <button type="button" className="planner-now" onClick={props.onNow} aria-label="Abfahrt auf jetzt setzen">{props.language==="en"?"Leave now":"Jetzt abfahren"}</button>
      <div className="planner-departure"><label><span className="planner-date-label">Datum & Zeit</span><span className="planner-date-control"><button type="button" className="planner-date-trigger" onClick={openDeparturePicker} aria-label={`${options.arriveBy ? "Ankunft" : "Abfahrt"} ändern: ${readableDeparture}`}><span>{readableDeparture}</span><UiIcon name="clock" width="18" height="18" /></button><input ref={departurePicker} className="planner-datetime-native" type="datetime-local" step="60" value={props.departure} onChange={event => props.onDeparture(event.target.value)} aria-label="Datum und Uhrzeit eingeben" /></span></label></div>
    </div>
    <div className="planner-day-actions" role="group" aria-label="Reisetag wechseln">{([-1,1] as const).map(days=><button type="button" key={days} disabled={!shiftPlannerDay(props.departure,days)} onClick={()=>{const value=shiftPlannerDay(props.departure,days);if(value)props.onDeparture(value);}}>{days<0?'Tag früher':'Tag später'}</button>)}</div>
    {props.actionPlacement !== "footer" && <PlannerSearchAction {...props}/>}
    <details className="filter-drawer route-options">
      <summary><b>Optionen</b><small>{activeFilters ? `${activeFilters} aktiv` : "Alle Verkehrsmittel"}</small></summary>
      <div className="planner-types" aria-label="Verkehrsmittel filtern">
        {([['fern','ICE / IC / EC'],['regional','RE / RB'],['sbahn','S-Bahn'],['ubahn','U-Bahn'],['tram','Straßenbahn']] as const).map(([category,label]) => <button type="button" key={category} className={props.categories.includes(category) ? "active" : ""} aria-pressed={props.categories.includes(category)} onClick={() => props.onCategory(category)}>{label}</button>)}
      </div>
      <div className="filter-grid">
        <label>Umstiege<select value={options.maxChanges} onChange={event => props.onOptions({maxChanges:Number(event.target.value) as SearchOptions['maxChanges']})}>{[0,1,2,3,4,5].map(count => <option key={count} value={count}>{count === 0 ? "Nur Direktverbindungen" : count === 5 ? "Automatisch · bis 5" : `Bis ${count} Umstieg${count > 1 ? 'e' : ''}`}</option>)}</select></label>
        <label>Zusätzlicher Umstiegspuffer<select value={options.transferMinutes} onChange={event => props.onOptions({transferMinutes:Number(event.target.value)})}>{[0,3,5,8,12].map(minutes => <option key={minutes} value={minutes}>{minutes ? `${minutes} Minuten` : "Ohne zusätzlichen Puffer"}</option>)}</select></label>
        <label className="planner-check"><input type="checkbox" checked={options.wheelchair} onChange={event => props.onOptions({wheelchair:event.target.checked})} /><span><b>Barrierearme Wege</b><small>Stufenarme Umstiege bevorzugen</small></span></label>
        <label className="planner-check"><input type="checkbox" checked={options.bike} onChange={event => props.onOptions({bike:event.target.checked})} /><span><b>Fahrrad mitnehmen</b><small>Nur Fahrten mit gemeldeter Mitnahme</small></span></label>
      </div>
    <div className="explore-actions"><button type="button" onClick={props.onDiscover}>Ziel entdecken</button><button type="button" onClick={props.onReset}>Karte zurücksetzen</button></div>
    <button type="button" className="settings-link" onClick={props.onResetOptions}>Reiseoptionen zurücksetzen</button>

    </details>
    <div className="planner-share-action"><button type="button" onClick={props.onShare} disabled={!props.canSearch}>Reiseplanung teilen</button>{props.shareMessage&&<p role="status">{props.shareMessage}</p>}</div>
    </div>
  </>;
}

export function PlannerSearchAction(props:JourneySearchProps) {
  return <button type="button" className="plan-button" aria-busy={props.loading} onClick={props.onSearch} disabled={props.loading || !props.canSearch}>{props.language==="en"?(props.loading?"Searching …":"Find connections"):(props.loading ? "Suche läuft …" : "Verbindungen suchen")}<UiIcon name={props.loading ? "clock" : "arrow"} /></button>;
}
