// © SCOUT SYSTEM — cubsbadge / api/proxy.js 資安修復配套測試
// ============================================================
// test/proxy-whitelist.test.mjs — /api/proxy 公開 action 白名單迴歸測試
//
// 背景（2026-12-05 實測資料外洩）：
//   GET https://cubsbadge.vercel.app/api/proxy?action=load&troopId=0042
//   → success:true，回傳全體成員姓名／YMIS／小隊＋活動履歷＋進度；
//   但同一條 proxy 的 getLoginMode 有閘。根因：proxy 用黑名單
//   （SENSITIVE_ACTIONS）擋匿名請求，load／getConfig 唔在黑名單內，
//   proxy 於是代匿名請求注入 server-side apikey。
//
// 修法：改成白名單制 —— PUBLIC_ACTIONS 以外嘅 action 一定要有 token。
// 本檔以「真 api/proxy.js + 真 apps-script/Code.gs（記憶體 Sheet mock）」
// 覆蓋 8 條必須保住的行為（見 docs/CHANGE_LOG_proxy_whitelist.md）。
//
// 唔會發任何真實網絡請求：global.fetch 被換成「把請求餵落本地 GAS mock」，
// 所以測試入面嘅成員全部係假資料。
//
// 執行：node --test test/proxy-whitelist.test.mjs
// ============================================================
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { buildBackend, sha256Hex, USERS_HEADER } from './mock-gas.mjs';

const require = createRequire(import.meta.url);

const BACKEND_URL = 'https://script.google.com/macros/s/AKfycbWHITELISTTEST/exec';
const APIKEY = 'sc_whitelist_test_key';
const MEMBER = { ymis: '0000000001', name: '陳小明', pwd: 'pw1234', email: 'cub@example.org' };
const LEADER = { ymis: 'L0001', name: '李領袖', pwd: 'pw1234', email: 'leader@example.org' };

// ---------- 測試環境：真 Code.gs + 假 Sheet ----------
function seedUser(b, o) {
  const row = new Array(USERS_HEADER.length).fill('');
  row[0] = o.ymis; row[1] = o.name; row[2] = o.email || ''; row[3] = o.role || 'member';
  row[4] = sha256Hex(o.pwd); row[11] = 'active'; row[15] = false;   // force_change_password=false
  b.__ss.sheets.Users.rows.push(row);
}

function makeBackend() {
  const b = buildBackend();
  seedUser(b, { ...MEMBER, role: 'member' });
  seedUser(b, { ...LEADER, role: 'branch_leader' });
  b.__ss.sheets['成員名單'].rows.push([MEMBER.ymis, MEMBER.name, '2026-01-01', 'A', 'x', '紅隊']);
  b.__ss.sheets['成員名單'].rows.push([LEADER.ymis, LEADER.name, '2026-01-01', 'A', 'x', '']);
  // 活動履歷＝敏感資料（PII）；匿名 load 唔可以回傳
  b.__ss.sheets['活動履歷'].rows.push(['r1', 'activity', MEMBER.ymis, MEMBER.name, '2026-03-01',
    '露營 CAMP', '成員', '8', '', 'detail', LEADER.ymis, '2026-03-02']);
  // 進度
  b.__ss.sheets['進度追蹤'].rows.push([MEMBER.ymis, 'A01', '2026-02-01', '2026-02-01', LEADER.ymis, '備註']);
  b.PropertiesService.getScriptProperties().setProperty('API_KEY', APIKEY);
  return b;
}

function setEnv({ withKey = true } = {}) {
  for (const k of Object.keys(process.env)) {
    if (/^TROOP_|^SUPER_KEY$/.test(k)) delete process.env[k];
  }
  process.env.TROOP_0082_BACKEND = BACKEND_URL;
  if (withKey) process.env.TROOP_0082_APIKEY = APIKEY;
}

// ---------- 假 req/res + 本地上游接駁 ----------
function mockRes() {
  return {
    statusCode: 200, headers: {}, body: null, ended: false,
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    status(c) { this.statusCode = c; return this; },
    json(d) { this.body = d; this.ended = true; return this; },
    end(s) { if (s && !this.body) { try { this.body = JSON.parse(s); } catch (e) { this.body = s; } } this.ended = true; return this; }
  };
}

