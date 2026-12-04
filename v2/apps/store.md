---
id: PLAT-01
slug: store
name_zh: APP STORE 殼
name_en: App Store Shell
layer: L0
category: 平台
status: planned
version: v2.0.0
repo: website
url: https://playerkousas-rgb.github.io/website/   # 現況；2.0 部署位置待定（見 §13）
gate: hard
auth_required: true
identity_mode: central
backend_operator: platform
session_policy: central_single_device
scopes: [apps:read, apps:prefs:write, apps:policy:write]
storage: supabase
offline: false
pwa: true
i18n: [zh-Hant, en]
audience: both
data_sensitivity: medium
merged_from: []
configs: []
---

## 1. 一句目的
Scout World 係全系統**唯一入口**：登入後身處遊戲大廳（Town Square，見 [06-WORLD-UI](../06-WORLD-UI.md)）；場景＝建物卡，「道具店」＝APP STORE 目錄，可自訂擺位／分類／隱藏。任何已批准的 World 帳戶都可開啟所有已上架 App，**不需逐 App Store 登記**；APP STORE 發票，子 App 驗票；App 內功能權限由所屬後端另外檢查。

## 2. 用戶同場景
| 用戶 | 幾時用 | 用幾耐 | 成功係點 |
|---|---|---|---|
| 所有已批准 World 帳戶 | 每次開工 | 10 秒 | 2 次點擊內開到任何已上架 App，不用逐 App 登記 |
| 領袖 | 集會前 | 30 秒 | 開啟 App 後，只在有效旅團／支部 scope 使用 leader 功能 |
| owner | 每週 | 2 分鐘 | 睇中央帳戶通知狀態、暫停 central App 入口 |
| 未登入訪客 | 偶然 | 5 秒 | 只見到登入頁＋一句說明，**唔見目錄** |

## 3. 功能（M／O／X）
| # | 功能 | M/O/X | 驗收一句 |
|:--:|---|:--:|---|
| 1 | 登入（已批准 SCOUT ID／成人 Email＋密碼帳戶） | M | `pending` 拒絕；只有 `active` World 帳戶可登入 |
| 2 | 目錄：按層／分類／搜尋 | M | 顯示所有已上架 App；不按個人 membership 篩掉 App |
| 3 | 發票 `/api/ticket` | M | 60 秒有效、一次性、簽名 |
| 4 | 自訂版面（擺位／分組／隱藏／置頂） | M | 存 `user_app_prefs`，換機登入照舊 |
| 5 | 深層連結 `?app=<slug>` | M | 未登入 → 登入 → **回原目標**（唔係回首頁） |
| 6 | 一鍵回報「打唔開」 | O | 寫入 `gate_audit`，ADMIN 睇到 |
| 7 | App 狀態顯示（`live`/`paused`/`retired`） | M | `paused` 唔准開，寫一句原因 |
| 8 | 雙語切換 | O | 2.0 只做中／英 |
| 9 | 分享／QR 產生 | X | **2.0 唔做**：你決定唔買網域 → 分享只可在站內複製深層連結（見 §13） |
| 10 | World 角色名牌／個人資料卡 | M | active 帳戶互見角色名稱＋正式基本角色；額外白名單欄位只按本人 opt-in 顯示 |
| 11 | 全 App 共用操作列 | M | 回報／意見、加入主畫面、讚好／收藏；投稿連往 `/contribute` 中心 |
| 12 | 前端快速編輯 | M | copyright 入口後以 PIN 改白名單內的短文案／版面 fields（PIN 統一由本 Store 後端驗證——A6），不改程式碼；不得讀寫帳戶、回報、投稿、互動姓名、管理權限或任意 HTML／JS |
| 13 | 遊戲大廳 Town Square（場景大廳） | M | 建物卡點擊即入（[06-WORLD-UI](../06-WORLD-UI.md) §2）；圖片載入唔到自動轉文字模式目錄 |

## 4. 權限
| Scope | 邊個有 | 影響 |
|---|---|---|
| `apps:read` | 所有有效 World 帳戶 | 看並開啟所有 `published`／`live` App；無逐 App 註冊表 |
| `apps:prefs:write` | 所有有效 World 帳戶 | 只改自己 `user_app_prefs`；隱藏／收藏不改通行權 |
| `profile:fields:write` | 所有有效 World 帳戶 | 只改本人角色名稱／額外公開欄位；不可改正式 role／membership |
| `feedback:create` | 所有有效 World 帳戶 | 送回報／意見，帶入 App／版本／頁面上下文 |
| `content:submit` | 所有有效 World 帳戶 | 投稿作品／網站／教材，先待審 |
| `engagement:write` | 所有有效 World 帳戶 | 只對自己帳戶新增／撤回 like 或 favorite |
| `apps:policy:write` | owner | 全域上架／暫停／退役 App；不能用此政策暗中建立逐人登記 |

> 目錄只按「全域上架狀態」篩選，不按個人 role 過濾 App。除現有圖書館暫留舊 Supabase 外，2.0 Apps 共用 World Supabase project；領袖／ADMIN 功能和私人資料必須由後端按有效 role、unit membership 和資料權限授權。

