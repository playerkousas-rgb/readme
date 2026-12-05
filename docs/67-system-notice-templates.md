# 逐系統通知稿（貼上即用）— proxy 代注入 key 資安修復

> 用法：每個系統開一個**新對話**（該 repo 內），把對應段落**整段**貼過去。
> 每段都已寫成「任務書」格式，Agent 唔需要你補充背景。
> 背景與證據見 [66-proxy-anonymous-audit-2026-12-05.md](66-proxy-anonymous-audit-2026-12-05.md)。
> 共用驗收準則見各段最後。

---

## 0. 貼之前你要決定嘅三件事

> ⚠️ **2026-12-05 修訂（第三輪）**：本檔的順序已過時，最新工作次序與可直接貼的兩份通知稿見
> **[69-badge-system-notice.md](69-badge-system-notice.md)**（BADGE 四兄弟）與
> **[70-district-portal-notice.md](70-district-portal-notice.md)**（區系統，第一優先）。
> 本檔保留作歷史記錄與逐系統行號索引。

1. **順序（已修訂）**：`scout-district-portal`（區層，第一優先）→ `scoutbadge` → `vsbadge` → `roverbadge` → `cubsbadge` 跟進。
   `troop-attendance`／`troop-portal` ×2 **已決定 DELETE**，只做臨時封堵或直接下線，不要投入正式修復；
   `scout-admin` 屬個人收件箱，低優先。
2. **`ecSigLogin` 是否加入白名單**（**只影響 cubsbadge**，其餘三個 repo 冇呢個 action）：建議加（授權來自 HMAC sig，唔係 session）。唔加就要接受「上游換票經 proxy 會 401」。
3. **Portal 假 token 是否放寬**：**一律唔放寬**。已記錄為「另開任務」（`from=portal` 跳轉會失效，屬預期）。

---

# 【1】scoutbadge — 最高風險（匿名 + 垃圾 token 都讀全團）

```
你在 scoutbadge 修一個資料外洩漏洞。本輪只改 api/proxy.js 同 apps-script/Code.gs 兩個檔（另加測試）；
唔准改其他系統、唔准改 Sheet 結構、唔准改 API Key／env／部署 URL。

【漏洞（程式碼核實；請先自行實測確認）】
1. api/proxy.js:46-62 將 'load','getConfig','getMembers','getOtherBadges' 放在 PUBLIC_ACTIONS
   → 完全匿名就可以過 proxy。
2. api/proxy.js:277 再代注入 server-side apikey。
3. apps-script/Code.gs:1113 requireAuthParams 見到 p.apikey === getApiKey() 就 ok:true。
4. apps-script/Code.gs:1703-1714 action==='load' 時，即使無 token 亦會 handleLoad(null)
   → 回傳 members / progress / flatProgress / logs / otherBadges。
結果：匿名 GET /api/proxy?action=load&troopId=<id> 回全團成員＋進度＋履歷。
另外 scoutbadge 連『有 token 但係垃圾』都照回（load 分支只驗「有 token 就 validateToken」，
無 token 就直接 handleLoad(null)），所以形態比 cubsbadge 更闊。

【要做】
A. api/proxy.js
   - 新增 PUBLIC_ACTIONS 白名單（保留真正公開入口：login / superLogin（已另有閘）/
     apply / requestPasswordReset / confirmPasswordReset / getLoginMode / health / diagnose /
     checkSheets / ecStatus / ecGetModules / getDownstreamAccess / submitFeedback /
     portalLogin（只由 verifyPortalSig 授權）/ getAllowLocalLogin / getRegistrySafe？←
     getRegistrySafe 會回 getMembers()，若佢只靠 apikey 才可留公開，否則移出）。
     由 'load' 起的所有資料讀取一律移出白名單。
   - 在『注入 apikey 之前』加：
       if (!PUBLIC_ACTIONS.has(action) && !payload.token) return 401 {code:'no_credentials'}
   - 保留現有 AUTH_ACTIONS 檢查（多一層）。
B. apps-script/Code.gs
   - doGet 的 action==='load'：冇 token → 拒絕（回 {success:false,error:'未授權'}）；
     token 無效 → 拒絕（唔可以 handleLoad(null) 回全團）。
   - doPost 的 load 路徑同樣：除非 (a) 有效 token，或 (b) 上游 HMAC sig，否則拒絕。
   - 唔好改 handleLoad 的資料形狀（前端靠它）。
C. 新增 test/proxy-whitelist.test.mjs，至少覆蓋：
   1 已登入（真 token）load 正常、me 不為 null
   2 login 正常
   3 忘記密碼兩個 action 正常
   4 apply 正常
   5 未設 TROOP_<id>_APIKEY 的旅團（只靠 token）正常
   6 匿名 load → 401，零成員資料、零上游請求
   7 匿名 getConfig → 401
   8 匿名 getAllUsers → 401
   9 垃圾 token（'x'）load → 拒絕（唔可以回 members）
  10 家長 sig bearer 經 GET load 仍可取自己子女範圍（唔可以整死）

【硬性限制】
- 唔准為咗留住 Portal 跳轉而放寬白名單（假 token 一律唔入白名單）。
- 唔准改 Sheet／env／Script Properties。
- 交付：diff 摘要、10 條測試結果（含『把 proxy 換回舊版會 fail』的反向驗證）、
  部署後要重測的網址清單、CHANGELOG（寫明「未登入首頁不再預載資料」「Portal 跳轉待另案」）。
```