const realFetch = global.fetch;
/** 把 proxy 的出站 fetch 直接餵落真 Code.gs（doGet／doPost），記錄有冇打過上游。 */
function wireUpstream(b) {
  const calls = [];
  global.fetch = async (url, opts = {}) => {
    const method = (opts.method || 'GET').toUpperCase();
    calls.push({ url: String(url), method, body: opts.body ? String(opts.body) : null });
    const u = new URL(String(url));
    const params = Object.fromEntries(u.searchParams.entries());
    const out = method === 'GET'
      ? b.doGet({ parameter: params })
      : b.doPost({ postData: { contents: String(opts.body || '{}') }, parameter: params });
    const text = out.getContent();
    return { ok: true, status: 200, text: async () => text, json: async () => JSON.parse(text) };
  };
  return calls;
}
function restoreFetch() { global.fetch = realFetch; }

function proxyHandler() {
  delete require.cache[require.resolve('../api/proxy.js')];
  for (const m of ['../api/_lib/registry.js', '../api/_lib/scoutAdmin.js']) {
    delete require.cache[require.resolve(m)];
  }
  return require('../api/proxy.js');
}

async function call({ method = 'GET', query = {}, body = undefined } = {}) {
  const handler = proxyHandler();
  const res = mockRes();
  const req = { method, query: { ...query }, body, headers: { host: 'cubsbadge.vercel.app' } };
  await handler(req, res);
  return res;
}

/** 直接向真 Code.gs 拿一個有效 token（等同用戶正常登入後拿到嘅 token）。 */
function issueToken(b, login_id, password) {
  const out = JSON.parse(b.doPost({
    postData: { contents: JSON.stringify({ action: 'login', login_id, password }) },
    parameter: {}
  }).getContent());
  assert.equal(out.success, true, '測試前置：後端登入要成功：' + JSON.stringify(out));
  assert.ok(out.token, '測試前置：後端要發 token');
  return out.token;
}

const PII = /陳小明|李領袖|露營 CAMP|cub@example\.org|leader@example\.org|0000000001/;

// ============================================================
// 6／7／8：匿名必須 401，而且完全唔可以碰到上游（更唔可以借到 server key）
// ============================================================
test('6. 匿名 action=load → HTTP 401，零成員資料', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  const calls = wireUpstream(b);
  try {
    for (const method of ['GET', 'POST']) {
      const res = method === 'GET'
        ? await call({ method: 'GET', query: { action: 'load', troopId: '0082' } })
        : await call({ method: 'POST', body: { action: 'load', troopId: '0082' } });
      assert.equal(res.statusCode, 401, `${method} 匿名 load 必須 401，實際 ${res.statusCode}`);
      assert.equal(res.body.code, 'no_credentials');
      assert.equal(res.body.success, false);
      assert.ok(!res.body.members && !res.body.logs && !res.body.progress && !res.body.me,
        'HTTP 401 回應唔可以帶任何資料欄位');
      assert.doesNotMatch(JSON.stringify(res.body), PII, '401 回應唔可以出現任何成員資料');
    }
    assert.equal(calls.length, 0, '匿名 load 唔應該打上游（否則等於代注入 apikey）');
  } finally { restoreFetch(); }
});

test('7. 匿名 action=getConfig → HTTP 401', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  const calls = wireUpstream(b);
  try {
    for (const method of ['GET', 'POST']) {
      const res = method === 'GET'
        ? await call({ method: 'GET', query: { action: 'getConfig', troopId: '0082' } })
        : await call({ method: 'POST', body: { action: 'getConfig', troopId: '0082' } });
      assert.equal(res.statusCode, 401, `${method} 匿名 getConfig 必須 401`);
      assert.equal(res.body.code, 'no_credentials');
      assert.ok(!res.body.config, '唔可以回傳任何設定內容');
    }
    assert.equal(calls.length, 0, '匿名 getConfig 唔應該打上游');
  } finally { restoreFetch(); }
});

test('8. 匿名 action=getAllUsers → HTTP 401', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  const calls = wireUpstream(b);
  try {
    const res = await call({ method: 'POST', body: { action: 'getAllUsers', troopId: '0082' } });
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.code, 'no_credentials');
    assert.ok(!res.body.users, '唔可以回傳用戶清單');
    assert.doesNotMatch(JSON.stringify(res.body), PII);
    assert.equal(calls.length, 0, '匿名 getAllUsers 唔應該打上游');
  } finally { restoreFetch(); }
});

// 白名單制的本質：白名單以外「任何」action 都一樣 401（唔靠逐個記黑名單）
test('6b. 白名單以外嘅其他資料 action 一樣 401（白名單制，非黑名單）', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  const calls = wireUpstream(b);
  try {
    for (const action of ['getMembers', 'getOtherBadges', 'getLogRecords', 'getPendingRequests',
      'getApplications', 'getLinkState', 'getAuditLog', 'exportAll', 'save', 'upsertUser']) {
      const res = await call({ method: 'POST', body: { action, troopId: '0082' } });
      assert.equal(res.statusCode, 401, `匿名 ${action} 必須 401，實際 ${res.statusCode}`);
      assert.equal(res.body.code, 'no_credentials', `匿名 ${action} 錯誤碼`);
    }
    assert.equal(calls.length, 0, '全部匿名請求都唔應該打上游');
  } finally { restoreFetch(); }
});

