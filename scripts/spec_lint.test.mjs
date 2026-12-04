// ✅ v2 規格一致性檢查（SPEC LINT）守護測試（檢討報告 E）
// 跑：node --test scripts/spec_lint.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { lint } from './spec_lint_v1.0.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fails = (r) => r.filter((f) => f.level === 'FAIL');
const has = (r, id) => r.some((f) => f.id === id);

const SPEC_MD = `# 02-APP-SPEC 模板
## 4. scope 對照表（2.0 起手，唔准自創）
| 領域 | Scope | 意思 |
|---|---|---|
| 平台 | \`apps:read\` | 睇目錄 |
| BOOK | \`book:<branch>:read\`／\`book:<branch>:write\` | 紀錄冊 |
| 工具 | \`tool:<slug>:read\`／\`tool:<slug>:write\` | 個別工具 |
## 5. Agent 開工前自檢
- [ ] ok
`;
const CATALOG_MD = `# 03-CATALOG
## 2. 段位
| 001–009 | 童軍技能 | 繩結 | 001 航空圖鑑、002 繩結 |
## 4. L3
- **已定（3 個）**：TOOL-001/002/003
`;
const sections = (extra = '') =>
  Array.from({ length: 14 }, (_, i) => `## ${i + 1}. 節${i + 1}`).join('\n') + '\n' + extra;
const appMd = (over = {}) => `---
id: ${over.id ?? 'TOOL-002'}
slug: ${over.slug ?? 'knotmaster'}
name_zh: ${over.name_zh ?? '繩結大師'}
configs: ${over.configs ?? '[]'}
scopes: ${over.scopes ?? '[tool:knot:read]'}
---
${sections()}
`;

function withRepo(apps, specMd = SPEC_MD, fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'spec-lint-'));
  try {
    mkdirSync(path.join(dir, 'v2', 'apps'), { recursive: true });
    writeFileSync(path.join(dir, 'v2', '02-APP-SPEC.md'), specMd);
    writeFileSync(path.join(dir, 'v2', '03-CATALOG.md'), CATALOG_MD);
    for (const [name, content] of Object.entries(apps))
      writeFileSync(path.join(dir, 'v2', 'apps', name), content);
    fn(lint(dir), dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('合格 spec：0 FAIL', () => {
  withRepo({ 'knotmaster.md': appMd({ configs: '[cubs, scout, vs, rs]' }) }, SPEC_MD, (r) => {
    assert.equal(fails(r).length, 0, JSON.stringify(r, null, 2));
  });
});

test('① scope 唔喺對照表 → A1', () => {
  withRepo({ 'knotmaster.md': appMd({ scopes: '[tool:knot:read, book:unit:read]' }) }, SPEC_MD, (r) => {
    assert.ok(has(r, 'A1-scope-unregistered'));
    assert.ok(fails(r).some((f) => f.detail.includes('book:unit:read')));
  });
});

test('② id 唔喺目錄 / 檔名≠slug → A2', () => {
  withRepo({ 'knotmaster.md': appMd({ id: 'TOOL-999' }), 'wrongname.md': appMd({ slug: 'knotmaster' }) }, SPEC_MD, (r) => {
    assert.ok(has(r, 'A2-id-unknown'));
    assert.ok(has(r, 'A2-file-slug'));
  });
});

test('③ 支部代號自創 → A3', () => {
  withRepo({ 'knotmaster.md': appMd({ configs: '[rover]' }) }, SPEC_MD, (r) => {
    assert.ok(has(r, 'A3-branch'));
    assert.ok(fails(r).some((f) => f.detail.includes('rover')));
  });
});

test('④ 缺節 → A4', () => {
  const one = appMd().replace('## 14. 節14\n', '');
  withRepo({ 'knotmaster.md': one }, SPEC_MD, (r) => {
    assert.ok(has(r, 'A4-sections'));
    assert.ok(fails(r).some((f) => f.detail.includes('14')));
  });
});

test('⑤ 舊字眼回歸 → R1/R2', () => {
  withRepo({ 'knotmaster.md': appMd() + '\n票：`?t=abc` 帶 member_id 落 URL\n' }, SPEC_MD, (r) => {
    assert.ok(has(r, 'R1-legacy-ticket'));
    assert.ok(has(r, 'R2-legacy-member-id'));
  });
});

test('真 v2 規格包：0 FAIL（每次改完 spec 都要綠）', () => {
  const r = lint(ROOT);
  assert.equal(fails(r).length, 0, JSON.stringify(fails(r), null, 2));
});
