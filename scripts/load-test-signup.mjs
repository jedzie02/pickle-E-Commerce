#!/usr/bin/env node
/**
 * Zero-dependency burst load test for Supabase Auth sign-up.
 * Usage: node scripts/load-test-signup.mjs --concurrency=100
 */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIdx = line.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function parseArgs() {
  let concurrency = 100;
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith("--concurrency=")) {
      const n = Number(arg.split("=")[1]);
      if (Number.isInteger(n) && n > 0 && n <= 1000) {
        concurrency = n;
      }
    }
  }
  return { concurrency };
}

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return sorted[idx];
}

async function cleanupSyntheticUsers(supabaseUrl, serviceRoleKey) {
  let deleted = 0;
  let page = 1;
  const perPage = 200;

  while (true) {
    const res = await fetch(
      `${supabaseUrl}/auth/v1/admin/users?page=${page}&per_page=${perPage}`,
      {
        headers: {
          apikey: serviceRoleKey,
          Authorization: `Bearer ${serviceRoleKey}`,
        },
      }
    );

    if (!res.ok) {
      console.warn(`Cleanup list users failed: HTTP ${res.status}`);
      break;
    }

    const body = await res.json();
    const users = Array.isArray(body?.users) ? body.users : [];
    const targets = users.filter(
      (u) => typeof u?.email === "string" && u.email.endsWith("@loadtest.local")
    );

    await Promise.allSettled(
      targets.map(async (u) => {
        const delRes = await fetch(`${supabaseUrl}/auth/v1/admin/users/${u.id}`, {
          method: "DELETE",
          headers: {
            apikey: serviceRoleKey,
            Authorization: `Bearer ${serviceRoleKey}`,
          },
        });
        if (delRes.ok) deleted += 1;
      })
    );

    if (users.length < perPage) break;
    page += 1;
  }

  return deleted;
}

async function main() {
  loadEnvLocal();
  const { concurrency } = parseArgs();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !anonKey) {
    console.error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
    process.exit(1);
  }

  const runTag = crypto.randomUUID().slice(0, 8);
  console.log(
    `Firing ${concurrency} concurrent sign-up requests to ${supabaseUrl}/auth/v1/signup...`
  );

  const tasks = Array.from({ length: concurrency }, (_, i) => async () => {
    const email = `burst-${runTag}-${i}-${crypto.randomUUID().slice(0, 6)}@loadtest.local`;
    const started = performance.now();
    try {
      const res = await fetch(`${supabaseUrl}/auth/v1/signup`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: anonKey,
        },
        body: JSON.stringify({
          email,
          password: "LoadTest!Password123",
          data: { full_name: `Load Test User ${i}` },
        }),
      });
      const elapsedMs = performance.now() - started;
      return { status: res.status, elapsedMs, ok: res.ok };
    } catch (err) {
      const elapsedMs = performance.now() - started;
      return {
        status: 0,
        elapsedMs,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  });

  let results = [];
  try {
    const settled = await Promise.allSettled(tasks.map((fn) => fn()));
    results = settled.map((item) =>
      item.status === "fulfilled"
        ? item.value
        : { status: 0, elapsedMs: 0, ok: false, error: String(item.reason) }
    );
  } finally {
    if (serviceRoleKey) {
      const deleted = await cleanupSyntheticUsers(supabaseUrl, serviceRoleKey);
      console.log(`Cleaned up ${deleted} synthetic @loadtest.local user(s).`);
    } else {
      console.warn(
        "SUPABASE_SERVICE_ROLE_KEY not set; skipped cleanup of @loadtest.local users."
      );
    }
  }

  const buckets = {
    "2xx": 0,
    "429 Rate Limited": 0,
    "4xx (other)": 0,
    "5xx": 0,
    "Network Error": 0,
  };

  for (const r of results) {
    if (r.status >= 200 && r.status < 300) buckets["2xx"] += 1;
    else if (r.status === 429) buckets["429 Rate Limited"] += 1;
    else if (r.status >= 400 && r.status < 500) buckets["4xx (other)"] += 1;
    else if (r.status >= 500) buckets["5xx"] += 1;
    else buckets["Network Error"] += 1;
  }

  const latencies = results.map((r) => r.elapsedMs).sort((a, b) => a - b);
  const summary = {
    ...buckets,
    "min (ms)": Number((latencies[0] ?? 0).toFixed(1)),
    "p50 (ms)": Number(percentile(latencies, 50).toFixed(1)),
    "p95 (ms)": Number(percentile(latencies, 95).toFixed(1)),
    "max (ms)": Number((latencies[latencies.length - 1] ?? 0).toFixed(1)),
  };

  console.table([summary]);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
