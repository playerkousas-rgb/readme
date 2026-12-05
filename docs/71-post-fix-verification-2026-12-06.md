# 修復後獨立複驗（2026-12-06）— 五個 repo 逐個核

> 方法：`git clone` 五個 repo 最新 `main`，用**佢哋自己嘅測試 harness**（真 `apps-script/Code.gs`
> ＋記憶體 Sheet、mock 上游）重跑；再另寫獨立 probe 直接打 `doGet`／`doPost` 驗行為。
> **零真實資料、零真實請求**（冇打過任何 `.vercel.app` 或 `script.google.com`）。

---

## 0. 一句話結論

| repo | HEAD | 佢哋嘅測試 | 我獨立複驗 | 判定 |
|---|---|---|---|---|
| `scout-district-portal` | `dbc417b` | 13/13 ＋ 16/16 | 通過（反向驗證 3 fail ✅） | ✅ **完成** |
| `scoutbadge` | `7bdd867` | 18/18 | 匿名閘通過；**成員 load 仍見他人進度** | 🟠 **漏一項** |
| `vsbadge` | `9144a77` | 12/12 ＋ 20/20 | 通過 | ✅ **完成** |
| `roverbadge` | `5cdc2d2` | 11/11 | 通過 | ✅ **完成** |
| `cubsbadge` | `511a764` | 26/26 ＋ api.test 通過 | **`doGet?action=load` 零憑證仍回全旅** | 🔴 **未封** |

---

## 1. 🔴 cubsbadge — `doGet` 冇 apikey 閘，直接打 `/exec` 仍匿名讀全旅

**這是最重要的一項。** PR #45（`e08abb16`）修好了 `/api/proxy` 白名單（正確），但 **Apps Script 的
`doGet` 入口本身仍然冇任何 apikey 檢查**。

`apps-script/Code.gs:890-921`（現行 HEAD）：

```js
function doGet(e){
  const params=e.parameter||{};
  const action=String(params.action||'');
  if(params.sig||params.sts||params.snonce){ ... }          // 只擋 GET 帶 sig
  if(!localLoginAllowed() && !isSuperAdminToken(params.token)) return ...;
  if(action==='load'){
    const reqKey=params.apikey;
    const reqToken=params.token;
    if(reqKey && reqKey!==getApiKey()) return ...;          // ← 有帶且錯才拒
    if(reqToken && !validateToken(reqToken)) return ...;    // ← 有帶且錯才拒
    let loadUser=null;
    if(reqToken){ ... }
    return handleLoad(loadUser);                            // ← 兩個都冇＝照回
  }
```

即係：**`?action=load` 唔帶 apikey、唔帶 token → `handleLoad(null)`**。

**獨立實測**（`test/mock-gas.mjs`＋真 `Code.gs`，Sheet 只放一個成員「陳大文」＋一筆進度）：

```
無 apikey、無 token 打 doGet load
→ success= true   成員= 陳大文   進度鍵= ["0000000001"]
```

**為何同 scoutbadge／vsbadge／roverbadge 唔同**：三者 `doGet` 都有全域 apikey／憑證閘
（scoutbadge `requireAuthParams`、vsbadge／roverbadge `if(!reqKey || reqKey!==getApiKey()) return`），
cubsbadge 係**唯一一個「有帶才檢查」**（fail-open）的寫法。同一個 bug 在第一輪就存在，
但第一輪只修 proxy，冇修 GAS 入口，而 proxy 修好之後**直連 GAS 的路仍然開**。

**可利用性**：要知道該旅的 `/exec` 網址。網址唔在公開 repo／前端（`api/troops.js` 只回 `connected:true`），
但舊成員、前領袖、學校 IT、截圖、瀏覽器書籤、Vercel 環境變數頁都可能有。
一旦知道，**唔需要任何 key、唔需要帳號**就讀到全旅姓名＋小隊＋所有人進度（含備註）。

### 附帶：匿名 `health` / `diagnose` / `checkSheets` 回 spreadsheet 資訊

同一段程式（`Code.gs:911-914`）無條件回 `diagnoseSheets()`。實測匿名（連 apikey 都冇）回應含：

```
spreadsheetId   = mock-spreadsheet-id
spreadsheetUrl  = https://docs.google.com/spreadsheets/d/mock-spreadsheet-id
counts          = {"Users":{"rows":1,...},"Tokens":{...},...}   ← 每張表幾多列
```

即係**匿名可以知道後台 Sheet 的 ID／網址同資料量**。雖然 Sheet 本身有 Google 權限保護，
但等於對外公開「後台在哪、有幾多人」，屬不必要的暴露。

### 建議做法（一段貼得落 cubsbadge）

