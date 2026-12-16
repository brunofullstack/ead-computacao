import { expect, it } from "vitest";
import { pixCode, pixKey } from "./pix";

/** CRC-16/CCITT-FALSE, which banks use to reject a mistyped code. */
function crc16(text: string) {
  let crc = 0xffff;
  for (const char of text) {
    crc ^= char.charCodeAt(0) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

it("has a valid Pix code for the project's key", () => {
  expect(pixCode).toContain(`0114${pixKey.replace(/\D/g, "")}`);
  expect(pixCode.slice(-4)).toBe(crc16(pixCode.slice(0, -4)));
});
