# cubsbadge 補充：`/exec` 網址點會外流 ＋ 匿名 `save` 亦可寫入（2026-12-06）

> 承接 [71-post-fix-verification-2026-12-06.md](71-post-fix-verification-2026-12-06.md) §1。
> 兩件事：(A) 誠實回答「點會知道 `/exec` 網址」；(B) 實測到**另一條更嚴重**的洞 —— 匿名可以寫入。
> 全部用本地 harness（真 `apps-script/Code.gs` ＋記憶體 Sheet），**零真實請求**。

---

## A. `/exec` 網址係「半保密」而唔係「秘密」

### A1. GitHub 上查得到（唔需要任何帳號權限）

| 位置 | 內容 | 風險 |
|---|---|---|
| `cubsbadge/api/_lib/scoutAdmin.js:16` | 硬編碼 **scout-admin** 的 `/exec`（`AKfycbxj5BDDG…`） | 🟡 屬內部件，非旅團後端 |
| `scout-admin/api/admin.js:30`、`api/_diag.js:19`、`index.html:1282`、`SCOUT_ADMIN.md:329` | 同一條網址再出現 4 次 | 🟡 同上 |
| 四個 BADGE repo 的 `docs/`、`APP_ADMIN_WORKFLOW.md` | 只寫 `.../macros/s/.../exec` 佔位符 | ✅ 冇真 ID |
| 全部 76 個 commit 的歷史 | **冇**任何旅團後端 `/exec` | ✅ 乾淨 |

即係：**repo 同 git 歷史冇漏過任何旅團後端網址**。呢點值得肯定。

### A2. 真正的風險係「知道的人比你想像多」

`/exec` 係 Google 的「任何人」部署網址 —— **本身就係一條類似 capability URL 嘅東西**：持 URL 者＝有入口，唔需要再有任何 key。而它會出現喺：

1. **旅團自己的 Sheet**：Apps Script 專案綁在 Google Sheet 上，任何有該 Sheet 編輯權的人（旅長、ADC、前領袖）開「擴充功能 → Apps Script → 部署」就見到。
2. **Vercel 後台**：`TROOP_<id>_BACKEND` 明文存在 Environment Variables，任何有該 Vercel 專案權限的人（包括已離任的 IT 義工）都見到。
3. **Apps Script 自己的「部署」對話框**：每個曾部署過的人都複製過。
4. **截圖／WhatsApp／教學文件**：開團時最常見 —— 「貼呢條 URL 落 Vercel」。
5. **Google 帳號的活動紀錄／瀏覽器書籤**。
6. **`/api/register` 的伺服器轉發**：新旅團要**主動提交自己的 `/exec`**，該網址經 Vercel → `scout-admin` GS 寫入「申請記錄」表的 `URL` 欄。`/api/register` 唔驗 `apiKey` 真偽就照轉（`api/register.js:85-93` 只檢查格式），所以任何人都可以送任意組合入嗰張表；而 `scout-admin` 的 `?action=list` 要 `API_KEY`（`Code.gs:691-693`），所以**目前冇公開讀取路徑** —— 但張表係一個集中存放所有旅團 `/exec` 的地方，屬「高價值單點」，值得收緊。

### A3. 但**唔係**「隨便估中」

Google 部署 ID 係 `AKfycb` ＋ 約 50+ 字元隨機（高熵），唔可以枚舉、唔可以從旅團編號推出來。所以：

- **對互聯網上的隨機陌生人**：實際風險低（除非該 URL 曾在公開地方出現過）。
- **對「曾經有權限的人」或「拿到任何一份舊截圖的人」**：風險高，而且**冇任何痕跡**（匿名 GET 唔會出現在任何登入紀錄）。

呢個就係我去量度「實際可利用性」的原因 —— 結論係：**洞必須修，但唔需要當成「已正在被大規模利用」來處理**。優先次序仍然係先封寫入（見 B），再封讀取。

---

## B. 🔴 更嚴重：匿名 `doPost action=save` 亦可寫入（完全冇憑證）

`apps-script/Code.gs:1006-1021`（現行 HEAD `511a764`）：

