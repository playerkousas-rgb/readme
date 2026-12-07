# BOOK ×4 授權審計（2026-12-05）— 「BADGE 修好 BOOK 就安全？」未完全成立

> 對象：`CUBSBOOK`、`SCOUTBOOK`、`VSBOOK`、`ROVERBOOK`
> 方法：逐檔 code review（`api/*.js`、`shared/*.js`、`.env.example`），**冇發任何真實請求**。
> 前置：[66 全倉審計](66-proxy-anonymous-audit-2026-12-05.md)。

---

## 0. 一句話結論

**你嘅大方向係對嘅**：BOOK 冇自己嘅資料庫、冇 service key（`.env.example` 明寫「零金鑰：BOOK 不儲存任何 Google Sheet 網址或 API key」），所以 BADGE 修好之後，**BOOK 唔會再成為繞過 BADGE 閘門嘅後門**。

**但「BADGE 修好 → BOOK 一定安全」未成立**，原因有三個，全部係 BOOK 自己嘅程式：

1. **BOOK 自己嘅 `/api/*` 係匿名可呼叫嘅**（只靠 `LEADER_CODE`，而佢預設可以冇設）。
2. **BOOK 信任前端自報嘅 `ymis`／`scoutId`**，冇同 token 持有人對照 → 有 BADGE token 嘅人可讀同團任何人的進度。
3. **BOOK 只驗 token 長度**（同 vsbadge／roverbadge 一樣嘅形態 B）。

---

## 1. 已核實安全嘅部分（你的假設成立）

| 檢查 | 結果 |
|---|---|
| BOOK 有冇存 Google Sheet URL／API Key？ | ❌ 冇。四份 `.env.example` 都寫「零金鑰」；`TROOP_<id>_APIKEY` 只係「選填直連覆寫」 |
| BOOK 有冇自己 inject apikey 去 BADGE？ | 只有**選填嘅直連模式**（`callBadgeAction` 的 `directTroop` 分支）才 inject；**預設模式**係打 `<BADGE_ORIGIN>/api/proxy` 由 BADGE 注入 → 修好 BADGE 之後呢條預設路徑受白名單保護 |
| BOOK 有冇能力寫入已核實進度？ | ❌ 冇。`FORBIDDEN_ACTIONS` 擋 `save`／`saveOtherBadge`／`reviewRequest`／`approveRequest`／`rejectRequest`；BOOK→BADGE 一律 `requestComplete`（pending） |
| BOOK 有冇 wildcard CORS？ | ❌ 冇（只有本機 127.0.0.1 測試例外） |
| 假 token 可唔可以借 BADGE 嘅 key？ | ❌ 修好 BADGE 後唔可以（`token=x` 唔會再有資料回） |

---

## 2. 三個要自己修嘅位（BOOK 側，唔關 BADGE 事）

### 2.1 🔴 前端自報身份 → 讀取他人資料（四本 BOOK 全中）

```
CUBSBOOK/api/cubbadge.js:497,514    const ymis = String(rawData.ymis || '')  ← 由 request body 決定
CUBSBOOK/api/cubbadge.js:501        callBadgeAction({ action:'load', data:{ token } })
CUBSBOOK/api/cubbadge.js:163-177    filterPersonalConfirmedLoad(raw, ymis)   ← 只過濾，唔驗證
CUBSBOOK/api/cubbadge.js:502        callBadgeAction({ action:'getServiceRecords', data:{ token, target_ymis: ymis } })

SCOUTBOOK/api/scoutbadge.js:467,484,478  同一形狀（filterPersonalConfirmedLoad(rawJson, ymis) 同 target_ymis: ymis）
VSBOOK/api/vsbadge.js:391,411,405        同一形狀
ROVERBOOK/api/roverbadge.js:389,443,452  scoutId 由 body 來，load 後只做 filterPersonalConfirmedLoad(json, scoutId)
```

**關鍵點**：`token` 決定「有邊個嘅資料回得嚟」，而 `ymis`／`scoutId` 決定「BOOK 揀邊個嘅資料顯示」。
兩者**冇對照**。所以：
- 成員 A 用自己的 token + `ymis = B` → BADGE 回全團（`load` 的現實行為），BOOK 篩出 B 的確認進度 → **A 讀到 B 的資料**。
- `getServiceRecords` 更直接：cubsbadge GAS `Code.gs:1056` `handleGetServiceRecords(body.target_ymis||ymis)` **冇任何角色或「是否自己」檢查** → 帶 A 的 token + `target_ymis=B` = 讀 B 的服務紀錄（含機構／內容／時數）。
- `filterPersonalServiceRecords`（CUBSBOOK:263／SCOUTBOOK:248／VSBOOK:206）**冇 `ymis` 參數** → 唔會做歸屬比對。

