# v2.0 — 由 0 建起：施工順序（M0–M8）

> **用途**：決定「邊樣先做、做到幾時算完、做唔完唔准開始下一樣」。
> 上游：[00-OVERVIEW](00-OVERVIEW.md)（八層）｜[01-DECISIONS](01-DECISIONS.md)（13 條）｜[02-APP-SPEC](02-APP-SPEC.md)（每個 App 點寫）｜[03-CATALOG](03-CATALOG.md)（編號）
> 下游：每個 App 一份 `v2/apps/<slug>.md`。

---

## 0. 三條總規則（違反即停工）

1. **每個 App 開工前要有自己的 spec，冇 spec 唔開該 App。** 但 M0 只定 2.0 共用底座、共同契約與 repo 去留；不要求先把所有 App 的個別功能規格全部寫完。
2. **一次只推進一步。** 唔准「順手」改上一層嘅嘢；發現上層有錯 → 停手，寫入 `v2/01-DECISIONS.md` 附錄，等定案。
3. **每步都要可以回頭。** 冇回滾方法嘅改動唔准做（新增表可以 drop；改 `start_url` 唔可以）。

---

## 1. 全景（8 個里程碑）

| 里程碑 | 做乜 | 產出 | 卡住咩 | 估算 |
|:--:|---|---|---|---|
| **M0** | 真理倉 2.0 範圍與共用基礎定稿 | 共用規則／實作契約／舊內容去留方向；不寫完所有 App 功能、不建立正式 infra | M1 | 進行中 |
| **M1a／M1b** | 身份地基（B10 拆兩段） | `PLAT-01` 骨架 + `PLAT-02` | 所有閘 | 大 |
| **M2** | 管治 | `PLAT-03` ADMIN | 你脱離 DB editor | 中 |
| **M3** | 通告 | `PLAT-04` 重建（要登入） | 舊讀者 | 中 |
| **M4** | 中央生態 | `CEN-02` public；`CEN-01`~`CEN-05` 全接 Scout World identity，共用 World Supabase project 並按資料域／RLS 隔離 | L1 spec／API 契約 | 大 |
| **M5** | 旅團生態（先 1 個支部） | `TRP-01`~`TRP-05` 接 World identity；旅團 space＋roster 授權 | 5 個支部上線 | 大 |
| **M6** | 工具（分批） | `TOOL-*` 46 個 | 約 70 個 App 有閘 | 最大 |
| **M7** | AI | `AI-01` GEMINI 定位文件 | — | 細 |
| **M8** | 營運＋一次上架 | 備份／監控／回滾演練 → 開閘 | 上線 | 中 |

> 順序嘅唯一邏輯：**身份 → 管治 → 內容 → 消費端（L1）→ 旅團（L2）→ 工具（L3）**。反過來做（先做工具）就會出現「91 個 App 各自一套登入」。

---

## 2. M0 — 真理倉 2.0 範圍與共用基礎定稿

**做乜**
- [x] 八層定稿（`00-OVERVIEW`）
- [x] 共用基礎決定記錄於 `01-DECISIONS`（功能細節仍按單一 App 開工次序決定）
- [x] App spec 模板（`02-APP-SPEC`）
- [x] 編號目錄 + 合併表（`03-CATALOG`）
- [x] 91 repo 對照 CSV
- [x] 本輪補充確認：admin 層級、跨支部資料授權、集會合併、BADGE＝進度、World 帳戶全 App 通行＋旅團 space roster gate（`01-DECISIONS` §14–17）
- [x] `PLAT-01`／`PLAT-02`／`PLAT-03`／`TRP-04` 示範 spec（`v2/apps/`）
- [x] 只盤點 `CEN-01`／`TRP-01` 現有身份、資料責任及 API 接合的高層邊界，供共用契約使用（已寫入 [07-DATA-CONTRACT](07-DATA-CONTRACT.md) §7＋[`apps/district.md`](apps/district.md)／[`apps/troop.md`](apps/troop.md) 初稿）；個別功能與 schema 在各自開工前才補。
- [x] 定稿 World Supabase 雙 project 的用途、schema/RLS/migration/備份原則與設定步驟（已寫入 [07-DATA-CONTRACT](07-DATA-CONTRACT.md)）；**實際建立 account/project 延至 M1 基礎建置**。production 供所有 2.0 Apps（圖書館除外），testing 用於整合／驗收且只用合成／去識別化資料；圖書館短期留原 account。

