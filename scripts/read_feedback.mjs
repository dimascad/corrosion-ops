#!/usr/bin/env node
/**
 * Local admin reader for Corrosion Ops Cloud Firestore feedback inbox
 * (project: corrosion-ops-feedback, database: feedback-db, collection: feedback).
 * Uses the signed-in Firebase CLI OAuth session locally; never logs credentials.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PROJECT_ID = "corrosion-ops-feedback";
const DATABASE_ID = "feedback-db";
const COLLECTION = "feedback";

function getFirebaseAccessToken() {
  const cfgPath = path.join(os.homedir(), ".config", "configstore", "firebase-tools.json");
  if (!fs.existsSync(cfgPath)) {
    throw new Error("Firebase CLI login config not found. Run: npx -y firebase-tools@latest login");
  }
  const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
  const tok = cfg?.tokens?.access_token;
  const exp = cfg?.tokens?.expires_at || 0;
  if (!tok) throw new Error("No access token in firebase-tools config.");
  if (Date.now() > exp - 30_000) {
    throw new Error("Firebase CLI access token expired — run: npx -y firebase-tools@latest projects:list --non-interactive to refresh.");
  }
  return tok;
}

function unwrapVal(v) {
  if (!v || typeof v !== "object") return null;
  if ("stringValue" in v) return v.stringValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("booleanValue" in v) return v.booleanValue;
  if ("timestampValue" in v) return v.timestampValue;
  if ("nullValue" in v) return null;
  return v;
}

async function main() {
  const token = getFirebaseAccessToken();
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/${COLLECTION}?pageSize=100`;
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Firestore read failed (${res.status}): ${body.slice(0, 300)}`);
  }
  const json = await res.json();
  const docs = (json.documents || []).map(d => {
    const id = d.name.split("/").pop();
    const out = { id };
    for (const [k, v] of Object.entries(d.fields || {})) out[k] = unwrapVal(v);
    return out;
  });

  docs.sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));

  if (process.argv.includes("--json")) {
    console.log(JSON.stringify(docs, null, 2));
    return;
  }

  console.log(`\n=== CORROSION OPS FIRESTORE FEEDBACK INBOX (${docs.length} entries) ===\n`);
  if (!docs.length) {
    console.log("No feedback entries in Firestore yet.");
    return;
  }
  for (const d of docs) {
    const stars = "★".repeat(d.rating || 0) + "☆".repeat(Math.max(0, 5 - (d.rating || 0)));
    console.log(`[${d.status || "new"}] ${d.section}  |  ${d.part}  |  ${stars} (${d.rating}/5)`);
    console.log(`  From: ${d.who}  |  Source: ${d.source}  |  Time: ${d.createdAt || d.clientTime}`);
    console.log(`  Note: ${d.msg}`);
    console.log(`  ID:   ${d.id}\n`);
  }
}

main().catch(err => {
  console.error("ERROR:", err.message);
  process.exit(1);
});
