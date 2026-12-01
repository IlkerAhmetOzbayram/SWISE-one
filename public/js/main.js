// Uygulama girişi: oturum kontrolü, yetkiye göre menü ve sayfa yönlendirme
import { state, can, $, api, esc, loadRefs } from './core.js';
import { showLogin, showSetup, showSetupCommand, showPasswordLink } from './pages/auth.js';
import { teamsMode, teamsSignIn, showTeamsConfig, enterTeamsLayout, showTeamsCookieBlocked } from './teams.js';
import { pageActivities } from './pages/activities.js';
import { pageExpenses } from './pages/expenses.js';
import { pageReport } from './pages/report.js';
import { pageCustomers } from './pages/customers.js';
import { pagePersonnel } from './pages/personnel.js';
import { pageRoles } from './pages/roles.js';
import { pageApprovals } from './pages/approvals.js';
import { pageSettings } from './pages/settings.js';
import { pageAudit } from './pages/audit.js';
import { pageHome } from './pages/home.js';
import { pageEffort } from './pages/effort.js';
import { pageBudget } from './pages/budget.js';
import { pageOffers } from './pages/offers.js';
import { pageAccounting } from './pages/accounting.js';

// perm: menüde görünme ve erişim koşulu; allow: parametreli erişim (örn. kişinin kendi personel kartı)
// group: 'yonetim' olanlar üst menüde "Yönetim" altında toplanır
const ROUTES = [
  { id: 'ana-sayfa', title: 'Ana Sayfa', render: pageHome },
  { id: 'aktiviteler', title: 'Aktivite Giriş', perm: () => can('activities.edit'), render: pageActivities },
  { id: 'efor', title: 'Aktivite Listesi', perm: () => can('activities.view'), render: pageEffort },
  { id: 'masraflar', title: 'Masraflar', perm: () => can('expenses.view'), render: pageExpenses },
  { id: 'teklifler', title: 'Teklifler', perm: () => can('offers.view'), render: pageOffers },
  { id: 'onaylar', title: 'Onaylar', perm: () => can('activities.approve') || can('expenses.approve') || can('offers.approve') || can('period.close') || can('period.reopen'), render: pageApprovals },
  { id: 'rapor', title: 'Raporlar', perm: () => can('reports.view') || can('effort_report.view'), render: pageReport },
  { id: 'muhasebe', title: 'Muhasebe', perm: () => can('accounting.view') || can('salary.view'), render: pageAccounting },
  { id: 'butce', title: 'Bütçe', perm: () => can('budget.view'), render: pageBudget },
  { id: 'musteriler', title: 'Müşteriler', group: 'yonetim', perm: () => can('customers.view'), render: pageCustomers },
  { id: 'personel', title: 'Personel ve kullanıcılar', group: 'yonetim', perm: () => can('personnel.view'), allow: (p) => Number(p) === state.user.id, render: pagePersonnel },
  { id: 'roller', title: 'Roller ve yetkiler', group: 'yonetim', perm: () => can('roles.edit'), render: pageRoles },
  { id: 'islem-kaydi', title: 'İşlem Kaydı', group: 'yonetim', perm: () => can('audit.view'), render: pageAudit },
  { id: 'ayarlar', title: 'Ayarlar', group: 'yonetim', render: pageSettings },
];

const permitted = (r, param) => !r.perm || r.perm() || (r.allow && r.allow(param));

// Üst menü: çalışma ekranları sırayla, yönetim ekranları "Yönetim" açılır menüsünde.
// Dar ekranda tamamı "Menü" düğmesiyle açılan panelde alt alta görünür.
function renderNav(current) {
  const visible = ROUTES.filter((r) => !r.perm || r.perm());
  const link = (r) => `<a href="#/${r.id}" class="${r.id === current.id ? 'active' : ''}">${r.title}</a>`;
  const admin = visible.filter((r) => r.group === 'yonetim');
  $('#nav').innerHTML = visible.filter((r) => r.group !== 'yonetim').map(link).join('')
    + (admin.length ? `<div class="nav-group${current.group === 'yonetim' ? ' active' : ''}">
        <button type="button" class="nav-group-btn" aria-haspopup="true" aria-expanded="false">Yönetim <span aria-hidden="true">▾</span></button>
        <div class="nav-menu">${admin.map(link).join('')}</div></div>` : '');
  const group = $('#nav .nav-group');
  if (group) {
    $('.nav-group-btn', group).onclick = (e) => {
      e.stopPropagation();
      const open = group.classList.toggle('open');
      e.currentTarget.setAttribute('aria-expanded', String(open));
    };
  }
  closeMenus();
}

function closeMenus() {
  $('#topbar').classList.remove('menu-open');
  $('#menuBtn').setAttribute('aria-expanded', 'false');
  const group = $('#nav .nav-group');
  if (group) { group.classList.remove('open'); $('.nav-group-btn', group).setAttribute('aria-expanded', 'false'); }
}

function route() {
  if (!state.user) return;
  // #/sayfa veya #/sayfa/parametre (örn. #/musteriler/3)
  const [id, param, sub] = location.hash.replace(/^#\/?/, '').split('/');
  const target = ROUTES.find((r) => r.id === id);
  const current = target && permitted(target, param) ? target : ROUTES[0];
  renderNav(current);
  document.title = `${current.title} · SWISE One`;
  current.render(current === target ? param : undefined, current === target ? sub : undefined);
}

let teamsTried = false;

async function boot() {
  // Davet / parola sıfırlama bağlantısı oturumdan bağımsız açılır
  const link = location.hash.match(/^#\/parola\/([A-Za-z0-9_-]+)$/);
  if (link) {
    state.user = null;
    return showPasswordLink(link[1], boot);
  }
  if (teamsMode === 'ayar') return showTeamsConfig();
  try {
    state.user = await api('GET', '/api/me');
  } catch {
    state.user = null;
    // Teams sekmesi: Microsoft hesabıyla otomatik giriş
    // Giriş bir kez denenir; çerez yine gelmezse (tarayıcı engeli) döngüye girilmez
    if (teamsMode && !teamsTried) {
      teamsTried = true;
      if (await teamsSignIn()) return boot();
      return;
    }
    if (teamsMode) return showTeamsCookieBlocked();
    const { needsSetup, webSetup } = await api('GET', '/api/setup');
    if (needsSetup) return webSetup ? showSetup(boot) : showSetupCommand();
    return showLogin(boot);
  }
  await loadRefs();
  $('#topbar').hidden = Boolean(teamsMode);
  if (teamsMode) enterTeamsLayout();
  // Yer kazanmak için rol yalnızca ipucunda gösterilir
  $('#meName').innerHTML = `<a href="#/personel/${state.user.id}" class="me-link" title="${esc(state.user.role_name || '')}">${esc(state.user.full_name)}</a>`;
  // Girişsiz geliştirme modunda çıkış anlamsız; uyarı gösterilir
  $('#logoutBtn').hidden = !!state.user.no_login;
  $('#devBanner').hidden = !state.user.no_login;
  route();
}

$('#menuBtn').onclick = (e) => {
  e.stopPropagation();
  const open = $('#topbar').classList.toggle('menu-open');
  e.currentTarget.setAttribute('aria-expanded', String(open));
};
document.addEventListener('click', (e) => { if (!e.target.closest('#nav')) closeMenus(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenus(); });
window.addEventListener('hashchange', () => (location.hash.startsWith('#/parola/') ? boot() : route()));
$('#logoutBtn').onclick = async () => {
  await api('POST', '/api/logout');
  state.user = null;
  location.hash = '';
  boot();
};
boot();