---

# 【2】vsbadge — 只驗 token 長度，`token=x` 就讀全團

```
你在 vsbadge 修一個資料外洩漏洞。本輪只改 api/proxy.js 同 apps-script/Code.gs（另加測試）。

【漏洞（程式碼核實；請先實測確認）】
1. api/proxy.js:303-311：TOKEN_ACTIONS 只檢查 typeof token==='string' && 長度 4..4096
   → 任何人 `?token=x` 都過閘。
2. apps-script/Code.gs:1258-1262 badgeDoGet_ 的 'load'：只驗「有帶 apikey 就必須啱」，
   完全冇驗 token。
3. apps-script/Code.gs:1613-1650 handleLoad(authToken)：token 無效時 me 設 null，
   但 members / progress / logs / otherBadges 照回。
結果：GET /api/proxy?...&action=load&token=x → 全團資料。

【要做】
A. api/proxy.js：白名單制（PUBLIC_ACTIONS）+ 在注入 apikey 之前擋無 token 請求（401 no_credentials）。
   垃圾 token 唔可以只是『長度夠就放』—— 你可以選擇：
   (i) 由 GAS 嚴格驗（推薦，見 B），proxy 保持只擋「完全冇 token」；或
   (ii) proxy 先驗（要打一次上游，較貴）。
B. apps-script/Code.gs：
   - badgeDoGet_ 'load'：冇 token → 拒絕；token 無效 → 拒絕。唔可以回全團資料。
   - 保留：上游 sig（handleSignedRequest）／保留帳號 rescue token 的路徑。
C. 測試（test/proxy-whitelist.test.mjs）：8 條基本（見 scoutbadge 清單）＋
   『垃圾 token load 必須拒絕』＋『vs1. 封裝 session 仍正常』。

【硬性限制】唔准為 Portal 假 token 放寬白名單；唔准改 Sheet／env；交付 diff＋測試＋驗收網址＋CHANGELOG。
```

---

# 【3】roverbadge — `doGet` load 完全唔驗 token

```
你在 roverbadge 修一個資料外洩漏洞。本輪只改 api/proxy.js、api/roverbook.js、
apps-script/Code.gs（另加測試）。

【漏洞（程式碼核實）】
1. api/proxy.js:436-445 只驗 token 長度（'x' 都過）。
2. apps-script/Code.gs:1434-1441 doGet 'load'：註釋自認「allow load without apikey」，
   連 token 都冇驗 → 直接 handleLoad() 回全團。
3. api/roverbook.js:317 是第二條 inject apikey 的路，請一併審它的 ALLOWED_ACTIONS 是否含資料讀取。

【要做】同 vsbadge 的 A／B／C 完全一樣；另外：
- api/roverbook.js：確認只 allowlist login/logout/load/submitPending 之類，且必帶 token。
- BOOK 對接（ROVERBOOK repo）讀取路徑要保持可用 → 修完要實測 BOOK→BADGE load。

【硬性限制】同上。交付要列明 ROVERBOOK 那邊要重測哪一條。
```

