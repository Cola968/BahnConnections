import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boardDisplayActual, boardDisplayPlatform, boardEventTime, boardPredictionFresh } from "../app/board-time.ts";
import { boardDedupeKey, mergeRepeatedTrains } from "../app/board-dedup.ts";
import { validTransitousBoardRows, safeBoardAlertHeaders, safeBoardMetadata } from "../app/board-verification.ts";
import { trainArrivalView } from "../app/train-arrival.ts";
import { deriveRealtimePresentation } from "../app/realtime-presentation.ts";
import { matchesBoardDelayFilter } from "../app/board-delay-filter.ts";
import { decodeRouteSegment } from "../app/api/decode-route-segment.ts";
import { writePreference } from "../app/local-preferences.ts";
import { inBatches } from "../app/transitous.ts";

const schedule="2026-10-25T02:30:00+02:00";
const delayed="2026-10-25T02:40:00+02:00";
const board={plannedWhen:schedule,when:delayed,realtime:true,plannedPlatform:"4",platform:"7"};
assert.equal(boardDisplayActual(board,false),undefined,"Stale actual must be hidden");
assert.equal(boardEventTime(board,false),Date.parse(schedule),"Stale sort must use timetable");
assert.equal(boardDisplayPlatform(board,false),"4","Only planned platform is safe after expiry");
assert.equal(boardDisplayPlatform(board,true),"7","Fresh platform prediction is shown");
assert.equal(boardDisplayPlatform({realtime:true,platform:"7"},false),undefined);
assert.equal(boardPredictionFresh(new Date("2026-10-12T09:00:00Z"),Date.parse("2026-10-12T09:03:00Z"),false),false);
const stale=trainArrivalView({scheduled:schedule,actual:delayed,realtime:true,fresh:false});
assert.equal(stale.expected,null);
assert.equal(stale.delayMinutes,null);
assert.doesNotMatch(stale.status,/pünktlich/i);
const current=trainArrivalView({scheduled:schedule,actual:delayed,realtime:true,fresh:true});
assert.equal(current.delayMinutes,10);
assert.match(current.status,/Verspätung/);
const unknown=deriveRealtimePresentation({scheduled:schedule,realtime:true});
assert.equal(unknown.kind,"unknown");

// A positive confirmed delay is delayed, even if it is only +1 minute.
const point="2026-10-12T10:00:00Z";
for(const minutes of [1,4,5,11,30]){
  const state=deriveRealtimePresentation({scheduled:point,actual:new Date(Date.parse(point)+minutes*60_000).toISOString(),realtime:true});
  assert.equal(matchesBoardDelayFilter("delayed",state),true,`+${minutes} must be delayed`);
  assert.equal(matchesBoardDelayFilter("ontime",state),false);
}
const zero=deriveRealtimePresentation({scheduled:point,actual:point,realtime:true});
assert.equal(matchesBoardDelayFilter("ontime",zero),true);
assert.equal(matchesBoardDelayFilter("delayed",zero),false);
const early=deriveRealtimePresentation({scheduled:point,actual:"2026-10-12T09:59:00Z",realtime:true});
assert.equal(matchesBoardDelayFilter("ontime",early),false);
assert.equal(matchesBoardDelayFilter("delayed",early),false);
const canceled=deriveRealtimePresentation({scheduled:point,cancelled:true});
assert.equal(matchesBoardDelayFilter("canceled",canceled),true);
assert.equal(matchesBoardDelayFilter("delayed",canceled),false);
assert.equal(matchesBoardDelayFilter("ontime",deriveRealtimePresentation({scheduled:point})),false);
const cleanRows=validTransitousBoardRows([null,undefined,{}, {place:null}, {place:[]}, {place:{departure:point},realTime:true}]);
assert.equal(cleanRows.length,1,"One malformed stop must not blank the board");
assert.equal(cleanRows[0].realTime,true);
assert.deepEqual(validTransitousBoardRows({not:"an array"}),[]);
assert.deepEqual(safeBoardAlertHeaders([
  null, "bad", {headerText:{translation:"not-array"}},
  {headerText:{translation:[null,{text:123},{text:"  Signalstörung   auf Linie   S7  "}]}},
  {header:" Gleiswechsel "},
  {header:{unsafe:true}},
]),["Signalstörung auf Linie S7","Gleiswechsel"],"Malformed third-party alerts cannot erase the station board");
assert.deepEqual(safeBoardMetadata({
  source:{not:"a string"},updatedAt:"not an ISO timestamp",
  warnings:[" Gleiswechsel  ",null,{},12,"", "Störung   im Netz"]
}),{source:"Transitous / MOTIS",updatedAt:undefined,warnings:["Gleiswechsel","Störung im Netz"]},
"Malformed board metadata must not cause an invalid-date crash or inject objects into rendered notices");
assert.deepEqual(safeBoardMetadata({source:"Provider A",updatedAt:"2026-10-12T10:00:00Z",warnings:["Hinweis"]}),{
  source:"Provider A",updatedAt:"2026-10-12T10:00:00Z",warnings:["Hinweis"]
});
assert.equal(decodeRouteSegment("%XX"),null,"Invalid percent escapes cannot crash route handlers");
assert.equal(decodeRouteSegment("trip%3A123"),"trip:123");
assert.equal(writePreference({setItem(){throw new Error("SecurityError");}},"pin","[]"),false,"Denied storage is optional");
let wrote="";
assert.equal(writePreference({setItem(_key,value){wrote=value;}},"pin","[\"ice\"]"),true);
assert.equal(wrote,"[\"ice\"]");

