# `v2/apps/_template.md` — 空白模板（結構唔准改）

> 用法：**複製下面 `---` 之間嘅全部內容** → 改名為 `v2/apps/<slug>.md` → 逐節填。
> 規則：14 節全填；唔適用寫「不適用：原因」；**唔准刪節、唔准留空、唔准改節名**。
> 規範來源：[`../02-APP-SPEC.md`](../02-APP-SPEC.md)（所有 App 遵守 §2.1 統一體驗／輕量／精簡文案）｜編號：[`../03-CATALOG.md`](../03-CATALOG.md)｜次序：[`../04-BUILD-ORDER.md`](../04-BUILD-ORDER.md)

---

```markdown
---
id: TOOL-002                  # 由 03-CATALOG 分配；唔准自創
slug: knotmaster              # = ?app=；細楷 ASCII、a-z0-9-
name_zh: 繩結大師
name_en: Knot Master
layer: L3                     # L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7
category: 技能工具            # 見 03-CATALOG §2
status: planned               # planned | building | pilot | live | retired
version: v2.0.0               # App 自己版號（雙版號：檔名＋內文）
repo: knotmaster              # 現有 repo 名／新 repo 名
url: https://knotmaster.vercel.app
gate: soft                    # hard（有後端）| soft（純靜態）| none（唔需要）
auth_required: true           # 2.0 App 預設需 Scout World 登入；公開例外須另批
identity_mode: central        # central (Scout World；所有 2.0 App 預設) | public_exception（需批准）
backend_operator: platform   # platform | district | troop | third_party
session_policy: central_single_device # central_single_device | none（預設所有 World 帳戶單一活躍 session）
scopes: [tool:knot:read]      # 見 02-APP-SPEC §4；唔准自創
storage: local                # none | local | supabase | gas
offline: true
pwa: true
i18n: [zh-Hant, en]
audience: both                # member | leader | both | public
data_sensitivity: low         # low | medium | high；high 唔准用 Canvas／軟閘
merged_from: []               # 合併族用：例 [CUBSBOOK, SCOUTBOOK, VSBOOK, ROVERBOOK]
configs: []                   # 合併族用：例 [cubs, scout, vs, rs]
---

## 1. 一句目的
（20–40 字。用戶做乜、解決乜問題。唔准寫「提升用戶體驗」呢類空話。）

## 2. 用戶同場景
| 用戶 | 幾時用 | 用幾耐 | 成功係點 |
|---|---|---|---|
|  |  |  |  |

## 3. 功能（M＝必需／O＝可選／X＝明確唔做）
> 本 App 須逐項列明 §2.2 共用能力（前端快速編輯入口、回報／意見、中央投稿中心適用性、加入主畫面、讚好、收藏）；共同元件可重用，但不准無功能按鈕。
| # | 功能 | M/O/X | 驗收一句 |
|:--:|---|:--:|---|
| 1 |  |  |  |

## 4. 權限（scope → 睇得到／做得到）
身份來源：所有 2.0 App 預設使用 `central`（PLAT-02／Scout World）；不設逐 App 登記或本地登入例外。除圖書館外，2.0 Apps 共用新的 World Supabase production project；`backend_operator` 表示資料域責任方而非獨立 DB。管理權使用中央 World owner identity＋server-side scope；不得在 App header、repo、README、前端 bundle、URL 或 API response 曝光超管帳號／密碼／PIN／key。敏感資料／leader 功能由後端**即時查** memberships／role／scope 逐次驗權（[06-IDENTITY-CONTRACT](../06-IDENTITY-CONTRACT.md) 鐵則：票只證明 `sub`，唔靠 claims 判權限）。
| Scope | 邊個有 | 影響 |
|---|---|---|
|  |  |  |
> scope 命名：`<領域>:<對象>:<動作>`；新 scope 要先入 `02-APP-SPEC` §4 同 `03-CATALOG` 登記。

## 5. 入口與路由
- 入口：Scout World／APP STORE `?app=<slug>`；有效 World 帳戶可開所有已上架 App，不逐 App 登記。
- App 內路由：
- `central`：60 秒 World 票（`#t=` fragment）→ verify → App session；2.0 Apps 共用新的 World Supabase project（除暫留舊 Supabase account 的圖書館），資料按資料域／RLS／scope 隔離；不另設用戶登入。旅團空間另驗 space active＋roster membership。
- 分享／QR：按 SG9 使用 APP STORE 深層連結；任何模式都唔准前端假裝有權限