test('6c. 未設 TROOP_<id>_APIKEY 都一樣擋匿名 load（唔靠 key 有冇設定）', async () => {
  setEnv({ withKey: false });
  const b = makeBackend();
  const calls = wireUpstream(b);
  try {
    const res = await call({ method: 'GET', query: { action: 'load', troopId: '0082' } });
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.code, 'no_credentials');
    assert.doesNotMatch(JSON.stringify(res.body), PII);
    assert.equal(calls.length, 0);
  } finally { restoreFetch(); }
});

// ============================================================
// 1：已登入用戶（30 日內 session）→ 帶 token 嘅 load 照常，me 不為 null
// ============================================================
test('1. 已登入用戶（checkSavedSession → action:load 帶 token）→ 正常回傳，me 不為 null', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  const token = issueToken(b, MEMBER.ymis, MEMBER.pwd);

  // 模擬 localStorage 'cubbadge_session_v2'（30 日內、含真 token）
  const saved = JSON.parse(JSON.stringify({
    troopId: '0082', troopName: '第0082旅', troopConnected: true, token,
    user: { ymis: MEMBER.ymis, name: MEMBER.name, role: 'member' },
    savedAt: Date.now() - 5 * 24 * 3600 * 1000
  }));
  assert.ok(Date.now() - saved.savedAt < 30 * 24 * 3600 * 1000, '測試前置：session 未過期');

  const calls = wireUpstream(b);
  try {
    // 前端 loadItemsAndProgress() 用 GET + token
    const res = await call({ method: 'GET', query: { action: 'load', troopId: '0082', token: saved.token } });
    assert.equal(res.statusCode, 200, JSON.stringify(res.body).slice(0, 200));
    assert.equal(res.body.success, true);
    assert.ok(res.body.me, 'me 唔可以係 null');
    assert.equal(res.body.me.ymis, MEMBER.ymis);
    assert.equal(res.body.me.role, 'member');
    assert.ok(Array.isArray(res.body.members) && res.body.members.length >= 2, '要回傳成員名單');
    assert.ok(calls[0].url.includes('apikey='), '登入後由 proxy 注入 server key（唔會回前端）');
    assert.ok(!JSON.stringify(res.body).includes(APIKEY), 'apikey 永遠唔可以回前端');
  } finally { restoreFetch(); }
});

test('1b. 團員只見到自己嘅活動履歷（帶 token 嘅 load 唔會變成全團視角）', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  const token = issueToken(b, MEMBER.ymis, MEMBER.pwd);
  wireUpstream(b);
  try {
    const res = await call({ method: 'GET', query: { action: 'load', troopId: '0082', token } });
    assert.equal(res.body.success, true);
    const logs = res.body.logs || [];
    assert.ok(logs.every((l) => l.ymis === MEMBER.ymis), '團員唔應該見到其他人嘅履歷');
  } finally { restoreFetch(); }
});

// ============================================================
// 2：登入（無 token）→ 取得 token
// ============================================================
test('2. action=login（無 token）→ 成功取得 token', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  const calls = wireUpstream(b);
  try {
    const res = await call({ method: 'POST', body: { action: 'login', troopId: '0082', login_id: MEMBER.ymis, password: MEMBER.pwd } });
    assert.equal(res.statusCode, 200, JSON.stringify(res.body).slice(0, 200));
    assert.equal(res.body.success, true);
    assert.ok(res.body.token, 'login 要回 token');
    assert.equal(res.body.user.ymis, MEMBER.ymis);
    assert.equal(calls.length, 1, 'login 要照樣打上游');
    // 拿到嘅 token 之後真係用得
    const r2 = await call({ method: 'GET', query: { action: 'load', troopId: '0082', token: res.body.token } });
    assert.equal(r2.body.success, true);
    assert.ok(r2.body.me);
  } finally { restoreFetch(); }
});

test('2b. 匿名叫 action=superLogin 仍然 403（白名單唔等於放行超管）', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  const calls = wireUpstream(b);
  try {
    const res = await call({ method: 'POST', body: { action: 'superLogin', troopId: '0082' } });
    assert.equal(res.statusCode, 403);
    assert.equal(res.body.code, 'UNSUPPORTED_ACTION');
    assert.equal(calls.length, 0, '前端直接叫 superLogin 唔應該打上游');
  } finally { restoreFetch(); }
});

