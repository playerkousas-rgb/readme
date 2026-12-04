---
id: PLAT-04
slug: circulars
name_zh: 通告中心（圖書館）
name_en: Circulars Centre
layer: L0
category: 平台
status: planned
version: v2.0.0
repo: scout-circulars
url: https://scout-circulars.vercel.app
gate: hard
auth_required: true
identity_mode: central
backend_operator: platform
session_policy: central_single_device
scopes: [notice:read, notice:write]
storage: supabase
offline: true
pwa: true
i18n: [zh-Hant, en]
audience: both
data_sensitivity: medium
merged_from: []
configs: []
---

## 1. 一句目的
登入先睇到嘅童軍通告中心（暱稱「圖書館」）：讀通告、收 Push、撳通知即刻翻到原篇；舊讀者唔斷訊。

## 2. 用戶同場景
| 用戶 | 幾時用 | 用幾耐 | 成功係點 |
|---|---|---|---|
| 成員／家長 | 收到通知 | 30 秒 | 撳 Push → 登入（如需）→ 見到該篇通告全文 |
| 發佈者（領袖／admin） | 有通告要發 | 5 分鐘 | 寫好、發出、Push 到晒相關人 |
| 未登入訪客 | 誤入 | 5 秒 | 只見「請登入」，**唔見標題** |

## 3. 功能（M／O／X）
| # | 功能 | M/O/X | 驗收一句 |
|:--:|---|:--:|---|
| 1 | 通告列表／全文（要登入） | M | 未登入連標題都唔見；登入後按權限顯示 |
| 2 | Push 訂閱管理 | M | 訂閱綁 `account_id`；可一鍵退訂 |
| 3 | 通知深層連結 | M | `?app=circulars&next=/notice/<id>` 落到原篇 |
| 4 | 發通告（授權者） | M | `notice:write` 先發到；記錄發佈人／時間 |
| 5 | 附件（PDF／圖） | O | 附件都係登入先下載 |
| 6 | 分類／置頂 | O | 一頁內搵到最新重要通告 |
| 7 | 公開 feed（未登入睇標題） | X | 2.0 唔做（決定 5：通告要登入） |

## 4. 權限（scope → 睇得到／做得到）
| Scope | 邊個有 | 影響 |
|---|---|---|
| `notice:read` | 所有有效 World 帳戶 | 睇全部通告 |
| `notice:write` | 獲授權領袖／admin | 發佈／編輯／下架通告 |

> 權限由後端即時查（[06-IDENTITY-CONTRACT](../06-IDENTITY-CONTRACT.md) 鐵則）；家長（`parent`）可讀通告，但讀唔到旅團名單。

## 5. 入口與路由
- 入口：遊戲大廳「圖書館」建物卡／道具店 `?app=circulars`；分享／QR 一律用呢個深層連結。
- 路由：`/`（列表）、`/notice/<id>`（全文）、`/subscribe`。
- 通知 link：`?app=circulars&next=/notice/<id>`（統一格式見 [02-APP-SPEC](../02-APP-SPEC.md) §5）。
- 票：`#t=` 60 秒 → verify → 自己 cookie（8h）。

## 6. 資料
| 項 | 內容 |
|---|---|
| 存放 | **舊 Supabase account**（短期唔搬——[01-DECISIONS](../01-DECISIONS.md) §21） |
| 表 | 舊 notice 表（沿用）＋`push_subscriptions(account_id text, endpoint, keys, created_at)` |
| 容量 | 通告 < 1000 行／年 |
| 保留 | 通告永久；退訂記錄 90 日 |
| 敏感度 | medium（要登入；無未成年個資） |

## 7. 與其他系統接口
| 對象 | 方向 | 內容 |
|---|---|---|
| `PLAT-02` World identity | 收 | 票驗身份；舊 DB 只存 `account_id` 文字欄（[06-IDENTITY-CONTRACT](../06-IDENTITY-CONTRACT.md) §9） |
| `PLAT-01` | 收 | 深層連結／場景卡（「圖書館」） |
| Web Push 服務 | 發 | 通知帶 `?app=circulars&next=…` |
| `PLAT-03` ADMIN | 收 | 發佈權限管理、審計 |

## 8. 離線與 PWA
- SW 策略：cache 已讀通告（唯讀）；列表 network-first。
- 離線可做：睇已載入通告。
- 離線唔可做：訂閱變更、新通知接收（要 online）。

## 9. 失敗模式（fail-closed 定 fail-soft）
| 情況 | 行為 |
|---|---|
| 未驗證／未登入 | 見「請登入」，唔見標題（fail-closed） |
| 舊 DB 掛 | 唔算壞：顯示最後列表快照＋「暫時更新唔到」（fail-soft，內容本身唔敏感） |
| 通知 link 失效（通告已刪） | 落列表頁＋提示，唔 404 |

## 10. 體積預算
- 首屏 ≤ 200KB（gzip）／總 ≤ 1MB；附件唔計入首屏。

## 11. 驗收（真機）
- [ ] iPhone Safari 390px／Android Chrome 開得到、唔爆版
- [ ] 未登入開 `?app=circulars` → 登入頁；**見唔到標題**
- [ ] 撳 Push → 登入（如需）→ **落到該篇 `/notice/<id>`**
- [ ] 舊訂閱者仍然收得到通知、撳得入（SG10-a：`start_url` 冇改）
- [ ] `account_id` 綁定訂閱；退訂即停
- [ ] 第二部機登入 → 第一部 ≤60 秒被踢
- [ ] 離線（飛行模式）→ 已讀通告睇得到
- [ ] 中英切換、圖標 9 檔、`© SCOUT SYSTEM`、雙版號、`noindex`

## 12. 版號與遷移
| 項 | 內容 |
|---|---|
| 舊 App | `scout-circulars`（1.0，部分公開） |
| 舊資料 | 通告內容唔搬（留舊 account）；匿名 push 訂閱 → 通知「請登入重新訂閱」遷移或明確放棄 |
| 切換 | 2.0 上線後舊入口 302 → `?app=circulars` |
| 回滾 | 舊 deployment 保留 30 日；`push_subscriptions` 加欄可回退 |

## 13. 未做／限制（誠實）
- 舊 DB schema 未逐表核實（只做高層對接）。
- Email 發送通告、已讀回執 2.0 唔做。
- 附件病毒掃描未做（限制：只准 PDF／圖）。

## 14. 變更紀錄
| 日期 | 版號 | 改乜 |
|---|---|---|
| 2026-12-04 | 規劃 v1 | 初稿（補 L0 第四件 spec：要登入、`account_id` 訂閱、`?app=circulars&next=`、SG10-a 只加不減） |
