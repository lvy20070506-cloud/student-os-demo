> 本文件描述原正式版架構；評分展示版使用本機模擬資料層，不連接正式 Supabase。

# Student OS｜資料庫 ERD（程式碼推導）

```mermaid
erDiagram
 AUTH_USERS ||--o{ COURSES : 擁有
 AUTH_USERS ||--o{ TASKS : 擁有
 AUTH_USERS ||--o{ STUDY_LOGS : 擁有
 AUTH_USERS ||--o{ EXAMS : 擁有
 AUTH_USERS ||--o{ DAILY_CHECKINS : 擁有
 COURSES |o--o{ TASKS : 課程關聯
 COURSES |o--o{ STUDY_LOGS : 課程關聯
 TASKS |o--o{ STUDY_LOGS : 作業關聯
 AUTH_USERS {
 uuid id PK
 string email
 }
 COURSES {
 unknown id
 uuid user_id
 string name
 int weekday
 int start_period
 int end_period
 string classroom
 string teacher
 string color
 }
 TASKS {
 unknown id
 uuid user_id
 unknown course_id
 string name
 string course
 date deadline
 number estimated_time
 number actual_time
 boolean completed
 }
 STUDY_LOGS {
 unknown id
 uuid user_id
 unknown course_id
 unknown task_id
 string course
 date study_date
 number duration
 number focus_level
 string notes
 int break_duration
 string timer_mode
 int pomodoro_count
 unknown start_time
 unknown end_time
 }
 EXAMS {
 unknown id
 uuid user_id
 string title
 string course
 date exam_date
 string scope
 number progress
 }
 DAILY_CHECKINS {
 uuid id PK
 uuid user_id FK
 date checkin_date
 text mood
 int energy_level
 int stress_level
 int available_minutes
 text recommended_mode
 timestamptz created_at
 timestamptz updated_at
 }
```

## 中文資料表對照

| 資料表 | 中文名稱 |
|---|---|
| auth.users | 使用者帳號 |
| student_os.courses | 課程 |
| student_os.tasks | 作業 |
| student_os.study_logs | 學習紀錄 |
| student_os.exams | 考試 |
| student_os.daily_checkins | 每日狀態 |

## 驗證範圍

- 此圖為程式碼推導的邏輯 ERD，並非線上資料庫匯出。除 daily_checkins 的建表 SQL 外，其他業務表的完整 DDL 未隨專案提供。unknown 表示型別未確認；其餘未有 DDL 的型別為程式用途推估。關聯線表示程式邏輯，不能視為已建立外鍵。
- daily_checkins.sql 明確定義 user_id 外鍵至 auth.users.id、刪除級聯、主鍵 id、UNIQUE(user_id, checkin_date) 及 RLS 擁有者政策。
- exams 以 course 文字記錄課程，未見 course_id 關聯。
- study-timer-upgrade.sql 定義三個新增欄位 break_duration、timer_mode、pomodoro_count。
- 可在 Supabase SQL Editor 執行 schema-check.sql 查詢欄位與 RLS；仍須另查 PK/FK 約束才能確認實體 ERD。
