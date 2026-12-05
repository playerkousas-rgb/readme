# BADGE 系統通知稿（逐個 repo 貼上即用）

> 對象：`scoutbadge`（最嚴重）、`vsbadge`、`roverbadge`、`cubsbadge`（跟進）。
> 背景與三種漏洞形態：[66 §2](66-proxy-anonymous-audit-2026-12-05.md)。BOOK 側的連帶影響見 [68](68-book-authorization-audit.md)。
> 所有行號皆為 2026-12-05 `main` HEAD 的實測結果（`gh api` 原文），agent 仍應自行實測確認。
>
> **已決定唔做**：`troop-attendance`（會 delete，只做臨時封堵或直接下線）、`troop-portal` ×2（舊系統會 delete）、
> `scout-admin`（個人收件箱，管理員自己用，低優先）。

---

## 貼之前：三個統一決定

1. **白名單制，唔好黑名單**。白名單以外、又冇憑證 → 401 `no_credentials`，而且一定要在**注入 apikey 之前**擋。
2. **「憑證」唔止 session token**。以下三種都算有授權，唔可以一刀切擋：
   - 本地 session `token`
   - 上游簽名 `sig` + `sig_ts` + `sig_nonce`（旅／團系統打落嚟）
   - 家長／Portal sig（`childId` + `sub` + `scope` + `exp` + `sig`，scoutbadge 專有）
3. **唔准為 Portal 假 token（`portal-<timestamp>`）放寬白名單**。跳轉失效係已知代價，另開任務。

⚠️ **唔好照抄 `ecSigLogin`**：`ecSigLogin` **只有 cubsbadge** 有（`Code.gs:982`）。另外三個 repo 冇呢個 action，寫入白名單只會多一條死路。

---

# 【1】scoutbadge — 最嚴重（匿名 load ＋ apikey-only 的 getRegistrySafe）

