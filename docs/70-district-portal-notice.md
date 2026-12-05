# 區系統（scout-district-portal）通知稿（貼上即用）

> Repo：`playerkousas-rgb/scout-district-portal`
> 背景：[66 §2.6](66-proxy-anonymous-audit-2026-12-05.md)、BOOK 側影響見 [68](68-book-authorization-audit.md)
> 優先度：**最高**（區層資料量最大、有領袖個資、有 8 個區共用同一份程式）
> 所有行號為 2026-12-05 `main` HEAD 實測結果，agent 仍應自行實測確認。

---

## 先講清楚：呢個系統嘅漏洞形態同 BADGE 唔同

| | BADGE 五兄弟 | scout-district-portal |
|---|---|---|
| proxy 有冇代注入身份？ | 有（`apikey` 由 server 注入，等於「代理身份」） | **有**（`PORTAL_<區>_APIKEY` 由 server 注入） |
| GAS 會唔會當 apikey = 用戶授權？ | **會**（所以匿名就讀到全旅） | **唔會** —— 所有管理 action 都另外要 `token` |
| 實際漏乜？ | 成員姓名／YMIS／進度／履歷 | **公開 action 原樣回吐整行，含領袖姓名／電話／電郵** |
| 要改邊？ | proxy 白名單 ＋ GAS 驗 token | **GAS 回應欄位白名單**（＋ proxy 補 action 白名單加固） |

所以：**唔可以照抄 BADGE 那套「注入前擋無 token」**。呢個系統的成員系統公開頁靠匿名 GET 讀資料，
一刀切加登入閘會即刻整死 member-portal 首頁。

---

## 已核實嘅事實（可直接引用）

**公開（免登入）GET 共 13 個**：`Code.gs:421-433` 的「公開（成員系統，唔使登入）」區塊有 12 個，
另外 `Code.gs:461` 的 `listPublicWarrants` 亦冇 token（掛在「管理系統」區塊內，但實質公開）：

```
getPublicInfo  getConfig  getSystem  listVenues  listItems
listCourseLinks  listCourses  listAllCourses  listCourseParams
listActivityNotices  listAnnouncements  listDistrictTroops  listPublicWarrants
```

逐個看過回應內容：

| action | 回應有冇個資 | 判斷 |
|---|---|---|
| `listActivityNotices` | **有**：`leaderName`、`leaderPhone`、`leaderEmail`、`note`（原樣 `Object.keys(r)` 全回） | 🔴 **要修** |
| `listCourseLinks` / `listAllCourses` | `contact`、`leader` 兩個自由文字欄；`contact` 慣例填查詢電話／電郵 | 🟠 要抽查實際內容 |
| `getConfig` / `getPublicInfo` | FPS 戶口名／號碼（區會收款，屬公開用途）；`budgetSheetUrl`（Google Sheet 網址含 gid） | 🟡 預算表要確認分享設定 |
| `listVenues` | `scienerLockId`（電子鎖 ID） | 🟡 公開唔需要，建議剝 |
| `getSystem` / `listItems` / `listCourseParams` / `listAnnouncements` / `listDistrictTroops` / `listPublicWarrants` | 無個人聯絡資料（`listPublicWarrants` 有姓名，屬委任公告本意） | ✅ |
| 其餘 30 個 action（`getActivityNotices`、`getTroopContacts`、`getVisitBoard`、`getPasscodes`、`getUsers` …） | 全部走 `requireLogin_`／`requireCardView_`／`requireCardEdit_` | ✅ 已安全 |

**另一個獨立問題：`app/api/proxy/route.ts` 冇 action 白名單。**
GET 與 POST 都係「除咗刪 `apiKey` 之外，原封不動轉發任何 action 並注入 `PORTAL_<區>_APIKEY`」（`route.ts:85-96`、`:196-200`）。
現時唔構成資料外洩，因為 GAS 側每個管理 action 都自己驗 token；但呢個 proxy 等於一個「匿名、帶 key 的萬用閘」，
一旦將來 GAS 加了一個忘記驗 token 的 action（BADGE 五兄弟就係咁中招），就會即刻外洩。
member-portal 的同類 proxy 已經有 `GET_ACTIONS` / `POST_FIELDS` 白名單（`member-portal/app/api/proxy/route.ts:21-31`），可直接照抄。

---

## 貼落去用嘅通知稿（整段複製）