---

# 【4】troop-attendance — 最嚴重（出席紀錄 + 前端自報身份）

```
你在 troop-attendance 修兩個相關漏洞。本輪只改 api/proxy.js 同 gas/Code.gs（另加測試）。

【漏洞（程式碼核實）】
A. 匿名可讀（proxy 代注入 key）
   api/proxy.js:13-29 ALLOWED_ACTIONS 含 getMembers / getAttendance / getMatrix / getMemberDetail /
   getBranches / getPatrols 等，並且冇任何 token 閘；api/proxy.js:90-91 直接
   target.searchParams.set('token', authToken) 及 .set('api_key', troop.apikey)。
B. 更嚴重：GAS 信任「前端自報身份」
   gas/Code.gs:196-213 getCaller()：token 無效時，只要 from==='portal' && ymis && role 就當已登入，
   而 gas/Code.gs:110-112 isLeaderRole(role) 對任意字串都成立（無角色白名單）。
   → ?action=getAttendance&from=portal&ymis=0000000099&role=admin 即讀全團出席紀錄。
這是「未經授權讀取未成年人活動紀錄」，請當最高優先。

【要做】
A. api/proxy.js 改成白名單制：只保留 login / logout / getLoginMode / getMemberByCredentials
   （登入查詢）作公開；其餘一律要有 token，否則 401 no_credentials，而且要在注入 key 之前擋。
   initSheet / importMembers / syncMembers 另外收做「只有領袖 token」。
B. gas/Code.gs getCaller()：刪除 from==='portal' 自報身份分支（或改成必須附上游 HMAC sig）。
   role 一律由 Sheet 內的用戶紀錄推導，唔准信 request 傳入的 role。
C. 測試：8 條基本＋
   - 匿名 getAttendance → 401
   - ?from=portal&role=admin 偽造 → 拒絕
   - 有效 session token getAttendance 正常（唔可以整死前端）
   - 成員只可讀自己出席（enforceMemberScope 行為不變）

【硬性限制】唔准改 Sheet 結構；唔准改 API Key；交付 diff＋測試＋驗收網址＋CHANGELOG，
並在 PR 說明「舊 Portal 直入（from=portal）會失效，需改真登入」。
```

---

# 【5】troop-portal ／ troop_portal — Proxy 只認 apikey，無 session 閘（需先確認對外狀態）

```
你在 troop-portal（Next + TS）審核並修補一個可能的資料外洩。先做確認，再改。

【疑點（程式碼核實，未實測）】
1. lib/proxy.ts:127-176 handleProxyGet/handleProxyPost：只要 TROOP_<id>_APIKEY 存在，
   任何 body（含 {action:'load'|'dbInfo'}）都照轉發，冇 session 檢查。
2. apps-script/Code.gs:1258-1262：load 只認 apikey，key 啱即當 server 身份。
   GAS 的 ACTIONS 含 load / loadTables / dbInfo / getAllUsers 等。
3. JS 版 troop_portal/api/proxy.js:154-199 有 GAS_WHITELIST + inject apikey，
   GAS 有 need_auth 例外清單，需實測哪幾條真的免登入。

【第一步（先做，唔改 code）】
- 用本機／預覽環境實測：匿名 POST /api/proxy {action:'load', table:'Users'} 及 {action:'dbInfo'}，
  記錄實際回應（有無個資）。把結果寫入報告。
- 檢查 APPROVED_TROOPS 是否仍對外開放；如已停用，記錄「已下線」即可。

【第二步（若證實可匿名讀）】
- 兩個版本都改成：白名單外必須有有效 session（proxy 自己驗，或 forwarded 給 GAS 驗），
  在注入 apikey 之前擋；保留 status 作公開健康檢查。
- 測試：匿名 load／dbInfo → 401；有效 session 正常；未設 key 旅團行 token 路徑正常。

【硬性限制】唔准把假 token 入白名單；交付 diff＋實測前後對照＋驗收網址＋CHANGELOG。
```

---

# 【6】scout-district-portal — 公開「活動知會」回吐領袖聯絡（PDPO）

