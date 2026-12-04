# v2.0 — App 規劃書規格（每個 App 一份，Agent 只讀自己嗰份）

> **用途**：2.0 每個 App **開工之前**必須有 `v2/apps/<slug>.md`，用下面同一個格式。目的有三個：① 你一眼睇到個 App 做乜、幾時得；② Agent 唔會自己發明需求；③ 約 70 個 App 唔會各自一套。
> **規則**：格式**唔准改**（可以加附錄，唔可以刪節）。14 節全部要填；唔適用就寫「不適用：原因」，**唔准留空**。
> 分類代號／App 編號：見 [03-CATALOG](03-CATALOG.md)。重建次序：見 [04-BUILD-ORDER](04-BUILD-ORDER.md)。

---

## 1. 檔案位置同命名

```
v2/apps/<slug>.md          # 一個 App 一份，slug 同 ?app=<slug> 一致
v2/apps/_template.md       # 空白模板（唔准改結構）
```

- `<slug>`：細楷 ASCII、`a-z0-9-`、2–40 字（同 SG9 分享連結一致）。
- **一個 App 一份**；合併族（例 `book`）都係**一份**，唔係 4 份（用 config 區分支部）。

---

## 2. 模板（照抄，改內容）

```markdown
---
id: TOOL-002                  # 由 03-CATALOG 分配；唔准自創
slug: knotmaster              # = ?app=；細楷 ASCII
name_zh: 繩結大師
name_en: Knot Master
layer: L3                     # L0 | L1 | L2 | L3 | L4 | L5 | L6 | L7
category: 技能工具            # 見 03-CATALOG §2 分類表
status: planned               # planned | building | pilot | live | retired
version: v2.0.0               # App 自己版號（雙版號：檔名＋內文）
repo: knotmaster              # 現有 repo 名／新 repo 名
url: https://knotmaster.vercel.app
gate: soft                    # hard（有後端）| soft（純靜態）| none（唔需要）
auth_required: true           # 需登入時 true；登入來源見 identity_mode
identity_mode: central        # central (PLAT-02／Scout World；所有 2.0 App 預設) | public_exception (需書面批准)
backend_operator: platform   # platform | district | troop | third_party
session_policy: central_single_device # central_single_device | none (所有 World 帳戶使用同一登入 session)
scopes: [tool:knot:read]      # 需要的 scope；見 §4
storage: local                # none | local | supabase | gas
offline: true
pwa: true
i18n: [zh-Hant, en]
audience: both                # member | leader | both | public
data_sensitivity: low         # low | medium | high；high 唔准用 Canvas／軟閘
merged_from: []               # 例 book: [CUBSBOOK, SCOUTBOOK, VSBOOK, ROVERBOOK]
---

## 1. 一句目的
（20–40 字。用戶做乜、解決乜問題。唔准寫「提升用戶體驗」呢類空話。）

## 2. 用戶同場景
| 用戶 | 幾時用 | 用幾耐 | 成功係點 |
|---|---|---|---|
| 例：支部領袖 | 集會前 | 2 分鐘 | 3 次點擊內查到繩結步驟 |

## 3. 功能（M＝必需／O＝可選／X＝明確唔做）
| # | 功能 | M/O/X | 驗收一句 |
|:--:|---|:--:|---|
| 1 | 繩結分類瀏覽 | M | 離線都開得到 |
| 2 | 步驟動畫 | M | 390px 寬唔爆版 |
| 3 | 收藏 | O | 存本機，唔使登入都記住 |
| 4 | 分享 | X | 2.0 唔做（避免漏資料） |

## 4. 權限（scope → 睇得到／做得到）

**身份／後端邊界（frontmatter 必填）**：每份 2.0 App 預設 `identity_mode: central`，由 `PLAT-02`／Scout World 發票；所有有效 World 帳戶可開啟所有已上架 App，不逐 App 登記。除現有圖書館暫留於舊 Supabase account 外，2.0 Apps 共用新的 World production project；各 App 可獨立部署，資料由 schema／table、RLS 和 role／unit membership／scope 隔離。`backend_operator` 表示資料域維護責任，不代表另有本地登入或獨立 SQL project。管理權使用中央 World owner identity＋server-side scope，不建立 App-local 超管帳密；不得將帳號、密碼、PIN、key 寫入 repo、頁首、註解、前端 bundle、URL 或 API response，亦不得在 UI／名冊暴露超管身份。`session_policy` 預設 `central_single_device`；前端只持有短效 session/token，不得內藏後端密鑰；敏感資料每次由後端授權。（完整身份契約只寫喺 [06-IDENTITY-CONTRACT](06-IDENTITY-CONTRACT.md)：**票只證明 `sub`，權限一律後端／RLS 即時查**。）只有明確記錄例外原因並經用戶批准，才可設 `public_exception`；不設一般 `local` 身份模式。
| Scope | 邊個有 | 影響 |
|---|---|---|
| `tool:knot:read` | 所有已登入 | 睇全部繩結 |
| `tool:knot:write` | leader、admin、owner | 新增／編輯繩結 |
> scope 命名：`<領域>:<對象>:<動作>`（read/write/admin）。**唔准自創**；新 scope 要喺本節列出並喺 03-CATALOG 登記。

## 5. 入口與路由
- 唯一入口：APP STORE `?app=knotmaster`；**深層連結統一格式＝`?app=<slug>`＋可選 `&next=<path>`**（`next` 只准站內相對路徑；全系統只有呢一種格式——A4 拍板；PLAT-04 通告 slug＝`circulars`）
- App 內路由：`/`（列表）`/knot/<id>`
- 分享／QR：**一律指 APP STORE 深層連結**，唔准用子站網址
- `central` 票：`#t=<60 秒票>`（**fragment**，2026-12-04 起棄用 `?t=`；驗票後 `replaceState` 清走——見 [06-IDENTITY-CONTRACT](06-IDENTITY-CONTRACT.md) §4）→ 驗票 → 種 App session；App 不另設用戶登入／逐 App 登記，資料寫入共用 World Supabase project 的核准資料域。

