#!/usr/bin/env node
/**
 * Watcher helper for Corrosion Ops Cloud Firestore feedback inbox.
 * Prints ONLY newly-arrived feedback IDs not yet recorded in .feedback_seen.json.
 * Pass --ack to mark current entries as seen.
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SEEN_PATH = path.join(ROOT, ".feedback_seen.json");
const READER = path.join(ROOT, "scripts", "read_feedback.mjs");

const raw = execFileSync(process.execPath, [READER, "--json"], { encoding: "utf8" });
const docs = JSON.parse(raw);
const seen = fs.existsSync(SEEN_PATH) ? new Set(JSON.parse(fs.readFileSync(SEEN_PATH, "utf8"))) : new Set();
const fresh = docs.filter(d => !seen.has(d.id));

if (process.argv.includes("--ack")) {
  fs.writeFileSync(SEEN_PATH, JSON.stringify(docs.map(d => d.id), null, 2));
  console.log(`Marked ${docs.length} feedback entries as seen.`);
  process.exit(0);
}

if (!fresh.length) {
  console.log("NO_NEW_FEEDBACK");
  process.exit(0);
}

console.log(`NEW_FEEDBACK_COUNT=${fresh.length}`);
for (const d of fresh) {
  console.log(`- [${d.id}] ${d.section} | ${d.part} (${d.rating}/5) from ${d.who}: ${d.msg}`);
}