```
你在 scout-district-portal 修一個「公開 endpoint 回吐個資」問題（唔屬於 proxy 注入型）。
本輪只改 apps-script/Code.gs 的 listActivityNotices_（另加測試）；唔准改 Sheet。

【疑點（程式碼核實）】
- doGet 將 listActivityNotices 列為『公開（成員系統，唔使登入）』
  （apps-script/Code.gs:381-415 的公開分支）。
- listActivityNotices_（apps-script/Code.gs:2892-2910）直接 readSheet_(SHEET.ACTIVITY_REQ)
  再 Object.keys(r) 原樣回所有欄位。
- submitActivityNotice_（2855-2888）寫入的欄位含 leaderName / leaderPhone / 聯絡方式。
→ 即公開清單可能回吐領袖姓名＋電話。

【要做】
1. 先確認：實測該 public action 回傳的欄位清單（列出哪幾欄係個資）。
2. 修：加欄位白名單（只回活動名稱／日期／地點／section／refCode 等非個資欄位）；
   領袖聯絡只在「已登入＋有卡片權限」的情境回傳。
3. 測試：公開清單不含 leaderName/leaderPhone；管理端（有 token／有權限）照樣見到。

【硬性限制】唔准刪資料、唔准改 Sheet 結構；交付 diff＋前後欄位對照＋CHANGELOG。
```

---

# 【7】cubsbadge — 跟進（PR #38 之後）

```
cubsbadge 已完成白名單修復（PR #38 / docs 65）。本輪只做跟進，唔准再改 api/proxy.js 的閘：

1. 改寫 test/api.test.mjs 兩個舊 test（它們是用「匿名 getConfig」「匿名 load」做樣本，舊行為本身就是漏洞）：
   - 「apikey 未設定但唔敏感的 action 照行」→ 改成帶 token
   - 「/a/<domain>/ 網址 → 公開格式」→ 改成帶 token 的 load
2. 決定 ecSigLogin 是否加入 PUBLIC_ACTIONS（建議加，授權來自 HMAC sig）。
3. 另開任務處理 index.html:1367 的 Portal 假 token（currentToken='portal-'+Date.now()）。
   修法方向：Portal 跳轉要帶真 token 或改走 /api/super 換票，永遠唔可以靠 proxy 代注入 key。
```

---

## 共用驗收準則（每個系統都照呢個寫）

```bash
# 必須 401（漏洞已封）
curl -i "https://<app>/api/proxy?action=load&troopId=<id>"
curl -i "https://<app>/api/proxy?action=getConfig&troopId=<id>"
curl -i "https://<app>/api/proxy?action=getAllUsers&troopId=<id>"
# 垃圾 token 亦必須拒絕
curl -i "https://<app>/api/proxy?action=load&troopId=<id>&token=x"

# 必須仍然可用（唔係 401 no_credentials 就算通）
curl -i "https://<app>/api/proxy?action=getLoginMode&troopId=<id>"
# 注意：回 {"success":false,"error":"Token 無效或過期"} 是正常的（後端對「有 key、無 token」的標準回應）
```

**測試要有反向驗證**：把 proxy 換回修補前版本，新測試必須 fail（證明測試抓得到漏洞）。

---

## 通知進度追蹤表（自己填）

| 系統 | 已通知 | 已修 | 已驗收 | 備註 |
|---|---|---|---|---|
| cubsbadge | ✅ | ✅ PR #38 | ⏳ 待部署驗收 | 2 個舊 test 待改寫 |
| scoutbadge | ☐ | ☐ | ☐ | 最高風險 |
| vsbadge | ☐ | ☐ | ☐ | |
| roverbadge | ☐ | ☐ | ☐ | ROVERBOOK 要重測 |
| troop-attendance | ☐ | ☐ | ☐ | 含自報身份漏洞 |
| troop-portal | ☐ | ☐ | ☐ | 先確認是否對外 |
| troop_portal (JS) | ☐ | ☐ | ☐ | 先確認是否對外 |
| scout-district-portal | ☐ | ☐ | ☐ | 公開清單欄位白名單 |
| CUBSBOOK / SCOUTBOOK / VSBOOK / ROVERBOOK | ☐ | — | ☐ | 只需修復後重測 |
