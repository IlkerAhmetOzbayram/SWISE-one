// Microsoft Teams: belirteç doğrulama, Teams ile giriş, çerçeve başlıkları ve Teams paketi
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { startServer, client } = require('./helpers');
const config = require('../src/config');
const { buildManifest, zip } = require('../scripts/teams-paketi');

const TENANT = '0f0f0f0f-1111-2222-3333-444444444444';
const CLIENT = 'abcdabcd-1111-2222-3333-444444444444';
const HOST = 'one.swise.com.tr';
const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const other = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: 'jwk' }), kid: 'anahtar-1', use: 'sig' };

// Microsoft'un anahtar adresine giden istekler sahte anahtar listesiyle yanıtlanır
const realFetch = global.fetch;
let keyRequests = 0;
global.fetch = (url, ...rest) => {
  if (String(url).startsWith('https://login.microsoftonline.com/')) {
    keyRequests += 1;
    return Promise.resolve(new Response(JSON.stringify({ keys: [jwk] }), { headers: { 'content-type': 'application/json' } }));
  }
  return realFetch(url, ...rest);
};

const now = () => Math.floor(Date.now() / 1000);
function token(claims = {}, { key = privateKey, kid = 'anahtar-1' } = {}) {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const body = {
    aud: `api://${HOST}/${CLIENT}`, iss: `https://login.microsoftonline.com/${TENANT}/v2.0`, tid: TENANT,
    oid: 'oid-ece', preferred_username: 'Ece@Swise.com.tr', name: 'Ece Demir', scp: 'access_as_user',
    iat: now(), nbf: now(), exp: now() + 3600, ...claims,
  };
  const head = enc({ alg: 'RS256', typ: 'JWT', kid });
  const payload = enc(body);
  const sig = crypto.sign('RSA-SHA256', Buffer.from(`${head}.${payload}`), key).toString('base64url');
  return `${head}.${payload}.${sig}`;
}

let srv;
let admin;
const ids = {};
const saved = { entra: { ...config.entra }, publicUrl: config.publicUrl };
const enableTeams = () => Object.assign(config, { entra: { tenantId: TENANT, clientId: CLIENT }, publicUrl: `https://${HOST}` });
const disableTeams = () => Object.assign(config, { entra: { tenantId: '', clientId: '' } });

before(async () => {
  srv = await startServer();
  admin = client(srv.base);
  await admin('POST', '/api/setup', { full_name: 'Yönetici', username: 'admin', password: 'secret123' });
  ids.ece = (await admin('POST', '/api/users', { full_name: 'Ece Demir', username: 'ece', password: 'eceparola1', email: 'ece@swise.com.tr' })).data.id;
  ids.pasif = (await admin('POST', '/api/users', { full_name: 'Pasif', username: 'pasif', password: 'pasifparola', email: 'pasif@swise.com.tr' })).data.id;
  const p = (await admin('GET', `/api/personnel/${ids.pasif}`)).data;
  await admin('PUT', `/api/users/${ids.pasif}`, { ...p, active: false });
  enableTeams();
});

after(() => {
  Object.assign(config, saved);
  global.fetch = realFetch;
  return srv.close();
});

test('Teams kapalıyken uygulama hiçbir sitenin içinde gösterilemez; açıkken yalnızca Microsoft sayfalarında', async () => {
  disableTeams();
  let r = await realFetch(`${srv.base}/`);
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/);
  assert.doesNotMatch(r.headers.get('content-security-policy'), /connect-src/);
  assert.equal((await client(srv.base)('POST', '/api/auth/teams', { token: token() })).status, 404);
  assert.deepEqual((await client(srv.base)('GET', '/api/teams/status')).data, { enabled: false });

  enableTeams();
  r = await realFetch(`${srv.base}/`);
  assert.equal(r.headers.get('x-frame-options'), null);
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'self' https:\/\/teams\.microsoft\.com .*https:\/\/\*\.cloud\.microsoft/);
  assert.match(r.headers.get('content-security-policy'), /connect-src 'self' https:\/\/res\.cdn\.office\.net;/);
  assert.deepEqual((await client(srv.base)('GET', '/api/teams/status')).data, { enabled: true });
  assert.equal((await realFetch(`${srv.base}/vendor/teams-js/MicrosoftTeams.min.js`)).status, 200);
});