```
cubsbadge 的 /api/proxy 白名單已修好（PR #45）。但 Apps Script 的 doGet 入口仍然 fail-open：
apps-script/Code.gs:900-910 的 action==='load' 用「有帶 apikey 才檢查」寫法，
所以 GET ?action=load 零憑證（唔帶 apikey、唔帶 token）會 handleLoad(null)，回全旅成員＋全部進度。

【實測證據（本地 harness：真 Code.gs + 記憶體 Sheet）】
  無 apikey、無 token → doGet({action:'load'}) → success=true，members 有全部人，progress 有全部人。

【要改】
1. Code.gs doGet：
   - 加全域 apikey 閘（同 vsbadge／roverbadge 一樣）：非 ecStatus／health 類以外的 action，
     冇有效 apikey 又冇有效 token 一律拒絕。最簡單：喺 doGet 開頭集中判斷，唔好逐個 action 寫。
   - action==='load'：改 fail-closed ——
       const okKey = reqKey && reqKey===getApiKey();
       const tokId = reqToken ? validateToken(reqToken) : null;
       if(!okKey && !tokId) return jsonResponse({success:false,error:'未授權：缺少 API Key 或有效登入',code:403});
     然後 loadUser= tokId?getUser(tokId):null;  （保留家長／保留帳號分支）
   - 保留：上游 sig（verifyLinkSig 走 doPost）、isSuperAdminToken 救援、localLoginAllowed 閘。
2. Code.gs health／diagnose／checkSheets：加 apikey 閘（同 scoutbadge 一樣回
   {success:false,error:'此檢查不可公開使用'}）。
3. 加測試（test/entry-auth.test.mjs，用現有 test/mock-gas.mjs）：
   ① 零憑證 doGet load → 拒絕，members 為 0
   ② 垃圾 token doGet load → 拒絕
   ③ 真 token doGet load → 正常
   ④ 有效 apikey＋冇 token doGet load → 拒絕（apikey 係代理身份，唔等於用戶）
   ⑤ 零憑證 health／diagnose／checkSheets → 拒絕，唔含 spreadsheetId／spreadsheetUrl
   ⑥ 反向驗證：換回修補前 Code.gs，①⑤ 必須 fail
4. 前端影響：index.html:1721 用 {action:'load', token:currentToken}（token 可能係空字串）。
   未登入的首頁若本來靠匿名 load 顯示成員／進度，修完之後會變空白 —— 這是預期，
   同 scoutbadge／vsbadge／roverbadge 一致（未登入首頁唔再預載資料）。請寫入 CHANGELOG。
```

---

## 2. 🟠 scoutbadge — 匿名已封，但「成員帶自己 token」仍見全旅進度

匿名路徑**已正確封閉**（實測：零憑證 `doGet?action=load` → `未授權：缺少 API Key 或有效簽名`）。

但 `handleLoad`（`Code.gs:3236-3265`）只對 `parent` 做子女過濾，
**一般成員冇按自己 ID 過濾**：

- `progress`／`flatProgress`：整份回（冇 `if(!isLeader) filter`）
- `members`：整份回（全部人姓名／小隊）
- `otherBadges`：整份回
- 只有 `logs`／`logRequests` 有過濾（`logsViewerScoutId`）

**獨立實測**（成員甲 `tok-a`、乙有一筆 A01 進度）：

```
成員甲 token load → progress 鍵 = ['1234560002']  → 見到乙 = true
                    members = 3（全部人）
```

即係：`member_progress_scope` 預設係 `private`，但**後端照樣回全部人的進度**，
靠前端自己唔顯示。任何人用自己帳號登入，改一行 JS 就讀到全團進度。
（vsbadge 已用 `unifiedLoadMine_` 正確處理；roverbadge 已用 `scoutMatches_` 正確處理。）

### 建議做法（一段貼得落 scoutbadge）

```
scoutbadge 匿名閘已修好（PR #55）。但 handleLoad 對「一般成員」冇按自己 ID 過濾：
apps-script/Code.gs:3236-3265 handleLoad(loadUser) 只對 role==='parent' 做子女過濾，
一般成員仍然回全部人的 members／progress／flatProgress／pendingRequests／otherBadges，
只有 logs／logRequests 有過濾。SystemConfig 預設 member_progress_scope='private'，
但後端照回全部 → 前端唔顯示只係「眼不見為淨」。

【實測證據（test/gasvm.js：真 Code.gs + 記憶體 Sheet）】
  Users: 甲 1234560001、乙 1234560002；進度追蹤有一筆乙的 A01
  用甲的 token 打 doGet?action=load →
    progress 鍵 = ['1234560002']（見到乙）   members = 3（全部人）

【要改】apps-script/Code.gs handleLoad：
  1. 加 isLeader = canTickUser_(loadUser)（現時已有 isLogReviewer，可重用）
  2. 非領袖（且非 parent，parent 分支已正確）：
     - members 只留自己（或改為只回 me，唔回 members，視前端需要）
     - progress／flatProgress 只留 loadUser.scoutId
     - otherBadges 只留自己
     - pendingRequests 只留自己
  3. 保留 parent 分支（子女聯集）與領袖全團視角，唔可以整死兩者。
  4. 保留 view_as／me／gsVersion 等欄位形狀（前端靠它）。
【測試】加進 test/proxy-whitelist.test.mjs 或 test/load-scope.test.mjs：
  ① 成員 load 的 progress 只有自己 ② members 只有自己 ③ 領袖 load 仍見全團
  ④ 家長 load 仍見子女聯集 ⑤ 反向驗證：改回舊 handleLoad，①② 必須 fail
【CHANGELOG】寫明「成員登入後只載入自己進度（以前前端只是不顯示）」，屬行為變更。
```

