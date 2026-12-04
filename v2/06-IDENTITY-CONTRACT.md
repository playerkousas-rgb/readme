# v2.0 — 身份契約（帳戶・票・session・roster・scope・名牌）

> **用途**：World 身份規則**只寫呢度一份**。其他檔只放連結；任何檔同呢份衝突，以呢份為準（產品層面嘅修訂仍由 [01-DECISIONS](01-DECISIONS.md) 最新節次決定，然後搬入呢度）。
> **來源**：[01-DECISIONS](01-DECISIONS.md) §6、§8、§14–18、§21–22＋檢討報告 A2/A3/A6/A9/A10/A11/A14、B1–B6、B9（用戶 2026-12-04 拍板：**權限以後端即時查 DB 為準**；樂行代號用 `rs`）。
> **下游**：`PLAT-01`／`PLAT-02`／`PLAT-03`／`PLAT-04`、全部 2.0 App spec（[02-APP-SPEC](02-APP-SPEC.md)）。

---

## 0. 兩條鐵則（2026-12-04 拍板，最高優先）

1. **票只證明身份（`sub`）**：任何 App 唔准拿票入面嘅 `scopes[]`／`units[]` claims 當權限判定；claims 最多用嚟控制顯示（撳唔到＝UX，唔係安全）。
2. **權限一律後端／RLS 即時查**：每次讀寫驗 ①帳戶 `active` ②該 resource 所屬單位嘅有效 membership／role ③scope ④resource ownership。**撤銷即時生效**——唔等 8 小時 session 到期（推翻舊「子 App 只讀 claims」寫法）。

---

## 1. 詞彙表（全系統統一用語）

| 詞 | 定義 |
|---|---|
| `account`（World 帳戶） | `world_accounts` 一行＝一個登入身份（SCOUT ID 帳戶或成人 Email 帳戶）；主鍵 **`account_id`**（B9：唔再用 `member_id`） |
| `member` | 有有效 World 帳戶嘅一般成員（`role=member`） |
| `membership` | account ↔ unit 嘅關係（role、有效期、status）；**權限唯一來源** |
| `unit` | 授權單位：旅團／支部／區／系統（`unit_type`＋`unit_id`，例 `cubs-21`） |
| `space` | 旅團空間（旅團嘅啟用空間）；進入要 `space.status=active`＋account 在其 roster |
| `roster` | 某 space／unit 嘅有效 membership 名單 |
| `branch` | 五個支部代號 **`gh`｜`cubs`｜`scout`｜`vs`｜`rs`**（樂行＝`rs`，2026-12-04 拍板；唔准自創） |
| `troop` | 旅（多支部組成；`unit_type='troop'`） |
| `anonymous` | 未批准／未登入訪客（舊文叫 `guest`；**棄用舊名**，A9） |
| `temp_guest` | 臨時訓練班學員：有期限、有明確 scope 嘅臨時身份；**唔係** anonymous |
| `parent` | 家長角色：成人 Email 帳戶＋`guardian_links` 明確連結子女；唔自動等同 `leader` |
| `guardian_links` | parent ↔ 子女 account 嘅連結表（授權家長功能用；永不公開，A10） |

---

## 2. 帳戶：申請、批准、啟用、密碼（A14 前半＋B1）

| 身份 | 申請 | 批准後啟用 |
|---|---|---|
| SCOUT ID 成員 | `/apply/member`：SCOUT ID＋名冊姓名 | **一次性啟用碼**流程（B1） |
| 成人（領袖／家長） | `/apply/adult`：Email＋姓名＋自設密碼 | Email＋密碼登入；批准前一律 `pending` 唔登入 |

**成員啟用碼流程（B1，補足舊稿冇講「初始密碼點交」）**：
1. 管理員批准 → 系統產生**一次性啟用碼**（只存 hash、有效期 7 日、用一次即廢）。
2. 由所屬領袖／管理員**線下交付**（當面／家長渠道；唔經 URL、唔經 log）。
3. 成員首次以 SCOUT ID＋啟用碼登入 → **強制設定密碼**（`must_change_pw`）→ 啟用碼作廢。
4. 重設密碼同理（`owner_reset_password` → 新啟用碼 → 強制改密碼）。

- 密碼只存 hash；唔准明文、唔寫 Git／env／聊天。
- Email 所有權核實方式仍未定（見 [01-DECISIONS](01-DECISIONS.md) §14 待定）；未定前唔可聲稱 Email 已驗證。
- 同一自然人 SCOUT ID＋Email 帳戶連結方式待定；暫唔可用 Email／姓名做人物鍵。

