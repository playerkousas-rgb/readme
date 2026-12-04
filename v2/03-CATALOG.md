# v2.0 — 分類目錄（App 編號、合併去向、待確認）

> **呢份係 2.0 嘅「貨架」**：每個 App 有固定編號，你同 Agent 都用同一個號講嘢。
> **逐個 repo 對照（可篩可排）**：[`../docs/readme-2.0-inventory.csv`](../docs/readme-2.0-inventory.csv)
> **一頁數字**：91 個 public repo → **約 70 個 2.0 App**（27–28 個 repo 合併成 9 個合併目標＝7 個 App＋2 個子模組併入、1 個退役）＋ 2 個全新（身份核心、ADMIN）。

---

## 0. 一頁數字

| 層 | App 數（2.0） | 來源 repo | 狀態 |
|:--:|:--:|:--:|---|
| L0 平台 | **4** | 2 個現有 + 2 個全新 | PLAT-01/04 重建；PLAT-02/03 新增 |
| L1 中央生態 | **5–6** | 9 個 repo（含 2 個子模組、1 個退役、1 個待確認） | 逐個重建 |
| L2 旅團生態 | **4** | 16 個 repo | 全部合併／重建 |
| L3 工具 | **46** | 53 個 repo | 重建 / 合併 / 待確認 |
| L4 內容素材 | **3** | 3 個 repo | 重建 |
| L5 基礎設施 | **6** | 7 個 repo | 重建 / 待確認 |
| L6 AI | **1** | GEMINI（private） | 定位：輔助工具，無保護 |
| L7 治理 | **1** | `readme` | 2.0 規格包 |

---

## 1. 編號規則（唔准自創）

| 層 | 前綴 | 例子 | 意思 |
|:--:|---|---|---|
| L0 | `PLAT-` | `PLAT-01` | 平台部件（4 件） |
| L1 | `CEN-` | `CEN-02` | 中央生態系統 |
| L2 | `TRP-` | `TRP-04` | 旅團生態 |
| L3 | `TOOL-` | `TOOL-002` | 工具（後面有段位，見 §2） |
| L4 | `CONTENT-` | `CONTENT-01` | 內容與素材 |
| L5 | `INFRA-` | `INFRA-01` | 基礎設施 |
| L6 | `AI-` | `AI-01` | AI |
| L7 | `GOV-` | `GOV-01` | 治理 |

- **子模組**加細楷後綴：`CEN-01a`（區系統內嘅區徽章）。
- **號碼一經分配，永唔重用**（退役都保留號，標 `retired`）。
- 段位只可以往後加，唔可以插隊（同 docs 命名規則一致）。

---

## 2. L3 工具段位（每段 10 個號，方便分類）

| 段 | 範圍 | 內容 | 現有 |
|:--:|---|---|---|
| 001–009 | 童軍技能 | 繩結、先鋒、追蹤符號、求生 | 001 航空圖鑑＊、002 繩結、003 先鋒 |
| 011–019 | 知識／計劃 | AYP、津貼／獎勵、其他證書 | 011 AYP、012 BP（待確認）、013 追蹤符號＊＊、014 求生 tin＊＊ |
| 020–029 | 地圖／戶外 | 地圖、營地、定向、路線、圖鑑 | 020 鳥類圖鑑（合併 3→1）、021 畫路線、022 營地、023 地圖、024 HM20C、025 3D 地圖、026 定向、027 3D 工具、028 童軍世界（⚠️ 同平台名 Scout World 撞名，上架前要改名，新名待定） |
| 030–039 | 創作／圖像 | 圖卡、紙公仔、禪繞、鏡像 | 030–034 |
| 040–049 | 通訊／密碼 | 解碼、摩斯、電碼 | 040–043 |
| 050–059 | 遊戲 | 幼童軍遊戲、小遊戲、線上遊戲 | 050–053 |
| 060–069 | 活動／集會 | **集會（合併 5→1）**、計分、雷達、相機、典禮 | 060–065 |
| 070–079 | 媒體／設計 | 圖標、相片、設計、簡報、影片 | 070–076 |

> ＊`TOOL-001` 本應係「童軍技能」段，但航空圖鑑係最早嘅成品，保留 001 做「旗艦示範」，唔搬號（搬號會壞連結同記憶）。
> ＊＊013／014 內容屬「童軍技能」，但號已編喺 011–019 段；**號碼一經分配唔重編**（C4 修正：唔再列喺 001–009 行，避免同段位規則撞）。