## 6. 資料
| 項 | 內容 |
|---|---|
| 存放 | 本機 `localStorage`（收藏）／無後端 |
| 表 | 不適用（無 DB） |
| 容量 | < 50KB |
| 保留 | 直到用戶清除 |
| 敏感度 | low（無個人資料） |

## 7. 與其他系統接口
| 對象 | 方向 | 內容 |
|---|---|---|
| L0 身份 | 收 | 票（`sub`／`scopes`） |
| 其他 | 無 | — |

## 8. 離線與 PWA
- SW 策略：cache-first（靜態資源）
- 離線可做：睇步驟、收藏
- 離線唔可做：無（本 App 無後端）

## 9. 失敗模式（fail-closed 定 fail-soft）
| 情況 | 行為 |
|---|---|
| World 驗票失敗 | 回 Scout World 登入（fail-closed）；不回退成未登入的本地帳戶 |
| 讀政策失敗 | 用本機 default `entry-gate`（fail-soft） |
| 離線 | 照用（本 App 唔需要網絡） |

## 10. 體積預算（S1／S7）
- 首屏 ≤ 200KB（gzip）／總 ≤ 1MB
- 圖片：≤ 3 張、每張 ≤ 120KB、轉 WebP／AVIF

## 11. 驗收（真機；每條都要做過才剔）
- [ ] iPhone Safari 390px：開得到、唔爆版
- [ ] Android Chrome：同上
- [ ] 未登入直打網址 → 回 Scout World 登入；pending／blocked 帳戶不能取票或見受保護內容
- [ ] 任一有效 World 帳戶可開所有已上架 App；不需逐 App 登記
- [ ] `central_single_device`：第二部機登入同一帳戶 → 第一部 ≤60 秒被踢；所有 App 共用該 World 帳戶 session 政策
- [ ] 離線（飛行模式）→ 開得到列表
- [ ] 加入主畫面 → 開 icon 仍驗證 World session（MG7：唔准 standalone 放行；離線按 [06-IDENTITY-CONTRACT](06-IDENTITY-CONTRACT.md) §7 離線寬限＝唯讀）
- [ ] 中英切換（L1–L6）
- [ ] 圖標 9 檔（G11）、`© SCOUT SYSTEM`、雙版號（V1）
- [ ] `noindex` 生效

## 12. 版號與遷移（1.0 → 2.0）
| 項 | 內容 |
|---|---|
| 舊 App | `knotmaster`（1.0，公開直連） |
| 舊資料 | 本機收藏 → 唔搬（低價值），或提供「匯出／匯入」 |
| 切換 | 2.0 上線後 30 日退役舊版，舊網址 302 → APP STORE `?app=knotmaster` |
| 回滾 | 保留舊 deployment 30 日 |

## 13. 未做／限制（誠實）
- 未實作：本文件只係規劃。
- 限制：純靜態 → 只做得到軟閘（識開 DevTools 就繞得過）。
- 唔做：分享功能（見 §3 X）。