**驗收**
- 每個準備開工嘅 App 都要由 `03-CATALOG` 查到編號 → 由 `v2/apps/` 搵到 spec → spec 填齊 14 節；`CEN-01`／`TRP-01` 未核實資料 API／role 契約及 World identity 接入方案前唔可開工。
- 講「TOOL-060」大家明係邊個 App（集會，5 config 合併）。

**唔做**：唔改根 `README.md`（等 2.0 上線一次過改）。

---

## 3. M1 — 身份地基（最重要，唔可以跳；**B10：拆 M1a／M1b**）

**範圍**：`PLAT-01` 殼 + `PLAT-02` 身份核心。

**分段（B10，2026-12-04）**：
- **M1a（做完先算過咗）**：下面 items 2–7、9 ＝ 帳戶 schema／owner bootstrap／負向測試／登入路由／active gate／單 session／白名單。
- **M1b（跟手做，唔准拖落 M2）**：下面 items 1、8、10、11 ＝ 共用 UI shell／角色名牌＋名錄／快速編輯／Presence spike。

**做乜**
1. 先定並實作共用 UI system：Scout World shell／design tokens／共用元件（導航、按鈕、表單、角色名牌、loading／empty／error）；Apps 引用同一套，不各自複製造一套。World 大廳介面定案見 [06-WORLD-UI](06-WORLD-UI.md)（像素遊戲大廳、場景註冊契約；唔做 3D）。
2. 建 World account／identity／registration request／memberships／sessions／audit schema（現有 `templates/supabase/member_gate_v1.1.sql` 是舊版範本，**未實測且不可直接代表新模型**）；用中央 World owner identity，所有後端 Apps 共用 World SSO／scope，不設重複 App-local 超管帳密。
3. owner 身份對應／bootstrap selector 與 break-glass key 由 owner 在 central World service 的 server-side Vercel Environment Variables 設定；毋須手動改 SQL。帳號識別／密碼／PIN／key 不得寫入 Git、頁首、程式註解、README、URL、前端 bundle 或 API response；不在聊天收集密碼。
4. 做管理權負向測試：普通用戶看不到超管帳號／入口；缺 session 或 scope 的直接 API 請求拒絕；owner action 有 audit；break-glass 僅按 docs/04-settings-super 設計且不可繞過 RLS。
5. Scout World 加 `/login`（已批准 SCOUT ID 或成人 Email＋密碼）、`/apply/member`（SCOUT ID＋名冊姓名）、`/apply/adult`（Email＋姓名＋自設密碼；均 pending）、`/api/ticket`（60 秒票）、`/api/verify`（子 App 換票）。核對姓名與遊戲角色名稱分開保存，前者不公開。
6. 只有 active 帳戶可取票；所有有效帳戶可開所有正式上架 App；旅團 space API 再驗 active＋roster；App 私人資料由後端另按 unit role/scope 授權。
7. World account 使用單一活躍 session；新登入踢舊 session並審計。成人首次自設密碼不視為已批准。
8. 加 `world_profiles.character_name` 和登入後 `/people` 角色名錄；World 共用場景顯示角色名稱＋正式基本角色，額外資料逐欄 opt-in、預設不公開；後端 server-side filter，平台管理 scope 不公開。
9. 白名單：只認 **Origin 精確比對**（[docs/51](../docs/51-whitelist-rollout-list.md) 現況：21 有閘／43 未接）。
10. 建共用 `app_content_overrides`／quick-edit API：只允許各 App spec 列出的 text/layout keys；PIN 由 server-side Vercel environment 驗證，API 固定 app slug、寫版本／audit／restore；不把 PIN 或 DB key送到瀏覽器。
11. 做同場景即時共在的技術 spike：兩個獨立登入 session 進同一場景可見彼此虛擬角色；評估 Supabase Realtime Presence＋Broadcast（或等效服務），用 private channel／授權政策分場景；由 World backend 提供短效、可驗權的 user JWT，RLS 驗 channel 權限，service-role key 不得進瀏覽器；只傳必要角色狀態，不把每幀位置寫入 SQL。此 spike 只驗證基礎共在，不代表已選定大規模多人遊戲架構。

