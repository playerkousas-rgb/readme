---
id: PLAT-02
slug: identity
name_zh: 身份核心
name_en: Identity Core
layer: L0
category: 平台
status: planned
version: v2.0.0
repo: （新，寄生 website）
url: （寄生 PLAT-01；一個 App 一個 Vercel project——A5 定案）
gate: hard
auth_required: true
identity_mode: central
backend_operator: platform
session_policy: central_single_device
scopes: [apps:read]
storage: supabase
offline: false
pwa: false
i18n: [zh-Hant, en]
audience: both
data_sensitivity: high
merged_from: []
configs: []
---

## 1. 一句目的
Scout World 身份核心管理已批准的 SCOUT ID 帳戶與成人 Email 帳戶；每個有效 World 帳戶可登入並開啟所有上架 App，毋須逐 App Store 登記。中央登入發短效票，各 App 可獨立部署，但 2.0 Apps 共用新的 World Supabase project，透過資料域、RLS 和 scope 隔離；現有圖書館暫留另一 Supabase account。旅團空間另驗「空間已啟用＋帳戶在該空間 roster」，App 內 leader/admin 功能另驗 unit-scoped memberships。

## 2. 用戶同場景
| 用戶 | 幾時用 | 用幾耐 | 成功係點 |
|---|---|---|---|
| 你（World 管理員） | 每日／有新申請 | 1–2 分鐘 | 用 SCOUT ID＋姓名或 Email＋姓名核對申請並批准／拒絕 |
| 成員 | 首次申請、其後登入 | 10–60 秒 | 提交 SCOUT ID＋名冊姓名待核；批准後以 SCOUT ID＋密碼登入 |
| 領袖／家長 | 首次申請、其後登入 | 10–60 秒 | 提交 Email＋姓名＋自設密碼待核；批准後以 Email＋密碼登入；leader role 另授予 |
| 換電話 | 偶爾 | 30 秒 | 新機登入，舊 session 被踢；不用逐 App 再註冊 |

## 3. 功能（M／O／X）
| # | 功能 | M/O/X | 驗收一句 |
|:--:|---|:--:|---|
| 1 | Scout ID／Email＋密碼登入 | M | 只允許 `active` 帳戶；Scout ID 或 Email 按帳戶類型核對；SCOUT ID 成員首次用**一次性啟用碼**啟用、強制設密碼（B1） |
| 2 | 申請、待審、批准／拒絕 | M | 成員填 SCOUT ID＋姓名；成人填 Email＋姓名＋自設密碼；兩者皆 `pending`，核實批准前不能登入 |
| 3 | World 帳戶 1 個活躍 session | M | SCOUT ID 與成人 Email 帳戶一視同仁；所有 App 沿用 World identity，不另設本地登入例外；子 App 每 60 秒打 `/api/session/status` 感知被踢（B5） |
| 4 | 60 秒票 | M | `/api/ticket` 簽 `sub`／`exp`／`jti`／`device_id`（units／scopes 只供顯示參考，唔係權限） |
| 5 | 換票 `/api/verify` | M | 一次性（`jti` 用過即廢）、驗簽名、驗 `device_id`；票用 `#t=` fragment 傳遞、驗完 `replaceState` 清走（[06-IDENTITY-CONTRACT](../06-IDENTITY-CONTRACT.md) §4） |
| 6 | 服務端判角色 | M | 票只證明 `sub`；權限由後端／RLS **即時查**，唔靠 claims（[06-IDENTITY-CONTRACT](../06-IDENTITY-CONTRACT.md) 鐵則） |
| 7 | 改密碼／登出全部裝置 | M | 改密碼 → 全部 session 撤銷（`revoked_reason='password'`） |
| 8 | 鎖定政策 | M | 帳戶＋IP **逐步延遲**（cap 60s）＋同 IP 限速；唔做完全鎖死（B2；`gate_settings` 可調） |
| 9 | 成人 Email＋姓名＋密碼申請（待管理員批准） | M | `pending` 申請不可登入；核實批准後轉 `active`；不使用 OTP／Magic Link／Google |
| 10 | SCOUT ID＋名冊姓名申請及管理員核對 | M | 姓名／ID 核實批准前不能登入；核對資料不進公開角色 profile |
| 11 | 所有上架 App 對有效 World 帳戶通行 | M | 不逐 App 登記；只限制 App 內高權限功能與私人資料 |
| 12 | 旅團空間雙條件 | M | `space.status=active` 且帳戶在其 roster；不成立即拒絕該空間存取 |

