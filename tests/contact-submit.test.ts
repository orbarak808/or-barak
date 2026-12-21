// Run: pnpm test:contact
// The contact form's server-side checks, against an in-memory lead store.
import { test } from "node:test";
import assert from "node:assert/strict";
import { submitLead, subjectSafe, type LeadStore } from "../src/lib/contact/submit.ts";
import type { ContactFormValues } from "../src/lib/contact/schema.ts";

const NOW = new Date("2026-12-21T12:00:00Z");

function memoryStore(existing: { email: string; at: Date }[] = []) {
  const leads = [...existing];
  const inserted: ContactFormValues[] = [];
  const notified: ContactFormValues[] = [];
  const logs: string[] = [];
  const store: LeadStore = {
    countByEmailSince: async (email, since) =>
      leads.filter((l) => l.email.toLowerCase() === email.toLowerCase() && l.at >= since).length,
    countSince: async (since) => leads.filter((l) => l.at >= since).length,
    insert: async (lead) => {
      inserted.push(lead);
      leads.push({ email: lead.email, at: NOW });
    },
    notify: async (lead) => {
      notified.push(lead);
    },
    log: (message, detail) => logs.push(message + (detail ? " " + JSON.stringify(detail) : "")),
    now: () => NOW
  };
  return { store, inserted, notified, logs };
}

const human = { honeypot: "", elapsedMs: 12000 };
const valid = { name: "  Dana Levi ", email: " dana@example.com ", description: "Hello there" };

test("valid submission is trimmed, stored and notified", async () => {
  const m = memoryStore();
  assert.deepEqual(await submitLead(valid, human, m.store), { ok: true });
  assert.deepEqual(m.inserted, [{ name: "Dana Levi", email: "dana@example.com", description: "Hello there" }]);
  assert.equal(m.notified.length, 1);
});

test("empty message is stored as null", async () => {
  const m = memoryStore();
  await submitLead({ ...valid, description: "   " }, human, m.store);
  assert.equal(m.inserted[0].description, null);
});

for (const [label, input] of [
  ["missing name", { ...valid, name: "   " }],
  ["bad email", { ...valid, email: "not-an-email" }],
  ["name over 100", { ...valid, name: "a".repeat(101) }],
  ["email over 200", { ...valid, email: "a".repeat(195) + "@x.com" }],
  ["message over 5000", { ...valid, description: "a".repeat(5001) }],
  ["wrong types", { name: 5, email: ["x"], description: {} }],
  ["not an object", "hello"]
] as const) {
  test(`invalid: ${label} is refused and nothing is stored`, async () => {
    const m = memoryStore();
    assert.deepEqual(await submitLead(input, human, m.store), { ok: false, error: "invalid" });
    assert.equal(m.inserted.length, 0);
  });
}

test("honeypot: answers success, stores and sends nothing", async () => {
  const m = memoryStore();
  assert.deepEqual(await submitLead(valid, { honeypot: "http://spam", elapsedMs: 12000 }, m.store), { ok: true });
  assert.equal(m.inserted.length, 0);
  assert.equal(m.notified.length, 0);
});

for (const elapsedMs of [0, 2999, undefined, "fast", -5]) {
  test(`too fast (${String(elapsedMs)}): answers success, stores nothing`, async () => {
    const m = memoryStore();
    assert.deepEqual(await submitLead(valid, { honeypot: "", elapsedMs }, m.store), { ok: true });
    assert.equal(m.inserted.length, 0);
  });
}

test("repeated email within 10 minutes is refused (case ignored)", async () => {
  const m = memoryStore([{ email: "DANA@example.com", at: new Date(NOW.getTime() - 9 * 60_000) }]);
  assert.deepEqual(await submitLead(valid, human, m.store), { ok: false, error: "busy" });
  assert.equal(m.inserted.length, 0);
});

test("same email after 10 minutes is accepted", async () => {
  const m = memoryStore([{ email: "dana@example.com", at: new Date(NOW.getTime() - 11 * 60_000) }]);
  assert.deepEqual(await submitLead(valid, human, m.store), { ok: true });
});

test("two submissions in a row: the second is refused", async () => {
  const m = memoryStore();
  assert.deepEqual(await submitLead(valid, human, m.store), { ok: true });
  assert.deepEqual(await submitLead(valid, human, m.store), { ok: false, error: "busy" });
  assert.equal(m.inserted.length, 1);
});

test("more than 20 leads in the last hour: refused", async () => {
  const recent = Array.from({ length: 20 }, (_, i) => ({ email: `p${i}@example.com`, at: new Date(NOW.getTime() - i * 60_000) }));
  const m = memoryStore(recent);
  assert.deepEqual(await submitLead(valid, human, m.store), { ok: false, error: "busy" });
});

test("19 leads in the last hour: accepted", async () => {
  const recent = Array.from({ length: 19 }, (_, i) => ({ email: `p${i}@example.com`, at: new Date(NOW.getTime() - i * 60_000) }));
  assert.deepEqual(await submitLead(valid, human, memoryStore(recent).store), { ok: true });
});

test("database failure: generic error, no detail and no message body in the logs", async () => {
  const m = memoryStore();
  m.store.insert = async () => {
    throw Object.assign(new Error('duplicate key value violates "leads_pkey"'), { code: "23505" });
  };
  const result = await submitLead({ ...valid, description: "SECRET BODY" }, human, m.store);
  assert.deepEqual(result, { ok: false, error: "failed" });
  assert.ok(!m.logs.join("\n").includes("SECRET BODY"));
});

test("notification failure still counts as sent", async () => {
  const m = memoryStore();
  m.store.notify = async () => {
    throw new Error("resend down");
  };
  assert.deepEqual(await submitLead(valid, human, m.store), { ok: true });
  assert.equal(m.inserted.length, 1);
});

test("email subject: line breaks removed from the name", () => {
  assert.equal(subjectSafe("Dana\r\nBcc: x@y.com"), "Dana Bcc: x@y.com");
  assert.equal(subjectSafe("A B\nC"), "A B C");
});