// ============================================================
// 3：忘記密碼（無 token）
// ============================================================
test('3. requestPasswordReset／confirmPasswordReset（無 token）→ 正常', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  wireUpstream(b);
  try {
    const r1 = await call({ method: 'POST', body: { action: 'requestPasswordReset', troopId: '0082', email: LEADER.email } });
    assert.equal(r1.statusCode, 200, JSON.stringify(r1.body).slice(0, 200));
    assert.equal(r1.body.success, true);
    assert.equal(b.__mail.length, 1, '要寄出重設碼電郵');
    const m = String(b.__mail[0].body).match(/重設碼 \/ Reset code：([0-9A-F]{4}-[0-9A-F]{4})/);
    assert.ok(m, '電郵要含重設碼');

    const r2 = await call({ method: 'POST', body: {
      action: 'confirmPasswordReset', troopId: '0082', email: LEADER.email,
      code: m[1].replace('-', ''), new_password: 'newpw123'
    } });
    assert.equal(r2.statusCode, 200, JSON.stringify(r2.body).slice(0, 200));
    assert.equal(r2.body.success, true);

    // 新密碼真係登入得到
    const r3 = await call({ method: 'POST', body: { action: 'login', troopId: '0082', login_id: LEADER.ymis, password: 'newpw123' } });
    assert.equal(r3.body.success, true);
  } finally { restoreFetch(); }
});

// ============================================================
// 4：新成員申請（無 token）
// ============================================================
test('4. action=apply（無 token）→ 正常提交申請', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  const calls = wireUpstream(b);
  try {
    const res = await call({ method: 'POST', body: {
      action: 'apply', troopId: '0082', ymis: '1234567890', name: '新成員', requested_role: 'member'
    } });
    assert.equal(res.statusCode, 200, JSON.stringify(res.body).slice(0, 200));
    assert.equal(res.body.success, true);
    assert.equal(calls.length, 1, 'apply 要照樣打上游');
  } finally { restoreFetch(); }
});

// ============================================================
// 5：未設 TROOP_<id>_APIKEY 的旅團（只靠 token 運作）→ 正常
// ============================================================
test('5. 未設 TROOP_0082_APIKEY：帶 token 嘅 load 照常運作（只靠 token）', async () => {
  setEnv({ withKey: false });
  const b = makeBackend();
  const token = issueToken(b, MEMBER.ymis, MEMBER.pwd);
  const calls = wireUpstream(b);
  try {
    const res = await call({ method: 'GET', query: { action: 'load', troopId: '0082', token } });
    assert.equal(res.statusCode, 200, JSON.stringify(res.body).slice(0, 300));
    assert.equal(res.body.success, true, '無 key 嘅旅團唔可以被白名單檢查整死');
    assert.ok(res.body.me, 'me 唔可以係 null');
    assert.ok(!calls[0].url.includes('apikey='), '冇設定 key 就唔應該帶 apikey');
  } finally { restoreFetch(); }
});

test('5b. 未設 TROOP_0082_APIKEY：寫入／登入仍然正常（靠 token）', async () => {
  setEnv({ withKey: false });
  const b = makeBackend();
  const token = issueToken(b, LEADER.ymis, LEADER.pwd);
  wireUpstream(b);
  try {
    const res = await call({ method: 'POST', body: {
      action: 'save', troopId: '0082', token, confirmer: LEADER.name,
      changes: [{ ymis: MEMBER.ymis, itemId: 'A02', name: '測試', date: '2026-04-01' }]
    } });
    assert.equal(res.statusCode, 200, JSON.stringify(res.body).slice(0, 300));
    assert.equal(res.body.success, true, '靠 token 嘅寫入唔可以被整死');
  } finally { restoreFetch(); }
});

// ============================================================
// 白名單本身：公開 action 照樣可用（唔會過度收緊）
// ============================================================
test('9. 白名單內嘅公開 action 匿名仍可用（getLoginMode／ecStatus／ecGetModules／getDownstreamAccess）', async () => {
  setEnv({ withKey: true });
  const b = makeBackend();
  const calls = wireUpstream(b);
  try {
    for (const action of ['getLoginMode', 'ecStatus', 'ecGetModules', 'getDownstreamAccess']) {
      const res = await call({ method: 'GET', query: { action, troopId: '0082' } });
      assert.equal(res.statusCode, 200, `匿名 ${action} 應該照樣可用`);
      assert.notEqual(res.body.code, 'no_credentials', `匿名 ${action} 唔應該被白名單擋`);
      assert.doesNotMatch(JSON.stringify(res.body), PII, `${action} 唔可以回傳成員資料`);
    }
    assert.ok(calls.length >= 4, '公開 action 要照樣打上游');
  } finally { restoreFetch(); }
});