```
你在 scout-district-portal 修一個「公開 endpoint 回吐領袖個資」問題（PDPO），並加固 proxy 的 action 白名單。

【範圍】主要改 apps-script/Code.gs；其次 app/api/proxy/route.ts。另加測試。
唔准改 Sheet 結構、唔准改任何資料、唔准改 API Key／env／部署 URL、唔准改權限卡（cards／perms）機制。

【背景】2026-12-05 全倉審計。呢個系統唔屬「GAS 當 apikey 係用戶授權」那類（管理 action 全部另外要 token），
所以唔可以照抄 BADGE 那套「注入前擋無 token」——成員系統公開頁靠匿名 GET，一刀切會整死首頁。
本輪只做兩件事：(A) 收窄公開回應欄位；(B) 補 proxy action 白名單作加固。

【事實（已 code review 核實，請先實測確認回傳欄位）】
1. Code.gs:421-433 doGet 的「公開（成員系統，唔使登入）」區塊有 12 個 action，
   加 Code.gs:461 的 listPublicWarrants（無 token 參數）＝ 13 個匿名可讀 action。
2. Code.gs:2892-2910 listActivityNotices_(p)：
       var list = readSheet_(SHEET.ACTIVITY_REQ);
       ...
       Object.keys(r).forEach(function (k) { o[k] = r[k]; });   ← 整行原樣回吐
3. Code.gs:2855-2890 submitActivityNotice_ 寫入的欄位包括
   leaderName、leaderPhone、leaderEmail、note（另外有 name 類欄位在 CIRCULARS 表，唔關本次）。
   ⇒ 匿名 GET listActivityNotices 就讀到所有提交過的領袖姓名＋電話＋電郵＋備註。
4. Code.gs:5615-5641 courseLinkPublic_ 公開回 contact、leader 兩個自由文字欄；:5638 逐班 fpsAccountNumber。
   公開係本意，但要確認 contact／leader 唔係「領袖個人手機／私人電郵」。若係，請一併遮罩。
5. Code.gs:1642-1653 listVenues_ 公開回 scienerLockId（電子鎖裝置 ID），公開頁唔需要。
6. app/api/proxy/route.ts:85-96（GET）與 :196-200（POST）冇 action 白名單，
   任何 action 都會被轉發並注入 PORTAL_<區>_APIKEY；現時靠 GAS 每個 action 自驗 token 頂住。

【要做】
A. 修 listActivityNotices_（核心）
   - 新增投影函數（建議名 publicActivityNotice_），公開只回：
       id、refCode、year、section、sections、nature、troop、activityName、
       startDateTime、endDateTime、location、membersCount、leadersCount、parentsCount、submittedAt
   - 公開【唔回】：leaderName、leaderPhone、leaderEmail、note，
     以及任何新增的 *_name／*_phone／*_email／*_contact 欄位（用「白名單」寫法，唔好用黑名單 delete）。
   - 已登入＋有 activity 卡權限的路徑（現時 getActivityNotices_ → requireLogin_ → listActivityNotices_({})）
     要仍然拿到完整欄位：把它改成 listActivityNotices_(p, { full: true })，或在投影函數加 second arg。
     ⚠️ 唔可以改 getActivityNotices 的 response 形狀（管理系統前端靠它）。
B. 加固 proxy action 白名單（照 member-portal 做法）
   - GET_ACTIONS = 現時 13 個公開 action（見上），其餘 GET → 403。
   - POST_FIELDS：login／staffLogin／requestPasswordReset／resetPassword／proxyMasterLogin
     ＋ submitVenueRequest／submitStockRequest／submitStockBatchRequest／submitActivityNotice／
     submitCourseReg／submitDistrictFeedback／submitVisitRequest。
     其餘 POST → 403（唔好靜靜轉發；管理 action 應由已登入前端照舊經同一 proxy 送 token，
     所以白名單要包含現時管理系統真正會用的 action —— 請先用 lib/api.ts 逐個核對，唔好靠估）。
   - GET_PARAM_WHITELIST：公開 GET 現時只需 districtCode／action，
     但 listActivityNotices 會用到 year／section／nature、listAnnouncements 用 pinnedOnly／limit／since，
     照實際需要列明；唔好全部放行。
C. 順手收窄（低風險、同一次 PR 做完）
   - listVenues_ 公開版剝 scienerLockId（管理版 getVenues_ 保留）。
   - 抽查 courseLinkPublic_ 的 contact／leader 實際值；若含個人手機／私人電郵，改為只回區會查詢方式。
D. 測試（新增，跟現有 scripts/test-*-gs.js 風格，或 proxy 用 node --test）
   1 匿名 listActivityNotices 回應【完全不含】leaderName／leaderPhone／leaderEmail／note
   2 匿名回應仍有 refCode／activityName／troop／startDateTime（功能未退化）
   3 有 token + activity 卡：仍可取到完整欄位
   4 匿名 getConfig／getPublicInfo：不含電話或電郵（FPS 戶口屬例外，逐欄列出理由）
   5 匿名 listVenues：不含 scienerLockId
   6 proxy：白名單以外 GET action → 403；白名單以內 → 正常轉發
   7 proxy：白名單以外 POST action → 403
   8 反向驗證：把投影函數改回 Object.keys 全回，測試 1 必須 fail

【硬性限制】
- 唔准刪任何資料、唔准改 Sheet 結構、唔准改 API Key／env／部署 URL。
- 唔准把「要登入」加落成員系統會用的公開 action（listVenues／listItems／listAnnouncements／
  listDistrictTroops／listCourseLinks／getPublicInfo／getConfig／getSystem）。
- 唔准動 checkToken_／requireLogin_／cardAccessOf_／Perms 機制（現時正確）。
- 交付：diff 摘要、修改前後的回應 JSON 對照（逐欄）、8 條測試結果＋反向驗證、CHANGELOG。
- PR 描述寫明：本次只收窄公開回應欄位＋proxy 白名單，唔改任何寫入或權限邏輯。
```