const serviceA={kind:"departure",plannedWhen:schedule,plannedPlatform:"5",direction:"Potsdam",provenance:"Berlin",line:{name:"RE1",routeId:"re1",product:"regional"}};
const serviceB={...serviceA,line:{name:"RE7",routeId:"re7",product:"regional"}};
assert.notEqual(boardDedupeKey(serviceA),boardDedupeKey(serviceB),"Different lines at same time/platform cannot collapse");
assert.notEqual(boardDedupeKey(serviceA),boardDedupeKey({...serviceA,plannedWhen:delayed}),"Another departure minute is distinct");
assert.equal(boardDedupeKey({...serviceA,tripId:"trip-1"}),boardDedupeKey({...serviceB,tripId:"trip-1"}),"A stable tripId takes precedence");
const twin={routeShortName:"RE8",tripShortName:"062014",place:{scheduledDeparture:schedule,departure:schedule}},twinWithTrack={...twin,place:{...twin.place,track:"1"}};
assert.deepEqual(mergeRepeatedTrains([twin,twinWithTrack],false),[twinWithTrack],"One train from two feeds is one row and keeps its platform");
assert.equal(mergeRepeatedTrains([twinWithTrack,{...twin,place:{...twin.place,track:"3"}}],false).length,2,"Contradicting platforms are never resolved by guessing");
assert.equal(mergeRepeatedTrains([twin,{...twin,cancelled:true}],false).length,2,"A reported cancellation is never hidden");
assert.equal(mergeRepeatedTrains([twin,{...twin,tripShortName:"062016"}],false).length,2,"Coupled trains with their own numbers stay separate");
assert.equal(mergeRepeatedTrains([{...twin,tripShortName:"?"},{...twin,tripShortName:"?"}],false).length,2,"Without a train number nothing is merged");
const source=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
const search=source("app/api/stations/search/route.ts");
assert.match(search,/query\.length > 100/);
assert.match(search,/AbortSignal\.timeout\(10_000\)/);
const trips=source("app/api/trips/[source]/[id]/route.ts");
assert.match(trips,/tripId\.length > 500/);
assert.match(trips,/AbortSignal\.timeout\(12_000\)/);
const boardApi=source("app/api/stations/[id]/board/route.ts");
assert.match(boardApi,/Ungültiger Abfragezeitpunkt/);
assert.match(boardApi,/query\.get\("verify"\)==="0"/,"Notice-only board callers should not trigger expensive independent verification");
assert.match(source("app/station-disruptions.tsx"),/url\.searchParams\.set\("verify","0"\)/,"Lightweight notice requests must opt out of independent DB verification");

