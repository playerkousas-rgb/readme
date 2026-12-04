#!/usr/bin/env node
/* v2 規格一致性檢查（SPEC LINT）——檢討報告 E 建議：每次改完 v2 spec 就跑一次，幾秒完成。
   檢查五樣：
     ① SCOPE   ：v2/apps/*.md 用嘅 scope 必須喺 02-APP-SPEC §4 對照表登記（支援 <branch>/<slug> 通配）
     ② ID/SLUG ：apps/<slug>.md 嘅 id 必須喺 03-CATALOG；檔名＝slug；名稱同目錄唔對就 WARN
     ③ BRANCH  ：configs／scope 中段支部代號只准 gh|cubs|scout|vs|rs
     ④ SECTIONS：每個 apps/*.md 有齊 ## 1. … ## 14.（14 節唔准缺）
     ⑤ REGRESS ：舊字眼唔准翻生（?t=／member_id／book:unit:／members:all:write／審計永久／rover 代號…）
   用法： node scripts/spec_lint_v1.0.mjs [repo-path] [--json]
   任何 FAIL -> exit 1；WARN 唔阻塞。零第三方依賴。
*/
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const VERSION = 'v1.0';
const BRANCHES = new Set(['gh', 'cubs', 'scout', 'vs', 'rs']); // 01-DECISIONS §1；樂行＝rs（2026-12-04 拍板）
const SCOPE_TOKEN = /^[a-z][a-z0-9_-]*(?::[a-z0-9<>{}|*_-]+){1,2}$/;
const ID_SHORTHAND = /\b(?:PLAT|CEN|TRP|TOOL|CONTENT|INFRA|AI|GOV)-\d{2,3}a?(?:\/\d{2,3}a?)*\b/g;

const read = (p) => { try { return readFileSync(p, 'utf8'); } catch { return ''; } };
const field = (txt, name) => ((txt.match(new RegExp(`^${name}:\\s*(.+)$`, 'm')) || [])[1] || '').split('#')[0].trim();
const listField = (txt, name) => {
  const m = field(txt, name);
  const inner = (m.match(/\[([^\]]*)\]/) || [])[1] ?? m;
  return inner.split(',').map((s) => s.trim()).filter(Boolean);
};

