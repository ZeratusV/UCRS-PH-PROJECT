import test from "node:test";
import assert from "node:assert/strict";
import { cic, dti, groupFigures, MIN_GROUP, regulator } from "./external-sample.js";
import { consentStatus } from "./records.js";
import { AS_OF, consents, DEFAULT_SCENARIO, initialState, institutions, scenarios } from "./sample-data.js";

const addMonths = (iso, months) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + months, d)).toISOString().slice(0, 10);
};

test("every sample consent could have been approved by the sample date and lasts 18 months", () => {
  const latest = addMonths(AS_OF, 18);
  for (const c of consents) assert.ok(c.expires <= latest, `${c.msmeId} and ${c.institutionId} ends ${c.expires}, after ${latest}`);
});

test("the dispute walkthrough's consent is still active", () => {
  const { msmeId, institutionId } = scenarios.dispute;
  const consent = consents.find((c) => c.msmeId === msmeId && c.institutionId === institutionId);
  assert.equal(consentStatus(consent.expires, AS_OF), "Active");
});

test("each pair of sample accounts has an MSME, an institution and a consent between them", () => {
  assert.ok(scenarios[DEFAULT_SCENARIO]);
  for (const { msmeId, institutionId } of Object.values(scenarios)) {
    assert.ok(initialState.msmes.some((m) => m.id === msmeId));
    assert.ok(institutions[institutionId]);
    assert.ok(consents.some((c) => c.msmeId === msmeId && c.institutionId === institutionId));
  }
});

test("the rural bank finances exactly two MSMEs", () => {
  const funded = new Set(consents.filter((c) => c.institutionId === "dalisay").map((c) => c.msmeId));
  assert.deepEqual([...funded].sort(), ["rosa", "santos"]);
});

test("the cash MSME has one month of records, all still being verified and none counted as verified", () => {
  const own = initialState.records.filter((r) => r.msmeId === "rosa" && (r.kind === "income" || r.kind === "expense"));
  assert.ok(own.length > 0);
  assert.equal(new Set(own.map((r) => r.date.slice(0, 7))).size, 1);
  assert.ok(own.every((r) => r.verification === "Being verified" && r.verifier === "dalisay" && r.submissionId));
  assert.equal(initialState.submissions[0].status, "Being verified");
  assert.equal(initialState.msmes.find((m) => m.id === "rosa").score, null);
});

test("the regulator totals add up and small groups show no figures", () => {
  const total = regulator.msmes;
  assert.equal(regulator.scoreSpread.reduce((n, g) => n + g.count, 0), total);
  assert.equal(regulator.byIndustry.reduce((n, g) => n + g.msmes, 0), total);
  assert.equal(regulator.bySize.reduce((n, g) => n + g.msmes, 0), total);
  const small = regulator.byIndustry.find((g) => g.msmes < MIN_GROUP);
  assert.deepEqual(groupFigures(small), { ...small, average: null, pastDue: null });
  assert.equal(groupFigures(regulator.byIndustry[0]), regulator.byIndustry[0]);
});

test("the regulator figures hold no business names or registration numbers", () => {
  const text = JSON.stringify(regulator);
  for (const record of Object.values(dti)) {
    assert.ok(!text.includes(record.name) && !text.includes(record.number));
  }
  for (const m of initialState.msmes) assert.ok(!text.includes(m.name));
});

test("the sample DTI and CIC records only cover sample MSMEs", () => {
  const ids = new Set(initialState.msmes.map((m) => m.id));
  for (const id of [...Object.keys(dti), ...Object.keys(cic)]) assert.ok(ids.has(id));
});