---

## 3. 登入、session、撤銷（B5）

- **單活躍 session**：新登入踢舊（≤60 秒內生效），入 `gate_audit`。
- 子 App session **8 小時**（自己 cookie；跨子網域唔共用，冇單一 cookie 通行）。
- **被踢感知（B5）**：每個已驗 App **每 60 秒** `GET /api/session/status`；回 `active:false`（或帳戶／membership 已撤銷）→ 即刻登出回登入頁。冇回應 → 重試一次，再失敗按離線寬限（§7）處理。
- 改密碼／登出全部 → 撤銷全部 session（`revoked_reason`）。
- **撤銷即時**：後端每次驗權查現值（帳戶 status、membership、role），唔靠票 claims（鐵則 2）。

---

## 4. 票據契約（60 秒一次性票；A4／B3／B4）

| 項 | 規則 |
|---|---|
| 發 | `/api/ticket`（PLAT-01／02）：簽 `sub`、`exp`（60 秒）、`jti`、`device_id`；claims 內容只供顯示參考 |
| **傳** | 深層連結 **fragment `#t=<票>`**（2026-12-04 起棄用 `?t=`——query 會入 server log／Referer／同步歷史） |
| 清 | 驗票後**即刻** `history.replaceState` 清走 fragment；響應帶 `Referrer-Policy: no-referrer` |
| 換 | 子 App `/api/verify` → 驗簽＋一次性 `jti`（server 記錄，用過即廢）→ 種自己 cookie（8h） |
| 回跳 | `next` **只准站內相對路徑**（`/` 開頭）；外鏈一律拒（防 open redirect） |
| 失敗 | fail-closed 回 `/login?next=…`；pending／blocked 帳戶取唔到票 |

**純靜態 App（冇後端；B4）**：
- 用**非對稱簽名**票＋App 內嵌公鑰驗簽；**接受做唔到一次性防重放**（冇 server 記 `jti`）。
- 呢個限制要寫入該 App spec §13；敏感讀／寫一律唔准靠靜態閘。
- 離線開 icon 按 §7 離線寬限處理（唔係 MG7 放行）。

**深層連結統一格式（A4 拍板）**：`?app=<slug>`＋可選 `&next=<path>`。全系統只有呢一種；slug 用 [03-CATALOG](03-CATALOG.md) 登記名。PLAT-04 通告 slug＝**`circulars`**（「圖書館」只係顯示名），通知 link＝`?app=circulars&next=/notice/<id>`。唔准 `/app/<slug>`、唔准 `?app=…&id=…` 混寫。

**iframe 面板模式（2026-12-04，[01-DECISIONS](01-DECISIONS.md) §25）**：大廳開面板時，`src` 直接帶新發 `#t=` 票；面板 App 驗票後用 **in-memory token** 打 API（唔依賴 cookie——iOS Safari 封第三方 cookie）；有效期至面板關閉／登出。M1 spike 驗證；詳見 [06-WORLD-UI](06-WORLD-UI.md) §4。

---

## 5. 權限判定（唯一規則；A2 拍板）

- 一律**後端／RLS 即時查**（鐵則 2）；`memberships` 係唯一權限來源。
- 子 App 只讀票 `sub` 身份；role／scope 由後端每次查 DB／RLS 判定。
- 前端 claims／名牌只影響顯示；server 先係安全邊界（前端閘唔當邊界）。
- 跨支部資料按 [03-CATALOG](03-CATALOG.md) §6.2 双方同意 grant；後端逐次驗。

---

## 6. Roster／旅團 space 二層（唔係第二次登入）

沿用 [01-DECISIONS](01-DECISIONS.md) §16：登入 World 一次；進 space 要 `space.status=active`＋account 在該 space roster，兩者成立先放行；leader 功能另驗有效 `leader` membership。唔重打密碼、唔係 MFA。

---

## 7. 離線寬限（A14）

- PWA 離線開 icon：**最後一次成功驗證 World session 後 N 小時內（預設 24h；各 App spec 可收緊）只准唯讀**本地已載入內容。
- 寫入、敏感讀一律要 online 驗證；超出寬限／從未驗證 → fail-closed 回登入。
- MG7 不變：唔准 standalone 全功能放行；離線寬限＝唯讀快取，唔係本地帳戶。

