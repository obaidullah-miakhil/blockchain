// web/lib/webauthn.ts — browser passkey helpers (Touch ID / Face ID / Windows Hello / Android)
import { bytesToHex, hexToBytes, keccak256, type Hex } from 'viem';

const P256_N = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
/** viem returns Uint8Array<ArrayBufferLike>; WebAuthn wants a plain ArrayBuffer-backed view */
const buf = (h: Hex) => new Uint8Array(hexToBytes(h)) as Uint8Array<ArrayBuffer>;
const pad32 = (n: bigint) => `0x${n.toString(16).padStart(64, '0')}` as Hex;

export type WebAuthnAuth = {
  r: Hex; s: Hex;
  challengeIndex: bigint; typeIndex: bigint;
  authenticatorData: Hex; clientDataJSON: string;
};

/** 91-byte SPKI from getPublicKey(): 26-byte header, 0x04, X(32), Y(32) */
export function spkiToXY(spki: Uint8Array) {
  if (spki.length !== 91 || spki[26] !== 0x04) throw new Error('Unexpected SPKI public key format');
  return { x: bytesToHex(spki.slice(27, 59)), y: bytesToHex(spki.slice(59, 91)) };
}

/** Browser returns ASN.1 DER; the contract wants raw 32-byte r, s with low-s (s <= n/2). */
export function derToRS(der: Uint8Array) {
  if (der[0] !== 0x30 || der[2] !== 0x02) throw new Error('Signature is not DER');
  const rLen = der[3];
  const r = der.slice(4, 4 + rLen);
  const sOff = 4 + rLen;
  if (der[sOff] !== 0x02) throw new Error('Bad DER s tag');
  const s = der.slice(sOff + 2, sOff + 2 + der[sOff + 1]);
  let sN = BigInt(bytesToHex(s));
  if (sN > P256_N / 2n) sN = P256_N - sN;
  return { r: pad32(BigInt(bytesToHex(r))), s: pad32(sN) };
}

export function buildAuth(authenticatorData: Uint8Array, clientDataJSON: string, signature: Uint8Array): WebAuthnAuth {
  const { r, s } = derToRS(signature);
  return {
    r, s,
    challengeIndex: BigInt(clientDataJSON.indexOf('"challenge":"')),
    typeIndex: BigInt(clientDataJSON.indexOf('"type":"webauthn.get"')),
    authenticatorData: bytesToHex(authenticatorData),
    clientDataJSON,
  };
}

/** 1) Enrol: creates a device-bound P-256 passkey and returns its public key for the vault. */
export async function enrollPasskey(label: string) {
  const cred = (await navigator.credentials.create({
    publicKey: {
      rp: { name: 'PactFlow PK', id: location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: label, displayName: label },
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }], // ES256 = secp256r1
      authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', userVerification: 'required' },
      attestation: 'none',
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error('Passkey creation cancelled');
  const spki = (cred.response as AuthenticatorAttestationResponse).getPublicKey();
  if (!spki) throw new Error('Browser did not expose the public key (update browser)');
  const { x, y } = spkiToXY(new Uint8Array(spki));
  const credentialId = bytesToHex(new Uint8Array(cred.rawId));
  return { credentialId, credentialIdHash: keccak256(credentialId), x, y };
}

/** 2) Sign: the 32-byte on-chain challenge becomes the WebAuthn challenge. */
export async function signChallenge(challenge: Hex, credentialId?: Hex): Promise<WebAuthnAuth> {
  const assertion = (await navigator.credentials.get({
    publicKey: {
      challenge: buf(challenge),
      rpId: location.hostname,
      userVerification: 'required',
      allowCredentials: credentialId ? [{ type: 'public-key', id: buf(credentialId) }] : [],
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;
  if (!assertion) throw new Error('Biometric prompt cancelled');
  const res = assertion.response as AuthenticatorAssertionResponse;
  return buildAuth(
    new Uint8Array(res.authenticatorData),
    new TextDecoder().decode(res.clientDataJSON),
    new Uint8Array(res.signature),
  );
}

/** JSON-safe form for POSTing to the relayer (bigint → string). */
export const serializeAuth = (a: WebAuthnAuth) => ({ ...a, challengeIndex: a.challengeIndex.toString(), typeIndex: a.typeIndex.toString() });
