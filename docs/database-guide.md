> 本文件描述原正式版架構；評分展示版使用本機模擬資料層，不連接正式 Supabase。

# Student OS｜資料庫程式碼導覽

行號依本次 ZIP 原始碼（未修改 JS/HTML）。VS Code 按 Ctrl+P 輸入 `cloud.js:11` 可直接跳到指定行。

| 檔案與行號 | 功能 | 資料表／服務 |
|---|---|---|
| [login.html:357](../login.html#L357) | createClient 建立連線 | Supabase |
| login.html:507、530、579、622、651 | 註冊、登入、登出、重設密碼、取得使用者 | Auth |
| auth-guard.js:30、36、49、87 | 建立 client、驗證、登出、監聽登入狀態 | Auth |
| cloud.js:7–16 | 指定 schema、分頁查詢四表 | tasks、courses、study_logs、exams |
| cloud.js:51、55 | upsert、delete | tasks |
| cloud.js:72、76 | upsert、delete | courses |
| tasks.js:169–174 | 呼叫雲端儲存 | tasks |
| schedule.js:26–30 | 呼叫雲端儲存 | courses |
| study.js:7、13–14 | 指定表、查詢課程作業及學習紀錄 | courses、tasks、study_logs |
| study.js:19–20 | 刪除、新增、更新 | study_logs |
| extra.js:1 | 考試 CRUD、分析查詢、修改密碼（原檔壓縮為一行） | exams、study_logs、tasks、Auth |
| checkin.js:12、16、24–25 | 指定表、今日狀態、歷史、upsert | daily_checkins |
| boot.js:7–27 | 等待雲端資料、更新快取、載入頁面程式 | 本機快取 |
| daily-checkins.sql | 建表、唯一約束、RLS | daily_checkins |
| study-timer-upgrade.sql | 新增計時欄位 | study_logs |
| schema-check.sql | 唯讀查詢欄位與政策 | information_schema、pg_policies |

## 老師問：哪段程式碼撈資料？

`cloud.js` 第 11 行：

```js
const {data,error}=await db.from(table).select("*").eq("user_id",user.id).order("id").range(offset,offset+499);
```

from 指定表、select 讀取欄位、eq 篩選目前帳號、order 排序、range 每次取最多 500 筆；await 等待回應。第 16 行以 Promise.all 同時讀取四表。

## CRUD

| 操作 | Supabase 語法 | SQL 對照 |
|---|---|---|
| 新增 | insert | INSERT |
| 查詢 | select | SELECT |
| 修改 | update | UPDATE |
| 刪除 | delete | DELETE |
| 新增或更新 | upsert | INSERT ON CONFLICT |

## 注意事項

user_id 篩選不是安全權限的替代品；應以 RLS 限制跨帳號存取。此 ZIP 只明確提供 daily_checkins 的 RLS 建立 SQL，其他表需在 Supabase 核對。localStorage 不是雲端資料庫；節次、計時暫存與彈窗偏好屬本機資料。未執行線上 SQL 或登入測試。
