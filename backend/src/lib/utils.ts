import { randomInt } from "node:crypto";

// Letters identical in Latin and Cyrillic
const SHARED_LETTERS = "ABCEHKMOPTXY";

export function generateDisplayId(): string {
  const l1 = SHARED_LETTERS[randomInt(SHARED_LETTERS.length)];
  const l2 = SHARED_LETTERS[randomInt(SHARED_LETTERS.length)];
  const digits = String(1000 + randomInt(9000));
  return l1 + l2 + digits;
}