## 4. 權限（多角色，**按單位**）
| Scope | 邊個有 | 影響 |
|---|---|---|
| `apps:read` | 所有有效 World 帳戶 | 看並開啟所有已上架 App；不是逐 App 的註冊／授權清單 |
| `world:accounts:approve` | owner（你）；可授權旅級審批人限所屬旅（B6） | World 申請批准／拒絕、身份／帳戶生命週期操作 |
| `world:memberships:manage` | World 管理員或獲授權單位管理者 | 批准限定旅團／支部的 roster 與角色，不可越 scope |
| `apps:policy:write` | owner | App 全域上架／暫停政策 |

| 角色 | 意思 | 例子 |
|---|---|---|
| `owner` | 你，全站 | 跨旅、開任何人 |
| `admin` | 具體系統授予嘅管理角色；不預設區／旅兩級 | 由該系統 scope 決定可管理嘅範圍；CEN-03 業務登記後台與 L0 身份開戶分開 |
| `leader` | 經批准並列入指定旅團／支部 roster 的領袖 | 只在該單位 scope 使用 leader 功能 |
| `member` | 有有效 SCOUT ID 的成員 | 自己的功能及個人資料；不自動讀其他人成績／Scout Book |
| `parent` | 經批准的成人 Email 身份，按明確家長角色 | 只限日後明確授權的家長功能；不自動等同 leader |
| `adult_applicant` | Email 申請待審 | 不能登入 World 或任何 App |
| `temp_guest` | 臨時（如訓練班學員；`anonymous`＝未批准／未登入，唔混用——A9） | 需另有明確期限及 scope；非預設公開註冊 |

> scope 由 `memberships` 派生，**由伺服器組票**；客戶端唔准自己拼。

## 5. 入口與路由
- 冇獨立網址：`PLAT-01` 提供 `/login`、成人 `/apply`、`/change-pw`、`/api/ticket`、`/api/verify`、`/api/logout`。
- 所有有效 World 帳戶可由 App Store 開所有已上架 App，不設逐 App 登記。票：`?app=<slug>` → `#t=`（60 秒 fragment）→ 子 App verify → 子 App 自己 cookie（唔共用）。
- 進旅團空間另查空間已啟用及該 account 在該 unit roster；此授權不建立第二次登入。
- World 名牌：active World 帳戶在共用社交／角色場景看到角色名稱＋基本角色標籤（`member`／`leader`／`parent`），如遊戲角色頭頂名牌；角色名稱不要求法定全名。首次登入可設定角色名稱。
- 基本名牌對 active World 帳戶可見；正式角色只從有效 memberships 派生，不能由本人改寫。名牌不展示詳細職務、平台管理角色、scopes、Email、SCOUT ID、聯絡資料或子女連結；不展示 Scout Book／進度。
- 額外個人資料（僅白名單欄位，如自我介紹／興趣）逐欄 opt-in，預設不公開；本人可逐欄設 `world`／`unit`／`private`，並可撤回。未成年人可自行設定虛擬角色及額外資訊公開程度，不要求家長批准；World 帳戶本身仍須管理員批准。
- API 草案：`GET /api/world/directory` 向 active World session 返回角色名稱＋正式基本角色；`GET /api/world/profile/<profile-id>` 僅回傳符合欄位 audience 的額外資料；`PATCH /api/world/profile` 修改本人角色名稱／公開欄位設定。所有 audience filter 由 server-side 執行，匿名請求拒絕；`unit` 額外資料需同時驗 space active 和共享有效 roster。
- 角色名牌只供辨識，不是權限憑證；所有 App 仍 server-side 驗 membership／role／scope。
- 分享：身份核心唔對外；公共貼文／私訊／告示板權限由 World 社交服務另定。

## 6. 資料（概念模型；SQL 未定稿）
| 實體 | 必需欄位／用途 |
|---|---|
| `world_accounts` | internal UUID、`account_status`（pending/active/blocked/rejected）、`password_hash`、`must_change_pw`、審計時間；所有身份共用此主鍵 |
| `account_identities` | `account_id`、`identity_type`（scout_id/email）、正規化唯一值、`verified_at`、`verified_by`；成人可 Email-only，同一人日後可申請安全連結 SCOUT ID |
| `registration_requests` | 成員：SCOUT ID＋名冊姓名；成人：Email＋姓名＋申請密碼雜湊；狀態、審批人／時間／原因；姓名只供核對、不得複製到公開 profile；待審帳戶不可登入 |
| `memberships` | `account_id`、`unit_id`、role、valid_from/to、status；權限與展示角色來源，正式授予由管理者操作 |
| `guardian_links` | `parent_account_id` ↔ 子女 `account_id`；授權家長功能用（例「只讀自己小朋友」）；永不公開（A10） |
| `world_profiles` | `account_id`、`character_name`、optional `avatar_ref`；基本角色由有效 memberships 派生並在 World 內展示，不另存可自填 role |
| `profile_fields` | `account_id`、白名單 `field_key`、`value`、`audience`（`world`／`unit`／`private`）、`published_at`；額外欄位逐項 opt-in，預設不公開／不存在；禁止 Email、SCOUT ID、聯絡資料與敏感紀錄 |
| `sessions`／`gate_audit` | 沿用短票、單活躍 session、踢／停／刪／批准審計方向，細節重寫後定 |
| `spaces` | 旅團空間登記／啟用狀態；進入要 `space.active` 且 account 在該空間 roster |
| `social` 資料 | 公共貼文、私訊、公告留言屬 World 社交功能；不可與 Scout Book／進度表混成公開資料 |