export function lint(root) {
  const findings = [];
  const add = (level, id, file, line, detail) => findings.push({ level, id, file, line: line || 0, detail });
  const v2 = path.join(root, 'v2');
  const specPath = path.join(v2, '02-APP-SPEC.md');
  const catalogPath = path.join(v2, '03-CATALOG.md');
  const appsDir = path.join(v2, 'apps');

  if (!existsSync(specPath) || !existsSync(catalogPath)) {
    add('FAIL', 'X0-layout', 'v2/', 0, '搵唔到 v2/02-APP-SPEC.md 或 v2/03-CATALOG.md——呢個 script 只驗 v2 規格包');
    return findings;
  }
  const spec = read(specPath);
  const catalog = read(catalogPath);

  /* ---- 對照表：02-APP-SPEC §4 入面嘅 scope patterns（用真 §4 標題搵，避開模板範例入面嘅「## 4.」）---- */
  const sec4 = (spec.split(/\n## 4\. scope 對照表/)[1] || '').split('\n## 5. ')[0] || '';
  const allowed = (sec4.match(/`[a-z][^`]*`/g) || [])
    .map((t) => t.slice(1, -1))
    .filter((t) => SCOPE_TOKEN.test(t));
  const allowedRe = allowed.map((p) => {
    const esc = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp('^' + esc
      .replace(/<branch>/g, '(?:gh|cubs|scout|vs|rs)') // <branch> 只配 5 個指定代號（唔配 unit 之類）
      .replace(/<slug>/g, '[^:]+')
      .replace(/<[^>]+>/g, '[^:]+') + '$');
  });
  const scopeOk = (s) => allowed.includes(s) || allowedRe.some((re) => re.test(s));

  /* ---- 03-CATALOG 已知編號（展開 TOOL-001/002/003 呢類簡寫）---- */
  const knownIds = new Set();
  for (const m of catalog.match(ID_SHORTHAND) || []) {
    const [head, ...rest] = m.split('/');
    const prefix = head.slice(0, head.indexOf('-') + 1);
    knownIds.add(head);
    for (const r of rest) knownIds.add(prefix + r);
  }

  /* ---- ①②③④ 逐個 apps/*.md ---- */
  const appFiles = existsSync(appsDir)
    ? readdirSync(appsDir).filter((n) => n.endsWith('.md')).map((n) => path.join(appsDir, n))
    : [];
  for (const file of appFiles) {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    const txt = read(file);
    const base = path.basename(file, '.md');

    // ② id / slug
    const id = field(txt, 'id');
    const slug = field(txt, 'slug');
    if (!base.startsWith('_')) {
      if (!slug) add('FAIL', 'A2-missing-slug', rel, 0, 'frontmatter 冇 slug');
      else if (slug !== base) add('FAIL', 'A2-file-slug', rel, 0, `檔名 '${base}' ≠ slug '${slug}'`);
    }
    if (!id) add('FAIL', 'A2-missing-id', rel, 0, 'frontmatter 冇 id');
    else if (!knownIds.has(id)) add('FAIL', 'A2-id-unknown', rel, 0, `id '${id}' 唔喺 03-CATALOG（或簡寫清單）`);
    else {
      const esc = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // 目錄行＝行首要見到個 id（避開 §0 統計表之類嘅散落提及）
      const row = catalog.split('\n').find((l) => new RegExp(`^\\|\\s*\`?${esc}\`?\\s*\\|`).test(l)) || '';
      const core = (s) => s.replace(/（.*?）|\(.*?\)/g, '').replace(/[`*]/g, '').trim();
      const nameZh = core(field(txt, 'name_zh'));
      const cells = row ? row.split('|').map(core).filter(Boolean) : [];
      const overlap = cells.some((c) => (c.length >= 2 && (nameZh.includes(c) || c.includes(nameZh))));
      if (row && nameZh && !overlap)
        add('WARN', 'A2-name-mismatch', rel, 0, `name_zh '${nameZh}' 同目錄行唔對（撞號／抄錯模板？）：${row.trim().slice(0, 50)}`);
    }

    // ① scopes：frontmatter ＋ §4 表
    const used = listField(txt, 'scopes');
    const sec4App = (txt.split('\n## 4. ')[1] || '').split('\n## 5. ')[0] || '';
    for (const t of (sec4App.match(/`[a-z][^`]*`/g) || []).map((s) => s.slice(1, -1)).filter((s) => SCOPE_TOKEN.test(s)))
      if (!used.includes(t)) used.push(t);
    for (const s of used) {
      if (!SCOPE_TOKEN.test(s)) add('FAIL', 'A1-scope-format', rel, 0, `scope '${s}' 唔合 <領域>:<對象>:<動作> 格式`);
      else if (!scopeOk(s)) add('FAIL', 'A1-scope-unregistered', rel, 0, `scope '${s}' 唔喺 02-APP-SPEC §4 對照表`);
    }

    // ③ configs 支部代號
    for (const c of listField(txt, 'configs'))
      if (!BRANCHES.has(c)) add('FAIL', 'A3-branch', rel, 0, `config '${c}' 唔係指定支部代號（gh|cubs|scout|vs|rs）`);

    // ④ 14 節
    const secs = new Set([...txt.matchAll(/^## (\d+)\./gm)].map((m) => Number(m[1])));
    const missing = [];
    for (let i = 1; i <= 14; i++) if (!secs.has(i)) missing.push(i);
    if (missing.length) add('FAIL', 'A4-sections', rel, 0, `缺第 ${missing.join('、')} 節（14 節唔准缺——02-APP-SPEC 模板）`);
  }

  /* ---- ③ 跨檔：configs 範例／scope 中段 ---- */
  const v2Files = [];
  const grab = (dir) => {
    for (const n of readdirSync(dir, { withFileTypes: true })) {
      if (n.isDirectory()) grab(path.join(dir, n.name));
      else if (n.name.endsWith('.md')) v2Files.push(path.join(dir, n.name));
    }
  };
  grab(v2);
  for (const file of v2Files) {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    const txt = read(file);
    txt.split('\n').forEach((line, i) => {
      if (/→|唔准|冇 |例：|（例|舊|反例|勿|歷史/.test(line)) return; // 反例／歷史引用豁免
      for (const m of line.matchAll(/^configs:\s*\[([^\]]*)\]/g))
        for (const c of m[1].split(',').map((s) => s.trim()).filter(Boolean))
          if (!BRANCHES.has(c)) add('FAIL', 'A3-branch', rel, i + 1, `config '${c}' 唔係指定支部代號`);
      for (const m of line.matchAll(/`([a-z][a-z0-9_-]*):([a-z0-9<>{}|*_-]+):([a-z]+)`/g)) {
        const [, domain, mid] = m;
        if (['book', 'badge', 'meeting', 'attendance'].includes(domain) && !BRANCHES.has(mid) && mid !== '<branch>')
          add('FAIL', 'A3-branch', rel, i + 1, `scope '${m[1]}' 中段 '${mid}' 唔係指定支部代號`);
      }
    });
  }

  /* ---- ⑤ 舊字眼回歸（歷史檔／契約反例豁免）---- */
  const LEGACY = [
    { id: 'R1-legacy-ticket', re: /\?t=/ },
    { id: 'R2-legacy-member-id', re: /member_id/ },
    { id: 'R3-legacy-app-path', re: /\/app\/[a-z<]/ },
    { id: 'R4-legacy-book-unit', re: /book:unit:/ },
    { id: 'R5-legacy-scope-names', re: /members:all:write|memberships:approve/ },
    { id: 'R6-legacy-audit-forever', re: /審計永久/ },
    { id: 'R7-legacy-branch-code', re: /`rover`|`venture`/ },
  ];
  const EXEMPT = new Set(['v2/06-IDENTITY-CONTRACT.md', 'v2/01a-HISTORY.md']);
  const OK_LINE = /→|棄用|唔用|唔再用|唔准|勿|舊名|反例|（例|例：|冇 `|歷史/;
  for (const file of v2Files) {
    const rel = path.relative(root, file).replace(/\\/g, '/');
    if (EXEMPT.has(rel)) continue;
    const txt = read(file);
    txt.split('\n').forEach((line, i) => {
      if (OK_LINE.test(line)) return;
      for (const { id, re } of LEGACY)
        if (re.test(line)) add('FAIL', id, rel, i + 1, `舊字眼翻生：${line.trim().slice(0, 60)}`);
    });
  }

  return findings;
}

/* ---- CLI ---- */
const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  const args = process.argv.slice(2);
  const asJson = args.includes('--json');
  const root = path.resolve(args.find((a) => !a.startsWith('--')) || '.');
  const findings = lint(root);
  const fails = findings.filter((f) => f.level === 'FAIL');
  const warns = findings.filter((f) => f.level === 'WARN');
  if (asJson) {
    console.log(JSON.stringify({ version: VERSION, root, fails: fails.length, warns: warns.length, findings }, null, 2));
  } else {
    for (const f of findings) console.log(`${f.level} ${f.id} ${f.file}:${f.line} ${f.detail}`);
    console.log(`\nSPEC LINT ${VERSION} — ${fails.length} FAIL / ${warns.length} WARN（v2 規格一致性：scope／id-slug／支部代號／14 節／回歸）`);
  }
  process.exit(fails.length ? 1 : 0);
}
