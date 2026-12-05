# api/proxy.js 公開 action 白名單（2026-12-05 資安修復）

> 對象 repo：`playerkousas-rgb/cubsbadge`（本文件係**核實報告＋交付 diff**，實作片段在 `../api/proxy.js`、測試在 `../test/proxy-whitelist.test.mjs`）。
> 規則對照：[PLAYBOOK F5](../PLAYBOOK.md)（白名單 > 黑名單）、[VL1](06-vercel.md)（verifySession → 白名單 → 先至 inject secret）、[A8](03-security.md)（匿名可寫面）。
> **本輪只改一個原始碼檔案**：`api/proxy.js`（＋新增測試）。冇改 `apps-script/Code.gs`、冇改 `index.html`、冇改任何 Sheet／env。

---

## 0. 一句話結論

你報嘅漏洞**成立**，而且比你寫的更闊：問題唔止「`load` 漏在黑名單」，而係**整條 proxy 用黑名單做閘**。我本機用真 `api/proxy.js` ＋ 真 `apps-script/Code.gs`（記憶體 Sheet mock）重現，舊碼匿名 `action=load` 回 `success:true` ＋ 成員／履歷／進度；改成白名單制後匿名一律 401。

另外**有一項必需更正**：你嘅驗收清單要求「`GET .../api/proxy?action=getLoginMode&troopId=0042` 必須仍然可用」，呢一條**改前改後都唔會係 `success:true`**（見 §3.2）。

---

## 1. 核實方法（冇掂過真旅團資料）

| 項目 | 做法 |
|---|---|
| 受測程式 | `api/proxy.js`（改動前＝commit `73d55c0` 版本；改動後＝本 PR 版本） |
| 上游 | **真** `apps-script/Code.gs`，經 `cubsbadge/test/mock-gas.mjs` 在記憶體 Sheet 上跑 `doGet／doPost` |
| 網絡 | **零真實請求**。`global.fetch` 被換成「把 proxy 出站請求直接餵落本地 GAS」，所以測試入面嘅成員（陳小明／李領袖）全部係假資料 |
| 旅團 | 本機 registry 用 `TROOP_0082_*` 指向本地上游；**從未用 `0042` 或任何真實旅團打過 `cubsbadge.vercel.app`**。你報嘅 `0042` 我只能核實「proxy 邏輯」，唔會代你打真站取 PII |

改動前後嘅匿名掃描（`TROOP_0082_APIKEY` 有設／冇設都跑一次）：

```
[BEFORE] GET ?action=load       → 200 success=true  members=2 logs=1 progress…   ← 資料外洩
[BEFORE] GET ?action=load       (未設 APIKEY) → 200 success=true members=2       ← 一樣漏
[BEFORE] GET ?action=getConfig  → 200 已到上游（leaf 因無 token 自行拒絕）
[BEFORE] GET ?action=getAllUsers→ 200 已到上游（leaf 自行拒絕）
[BEFORE] GET ?action=getLoginMode → 200 已到上游（leaf 自行拒絕）

[AFTER]  GET ?action=load       → 401 {"code":"no_credentials","error":"需要登入"}，零上游請求
[AFTER]  GET ?action=getConfig  → 401
[AFTER]  GET ?action=getAllUsers→ 401
[AFTER]  GET ?action=exportAll/save/getMembers/getLogRecords/… → 401（白名單以外全部）
```

**根因比你寫的更闊**：`SENSITIVE_ACTIONS` 之外，凡係「leaf 會自己驗 token」嘅 read action，proxy 都會照注入 key 送上去。leaf 幫我哋擋咗大部分（回 `Token 無效或過期`），所以爆嘅只有 `load`（`doGet` 對「有 apikey、冇 token」＝合法載入）。你講嘅「同一條 proxy，一個 action 有閘、一個冇」正正就係黑名單漏項嘅症狀。

---

## 2. Diff 摘要（`api/proxy.js`）

1. 新增 `PUBLIC_ACTIONS`（13 個 action，就是你列出的清單，原文照落）。
2. 在「注入 apikey 之前」新增白名單閘：

```js
// 白名單以外的所有 action 必須有有效 session token
if (!PUBLIC_ACTIONS.has(action) && !payload.token) {
  console.error(`[PROXY] refuse anonymous action=${action} troop=${troopId}`);
  return res.status(401).json({
    success: false,
    code: 'no_credentials',
    error: '需要登入'
  });
}
```