---

## 3. 合併表（你重建時最抵做嘅一步）

| 目標 App | 由邊幾個 repo 合併 | repo 數 | 慳 | 理由 |
|---|---|:--:|:--:|---|
| `TRP-02` 支部 portal | gh／cubs／sc／vs／rs_portal | 5 → 1 | −4 | 同一套版面，只差支部名同功能開關 |
| `TRP-04` BOOK | CUBSBOOK／SCOUTBOOK／VSBOOK／ROVERBOOK | 4 → 1 | −3 | 同一套資料結構（要 schema 對照） |
| `TRP-05` 徽章＋進度 | cubs／scout／vs／roverbadge（BADGE 即進度追蹤） | 4 → 1 | −3 | 同一功能族，不另設進度 App |
| `TRP-01` 旅系統 | troop-portal／troop_portal／troop-attendance | 3 → 1 | −2 | 點名係旅系統一頁 |
| `TOOL-060` 集會 | gh／cubs／scout／vs／rsmeeting | 5 → 1 | −4 | 你話做得唔好要重做；分 5 份＝同一個 bug 修 5 次 |
| `TOOL-020` 鳥類圖鑑 | AvianDex／birddex3（＋skw-birdex2 未部署） | 2–3 → 1 | −2 | 同一份資料 |
| `CEN-01a` 區徽章 | dbs3.0 → 併入 CEN-01 | 1 | −1 | 區系統一個模組 |
| `CEN-04a` 證書 | CERT → 併入 CEN-04 | 1 | −1 | 訓練班一個模組 |
| `INFRA-02` 轉駁器 | router／troop-router | 2 → 1 | −1 | 同一功能 |
| **合計** | **27–28 個 repo → 9 個目標（7 App＋2 子模組併入）** | | **−20~21** | |

**唔合併（保持獨立）**：`photo-edit`／`Photo-Prep`／`Icon-Maker`（用途唔同）、`GAME`／`minigame`／`CUBSGAME`（客群唔同）、所有 L1 系統（責任邊界唔同）。

> ⚠️ **合併前必須做 schema 對照**（4 本 BOOK、4 個 BADGE、5 個 portal 嘅資料表／儲存鍵）。冇對照就合併＝搬錯資料。呢步我未做。

---

## 4. 各層清單

### L0 平台（4 件）

| 編號 | 名稱 | 現時 | 動作 | 備註 |
|:--:|---|---|:--:|---|
| `PLAT-01` | APP STORE 殼（唯一入口／目錄／搜尋／我的最愛／自訂版面） | `website` | 重建 | 一次上架＋用戶自訂 |
| `PLAT-02` | 中央身份核心（開戶、登入、票、1 部機；只管 central apps） | — | **新增** | 寄生 `PLAT-01` 的 `/login`、`/api/ticket` |
| `PLAT-03` | ADMIN（World 審批、所有 App 共用後台、回報／投稿審核、互動分析、政策與審計） | `scout-admin`（REPO ADMIN；**用戶 2026-12-04 指明**：原本做登記＋回報） | **重建／整合** | 獨立、不列 Store 的管理 App；用個人 World SSO／scopes，與各 App 的 copyright 快速編輯器完全分開 |
| `PLAT-04` | 通告中心（要登入）＋ Push | `scout-circulars` | 重建 | 訂閱要綁 `account_id`；通知 link 指 APP STORE（`?app=circulars&next=…`） |

### L1 中央生態（5 個系統；子模組唔另立門戶）

| 編號 | 名稱 | 現時 | 動作 |
|:--:|---|---|:--:|
| `CEN-01` | 區系統（＋`CEN-01a` 區徽章；區方管理所屬資料域） | `scout-district-portal`、`dbs3.0` | 重建並接 World identity；2.0 資料使用共用 World Supabase（`dbs` 退役） |
| `CEN-02` | 服務平台（成員系統；公開使用） | `member-portal` | 重建；公開使用範圍不強制中央登入，後續 spec 明列例外／受保護頁面 |
| `CEN-03` | 管理系統（業務登記；本身有登記後台） | `scout-admin` | 重建；**2026-12-04 拍板保留**（同 PLAT-03 拆兩個 App）：業務登記流程（開旅團 account／貼 API KEY／URL 之類配置、工具 App 回報）留喺呢度，與 L0 身份開戶分開 |
| `CEN-04` | 訓練班系統（＋`CEN-04a` 證書） | `course`、`CERT` | 重建 |
| `CEN-05` | 專章秘書系統 | `BadgeHouse` | 重建（**待你確認**） |
| `CEN-06` | 徽章／專章內容平台？ | `scoutapp`（Flask） | **待確認**（可能併入 CEN-05 或 L4） |

