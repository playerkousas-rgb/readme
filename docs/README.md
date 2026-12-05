# `docs/` 分章索引 — 邊份管邊樣

> **呢個 repo 嘅唯一入口仍然係 [根 README](../README.md)**；本頁只做 `docs/` 嘅分章分類，等 00–59 唔使再靠估。
> 整理日期：2026-11-19 · 規則衝突時以 [PLAYBOOK](../PLAYBOOK.md) 為準 · ecportal 案例已退役（見 [57](57-ecportal-to-vsportal-migration.md)），多層系統可選模式 R1–R8 去 [58](58-multilevel-system-patterns.md)，**唔係通用底線**。

## 點用

> **界線（2026-11-19）**：本倉只放**通用底線 ＋ 指針**；每個 app 嘅 as-built／SCOPE／逐次 UPDATE **留喺嗰個 app 自己嘅 repo**（例：`vs_portal/SCOPE.md`）。唔好把 app 細節搬入 `docs/` —— app 一退役就要全倉改連結，新 agent 又要讀死。

**Agent 按需讀，唔使順序讀晒 00–59**：先用根 README §1 揀任務，再用下面章節定位；必守規則讀 PLAYBOOK，工具評審只喺相關任務先讀，唔係安裝清單。

| 任務分類 | 直達章節 |
|---|---|
| 必守規則／技術棧 | [章 1](#章-1--五大通用鐵律s--f--a--w--v)／[章 2](#章-2--技術棧契約) |
| 設計／Skills／第三方工具評審 | [章 3](#章-3--研發前調查-p1-同資源索引) |
| 驗收／案例／Repo 治理 | [章 4](#章-4--交付驗收出事)／[章 5](#章-5--專案案例同審計已隔離唔係通用底線)／[章 6](#章-6--repo-治理2026-11-02-新章) |


| 你得… | 去 |
|---|---|
| 5 分鐘知規矩 | [00](00-quickcard.md) → [17 §2](17-final-check-and-tutorial.md) |
| 開新 app | [10](10-checklists.md) → [templates](../templates/README.md) |
| 搵「規則 ID 邊份」 | 下面 **章 1–2** |
| 搵「我 Git 有乜可以重用」 | 下面 **章 6** |
| 交付前 | `node scripts/guard.mjs` + `node scripts/final_check_v1.0.mjs --json` |

---

## 章 0 — 總綱同入口（所有 Agent 先讀）

| 檔 | 管乜 |
|---|---|
| [根 README](../README.md) | 唯一入口、五大鐵律一句版、導覽表 |
| [**`v2/` README 2.0 規格包**](../v2/README.md) | 2.0 八層、13 條定案、App 規劃書模板、分類目錄、施工順序（1.0 根 README 凍結中） |
| [AGENTS.md](../AGENTS.md) | Agent 級別／施工邊界／開工順序 |
| [PLAYBOOK.md](../PLAYBOOK.md) | 核心規範總綱、規則 ID 總表、P1 ＋ D1（設計地圖） |
| [ARCHITECTURE.md 起手範本](../templates/repo-starter/ARCHITECTURE.md) | D1：新 App 實作前由設計者直接畫；後續 Agent 先讀、架構變更要更新 |
| [A18](03-security.md) | 外部系統零特權（舊 as-built 案例已退役，見 [57](57-ecportal-to-vsportal-migration.md)） |
| — | ~~進度 leaf 專案說明~~（隨 ecportal 一併退役，見 [57](57-ecportal-to-vsportal-migration.md)） |
| [00-quickcard.md](00-quickcard.md) | 一頁紙速查 |

## 章 1 — 五大通用鐵律（S / F / A / W / V）

| 檔 | 規則 |
|---|---|
| [01-slim.md](01-slim.md) | S 瘦身（5MB／2MB、C13-g 例外） |
| [02-foolproof.md](02-foolproof.md) | F 防呆（fail closed、白名單、冪等、dry-run） |
| [03-security.md](03-security.md) | A 安全 + A12 私隱 PDPO |
| [04-settings-super.md](04-settings-super.md) | 系統級：設定層 + 隱藏超管 |
| [12-copyright-scout-system.md](12-copyright-scout-system.md) | W 版權三軌、W6 key、W8 第三方來源 |
| [13-versioning.md](13-versioning.md) | V 雙版號 |

**條件式通用規則**（同屬通用，但預設要做・可豁免，唔係 CI 硬擋）：

| 檔 | 規則 |
|---|---|
| [44-bilingual-ui.md](44-bilingual-ui.md) | **L1–L6 雙語介面**：雙閘（體積 ＋ ≤300 字串）判定要做定豁免；右上角一鍵切換、乾淨分離；跟 4 個 BOOK 實作（pinned）。**只為未來新開 app 定義，現有 repo 唔追溯**。詳情亦見 [PLAYBOOK §7.5](../PLAYBOOK.md) |
| [46-pwa-install-and-update.md](46-pwa-install-and-update.md) | **I1–I8／UP1–UP5 PWA 安裝入口＋版本更新**：所有有 UI 嘅 web app；「安裝要有掣、更新要問過人」——唔靠瀏覽器自彈、SW 唔准背景偷換版；真機驗收（Android Chrome＋iOS Safari）；實戰來源出門玩 v1.2.0＋4 個 BOOK（SCOUTBOOK／CUBSBOOK／ROVERBOOK／VSBOOK，2026-11-12 pinned）。詳情亦見 [PLAYBOOK §7.6](../PLAYBOOK.md) |
| [47-readme-discipline.md](47-readme-discipline.md) | **README 寫作紀律（五條原則）**：每句都要有檢查或誠實限制兜住——「檢查全綠≠用得」「已修要有 commit＋實測」「未做要老實列」「體積版號係紀律」「唔好寫理論上應該 work」；來源案例 morse-beacon-app v5.1.0→v5.2.0（2026-11-12 定案） |
| [50-app-store-whitelist-and-shutdown.md](50-app-store-whitelist-and-shutdown.md) | **SG1–SG19 關站與準入白名單入口**：**§0.1 官方五個入口註冊表**（1. APP STORE／2. 圖書館／3. 成員系統／4. 區管理系統；程式碼 `PORTAL_REGISTRY`／`portalIds`）、`iframe` 機制與禁區五類、`BOOK` 本機儲存與主畫面 PWA（Android 共用／iOS 分家）、INTAKE Q8、`store_gate_v1.0.js`、Pause vs 軟關站；四個 repo pinned commit 實查（2026-11-15 定案） |
| [51-whitelist-rollout-list.md](51-whitelist-rollout-list.md) | **白名單上線清單（全 repo 掃描）**：69 個有網址 repo 分 A／B／C／D 四組＋建議執行次序；掃描限制如實列明（入口檔 grep、需各 App AGENT 覆核） |
| [64-readme-2.0-plan.md](64-readme-2.0-plan.md)＋[readme-2.0-inventory.csv](readme-2.0-inventory.csv) | **README 2.0 早期規劃＋App inventory**（八層分類、91 repo 對照，分類推測有信心標記）；現行身份／通行定案請看 [`v2/`](../v2/README.md)：SCOUT ID／成人 Email 申請待管理員批准、有效 World 帳戶可開所有 App、旅團空間需啟用＋成員在 roster。 |
| [66-proxy-anonymous-audit-2026-12-05.md](66-proxy-anonymous-audit-2026-12-05.md)＋[67-system-notice-templates.md](67-system-notice-templates.md) | **1.0 全倉「proxy 代注入 key」匿名讀取審計（2026-12-05）**：93 repo 全樹掃描，確認受影響＝**cubsbadge（已修）／scoutbadge／vsbadge／roverbadge／troop-attendance**，另有 troop-portal×2（需確認）＋scout-district-portal（公開清單回吐領袖聯絡）；vs_portal／member-portal／scout-admin／各 BOOK 已核實有閘。三種漏洞形態 A/B/C、逐條 `檔案:行號` 證據、修復準則、逐系統「貼上即用」通知稿＋驗收 curl |
| [72-cubsbadge-exec-url-and-anonymous-write.md](72-cubsbadge-exec-url-and-anonymous-write.md) | **cubsbadge 補充（2026-12-06）**：(A) 誠實答「`/exec` 網址點會外流」——repo 同 76 個 commit 都乾淨，但 URL 屬 capability URL，曾經有權限／有截圖的人都有；`/api/register` 更會把全體旅團 URL 集中寫入 Scout Admin 一張表；(B) 實測發現**更嚴重**：匿名 `doPost action=save` 可偽造／刪除任何人的已核實進度與獎章、200 次連續成功（無 rate limit）。含 fail-closed 修法、10 條測試、以及**換部署 URL** 的即刻止血建議 |
| [71-post-fix-verification-2026-12-06.md](71-post-fix-verification-2026-12-06.md) | **修復後獨立複驗（2026-12-06）**：五個 repo 最新 HEAD 用其自家 harness 重跑＋獨立 probe。結論：區系統／vsbadge／roverbadge **✅ 通過**；scoutbadge 🟠 匿名已封但成員 load 仍見全旅進度；**cubsbadge 🔴 `doGet?action=load` 零憑證仍回全旅**（proxy 已修，GAS 入口 fail-open 未修）＋匿名 `diagnose` 回 spreadsheetId／URL。含貼得落嘅修法與 5 分鐘自行複驗指令 |
| [68-book-authorization-audit.md](68-book-authorization-audit.md) | **BOOK ×4 授權審計（2026-12-05）**：答「BADGE 修好 BOOK 就安全？」→ 大方向成立（四本 BOOK 零金鑰、無 writable 路徑），但 3 個 BOOK 自身問題未因 BADGE 修好而消失（前端自報 `ymis`／`scoutId`、`/api/*` 靠 `LEADER_CODE` 且可 fail-open、只驗 token 長度）＋ 6 條重測＋要求 BADGE 收窄 `target_*` |
| [69-badge-system-notice.md](69-badge-system-notice.md) | **BADGE 四兄弟「貼上即用」通知稿（2026-12-05 修訂版）**：scoutbadge／vsbadge／roverbadge／cubsbadge 跟進；三條統一決定（白名單制、「憑證」含 sig 與家長 sig、不為 Portal 假 token 放寬）、逐條 `檔案:行號`、13 條測試含反向驗證；`troop-attendance`／`troop-portal` 標明 **會 DELETE、只做臨時封堵** |
| [70-district-portal-notice.md](70-district-portal-notice.md) | **區系統（scout-district-portal）通知稿，第一優先**：13 個公開 GET 逐個判證（唯一 PII 漏洞＝`listActivityNotices_` 原樣回吐 `leaderName/Phone/Email/note`）、`/api/proxy` 缺 action 白名單（照 member-portal 補）、`listVenues` 公開 `scienerLockId`、8 條測試＋4 條驗收 curl；明確寫出「唔可以照抄 BADGE 那套」 |
| [65-cubsbadge-proxy-whitelist-fix.md](65-cubsbadge-proxy-whitelist-fix.md) | **`/api/proxy` 公開 action 白名單（2026-12-05 資安修復，as-built）**：核實 `cubsbadge` 匿名 `action=load` 代注入 server key 導致資料外洩（根因＝黑名單漏項）；改白名單制、8＋6 條迴歸測試（含反向驗證）、2 個舊 test 需同步改寫、`ecSigLogin` 待決策、Portal 假 token 另案；實作片段 `api/proxy.js`＋`test/proxy-whitelist.test.mjs` |
| [63-system-blueprint-six-parts.md](63-system-blueprint-six-parts.md) | **系統統合早期藍圖**（2026-11-26）；其入口／身份假設部分已由 `v2/00`、`v2/01 §14–17` 更新。保留作架構演進記錄；現行 Scout World 通行與旅團空間規則以 v2 規格包為準。 |
| [62-one-control-plane-for-all-apps.md](62-one-control-plane-for-all-apps.md) | **一次統管所有 App**（2026-11-26 設計，**未實作**）：四層槓桿（邊緣 Deployment Protection／Cloudflare Access → 遠端閘門載入器 → APP STORE `apps` 表控制台 → docs/61 登記層）；**核心＝政策由 68 個 repo 搬去一份中央設定**（`apps.access_mode`＋`/api/gate-config`），App 只掛兩行、改政策零部署；預設 fail-soft（主站死唔會令 68 個 App 死）；載入器範本 `templates/vercel/gate_remote_v1.0.js`；局部編號 CP1–CP8 唔入 PLAYBOOK |
| [61-registration-gate-and-single-session.md](61-registration-gate-and-single-session.md) | **身份閘門技術舊稿**：舊有「完全不用 Email／只由 Owner 開戶」已過時；帳戶申請、管理員批准、全 App 通行和旅團 roster 規則以 [`v2/00`](../v2/00-OVERVIEW.md) §6、[`v2/01`](../v2/01-DECISIONS.md) §14–17 為準。本文只保留 session／簽票／RLS 研究素材；SQL v1.1 不可直接照抄。 |
| [60-future-apps-support-button.md](60-future-apps-support-button.md) | **所有將來 App 都要有「讚好／收藏」掣（SG18，2026-11-21 定案）**：SG18 標準實作＋必做條，參考航空圖鑑 v0.37.0（`web/index.html` + `web/app.js` + `web/styles.css`）；方便 APP STORE 統計 clicks／stars／hearts |
| [52-fresh-eyes-review.md](52-fresh-eyes-review.md) | **金魚審（零上文審查）**：審你份文件嘅人唔可以係寫嗰個人——**改寫先行**（先用自己的話寫返文件主張，改寫錯就係 finding）＋只捉專案特有未定義名詞＋最多重審 1 次；借 `google/elephant-goldfish-model` 方法（Apache-2.0，**冇 clone 冇安裝**）；本倉冇 subagent → 金魚＝**開新對話**，同一個對話自己審自己**唔算** |
| [53-self-audit-2026-11-19.md](53-self-audit-2026-11-19.md) | **自我審查報告（2026-11-19）**：用 [52](52-fresh-eyes-review.md) 方法審自己個倉，搵到 6 個漏洞（1 CRITICAL：SG7-a／SG11-b 叫簽票 vs SG12「唔需要」）＋逐項已修；**明寫係同一對話做、唔算金魚審** |
| [54-goldfish-a-group-2026-11-19.md](54-goldfish-a-group-2026-11-19.md) | **金魚審報告（2026-11-19，第一份真金魚）**：新對話零上文審 [`A-GROUP-INSTRUCTION.md`](../templates/repo-starter/A-GROUP-INSTRUCTION.md)，23 條（2 CRITICAL：`iframe-only` 條件寫成「除非四類全中」＋抄閘門檔落 build 輸出會被下次 build 洗走）；另分開列一輪機械核對（唔算金魚） |
| [57-ecportal-to-vsportal-migration.md](57-ecportal-to-vsportal-migration.md) | **ecportal → VSPORTAL 退場記錄**：`gh` 實查 ecportal repo 已 404、`vs_portal` pushed 2026-11-14；**6 份案例檔已於 2026-11-19 刪除**、guard／tests 已同步、四道驗證全綠；5 個 live repo 仍跑舊模式（見 58 §3）；VSPORTAL as-built 仍待寫 |
| [56-glossary.md](56-glossary.md) | **術語表（一頁睇完）**：真理倉／子 App／規則 ID／`EXCEPTION:`／`guard` 家族／四種 mode／`PORTAL_REGISTRY`／`silentPortalIds`／SG18 slug；**另列「一詞兩義」**（白名單、P1、L、A 組） |
| [55-whole-repo-comprehension-audit-2026-11-19.md](55-whole-repo-comprehension-audit-2026-11-19.md) | **全倉理解度審查（2026-11-19）**：新對話金魚（同對話第 2 份，判準 [52 §0.2](52-fresh-eyes-review.md)）行一次入口鏈＋機械掃描，**17 條**（2 CRITICAL：`docs/17` 教學漏 6 族規則／SG 範圍寫成 SG1–SG6）＋1 條撤回（scanner bug）；**附錄 C 逐條已修**＋「點解現有檢查捉唔到」 |
| [templates/repo-starter/FRESH-EYES-REQUEST.md](../templates/repo-starter/FRESH-EYES-REQUEST.md) | **金魚審委託書（一貼即用）**：開新對話審文件；填檔名→連全文貼。7 條規矩＋建議次序＋收貨記錄格式 |
| [24-similar-products.md](24-similar-products.md) | **P1** 研發前搜尋相近產品（人工檢查，記錄來源同決策） |

## 章 2 — 技術棧契約

| 檔 | 棧 |
|---|---|
| [05-git.md](05-git.md) | Git |
| [06-vercel.md](06-vercel.md) | VL1–VL12、`/api/proxy`、VL7 rate limit |
| [07-apps-script.md](07-apps-script.md) | Google Apps Script |
| [08-supabase.md](08-supabase.md) | U 系列、U9 每日 scrape／推送 |
| [09-gemini-canvas.md](09-gemini-canvas.md) | C 系列、A/B/C 三結構、C13 注入 |
| [14-api-key-injection.md](14-api-key-injection.md) | API KEY 注入三軌 |

## 章 3 — 研發前調查 P1 同資源索引

| 檔 | 搵乜 |
|---|---|
| [15-resource-index.md](15-resource-index.md) | API／Prompt／開源庫三層查找（由 `api/data/apis.csv` 產生） |
| [23-design-resources.md](23-design-resources.md) | 字體／配色／Icon／UI library／模板 |
| [24-similar-products.md](24-similar-products.md) | 相近產品比較及來源（P1 起點） |
| [25-reverse-api-reuse.md](25-reverse-api-reuse.md) | 85 個 repo 對 Reverse API 嘅可重用盤點 |
| [26-reverse-api-walkthrough.md](26-reverse-api-walkthrough.md) | 「自製 API」用自己 repo 講清楚 + 可跑 demo |
| [29-reading-map.md](29-reading-map.md) | API 設計／Agent Skills／文件分類嘅閱讀地圖 |
| [34-ai-workflow-tools.md](34-ai-workflow-tools.md) | **第三方 GitHub 開源 AI 工具**：PPT Master／Reverse API Engineer／`grill-me`／VoxCPM2 嘅來源、授權、限制、驗收；本機使用條件／未實測狀態明寫，唔重抄 25／26／INTAKE |
| [35-viral-ai-tools.md](35-viral-ai-tools.md) | **2026-11 爆紅清單核實＋採用**：Motion Prompt／gsap-skills／pstack／HyperFrames／Remotion／Paperclip／MoneyPrinterTurbo／VoiceStudio／Univer／Agent-Reach／Hindsight／Edge0 等 17 個 repo（GitHub API 2026-11-06 快照＋授權陷阱）；已入起手包 `web-motion`＋`external/motion-prompt`；HyperFrames／story-to-handdrawn／Pixel2Motion 有場景先試；其餘暫不採用；未實測狀態明寫 |
| [36-lazy-coding-and-open-alternatives.md](36-lazy-coding-and-open-alternatives.md) | **爆紅清單第三輪核實**：Ponytail（七級梯已改寫做 checklist，讀唔裝）／FreeBuff（數據條款，唔用喺真 repo）／Concept Studio Blender 城市（查無 repo，版權先行）／9 個開源平替逐個判（11 個 repo GitHub API 2026-11-06 快照）；未實測狀態明寫，唔重抄 34／35 |
| [37-ai-tools-design-prompts.md](37-ai-tools-design-prompts.md) | **爆紅清單第四輪核實**：FreeLLMAPI（吸收「睇 API 三樣」讀法；工具只限個人實驗）／Claude SEO（自家公開站上線前有場景先試）／8 個設計畫廊已入 [23 §5.3](23-design-resources.md)／生圖 20 種風格詞彙＋5 條句式（自己重寫、未實測）；新聞同 Radiocast 唔收錄做規範，原因寫明 |
| [38-animation-3d-prediction-tools.md](38-animation-3d-prediction-tools.md) | **爆紅清單第五輪核實＋ repo 形狀普查**：89 個 repo 實測（React 26／Next 9／靜態 HTML 32／shadcn 0，Animate UI 而家零個 repo 跑到）／ApiVault（已入 [15](15-resource-index.md) 做搵 API 第二層）／Qwen3.5-3D-Coder（觀察名單）／SUAPP AIM＋Convertio（端用家）／MiroFish（只當假設產生器）；未實測明寫 |
| [48-video-audio-creative-tools.md](48-video-audio-creative-tools.md) | **影音／創作 AI 工具評估（7 個 GitHub repo）**：Concat／FilmCraft／VoiceStudio／AutoClip／yovoice／ArtCraft／MoneyPrinterTurbo（GitHub API 2026-11-12 快照）；逐個判決「啱唔啱我哋用」；VoiceStudio／MoneyPrinterTurbo 沿用 [35](35-viral-ai-tools.md)「暫不採用」只更新星數；ArtCraft 「可試」（唔係產品依賴，係內容製作工具；未實測） |
| [45-ui-skills-text-to-cad.md](45-ui-skills-text-to-cad.md) | **UI 設計 Skills／參數化 CAD**：emilkowalski/skills（最壞資料／手機／動效判斷）／Google Labs stitch-skills（Stitch MCP 設計輔助，候選、未安裝未實測）／text-to-cad（實物場景先試）；來源、授權、安全界線及狀態 |
| [49-design-skills-studio-dotfiles-effectcraft.md](49-design-skills-studio-dotfiles-effectcraft.md) | **五個 repo 判「值唔值得學／收錄」**：awesome-design-md／taste-skill 已收錄（只更新快照）；ai-design-skills 借到 `name`＝資料夾名＋`compatibility` 上限並已入 checker；BULDEE creative-studio 只參考 ADR／phase gate、唔安裝；dotfiles 無 LICENSE 只讀概念；EffectCraft 有場景先試（同 [48](48-video-audio-creative-tools.md) ArtCraft 同族）。GitHub API 2026-11-13，未安裝未實測 |
| [43-api-anything-codegraph.md](43-api-anything-codegraph.md) | **公開 GitHub 源碼評審**：API Anything（確定性 core 同 agent 分工；local save／holdout／heal replay 係唔同閘；write 不確定狀態＋readback；capture/加密/sharing 有條件）／CodeGraph（靜態 lexical graph＋provenance＋freshness；支援獨立 `.mjs`／`.py`，`.gs` 可映射但唔係 GAS 完整支援；telemetry default on）；pinned file/line 證據、benchmark 限制、SCOUT 零安裝採用清單（2026-11-08），未安裝未實測 |
| [59-graphify-codebase-knowledge-graph.md](59-graphify-codebase-knowledge-graph.md) | **Graphify（Graphify-Labs/graphify）評估及需求更正**：設計者直接畫預期地圖；Graphify 從 code 分析現況，非設計真理；暫不安裝，只有日後出現 code／設計圖 drift 痛點才考慮；固定 `v8` commit／Apache-2.0、安全與私隱界線（2026-11-19） |
| [39-verified-sites-and-diy.md](39-verified-sites-and-diy.md) | **10 站實測＋自己做總清單**：Scrolltide（付費，更正免費講法）／Refero DESIGN.md 庫／3dicons（CC0）／liquid-glass（MIT v0.1）／LogoDiffusion（出真 SVG）；自己做：`seo_check_v1.0.mjs` 已做＋`web-motion` 補 framer-motion 線，DESIGN.md 庫／ApiVault 搜尋頁／pre-mortem 模板排下次 |
| [40-canvas-diy-candidates.md](40-canvas-diy-candidates.md) | **Gemini＋Canvas 自己整候選判決**：G11 圖標產生器（Type A，第一）／風格海報 presets 升級現有產生器（Type B）／Pre-mortem 鬧場（Type C，假設唔係證據）／相片預備（Type A 可選）；SEO script／LLM 路由／電台／3D 世界等唔用 Canvas 嘅原因逐個寫明；未開工狀態明寫 |
| [42-iconmaker-photoprep-repo-briefs.md](42-iconmaker-photoprep-repo-briefs.md) | **兩個新 repo 開工對話**：Icon Maker／Photo Prep 各一段成稿（背景／要做／紅線／驗收），開新 repo 後貼去第一個 AI 對話即用；起好要返嚟更新 41／40 狀態 |
| [41-free-self-build-shortlist.md](41-free-self-build-shortlist.md) | **值得自己做總清單（免費限定）**：用戶規矩「唔免費唔保留」＋三種做法分類——Gemini AI（風格產生器 presets 待貼入 app／Pre-mortem 行模板）／本機自架（用戶決定唔做）／前端網站（Icon Maker＋Photo Prep 已做／自家 API 搜尋頁價值細待決定，人哋 ApiVault 免費任用）；Scrolltide $299 已剔除 |

## 章 4 — 交付、驗收、出事

| 檔 | 幾時睇 |
|---|---|
| [10-checklists.md](10-checklists.md) | 開新 app／每次 commit／Go-No-Go |
| [11-incidents.md](11-incidents.md) | key 外洩、爆 quota、資料唔見 |
| [16-canvas-case-scout-comic.md](16-canvas-case-scout-comic.md) | 真實 Gemini Canvas app 踩過嘅坑 |
| [17-final-check-and-tutorial.md](17-final-check-and-tutorial.md) | 六角度實測 + STEP BY STEP 教學 |
| [scripts/guard.mjs](../scripts/guard.mjs) · [scripts/final_check_v1.0.mjs](../scripts/final_check_v1.0.mjs) | 每次施工前後／交付前一條命令 |

## 章 5 — 專案案例同審計（**已隔離，唔係通用底線**）

| 檔 | 範圍 |
|---|---|
| — | ~~as-built 對照「我漏咗乜」~~（原 docs/18，已刪；記錄見 [57](57-ecportal-to-vsportal-migration.md)） |
| [58-multilevel-system-patterns.md](58-multilevel-system-patterns.md) | **多層系統可選模式 R1–R8**（由舊案例抽出）＋ VSPORTAL 現行架構 |
| [20-repo-health-audit.md](20-repo-health-audit.md) | 11 個 repo 健康檢查（scrape 資料入 git 等） |
| — | ~~修復方案（原 docs/21）~~：已隨案例刪除；仍有效嘅建議去 [20](20-repo-health-audit.md) |
| [22-scout-circulars-agent-handoff.md](22-scout-circulars-agent-handoff.md) | 可直接貼畀 `scout-circulars` AGENT 嘅問題清單 |

## 章 6 — Repo 治理（2026-11-02 新章）

| 檔 | 管乜 |
|---|---|
| [27-repo-starter.md](27-repo-starter.md) | **每個新 repo 開局必加**嘅 12 樣嘢 + 第 13 項（13a–13c 按形式加／13d PREFLIGHT 必跑）+ 第 14 項（有身份系統）+ 點抄 |
| [28-repo-taxonomy.md](28-repo-taxonomy.md) | 85 個 repo **形式分類**（輕／有後台／Gemini） + 每種形式要守嘅規矩 |
| [29-reading-map.md](29-reading-map.md) | 閱讀地圖（同章 3 共用）：API 設計／Skills／分類法／兩個外國 repo 評審 |
| [30-repo-health-check.md](30-repo-health-check.md) | **每個 repo 點檢查**：L0/L1/L2 三層 + 可跑 script |
| [31-system-basics.md](31-system-basics.md) | **有身份系統**基本功能：帳號生命週期 8 樣（含忘記密碼）＋ ADMIN 回報系統 8 樣（通用） |
| [32-consistency-audit.md](32-consistency-audit.md) | **全倉一致性審計**：3 軸 11 種檢查（9 FAIL → 0 FAIL）＋ **§8 按兩個 GIT 嘅 SKILL 原文逐步對照 + 原生檢查實跑** |
| [templates/repo-starter/docs/system-basics.md](../templates/repo-starter/docs/system-basics.md) | 可抄驗收 tick list（起手包第 14 項，有身份系統先加） |
| [skills/CATALOG.md](../templates/repo-starter/skills/CATALOG.md) | **所有 SKILL.md 嘅唯一目錄**（`repo-setup`／`design-review`／`grilling`）＋ **加新 SKILL 四步**；以後加 skill 一定要入目錄，`check_skills`／`consistency` 會自動驗 |
| [templates/repo-starter/](../templates/repo-starter/START.md) | 起手包（可直接 `cp -r`） |
| [33-icon-standard.md](33-icon-standard.md) | **G11 全站圖標標準**（2026-11-02 由 README §9 抽出）：9 個 PNG／ICO、四種格式否決、maskable 66%、16px 手繪、體積預算、驗收 5 項 |
| [templates/repo-starter/PREFLIGHT.md](../templates/repo-starter/PREFLIGHT.md) | **AGENT 開局 gate**：設定／commit 前一條命令擋住（取代每次 push 嘅 YML） |
| [templates/repo-starter/INTAKE.md](../templates/repo-starter/INTAKE.md) | **第 0 步問卷**：開新 repo 前 AGENT 主動問清楚用戶需求（借 mattpocock `grilling`），唔好靠估 |
| [templates/reverse-api-demo/](../templates/reverse-api-demo/README.md) | 5 分鐘「自製 API」可跑示範 |
| [scripts/preflight_v1.0.mjs](../scripts/preflight_v1.0.mjs) | PREFLIGHT orchestrator：9 個 check 一次過（含 D1 map），`--json`／exit 1（零依賴） |
| [scripts/repo_health_v1.0.mjs](../scripts/repo_health_v1.0.mjs) | 單 repo 體檢（JSON／CLI） |
| [scripts/check_skills_v1.0.mjs](../scripts/check_skills_v1.0.mjs) | `SKILL.md` frontmatter 檢查（零依賴） |
| [scripts/consistency_v1.0.mjs](../scripts/consistency_v1.0.mjs) | 全倉一致性審計（Mechanics／Standards／Spec 三軸，`--json`／exit 1） |

---

## 命名同收檔約定

1. `docs/` 一律 `NN-kebab-case.md`，**兩位數前綴**（00–99），章節只可往後加，唔好插中間改號（會壞連結）。
2. 檔頭用 `# NN — 標題`，第二行一句 `>` 講清楚「呢份管乜 + 日期」；正文表格優先、廣東話書面語 OK。
3. **Doc 檔名唔帶版號**：V 雙版號管嘅係交付 HTML／生成檔；改文件靠 Git history + CHANGELOG。
4. 內部連結一律**相對路徑**；`node scripts/guard.mjs` 嘅 G10 會實驗每條連結同錨點，壞連結會 fail。
5. 一個事實只寫一次：案例去 19、通用規則去 PLAYBOOK、`docs/` 只放入口同指針，唔好複製全文。
6. 加新檔四步：① 揀章 → ② 取下一個未用號 → ③ 寫檔 → ④ 更新 **本頁 + 根 README §1 導覽 + `templates/README.md`對照表（如屬模板）**，最後跑 `guard.mjs` 同 `final_check --json`。
