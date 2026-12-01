// Microsoft Teams: kanal sekmesi ayar sayfası ve Teams içinden Microsoft hesabıyla giriş.
// Teams sekmesi uygulamayı "?teams=1" ile, sekme eklenirken ayar sayfasını "?teams=ayar" ile açar.
import { $, main, api, esc, LOGO_HTML } from './core.js';

export const teamsMode = new URLSearchParams(location.search).get('teams');

// Kanal sekmesinde gösterilebilecek ekranlar; her kişi ekranı kendi yetkisiyle görür
const SCREENS = [
  ['efor', 'Aktivite Listesi', 'Ekibin efor kayıtları ve özetleri'],
  ['onaylar', 'Onaylar', 'Onay bekleyen efor ve masraflar'],
  ['teklifler', 'Teklifler', 'Teklif listesi ve durumları'],
  ['rapor', 'Raporlar', 'Müşteri efor raporu ve muhasebe raporu'],
  ['butce', 'Bütçe', 'Aylık plan / gerçekleşen / tahmin'],
  ['muhasebe', 'Muhasebe', 'Faturalar, cariler, nakit akışı'],
  ['masraflar', 'Masraflar', 'Masraf kayıtları'],
  ['musteriler', 'Müşteriler', 'Müşteri, şirket ve proje kartları'],
  ['ana-sayfa', 'Ana Sayfa', 'Kişisel gösterge: haftalık efor, eksik günler'],
];

let sdk = null;
function loadSdk() {
  if (sdk) return sdk;
  sdk = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/vendor/teams-js/MicrosoftTeams.min.js';
    // Teams dışında açılırsa kitaplık yanıt beklemeye devam eder; makul bir sürede vazgeçilir
    s.onload = async () => {
      const timeout = new Promise((_, no) => { setTimeout(() => no(new Error('Teams ile bağlantı kurulamadı')), 10e3); });
      try {
        await Promise.race([window.microsoftTeams.app.initialize(), timeout]);
        resolve(window.microsoftTeams);
      } catch (err) { reject(err); }
    };
    s.onerror = () => reject(new Error('Teams kitaplığı yüklenemedi'));
    document.head.appendChild(s);
  });
  return sdk;
}

function card(title, body) {
  $('#topbar').hidden = true;
  main.innerHTML = `<div class="auth card"><div class="auth-logo">${LOGO_HTML}</div><h2>${title}</h2>${body}</div>`;
}

// Teams kişinin Microsoft belirtecini verir; sunucu doğrulayıp oturum açar
export async function teamsSignIn() {
  card('SWISE One', '<p class="hint">Microsoft hesabınızla giriş yapılıyor…</p>');
  try {
    const teams = await loadSdk();
    const token = await teams.authentication.getAuthToken();
    await api('POST', '/api/auth/teams', { token });
    return true;
  } catch (err) {
    const message = typeof err === 'string' ? err : err.message || String(err);
    const consent = /consent|resourceRequiresConsent|invalid_grant/i.test(message);
    const outside = /parent window|bağlantı kurulamadı|initiali[sz]/i.test(message);
    card('Giriş yapılamadı', `<p class="hint">${esc(consent
      ? 'Uygulamanın Microsoft hesabınızı kullanması için onay gerekiyor. Şirketinizin Microsoft 365 yöneticisinin uygulamaya yönetici onayı vermesi gerekir.'
      : outside ? 'Bu adres yalnızca Microsoft Teams içinde çalışır.' : message)}</p>
      <a class="button" href="${esc(webUrl())}" target="_blank" rel="noopener">SWISE One'ı tarayıcıda aç ↗</a>`);
    return false;
  }
}

// Sekmedeki ekranın Teams dışındaki adresi
const webUrl = () => `${location.origin}/${location.hash || ''}`;

// Teams içinde: üst menü yerine ince bir şerit; tam özellikler (Excel/PDF indirme) için tarayıcıda açma bağlantısı
export function enterTeamsLayout() {
  document.body.classList.add('in-teams');
  let bar = $('#teamsBar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'teamsBar';
    bar.className = 'teams-bar';
    document.body.insertBefore(bar, main);
  }
  const update = () => { bar.innerHTML = `<a href="${esc(webUrl())}" target="_blank" rel="noopener">Tarayıcıda aç ↗</a>`; };
  update();
  window.addEventListener('hashchange', update);
}

// Kanal sekmesi eklenirken: hangi ekranın gösterileceği seçilir
export async function showTeamsConfig() {
  card('SWISE One sekmesi', `<p class="hint">Bu kanalda hangi ekran gösterilsin? Kanaldaki herkes ekranı kendi yetkisiyle görür.</p>
    <div class="screen-list">${SCREENS.map(([id, title, hint], i) => `<label class="screen-option">
      <input type="radio" name="screen" value="${id}" ${i === 0 ? 'checked' : ''}>
      <span><b>${esc(title)}</b><small>${esc(hint)}</small></span></label>`).join('')}</div>
    <div class="error" data-error></div>`);
  let teams;
  try { teams = await loadSdk(); } catch (err) {
    $('[data-error]').textContent = 'Bu sayfa yalnızca Teams içinde çalışır.';
    return;
  }
  const selected = () => SCREENS.find(([id]) => id === $('input[name=screen]:checked').value);
  teams.pages.config.registerOnSaveHandler(async (event) => {
    const [id, title] = selected();
    try {
      await teams.pages.config.setConfig({
        entityId: `swise-${id}`,
        suggestedDisplayName: `SWISE · ${title}`,
        contentUrl: `${location.origin}/?teams=1#/${id}`,
        websiteUrl: `${location.origin}/#/${id}`,
      });
      event.notifySuccess();
    } catch (err) { event.notifyFailure(String(err?.message || err)); }
  });
  teams.pages.config.setValidityState(true);
}

// Giriş doğrulandı ama oturum çerezi tarayıcıda tutulmadı (üçüncü taraf çerez engeli)
export function showTeamsCookieBlocked() {
  card('Oturum açılamadı', `<p class="hint">Microsoft hesabınız doğrulandı, ancak tarayıcınız Teams içindeki oturumu engelliyor.
    Teams masaüstü uygulamasını kullanın ya da SWISE One'ı tarayıcıda açın.</p>
    <a class="button" href="${esc(webUrl())}" target="_blank" rel="noopener">SWISE One'ı tarayıcıda aç ↗</a>`);
}