**驗收（真機）**
- [ ] `/home` 與首批接入 App 使用同一 design tokens／共用元件；改一處元件可一致更新，不需複製貼上。
- [ ] 首屏符合 `02-APP-SPEC` §2.1 體積預算；沒有 AI 式長篇自我介紹或不必要解說。
- [ ] 你＋2 個測試帳戶（1 leader、1 member）登入到。
- [ ] 第 2 部機登入 → 第 1 部被踢，`gate_audit` 有記錄。
- [ ] 票 60 秒後失效；重放舊票失敗。
- [ ] 子 App 未接嘅情況下，`PLAT-01` 目錄照樣行得通（唔依賴任何 L1/L2）。
- [ ] active World 帳戶互見角色名稱＋正式基本角色；匿名不能讀取名錄。
- [ ] 兩個登入 session 同在一個可見場景時互相看見虛擬角色；離開／斷線後 Presence 清除；無權限的帳戶不能加入受限場景 channel。
- [ ] Presence payload 不含核對姓名、Email、SCOUT ID 或非必要個資；位置／在線歷史不寫入 SQL，除非另有明確功能決策。
- [ ] 額外個人資料預設不公開，依本人逐欄設定的 `world`／`unit`／`private` audience 回傳；未成年使用者可自行選擇。
- [ ] 修改角色名稱／額外資料設定不改變 membership／App 權限；profile API 不能自行授予 role。
- [ ] 前端 quick edit 更改白名單短文案／排版後無需 Git/Vercel redeploy 即生效；有版本可還原。
- [ ] PIN quick edit 不能讀寫 World 帳戶、回報／投稿、互動者姓名、權限或 secrets。
- [ ] **前端閘門唔當安全邊界**：試用 curl 偽造 `Authorization` → 失敗（票係簽名嘅）。

**風險**：Supabase RLS 寫錯 = 全開放。驗收必須包括「用 member 帳戶直接打 REST API 讀唔到別人資料」。

---

## 4. M2 — ADMIN（你脫離 DB editor）

**範圍**：獨立 `admin` repo／`PLAT-03` 管理 App；不列 Store，使用 World SSO＋個人 scopes。各 App 的 copyright 前端快速編輯器是另一套低權限系統，不屬此 ADMIN。

**做乜**：核對 SCOUT ID＋名冊姓名及 Email＋姓名＋密碼申請（pending → approved/rejected）；姓名只供核對、不公開。批准 SCOUT ID 成員時產生**一次性啟用碼**（領袖線下交付、首次登入強制改密碼——[06-IDENTITY-CONTRACT](06-IDENTITY-CONTRACT.md) §2，B1）；owner 可授權**旅級審批人**限所屬旅（B6）。再建所有 App 共用後台：回報／意見收件箱、作品／網站／教材投稿審核、like/favorite 姓名報表（預設只睇匯總，B8）、帳戶／membership／space 管理、App 上架、audit。各入口用 World SSO＋個人 scopes，不用共享預設密碼。

**驗收**
- [ ] SCOUT ID＋姓名／成人 Email＋姓名申請未批准時不能登入／取票；核對姓名不公開；批准帳戶不會自動授予 leader role。
- [ ] 管理員可在 ADMIN 完成審批、拒絕、停用、密碼重設和 audit 查詢，不用 Supabase dashboard。
- [ ] roster 管理只在授權 scope 生效；未啟用 space／非 roster 帳戶不能進入旅團空間。
- [ ] 停用帳戶後所有新票被拒，已發票依既定短效 session 撤銷政策失效。
- [ ] 每個 App copyright 入口只開該 App 的前端快速編輯器（PIN＋白名單文字／排版欄位）；獨立 `admin` repo 不列 Store，透過另行保存的管理 URL＋World SSO／個人 scopes 登入。
- [ ] ADMIN 有共用回報／意見、作品／網站／教材投稿審核、讚好／收藏者報表；看姓名需 `engagement:read` 並留 audit。
- [ ] 所有操作入 `gate_audit`（邊個、幾時、對邊個、做乜）。

