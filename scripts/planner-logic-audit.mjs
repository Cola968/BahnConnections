import assert from 'node:assert/strict';
import {boardDelayStatistics} from '../app/board-statistics.ts';
import {chooseStationMatch} from '../app/station-match.ts';
import {chooseDbJourneyStation} from '../app/db-journey-station.ts';
import {pointOnTrip,trailForTrip} from '../app/live-trains.ts';
import {boundedJourneySignal} from '../app/journey-request-budget.ts';
const planned='2026-10-11T12:00:00Z',late='2026-10-11T12:10:00Z';
const result=boardDelayStatistics([{scheduled:planned,actual:late,realtime:true},{scheduled:planned,actual:planned,realtime:false},{scheduled:planned,realtime:true},{scheduled:planned,actual:late,realtime:true,cancelled:true}]);
assert.deepEqual(result,{delaySamples:1,delayed6:1,delayed15:0,delayed30:0,averageDelay:10});
assert.equal(boardDelayStatistics([{scheduled:planned,realtime:true}]).averageDelay,null);
const berlin={name:'Berlin Hbf',lat:52.5251,lon:13.3694};
const mexiko={name:'Berlin Mexikoplatz',lat:52.43672366,lon:13.23344751};
assert.equal(chooseStationMatch(mexiko,[{name:'S Mexikoplatz (Berlin)',lat:52.437164,lon:13.23206,id:'mexiko'}])?.id,'mexiko','City suffix and prefix identify the same rail stop');
assert.equal(chooseStationMatch(mexiko,[{name:'S Nikolassee (Berlin)',lat:mexiko.lat,lon:mexiko.lon}]),null,'Nearby unrelated stop must never be accepted');
assert.equal(chooseStationMatch(mexiko,[{name:'S Mexikoplatz (Berlin)',lat:51,lon:13}]),null,'Word order must not relax geographic verification');
assert.equal(chooseStationMatch(berlin,[{name:'Berlin Ostbahnhof',lat:52.5251,lon:13.3694,id:'wrong'},{name:'Berlin Hauptbahnhof (S+U)',lat:52.5255,lon:13.3697,id:'right'}]).id,'right');
assert.equal(chooseStationMatch(berlin,[{name:'Berlin Ostbahnhof',lat:52.5251,lon:13.3694}]),null);
assert.equal(chooseStationMatch(berlin,[{...berlin,lat:52.52,lon:13.37},{...berlin,lat:52.53,lon:13.37}]),null,'Equally close distinct stations are ambiguous');
assert.equal(chooseStationMatch(berlin,[{...berlin,lat:51}]),null);
assert.equal(chooseStationMatch(berlin,[{...berlin,lat:52.5291},{...berlin,lat:52.52911},{...berlin,lat:52.52108}]),null,'Geographic duplicates cannot mask a third ambiguous station');
const schweich={name:'Schweich DB',lat:49.82,lon:6.75};
assert.ok(chooseStationMatch(schweich,[{name:'Schweich, Bahnhof',lat:49.8203,lon:6.75}]),'Generic words must not hide a stop on the same site');
assert.ok(chooseStationMatch({name:'Zwingenberg (Baden)',lat:49.4,lon:9},[{name:'Zwingenberg/Bd, Bahnhof',lat:49.4,lon:9}]),'Region suffixes differ between sources');
assert.equal(chooseStationMatch(schweich,[{name:'Schweich, Bahnhof',lat:49.824,lon:6.75}]),null,'The looser name rule only applies on site');
assert.equal(chooseStationMatch(schweich,[{name:'Föhren, Bahnhof',lat:49.82,lon:6.75}]),null,'Generic words alone never match');
// DB lookup must never silently pick the closest but unrelated stop.
const dbQuery={name:'Berlin Hbf',lat:52.5251,lon:13.3694};
const dbResults=[
 {id:'wrong',type:'stop',name:'Berlin Friedrichstraße',location:{latitude:52.5251,longitude:13.3694}},
 {id:'right',type:'stop',name:'Berlin Hauptbahnhof (S+U)',location:{latitude:52.5255,longitude:13.3697}}
];
assert.equal(chooseDbJourneyStation(dbQuery,dbResults)?.id,'right','A named station beats an unrelated closer stop');
assert.equal(chooseDbJourneyStation(dbQuery,dbResults.slice(0,1)),null,'Unrelated stations must not become journey endpoints');
const trip={points:[[52,13],[52.001,13.001],[53,14],[53.001,14.001]],departure:planned,arrival:late};
assert.ok(pointOnTrip(trip,0),'Keep valid geometry before a gap');assert.equal(pointOnTrip(trip,.5),null);assert.ok(pointOnTrip(trip,1),'Keep valid geometry after a gap');
assert.ok(trailForTrip(trip,1).every(p=>p[0]>=53),'Trail cannot bridge a preceding geometry gap');
// Network fallback must not wait for the route's 23-second deadline if a provider stalls.
const controller=new AbortController(),parentBound=boundedJourneySignal(controller.signal,200);
assert.equal(parentBound.aborted,false);
controller.abort();
assert.equal(parentBound.aborted,true,'Caller cancellation must reach the provider');
const timedOut=boundedJourneySignal(undefined,5);
await new Promise(resolve=>setTimeout(resolve,25));
assert.equal(timedOut.aborted,true,'Provider gets its own deadline independent of the route');
console.log('Planner logic: unknown delays excluded, sample denominator, named/near/ambiguous station matching, continuous geometry preserved passed.');