```
你在 scoutbadge 修一個匿名資料外洩漏洞（2026-12-05 PDPO 事件延伸）。

【範圍】只改 api/proxy.js、apps-script/Code.gs，另加 test/proxy-whitelist.test.mjs。
唔准改其他 repo、Sheet 結構、API Key／env／Script Properties／部署 URL。

【漏洞（已 code review 核實，請先自行實測確認）】
1. api/proxy.js:46-63 PUBLIC_ACTIONS 含 'load'、'getMembers'、'getConfig'、'getOtherBadges'、'getRegistrySafe'。
2. api/proxy.js:160-175 sanitizeForwardPayload() 無條件寫入 forward.apikey = troopConfig.apikey
   （註釋自認「The API key is always added here」）；:289 getUpstream() 再以 query 帶上 apikey。
   ⇒ 匿名請求會借用 server-side TROOP_<id>_APIKEY。
3. apps-script/Code.gs:1104-1122 requireAuthBody/requireAuthParams 只要 apikey === getApiKey() 就 ok，
   但「apikey」＝代理身份，唔等於用戶授權。
4. apps-script/Code.gs:1703-1714 doGet action==='load'：無 token 時 loadUser 為 null，
   但照樣 handleLoad(null)。
5. apps-script/Code.gs:3205-3234 handleLoad：loadUser=null 時 members 回全旅、
   progress／flatProgress 回全部人，logs 因為 getLogRecordsList(null,false,undefined) 的
   過濾條件 `if(!isReviewer && viewerScoutId && ...)` 對 null 不生效 ⇒ 回【全部人】的活動履歷。
6. 第二條匿名路：apps-script/Code.gs:1785-1787 getRegistrySafe 只檢查 apikey，
   而 proxy 會代注入 apikey ⇒ 匿名可拿到 getMembers() 全份名單。

【要做】
A. api/proxy.js 改白名單制
   - PUBLIC_ACTIONS 只保留：login / apply / requestPasswordReset / confirmPasswordReset /
     getLoginMode / ecStatus / health / healthCheck / portalLogin（已由 verifyPortalSig 授權）/
     getDownstreamAccess / getAllowLocalLogin / submitFeedback。
   - 由 'load' 起的所有資料讀取（load / getMembers / getConfig / getOtherBadges /
     getRegistrySafe / getServiceRecords / getLogRecords / getLogRequests / getAllUsers …）全部移出白名單。
   - 在呼叫 sanitizeForwardPayload()【之前】加閘（位置大約是現時 :564 的 action set 檢查之後）：
       const hasToken = typeof payload.token === 'string' && payload.token.length > 0;
       const hasUpstreamSig = !!(payload.sig && payload.sig_ts && payload.sig_nonce);
       const isPortalSig = !!(payload.childId && payload.sub && payload.scope && payload.exp && payload.sig);
       if (!PUBLIC_ACTIONS.has(action) && !hasToken && !hasUpstreamSig && !isPortalSig) {
         return fail(res, 401, '需要登入', 'NO_CREDENTIALS');
       }
   - 保留原 AUTH_ACTIONS 檢查作第二層（佢只係 set 查核，唔算憑證閘）。
   - 唔好改 PASSWORD_RESET_PUBLIC_ACTIONS 的剝欄位邏輯（現時正確）。
B. apps-script/Code.gs doGet
   - action==='load'：冇有效 token／有效 sig → 直接拒絕（唔可以 handleLoad(null)）。
   - 保留家長 sig bearer 與上游 sig 兩條路徑（現時 :1710-1713 的 parent 分支要保留）。
C. apps-script/Code.gs doPost（堵第二層）
   - :1928-1945 現時已經係「冇 user 就 401」，屬正確，請確認 load 唔會繞過呢段。
   - :1947-1950 getRegistrySafe 只認 apikey 的設計要收窄：改成 apikey + 有效領袖 token 並存，
     或直接移出 proxy 白名單（本項 A 已處理代理面，GAS 面請一併收緊）。
D. 連帶越權（BOOK 系列靠佢讀資料，請一併修）
   - :1954 getOtherBadges 與 :1967 getServiceRecords 直接使用 body.targetScoutId，
     冇「是否本人或領袖」檢查 ⇒ 任何已登入團員可讀【他人】的獎章／服務紀錄。
     （家長分支 :1129-1140 已有 canSee 檢查，屬正確樣板，請照抄去一般用戶分支。）
     加：targetScoutId 缺省＝自己；非領袖且 targetScoutId !== 自己 → 403。
E. 測試 test/proxy-whitelist.test.mjs（至少 12 條）
    1 真 token 的 load 正常（me 非 null）
    2 login 無 token 正常
    3 requestPasswordReset / confirmPasswordReset 無 token 正常
    4 apply 無 token 正常
    5 getLoginMode / ecStatus 無 token 正常
    6 匿名 load → 401，且【零上游 fetch】（用 fetch stub 計數，必須為 0）
    7 匿名 getRegistrySafe → 401（唔可以有 members）
    8 匿名 getConfig → 401
    9 匿名 getAllUsers → 401
   10 垃圾 token 'x' 的 load → 401 或 GAS 拒絕（唔可以回 members）
   11 上游 sig（sig+sig_ts+sig_nonce）無 token 的 load → 放行（唔可以整死旅系統）
   12 團員 A 用自己 token + targetScoutId=B 讀 getServiceRecords → 403（修 D 之後）
   13 家長 sig bearer 經 GET load 仍可取自己子女
F. 反向驗證：把 api/proxy.js 換回修補前版本，第 6–10 條必須 fail。

【硬性限制】
- 唔准改 handleLoad 的回應結構（前端與 SCOUTBOOK 靠它）。
- 唔准改 Sheet 結構／env／Script Properties。
- 交付：diff 摘要、13 條測試結果＋反向驗證結果、部署後要重測的網址、CHANGELOG
  （寫明「未登入首頁不再預載資料」「成員不能再讀他人獎章／服務紀錄」「舊 Portal 跳轉待另案」）。
```

**為何要一齊修 D**：`SCOUTBOOK/api/scoutbadge.js:466-484` 現時把前端自報的 `ymis` 直接當 `target_ymis` 送去
`getServiceRecords`。BADGE 側不收窄，BOOK 側就算寫得再好都讀得到他人紀錄。

---

# 【2】vsbadge — `token=x` 就讀全團

