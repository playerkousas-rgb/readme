---
id: PLAT-03
slug: admin
name_zh: ADMIN 管理台
name_en: Admin Console
layer: L0
category: 平台
status: planned
version: v2.0.0
repo: scout-admin（REPO ADMIN；用戶 2026-12-04 指明：原本做登記＋回報；scout-admin-blue.vercel.app）
url: （admin repo 的內部管理部署；不列一般 App Store，正式 URL 待核實）
gate: hard
auth_required: true
identity_mode: central
backend_operator: platform
session_policy: central_single_device
scopes: [world:accounts:approve, world:memberships:manage, apps:policy:write, feedback:manage, content:moderate, engagement:read]
storage: supabase
offline: false
pwa: false
i18n: [zh-Hant]
audience: leader
data_sensitivity: high
merged_from: []
configs: []
---

## 1. 一句目的
你唔開 Supabase dashboard 都管到 Scout World：審批 SCOUT ID 登記與成人 Email＋密碼申請、管理帳戶與旅團角色、登記／停用旅團空間、暫停全域 App、睇審計。批准登入與授予旅團 leader role 是兩個獨立決定。**本 App 由舊 REPO `scout-admin`（原本做登記＋回報）重建**：成員側嘅登記＋回報整合入遊戲（面板／共用元件），管理側審批／審核係 GM 面板（[01-DECISIONS](../01-DECISIONS.md) §25）。

## 2. 用戶同場景
| 用戶 | 幾時用 | 用幾耐 | 成功係點 |
|---|---|---|---|
| owner（你） | 每日／有申請 | 每次 1–2 分鐘 | 審批 Scout ID／成人 Email 申請，pending 申請才可轉 active |
| owner | 每週 | 5 分鐘 | 睇 World 帳戶、旅團空間、App 和審計狀態 |
| 獲授權旅團管理者 | 旅團啟用／名單變動 | 按需 | 維護所屬旅團 roster；不能越權管理其他旅團 |
| 你 | 出事 | 30 秒 | 一 App 一開關，唔影響其他 |

## 3. 功能（M／O／X）
| # | 功能 | M/O/X | 驗收一句 |
|:--:|---|:--:|---|
| 1 | SCOUT ID＋名冊姓名申請核對／審批 | M | 核實一致並批准後才可登入；核對姓名不出現在公開角色資料 |
| 2 | 成人 Email＋姓名＋密碼申請審批 | M | 先進 `pending`；管理員核對姓名／申請後批准，批准前登入／取票失敗 |
| 3 | 申請隊列：批准／拒絕／原因／審計 | M | 帳戶 active approval 與 leader role grant 分開操作 |
| 4 | 管理 unit membership／role | M | 只在 owner 或授權管理者的明確 scope 生效 |
| 5 | 重設密碼／踢下線／封鎖／刪除 | M | 四樣都入 `gate_audit` |
| 6 | 旅團 space 登記／啟用／停用與 roster | M | 進入需 space active＋用戶在該 space roster |
| 7 | App 全域上架／暫停（`apps.status`／`access_mode`） | M | 已批准 World 帳戶可開全部已上架 App；不設逐人 `pilot_units` 登記 |
| 8 | 審計查詢（邊個幾時對邊個做乜） | M | 可按人／按 App 篩，匯出 CSV |
| 9 | 健康睇板（登入失敗率、被踢次數、App 錯誤） | M | 5 個數字，紅／黃／綠 |
| 10 | 共用回報／意見收件箱 | M | 每筆標明 App、版本、回報人、狀態；只限授權管理者查看 |
| 11 | 作品／網站／教材投稿審核 | M | pending → approved／rejected／needs-edit；未審不得公開 |
| 12 | 讚好／收藏管理分析 | M | **預設只睇匯總數字**；查看核對姓名＋角色名稱須 `engagement:read`＋寫明用途＋audit（B8），並向用戶告知 |
| 13 | World 社交舉報／封鎖／公告管理 | O | 安全能力要有明確處理人、scope、審計及未成年人治理 |
| 14 | 改密碼（任何有效 World 帳戶） | M | 不必由 owner 查看原密碼；只可重設／更改 |
| 15 | 登記／回報信件化＋GM 信箱（桌面工作台適配） | M | 申請／回報變信入 GM 信箱；手機收信＋輕批核，詳細審核（旅團登記名單）用電腦大屏舒服（01-DECISIONS §26） |
| 15 | 即時開通未審批申請／邀請碼直通 | X | 不可繞過 admin approval；pending 仍不能登入 |
| 16 | 查看童軍個人資料全文／Scout Book 及進度總表 | X | 不做無差別全員查看；只授權明確管理工作所需的最少資料 |