---

## 驗收（部署後你自己測，唔要讀到真個資）

```bash
# 1) 公開清單仍可用，但零個資（先睇 keys，唔好抄內容出嚟）
curl -s "https://<district>/api/proxy?districtCode=SKW&action=listActivityNotices" \
  | python3 -c "import json,sys; d=json.load(sys.stdin); rows=d.get('data') or []; print(sorted({k for r in rows for k in r}))"
#    期望：出現 refCode/activityName/troop/startDateTime…
#    期望：【唔出現】leaderName / leaderPhone / leaderEmail / note

# 2) 白名單以外 GET 必須 403
curl -s -o /dev/null -w "%{http_code}\n" \
  "https://<district>/api/proxy?districtCode=SKW&action=getUsers"
#    期望：403（唔係 200 之後靠 GAS 回「登入已過期」）

# 3) 白名單以內 GET 必須 200
curl -s -o /dev/null -w "%{http_code}\n" \
  "https://<district>/api/proxy?districtCode=SKW&action=getPublicInfo"
#    期望：200

# 4) 管理端（要 token + activity 卡）仍見完整欄位
curl -s -X POST "https://<district>/api/proxy" -H 'content-type: application/json' \
  -d '{"districtCode":"SKW","action":"getActivityNotices","token":"<你的token>"}' \
  | python3 -c "import json,sys; d=json.load(sys.stdin); r=(d.get('data') or [{}])[0]; print(sorted(r))"
#    期望：包含 leaderName（有權限的人本來就睇得到）
```

⚠️ 驗證唔好把真實姓名／電話貼入 issue、PR 或截圖；用 keys 清單比對就夠（零真實資料原則）。

---

## 同其他系統的界線

| 唔好做 | 原因 |
|---|---|
| ❌ 照抄 BADGE 的「注入前擋無 token」 | 區系統 GAS 唔當 apikey 係用戶授權；成員系統公開頁會即刻死 |
| ❌ 把 `listActivityNotices` 改成要登入 | member-portal 首頁靠它顯示活動知會（雖然 member-portal 的 GET 白名單已停用它，但區管理系統本身仍在用） |
| ❌ 動 `checkToken_`／權限卡 | 機制正確，唔關事 |
| ❌ 改 `listCourseLinks` 的收費／FPS 欄位 | 成員系統用嚟畫 QR，屬公開設計 |

---

## 進度

| 項目 | 狀態 |
|---|---|
| A. `listActivityNotices_` 欄位白名單 | ☐ |
| A. 管理端 `getActivityNotices` 保留完整欄位 | ☐ |
| B. proxy GET 白名單 | ☐ |
| B. proxy POST 白名單（先對齊 lib/api.ts） | ☐ |
| C. `listVenues` 剝 `scienerLockId` | ☐ |
| C. `courseLinkPublic_` 的 `contact`／`leader` 抽查 | ☐ |
| D. 8 條測試＋反向驗證 | ☐ |
| 部署後驗收（4 條 curl） | ☐ |