---

## 8. Scope 規則（A11／A12／B6）

- 命名 `<領域>:<對象>:<動作>`；一律用 [02-APP-SPEC](02-APP-SPEC.md) §4 對照表；**唔准自創**（例：冇 `members:all:write`、冇 `book:unit:read`；係 `world:accounts:approve`、`book:<branch>:read`）。
- `world:accounts:approve`：owner 全域；**owner 可授權旅級審批人**（B6：scope 限指定 troop 範圍，只可批自己旅嘅申請，入 audit）；唔再係「幾百人全靠你一個批」。
- `world:memberships:manage`：限獲授權單位嘅 roster／role。
- 領袖權限＝明確 unit membership＋`leader` role；Email／能開 App 本身唔授權限。

---

## 9. 圖書館 ↔ World 接口（A3）

- 圖書館留喺**另一個 Supabase account**（[01-DECISIONS](01-DECISIONS.md) §21）；**唔做 cross-account foreign key**。
- 圖書館驗身份：用 World 票／session 呼叫 World `/api/verify`；圖書館 DB 只存 **`account_id` 文字欄**（uuid 文本），當對應鍵，唔做 FK。
- Push 訂閱表加 `account_id`（nullable → 遷移 → not null）；通知 link 一律 `?app=circulars&next=/notice/<id>`。
- 唔用 Email／姓名做鍵；PLAT-04 認 World 帳戶只靠 `account_id`。

---

## 10. 安全營運（B2／A6／A8／B9）

- **登入失敗（B2）**：唔做完全鎖死（防「故意鎖死小朋友帳號」濫用）；按**帳戶＋IP 逐步延遲**（1s→2s→4s…cap 60s）＋同 IP 限速；提示同「密碼錯」一致（唔透露帳戶存在）。
- **快速編輯 PIN（A6）**：**統一由 PLAT-01 Store 後端驗證**（`/quick-edit?app=<slug>`）；PIN 只存 Store 嘅 server-side Vercel env；各 App 只讀 `app_content_overrides`；純靜態 App 唔使自己驗 PIN。PIN 永遠唔係管理員認證。
- **審計保留期（A8）**：**待定**——未定前唔宣稱「永久」；列入 M8 前置第 11 項同保留政策一並定案。
- **主鍵慣例（B9）**：一律 `account_id`；`member_id` 名棄用（舊表遷移時改名或加 view）。

---

## 11. 名牌與個人資料

規則喺 [01-DECISIONS](01-DECISIONS.md) §17–18（角色名牌、opt-in 額外欄位、`world`／`unit`／`private` audience、未成年自決）。**唔喺度重寫**；實作 API 過濾一律 server-side。

---

## 12. Enum 清單（D4；散落各處嘅值集中喺度）

| Enum | 值 |
|---|---|
| `world_accounts.account_status` | `pending`｜`active`｜`blocked`｜`rejected` |
| `memberships.role` | `owner`（＝GM＝超管，用戶 **SHEEP** 本人——[01-DECISIONS](01-DECISIONS.md) §22）｜`admin`｜`leader`｜`member`｜`parent`｜`temp_guest` |
| `memberships.status` | `active`｜`expired`｜`revoked` |
| `registration_requests.status` | `pending`｜`approved`｜`rejected` |
| `apps.status` | `planned`｜`building`｜`pilot`｜`live`｜`paused`｜`retired` |
| `access_mode` | `entry-gate`（要登入；預設）｜`open`（明確核准公開頁）｜`closed`（關入口）；舊值 `registered`＝`entry-gate` 同義，遷移歸一 |
| `identity_mode` | `central`｜`public_exception`（需書面批准） |
| `session_policy` | `central_single_device`｜`none` |
| `gate` | `hard`（有後端）｜`soft`（純靜態）｜`none` |
| `data_sensitivity` | `low`｜`medium`｜`high` |
| profile `audience` | `world`｜`unit`｜`private` |
| branch codes | `gh`｜`cubs`｜`scout`｜`vs`｜`rs` |

---

## 13. 變更紀錄

| 日期 | 版號 | 改乜 |
|---|---|---|
| 2026-12-04 | 契約 v1 | 初稿：身份規則統一寫一次（檢討報告 D1）；鐵則（票＝sub、權限後端即時查）、詞彙表、啟用碼、`#t=` 票、離線寬限、審批 delegation、圖書館接口、enum、account_id 主鍵 |
