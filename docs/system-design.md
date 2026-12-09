> 本文件描述原正式版架構；評分展示版使用本機模擬資料層，不連接正式 Supabase。

# Student OS｜系統技術架構圖

```mermaid
flowchart TD
 U[使用者瀏覽器] --> H[HTML / CSS 操作介面]
 H --> L[login.html 帳號登入]
 H --> A[auth-guard.js 身分驗證]
 H --> B[boot.js 初始化]
 B --> C[cloud.js 雲端資料層]
 B --> D[dashboard.js / tasks.js / schedule.js]
 D --> C
 H --> S[study.js 學習紀錄與計時]
 H --> E[extra.js 考試 / 分析 / 設定]
 H --> K[checkin.js 每日關懷]
 L <--> AU[Supabase Auth]
 A <--> AU
 E <--> AU
 C <--> API[Supabase API]
 S <--> API
 E <--> API
 K <--> API
 API <--> DB[(PostgreSQL / student_os)]
 C <--> LS[(localStorage 快取與備份)]
 B --> LS
 D <--> LS
 S <--> LS
 K <--> LS
 classDef purple fill:#ede9fe,stroke:#9675c5,color:#49326b
 class U,H,L,A,B,C,D,S,E,K,AU,API,DB,LS purple
```

- `cloud.js` 讀取四張業務資料表，並負責課程與作業寫入。
- `study.js`、`extra.js`、`checkin.js` 各自透過 Supabase client 存取資料。
- 本機儲存包含課程與作業快取、節次、計時狀態、關懷視窗偏好；boot.js 也會更新舊版全域快取鍵。
- 分析與建議由 JavaScript 規則計算，未見外部生成式 AI 呼叫。
- SQL 檔案需在 Supabase SQL Editor 執行；本圖不代表已驗證線上部署或權限。