const services=source("app/api/stations/[id]/services/route.ts");
assert.match(services,/AbortSignal\.timeout\(12_000\)/);
assert.match(services,/Promise\.allSettled/);
assert.match(services,/Number\.isFinite\(rawCount\)/);
const planner=source("app/api/journeys/route.ts");
assert.match(planner,/validBody\(body\)/);
assert.match(planner,/AbortSignal\.timeout\(23_000\)/);
const walking=source("app/api/walk/route.ts");
assert.match(walking,/body\?\.from/);
assert.match(walking,/AbortSignal\.any/);
const page=source("app/page.tsx");
assert.match(page,/setJourneyDeparture\(""\); setArriveBy\(false\)/);
assert.match(page,/setArriveBy\(false\); setMaxChanges\(5\); setTransferMinutes\(0\)/);
assert.match(page,/onNow:\(\) =>/);
const searchComponent=source("app/journey-search.tsx");
assert.match(searchComponent,/aria-label="Abfahrt auf jetzt setzen"/);
const stationLines=source("app/station-lines.tsx");
assert.match(stationLines,/station-line-copy/);
const inspector=source("app/live-trip-inspector.tsx");
assert.doesNotMatch(inspector,/segmentAverageSpeed/);
let activeDetailRequests=0,maxDetailRequests=0;
const observedBatchSizes=[];
const outputs=await inBatches(Array.from({length:19},(_,i)=>i),6,async value=>{
  activeDetailRequests++;
  maxDetailRequests=Math.max(maxDetailRequests,activeDetailRequests);
  await new Promise(resolve=>setTimeout(resolve,1));
  activeDetailRequests--;
  if(value===7)throw Error("Individual detail lookup failed");
  return value;
},(results,completed)=>{
  observedBatchSizes.push([results.length,completed]);
});
assert.equal(maxDetailRequests,6,"At most six trip detail lookups run at once");
assert.equal(outputs.length,19,"One bad train must not hide other results");
assert.equal(outputs.filter(row=>row.status==="rejected").length,1);
assert.deepEqual(observedBatchSizes,[[6,6],[6,12],[6,18],[1,19]]);
const appBoardSource=source("app/live-board.tsx");
assert.match(appBoardSource,/const requestSignal=AbortSignal\.any\(\[signal,AbortSignal\.timeout\(22_000\)\]\)/,"Board refresh must not hang indefinitely in a visible tab");
assert.match(appBoardSource,/const tripSignal=signal\?AbortSignal\.any\(\[signal,AbortSignal\.timeout\(15_000\)\]\):AbortSignal\.timeout\(15_000\)/,"One stuck trip detail request must not block batched previews");
const timedSignal=AbortSignal.timeout(20);
await new Promise(resolve=>{ const keepAlive=setTimeout(resolve,100); timedSignal.addEventListener("abort",()=>{clearTimeout(keepAlive);resolve();},{once:true}); });
assert.equal(timedSignal.aborted,true,"Native timeout signals must cancel pending client fetches");
const listing=source("app/live-board.tsx");
assert.match(listing,/matchesBoardDelayFilter\(delayFilter,delayState\)/,"Board filter uses verified delay semantics");
assert.match(listing,/\["delayed","Verspätet"\]/,"Positive-delay filter must not claim a five-minute threshold");
assert.match(listing,/if\s*\(existing\)\s*\{\s*setTripDetailState\([^;]+;\s*if\s*\(existing\.points\.length\)/,"Opening an enriched trip must mark its cached stop details ready");

assert.match(listing,/inBatches\(unresolved,\s*6/,"Resolve missing destinations with bounded six-wide batches");
assert.match(listing,/const metadata=safeBoardMetadata\(payload\)/,"Board view must validate source metadata at the UI edge");
assert.match(listing,/setUpdatedAt\(board\.updatedAt\?new Date\(board\.updatedAt\):null\)/,"Unknown update time may not masquerade as live data");
assert.match(listing,/writePreference\(localStorage/,"Pin action must be safe when storage is denied");
assert.match(listing,/Alle Fahrten anzeigen/);
assert.doesNotMatch(listing,/document\.querySelector<HTMLButtonElement>\("\.board-filter-toggle"\)/,"Filter dismissal must return focus to the current board rather than a globally selected hidden toolbar");
const update=source("app/pwa-register.tsx");
assert.match(update,/Storage can be blocked in private browsing/);
const css=source("app/styles/v56-experience.css");
assert.match(css,/@media \(max-width: 350px\)/);
assert.match(css,/@media \(forced-colors: active\)/);
assert.match(css,/@media \(prefers-reduced-motion: reduce\)/);
console.log("V56 regression audit: freshness, arrival confidence, inputs, recovery and responsive UX passed");
