// Browser check for disruption handling, watching and offline fallback. Uses fixture data only.
// Usage: node scripts/journey-assist-qa.mjs [baseUrl] [screenshotDir]
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require("playwright-core")); }
const base = process.argv[2] ?? "http://localhost:3000";
const out = process.argv[3] ?? "work/journey-assist-qa";
await mkdir(out, { recursive:true });

const iso = minutes => new Date(Math.floor(Date.now() / 60_000) * 60_000 + minutes * 60_000).toISOString();
const stop = (name, minutes, track, delay = 0) => ({ id:`id-${name}`, name, lat:50, lon:11, arrival:iso(minutes + delay), departure:iso(minutes + delay), scheduledArrival:iso(minutes), scheduledDeparture:iso(minutes), track, scheduledTrack:track, cancelled:false });
const leg = (name, category, from, to, delay = 0) => ({ mode:"RAIL", category, name, tripId:name, from, to, stops:[from, to], points:[], startTime:from.departure, endTime:to.arrival, scheduledStartTime:from.scheduledDeparture, scheduledEndTime:to.scheduledArrival, durationSeconds:3600, realtime:true, cancelled:false, alerts:[], headsign:to.name });
function journey(secondTrack) {
  const legs = [
    leg("ICE 505", "fern", stop("Berlin Hbf", 30, "6"), stop("Nürnberg Hbf", 200, "8", 25), 25),
    leg("RE 1", "regional", stop("Nürnberg Hbf", 210, secondTrack), stop("München Hbf", 290, "19")),
  ];
  return { id:`fixture-${secondTrack}`, durationSeconds:260 * 60, transfers:1, startTime:legs[0].startTime, endTime:legs[1].endTime, scheduledStartTime:legs[0].scheduledStartTime, scheduledEndTime:legs[1].scheduledEndTime, legs, transitLegs:legs, realtime:true, realtimeStatus:"live", cancelled:false, warnings:[], source:"transitous", sourceLabel:"Testdaten", updatedAt:iso(0) };
}

const browser = await chromium.launch(process.env.EDGE_PATH ? { executablePath:process.env.EDGE_PATH } : {});
const results = [];
try {
  for (const [label, width, height] of [["phone", 390, 844], ["small-phone", 320, 640], ["tablet", 768, 1024], ["desktop", 1440, 900]]) {
    const context = await browser.newContext({ viewport:{ width, height }, serviceWorkers:"block", hasTouch:width < 1024 });
    const page = await context.newPage();
    const errors = [], requests = [];
    page.on("pageerror", error => errors.push(error.message));
    let mode = "ok", track = "12";
    await page.route(/^https:/, route => route.abort());
    await page.route("**/api/journeys", route => {
      requests.push(route.request().postDataJSON());
      return mode === "down" ? route.fulfill({ status:502, json:{ journeys:[], warnings:["down"] } }) : route.fulfill({ json:{ journeys:[journey(track)] } });
    });
    await page.goto(base, { waitUntil:"networkidle" });
    const openPlanner = async () => { if (width < 1024) await page.locator(".mobile-navigation button", { hasText:"Planen" }).click(); };
    await openPlanner();
    await page.locator(".plan-button").click();
    const box = page.locator(".journey-disruption-box");
    await box.waitFor();
    assert.match(await box.innerText(), /Anschluss an RE 1 wird voraussichtlich verpasst/);
    assert.match(await page.locator(".transfer-step").innerText(), /voraussichtlich verpasst/);

    await page.locator(".journey-watch button").click();
    await page.locator(".journey-watch small[role=status]", { hasText:"Zuletzt geprüft" }).waitFor();
    track = "3";
    await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
    await page.locator(".journey-watch li", { hasText:"Gleis 3" }).waitFor();
    await box.scrollIntoViewIfNeeded();
    await page.screenshot({ path:`${out}/${label}-disruption.png` });

    await box.locator("button").click();
    await page.waitForFunction(() => document.querySelector(".journey-disruption-box"));
    assert.equal(requests.at(-1).from.name, "Nürnberg Hbf", "new search starts at the broken transfer");
    assert.equal(requests.at(-1).to.name, "München Hbf");

    // Sources down after a reload: the stored timetable is offered and clearly labelled.
    mode = "down";
    await page.reload({ waitUntil:"networkidle" });
    await openPlanner();
    await page.locator(".planner-recent button", { hasText:"Gespeichertes Ergebnis" }).click();
    await page.locator(".journey-stored-note").waitFor();
    assert.equal(await page.locator(".journey-card .realtime-time__planned").count(), 0, "stored data shows no predictions");
    assert.equal(await page.locator(".journey-watch").count(), 0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert.ok(overflow <= 0, `${label} scrolls horizontally by ${overflow}px`);
    await page.screenshot({ path:`${out}/${label}-stored.png` });
    assert.deepEqual(errors, []);
    results.push(`${label} ${width}x${height} ok`);
    await context.close();
  }
} finally { await browser.close(); }
console.log(results.join("\n"));
