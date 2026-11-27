// Shared WebAuthn helpers — identical logic ships in web/lib/webauthn.ts
const P256_N = 0xFFFFFFFF00000000FFFFFFFFFFFFFFFFBCE6FAADA7179E84F3B9CAC2FC632551n;

export const toHex = (u8) => '0x' + Buffer.from(u8).toString('hex');
export const b64url = (u8) => Buffer.from(u8).toString('base64url');

/** SPKI (91 bytes, from response.getPublicKey()) → {x, y} */
export function spkiToXY(spki) {
  const u = new Uint8Array(spki);
  if (u.length !== 91 || u[26] !== 0x04) throw new Error('unexpected SPKI format');
  return { x: toHex(u.slice(27, 59)), y: toHex(u.slice(59, 91)) };
}

/** ASN.1 DER ECDSA signature → low-s {r, s} as 32-byte hex */
export function derToRS(der) {
  const u = new Uint8Array(der);
  if (u[0] !== 0x30) throw new Error('not DER');
  let o = 2;
  if (u[o] !== 0x02) throw new Error('bad r tag');
  const rLen = u[o + 1]; const r = u.slice(o + 2, o + 2 + rLen); o = o + 2 + rLen;
  if (u[o] !== 0x02) throw new Error('bad s tag');
  const sLen = u[o + 1]; const s = u.slice(o + 2, o + 2 + sLen);
  let rN = BigInt(toHex(r)), sN = BigInt(toHex(s));
  if (sN > P256_N / 2n) sN = P256_N - sN; // OpenZeppelin P256 rejects high-s
  const pad = (n) => '0x' + n.toString(16).padStart(64, '0');
  return { r: pad(rN), s: pad(sN) };
}

/** Build the WebAuthnAuth struct expected by OpenZeppelin WebAuthn.verify */
export function buildAuth({ authenticatorData, clientDataJSON, signature }) {
  const cdj = typeof clientDataJSON === 'string' ? clientDataJSON : new TextDecoder().decode(clientDataJSON);
  const { r, s } = derToRS(signature);
  return {
    r, s,
    challengeIndex: BigInt(cdj.indexOf('"challenge":"')),
    typeIndex: BigInt(cdj.indexOf('"type":"webauthn.get"')),
    authenticatorData: toHex(new Uint8Array(authenticatorData)),
    clientDataJSON: cdj,
  };
}

/** raw r||s (WebCrypto) → DER, to mimic what browsers return from navigator.credentials.get */
export function rawToDer(raw) {
  const enc = (b) => { let i = 0; while (i < b.length - 1 && b[i] === 0) i++; b = b.slice(i); if (b[0] & 0x80) b = Uint8Array.of(0, ...b); return Uint8Array.of(0x02, b.length, ...b); };
  const r = enc(raw.slice(0, 32)), s = enc(raw.slice(32));
  return Uint8Array.of(0x30, r.length + s.length, ...r, ...s);
}