---

## 3. ✅ 其餘三個：核實通過

### scout-district-portal（`dbc417b`）

- `listActivityNotices_` 已改白名單投影 `publicActivityNotice_`（15 個 key），
  公開唔再有 `leaderName／leaderPhone／leaderEmail／note`；
  管理端 `getActivityNotices` 走 `{full:true}` 保留完整欄位。
- 我跑咗佢兩個測試：`test-public-privacy-gs.js` **13/13 pass**；`--reverse` **3 fail**（反向驗證有效）；
  `test-proxy-allowlist.mjs` **16/16 pass**。
- 額外核實：`proxyDebug` 已由公開 GET 搬去 POST ＋要登入 token ＋只限 admin，且**唔再回 key 任何字元／長度**。
- 額外收窄：`listVenues` 已剝 `scienerLockId`；`courseLinkPublic_` 的 `contact` 只保留
  公務電郵（`*.scout.org.hk`／`*.scout.hk`）同 2／3 字頭固網，私人手機／gmail 一律剝走。

> 一個小提醒（唔急）：`listCourses` 同 `listAllCourses` 都仍在公開白名單，
> 兩者都係投影過的（`listCourses_` 逐欄列出），冇發現個資。

### vsbadge（`9144a77`）

- `badgeDoGet_` 的 `load` 改成 `if(!reqKey || reqKey!==getApiKey()) return 拒`（fail-closed）✅
- `handleLoad(authToken)`：`validateToken` 失敗 → 直接拒；`canReadTroopPrivate_` 才回全團，
  否則 `unifiedLoadMine_(ymis)`（**只回自己** progress／logs／otherBadges）✅
- `getOtherBadges`：非領袖且 `target_ymis !== 自己` → 403 ✅
- `getLogRecords`：`handleGetLogRecords(canReadTroopPrivate_(user)?null:ymis)` ✅
- proxy 的 token 閘由「長度 ≥4」提升到「長度 ≥8＋唔可以有空白」；`vs1.` 封裝 session 保留 ✅
- 佢測試：`tests/security.test.mjs` 12/12、`tests/request-review.test.mjs` 20/20（含 `handleLoad()` 無 token 必須 false）

### roverbadge（`5cdc2d2`）

- `doGet` `load`：`if(!params.token) return 拒` ✅（原本係 `allow load without apikey`）
- `handleLoad(token)` → `validateToken` → `handleLoadForViewer_(user)`：
  `progress`／`otherBadges`／`members`／`pendingRequests` 全部按 `scoutMatches_(sid, viewerAliases)` 過濾；
  領袖（`getRoleLevel>0`）才全團 ✅
- `getLogRecordsList(viewer)`：冇 viewer → 回空（**唔會再回全表**）✅
- `handleGetLogRecords` 冇 viewer → 拒絕 ✅
- `bookPull` 仍然只按 token 本人的 SCOUT ID 取數 ✅
- proxy：`hasSig` 要求真 64 hex＋`sig_ts`＋`sig_nonce`，走 sig 直通時**唔注入 apikey** ✅
- 佢測試：`tests/security.test.mjs` 11/11

---

## 4. 你自己點樣複驗（唔需要我，5 分鐘）