## 14. 變更紀錄
| 日期 | 版號 | 改乜 |
|---|---|---|
| 2026-11-26 | 規劃 v1 | 初稿 |
```

### 2.1 全 App 共用的體驗原則（每份 spec 預設適用）

**一致**
- 所有 App 共用 Scout World shell、design tokens、字體／色彩／間距、頂部身份名牌、導航、按鈕／表單／對話框及 loading／empty／error 元件；App 不自行發明第二套基礎 UI。（World 大廳介面定案見 [06-WORLD-UI](06-WORLD-UI.md)：2D 像素遊戲大廳，唔做 3D。）
- 功能與資料樣式可按 App 需求變化，但相同操作必須有相同位置、名稱和回饋；共用元件維護一份，修正可一致套用。

**輕量／易讀**
- 首屏預算預設 ≤200KB gzip、App 總下載預算 ≤1MB；超出須在該 App spec 說明必要性、拆分／lazy-load 策略和實測數據。
- 不為小功能引入大型框架、重型 UI 套件、未使用的字體或追蹤 SDK；App 與非首屏功能按需載入，圖片／媒體最佳化。
- 優先手機窄屏、清楚層級和足夠字級；先顯示主要任務／內容，避免資訊卡、動畫或裝飾擋住操作。

**介面文案**
- 介面只寫完成操作需要的標題、欄位名、短提示、錯誤、確認及必要安全／私隱說明；使用直接、可行動的句子。
- 不寫 AI 式自我介紹、「本 App 旨在…」、冗長歡迎詞、重複背景、無助完成任務的解說段落或把 spec 內容搬進使用者介面。
- 不可刪掉真正的童軍教學／必要操作步驟、安全警告、私隱／付款／權限說明；把所需內容放在相關操作旁，進一步解說可收在使用者主動打開的「幫助／詳情」。
- 驗收應檢查：首頁直達主要任務；每段 UI 文案都有操作、理解、安全或法律用途；沒有用途的解說移除；錯誤訊息說清楚發生甚麼及下一步。

### 2.2 全 App 共用操作與兩種管理工具

- 每個 user-facing App 都用同一操作元件提供：回報／意見、讚好、收藏、加入主畫面；安裝依瀏覽器能力提供原生提示或簡短操作指引，不得假裝安裝成功。
- 「提交作品／網站分享／教材分享」集中在 Scout World 投稿中心；App 可連去投稿中心，不在每個 App 重複建投稿表單。投稿需先待審，不可直接公開。
- 每個 App 頁底 copyright 附近的低調入口只進入**該 App 自己的前端快速編輯模式**；PIN 通過後可改預先白名單內的小段 public text／layout fields，不用改 Git。它不是 `PLAT-03 admin`，不可查看帳戶、回報／投稿、互動者姓名或管理權限。
- 前端快速編輯只寫 server-side 的結構化 content/layout overrides；只接受純文字／白名單選項，拒絕任意 HTML／JavaScript／CSS／未檢查 URL；留變更版本／audit 並可回滾。短 PIN 是低摩擦門，不當完整安全認證；**PIN 統一由 PLAT-01 Store 後端驗證**（server-side Vercel environment；A6），各 App 只讀 override；唔進 Git／前端 bundle／URL。
- `PLAT-03 admin` 是另一個獨立管理 App／repo，負責 World 帳戶、權限、回報、投稿審核與互動姓名；不列入一般 App Store，登入用個人 World 管理帳戶＋精確 scopes。直接網址/API 仍需 server-side 驗權。
- Like/favorite 事件要綁 `account_id`、`app_slug`、`target_id`、時間；可公開 aggregate like count，但一般用戶看不到點讚者或收藏者姓名，favorite 清單預設只屬於本人。管理後台**預設只睇匯總數字**；獲 `engagement:read` scope 的管理者查看核對姓名／角色名稱須寫明用途＋留 audit（B8）；收藏者身份可被管理員查看須在產品介面清楚告知。
- Vercel redeploy/reset 不會自動回滾 DB overrides 或用戶資料；快速編輯內容需要自己的版本紀錄、備份與 restore 流程。

---

## 3. 合併族（一個 App、多個支部）點寫

用 `book` 做例：**一份 spec**，但功課要分「共通」同「支部差異」。

```yaml
id: TRP-04
slug: book
merged_from: [CUBSBOOK, SCOUTBOOK, VSBOOK, ROVERBOOK]
configs: [cubs, scout, vs, rs]     # 小童軍冇 BOOK（見 00-OVERVIEW §3）
```

| 節 | 合併族要額外寫 |
|---|---|
| §3 功能 | 分「共通功能」＋「`config` 差異表」（例：幼童軍有「金紫荊章」、深資有「服務時數」） |
| §4 權限 | scope 用 `book:cubs:read` 呢種（**支部名放中間**） |
| §6 資料 | 一張表、`unit_type` 分開；**唔准**每支部一張表 |
| §11 驗收 | 每個 config 各驗一次（唔係驗一個當全部） |
| §12 遷移 | 4 個舊 App 嘅資料來源逐個列；搬完抽 5 個樣本對數 |

**合併族嘅硬規矩（唔准破）**：
1. **一套 code、一份 spec、一份測試**；差異只可以喺 `config` 同少量 `feature flag`。
2. 唔准 `if (branch === 'cubs')` 散落 20 處；要集中一張 `BRANCH_CONFIG`。
3. 一個 config 壞 = 全部壞，所以 §11 要逐 config 驗，而且上線前要有一個支部做 pilot。

---

## 4. scope 對照表（2.0 起手，唔准自創）

| 領域 | Scope | 意思 |
|---|---|---|
| 平台 | `apps:read` | 睇目錄（所有已登入都有） |
| 平台 | `apps:prefs:write` | 改自己版面（擺位／分類／隱藏） |
| 平台 | `apps:policy:write` | 改 App 上架／政策（只 owner） |
| 帳戶 | `world:accounts:approve` | 核准／拒絕 World 申請（owner；可授權**旅級審批人**限所屬旅範圍——B6） |
| 帳戶 | `world:memberships:manage` | 管理明確授權 unit roster／role |
| 個人資料 | `profile:fields:write` | 改自己角色名稱及額外公開欄位；不可改正式 role |
| 意見 | `feedback:create` / `feedback:manage` | active user 提交回報／授權管理者處理 |
| 投稿 | `content:submit` / `content:moderate` | 提交作品／網站／教材；授權管理者審核 |
| 互動 | `engagement:write` / `engagement:read` | 自己按讚／收藏；授權管理者查看互動與身份 |
| 後台 | app-specific admin scope | 管理指定 App；不得由隱藏入口或通用登入自動授權 |
| BOOK | `book:<branch>:read`／`book:<branch>:write` | 睇／寫自己支部紀錄冊 |
| BADGE／進度 | `badge:<branch>:read`／`badge:<branch>:write` | 睇／寫 BADGE 及進度（同一功能，不另設 progress scope） |
| 集會 | `meeting:<branch>:read`／`meeting:<branch>:write` | 睇／寫集會 |
| 點名 | `attendance:<branch>:write` | 點名 |
| 通告 | `notice:read`／`notice:write` | 睇／發通告 |
| 工具 | `tool:<slug>:read`／`tool:<slug>:write` | 個別工具 |
| 區系統 | `district:read`／`district:write` | 區資料域讀寫（限區方授權；CEN-01） |
| 旅系統 | `troop:read`／`troop:write` | 旅資料域讀寫（限旅方授權；TRP-01） |

> 新 scope 一定要先入呢張表（同 `03-CATALOG` 登記），然後才可以用。

---

## 5. Agent 開工前自檢（11 條，缺一唔准開始）

> 自動檢查：提交前跑 `node scripts/spec_lint_v1.0.mjs`（零依賴；自動驗①scope 對照表 ②id／slug 對目錄 ③支部代號 ④14 節 ⑤舊字眼回歸）。任何 FAIL 未清唔准提交。

- [ ] 我讀嘅係 `v2/apps/<slug>.md`，**唔係**舊 repo 嘅 README
- [ ] `id`／`slug`／`layer`／`category` 同 [03-CATALOG](03-CATALOG.md) 一致（唔准改名）
- [ ] §3 每個 M 功能都有「驗收一句」
- [ ] §4 用嘅 scope **全部**喺 §4 對照表出現過
- [ ] §5 入口係 APP STORE，分享連結**冇**用子站網址
- [ ] §6 有寫容量／保留／敏感度；`high` 就唔准用 Canvas 或軟閘
- [ ] §9 有寫中央驗票失敗／讀政策失敗（**冇本地 auth**——本地登入已取消）
- [ ] §10 有體積預算（S1／S7），並按 §2.1 避免不必要框架／首屏負擔
- [ ] UI 首頁直達主要任務；文案無 AI 式長篇介紹／冗餘解說；必要教學／安全資訊保留並放在合適位置
- [ ] §11 真機清單包含：未登入被擋、第二部機被踢、離線、PWA、雙語
- [ ] §13 有誠實限制（唔准寫「理論上應該 work」）

---

## 6. 交付格式（App 做完要交乜）

| 交 | 內容 |
|---|---|
| 1 | `v2/apps/<slug>.md` 更新（status → `pilot`／`live`，version 升） |
| 2 | 截圖：390px（iPhone）、390px（Android）、離線狀態、被踢畫面 |
| 3 | 真機驗收逐條剔（§11）＋實測日期／裝置型號 |
| 4 | 舊 App 處置：退役日期、舊網址 302 去向 |
| 5 | 資料搬遷對數（如有）：舊 vs 新，樣本 5 個 |