```
你在 vsbadge 修一個資料外洩漏洞。

【範圍】只改 api/proxy.js、apps-script/Code.gs，另加 test/proxy-whitelist.test.mjs。

【漏洞（已 code review 核實）】
1. api/proxy.js:55 PUBLIC_ACTIONS 已正確（login/apply/getLoginMode/ecStatus/requestPasswordReset/completePasswordReset）。
2. api/proxy.js:57-68 TOKEN_ACTIONS 含 'load'，但 :303-311 的閘只檢查
   `typeof data.token === 'string' && 長度 4..4096` ⇒ 傳 token='x' 就過閘。
3. api/proxy.js:325 之後注入 effectiveApikey；:296-300 GET 會帶 action/apikey/token 落 GAS。
4. apps-script/Code.gs:1256-1269 badgeDoGet_ action==='load'：只驗「有帶 apikey 就要啱」，
   完全冇驗 token ⇒ 直接 handleLoad(params.token)。
5. apps-script/Code.gs:1613-1655 handleLoad(authToken)：token 無效時 me=null，
   但 members／progress／flatProgress／otherBadges 全部照回，
   而 :1652 的 `logs:getLogRecordsList()` 冇任何限制 ⇒ 回【全部人】的活動履歷。
6. 連帶：:2261-2266 handleGetOtherBadges(ymis) 與 :1318 getOtherBadges(target_ymis||ymis) 冇本人／領袖檢查。

【要做】
A. api/proxy.js
   - 保留現有 PUBLIC_ACTIONS（已經係白名單制）。
   - 把 :303-311 的「長度檢查」升級為實質閘：
       · 仍保留 `vs1.` 封裝 session 的解封路徑（:305-311，現時正確，唔可以拆）
       · 非 `vs1.` 的 token：起碼要在注入 apikey 之前確認「有 token」，
         並由 GAS 側做最終驗證（見 B）；proxy 唔需要自行驗 token 真偽。
   - 檔尾 export PUBLIC_ACTIONS / TOKEN_ACTIONS 供測試用（如未 export 請加）。
B. apps-script/Code.gs
   - badgeDoGet_ 'load'：冇 token → 拒絕；token 無效（validateToken 回 null）→ 拒絕。
     （現時 badgeDoGet_ 連 requireAuthParams 都冇，要靠 proxy 注 key；呢個假設已經唔安全。）
   - handleLoad：member 只回自己（members 只留本人或直接不回 members）、
     logs 用 `getLogRecordsList(viewerYmis, isReviewer)`；領袖維持全團。
     ⚠️ 保留 `me` 欄位形狀，唔好改前端契約。
   - getOtherBadges：非領袖且 target_ymis !== 自己 → 403。
   - 保留：上游 sig（:1209-1253 handleSignedRequest）、中央登入 super_ticket（:1278）、
     apply／忘記密碼兩條公開路徑、`ALLOW_LOCAL_LOGIN` 閘。
C. 測試（12 條，同 scoutbadge 1-10 條對應，另加）
   11 垃圾 token 'x' 的 load 必須拒絕（唔可以回 members／logs）
   12 `vs1.` 封裝 session 仍正常（唔可以整死中央登入）
   13 團員 token 的 load 只見自己 logs

【硬性限制】唔准為假 token 放寬白名單；唔准改 Sheet／env；
交付 diff、測試結果＋反向驗證、驗收網址、CHANGELOG（寫明「成員預設只見自己履歷」）。
```

---

# 【3】roverbadge — `doGet` load 連 token 都唔驗

```
你在 roverbadge 修一個資料外洩漏洞。

【範圍】只改 api/proxy.js、api/roverbook.js、apps-script/Code.gs，另加測試。

【漏洞（已 code review 核實）】
1. api/proxy.js:89 PUBLIC_ACTIONS 已正確；:91-110 TOKEN_ACTIONS 含 'load'。
2. api/proxy.js:436-445 的閘只檢查 token 長度 4..4096（除非走 SIG_ACTIONS）⇒ token='x' 過閘。
3. api/proxy.js:458 之後注入 effectiveApikey。
4. apps-script/Code.gs:1434-1441 doGet action==='load'：註釋自認
   「allow load without apikey」，實際連 token 都冇驗，直接 handleLoad()。
5. apps-script/Code.gs:1933-1990 handleLoad() 冇參數：progress／otherBadges／
   members（連帶每人自己嗰份進度）全部回；:2766-2770 handleGetLogRecords → getLogRecordsList()
   （:2747）無過濾，回全表。
6. 第二條注入路：api/roverbook.js:317 `payload.apikey = troop.apikey`。
   請確認其動作集合只有 login/logout/load/requestComplete（:280-291），冇其他資料讀取放行。

【要做】
A. api/proxy.js：保留現行白名單；把長度檢查升級為「有 token 或 sig」才放行，注入 apikey 之後不得繞過。
B. apps-script/Code.gs
   - doGet 'load'：冇有效 token → 拒絕（唔可以再 handleLoad()）。
   - handleLoad(token)：先 validateToken，member 只回自己（logs 用 viewer 過濾），領袖回全團。
   - getLogRecordsList() 加 viewer 參數，唔好再無條件回全表。
   - 保留：handleSignedRequest（:1448 上游 sig）、super_ticket 中央登入（:1453）、
     apply／forgotPassword／忘記密碼三條公開路徑、ALLOW_LOCAL_LOGIN 閘。
C. api/roverbook.js：確認 ALLOWED_ACTIONS 不含資料讀取以外的動作（現時看似正確），並確認
   load 一定帶 token 才轉發。
D. 測試（12 條）：scoutbadge 1-10 對應 ＋
   11 垃圾 token 'x' 的 load 必須拒絕
   12 ROVERBOOK → ROVERBADGE 帶 token 的 load 仍正常（回本人 progress／awards／pending）
   13 `rbs1.` 封裝 session 仍正常

【硬性限制】同上。交付要列明 ROVERBOOK 那邊要重測哪一條（load／submitPending）。
```

