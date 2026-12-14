import test from "node:test";
import assert from "node:assert/strict";
import { derive } from "../src/derive";
import { b64, seal, open, parse } from "../src/crypto";
import { demo } from "../src/model";
test("Argon2id, WebCrypto, roundtrip, wrong key, tamper", async () => {
  const pw = crypto.getRandomValues(new Uint8Array(26)),
    salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  const t = Date.now(),
    k = await derive(pw.slice(), salt);
  console.log("Argon2id, ms (Node)", Date.now() - t);
  assert.equal(k.extractable, false);
  await assert.rejects(crypto.subtle.exportKey("raw", k));
  const a = await seal(k, salt, demo()),
    b = await seal(k, salt, demo());
  assert.notDeepEqual(parse(a).nonce, parse(b).nonce);
  assert(!a.includes("Camille"));
  assert.deepEqual(await open(await derive(pw, salt), a), demo());
  assert(pw.every((c) => c === 0));
  await assert.rejects(
    open(await derive(crypto.getRandomValues(new Uint8Array(26)), salt), a),
  );
  for (const pos of [4, 30, 90])
    await assert.rejects(
      open(
        k,
        a.slice(0, pos) + (a[pos] === "X" ? "A" : "X") + a.slice(pos + 1),
      ),
    );
});
