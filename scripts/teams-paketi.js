// Microsoft Teams uygulama paketini (manifest.json + simgeler) zip olarak üretir.
// Kullanım: npm run teams-paketi -- <dış adres> <Entra uygulama kimliği>
//   örn.   npm run teams-paketi -- https://one.swise.com.tr 11111111-2222-3333-4444-555555555555
// Adres ve kimlik verilmezse PUBLIC_URL ve ENTRA_CLIENT_ID ortam değişkenleri kullanılır.
// Çıktı: teams/swise-one-teams.zip → Teams yönetim merkezinden şirket uygulama kataloğuna yüklenir.
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Uygulamanın Teams'teki kalıcı kimliği: güncellemelerde aynı kalmalı
const TEAMS_APP_ID = '1fb6db1e-a05b-4058-8c7a-b60498efa88c';
const root = path.join(__dirname, '..');

function buildManifest(publicUrl, clientId, version) {
  const url = new URL(publicUrl);
  if (url.protocol !== 'https:') throw new Error('Teams yalnızca https:// adresleriyle çalışır');
  const base = url.origin;
  return {
    $schema: 'https://developer.microsoft.com/json-schemas/teams/v1.28/MicrosoftTeams.schema.json',
    manifestVersion: '1.28',
    version,
    id: TEAMS_APP_ID,
    developer: {
      name: 'SWISE Teknoloji ve Danışmanlık',
      websiteUrl: base,
      privacyUrl: `${base}/gizlilik.html`,
      termsOfUseUrl: `${base}/kullanim-kosullari.html`,
    },
    name: { short: 'SWISE One', full: 'SWISE One – efor, teklif ve muhasebe' },
    description: {
      short: 'SWISE şirket içi uygulaması: efor, onaylar, teklifler ve raporlar.',
      full: 'SWISE One; efor ve aktivite takibi, masraf ve efor onayları, teklifler, müşteri raporları, bütçe ve muhasebe '
        + 'ekranlarını kanal sekmesi olarak Teams\'e getirir. Kişiler Microsoft hesaplarıyla otomatik giriş yapar ve '
        + 'her ekranı kendi yetkisiyle görür.',
    },
    icons: { color: 'color.png', outline: 'outline.png' },
    accentColor: '#062149',
    configurableTabs: [{
      configurationUrl: `${base}/?teams=ayar`,
      canUpdateConfiguration: true,
      scopes: ['team'],
      context: ['channelTab'],
    }],
    permissions: ['identity'],
    validDomains: [url.host],
    webApplicationInfo: { id: clientId, resource: `api://${url.host}/${clientId}` },
  };
}

// Sıkıştırmasız (store) zip: Teams paketi için yeterli, ek paket gerektirmez
function zip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, data] of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = zlib.crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8); local.writeUInt32LE(0, 10); local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18); local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8); central.writeUInt16LE(0, 10); central.writeUInt32LE(0, 12);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(data.length, 20); central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, nameBuf, data);
    centrals.push(central, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

function main() {
  const publicUrl = process.argv[2] || process.env.PUBLIC_URL;
  const clientId = process.argv[3] || process.env.ENTRA_CLIENT_ID;
  if (!publicUrl || !/^[0-9a-f-]{36}$/i.test(clientId || '')) {
    console.error('Kullanım: npm run teams-paketi -- <https://dış.adres> <Entra uygulama kimliği (GUID)>');
    process.exit(1);
  }
  const { version } = require('../package.json');
  const manifest = buildManifest(publicUrl, clientId, version);
  const out = path.join(root, 'teams', 'swise-one-teams.zip');
  fs.writeFileSync(out, zip([
    ['manifest.json', Buffer.from(JSON.stringify(manifest, null, 2))],
    ['color.png', fs.readFileSync(path.join(root, 'teams', 'color.png'))],
    ['outline.png', fs.readFileSync(path.join(root, 'teams', 'outline.png'))],
  ]));
  console.log(`Teams paketi hazır: ${out}`);
}

if (require.main === module) main();

module.exports = { buildManifest, zip, TEAMS_APP_ID };
