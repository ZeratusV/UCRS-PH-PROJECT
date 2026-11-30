import test from "node:test";
import assert from "node:assert/strict";
import { X509Certificate } from "node:crypto";
import pg from "pg";
import { connectionSettings } from "./db.js";
import { supabaseCa } from "./supabase-ca.js";

const supabase = "postgres://postgres.abc:p%40ss@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres";

test("options in the database address can't turn off certificate checks", () => {
  for (const options of ["", "?sslmode=require&supa=base-pooler.x", "?sslmode=disable", "?sslmode=no-verify", "?ssl=false", "?host=evil.example.com"]) {
    // pg's own client shows the settings it would really use.
    const client = new pg.Client(connectionSettings(supabase + options));
    assert.equal(client.ssl?.rejectUnauthorized, true, options);
    assert.deepEqual(client.ssl.ca, supabaseCa, options);
    assert.equal(client.ssl.checkServerIdentity, undefined, options);
    assert.equal(client.host, "aws-0-ap-southeast-1.pooler.supabase.com", options);
    assert.equal(client.password, "p@ss", options);
  }
});

test("only a database on this computer can skip encryption", () => {
  for (const host of ["localhost", "127.0.0.1"]) assert.equal(connectionSettings(`postgres://a:b@${host}:5432/c`).ssl, false);
  for (const host of ["localhost.example.com", "10.0.0.1"]) assert.ok(connectionSettings(`postgres://a:b@${host}:5432/c`).ssl, host);
});

test("both Supabase certificates are current root certificates", () => {
  assert.equal(supabaseCa.length, 2);
  for (const pem of supabaseCa) {
    const cert = new X509Certificate(pem);
    assert.ok(cert.ca && cert.verify(cert.publicKey));
    assert.ok(new Date(cert.validTo) > new Date());
  }
});
