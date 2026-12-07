# 1.0 全倉「proxy 代注入 key」匿名讀取審計（2026-12-05）

> 觸發事件：`cubsbadge` `GET /api/proxy?action=load&troopId=0042` 匿名回傳全體成員資料（已修，見 [65](65-cubsbadge-proxy-whitelist-fix.md)／PR #38）。
> 本文回答一個問題：**「應該只有 BADGE 受影響？」**
> 答案：**唔止 BADGE。** 同一個漏洞形態起碼存在喺 **4 個 BADGE ＋ 1 個出席系統**；另有 **3 個系統屬「另一種機制、同一後果」**（未登入可讀個資）。

---

## 0. 核實方法與界線（請先讀）

| 項目 | 做法 |
|---|---|
| 掃描範圍 | 93 個 repo 全樹（GitHub API `git/trees?recursive=1`，2026-12-05 快照） |
| 讀了什麼 | 所有 `api/**`、`app/api/**`、`*.py`、`*.ts` 後端檔（875 個），＋ 每個系統嘅 `apps-script/Code.gs` 入口（`doGet`／`doPost`） |
| 驗證深度 | **程式碼層核實（code review）**，逐條標 `檔案:行號`。**冇**對任何正式站發過請求，**冇**讀過任何真實旅團／學員資料 |
| 唔算「已實測」 | 凡本文寫「需確認」，即係程式碼上有疑點但未跑實測；請該系統自己驗 |
| **唔包（重要）** | 本文只查**入口**（`doGet`／`doPost` 的憑證閘與 proxy 白名單）。**冇**逐個 action 讀內部授權判斷（例如 `getRoleLevel(x.role)<N` 是否寫對、handler 有無收窄可見範圍）。該層當時**完全未審**，見 [71 §6](71-post-fix-verification-2026-12-06.md#6-覆蓋範圍聲明重要)。 |

### 漏洞形態（三種，勿混淆）

| 形態 | 機制 | 後果 |
|---|---|---|
| **A. proxy 代注入 key（cubsbadge 那種）** | 匿名請求 → proxy 自己加 server-side `apikey` → 上游 GAS 見 key 啱＝當「可信 server」→ 回全部資料 | 匿名可讀全團個資 |
| **B. token 只驗「有冇」唔驗「真偽」** | proxy 只檢查 `token` 長度 ≥4，垃圾字串都過；GAS 收到無效 token 仍回資料（或只把 `me` 設 null） | 任何人 `?token=x` 就讀全團 |
| **C. 後端本身將「公開」與「個資」撈埋一齊回** | 公開 endpoint 回未經欄位白名單的整行（含電話／名牌） | 匿名可讀個資，但唔經 proxy 注入 |

---

## 1. 結論總表

| # | 系統 (repo) | 形態 | 匿名可讀什麼 | 風險 | 判斷依據 |
|---|---|---|---|---|---|
| 1 | **cubsbadge** | A | 全團成員／履歷／進度 | 🔴 已修 | PR #38（本分支） |
| 2 | **scoutbadge** | A＋B | 全團成員、進度、待批、履歷 | 🔴 **最高** | `api/proxy.js:46-62` `load` 在 `PUBLIC_ACTIONS`；`apps-script/Code.gs:1113` `requireAuthParams` 認 apikey；`1703` load 只驗「有 token 就驗」，無 token 照 `handleLoad(null)` |
| 3 | **vsbadge** | B | 全團成員、進度、履歷、其他獎章 | 🔴 高 | `api/proxy.js:303` 只驗 token 長度；`apps-script/Code.gs:1258-1262` `badgeDoGet_` 無 token 檢查，`handleLoad(token)` 無效時只回 `me:null`（`1613-1650`） |
| 4 | **roverbadge** | B | 全團成員、進度、待批 | 🟠 中高 | `api/proxy.js:436-442` 只驗長度；`apps-script/Code.gs:1434-1441` `doGet` load **完全唔驗 token**（註釋自認「allow load without apikey」） |
| 5 | **troop-attendance** | A＋自報身份 | **全部出席紀錄＋成員名單** | 🔴 高 | `api/proxy.js:13-29` allowlist 無 token 閘、`90-91` 直接加 `api_key`；`gas/Code.gs:196-213` `getCaller` 接受前端自報 `from=portal&ymis&role`（`role` 無白名單） |
| 6 | **troop-portal**（Next/Ts） | A（無 session 閘） | 全旅資料庫（含 Users） | 🟠 需確認 | `lib/proxy.ts:127-176` 任何 body 只要 `TROOP_<id>_APIKEY` 存在就轉發；`apps-script/Code.gs:1260` `load` 只認 apikey；`ACTIONS` 含 `load`／`dbInfo` |
| 7 | **troop_portal**（JS 版） | A | 旅資料（視 GAS 版本） | 🟡 需確認 | `api/proxy.js:154-199` 白名單＋inject apikey；GAS 對匿名+apikey 有 `need_auth` 例外清單，需實測 |
| 8 | **scout-district-portal** | C | 活動知會**整行**（含領袖姓名／聯絡） | 🟠 需確認 | `doGet` 公開 `listActivityNotices` → `Code.gs:2892-2910` `readSheet_(ACTIVITY_REQ)` 原樣回所有欄位 |

### 不受影響（已核實有閘）

| 系統 | 為什麼安全 |
|---|---|
| **vs_portal** | `api/proxy.js:246-254` **每個** action 先 `authenticate()`（server 向後端驗 session），失敗即 401；寫入另加 HMAC `signedPost`；`api/progress.js:288-254` 同。 |
| **member-portal** | `app/api/proxy/route.ts:587` GET 只准 9 個公開讀 action；POST 有 `POST_FIELDS` 欄位白名單＋honeypot＋限流。**冇**「代注入 key 讀 PII」路徑。 |
| **scout-admin** | `api/admin.js:178` `SUPER_KEY` 有設時，**所有** list／寫回都要有效 signed session（24h）。⚠️ 例外：`SUPER_KEY` 未設＝`auth:'off'`＝無閘（見 §4 提醒）。 |
| **CUBSBOOK／SCOUTBOOK／VSBOOK／ROVERBOOK** | 作為**下游 caller**，`api/*badge.js` 只 allowlist `login/logout/load/submitPending` 並強制帶 token；本身唔會匿名讀個資。**但** 佢哋經 BADGE 讀資料，所以要跟 BADGE 一齊重測。 |
| website／scout-circulars／event／course／DGA／HM20C／code／birddex3／AvianDex／drawtheroute 等 | 無 `/api/proxy` 形態、無「代注入 apikey 讀個資」路徑。 |

---

## 2. 逐條證據（可直接貼畀該系統）

### 2.1 scoutbadge — 最高風險（形態 A ＋ B）
```
api/proxy.js:46-62   PUBLIC_ACTIONS 含 'load','getConfig','getMembers','getOtherBadges' → 匿名直接過 proxy
api/proxy.js:277     inject：target.searchParams.set('apikey', troopConfig.apikey)
apps-script/Code.gs:1113-1122  requireAuthParams：p.apikey === getApiKey() 即 ok:true
apps-script/Code.gs:1703-1714  action==='load' → 無 token 亦 handleLoad(null) → 回 members/progress/logs
```
**為何比 cubsbadge 更嚴重**：cubsbadge 至少 GAS `doGet` 會擋垃圾 token；scoutbadge 連「有 token 但無效」都照回資料。

### 2.2 vsbadge — 形態 B
```
api/proxy.js:303-311   只檢查 typeof token==='string' && length 4..4096 → 'x' 都過
apps-script/Code.gs:1258-1262  badgeDoGet_：load 只驗「若帶 apikey 就必須啱」，冇 token 檢查
apps-script/Code.gs:1613,1645  handleLoad(authToken)：tokenYmis=validateToken() 為 null 時 me=null，但 members/progress/logs 照回
```
即：`GET /api/proxy?…&action=load&token=x` → 全團資料。

### 2.3 roverbadge — 形態 B（＋第二條路要一併審）
```
api/proxy.js:436-445    只驗 token 長度
apps-script/Code.gs:1434-1441  doGet load：只驗「有 apikey 就要啱」，完全唔驗 token
api/roverbook.js:317    BOOK 對接第二條路，自己 inject apikey（ALLOWED_ACTIONS 要一併審）
```
roverbadge 的 proxy 有 `TOKEN_ACTIONS` 閘（擋到完全匿名），但 `token=x` 就通。

### 2.4 troop-attendance — 形態 A ＋「自報身份」（1.0 最嚴重）
```
api/proxy.js:13-29   ALLOWED_ACTIONS 含 getMembers/getAttendance/getMatrix/…，無 token 閘
api/proxy.js:90-91   target.searchParams.set('token', authToken) / .set('api_key', troop.apikey)
gas/Code.gs:196-213  getCaller：token 無效時退而信 from==='portal' && ymis && role
gas/Code.gs:110-112  isLeaderRole(role) 接受任意傳入字串（無白名單）
```
即：`?action=getAttendance&from=portal&ymis=0000000099&role=admin` → 全部出席紀錄（未成年人活動紀錄）。
**注意**：這條與 cubsbadge 不同源 —— 是這個系統自己把「前端自報身份」當成登入。

### 2.5 troop-portal / troop_portal — 形態 A（需確認是否仍對外開放）
```
troop-portal: lib/proxy.ts:127-176  任何 body 只要 TROOP_<id>_APIKEY 存在就轉發
troop-portal: apps-script/Code.gs:1258-1262  load 只認 apikey（key 啱即當 server）
troop_portal: api/proxy.js:154-199  白名單 + inject apikey；GAS 匿名+apikey 有 need_auth 例外清單 → 需實測
```

### 2.6 scout-district-portal — 形態 C
```
apps-script/Code.gs:381-415  doGet 公開 action（只需 API Key，proxy 代注入）
apps-script/Code.gs:2892-2910 listActivityNotices_ → readSheet_(ACTIVITY_REQ) 原樣回所有欄位
apps-script/Code.gs:2855-2888 submitActivityNotice_ 寫入嘅欄位含 leaderName / leaderPhone
```
即：公開「活動知會」清單會回吐領袖姓名＋聯絡。屬 PDPO 問題，唔經 proxy 注入。

---

## 3. 修復準則（所有系統同一套，唔好各寫各）

1. **白名單制，唔好黑名單**（= [PLAYBOOK F5](../PLAYBOOK.md)）。`PUBLIC_ACTIONS` 以外，無 token → **401**，而且要在「注入 apikey 之前」擋。
2. **`token` 只驗「有冇」仍不足**（形態 B）：要麼 proxy 自己驗（貴），要麼 **GAS 端 `doGet` 對 `load` 類一定要驗 token 真偽，無效即拒絕，唔可以只把 `me` 設 null 而照回資料**。
3. **GAS 唔可以「見 apikey 啱就當用戶」**：`apikey` = 代理身份，唔等於任何人的授權。凡「讀個人資料」的 action，`apikey` 只可開「無個資」的讀取。
4. **刪除所有「前端自報身份」路徑**（`from=portal&ymis&role` 這類）。要嘛真 token，要嘛上游 HMAC `sig`。
5. **公開 endpoint 一律欄位白名單**（唔好整行 `readSheet()` 回吐）。
6. 修完要**保留**：登入／忘記密碼／申請帳戶／seed 未設 key 的旅團（靠 token 運作）。
7. UI 行為改變（未登入唔再預載資料）要寫入該 repo 的 CHANGELOG。
8. Portal 假 token（前端自造 `portal-<timestamp>`）一律唔可以入白名單。

---

## 4. 順帶提醒（唔屬本次漏洞，但同一次掃描發現）

- **scout-admin**：`SUPER_KEY` 未設時 `auth:'off'`＝無密碼門，任何人可用 `/api/admin?action=list` 讀收件匣。請確認正式環境 `SUPER_KEY` 已設。
- **troop-attendance** 的 `ALLOWED_ACTIONS` 中，`initSheet`／`importMembers`／`syncMembers` 亦在同一張代理白名單 → 修白名單時順手把它們收去「只有有效 session」。
- 所有系統都用 `getLoginMode` 作驗收指標：**它回 `success:false, Token 無效或過期` 是正常的**（見 [65 §3.2](65-cubsbadge-proxy-whitelist-fix.md)），判準應為「唔係 401 `no_credentials`」。

---

## 5. 交付物

- 本文：受影響清單＋證據＋修復準則。
- [67-system-notice-templates.md](67-system-notice-templates.md)：**逐系統「貼上即用」的通知對話稿**（每個 repo 一段，含要改的檔案、測試、驗收 curl）。