**修法（四本一樣）**：
1. `login` 時由 BADGE 回應取 `me`／`user`，**由伺服器記住**「token ↔ 本人 ID」的對應（或直接要求 BOOK 前端登入後只送 token，ID 由伺服器向 BADGE 查）。
2. 若堅持由前端送 `ymis`：**必須同 token 嘅持有人比對**，唔相等即 403（唔可以只靠 filter）。
3. `getServiceRecords` 一律只准查自己（除領袖角色）。
4. 四個 `filterPersonal*` 函數加 `ownerId` 參數並在 `records[]` 逐筆核對歸屬。

> 這一條同 BADGE 修復**無關**：即使 BADGE 完全正確地驗 token，BOOK 仍然係「用你嘅 key 打開你嘅櫃，再自己揀睇邊個人」。

### 2.2 🟠 `/api/*` 匿名可呼叫，只靠 `LEADER_CODE`（而佢可以冇設）

```
CUBSBOOK/api/leader.js:13   const readExpected = () => process.env.LEADER_CODE || ''
CUBSBOOK/api/leader.js:54   timingSafeEqual 比對
.env.example（四本一樣）     「未設定則自動隱藏領袖模式入口（純成員版）。本機 dev 未設定時預設 1234」
```

即：`LEADER_CODE` 未設 → `/api/leader` 直接放行（或開發預設 1234）。而 `api/cubbadge.js`／`api/scoutbadge.js`／`api/vsbadge.js`／`api/roverbadge.js` 本身**完全冇任何客戶端認證**（任何人 POST 就得）。
**修法**：`/api/*` 的成員同步 endpoint 加「必須帶 BADGE token」或「必須有 LEADER_CODE」的雙閘；`LEADER_CODE` 未設時改為**拒絕**（fail-closed）而唔係開放。

### 2.3 🟡 只驗 token 長度（形態 B）

```
CUBSBOOK/api/cubbadge.js:487    if (token.length < 4 || token.length > 4096) → 401
SCOUTBOOK/api/scoutbadge.js:457 / VSBOOK:381 / ROVERBOOK:390 同一寫法
```
本身**唔會漏資料**（因為垃圾 token 去到 BADGE 會被拒），但係「BADGE 一修完就靠 BADGE 擋」嘅單點依賴。建議 BOOK 側加「登入時記住 token 有效性」＋短期 cache，減少無效轉發。

---

## 3. BADGE 修好之後，BOOK 一定要重測嘅 6 條

| # | 情境 | 期望 |
|---|---|---|
| 1 | BOOK 登入 → `load` → 進度顯示 | 正常（`token` 有效） |
| 2 | 成員 A 用自己 token + 前端改 `ymis=B` | **403／只回 A**（修完 2.1 之後） |
| 3 | `getServiceRecords` 帶 `target_ymis` 指向他人 | **403／只回自己** |
| 4 | BOOK → BADGE 提交待核實進度 | 成功，狀態 `pending`（唔可以變 confirmed） |
| 5 | BOOK 匯出／匯入 BADGE 進度檔 | 正常（`token` 有效） |
| 6 | BADGE 那邊匿名 `load` | 401（BOOK 唔可以因此壞掉） |

⚠️ 注意 #2／#3：修好之後**預期會有人「以前睇得到、現在睇唔到」**，要寫入 BOOK 的 CHANGELOG，唔好當 regression。

---

## 4. 給 BADGE 系統的一條額外要求（會影響 BOOK）

cubsbadge 修復後 `getConfig`／`load` 都要 token，**`getServiceRecords`／`getOtherBadges` 的 `target_*` 欄位亦要加「只准自己或領袖」檢查**（cubsbadge `Code.gs:1043,1056` 現在冇）。呢個唔在原本 8 條測試內，但正正係 BOOK 2.1 嘅放大器：
- 如果 BADGE 自己擋住「他人 target」，BOOK 即使有 bug 都讀唔到他人 → **兩層都好過一層**。

---

## 5. 結論（畀你決定）

- ✅ **BOOK 唔需要為「BADGE 漏洞」另外修** —— 佢冇 key、冇資料庫，BADGE 修好即封後門。
- ⚠️ **但 BOOK 有自己嘅 2.1（前端自報 ID）**，屬「授權設計」問題，唔會因為 BADGE 修好而消失。建議至少做 2.1 的「token ↔ ID 對照」，成本很低（每個 repo 一個 helper＋4 處呼叫）。
- 📋 建議次序：BADGE 五兄弟修完 → 四本 BOOK 做 2.1 → 一齊跑 §3 六條重測。