## 5. 入口與路由
- World 入口：`/login`（已批准 SCOUT ID 或成人 Email）→ `/home`；成員申請 `/apply/member`（SCOUT ID＋名冊姓名），成人申請 `/apply/adult`（Email＋姓名＋自設密碼）；均先 `pending`，不可登入或取 App 票。核對姓名不等於角色名稱，永不進公開 profile。
- 路由：`/login`、`/apply`、`/home`、`/people`（World 成員名錄）、`/settings/profile`（角色名稱及額外資料公開設定）、`/contribute`（投稿中心）、`?app=<slug>`（App 啟動深層連結；統一格式見 [02-APP-SPEC](../02-APP-SPEC.md) §5）、旅團 `/space/<unit-id>`、`/quick-edit?app=<slug>`（該 App 前端快速編輯 PIN 模式）、`/api/ticket`、`/api/verify`。
- 所有已上架 App 都由 `?app=<slug>` 深層連結發同一身份系統的短效票（`#t=` fragment），子 App 驗證後開自己的 session；不設 `local` 用戶免 World 身份或逐 App 登記例外。
- 分享／QR：**一律本站深層連結** `?app=<slug>`；唔准子站網址（SG9）。旅團空間另由目標空間驗 active 狀態和 roster，不是 App Store per-user allowlist。
- 每個 App copyright 附近的低調入口只進入該 App 的 `/quick-edit?app=<slug>` 前端快速編輯模式；它不連到真正的 `admin` 管理 App。
- 快速編輯 PIN 只允許改該 App 預先核准的短文案／排版欄位；由後端驗證，有限速、變更記錄、版本快照及一鍵還原；不接觸帳戶／回報／投稿／互動姓名／權限／secrets，也不接受任意 HTML／JS／外部 URL。
- 真正的 `admin` 管理 App／repo 獨立部署、不列 App Store；管理入口／網址另行提供，只用 World SSO＋owner／App／unit scopes。Vercel 上的 URL 即使不宣傳仍能被直接訪問，所以後端必須驗權。
- 共用操作元件提供回報／意見、安裝指引、like/favorite；作品／網站／教材只連去 `/contribute` 中央投稿中心。

## 6. 資料
| 項 | 內容 |
|---|---|
| 存放 | Supabase（現有 `apps` 表＋migrations 10 檔，含 `retired_apps`、`is_store_admin()`） |
| 表 | 沿用 `apps`；新增 `user_app_prefs`、`app_content_overrides(app_slug, field_key, value, version, updated_at, updated_by)`、`feedback_items`、`content_submissions`、`engagement_events` |
| Quick-edit | 各 App spec 明列可改的 `field_key`；API 固定 app slug、拒絕任意 HTML／JS／CSS／URL；每次更新存版本與 restore point；互動／管理資料不經此 PIN API |
| 容量 | 目錄 < 200 行；prefs 每人 < 200 行 |
| 保留 | prefs 跟帳戶；`app_requests` 保留 180 日 |
| 敏感度 | medium（有帳戶關聯，冇密碼明文） |

> `apps.slug` 沿用現有規則 `^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$` → 中央 `gate-config` 用 slug 做 key，**唔准改名**（改名會斷票同連結）。

## 7. 與其他系統接口
| 對象 | 方向 | 內容 |
|---|---|---|
| `PLAT-02` 身份 | 互通 | 同一 Supabase schema；`/login`、World directory/profile API、本人角色名稱與額外欄位設定由 identity service 提供 |
| `PLAT-03` ADMIN（獨立 `admin` repo） | 發／收 | 接收共用回報／投稿／互動管理 API；只由獨立管理部署登入；Store 不列出此 App |
| `PLAT-04` 通告 | 收 | 通告深層連結指向 `?app=circulars&next=/notice/<id>` |
| Central identity Apps | 發 | 60 秒票（`#t=` fragment） |
| Central identity Apps | 收 | `/api/verify` 驗票、`/api/health` 監控 |
| 所有 L1／L2 apps（含 `CEN-01`／`TRP-01`） | 入口與短票 | World 帳戶可開啟；旅團空間另驗啟用狀態＋roster；2.0 共用 World Supabase，按資料域／RLS／scope 隔離 |

## 8. 離線與 PWA
- SW 策略：network-first（目錄要最新）；只 cache 殼同圖標
- 離線可做：顯示「離線」頁＋最後一次目錄（唯讀）
- 離線唔可做：登入、發票、開任何 App

## 9. 失敗模式
| 情況 | 行為 |
|---|---|
| 驗票失敗 | 回 `/login?next=<原目標>`（fail-closed） |
| 讀政策失敗（`gate_settings` 讀唔到） | 用 `registered`（要登入）＋ 寫 error log（fail-closed，唔會變成 `open`） |
| Supabase 掛 | 顯示維修頁；唔准 fallback 到「全開放」 |
| 離線 | 唯讀目錄 |

