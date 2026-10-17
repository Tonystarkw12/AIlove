const API_ORIGIN = 'https://loveai.201014.xyz';

const els = {
  error: document.getElementById('error-box'),
  loginView: document.getElementById('login-view'),
  loadingView: document.getElementById('loading-view'),
  infoView: document.getElementById('info-view'),
  email: document.getElementById('email'),
  password: document.getElementById('password'),
  loginBtn: document.getElementById('login-btn'),
  refreshBtn: document.getElementById('refresh-btn'),
  logoutBtn: document.getElementById('logout-btn'),
};

function showError(msg) {
  els.error.textContent = msg;
  els.error.style.display = 'block';
}
function hideError() {
  els.error.style.display = 'none';
}
function show(view) {
  for (const v of [els.loginView, els.loadingView, els.infoView]) {
    v.style.display = 'none';
  }
  view.style.display = 'block';
  els.refreshBtn.style.display = view === els.infoView ? '' : 'none';
  els.logoutBtn.style.display = view === els.infoView ? '' : 'none';
}

async function apiFetch(path, token, options = {}) {
  const res = await fetch(API_ORIGIN + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  return res;
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function renderAvatar(profile) {
  const url = profile?.avatar_url;
  if (url) {
    const full = url.startsWith('http') ? url : API_ORIGIN + url;
    // fallback bound after render (MV3 CSP blocks inline onerror)
    return `<img class="avatar" src="${esc(full)}" alt="" />`;
  }
  return '<div class="avatar">🦞</div>';
}

function renderInfo(status, profile) {
  const s = status || {};
  const p = profile || {};
  const vip = s.vip_level && s.vip_level !== 'none' && s.vip_level !== 'normal'
    ? `<span class="vip-badge">${esc(String(s.vip_level).toUpperCase())}</span>` : '';
  const vipExpire = s.vip_expires_at
    ? new Date(s.vip_expires_at).toLocaleDateString('zh-CN') : null;
  const completeness = Math.min(100, Number(s.profile_completeness ?? 0));
  const genderText = { male: '男', female: '女' }[p.gender] || '未填写';

  els.infoView.innerHTML = `
    <div class="card">
      <div class="user-row">
        ${renderAvatar(p)}
        <div>
          <div class="user-name">${esc(s.nickname || p.nickname || '用户')}${vip}</div>
          <div class="user-email">${esc(p.email || '')}</div>
        </div>
      </div>
      <div class="stats">
        <div class="stat"><div class="num">${esc(s.points ?? 0)}</div><div class="label">积分</div></div>
        <div class="stat"><div class="num">Lv.${esc(s.level ?? 1)}</div><div class="label">等级</div></div>
        <div class="stat"><div class="num">${esc(s.pokeball_count ?? 0)}</div><div class="label">精灵球</div></div>
      </div>
      <div class="meta">
        <div>今日匹配 <b>${esc(s.daily_match_count ?? 0)}</b> 次 · 已匹配 <b>${esc(s.matched_count ?? 0)}</b> 人${vipExpire ? ` · VIP 至 <b>${esc(vipExpire)}</b>` : ''}</div>
        <div>性别 <b>${genderText}</b>${p.birth_date ? ` · 生日 <b>${esc(p.birth_date)}</b>` : ''}${p.occupation ? ` · 职业 <b>${esc(p.occupation)}</b>` : ''}</div>
        ${Array.isArray(p.tags) && p.tags.length ? `<div>标签 <b>${p.tags.map(esc).join(' · ')}</b></div>` : ''}
      </div>
      <div class="progress-wrap">
        <div class="progress-label"><span>资料完整度</span><span>${completeness}%</span></div>
        <div class="progress"><div style="width:${completeness}%"></div></div>
      </div>
      <div class="actions">
        <button id="open-web-btn" class="btn">打开网页版（自动登录）</button>
      </div>
    </div>`;
  document.getElementById('open-web-btn').addEventListener('click', openWeb);
  const avatarImg = els.infoView.querySelector('img.avatar');
  if (avatarImg) {
    avatarImg.addEventListener('error', () => {
      avatarImg.outerHTML = '<div class="avatar">🦞</div>';
    });
  }
}

async function openWeb() {
  await chrome.tabs.create({ url: `${API_ORIGIN}/` });
  window.close();
}

async function loadInfo() {
  const { token } = await chrome.storage.local.get('token');
  if (!token) { show(els.loginView); return; }
  show(els.loadingView);
  try {
    const [statusRes, profileRes] = await Promise.all([
      apiFetch('/api/users/me/status', token),
      apiFetch('/api/users/me/profile', token),
    ]);
    if (statusRes.status === 401 || profileRes.status === 401) {
      await clearSession();
      showError('登录已过期，请重新登录');
      show(els.loginView);
      return;
    }
    if (!statusRes.ok) throw new Error(`服务器错误 (${statusRes.status})`);
    const status = await statusRes.json();
    const profile = profileRes.ok ? await profileRes.json() : {};
    hideError();
    renderInfo(status, profile);
    show(els.infoView);
  } catch (e) {
    showError(e.message || '网络错误，请稍后重试');
    show(els.loginView);
  }
}

async function clearSession() {
  await chrome.storage.local.remove(['token', 'userData']);
}

async function login() {
  const email = els.email.value.trim();
  const password = els.password.value;
  if (!email || !password) { showError('请输入邮箱和密码'); return; }
  hideError();
  els.loginBtn.disabled = true;
  els.loginBtn.textContent = '登录中…';
  try {
    const res = await apiFetch('/api/auth/login', null, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.status === 401 || res.status === 400) {
      const body = await res.json().catch(() => ({}));
      throw new Error(body?.error?.message || '邮箱或密码错误');
    }
    if (!res.ok) throw new Error(`服务器错误 (${res.status})`);
    const data = await res.json();
    await chrome.storage.local.set({
      token: data.token,
      userData: { id: data.userId, email, nickname: data.nickname, points: 0, level: 1 },
    });
    els.password.value = '';
    await loadInfo();
  } catch (e) {
    showError(e.message || '登录失败');
  } finally {
    els.loginBtn.disabled = false;
    els.loginBtn.textContent = '登录';
  }
}

els.loginBtn.addEventListener('click', login);
els.password.addEventListener('keydown', (e) => { if (e.key === 'Enter') login(); });
els.refreshBtn.addEventListener('click', loadInfo);
els.logoutBtn.addEventListener('click', async () => {
  await clearSession();
  hideError();
  show(els.loginView);
});

loadInfo();