## 4. 權限
| Scope | 邊個有 | 影響 |
|---|---|---|
| `world:accounts:approve` | owner（你）；可授權**旅級審批人**限所屬旅範圍（B6） | 核對並批准／拒絕 SCOUT ID＋姓名申請與成人 Email＋姓名 pending 申請 |
| `world:memberships:manage` | owner／明確授權的單位管理者 | 只管理獲授權旅團／支部 roster 與 role |
| `apps:policy:write` | owner | 所有 App 的全域上架／暫停；不建立逐人登記 |
| `feedback:manage` | owner／獲授權處理人 | 讀取及處理回報／意見；只能看處理所需身份資訊 |
| `content:moderate` | owner／獲授權內容審核者 | 審核作品／網站／教材投稿；不可越出指定內容／單位 scope |
| `engagement:read` | owner／明確授權分析者 | 查看讚好／收藏者姓名及 target；管理後台專用、查詢入 audit |
| `apps:read` | 所有有效 World 帳戶 | 開所有已上架 App；但 `/admin/*` 須另有管理 scope |

> 管理員批准 World 登入，不代表自動授予所有旅團 leader role。旅團空間／roster 需登記和授權管理；ADMIN 只可按明確 scope 操作。私人進度、Scout Book 不作無差別全站瀏覽。

## 5. 入口與路由
- `PLAT-03` 是獨立 `admin` repo／管理 App，不列一般 App Store；不是各 App copyright 的 PIN 編輯模式。管理部署 URL 尚待核實；可由 owner 私下保存管理連結。
- `PLAT-03` 用於 World 審批、roster／role、回報、投稿審核、互動分析及 audit。所有入口經 Scout World 個人管理帳戶登入；**每個 API 都再驗一次 scope**，無權限一律 403。URL 不公開宣傳不代表可省略後端驗權。
- 每個 user-facing App 的 copyright 快速編輯入口屬該 App 自己的 frontend editor，僅支援白名單小改動；PIN 不可進入或呼叫此管理 App 的 API。
- 路由：`/admin`（睇板）、`/admin/requests`（申請審批）、`/admin/members`、`/admin/spaces`、`/admin/rosters`、`/admin/roles`、`/admin/apps`、`/admin/feedback`、`/admin/submissions`、`/admin/engagement`、`/admin/audit`、`/admin/inbox`

## 6. 資料
| 項 | 內容 |
|---|---|
| 存放 | Supabase；新 schema／RLS／RPC 尚待根據 World account 模型設計 |
| 審批紀錄 | `registration_requests` 保存 SCOUT ID／Email 與核對姓名（私有、高敏感）；密碼只存 hash，核對姓名不進公開 profile |
| 互動資料（待 schema） | `feedback_items`、`content_submissions`、`engagement_events`（like/favorite；含 account、app、target、時間），使用 internal account id；授權後台解析為顯示姓名 |
| RPC（待設計） | `approve_request`、`reject_request`、`manage_membership`、`register_space`、`moderate_submission`、`resolve_feedback`、`read_engagement`、`owner_reset_password` 等；每項 server-side scope check＋audit |
| 保留／隱私 | 投稿、回報、互動紀錄的保留期未定；收藏者名單不對普通用戶公開，管理員查詢要有 scope／audit 並告知用戶 |
| 容量 | 審計 < 10 萬行／年 |
| 保留 | 審計保留期**待定**（未定前唔稱永久——A8；列入 M8 前置 #11 定案）；`notify_log` 保留期同步待定 |
| 敏感度 | **high**（名單、帳戶操作） |

## 7. 與其他系統接口
| 對象 | 方向 | 內容 |
|---|---|---|
| `PLAT-02`／World identity | 呼叫 | World account/session API、申請審批、membership／space/roster 管理 RPC；每項 server-side scope check＋audit |
| `PLAT-01` | 發入口／收 API | 各 App copyright 快速編輯器與共用回報／投稿／互動事件；PLAT-03 是獨立 admin repo，不同源管理部署 |
| `PLAT-04` | 發 | 開新戶後提示「要唔要順便開 Push」 |
| 全部上架 Apps | 發／收 | 發 World 身份票；App 依 unit role／space roster 授權；不設逐人 `pilot_units` |
| `CEN-01`／`TRP-01` | 收 World identity／scope | 維護共用 World Supabase 中授權的資料域；旅團空間須登記並管理 roster，並由 World session 驗證進入 |

## 8. 離線與 PWA
- 不適用：管理台**唔准離線**（會做出「以為封鎖咗」嘅錯覺）。PWA `false`。