### L2 旅團生態（4 個 App）

| 編號 | 名稱 | 現時 | 動作 |
|:--:|---|---|:--:|
| `TRP-01` | 旅系統（含點名；旅方管理所屬資料域） | `troop-portal`、`troop_portal`、`troop-attendance` | 重建並接 World identity；2.0 資料使用共用 World Supabase |
| `TRP-02` | 支部 portal（5 config：gh／cubs／scout／vs／rs） | 5 個 `*_portal` | 合併重建 |
| `TRP-04` | 紀錄冊 BOOK（4 config） | 4 本 BOOK | 合併重建 |
| `TRP-05` | BADGE／進度追蹤（4 config：cubs／scout／vs／rs） | 4 個 `*badge` | 合併重建；BADGE 即進度，唔另設 TRP-03 |

### L3 工具（46 個編號；逐個見 CSV）

- **已定、要重建（32 個）**：TOOL-001/002/003/011/013/014/020/021/022/023/024/025/026/027/028/034/041/042/043/050/051/052/060/062/063/064/070/071/072/073/074/075（逐個名見 CSV）
- **待確認（14 個）**：TOOL-012/016/017/018/019/030/031/032/033/040/053/061/065/076（見 §5）
- **合併入其他**：`TOOL-060` 集會（5→1）、`TOOL-020` 鳥類圖鑑（2–3→1）

### L4 內容素材（3）

| 編號 | 名稱 | 現時 | 動作 |
|:--:|---|---|:--:|
| `CONTENT-01` | 素材庫 | `Materials` | 重建 |
| `CONTENT-02` | PPT 產生 | `PPTMAKER` | 重建 |
| `CONTENT-03` | 文件／Markdown | `MD` | 待確認 |
> 圖卡／PPT／連結嘅**內容本身**喺 `PLAT-01` 嘅 `pages`／`categories`，唔另立 App。

### L5 基礎設施（6）

| 編號 | 名稱 | 現時 | 動作 |
|:--:|---|---|:--:|
| `INFRA-01` | API 代理（`/api/proxy`） | `api` | 重建 |
| `INFRA-02` | 轉駁器（短連結／跳轉） | `router`、`troop-router` | 合併重建 |
| `INFRA-03` | Agent 指令／共用設定 | `AGENT` | 重建 |
| `INFRA-04` | 待確認（Python） | `answer` | 待確認 |
| `INFRA-05` | Git 連結工具 | `gitlink` | 待確認 |
| `INFRA-06` | 記帳（內部營運？） | `bookkeeping` | 待確認 |
> **2.0 新增（未有 repo）**：備份、監控、成本睇板、測試環境 → 併入 `INFRA-03` 或 `PLAT-03`，唔另立 App。

### L6 / L7

| 編號 | 名稱 | 說明 |
|:--:|---|---|
| `AI-01` | GEMINI（統合輔助平台） | Canvas 類，**分享即漏**；唔做入口、唔放機密（[00-OVERVIEW](00-OVERVIEW.md) §5） |
| `GOV-01` | 真理倉 `readme` | 2.0 規格包、模板、審計 |

---

## 5. 待確認 21 個（我唔知你係咪仲要；逐個答「要／唔要／叫乜」）

