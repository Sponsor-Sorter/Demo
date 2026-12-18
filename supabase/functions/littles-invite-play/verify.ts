// Google decrypts the signed token. Compare every claim to server expectations,
// including the install time supplied by the native Play Referrer client.
export const PACKAGE = 'com.meadowmarket.littles';
export const base64url = (value: Uint8Array) =>
  btoa(String.fromCharCode(...value)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
export type Proof = { challenge: string; installHash: string; installedAt: number; version: number; integrityToken: string };
type Claims = {
  requestDetails?: { requestPackageName?: string; timestampMillis?: string; nonce?: string };
  appIntegrity?: { appRecognitionVerdict?: string; packageName?: string; certificateSha256Digest?: string[]; versionCode?: string };
  deviceIntegrity?: { deviceRecognitionVerdict?: string[] };
  accountDetails?: { appLicensingVerdict?: string };
};
export function validInput(x: Proof, now: number) {
  return x && typeof x.challenge === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(x.challenge)
    && typeof x.installHash === 'string' && /^[0-9a-f]{64}$/.test(x.installHash)
    && x.version === 25 && Number.isSafeInteger(x.installedAt) && x.installedAt <= now && x.installedAt >= now - 15*86400000
    && typeof x.integrityToken === 'string' && x.integrityToken.length >= 64 && x.integrityToken.length <= 16384;
}
export async function nonce(x: Proof) {
  const message = ['littles-first-play-v1',x.challenge,x.installedAt,x.installHash,x.version].join('|');
  return base64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(message))));
}
export async function verified(x: Proof, decoded: Claims, releaseCertificate: string, now: number) {
  if (!validInput(x,now) || !/^[A-Za-z0-9_-]{43}$/.test(releaseCertificate)) return false;
  const req = decoded.requestDetails, app = decoded.appIntegrity, time = Number(req?.timestampMillis);
  return req?.requestPackageName === PACKAGE && Number.isSafeInteger(time)
    && time <= now + 5000 && time >= now - 120000 && req.nonce === await nonce(x)
    && app?.packageName === PACKAGE && app.appRecognitionVerdict === 'PLAY_RECOGNIZED'
    && app.versionCode === String(x.version) && Array.isArray(app.certificateSha256Digest)
    && app.certificateSha256Digest.includes(releaseCertificate)
    && decoded.accountDetails?.appLicensingVerdict === 'LICENSED'
    && Array.isArray(decoded.deviceIntegrity?.deviceRecognitionVerdict)
    && decoded.deviceIntegrity.deviceRecognitionVerdict.includes('MEETS_DEVICE_INTEGRITY');
}