## 10. 體積預算
- 首屏 ≤ 200KB（gzip）／總 ≤ 1MB；圖標 SVG 優先，PNG ≤ 120KB

## 11. 驗收（真機）
- [ ] iPhone Safari 390px／Android Chrome 開得到、唔爆版
- [ ] 未登入打 `/home` → 去中央登入，見唔到個人化目錄
- [ ] 未登入打任一 App 深層連結 → 去 World 登入；批准後回原目標（`next` 生效）
- [ ] 任一有效 World 帳戶可開啟所有已上架 App；沒有逐 App Store 登記／membership 篩選
- [ ] `/apply/member` 要 SCOUT ID＋姓名；`/apply/adult` 要 Email＋姓名＋密碼；兩類 pending 都不能取票／登入，批准後才可進 World
- [ ] 申請核對姓名不出現在名牌、名錄或公開 profile API
- [ ] 中央帳戶第二部機登入 → 第一部 ≤60 秒被踢
- [ ] 任一 App `paused` → 所有人都不能由 World 開啟，並見清楚原因；恢復上架後適用全體 World 帳戶
- [ ] 旅團空間未啟用或用戶不在該 roster → 拒絕進入；上架 App 目錄仍不因個人 membership 隱藏 App
- [ ] active World 成員互見角色名稱＋正式基本角色；匿名訪客不可查名錄
- [ ] `/settings/profile` 可改本人角色名稱及額外白名單欄位的 audience；額外欄位預設不公開
- [ ] 使用者不可新增／提升正式角色；改角色名稱或額外資料 audience 不改變授權
- [ ] 成員名錄／角色卡不回傳 Email、SCOUT ID、內部 scopes、聯絡資訊、私人紀錄或子女連結
- [ ] copyright 入口只開該 App 前端快速編輯 PIN；可改白名單短文案／layout fields，可 rate-limit、audit、版本回滾
- [ ] 快速編輯不能改程式邏輯或注入任意 HTML／JS／CSS／外部 URL，也不能讀寫帳戶、回報／投稿、互動姓名、roles 或 secrets
- [ ] 獨立 `admin` 管理 App 不列 App Store；無 World SSO／個人 scope 時直接訪問／API 一律拒絕
- [ ] 回報、讚好／收藏、投稿中心連結和安裝入口使用共用元件；每個 App 的回報均帶正確 slug／version
- [ ] favorite 不公開收藏者名單；只有具相應 scope 的管理者可看核准範圍內的姓名；介面須告知用戶
- [ ] 投稿保持 pending，審核通過前不公開
- [ ] 加入主畫面 → 開 icon 仍要驗票（MG7）
- [ ] 中英切換、圖標 9 檔（G11）、`© SCOUT SYSTEM`、雙版號、`noindex`
- [ ] 用 member 帳戶直接打 Supabase REST 讀 `members` → **失敗**（RLS 生效）

## 12. 版號與遷移
| 項 | 內容 |
|---|---|
| 舊 App | `website`（現有目錄，已有 `apps`／`retired_apps`／`is_store_admin()`） |
| 舊資料 | `apps` 表**沿用唔搬**（只加欄）；舊「管理員」帳號 → 遷去 `memberships` `role=owner` |
| 切換 | 新舊並行 → pilot 旅驗收 → 舊路徑 302 去新 `/home` |
| 回滾 | 保留舊 deployment 30 日；DB 改動全部係 `add column`／新表（可 drop） |

## 13. 未做／限制（誠實）
- **部署位置未定**：現時 `website` 喺 GitHub Pages（`*.github.io`），但 2.0 要後端（發票／驗票／RLS）→ 需轉 Vercel 或 Supabase Edge Functions。**未實測**。
- **唔買網域嘅後果**（`00-OVERVIEW` §4）：登入 cookie 只喺同一主網域生效 → **部署定案（A5，2026-12-04）**：一個 App 一個 Vercel project、各自 `*.vercel.app` 子網域，逐個驗票；**唔做** subpath 共用網域；PWA 要逐個裝；票只 60 秒。
- 分享／QR 產生器 2.0 唔做（要穩定短網域）。
- 我**未睇過** `website` 現有 `admin.js` 全部邏輯，只知有 `is_store_admin()`。

## 14. 變更紀錄
| 日期 | 版號 | 改乜 |
|---|---|---|
| 2026-11-26 | 規劃 v1 | 初稿（示範 spec，示範「L0＋硬閘＋新表」點寫） |
| 2026-11-28 | 規劃 v1.1 | 按 01-DECISIONS §14–18 修訂身份／通行／名牌／快速編輯範圍 |
| 2026-12-04 | 規劃 v1.2 | 按檢討報告修正：深層連結統一 `?app=<slug>`、票改 `#t=`、部署定案 A5（唔做 subpath）、PIN 統一 Store 後端驗證（A6）、`user_app_prefs` 主鍵 `account_id` |
| 2026-12-04 | 規劃 v1.3 | 世界介面定案接入：Store 殼＝遊戲大廳（Town Square），道具店＝目錄場景（06-WORLD-UI）；加場景大廳功能行 |