| repo | 編號 | 我嘅猜測 | 一句問法 |
|---|---|---|---|
| `BP` | TOOL-012 | Baden-Powell／步操？ | 呢個係做乜？ |
| `DGA` | TOOL-016 | ？ | 縮寫代表乜？ |
| `forward` | TOOL-017 | 先鋒工程（同 pioneer 重複？） | 同 `pioneer` 有咩分別？ |
| `upgrade` | TOOL-018 | 升級／轉換工具？ | 做乜嘅？ |
| `Veritas`／`Veritas-Project`／`veritas2` | TOOL-019 | 三個同名系列 | 邊個係現行？另外兩個退役？ |
| `card`／`cardmaster` | TOOL-030/031 | 圖卡／圖卡製作 | 兩個都要，定合併？ |
| `doll` | TOOL-032 | 紙公仔 | 仲要嗎？ |
| `mirror` | TOOL-033 | 對稱繪圖 | 仲要嗎？ |
| `code` | TOOL-040 | 編碼工具 | 同 `decode`／`MCScript` 重複？ |
| `onlinegame` | TOOL-053 | 線上遊戲 | 仲要嗎？ |
| `event` | TOOL-061 | 活動報名 | 要唔要收費？ |
| `ceremony` | TOOL-065 | 典禮流程 | 仲要嗎？ |
| `makemovie` | TOOL-076 | 影片製作 | 仲要嗎？ |
| `scoutapp` | CEN-06 | 徽章內容平台 | 併入 `CEN-05` 定獨立？ |
| `scout-admin` | CEN-03 | 管理系統（業務登記） | **2026-12-04 答**：「ADMIN」＝呢個 repo（REPO ADMIN，原本做登記＋回報）；同 `PLAT-03` 同一來源 repo，2.0 拆**兩個 App**（用戶拍板）——`PLAT-03`＝世界管理（審批／審核／GM）；`CEN-03`＝**業務登記**（保留；例：開旅團 account 要貼 API KEY／URL、工具 App 回報——塞入 PLAT-03 好難處理） |
| `BadgeHouse` | CEN-05 | 專章秘書 | 係咪就係「專章秘書系統」？ |
| `course`／`CERT` | CEN-04/04a | 訓練班＋證書 | 證書併入訓練班 OK？ |
| `answer` | INFRA-04 | ？ | 做乜？ |
| `gitlink` | INFRA-05 | Git 工具 | 仲要嗎？ |
| `bookkeeping` | INFRA-06 | 記帳 | 係你私人記帳定童軍用？ |
| `MD` | CONTENT-03 | 文件工具 | 併入內容素材？ |

> 呢 21 個**唔會阻住開工**：M1（身份＋APP STORE）同佢哋無關。可以一路做一路答。

---

## 6. BADGE 就係進度追蹤（已確認）

你已確認：「進度追蹤 = BADGE」。因此：

- **唔設獨立 `TRP-03`**，避免把同一功能重複列成兩個 App。
- 四個支部嘅 `*badge` 統一編為 `TRP-05`，名稱用「BADGE／進度追蹤」，每支部一個 config（`cubs`／`scout`／`vs`／`rs`）。
- 小童軍 `gh` 仍然冇 BADGE／進度系統；年資徽章記錄留喺 `TRP-02` 支部 portal 內。
- 開工前仍要對照 4 個 BADGE 舊 repo 嘅資料表、項目清單、進度規則；「功能等同」唔代表 schema 已相同。

### 6.1 共用 World Supabase 與資料授權（用戶已定原則）

- Scout World 2.0 使用新的 Supabase project；除現有圖書館外，所有 2.0 Apps 共用此資料庫。圖書館現時留在另一 Supabase account，短期不遷移。
- 共用 project 不等於共用資料權限：按資料域設計 schema／table，所有敏感資料使用 RLS；每次讀寫仍逐項驗 World session、space roster、role、scope 和 resource ownership。
- `CEN-01`／`TRP-01` 可由區／旅負責其資料域與日常管理，但不另建各自的 2.0 Supabase project 或 local identity；使用共用 World project 的明確資料域與授權。
- 所有已上架 user-facing Apps 都接入 Scout World identity；有效 World 帳戶可開啟 App，不需逐 App 登記。旅團 space 另驗 space active＋該帳戶在所選 space roster 有效。
- App 內 leader/admin 功能仍按明確的 unit membership、role、scope 授權；Email／能開 App 本身不授予管理權。Store 停止入口不能取代 App 後端授權。
- `backend_operator: district|troop` 僅表示共用資料域的維護責任，不代表獨立 SQL project、local identity、local login 或免 World session。
- 此決策不代表已檢視現行程式、資料表或 Vercel/Git 設定；開工前仍需盤點現有資料契約，並以 migration／RLS 測試驗證 World 身份接入。前端不存後端 secret。

### 6.2 跨支部資料授權（用戶已定原則）

