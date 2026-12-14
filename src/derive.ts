import { argon2id } from "hash-wasm";
import { un64 } from "./crypto";
export async function derive(password: Uint8Array, salt: string) {
  try {
    const raw = await argon2id({
      password,
      salt: un64(salt),
      iterations: 3,
      parallelism: 4,
      memorySize: 65536,
      hashLength: 32,
      outputType: "binary",
    });
    const bytes = new Uint8Array(raw);
    raw.fill(0);
    try {
      return await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, [
        "encrypt",
        "decrypt",
      ]);
    } finally {
      bytes.fill(0);
    }
  } finally {
    password.fill(0);
  }
}
