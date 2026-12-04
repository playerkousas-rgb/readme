# `v2/` — README 2.0 規格包（入口）

> **呢個資料夾係 2.0 嘅唯一真相**（根 `README.md` 講 1.0，凍結中，等 2.0 上線才改）。
> 對象：你（決策）＋ Agent（開工）。

---

## 1. 讀嘅次序（Agent 開工必讀 5 份）

| # | 檔案 | 幾時讀 | 你會得到 |
|:--:|---|---|---|
| 1 | [`00-OVERVIEW.md`](00-OVERVIEW.md) | 第一次 | 八層係乜、L0 四件、唔買網域嘅後果、一次上架點做 |
| 2 | [`03-CATALOG.md`](03-CATALOG.md) | 要知道「呢個 App 叫乜編號」 | 編號規則、合併表、待確認清單 |
| 3 | [`02-APP-SPEC.md`](02-APP-SPEC.md) | 開工前 | 14 節模板、scope 對照、驗收清單 |
| 4 | [`apps/<slug>.md`](apps/) | 開工前 | 該 App 嘅 14 節規劃書 |
| 5 | [`06-IDENTITY-CONTRACT.md`](06-IDENTITY-CONTRACT.md) | 開工前 | 帳戶／票／session／roster／scope／名牌**唯一規則**（其他檔只放連結） |

補充（有需要才讀）：
- [`01-DECISIONS.md`](01-DECISIONS.md)：初始定案＋2026-11-28 修訂＋2026-12-04 修訂（§24 世界介面）；舊決策由最新明確修訂覆蓋；歷史決策喺 [`01a-HISTORY.md`](01a-HISTORY.md)。
- [`04-BUILD-ORDER.md`](04-BUILD-ORDER.md)：M0–M8 施工順序、每步驗收、上架 runbook。
- [`06-WORLD-UI.md`](06-WORLD-UI.md)：**世界介面定案**（像素遊戲大廳、場景↔建物對照、場景註冊契約、遊戲化邊界）；做 `PLAT-01`／任何場景前必讀。
- [`07-DATA-CONTRACT.md`](07-DATA-CONTRACT.md)：**共用資料契約**（雙 project、資料域／RLS、遷移／備份、跨 App API 契約、`CEN-01`／`TRP-01` 高層邊界）。
- [`08-INTEGRATION-UX.md`](08-INTEGRATION-UX.md)：**接駁其他系統／工具**（三種接入模式、統一用戶旅程、方便用戶八原則）。
- [`05-ROLE-AUDIT.md`](05-ROLE-AUDIT.md)：按用戶、程序員、遊戲策劃、美術、童軍治理等視角做的作者側多角色預審；**不是正式金魚審**。
- [`../docs/readme-2.0-inventory.csv`](../docs/readme-2.0-inventory.csv)：91 個 repo 逐個對照（可篩）。

---

## 2. 一頁現況（2026-11-28）

> **改完任何 v2 spec → 跑 `node scripts/spec_lint_v1.0.mjs`**（幾秒；自動驗 scope 對照、id／slug、支部代號、14 節齊唔齊、舊字眼回歸——檢討報告 E）。任何 FAIL 未清唔准提交；`node --test scripts/spec_lint.test.mjs` 係佢嘅守護測試。

| 里程碑 | 狀態 | 下一步 |
|:--:|---|---|
| **M0 真理倉 2.0 共用基礎** | 🟡 更新中：核心規則、repo 去留、共用契約 | ✅ 世界介面已定案（像素遊戲大廳，[06-WORLD-UI](06-WORLD-UI.md)；MVP 7 卡組合已拍板，LV／心心未定）；定清 World 身份／跨 App 接入、共享資料與權限、共用 UI／互動和營運規則；盤點舊真理倉內容搬遷。個別 App 功能 spec 留到該 App 開工前完成 |
| M1 身份 | ⬜ | 下一步：按 `04-BUILD-ORDER` 開工 |
| M2 ADMIN | ⬜ | 卡 M1 |
| M3 通告 | ⬜ | 卡 M1 |
| M4–M6 生態＋工具 | ⬜ | user-facing Apps 接 Scout World 並共用 World Supabase；CEN-01／TRP-01 先盤點現有資料 API／role 契約，再遷入共用資料域 |
| M7 AI 定位 | ⬜ | 只需文件 |
| M8 營運＋上架 | ⬜ | 卡全部 |

**規模**：91 個 public repo → **約 70 個 App**（27–28 個 repo 合併成 9 個合併目標、1 個退役）＋ 2 個全新（身份核心、ADMIN）。

---

## 3. 已寫嘅 App 規劃書

| 檔案 | 編號 | 示範咩 |
|---|---|---|
| [`apps/store.md`](apps/store.md) | PLAT-01 | L0 殼（遊戲大廳）＋硬閘＋目錄／自訂版面＋新表 |
| [`apps/identity.md`](apps/identity.md) | PLAT-02 | 高敏感度、後端判角色、1 部機、票、v1.1 遷移 |
| [`apps/admin.md`](apps/admin.md) | PLAT-03 | 後台／審計／最小權限／「未通知」隊列 |
| [`apps/circulars.md`](apps/circulars.md) | PLAT-04 | L0 第四件：要登入、`account_id` 訂閱、`?app=circulars&next=`、SG10-a |
| [`apps/book.md`](apps/book.md) | TRP-04 | **合併族示範**：4 repo → 1 App、`config` 差異、schema 對照 |
| [`apps/district.md`](apps/district.md) | CEN-01 | 高層邊界初稿：World identity＋區資料域＋`CEN-01a` 併入；未核實項列明 |
| [`apps/troop.md`](apps/troop.md) | TRP-01 | 高層邊界初稿：space／roster 二層、點名併入、跨支部授權；未核實項列明 |
| [`apps/_template.md`](apps/_template.md) | — | 空白模板（結構唔准改） |

> 其餘 App **未有 spec**，按 [`04-BUILD-ORDER`](04-BUILD-ORDER.md) 開工前逐個用模板補，唔准邊做邊想；新 scope 先入 [`02-APP-SPEC`](02-APP-SPEC.md) §4。

---

## 4. 三條鐵律（貼喺最前，因為最易違反）

1. **一個 App 一層、一份 spec、一個編號。**
2. 每份 spec 明確寫 `identity_mode`：World 登入後由中央身份簽票；旅團空間再驗空間啟用狀態及 roster；各 App 共用 World Supabase，按資料域及 RLS 驗 role／scope。
3. **前端閘門唔等於安全邊界**；個人資料／權限／額度一定要所屬後端驗。

---

## 5. 唔准做（違反即打回）

- ❌ 改根 `README.md`（等 2.0 上線一次過改）
- ❌ 未經批准就即時啟用的自由註冊、Email OTP／Magic Link／Google 登入、逐 App Store 登記、買網域、通告公開、GEMINI 做入口、68 合 monolith、逐個 App 推 2.0、為改名而改 repo 名；Scout ID 與成人 Email 申請須按 `01-DECISIONS` 審批後啟用。
- ❌ 未寫 `apps/<slug>.md` 就寫 code
- ❌ 冇 schema 對照就合併舊 repo
- ❌ 自創 App 編號或 scope