test('ilk Teams girişinde kişi e-postasıyla bulunur, Microsoft kimliği kaydedilir; oturum Teams çerezine uygun', async () => {
  const ece = client(srv.base);
  const r = await ece('POST', '/api/auth/teams', { token: token() });
  assert.equal(r.status, 200);
  const setCookie = r.headers.get('set-cookie');
  assert.match(setCookie, /SameSite=None/);
  assert.match(setCookie, /Secure/);
  assert.match(setCookie, /Partitioned/);
  assert.match(setCookie, /Max-Age=43200/);
  assert.equal((await ece('GET', '/api/me')).data.username, 'ece');

  const { one } = require('../src/db');
  assert.equal(one('SELECT ms_oid FROM users WHERE id = ?', ids.ece).ms_oid, 'oid-ece');
  const log = (await admin('GET', '/api/audit?entity=users')).data;
  const actions = (log.rows || log).map((a) => a.action);
  assert.ok(actions.includes('ms_link'));

  // Sonraki girişlerde e-posta değişse de Microsoft kimliğiyle tanınır
  const again = client(srv.base);
  assert.equal((await again('POST', '/api/auth/teams', { token: token({ preferred_username: 'ece.demir@swise.com.tr' }) })).status, 200);
  assert.equal((await again('GET', '/api/me')).data.username, 'ece');
});

test('hatalı belirteçler reddedilir', async () => {
  const bad = async (t) => (await client(srv.base)('POST', '/api/auth/teams', { token: t })).status;
  assert.equal(await bad(token({ tid: 'baska-kiraci', iss: 'https://login.microsoftonline.com/baska-kiraci/v2.0' })), 401);
  assert.equal(await bad(token({ aud: 'api://baska.site/xyz' })), 401);
  assert.equal(await bad(token({ exp: now() - 3600 })), 401);
  assert.equal(await bad(token({ scp: 'User.Read' })), 401);
  assert.equal(await bad(token({}, { key: other.privateKey })), 401);
  assert.equal(await bad('gecersiz'), 401);
  // Tanınmayan anahtar kimliği reddedilir; liste az önce alındığı için Microsoft'a yeniden sorulmaz
  const before = keyRequests;
  assert.equal(await bad(token({}, { kid: 'bilinmeyen' })), 401);
  assert.equal(keyRequests, before);
  // v1 biçimli belirteç (sts.windows.net) ve yalnızca uygulama kimliği hedefi kabul edilir
  assert.equal(await bad(token({ iss: `https://sts.windows.net/${TENANT}/`, aud: CLIENT, preferred_username: undefined, upn: 'ece@swise.com.tr' })), 200);
});

test('SWISE One’da olmayan ya da pasif kişi Teams ile giremez', async () => {
  const r = await client(srv.base)('POST', '/api/auth/teams', { token: token({ oid: 'oid-yabanci', preferred_username: 'yabanci@swise.com.tr' }) });
  assert.equal(r.status, 403);
  assert.match(r.data.error, /aktif bir kullanıcı değil/);
  const p = await client(srv.base)('POST', '/api/auth/teams', { token: token({ oid: 'oid-pasif', preferred_username: 'pasif@swise.com.tr' }) });
  assert.equal(p.status, 403);
});

test('Teams paketi: manifest alanları ve zip', () => {
  const m = buildManifest(`https://${HOST}/`, CLIENT, '0.1.0');
  assert.equal(m.manifestVersion, '1.28');
  assert.deepEqual(m.validDomains, [HOST]);
  assert.deepEqual(m.webApplicationInfo, { id: CLIENT, resource: `api://${HOST}/${CLIENT}` });
  assert.equal(m.configurableTabs[0].configurationUrl, `https://${HOST}/?teams=ayar`);
  assert.deepEqual(m.configurableTabs[0].context, ['channelTab']);
  assert.equal(m.developer.privacyUrl, `https://${HOST}/gizlilik.html`);
  assert.throws(() => buildManifest('http://localhost:3000', CLIENT, '0.1.0'), /https/);

  const z = zip([['a.txt', Buffer.from('merhaba')]]);
  assert.equal(z.readUInt32LE(0), 0x04034b50);
  assert.equal(z.readUInt32LE(z.length - 22), 0x06054b50);
  assert.ok(z.includes(Buffer.from('a.txt')));
});