- 預設：每個支部只睇自己支部嘅 BADGE／BOOK／portal 資料。
- 旅系統（旅長／副旅長／管理員）只在明確授予的旅團 scope 內，並在該旅團 space active、角色有效時，按職務查看獲授權支部資料；唔代表支部之間自動互通或可讀所有私人內容。
- 跨支部共享採**雙方同意**：資料提供支部先指定可共享嘅資料類別及接收支部；接收支部確認接受後，先開放指定範圍。任何一方撤回／拒絕，該授權不得生效或須停止。
- 開工 spec 必須列明 grant 記錄（提供方、接收方、資料類別、狀態、有效期／撤回時間）及審計；後端每次讀取都要驗證，唔可以只靠前端隱藏。
- **實作細節待各 App spec 定義**：由邊個代表支部批准／接受、授權到期政策、共享資料類別的最小粒度。

> 以上係授權規則，唔係對現有系統已具備此功能嘅聲稱。舊資料結構仍未檢視，合併前要做 schema 對照。

## 7. APP STORE 目錄 metadata（驅動「用戶自訂版面」）

`PLAT-01` 嘅 `apps` 表 2.0 欄位（每個 App 上架要填齊；`access_mode`／`apps.status` 等 enum 值清單統一見 [06-IDENTITY-CONTRACT](06-IDENTITY-CONTRACT.md) §12）：

| 欄 | 例 | 用途 |
|---|---|---|
| `slug` | `knotmaster` | `?app=` 唯一鍵 |
| `app_id` | `TOOL-002` | 對應本目錄 |
| `name_zh`／`name_en` | 繩結／Knots | 雙語顯示 |
| `layer`／`category` | L3／技能工具 | 分類、篩選 |
| `icon` | `/icons/knot.svg` | 目錄卡 |
| `desc_zh`／`desc_en` | 一句 | 目錄卡 |
| `access_mode` | `entry-gate` | 上架 App 入口政策（[docs/62](../docs/62-one-control-plane-for-all-apps.md)）；不取代 App 自己後端授權 |
| `scopes` | `apps:read` | 目錄入口預設對所有有效 World 帳戶開放；敏感操作另按 App scope 驗權 |
| `default_groups` | `["常用","訓練"]` | 預設分類 |
| `default_visible` | `true` | 預設要唔要（用戶可改） |
| `pilot_units` | 空／移除 | 不用於逐人／逐旅團 App 登記；正式上架 App 對所有有效 World 帳戶開放 |
| `status` | `live`／`paused`／`retired` | 停用／退役 |
| `identity_mode` | `central` | 所有 2.0 user-facing App 沿用 Scout World identity；不另設 local 登入模式 |
| `backend_operator` | `platform`／`district`／`troop` | 後端責任方；用於系統交接 |
| `session_policy` | `central_single_device`／`none` | World 帳戶預設單一活躍 session；`none` 只適用經批准的純公開內容 |

**預設版面規則**（新用戶一登入見到乜）：
- 所有有效 World 帳戶可看／開啟所有已上架 Apps；使用者可自訂擺位、分類與隱藏，顯示偏好不等於資料授權
- `owner`／`admin` 只在明確 platform 或 unit scope 執行管理；中央身份不自動延伸成各 App 的 leader 權限
- `leader`：按所屬旅團／支部 membership 使用該 scope 功能；跨支部資料仍按雙方批准授權
- 一般成員能否查看所屬空間的私人內容，由該 App 的資料政策及 roster／role 決定；不可只因登入或社交權限推斷可讀 Scout Book／進度

---

## 8. 新增一個 App 嘅流程（5 步，唔准跳）

1. **分配編號**：喺本目錄攞下一個未用號（段位見 §2）；退役號唔重用。
2. **寫 spec**：`v2/apps/<slug>.md` 用 [02-APP-SPEC](02-APP-SPEC.md) 模板，14 節填齊。
3. **定 scope**：用 §4 對照表嘅寫法；新 scope 先入 `02-APP-SPEC` §4。
4. **上架設定**：`apps` 表填齊 §7 欄位；正式上架後不設逐人 `pilot_units` 門檻；若需封閉測試，另列臨時測試政策與退出日期。
5. **驗收**：[02-APP-SPEC](02-APP-SPEC.md) §11 真機逐條 ＋ §5 自檢 11 條 ＋ 跑 `node scripts/spec_lint_v1.0.mjs` 全綠（自動驗 scope／編號／支部代號／14 節／舊字眼回歸）。

---

## 9. 唔准做

- ❌ 自創編號（例 `TOOL-100` 跳段）。
- ❌ 同一個 App 兩個層（例「又係 portal 又係工具」）。
- ❌ 未寫 spec 就開工。
- ❌ 為改名而改現有 repo 名（會壞連結；用編號對照）。
- ❌ 冇 schema 對照就合併。
