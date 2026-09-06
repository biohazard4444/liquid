import { randomInt } from "node:crypto";
import { DISPLAY_ID_MIN, DISPLAY_ID_RANGE } from "../config/constants.js";

// Letters identical in Latin and Cyrillic
const SHARED_LETTERS = "ABCEHKMOPTXY";

export function generateDisplayId(): string {
  const l1 = SHARED_LETTERS[randomInt(SHARED_LETTERS.length)];
  const l2 = SHARED_LETTERS[randomInt(SHARED_LETTERS.length)];
  const digits = String(DISPLAY_ID_MIN + randomInt(DISPLAY_ID_RANGE));
  return l1 + l2 + digits;
}
