(async () => {
  const status = document.createElement("div");
  status.setAttribute("role", "status");
  status.style.cssText = "position:fixed;inset:0;display:grid;place-items:center;background:var(--os-bg);color:var(--os-text);font-family:var(--os-font);font-size:1.125rem;z-index:99999;padding:24px;text-align:center";
  const loadingText = "正在讀取你的 Student OS 展示資料…";
  status.textContent = "☁️ " + (window.osTranslate?.(loadingText) || loadingText);
  document.body.append(status);
  try {
    const cloud = await window.studentOSCloudReady;
    const page = document.body.dataset.page;
    // 首頁/作業/課表舊程式使用原本 localStorage key，現在以登入帳號隔離的快取供應。
    // 舊全域資料先留在備份鍵，不自動匯入任何帳號。
    const cache = {
      studentTasks: cloud.tasks,
      studentCourses: cloud.courses,
    };
    for (const [key, value] of Object.entries(cache)) {
      const legacy = localStorage.getItem(key);
      const backupKey = `studentOS:legacyBackup:${key}`;
      if (legacy !== null && localStorage.getItem(backupKey) === null) {
        localStorage.setItem(backupKey, legacy);
      }
      localStorage.setItem(key, JSON.stringify(value));
    }
    const script = document.createElement("script");
    script.src = page === "tasks" ? "tasks.js" : page === "schedule" ? "schedule.js" : "dashboard.js";
    script.onload = () => status.remove();
    script.onerror = () => { status.textContent = "程式載入失敗，請確認檔案完整。"; };
    document.body.append(script);
  } catch (error) {
    console.error("Student OS 雲端載入失敗：", error);
    status.textContent = `展示資料載入失敗：${error.message}。為保護原有資料，已停止操作。請重置展示資料。`;
  }
})();