## 6. 資料
| 項 | 內容 |
|---|---|
| 存放 |  |
| 表 |  |
| 容量 |  |
| 保留 |  |
| 敏感度 |  |

## 7. 與其他系統接口
| 對象 | 方向 | 內容 |
|---|---|---|
| Scout World 身份 | 收 | 票（`sub` 身份證明；權限由後端即時查）；所有 2.0 user-facing App 使用同一已批准 World identity；旅團 space／role 由明確 membership API 驗證 |

## 8. 離線與 PWA
- SW 策略：
- 離線可做：
- 離線唔可做：

## 9. 失敗模式（fail-closed 定 fail-soft）
| 情況 | 行為 |
|---|---|
| 驗票失敗 |  |
| 讀政策失敗 |  |
| 離線 |  |

## 10. 體積預算（S1／S7）
- 首屏 ≤ 200KB（gzip）／總 ≤ 1MB
- 圖片：≤ 3 張、每張 ≤ 120KB、轉 WebP／AVIF

## 11. 驗收（真機；每條都要做過才剔）
- [ ] iPhone Safari 390px：開得到、唔爆版
- [ ] Android Chrome：同上
- [ ] 未登入直打網址 → 轉 Scout World 登入；pending／blocked 帳戶不能取票；任何模式都**見唔到底層未授權內容**
- [ ] 任一有效 World 帳戶可開啟所有已上架 App，不需逐 App 登記
- [ ] `central_single_device`：第二部機登入同一帳戶 → 第一部 ≤60 秒被踢；驗收 session 到期／登出
- [ ] 若屬旅團空間：未啟用或 account 不在 roster 時拒絕；不要求第二次登入
- [ ] 離線（飛行模式）→ 開得到
- [ ] 加入主畫面 → 開 icon 仍驗 World session（MG7 唔准 standalone 放行；離線按 [06-IDENTITY-CONTRACT](../06-IDENTITY-CONTRACT.md) §7 離線寬限＝唯讀）
- [ ] 中英切換（L1–L6）
- [ ] 圖標 9 檔（G11）、`© SCOUT SYSTEM`、雙版號（V1）
- [ ] `noindex` 生效

## 12. 版號與遷移（1.0 → 2.0）
| 項 | 內容 |
|---|---|
| 舊 App |  |
| 舊資料 |  |
| 切換 |  |
| 回滾 |  |

## 13. 未做／限制（誠實）
- 未實作：
- 限制：
- 唔做：

## 14. 變更紀錄
| 日期 | 版號 | 改乜 |
|---|---|---|
| 2026-11-26 | 規劃 v1 | 初稿 |
| 2026-11-28 | 規劃 v1.1 | 按 01-DECISIONS §14–18 修訂身份／通行／roster／名牌欄位 |
| 2026-12-04 | 規劃 v1.2 | 按檢討報告修正：範例編號 TOOL-012→TOOL-002、票改 `#t=`、claims→後端即時查、支部代號 `rs`、離線寬限 |
```

---

## 合併族額外要寫嘅（`configs` 非空時）

| 節 | 額外要求 |
|---|---|
| §3 | 加「`config` 差異表」 |
| §4 | scope 用 `book:<branch>:read` 呢種（支部名放中間） |
| §6 | **一張表**、用 `unit_type` 分開；唔准每支部一張表 |
| §11 | **每個 config 各驗一次** |
| §12 | 舊 App 資料來源逐個列，搬完抽 5 個樣本對數 |

**硬規矩**：一套 code、一份 spec、一份測試；差異集中喺 `BRANCH_CONFIG`，唔准散落 20 個 `if (branch === ...)`。