```bash
# ① 拉最新碼
for r in cubsbadge scoutbadge vsbadge roverbadge scout-district-portal; do
  git clone --depth 30 "https://github.com/playerkousas-rgb/$r.git" /tmp/v/$r
done

# ② 跑佢哋自己嘅安全測試（全部唔需要網絡、唔需要 env）
cd /tmp/v/scout-district-portal && node scripts/test-public-privacy-gs.js && node scripts/test-proxy-allowlist.mjs
cd /tmp/v/scout-district-portal && node scripts/test-public-privacy-gs.js --reverse   # 應該要 fail 3 條
cd /tmp/v/scoutbadge           && node test/proxy-whitelist.test.mjs                  # 18 條
cd /tmp/v/vsbadge              && node --test tests/security.test.mjs tests/request-review.test.mjs
cd /tmp/v/roverbadge           && node --test tests/security.test.mjs
cd /tmp/v/cubsbadge            && node --test test/proxy-whitelist.test.mjs test/read-authorization.test.mjs

# ③ 測「直連 GAS」呢條路（呢個係 cubsbadge 仲漏嘅那條）
#   用 mock，唔好打真站：
cd /tmp/v/cubsbadge && node -e "
import('./test/mock-gas.mjs').then(async (m) => {
  const b = m.buildBackend();
  b.PropertiesService.getScriptProperties().setProperty('API_KEY','x');
  const r = JSON.parse(b.doGet({ parameter: { action: 'load' } }).getContent());
  console.log('零憑證 doGet load → success =', r.success, ' 成員數 =', (r.members||[]).length);
});"
#   期望（修好之後）：success=false、成員數=0
#   現時 cubsbadge：success=true、成員數=全部
```

**驗收要記住三點**：① 匿名必須在**上游之前**被拒（測試要計 fetch 次數）；② 一定要跑**反向驗證**
（換回舊碼要 fail）；③ **唔好打真站**試 PII，用 harness。

---

## 5. 仲要做嘅清單

| # | repo | 事項 | 嚴重度 |
|---|---|---|---|
| 1 | `cubsbadge` | `doGet` 加 apikey／token fail-closed 閘（`Code.gs:890-921`） | 🔴 |
| 2 | `cubsbadge` | `health／diagnose／checkSheets` 匿名回 `spreadsheetId`／`spreadsheetUrl`／表列數 | 🟠 |
| 3 | `scoutbadge` | `handleLoad` 對一般成員按自己 ID 過濾 `members／progress／otherBadges／pendingRequests` | 🟠 |
| 4 | 四本 BOOK | `docs/68` §2.1（前端自報 `ymis`）＋§3 六條重測 | 🟠 |
| 5 | 全部 | `troop-attendance`／`troop-portal`×2：確認已下線或已封（**唔修**） | — |

---

## 6. 覆蓋範圍聲明（重要）

### 6.1 本文 §5「仲要做嘅清單」嘅真實含義

§5 嗰張表**只覆蓋「入口層」**（`doGet`／`doPost` 憑證閘、proxy 白名單）。它**唔係**「全部剩餘事項」。

未審嘅層：**每個 action 內部的授權判斷**（`getRoleLevel(...)<N` 寫得對唔對、handler 有無收窄可見範圍、sig 路徑有無閘）。docs/66 §0 已寫明當時只讀入口，但 §5 冇標明同樣邊界 —— 所以 §5 讀落會令人以為已清。**這是本文的缺陷，2026-12-06 補記。**

### 6.2 補掃該層之後的結果（2026-12-06）

程式碼由 `docs/66` 至 `docs/71` 期間**冇變化**；變化的是掃描深度。

**兩個 bug（不是十二個）：**

| bug | 形態 | 分佈 | 修法 |
|---|---|---|---|
| `getPendingRequests` 角色閘寫成 `getRoleLevel(user.role)<0` | `member` = 0，`<0` 恆假 → **永遠放行**；且三個 repo 的 `handleGetPendingRequests()` **無參數**，無從過濾 | scoutbadge `:1977`、cubsbadge `:1077`、roverbadge `:1557`（vsbadge 已正確） | 簽名收 `onlyScoutId`；token 路徑與 sig 路徑都要傳入 `canTickUser_ ? null : scoutId` |
| `handleLoad` 冇「成員可見範圍」過濾 | 前端有 UI 限制，後端照回全部 | cubsbadge `:1867`、vsbadge `:1659` | 抄 scoutbadge `memberVisibilityPolicy_` / `isSquadLeaderUser_` / `membersForUser_` |

其餘係文件級備註（`api/health.js` 依賴 `TROOP_<id>_APIKEY`、`renderLoginReleaseNotice` 只是轉發），**不是漏洞**。

### 6.3 已實測（本地 harness，零真實請求）

```
cubsbadge   成員甲 getPendingRequests → success=true  筆數=1 ["乙"]   （含證據欄）
cubsbadge   成員甲 load             → progress 鍵 ['0000000001','0000000002']  （見到乙）
scoutbadge  成員甲 getPendingRequests → success=true  筆數=1 ["乙"]
roverbadge  handleGetPendingRequests 無參數，角色閘對 member 恆假
vsbadge     已正確（canReadTroopPrivate_ ? null : ymis），只需補測試鎖住
```

### 6.4 承諾

日後每一份清單都要在標題寫明**掃到哪一層**，例如「入口層」「action 內部層」「資料欄位層」。唔再用無限定語的「仲要做嘅清單」。
