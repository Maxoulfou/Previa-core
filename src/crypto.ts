// PV2 is a fixed profile. Untrusted backups cannot select KDF work factors.
const enc = new TextEncoder();
export const MAX = 2097152;
export function b64(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 16384)
    s += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(s);
}
export function un64(text: string) {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
  if (b64(bytes) !== text) throw Error();
  return bytes;
}
export function parse(s: string) {
  if (s.length > MAX) throw Error();
  const [format, salt, iv, ct, ...rest] = s.split(".");
  if (
    format !== "PV2" ||
    rest.length ||
    salt.length !== 24 ||
    un64(salt).length !== 16 ||
    iv.length !== 16
  )
    throw Error();
  const cipher = un64(ct);
  if (cipher.length < 4112 || (cipher.length - 16) % 4096 !== 0) throw Error();
  return { salt, nonce: un64(iv), cipher };
}
function params(salt: string, iv: Uint8Array<ArrayBuffer>) {
  return {
    name: "AES-GCM",
    iv,
    additionalData: enc.encode(
      "Previa/v2/argon2id-65536-3-4/aes256gcm/" + salt,
    ),
    tagLength: 128,
  };
}
export async function seal(key: CryptoKey, salt: string, data: unknown) {
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const raw = enc.encode(JSON.stringify({ v: 2, data }));
  const buf = new Uint8Array(4096 * Math.ceil((raw.length + 4) / 4096));
  new DataView(buf.buffer).setUint32(0, raw.length);
  buf.set(raw, 4);
  raw.fill(0);
  try {
    const cipher = await crypto.subtle.encrypt(params(salt, nonce), key, buf);
    const result = ["PV2", salt, b64(nonce), b64(new Uint8Array(cipher))].join(
      ".",
    );
    if (result.length > MAX) throw Error();
    return result;
  } finally {
    buf.fill(0);
  }
}
export async function open(key: CryptoKey, packet: string) {
  const { salt, nonce, cipher } = parse(packet);
  const data = new Uint8Array(
    await crypto.subtle.decrypt(params(salt, nonce), key, cipher),
  );
  try {
    const size = new DataView(data.buffer).getUint32(0);
    if (size > data.length - 4) throw Error();
    const doc = JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(
        data.subarray(4, 4 + size),
      ),
    );
    if (doc.v !== 2) throw Error();
    return doc.data;
  } finally {
    data.fill(0);
  }
}
