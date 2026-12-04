# v2.0 — 共用資料契約（資料域・RLS・雙 project・遷移）

> **用途**：2.0 共用資料底座嘅**唯一真相**：World Supabase 雙 project 規則、資料域地圖、RLS 鐵則、migration／備份、跨 App 交換、冒險日誌↔BOOK 邊界、Presence 資料規則。其他檔只放連結。
> 上游：[01-DECISIONS](01-DECISIONS.md) §21–22｜[06-IDENTITY-CONTRACT](06-IDENTITY-CONTRACT.md)
> 下游：全部 App spec 嘅「§6 資料」；M1 開工第一件事係照呢份建 schema。
> 拍板紀錄：2026-12-04 用戶要求「其他寫曬先，起好初稿先建遊戲底座」；本文件補完 M0 兩個未勾項（CEN-01／TRP-01 高層邊界＋雙 project 定稿）。

---

## 0. 兩條鐵則

1. **共用 project ≠ 共用權限**：一庫多域，但每個域有自己嘅 RLS；任何讀寫都係「先驗 World 身份 → 再驗該域規則」。
2. **前端唔可信**：app slug、role、unit 全部由 server-side／RLS 判定；前端傳嚟嘅任何身份欄位只作 UX 參考。

---

## 1. World Supabase 雙 project（[01-DECISIONS](01-DECISIONS.md) §21 落地）

| Project | 用途 | 資料 |
|---|---|---|
| `production` | 日常運作；全部 2.0 Apps 共用（**圖書館除外**） | 真實資料 |
| `testing` | 整合／驗收測試 | **只准合成／去識別化資料**；唔複製真實會員個資 |

- 圖書館留喺舊 Supabase account，短期唔搬；對接見 [06-IDENTITY-CONTRACT](06-IDENTITY-CONTRACT.md) §9（`account_id` 文字欄，唔做 cross-account FK）。
- **Migration 流程**：`testing` 跑通 → review → `production`；每個 migration 檔案要可獨立 rollback（down script 或「新增表可 drop」）；**唔准**手改 production schema 唔留 script。
- **備份**：production 每日 DB＋storage 備份；**還原要試過**（M8 前置 #4）；testing 唔使備份。
- **Env vars**：connection／service key 只喺 Vercel server-side environment；前端只有 anon key＋RLS；service-role 永唔落瀏覽器。
- 實際建立 account／project 屬 **M1 基礎建置**；本文件只係契約。

---

## 2. 資料域地圖（邊啲表屬於邊個）

| 資料域 | 主要表（概念） | 域主 | RLS 要點 |
|---|---|---|---|
| **World 核心**（身份） | `world_accounts`、`account_identities`、`registration_requests`、`memberships`、`spaces`、`guardian_links`、`world_profiles`、`profile_fields`、`sessions`、`ticket_jti`、`gate_audit` | platform（PLAT-02） | 只讀自己；管理寫入要 `world:*` scope＋audit |
| **World 目錄／營運** | `apps`、`user_app_prefs`、`app_content_overrides`、`feedback_items`、`content_submissions`、`engagement_events` | platform（PLAT-01／03） | prefs 只讀寫自己；override／審核要 scope |
| **通告（圖書館）** | 舊 account：notice 內容＋`push_subscriptions`（加 `account_id` 文字欄） | platform（PLAT-04） | 要登入先見內容；訂閱只屬於自己 account |
| **區方資料域** | 區系統業務資料＋區徽章（`CEN-01`／`CEN-01a`） | district（區方按授權管理） | 區職員 scope；跨單位要 grant |
| **旅團資料域** | 旅系統／點名／roster 衍生資料（`TRP-01`） | troop（旅方按授權管理） | `space.active`＋roster；職務 scope |
| **支部紀錄域** | `book_records`、BADGE／進度（`TRP-04`／`TRP-05`） | platform＋支部領袖（簽核） | 後端逐筆驗（[06-IDENTITY-CONTRACT](06-IDENTITY-CONTRACT.md) §5）；跨支部要 grant |
| **遊戲資料域** | 冒險日誌、小隊動物、LV／經驗、競技記錄 | platform | 低敏感；**唔混入正式童軍表**（§7） |
| **場景／共在** | `scenes` 註冊、Presence（**唔落 SQL 歷史**） | platform | 見 §6 |

**命名／主鍵慣例**：主鍵一律 `account_id`（唔用 `member_id`）；`unit_id` 格式 `<branch>-<旅號>` 或 `troop-<旅號>`；時間欄 `created_at`／`updated_at`；正式紀錄只軟刪。

---

## 3. 跨 App 交換規則

