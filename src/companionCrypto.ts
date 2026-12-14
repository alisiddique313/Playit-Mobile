import { gcm } from "@noble/ciphers/aes.js";
import { fromByteArray, toByteArray } from "base64-js";
import * as Crypto from "expo-crypto";

function encode(bytes: Uint8Array): string {
  return fromByteArray(bytes).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function decode(value: string): Uint8Array {
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/");
  return toByteArray(base64 + "=".repeat((4 - (base64.length % 4)) % 4));
}

export function decodePairingKey(value: string): Uint8Array {
  const key = decode(value);
  if (key.length !== 32) throw new Error("Invalid pairing key.");
  return key;
}

export async function encryptPayload(key: Uint8Array, value: unknown) {
  const nonce = await Crypto.getRandomBytesAsync(12);
  const clear = new TextEncoder().encode(JSON.stringify(value));
  const ciphertext = gcm(key, nonce).encrypt(clear);
  return { nonce: encode(nonce), ciphertext: encode(ciphertext) };
}

export function decryptPayload<T>(key: Uint8Array, envelope: { nonce: string; ciphertext: string }): T {
  const clear = gcm(key, decode(envelope.nonce)).decrypt(decode(envelope.ciphertext));
  return JSON.parse(new TextDecoder().decode(clear)) as T;
}
