/**
 * Minimal Open Location Code (Plus Code) encoder — same idea mobile gets from Google.
 * Encodes to ~14m precision (10 chars with +), e.g. C4GH+V37.
 */

const ALPHABET = "23456789CFGHJMPQRVWX";
const CODE_LENGTH = 10;

export function encodePlusCode(latitude: number, longitude: number): string {
  let lat = Math.min(90, Math.max(-90, latitude)) + 90;
  let lng = ((longitude + 180) % 360 + 360) % 360;
  // Stay off the north pole edge case used by the reference impl
  if (lat >= 180) lat = 180 - 1e-10;

  let code = "";
  let latRange = 180;
  let lngRange = 360;

  for (let i = 0; i < CODE_LENGTH; ) {
    if (i === 8) {
      code += "+";
      continue;
    }
    latRange /= 20;
    lngRange /= 20;
    const latDigit = Math.min(19, Math.floor(lat / latRange));
    const lngDigit = Math.min(19, Math.floor(lng / lngRange));
    code += ALPHABET[latDigit] + ALPHABET[lngDigit];
    lat -= latDigit * latRange;
    lng -= lngDigit * lngRange;
    i += 2;
  }
  return code;
}