> `templates/supabase/member_gate_v1.1.sql` 是舊 username-only 草案，不能直接當 2.0 schema；先完成此概念模型、RLS 與保留／刪除規則再寫新 migration。

| 項 | 內容 |
|---|---|
| 保留 | session 及審計保留期需按新模型重定；未定前不宣稱永久保存或自動清除 |
| 敏感度 | **high**（密碼雜湊、Email、SCOUT ID、核對姓名、成員關係）→ 必須後端、最小權限、RLS；不准軟閘 |

### 6.1 v1.1 → 2.0 必做遷移（**未寫**）
| # | 改動 | 為何 |
|:--:|---|---|
| 1 | `members.role` 只有 `member`/`owner` → 加 `admin`/`leader`（或**完全改用 `memberships` 判角色**，`members.role` 只留 `owner`） | 一個 user 一個 role 唔夠（docs/64 §3.1） |
| 2 | `members.unit_name text` → 正規化成 `memberships` 多對多 | 一個人可同時係領袖＋家長 |
| 3 | 新增 `ticket_jti` 表 | 票一次性，防重放 |
| 4 | `login_world_account()` 要回 `account_id`、identity kind、active memberships/scopes | 票只帶 `sub` 身份證明；權限由後端即時查 |
| 5 | 加 `registration_requests`／`account_identities`，收成員 SCOUT ID＋姓名、成人 Email＋姓名＋密碼申請並區分 pending/active | 核對資料私有保存、不入角色 profile；待審不得登入 |
| 6 | 旅團 `spaces` 狀態＋ roster membership gate | 必須同時 space active、account 在 roster |
| 7 | leader scope 必須對應已批准的 unit membership | Email 註冊本身不授予全站 leader 功能 |

## 7. 與其他系統接口

> **接入範圍**：所有面向 Scout World 用戶的 2.0 Apps 都使用 World 身份票並共用新的 World Supabase project；依資料域、RLS、membership／role／scope 授權，不另設逐 App 登記或互不相認的登入身份。現有圖書館仍在另一 Supabase account，暫不遷移。旅團空間在 World 身份之上查 space status 和 roster 的正式接口。

| 對象 | 方向 | 內容 |
|---|---|---|
| `PLAT-01` | 被呼叫 | `/login`、`/api/ticket` |
| `PLAT-03` ADMIN | 被呼叫 | `approve_request()`／`reject_request()`、管理 SCOUT ID 預登記、分配 email/role/unit、`owner_reset_password()`、`owner_kick()`、`owner_block()`、`owner_delete()`；每項寫入 audit |
| Central identity Apps | 發 | `#t=` 票（fragment） |
| `PLAT-04` 通告 | 發 | Push 訂閱綁 `account_id`（文字欄對應——[06-IDENTITY-CONTRACT](../06-IDENTITY-CONTRACT.md) §9） |

## 8. 離線與 PWA
- 不適用：身份核心**唔可以離線**（離線驗票＝假閘）。
- PWA：`false`

## 9. 失敗模式
| 情況 | 行為 |
|---|---|
| 驗票失敗／過期 | 302 回 `/login?next=`（fail-closed） |
| DB 掛 | 拒絕登入（**唔准**有「本地快取帳戶」後門） |
| 簽名密鑰缺失 | 啟動即 fail（唔准用 default key） |
| 時鐘偏差 | 票容許 ±5 秒；超出即拒 |

## 10. 體積預算
- 不適用（冇首屏）；`login` 頁 ≤ 60KB

