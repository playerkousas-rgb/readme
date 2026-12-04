---
id: CEN-01
slug: district
name_zh: 區系統
name_en: District System
layer: L1
category: 中央生態
status: planned
version: v2.0.0
repo: scout-district-portal
url: https://scout-district-portal.vercel.app
gate: hard
auth_required: true
identity_mode: central
backend_operator: district
session_policy: central_single_device
scopes: [district:read, district:write]
storage: supabase
offline: false
pwa: true
i18n: [zh-Hant, en]
audience: leader
data_sensitivity: high
merged_from: [scout-district-portal, dbs3.0]
configs: []
---

## 1. 一句目的
區方日常運作系統（含 `CEN-01a` 區徽章子模組）：區職員／獲授權領袖管理區級業務資料；接入 World identity，資料落共用 World Supabase 嘅區資料域。

## 2. 用戶同場景
| 用戶 | 幾時用 | 用幾耐 | 成功係點 |
|---|---|---|---|
| 區職員 | 每週／有申請 | 15 分鐘 | 處理區級業務資料，唔使開 DB editor |
| 獲授權領袖 | 活動前後 | 5 分鐘 | 讀寫獲授權範圍嘅區資料 |
| 一般成員 | 偶爾 | 1 分鐘 | 只見公開／自己相關嘅嘢 |

## 3. 功能（M／O／X）
> ⚠️ 本 spec 係**高層邊界初稿**（M0 範圍）；個別功能清單喺開工前按舊系統盤點補齊（§13）。
| # | 功能 | M/O/X | 驗收一句 |
|:--:|---|:--:|---|
| 1 | World 身份接入（唔設 local login） | M | 票驗入；權限後端即時查 |
| 2 | 區資料域讀寫（按授權範圍） | M | 無 `district:write` 者一律 403＋audit |
| 3 | 區徽章子模組（`CEN-01a`，原 `dbs3.0`） | M | 一個 App 內一個模組，唔另立門戶 |
| 4 | 區方管理自己資料域（授權管理） | M | 只限區資料域；唔可以動 World 核心／別域 |
| 5 | 公開資訊頁（如有） | O | 只限明確核准公開內容 |
| 6 | 跨單位資料共享 | M（受控） | 雙方同意 grant 先可讀（[03-CATALOG](../03-CATALOG.md) §6.2） |

## 4. 權限（scope → 睇得到／做得到）
| Scope | 邊個有 | 影響 |
|---|---|---|
| `district:read` | 區職員＋獲授權領袖 | 讀區資料域授權範圍 |
| `district:write` | 區職員（明確授予） | 寫區資料域；全部入 audit |

> 後端／RLS 即時查（[06-IDENTITY-CONTRACT](../06-IDENTITY-CONTRACT.md) 鐵則）；`backend_operator: district` 只係資料域維護責任，唔係獨立 DB／本地登入。

## 5. 入口與路由
- 入口：大廳「公會」相關建物／道具店 `?app=district`（場景歸屬見 [06-WORLD-UI](../06-WORLD-UI.md) §3）。
- 路由：`/`（區務主頁）、`/badges`（區徽章模組）、`/admin`（授權管理）。
- 票：`#t=` 60 秒 → verify → session（8h）。

## 6. 資料
| 項 | 內容 |
|---|---|
| 存放 | 共用 World **production** project 嘅區資料域（[07-DATA-CONTRACT](../07-DATA-CONTRACT.md) §2） |
| 表 | 區業務表＋區徽章表（**舊表結構未盤點**；開工前做 schema 對照） |
| 容量 | 未核實（先按 < 5 萬行設計） |
| 保留 | 跟區方政策；audit 保留期待定 |
| 敏感度 | **high**（成員資料＋業務紀錄）→ 必須後端＋RLS |

## 7. 與其他系統接口
| 對象 | 方向 | 內容 |
|---|---|---|
| `PLAT-02` World identity | 收 | 票／session；membership 派 role |
| `TRP-01`／`TRP-02` | 互相 | 經 API／grant 交換；唔直讀對方表 |
| `PLAT-03` ADMIN | 收 | 帳戶／授權管理、audit |
| 舊 `dbs3.0` | 遷移 | 資料遷入區資料域；舊網址 302 |

## 8. 離線與 PWA
- 不適用：業務資料一律 online 驗權；唔做離線寫。

## 9. 失敗模式（fail-closed 定 fail-soft）
| 情況 | 行為 |
|---|---|
| 驗票失敗 | 回登入（fail-closed） |
| 冇 scope | 403＋audit |
| 資料域政策讀唔到 | 拒絕讀寫（fail-closed） |

## 10. 體積預算
- 首屏 ≤ 200KB（gzip）／總 ≤ 1MB。

## 11. 驗收（真機）
- [ ] iPhone Safari 390px／Android Chrome 開得到、唔爆版
- [ ] 未登入直打 → 登入頁；pending 帳戶入唔到
- [ ] 無 `district:*` scope 帳戶讀寫 → 403＋audit
- [ ] 用 member 帳戶直打 REST 讀區資料表 → 失敗（RLS）
- [ ] 區徽章模組同主系統同一 App、同一登入
- [ ] 跨單位無 grant → 403；有 grant → 只讀到 grant 範圍
- [ ] 中英切換、圖標 9 檔、`© SCOUT SYSTEM`、雙版號、`noindex`

## 12. 版號與遷移
| 項 | 內容 |
|---|---|
| 舊 App | `scout-district-portal`、`dbs3.0` |
| 舊資料 | 開工前做 schema 對照表（表／欄／儲存鍵／差異）；搬完抽 5 個樣本對數 |
| 切換 | 新舊並行 → pilot → 舊網址 302 |
| 回滾 | 舊 deployment 保留 90 日 |

## 13. 未做／限制（誠實）
- **舊 code 未睇**：業務流程、資料表、API 契約全部未盤點；本 spec 只係高層邊界（M0 要求）。
- 個別功能清單（M/O/X 細項）開工前按盤點補。
- 區徽章規則（頒發條件）未核實。

## 14. 變更紀錄
| 日期 | 版號 | 改乜 |
|---|---|---|
| 2026-12-04 | 規劃 v1 | 初稿（高層邊界：World identity、區資料域、`CEN-01a` 併入、未核實項列明） |