## 9. 失敗模式
| 情況 | 行為 |
|---|---|
| 驗票失敗 | 去 `/login?next=/admin`（fail-closed） |
| 冇 scope | 403 ＋ 寫 `gate_audit`（記錄越權嘗試） |
| RPC 失敗 | 顯示實際錯誤碼，**唔准**靜默成功 |
| DB 掛 | 全部寫入停用（唔准入 local queue 稍後重放） |

## 10. 體積預算
- 首屏 ≤ 150KB；唔用重型 UI 框架；表格分頁 50 行

## 11. 驗收（真機）
- [ ] SCOUT ID＋姓名提交後 pending；不匹配名冊或未批准時登入被拒；核實批准後才可進 World
- [ ] 成人 Email＋姓名＋密碼申請 pending 時登入／取票被拒；核實批准後才可進 World
- [ ] 核對姓名與 SCOUT ID／Email 不出現在角色名牌、名錄、公開 profile API 或社交內容
- [ ] 批准 World 帳戶與授予 leader role 是兩次獨立的審批動作，audit 可追溯
- [ ] roster 管理者只能改自己 scope；跨旅團／支部操作回 403 並寫審計
- [ ] 未啟用的旅團 space 或非 roster 帳戶不能進入；正式上架 App 不需逐人登記
- [ ] 暫停任一 App 只阻止該 App；其他 App 照行
- [ ] 審計查到「邊個幾時踢咗邊個」
- [ ] `admin` repo 的管理 URL 不在 App Store；只有具對應 scope 的 World 帳戶能進完整 ADMIN，直打 URL／API 同樣驗權
- [ ] 任一 App copyright PIN 只可改該 App 白名單內的短文案／排版；不能呼叫 admin repo API 或讀個人資料
- [ ] 回報、投稿、讚好／收藏可按 App／target 查詢；互動報表對授權角色同時顯示核對姓名＋角色名稱，普通用戶看不到收藏者名單
- [ ] 未審投稿不出現在公開內容；退回／拒絕／下架均可追溯
- [ ] 成人可提交 Email＋姓名＋密碼申請但必須維持 `pending`；任何 API／深層連結均不能繞過批准，未批准不能取 World 票
- [ ] 390px 都操作得到（你要喺手機做）

## 12. 版號與遷移
| 項 | 內容 |
|---|---|
| 舊系統 | `website` 現有 `admin.js`＋`is_store_admin()`（**未睇過全部邏輯**） |
| 舊資料 | 現有管理員 → `owner`；舊「管理員」概念可能係 boolean → 轉 `memberships.role` |
| 切換 | 新 `/admin` 上線後舊 admin 介面 302 |
| 回滾 | 舊 `admin.js` 保留 30 日 |

## 13. 未做／限制（誠實）
- Email 帳戶申請已定為 Email＋密碼、pending 待批；Email 所有權在不使用 OTP／Magic Link 下如何核實仍未定。未定前不可把自填 Email 當已驗證身份。
- WhatsApp／Email 是否發送批准結果或開通通知、由系統自動發或管理員人工聯絡，仍待定；不能把登入密碼寄到 URL／log。
- roster 管理由 owner 還是各旅團授權管理者執行，及 space 登記審核流程仍待定。
- 未做跨單位報表（你未要求）。
- 舊 repo 登記＋回報嘅業務流程細節未盤點（開工前補）。**同 `CEN-03` 分工已拍板（2026-12-04）**：拆**兩個 App**——本 App（PLAT-03）＝世界管理（審批／審核／GM 面板／審計）；`CEN-03` 保留**業務登記**（開旅團 account 貼 API KEY／URL 之類配置、工具 App 回報），唔塞入本 App。

## 14. 變更紀錄
| 日期 | 版號 | 改乜 |
|---|---|---|
| 2026-11-26 | 規劃 v1 | 初稿（示範 spec，示範「後台／審計／最小權限」點寫） |
| 2026-11-28 | 規劃 v1.1 | 按 01-DECISIONS §14–18 修訂審批流程／roster／最小權限措辭 |
| 2026-12-04 | 規劃 v1.2 | 按檢討報告修正：審計保留改「待定」（A8）、互動預設匯總（B8）、旅級審批人 delegation（B6） |
| 2026-12-04 | 規劃 v1.3 | 用戶指明 ADMIN＝REPO ADMIN `scout-admin`（原本做登記＋回報）；成員側登記＋回報整合入遊戲、管理側＝GM 面板；同 CEN-03 關係待拍板 |
| 2026-12-04 | 規劃 v1.4 | 加功能 #15：登記／回報信件化＋GM 信箱（桌面工作台適配；01-DECISIONS §26） |
| 2026-12-04 | 規劃 v1.5 | PLAT-03／CEN-03 分工拍板：拆兩個 App——本 App＝世界管理；CEN-03 保留業務登記（開旅團 account 貼 API KEY／URL、工具 App 回報） |