3. `SENSITIVE_ACTIONS` 及原本嘅檢查**原封保留**（多一層，不衝突），所以「無 token 但仍注入 apikey」嘅路徑已經不存在：白名單外無 token → 401；白名單內無 token → 只有本身設計成公開嘅 action。
4. 其他一行都冇改（`load` 的 GET 轉發、apikey 丟棄、superLogin 閘、feedback、錯誤提示全部原樣）。

新增：`test/proxy-whitelist.test.mjs`（8 條要求＋6 條補充，共 14 個 test case）。

---

## 3. 測試結果

### 3.1 八條要求

| # | 要求 | 結果 |
|---|---|---|
| 1 | 已登入用戶：`cubbadge_session_v2`（30 日內、真 token）→ `action:'load'` 帶 token → 正常，`me` 不為 null | ✅ 200、`me.ymis` 正確、成員／履歷照出（另有 1b：團員只見自己履歷） |
| 2 | `action:'login'`（無 token）→ 成功取得 token | ✅ 200＋token；另驗該 token 可再載入（2b：匿名 `superLogin` 仍 403） |
| 3 | `requestPasswordReset`／`confirmPasswordReset`（無 token）→ 正常 | ✅ 寄碼→改密→新密碼可登入 |
| 4 | `apply`（無 token）→ 正常 | ✅ 200 `申請已提交` |
| 5 | 未設 `TROOP_<id>_APIKEY`（只靠 token）→ 正常 | ✅ 帶 token 的 `load`／`save` 照常（5b） |
| 6 | 匿名 `action:'load'` → HTTP 401，零成員資料 | ✅ GET／POST 都 401，且**零上游請求**；另有 6b（其他 10 個 action）／6c（未設 key 亦擋） |
| 7 | 匿名 `action:'getConfig'` → HTTP 401 | ✅ |
| 8 | 匿名 `action:'getAllUsers'` → HTTP 401 | ✅ |

補充 #9：`getLoginMode／ecStatus／ecGetModules／getDownstreamAccess` 匿名仍 200，且不含 PII（證明白名單冇過度收緊）。

### 3.2 反向驗證（證明測試真係抓得到漏洞）

把 `api/proxy.js` 換回未修補版本再跑同一份測試：

```
not ok 1 - 6. 匿名 action=load → HTTP 401      ← 舊碼 fail（＝漏洞存在）
not ok 2 - 7. 匿名 action=getConfig → HTTP 401
not ok 3 - 8. 匿名 action=getAllUsers → HTTP 401
not ok 4 - 6b. 白名單以外其他 action 一樣 401
not ok 5 - 6c. 未設 APIKEY 也擋匿名 load
ok  … 1/1b/2/2b/3/4/5/5b/9                    ← 功能測試舊碼本身都過
# tests 14 / pass 9 / fail 5
```

修補後：`# tests 14 / pass 14 / fail 0`。

### 3.3 cubsbadge 原有測試套件（`npm test`）

修補後只有 **2 個舊 test 由綠轉紅，兩個都係「舊行為本身就是漏洞」**，需要你在 cubsbadge repo 一併改寫（本輪按你的硬性限制冇改動它們）：

| 舊 test | 為何會紅 | 建議 |
|---|---|---|
| `test/api.test.mjs`「proxy：apikey 未設定但唔敏感的 action 照行（唔會整死唯讀面）」 | 用匿名 `getConfig` 做樣本，期望 200 | 保留原意（「靠 token 運作嘅旅團唔可以被整死」），但**改成帶 token**；我已在 #5／#5b 用更貼近現實嘅樣本覆蓋同一風險 |
| `test/api.test.mjs`「proxy：功能變數填咗 `/a/<domain>/` 網址 → 使用相同部署 ID 的公開格式」 | 用匿名 `action:'load'` 做樣本，現在 401 未到上游 | 改成帶 token 的 `load`（URL 正規化邏輯一行都冇改，行為不變） |

其餘（`password-reset`、`reset-authorization`、`auth-hardening`、`tick-permission`、`ecosystem`、`e2e`、`troop_link` 等）**全綠**。

---

## 4. 已知會改變的行為

1. **未登入首頁不再預載成員資料，會停在登入畫面。** 這是修復目標，不是退化。
2. **主系統 Portal 跳轉會失效。** `index.html:1367` `currentToken='portal-'+Date.now()` 係前端自造假 token：以前靠 proxy 代注入 key 才「睇得入」，修好之後 leaf 會回 `Token 無效或過期`，`load` 拿唔到資料。**本輪唔處理，唔放寬白名單**（放 `portal-` 字首入白名單等於把漏洞開返），另開任務。

### 4.1 順帶發現（**未修，等你決定**）

