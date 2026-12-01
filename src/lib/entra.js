// Microsoft Entra ID erişim belirtecinin doğrulanması (Teams tek oturum açma).
// Teams, kişinin belirtecini bu uygulama için üretir; imza Microsoft'un yayımladığı anahtarlarla,
// kiracı (şirket), hedef (bu uygulama) ve süre kontrolleriyle doğrulanır. Ek paket gerekmez.
const crypto = require('crypto');
const config = require('../config');

const KEYS_TTL = 12 * 3600e3;
// Tanınmayan anahtar görülünce liste en sık bu aralıkla yenilenir (sahte isteklerle Microsoft'a yük bindirilmesin)
const REFRESH_MIN = 5 * 60e3;
let keyCache = { at: 0, keys: [], url: '' };

const b64json = (part) => JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));

// Microsoft'un imza anahtarları; bilinmeyen bir anahtar görülürse liste yenilenir
async function signingKey(kid, fetchImpl) {
  const url = `https://login.microsoftonline.com/${config.entra.tenantId}/discovery/v2.0/keys`;
  const fresh = keyCache.url === url && Date.now() - keyCache.at < KEYS_TTL;
  let key = fresh && keyCache.keys.find((k) => k.kid === kid);
  if (!key && (!fresh || Date.now() - keyCache.at >= REFRESH_MIN)) {
    const res = await fetchImpl(url);
    if (!res.ok) throw new Error(`Microsoft anahtarları alınamadı (${res.status})`);
    keyCache = { at: Date.now(), keys: (await res.json()).keys || [], url };
    key = keyCache.keys.find((k) => k.kid === kid);
  }
  if (!key) throw new Error('Belirteç tanınmayan bir anahtarla imzalanmış');
  return crypto.createPublicKey({ key: { kty: key.kty, n: key.n, e: key.e }, format: 'jwk' });
}

// Kabul edilen hedefler: uygulama kimliği ve "api://<alan adı>/<uygulama kimliği>"
function audiences() {
  const { clientId } = config.entra;
  const out = [clientId];
  if (config.publicUrl) out.push(`api://${new URL(config.publicUrl).host}/${clientId}`);
  return out;
}

// Geçerliyse belirteçteki kişi bilgisi, değilse hata
async function verifyAccessToken(token, { fetchImpl = fetch, now = Date.now() } = {}) {
  const { tenantId } = config.entra;
  const parts = String(token || '').split('.');
  if (parts.length !== 3) throw new Error('Belirteç biçimi geçersiz');
  const header = b64json(parts[0]);
  const claims = b64json(parts[1]);
  if (header.alg !== 'RS256') throw new Error('Desteklenmeyen imza türü');

  const key = await signingKey(header.kid, fetchImpl);
  const ok = crypto.verify('RSA-SHA256', Buffer.from(`${parts[0]}.${parts[1]}`), key, Buffer.from(parts[2], 'base64url'));
  if (!ok) throw new Error('Belirteç imzası geçersiz');

  const sec = Math.floor(now / 1000);
  const skew = 300;
  if (!claims.exp || claims.exp + skew < sec) throw new Error('Belirtecin süresi dolmuş');
  if (claims.nbf && claims.nbf - skew > sec) throw new Error('Belirteç henüz geçerli değil');
  if (claims.tid !== tenantId) throw new Error('Belirteç başka bir kuruluşa ait');
  const issuers = [`https://login.microsoftonline.com/${tenantId}/v2.0`, `https://sts.windows.net/${tenantId}/`];
  if (!issuers.includes(claims.iss)) throw new Error('Belirteci veren tanınmıyor');
  if (!audiences().includes(claims.aud)) throw new Error('Belirteç bu uygulama için üretilmemiş');
  if (!String(claims.scp || '').split(' ').includes('access_as_user')) throw new Error('Belirteçte gerekli izin yok');
  if (!claims.oid) throw new Error('Belirteçte kullanıcı kimliği yok');

  const email = String(claims.preferred_username || claims.upn || claims.email || claims.unique_name || '').toLowerCase();
  return { oid: claims.oid, email, name: claims.name || '' };
}

module.exports = { verifyAccessToken, audiences };