**唔做**：不做即時生效／免審批的公開註冊、Email OTP、Magic Link 或 Google 登入；成人 Email＋密碼申請必須先 pending 並經管理員批准。

---

## 5. M3 — 通告中心（`PLAT-04`）

**範圍**：`scout-circulars` 重建，**通告要登入**（決定 5，推翻舊「公開 feed」方案）。

**做乜**
1. 讀通告 → 要登入（未登入 `anonymous` 只見到「請登入」，唔見標題）。
2. Push 訂閱 → 綁 `account_id`（唔再係匿名 endpoint；圖書館舊 DB 只存 `account_id` 文字欄——[06-IDENTITY-CONTRACT](06-IDENTITY-CONTRACT.md) §9）。
3. 通知 link → 一律指 `PLAT-01` 深層連結（`?app=circulars&next=/notice/<id>`；統一格式見 [02-APP-SPEC](02-APP-SPEC.md) §5）。
4. 為家長開多一批帳戶（M2 已開好通道）。

**唔准動**（SG10-a）：現有 Push 訂閱流程、`start_url`、現有通告 URL 結構 → 只加不減。

**驗收**
- [ ] 舊訂閱者仍然收到通知，撳得入（唔會 404）。
- [ ] 未登入開通告 link → 見登入頁，唔見內容。
- [ ] `scout-circulars` 嘅 `start_url` 冇改。
- [ ] 家長帳戶（`parent` 角色，經 `guardian_links` 連結）睇到通告，但睇唔到旅團名單。

---

## 6. M4 — 中央生態（Scout World identity＋共用 World Supabase）

**順序**：`CEN-02` 服務平台（按已核准公開範圍驗收）→ `CEN-04` 訓練班 → `CEN-05` 專章 → `CEN-03` 管理；所有 2.0 user-facing Apps 共用 Scout World identity 和新的 World Supabase project。不同資料域可由不同負責人管理，但不設每 App 獨立 SQL project、local login 或逐 App 登記。

**每個系統做完定義**：
1. 有效 World 帳戶可開所有正式上架 App，不需逐 App 登記；純公開頁只限明確核准的公開內容；
2. App API 由資料後端驗 World session，並依 unit membership、role、scope 和 resource 驗權；
3. 旅團 space 功能另驗 space active＋該帳戶在所選 space roster 有效；不要求第二次登入；
4. 有 `/api/health`、App 入口暫停及後端 fail-closed 授權；
5. spec 寫齊 14 節；前端不得持有後端 secret。

**`CEN-01` 資料域責任**：先盤點現行 API／schema／角色；2.0 重建資料落在共用 World Supabase，由區方按授權管理該資料域，並使用 World identity、有效 membership 和 scope。

**驗收**：有效 World 帳戶可開所有正式上架 App；`CEN-02` 公開頁只按核准公開範圍可用；無相關 membership／role 的帳戶不得因已登入或 Email 身份讀取私有資料。

**難點**：`scout-admin` 已知為有登記後台嘅管理系統；`BadgeHouse`／`course`／`CERT` 嘅細節仍要按 `03-CATALOG` §5 核實，未核實前唔好臆測功能。

---

## 7. M5 — 旅團生態（**先做 1 個支部，唔准 5 個一齊**）

**順序（同一時間只推一條線）**
1. `TRP-02` 支部 portal（pilot：**幼童軍 21 旅**，你嘅主場）
2. `TRP-04` BOOK（單一 schema，4 config）
3. `TRP-05` BADGE／進度（用戶確認兩者係同一功能）
4. `TRP-01` 旅系統（含點名；接 World identity，資料落在共用 World Supabase，由旅方按授權管理資料域）