- **上游 sig 換票 `ecSigLogin` 會被白名單擋。** `Code.gs` 有 `ecSigLogin`（上層 `sig` 換本 leaf token，設計上免 token），但它**不在你給的白名單內**，修補後經 proxy 會 401。`cubsbadge/index.html` 目前**沒有**呼叫它（全檔 grep 零命中），所以唔影響現行前端；但如果有旅系統／團系統經 proxy 用它換票，會即刻斷。要唔要加 `ecSigLogin` 入白名單，請你決定（我建議加，因為它的授權是 HMAC sig 而唔係 session）。
- **`health／diagnose／checkSheets／getLoginMode` 在 leaf 只在 `doGet`（GET）有路由。** proxy 的 POST 分支會原樣 POST 上去，leaf 回 `Unknown action`。即係「匿名 `POST getLoginMode` → 200 但 `success:false, Unknown action`」。呢個係**既有行為**，同本漏洞無關，但會令你驗收時誤判，見 §5。
- **白名單只驗「有冇 token」，唔驗「token 是否有效」**（有效性由 leaf `validateToken()` 決定）。所以帶垃圾 token 嘅 `load` 會到上游，由 leaf 回 `Token 無效或過期`。要 proxy 自己驗 token 需要打多次上游，屬另一輪設計。

---

## 5. 部署後要重測的實際網址（請用你自己的環境測；我冇代你打真站）

⚠️ 你原本兩條「必須仍然可用」嘅 URL **假設 `getLoginMode` 回 `success:true`，實際唔會**（見 §3.2／§4.1）。請用下面嘅正確期望值。

**A. 必須 401（漏洞已封）**

```bash
curl -i "https://cubsbadge.vercel.app/api/proxy?action=load&troopId=0042"
curl -i "https://cubsbadge.vercel.app/api/proxy?action=getConfig&troopId=0042"
curl -i "https://cubsbadge.vercel.app/api/proxy?action=getAllUsers&troopId=0042"
# 期望：HTTP/2 401 + {"success":false,"code":"no_credentials","error":"需要登入"}
# 身體唔可以出現任何姓名／YMIS／履歷
```

**B. 必須仍然「通得到上游」（唔係 401）**

```bash
curl -i "https://cubsbadge.vercel.app/api/proxy?action=getLoginMode&troopId=0042"
# 期望：HTTP 200，身體係 leaf 回覆：
#   - 正常旅團：{"success":false,"error":"Token 無效或過期"}（leaf 對「有 apikey、無 token」的 getLoginMode 就係咁回，改前改後一樣）
#   - 直接入口已閂：{"success":false,"code":"DOWNSTREAM_CLOSED",…}
# 判斷準則：只要唔係 401 no_credentials，就代表白名單有放行（＝可用）
curl -i "https://cubsbadge.vercel.app/api/proxy?action=ecStatus&troopId=0042"
# 期望：200 {"success":true,"backendVersion":…,"role":"leaf",…}
curl -i "https://cubsbadge.vercel.app/api/proxy?action=ecGetModules&troopId=0042"
# 期望：200 {"success":true,"modules":[…]}
```

**C. 登入後主流程（用真帳號，瀏覽器 DevTools 睇）**

1. 開 `https://cubsbadge.vercel.app/` → 應該見到登入畫面（唔會再自動出成員名單）。
2. 「記住我」或重開頁（`localStorage['cubbadge_session_v2']` 30 日內）→ 應該直接入主頁、`load` 200、`me` 有值。
3. 登出再登入 → `action=login` 正常發 token。
4. 忘記密碼 → 收到電郵、可以改密。
5. 新成員「申請帳戶」→ 提交成功。
6. **預期會失敗**：由主系統 Portal 跳入（`?from=portal&ymis=…&role=…`）→ 會見到「Token 無效或過期」／載入失敗，屬 §4 已知事項。

**D. 未設 `TROOP_0042_APIKEY` 的旅團**（如有）

```bash
curl -i "https://cubsbadge.vercel.app/api/proxy?action=load&troopId=0042"   # 仍然必須 401
```

---

## 6. 部署與回滾

- 改動只有 Vercel function `api/proxy.js`，**不需要協調 GAS 部署次序**（leaf `Code.gs` 一行都冇改）。
- 部署後 Vercel function 即刻生效；舊版前端（cache）會見到「需要登入」而唔會拿到資料，屬預期。
- 回滾：把 `api/proxy.js` revert 到 `73d55c0` 版本再 deploy，即回到（有漏洞的）舊行為。

---

## 7. 記錄

- 2026-12-05：核實用戶報告；本機重現→修補→14 條迴歸測試＋反向驗證；記錄 2 個舊 test 需改寫、1 個 `ecSigLogin` 待決策、Portal 假 token 另案。