## 11. 驗收（真機）
- [ ] 成員提交 SCOUT ID＋名冊姓名後進 `pending`；管理員核對批准前不能登入，批准後以 SCOUT ID＋密碼登入。
- [ ] 成人提交 Email＋姓名＋自設密碼後進 `pending`；管理員核對批准前不能登入，批准後以 Email＋密碼登入，並只得到明確分配的 role／unit scopes。
- [ ] 核對姓名／SCOUT ID 永不出現在名牌、World 名錄或任何公開 profile API；角色名稱獨立設定。
- [ ] 未批准／只填 Email 但沒有有效 leader membership 的帳戶，不得使用任何旅團 leader 功能。
- [ ] 任一 active World 帳戶可開所有已上架 App，不需逐 App Store 登記；App 內敏感操作仍由後端驗 role。
- [ ] active World 帳戶在 World 名錄／社交角色場景可看到角色名稱＋正式基本角色標籤；匿名訪客不可查名錄。
- [ ] 額外資料欄位預設不公開；本人可逐項設 `world`／`unit`／`private`，unit 只對共享有效 roster 且 space active 的成員顯示。
- [ ] 名錄只回傳角色名稱＋基本角色標籤；不回傳 Email、SCOUT ID、內部管理角色／scopes、家長子女關聯或私人紀錄。
- [ ] 未成年成員可自行選擇角色名稱及額外資料公開範圍；不需家長批准虛擬角色設定。
- [ ] 使用者不能透過 profile API 自行加／改正式 role；改角色名稱或資料 audience 不改變 App API 的授權結果。
- [ ] 旅團空間未啟用或帳戶不在該空間 roster → 拒絕進入；兩者皆有效 → 無需第二次登入即可進入。
- [ ] 第 2 部機登入 → 第 1 部 ≤60 秒被踢，`gate_audit` 有 `replaced`
- [ ] 票 60 秒後失效；同一張票用兩次 → 第二次失敗
- [ ] `must_change_pw` → 未改密碼前開任何 App 都被擋
- [ ] 連續失敗 → 帳戶＋IP 逐步延遲（唔完全鎖死，B2）；提示同「密碼錯」**一樣**（唔透露帳戶存在）
- [ ] 改密碼 → 其他 session 全部失效
- [ ] 用 member 帳戶直接打 Supabase REST 讀 `members`／`sessions` → 失敗
- [ ] curl 偽造票（改 `scopes`）→ 驗簽失敗
- [ ] 有成人 Email 申請路由但不能繞過管理員批准；無 OTP／Magic Link；待審狀態下以直接 URL／子 App 票據均不能入 World

## 12. 版號與遷移
| 項 | 內容 |
|---|---|
| 舊系統 | 現時 91 個 App 各自閘／部分無閘（docs/51：21 有閘、43 未接） |
| 舊資料 | 現有帳戶是否連結 SCOUT ID／成人 Email、是否搬 memberships，需先盤點與去重；不得預設所有舊帳戶都作廢或自動合併 |
| 切換 | 2.0 上線時舊系統仍在線；以批准申請／經核對的 SCOUT ID、Email 與 unit roster 分批遷移，提供回滾與人工對帳 |
| 回滾 | 新增表可 drop；`members` 改動只加欄（`role` 值域擴張係向後兼容） |

## 13. 未做／限制（誠實）
- `member_gate_v1.1.sql` **從未跑過**（未實測 migration、未測 RLS）。
- 未有「忘記密碼」自助 → 全部經 ADMIN 重設（你嘅決定，但你要做嗰個人）。
- Email 所有權驗證方式未定：沿用免 OTP／Magic Link 方向時，需設計管理員以既有正式名冊／線下聯絡核實的流程；不可把任何自填 Email 自動當已驗身份。
- 申請核對姓名、SCOUT ID 的保留期與批准後清除／保留方式尚未定；先採最小存取，姓名不得進角色 profile、社交資料或公開 API。
- 成人 Email 帳戶如同時持有 SCOUT ID，如何安全連結／合併仍待定。
- **唔買網域** → 票要用 `#t=` fragment 帶（跨子網域 cookie 唔可靠；fragment 唔入 server log／Referer），而且每個子 App 要自己 verify。**冇單一登入 cookie 通行呢回事。**

## 14. 變更紀錄
| 日期 | 版號 | 改乜 |
|---|---|---|
| 2026-11-26 | 規劃 v1 | 初稿（示範 spec，示範「高敏感度＋後端判角色」點寫） |
| 2026-11-28 | 規劃 v1.1 | 按 01-DECISIONS §14–18 修訂：SCOUT ID／Email 申請審批、全 App 通行、旅團 space＋roster、名牌／個人資料 |
| 2026-12-04 | 規劃 v1.2 | 按檢討報告修正：#6 改「後端即時查」、scope 用對照表名、`guest`→`temp_guest`／`anonymous`、加 `guardian_links`、票改 `#t=`、逐步延遲、啟用碼、`account_id`、審計保留期待定；詳見 [06-IDENTITY-CONTRACT](../06-IDENTITY-CONTRACT.md) |