---

# 【4】cubsbadge — 跟進（PR #38 之後，唔准再改閘）

```
cubsbadge 已完成白名單修復（PR #38 / docs/65）。本輪只做跟進，唔准再動 api/proxy.js 的認證閘。

1. 改寫 test/api.test.mjs 兩個舊 test（它們用「匿名 getConfig」「匿名 load」做樣本，
   而舊行為本身就係漏洞）：
   - 「apikey 未設定但唔敏感的 action 照行」→ 改成帶 token
   - 「/a/<domain>/ 網址 → 公開格式」→ 改成帶 token 的 load
2. ecSigLogin 決策：Code.gs:982 的 ecSigLogin 係「上層 sig 換本 leaf token」，
   授權來自 sig 而唔係 session。建議加入 PUBLIC_ACTIONS（現時唔在，會令上游換票經 proxy 回 401）。
   加的話必須同時加測試：帶有效 sig 可換票、帶假 sig 被 GAS 拒絕。
3. 【新增，同 BOOK 相關】apps-script/Code.gs:1043 getOtherBadges 與 :1056 getServiceRecords
   直接使用 body.target_ymis，冇「本人或領袖」檢查 ⇒ 任何已登入者可讀他人獎章／服務紀錄。
   （scoutbadge 的家長分支 :1129-1140 係正確樣板。）請加檢查＋測試。
4. 另開任務（唔喺本輪）：index.html:1367 的 Portal 假 token（currentToken='portal-'+Date.now()）。
   方向：Portal 跳轉要帶真 token 或改走 /api/super 換票；永遠唔可以靠 proxy 代注入 key。
```

---

## 共用驗收（四個 repo 都跟）

```bash
# 必須 401（漏洞已封）
curl -i "https://<badge>/api/proxy?action=load&troopId=<id>"
curl -i "https://<badge>/api/proxy?action=getConfig&troopId=<id>"
curl -i "https://<badge>/api/proxy?action=getAllUsers&troopId=<id>"
curl -i "https://<badge>/api/proxy?action=getServiceRecords&troopId=<id>&target_ymis=any&token=x"
# scoutbadge 額外一條（apikey-only 的匿名路）
curl -i "https://<scoutbadge>/api/proxy?action=getRegistrySafe&troopId=<id>"

# 必須仍然可用（唔係 401 no_credentials 就算通）
curl -i "https://<badge>/api/proxy?action=getLoginMode"   # GET 需帶 districtCode/troopId 視 repo 而定
```

**驗收要點**：
- 匿名請求必須在**上游之前**被拒（測試要計 fetch 次數 = 0），否則只係「搬個 401 出嚟」。
- 要有反向驗證：換回修補前的 proxy，新測試必須 fail。
- 唔可以用真站做 PII 測試（零真實資料原則）：要驗證資料外洩，用本地 harness／mock 上游。

---

## 進度表

| 系統 | 通知 | 修好 | 驗收 | 備註 |
|---|---|---|---|---|
| cubsbadge | ✅ | ✅ PR #38 | ⏳ | 本輪只做 #1–#3 跟進 |
| scoutbadge | ☐ | ☐ | ☐ | 最嚴重：匿名 load ＋ getRegistrySafe ＋ 越權 |
| vsbadge | ☐ | ☐ | ☐ | `token=x` 就過 |
| roverbadge | ☐ | ☐ | ☐ | doGet load 完全唔驗 token |
| troop-attendance | — | 唔做 | — | **會 delete**；只做臨時封堵或直接下線 |
| troop-portal ×2 | — | 唔做 | — | 舊系統，**會 delete** |
| scout-admin | — | 唔做 | — | 個人收件箱，管理員自用，風險已知 |