**合併前必做**：4 個 BADGE repo＋4 個 BOOK repo 嘅 schema 對照表（表／欄／儲存鍵／差異）→ 寫入對應 spec「§6 資料」節。**冇對照表唔准合併。**

**驗收**
- [ ] 幼童軍 21 旅全條線（portal＋BOOK＋BADGE／進度＋集會）行得通。
- [ ] 所有有效 World 帳戶可開上架 Apps；旅團 space 必須 active 且該帳戶在所選 space roster。
- [ ] 預設每個支部只見自己資料；跨支部只有提供支部授權、接收支部接受後先可讀，並由資料後端逐次驗證。
- [ ] `TRP-01` 使用共用 World Supabase，旅方按授權管理其資料域；不能另設 local login／獨立 SQL project。
- [ ] 旅長／副旅長／管理員只有在已授予所屬旅團 scope 後，才可進入該旅獲授權支部；切換支部由後端驗 roster／role。
- [ ] World 帳戶統一單活躍 session；旅團 roster gate 不是第二次登入。
- [ ] 小童軍：**冇進度／冇 BOOK／冇徽章**，只有「年資記錄」一頁（決定 2）。
- [ ] 之後開第 2 個支部只係加 config，**唔需要改 code**。

---

## 8. M6 — 工具 App（46 個，分批，唔准一次過）

**批次**
- **B1 示範 3 個**：`TOOL-002` 繩結、`TOOL-023` 地圖、`TOOL-060` 集會（合併族，最難）。做完 3 個 = 模板定形。
- **B2 技能＋地圖段**（001–028）：約 15 個。
- **B3 創作＋通訊＋遊戲**（030–053）。
- **B4 活動＋媒體**（060–076）。
- **B5 待確認 14 個**（答完先做）。

**每個 App 做完定義**：`02-APP-SPEC` §11 真機驗收通過＋spec 14 節齊＋`apps` 表欄位齊（`03-CATALOG` §7）＋使用共用 shell／design tokens＋量測首屏體積＋完成 UI 文案精簡檢查＋驗收 PIN 快速編輯只改白名單 text/layout、即時讀取 override 且不觸碰 full ADMIN／私隱資料。

**驗收（每批）**
- [ ] 隨機抽 10% 真機走一次「未登入 → 登入 → 用 → 登出」。
- [ ] 所有 user-facing Apps 使用 World identity；`access_mode` 只控制入口，資料後端仍逐次驗證 World session／roster／role，並記錄後端停用責任方。
- [ ] 冇一個 App 自己存密碼／自己查 DB 判角色。
- [ ] 首屏輕量、按需載入；首頁直達主要任務；沒有 AI 式冗長介紹／無用解說，必要教學／安全說明仍完整。

**現實**：46 個 App 唔會一個月做完。分批上，**每批都可以獨立運作**。

---

## 9. M7 — AI（`AI-01` GEMINI）

**做乜**：寫一份定位文件（`v2/apps/gemini.md`）：統合輔助平台、Canvas 類、**分享即漏**、唔做入口、唔放敏感資料、要保護 → 必須重寫成有後端（決定 4）。

**驗收**：`PLAT-01` 目錄**唔會**出現 GEMINI 做入口；文件明寫「呢個係輔助工具（無保護）」。

---

## 10. M8 — 營運 ＋ 一次上架（runbook）

