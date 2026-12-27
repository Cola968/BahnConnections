import assert from "node:assert/strict";
import { test } from "node:test";
import { journeyDisruption, transferAt } from "../app/transfer-safety.ts";
import { journeyStatus } from "../app/journey-status.ts";
import { findSameJourney, journeyChanges } from "../app/journey-watch.ts";
import { addRecentSearch, parseStoredResult, serializeResult } from "../app/offline-journeys.ts";

const at = minutes => new Date(Date.UTC(2027, 0, 1, 10, minutes)).toISOString();
const stop = (name, track) => ({ name, lat:50, lon:10, track, cancelled:false });
const leg = (name, start, end, { delay = 0, category = "fern", from = stop("A", "1"), to = stop("B", "2"), ...rest } = {}) => ({
  name, category, from, to, stops:[from, to], points:[[50, 10]], alerts:[], realtime:true, cancelled:false, tripId:name,
  scheduledStartTime:at(start), startTime:at(start + delay), scheduledEndTime:at(end), endTime:at(end + delay), durationSeconds:(end - start) * 60, ...rest,
});
const journey = (...legs) => {
  const transitLegs = legs.filter(item => item.category !== "walk");
  return { id:"j", legs, transitLegs, transfers:transitLegs.length - 1, cancelled:false, realtime:true,
    startTime:legs[0].startTime, endTime:legs.at(-1).endTime, scheduledStartTime:legs[0].scheduledStartTime, scheduledEndTime:legs.at(-1).scheduledEndTime };
};

test("a delayed feeder that arrives after the connection is reported as missed", () => {
  const trip = journey(leg("ICE 1", 0, 60, { delay:12 }), leg("RE 2", 68, 90));
  assert.equal(transferAt(trip, 0).waitMinutes, -4);
  assert.equal(transferAt(trip, 0).level, "missed");
  assert.equal(journeyDisruption(trip).kind, "missed");
  assert.equal(journeyDisruption(trip).after, at(72));
});

test("walking time counts against the transfer", () => {
  const trip = journey(leg("ICE 1", 0, 60), leg("Fußweg", 60, 67, { category:"walk" }), leg("S 3", 65, 80));
  assert.equal(transferAt(trip, 0).spareMinutes, -2);
  assert.equal(transferAt(trip, 0).level, "missed");
});

test("comfortable, tight and cancelled journeys are told apart", () => {
  assert.equal(transferAt(journey(leg("a", 0, 10), leg("b", 25, 30)), 0).level, "good");
  assert.equal(transferAt(journey(leg("a", 0, 10), leg("b", 12, 30)), 0).level, "tight");
  assert.equal(journeyDisruption(journey(leg("a", 0, 10), leg("b", 25, 30))), null);
  assert.equal(journeyDisruption(journey(leg("a", 0, 10, { cancelled:true }))).kind, "cancelled");
});

test("watching reports delay, platform and cancellation changes once", () => {
  const before = journey(leg("ICE 1", 0, 60));
  const late = journey(leg("ICE 1", 0, 60, { delay:7, from:stop("A", "9") }));
  assert.equal(findSameJourney(before, [late]), late);
  const changes = journeyChanges(before, late);
  assert.ok(changes.some(text => text.includes("Gleis 9")));
  assert.ok(changes.some(text => text.includes("+7 Min.")));
  assert.deepEqual(journeyChanges(late, late), []);
  assert.ok(journeyChanges(before, journey(leg("ICE 1", 0, 60, { cancelled:true })))[0].includes("fällt aus"));
});

test("a lost realtime feed is not reported as a return to schedule", () => {
  const late = journey(leg("ICE 1", 0, 60, { delay:10 }));
  assert.deepEqual(journeyChanges(late, journey(leg("ICE 1", 0, 60, { realtime:false }))), []);
});

const from = { id:"x", name:"Berlin Hbf", lat:52.5, lon:13.4 }, to = { id:"y", name:"Köln Hbf", lat:50.9, lon:6.9 };

test("stored results never come back as live data and expire", () => {
  const raw = serializeResult(from, to, [journey(leg("ICE 1", 0, 60, { delay:5 }))], new Date(at(0)));
  const restored = parseStoredResult(raw, Date.parse(at(30)));
  assert.equal(restored.journeys[0].realtime, false);
  assert.equal(restored.journeys[0].transitLegs[0].startTime, at(0));
  assert.deepEqual(restored.journeys[0].legs[0].points, []);
  assert.equal(parseStoredResult(raw, Date.parse(at(0)) + 48 * 3_600_000), null);
  assert.equal(parseStoredResult("{broken"), null);
});

test("recent searches are unique and capped", () => {
  let recent = [];
  for (let index = 0; index < 8; index += 1) recent = addRecentSearch(recent, from, { ...to, id:`y${index}` });
  recent = addRecentSearch(recent, from, { ...to, id:"y5" });
  assert.equal(recent.length, 5);
  assert.equal(recent[0].to.id, "y5");
});

test("punctuality is only claimed when realtime and planned times are known", () => {
  const planned = { from:{ ...stop("A", "1"), scheduledDeparture:at(0) }, to:{ ...stop("B", "2"), scheduledArrival:at(10) } };
  assert.equal(journeyStatus(journey(leg("a", 0, 10, planned))).text, "Pünktlich");
  assert.equal(journeyStatus(journey(leg("a", 0, 10, { ...planned, realtime:false }))).text, "Nach Fahrplan");
  assert.equal(journeyStatus(journey(leg("a", 0, 10, { to:planned.to }))).text, "Nach Fahrplan");
  assert.equal(journeyStatus(journey(leg("a", 0, 10, { delay:3 }))).text, "Abfahrt +3 Min., Ankunft +3 Min.");
  assert.equal(journeyStatus(journey(leg("a", 0, 10), leg("b", 12, 30))).text, "Knapper Umstieg");
  assert.equal(journeyStatus(journey(leg("a", 0, 10, { cancelled:true }))).tone, "danger");
});
