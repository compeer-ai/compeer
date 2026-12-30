import { createUtility } from "@compeer-ai/framework";
import { Buffer } from "node:buffer";
import * as v from "valibot";

export const githubWebhookSignature = createUtility(
  v.object({
    payload: v.string(),
    signature: v.string(),
    secret: v.string(),
  }),
)(async function ({ payload, signature, secret }, { result }) {
  function isTimingSafeEqual(left: string, right: string): boolean {
    if (left.length !== right.length) {
      return false;
    }
    let difference = 0;
    for (let index = 0; index < left.length; index += 1) {
      difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
    }
    return difference === 0;
  }

  if (!signature.startsWith("sha256=")) {
    return result.ok(false);
  }
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const expected = `sha256=${Buffer.from(signed).toString("hex")}`;
  return result.ok(isTimingSafeEqual(expected, signature));
});
