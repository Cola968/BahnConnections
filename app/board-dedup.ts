/** Stable board-row identity: unrelated services must never collapse into one row.
 * A source tripId wins; when missing, scheduled time, line and stop identity
 * are all required to distinguish trains sharing the same platform and minute.
 */
export type BoardIdentityInput={
  kind:"arrival"|"departure";
  tripId?:string|null;
  plannedWhen?:string|null;
  when?:string|null;
  plannedPlatform?:string|null;
  platform?:string|null;
  direction?:string|null;
  provenance?:string|null;
  line?:{name?:string;routeId?:string;product?:string}|null;
};
export function boardDedupeKey(entry:BoardIdentityInput):string {
  if(entry.tripId)return JSON.stringify([entry.kind,entry.tripId,entry.plannedWhen??entry.when??""]);
  return JSON.stringify([
    entry.kind,
    entry.plannedWhen??entry.when??"",
    entry.plannedPlatform??entry.platform??"",
    entry.direction??"",
    entry.provenance??"",
    entry.line?.name??"",
    entry.line?.routeId??"",
    entry.line?.product??"",
  ]);
}

type RepeatedTrain={
  routeShortName?:string;tripShortName?:string;cancelled?:boolean;tripCancelled?:boolean;realTime?:boolean;
  place:{arrival?:string;departure?:string;scheduledArrival?:string;scheduledDeparture?:string;track?:string;scheduledTrack?:string;cancelled?:boolean};
};
/** Transitous lists some trains twice, once per timetable feed, under different trip IDs.
 * Same line, train number and planned minute is one train. Rows that contradict each
 * other on platform, time or cancellation both stay: choosing one would be a guess.
 */
export function mergeRepeatedTrains<T extends RepeatedTrain>(rows:T[],arrival:boolean):T[] {
  const result:T[]=[],known=new Map<string,number>();
  const planned=(row:T)=>arrival?row.place.scheduledArrival:row.place.scheduledDeparture;
  const actual=(row:T)=>arrival?row.place.arrival:row.place.departure;
  const track=(row:T)=>row.place.track??row.place.scheduledTrack;
  const cancelled=(row:T)=>Boolean(row.cancelled||row.tripCancelled||row.place.cancelled);
  for(const row of rows){
    const number=typeof row.tripShortName==="string"&&/\d/.test(row.tripShortName)?row.tripShortName:"";
    const time=planned(row);
    const key=number&&row.routeShortName&&time?JSON.stringify([row.routeShortName,number,time]):"";
    const index=key?known.get(key):undefined;
    if(index===undefined){if(key)known.set(key,result.length);result.push(row);continue;}
    const other=result[index],contradicts=(track(row)&&track(other)&&track(row)!==track(other))||actual(row)!==actual(other)||cancelled(row)!==cancelled(other);
    if(contradicts){result.push(row);continue;}
    const score=(item:T)=>(track(item)?2:0)+(item.realTime?1:0);
    if(score(row)>score(other))result[index]=row;
  }
  return result;
}