- App 之間**唔准**直接讀對方資料表；一律經 API／事件，由**資料域主**後端驗權。
- 跨支部共享用 `branch_data_grants`（提供方、接收方、資料類別、狀態、有效期）；任何一方撤回即停（[03-CATALOG](03-CATALOG.md) §6.2）。
- 匯出＝當時快照＋時間戳；匯出檔案算敏感資料，跟該域保留政策。

---

## 4. 冒險日誌 ↔ 正式 BOOK 邊界（答 [05-ROLE-AUDIT](05-ROLE-AUDIT.md) #5）

**原則（寫死）**：冒險日誌係**非正式**遊戲經歷；**永不自動**變成 BOOK／BADGE 紀錄。領袖認為值得記錄 → 自己按正式 BOOK 流程另行輸入。

| 要素 | 規則 |
|---|---|
| 保存 | 日誌每筆記 `account_id`、場景／遊戲、內容、`created_at`；另記來源（`source_app`／`source_ref`） |
| 歸屬 | 存遊戲資料域；可按 unit 歸屬顯示俾所屬領袖**參考**（只讀） |
| 領袖查閱 | 領袖喺旅團空間見到所屬成員日誌摘要（只讀）；唔可以直接「認可成 BOOK」一鍵寫入 |
| 正式記錄 | 領袖手動開 `TRP-04` BOOK 按正常簽核流程記錄；BOOK 紀錄嘅 `note` 可引用日誌 ref，但兩邊資料**分表、分生命週期** |
| 驗收 | 自動同步 job = 0 條；日誌表同 `book_records` 冇 FK；任何 API 唔可以由日誌寫入 BOOK |

---

## 5. 遊戲化資料域（LV／寵物／競技）

- 全部只係「導航與表達」（[01-DECISIONS](01-DECISIONS.md) §23–24）；敏感度 low–medium。
- 只存遊戲資料域；**唔准**加欄落 `book_records`／BADGE 表。
- 養成／競技規則未定前，表結構保持極簡（事件流＋狀態），唔預先做數值系統。

---

## 6. 同場景即時共在（Presence）最低契約

| 項 | 規則 |
|---|---|
| Channel | `scene:<scene_slug>`（公開場景）或 `scene:<scene_slug>:<unit_id>`（受限場景）；private channel |
| 授權 | World backend 發**短效可驗權 user JWT** 供 Realtime 連接；`realtime.messages` RLS 限制 channel；service-role key 唔落瀏覽器 |
| Payload 白名單 | 只准 `character_name`、基本角色標籤、輕量狀態（如「喺酒館」）；**唔准**核對姓名／Email／SCOUT ID／位置歷史 |
| 離線 | 離開／斷線即清除 Presence；**唔寫 SQL 歷史**（除非另日有明確功能決策） |
| 未定 | 場景人數上限、斷線重連寬限 → M1b spike 後定 |

---

## 7. CEN-01／TRP-01 高層邊界（M0 未勾項；詳見各 App spec）

| | `CEN-01` 區系統 | `TRP-01` 旅系統 |
|---|---|---|
| 現有 repo | `scout-district-portal`（已部署）、`dbs3.0`（區徽章 3.0，併入） | `troop-portal`（已部署）、`troop_portal`（未部署）、`troop-attendance`（點名，併入） |
| 資料責任 | 區方業務資料域＋區徽章 | 旅方資料域＋點名＋跨支部授權中心 |
| 身份接入 | World identity；唔設 local login | World identity＋`space.active`＋roster |
| 2.0 資料 | 共用 World production project 嘅區資料域 | 共用 World production project 嘅旅資料域 |
| 未核實（開工前要盤點） | 舊資料表／業務流程／API 未睇 code | 舊點名資料結構／旅長職務模型未睇 code |

> 呢張係**高層邊界**（夠共用契約用）；個別功能 schema 喺各 App 開工前補（見 [`apps/district.md`](apps/district.md)／[`apps/troop.md`](apps/troop.md) §13）。

---

## 8. 保留／刪除／測試資料

- 各域保留政策喺該 App spec §6 定；**審計保留期待定**（[03-CATALOG](03-CATALOG.md) §8 #11，M8 拍板）——**初稿建議 7 年**（對齊機構審計慣例）；未定前唔宣稱永久。
- 未成年資料：最小收集；刪除／更正流程喺 M8 #11 一並定。
- testing project 只准合成／去識別資料；遷移抽樣對數用假資料。

---

## 9. 變更紀錄

| 日期 | 版號 | 改乜 |
|---|---|---|
| 2026-12-04 | 契約 v1 | 初稿：雙 project／資料域地圖／跨 App 交換／冒險日誌↔BOOK 邊界／Presence 最低契約／遊戲資料域／CEN-01＋TRP-01 高層邊界（補完 M0 兩個未勾項） |