### 10.1 前置（缺一不可）
| # | 項目 | 為何 |
|:--:|---|---|
| 1 | **回滾演練**（真做一次，唔係寫計劃） | 上線出事要 10 分鐘內復原 |
| 2 | **試行旅／支部**（幼童軍 21 旅） | 用於驗收／回饋；不是已上架 App 的逐人授權閘 |
| 3 | **App 入口停用開關**（`apps.status`） | 關閉單一 App 入口；所有 App 後端仍要按自身授權 fail-closed |
| 4 | **備份**（DB 每日＋storage）＋**還原試過** | 冇試過還原＝冇備份 |
| 5 | **監控**（`/api/health`＋錯誤率＋配額） | 你唔會係最後一個知 |
| 6 | **World 帳戶申請通知／處理流程確認**（ADMIN） | 申請審批、拒絕及開通結果需有清楚可審計的聯絡流程 |
| 7 | **`user_app_prefs` 表＋預設版面** | 一次上架＋用戶自訂（決定 12） |
| 8 | **舊系統仍在線**，直到 2.0 全部驗收（決定 12 後半） | 唔可以出現「兩邊都冇」 |
| 9 | **互動／投稿私隱告知** | 用戶要知道讚好／收藏姓名可由具 scope 管理者查看；投稿會先審核 |
| 10 | **管理員安全開通／復原流程** | 不用固定共用密碼；個人帳戶、強密碼、重設和 audit 有演練 |
| 11 | **回報／投稿／互動與附件保留政策＋審計保留期＋未成年私訊規則** | 確定最小收集、保留期、刪除及未成年人資料處理；審計保留期一並定案（A8，未定前唔稱永久）；未成年私訊**已定案**（2026-12-04 用戶放寬：默認開、可收發，保留封鎖／舉報／防垃圾——[01-DECISIONS](01-DECISIONS.md) B7 修訂） |

### 10.2 上架日流程
1. 先在未正式上架的封閉測試環境由 pilot 用戶驗收；測試邀請只控制測試環境，不能形成正式 App 的逐人登記閘。
2. 通過安全／功能驗收後將 App 設為 `live`，所有有效 World 帳戶均可開啟；使用者的 `default_visible` 只影響目錄排版，不影響通行。
3. 通知 pilot 用戶（WhatsApp）→ 收 24 小時反饋。
4. 有 critical → 該 App `paused`，其餘照行（**唔使全站停**）。
5. 全部穩定 7 日 → 舊系統標 `retired`（**唔刪 repo**，留檔）。

### 10.3 上架後 72 小時
- 每日睇：登入失敗率、被踢（1 部機）次數、`gate_audit` 異常、App 錯誤率。
- 收集「自訂版面」使用情況（決定 12）→ 判斷預設版面改唔改。

---

## 11. 進度睇板（本文件即係睇板）

| 里程碑 | 狀態 | 備註 |
|:--:|---|---|
| M0 | 🟡 更新中 | 同步 World identity、全 App 通行、旅團 space＋roster；待補兩份 App spec／核實資料 API 與功能設定契約 |
| M1a／M1b | ⬜ 未開始 | B10 拆段：M1a＝帳戶／登入／票／session／白名單先行；M1b＝shell／名牌／快速編輯／Presence 跟手；所有 user-facing Apps 接入；包含 CEN-01／TRP-01 |
| M2 | ⬜ | 卡：M1 |
| M3 | ⬜ | 卡：M1（要帳戶） |
| M4 | ⬜ | CEN-01 接 World identity、保留可行的資料後端責任；`BadgeHouse`／`course`／`CERT` 細節待核實 |
| M5 | ⬜ | TRP-01 接 World identity＋space roster；卡：資料 API 契約及 BADGE／BOOK schema 對照 |
| M6 | ⬜ | 卡：M1＋模板定形（B1） |
| M7 | ⬜ | 只需文件 |
| M8 | ⬜ | 卡：全部 |

> 更新規則：每完成一個里程碑，改呢張表＋寫一句「實際做咗乜、同計劃差幾多」。**唔准只改 emoji 唔寫差異。**

---

## 12. 誠實限制（每次交付都要照抄）

1. `member_gate_v1.1.sql` **未實測**（未跑過 migration）。
2. CSV 嘅 layer／app_id ／合併去向**係由 repo 名推測**，L／M 信心嗰批未核實。
3. 用戶已確認進度追蹤即 BADGE（`TRP-05`）；4 個舊 BADGE repo 嘅 code/schema 尚未檢視。
4. 冇買網域 → 只可以軟閘、60 秒票、逐個 PWA 安裝（`00-OVERVIEW` §4）。
5. GEMINI 保護唔到（Canvas 分享即漏），除非重寫成有後端。
6. 我未睇過 91 個 repo 嘅**代碼**，只睇過名／homepage／部署狀態。
