> 本文件描述原正式版架構；評分展示版使用本機模擬資料層，不連接正式 Supabase。


# Student OS｜AI 大學生生存助手

## 系統功能架構圖

```mermaid
graph TD
    A["Student OS｜AI 大學生生存助手"]
    A --> B["帳號管理"]
    A --> C["學習管理"]
    A --> D["時間管理"]
    A --> E["智慧學習分析"]
    A --> F["每日關懷"]
    A --> G["首頁"]

    B --> B1["註冊／登入"]
    B --> B2["個人設定"]
    B --> B3["登出"]
    B --> B4["忘記密碼／修改密碼"]

    C --> C1["課表管理"]
    C --> C2["作業管理"]
    C --> C3["考試管理"]

    D --> D1["學習計時器"]
    D --> D2["番茄時鐘"]
    D --> D3["學習紀錄"]
    D --> D4["學習／休息／總耗時"]

    E --> E1["學習效率分析"]
    E --> E2["作業完成率"]
    E --> E3["規則式智慧學習建議"]

    F --> F1["每日心情確認"]
    F --> F2["溫暖關懷回饋"]
    F --> F3["今日安排建議"]

    G --> G1["近期行程"]
    G --> G2["待完成作業"]
    G --> G3["學習進度"]

    classDef root fill:#7453a6,color:#fff,stroke:#7453a6
    classDef module fill:#e9ddfa,color:#49326b,stroke:#a48ac9
    classDef feature fill:#f8f5ff,color:#49326b,stroke:#c9b8e4

    class A root
    class B,C,D,E,F,G module
    class B1,B2,B3,B4,C1,C2,C3,D1,D2,D3,D4,E1,E2,E3,F1,F2,F3,G1,G2,G3 feature
```

> 依 2026-12-02 上傳版本整理。智慧建議為規則式分析。