```js
if(action==='save' || action==='addMember' || ... ){
  if(body.token && (action==='save'||action==='saveOtherBadge')){   // ← 只有「有帶 token」才驗
    const actor=getUser(validateToken(body.token));
    if(!actor) return 拒;
    if(!canUserTick(actor)) return 拒;
  }
  const reqKey=body.apikey;
  if(reqKey && reqKey!==getApiKey()) return 拒;                     // ← 有帶且錯才拒
  if(!reqKey && body.token){ ... }                                  // ← 兩個都冇 → 直接過
  if(action==='save') return handleSave(body.changes, body.confirmer||'');
```

**冇 token、冇 apikey → `handleSave()` 照跑**，而 `handleSave` 完全唔檢查角色。

### 實測（本地 harness，零真實請求）

```
匿名 doPost {action:'save', changes:[{ymis:'L999', itemId:'X', date:'2026-01-01'}]}
→ success = true
→ 進度追蹤新增一列：["L999","X","2026-01-01","2026-12-05T22:01:57Z","",""]

匿名 doPost {action:'save', changes:[{ymis:'0000000001', itemId:'A09-E', date:'2026-06-01', name:'金紫荊獎章'}]}
→ success = true
→ 其他獎章新增：["0000000001","A09","金紫荊獎章","2026-06-01","","","...","E"]  ← 偽造「已獲金紫荊」

匿名 doPost {action:'save', changes:[{ymis:'0000000001', itemId:'A09-E', uncomplete:true}]}
→ success = true
→ 該列被刪除   ← 亦可抹除他人紀錄

連續 200 次匿名 save → 200/200 全部成功（無 rate limit），進度追蹤由 1 列變 201 列
```

**這比讀取嚴重得多**：可以偽造／刪除任何人的已核實進度同獎章，而**系統內完全冇「誰做的」紀錄**
（`confirmer` 由請求自己填，`sheetActor('')` 落空字串）。

### 對照：其餘三個 repo 都係 fail-closed

| repo | 寫入閘 | 匿名 save |
|---|---|---|
| **cubsbadge** | `if(body.token && ...)` ＋ `if(reqKey && ...)` | ❌ **成功** |
| scoutbadge | `requireAuthBody(body)` 前置（apikey／sig／token 三者之一） | ✅ 拒 |
| vsbadge | `if(!tokenYmis) return 未授權` （唔接受 apikey 代替） | ✅ 拒 |
| roverbadge | `if(!keyOk && !tokenUser) return 未授權` | ✅ 拒 |

cubsbadge 係唯一一個用「有帶才檢查」寫法的，同 `doGet` 同一個病因。

---

## C. 修法（一段貼得落 cubsbadge，取代 71 §1 的第 1 點）

```
cubsbadge 的 /api/proxy 白名單已修好（PR #45）。但 Apps Script 入口仍然 fail-open，
同一個病因出現在兩處：
  (a) doGet ?action=load —— 零憑證回全旅成員＋全部進度
  (b) doPost action=save —— 零憑證可寫入／刪除任何人的已核實進度同獎章（更嚴重）

【實測證據（test/mock-gas.mjs + 真 Code.gs，本地記憶體 Sheet，零真實請求）】
  doGet({action:'load'})                 → success=true，members=全部人，progress=全部
  doPost({action:'save', changes:[...]}) → success=true，進度追蹤／其他獎章被寫入
  doPost({action:'save', changes:[{...uncomplete:true}]}) → success=true，他人紀錄被刪
  連續 200 次匿名 save → 200/200 成功（無 rate limit）

【要改（兩處都要，缺一不可）】
1. apps-script/Code.gs doPost —— 寫入閘改 fail-closed：
   把 `if(action==='save' || action==='saveOtherBadge'){ if(body.token && ...) ... }`
   改成無條件驗證：
     const adminKeyOk = !!body.apikey && body.apikey===getApiKey();
     const tokId = body.token ? validateToken(body.token) : null;
     const actor = tokId ? getUser(tokId) : null;
     if(action==='save' || action==='saveOtherBadge'){
       if(actor){ if(!canUserTick(actor)) return 拒(TICK_PERMISSION_ERROR); }
       else if(!adminKeyOk){ return 拒('未授權 - 需有效登入或 API Key'); }   // ← 兩者皆無 → 拒
       ...
     }
   注意：`adminKeyOk`（系統／批量工具路徑）要保留，否則會整死 Sheet 選單的批量工具；
   但「兩樣都冇」必須拒。並在 `writeAudit` 記下 actor 或 'system(apikey)'。
2. apps-script/Code.gs doGet —— 加全域閘（同 vsbadge／roverbadge 一樣）：
   - 所有 action（除 ecStatus／getLoginMode／getAllowLocalLogin 這類只回旗標的）
     必須有有效 apikey 或有效 token，否則 403。集中喺 doGet 開頭判斷，唔好逐個 action 寫。
   - action==='load'：`const okKey=reqKey&&reqKey===getApiKey(); const tokId=reqToken?validateToken(reqToken):null;
     if(!okKey && !tokId) return 403;`
     （保留家長分支、isSuperAdminToken 救援、localLoginAllowed 閘。）
   - action==='health'/'diagnose'/'checkSheets'：加 apikey 閘，回 `{success:false,error:'此檢查不可公開使用'}`
     （現時匿名會回 spreadsheetId／spreadsheetUrl／每張表列數）。
3. 兩個入口都要加「萬一漏掉」的第二層：handleSave / handleLoad 開頭檢查
   `if(!actorId && !systemKeyOk) return 拒`，令將來新增 action 唔會再靜靜中招。
4. 新增 test/entry-auth.test.mjs（用現有 test/mock-gas.mjs）：
   ① 零憑證 doGet load → 拒，members 為 0
   ② 零憑證 doPost save → 拒，進度追蹤列數不變
   ③ 零憑證 doPost save + uncomplete → 拒，他人紀錄仍在
   ④ 零憑證 doPost saveOtherBadge → 拒（現時已拒，加測試鎖住）
   ⑤ 垃圾 token doPost save → 拒
   ⑥ 真領袖 token doPost save → 成功（唔可整死勾進度）
   ⑦ 有效 apikey（無 token）doPost save → 成功（系統／批量工具路徑保留）
   ⑧ 零憑證 doPost save 連續 50 次 → 全部拒（順帶鎖住放大攻擊面）
   ⑨ 零憑證 health／diagnose／checkSheets → 拒，唔含 spreadsheetId／spreadsheetUrl
   ⑩ 反向驗證：換回修補前 Code.gs，②③⑨ 必須 fail
5. CHANGELOG 要寫：
   - 「未登入首頁唔再預載資料」（前端 index.html:1721 用空 token 打 load，修完之後會空白，屬預期）
   - 「本版修補匿名寫入漏洞：以前任何人知道部署網址即可偽造／刪除已核實進度與獎章」
   - 建議同時提醒旅團：**換新部署 URL**（部署 → 管理部署作業 → 新版本），舊 URL 即刻失效，
     成本近乎零、可一次過中和「網址曾經外流」的風險。
```

---

## D. 建議旅團即刻做（唔需要等程式修好）

1. **換部署 URL**：Apps Script → 部署 → 管理部署作業 → ✏️ → 版本：新版本 → 部署。
   新 URL 產生後更新 Vercel 的 `TROOP_<id>_BACKEND`。舊 URL 會回 404，即刻中和「舊截圖／舊書籤」風險。
2. **暫時把 `ALLOW_LOCAL_LOGIN` 設為 `false`**：呢個掣會令 doGet／doPost 在驗證前先拒
   （`if(!localLoginAllowed() && !isSuperAdminToken(params.token)) return linkClosedResponse(...)`），
   可以即刻擋住本文兩條洞，代價是上游 sig 路徑以外的一般入口會停 —— 適合當「應急止血」，
   唔適合長期（會令成員用唔到）。
3. **查一次 Sheet 的「操作紀錄」**：匿名寫入的 `confirmer` 會係空字串或請求自填值，
   出現「`進度追蹤` 有一堆唔識嘅 YMIS／item」就係被寫過。
