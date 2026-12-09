/* 首頁只讀取原有資料，不修改 studentTasks / studentCourses / studentPeriods。 */
(() => {
  "use strict";
  const T=window.osTranslate;
  const $ = (id) => document.getElementById(id);
  const escapeHTML = (s) =>
    String(s ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const localISO = (d) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const parseDate = (s) => {
    if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
    const d = new Date(`${s}T12:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  };
  const diff = (s) => {
    const d = parseDate(s);
    return d
      ? Math.round(
          (d.getTime() -
            new Date(
              now.getFullYear(),
              now.getMonth(),
              now.getDate(),
              12,
            ).getTime()) /
            86400000,
        )
      : Infinity;
  };
  const errors = [];
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      const value = JSON.parse(raw);
      if (!Array.isArray(value)) throw new Error("不是陣列");
      return value;
    } catch (e) {
      errors.push(`${key} 無法讀取，請到原功能頁檢查，暫時不要覆蓋原資料。`);
      return fallback;
    }
  }
  const tasks = read("studentTasks", []).filter(
    (x) => x && typeof x === "object",
  );
  const courses = read("studentCourses", []).filter(
    (x) => x && typeof x === "object",
  );
  const periods = read(window.studentOSCloud.key("studentPeriods"), [
    { start: "08:10", end: "09:00" },
    { start: "09:10", end: "10:00" },
    { start: "10:10", end: "11:00" },
    { start: "11:10", end: "12:00" },
  ]);
  const pending = tasks.filter((t) => !t.completed),
    done = tasks.filter((t) => t.completed);
  const sorted = pending
    .slice()
    .sort((a, b) => diff(a.deadline) - diff(b.deadline));
  $("today").textContent = new Intl.DateTimeFormat(document.documentElement.lang, {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
  }).format(now);
  $("pendingCount").textContent = pending.length;
  $("urgentCount").textContent = pending.filter(
    (t) => diff(t.deadline) <= 3,
  ).length;
  const rate = tasks.length
    ? Math.round((done.length / tasks.length) * 100)
    : 0;
  $("completeRate").textContent = rate + "%";
  const minutes = done.reduce(
    (n, t) =>
      n +
      (Number.isFinite(Number(t.actualTime))
        ? Math.max(0, Number(t.actualTime))
        : 0),
    0,
  );
  $("studyHours").parentElement.toggleAttribute("data-timer-only",true);
  $("studyHours").textContent = (window.studentOSCloud.logs.reduce((s,r)=>s+Number(r.duration||0),0) / 60).toFixed(1) + " h";
  const currentDay = now.getDay() || 7;
  function periodTime(c) {
    const start =
      periods[Number(c.start) - 1]?.start || `第 ${c.start || "?"} 節`;
    const end = periods[Number(c.end) - 1]?.end || `第 ${c.end || "?"} 節`;
    return `${start}–${end}`;
  }
  function entry(name, detail, tag = "", kind = "", color = "#b49bdb") {
    return `<div class="entry"><div class="marker" style="background:${/^#[0-9a-f]{6}$/i.test(color) ? color : color === "theme" ? "var(--os-primary)" : "#b49bdb"}"></div><div class="entrymain"><b>${escapeHTML(name)}</b><small>${escapeHTML(detail)}</small></div>${tag ? `<span class="pill ${kind}">${escapeHTML(T(tag))}</span>` : ""}</div>`;
  }
  const todayCourses = courses
    .filter((c) => Number(c.day) === currentDay)
    .sort((a, b) => Number(a.start) - Number(b.start));
  $("todayCourses").innerHTML = todayCourses.length
    ? todayCourses
        .map((c) =>
          entry(
            c.name || "未命名課程",
            `${periodTime(c)} · ${c.room || "未填教室"}`,
            "上課",
            "",
            c.colorMode === "theme" ? "theme" : c.color,
          ),
        )
        .join("")
    : '<div class="empty">今天沒有安排課程 ☁️<br>可以到「我的課表」新增課程。</div>';
  $("upcomingTasks").innerHTML = sorted.length
    ? sorted
        .slice(0, 5)
        .map((t) => {
          const n = diff(t.deadline);
          return entry(
            t.name || "未命名作業",
            `${t.course || "未指定課程"} · ${T("截止")} ${t.deadline || "未設定"}`,
            n < 0
              ? "已逾期"
              : n === 0
                ? "今天截止"
                : n === 1
                  ? "明天截止"
                  : n <= 3
                    ? T("{n} 天後",{n})
                    : "待完成",
            n <= 1 ? "urgent" : n <= 3 ? "soon" : "",
          );
        })
        .join("")
    : '<div class="empty">目前沒有待完成的作業 ✨</div>';
  let events = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(d.getDate() + i);
    const day = d.getDay() || 7;
    const date = localISO(d);
    for (const c of courses.filter((c) => Number(c.day) === day))
      events.push({
        i,
        sort: Number(c.start) || 0,
        html: entry(
          c.name || "未命名課程",
          `${date} · ${periodTime(c)}`,
          "課程",
          "",
          c.colorMode === "theme" ? "theme" : c.color,
        ),
      });
    for (const t of pending.filter((t) => t.deadline === date))
      events.push({
        i,
        sort: 99,
        html: entry(
          t.name || "未命名作業",
          `${date} · ${t.course || "未指定課程"}`,
          "作業截止",
          "urgent",
        ),
      });
  }
  for (const e of window.studentOSCloud.exams) { const i=diff(e.exam_date); if(i>=0&&i<7) events.push({i,sort:98,html:entry(e.name||e.course||'考試',e.exam_date,'考試','soon')}); }
  events.sort((a, b) => a.i - b.i || a.sort - b.sort);
  $("weekEvents").innerHTML = events.length
    ? events
        .slice(0, 8)
        .map((x) => x.html)
        .join("")
    : '<div class="empty">接下來七天沒有課程或作業截止事項。</div>';
  if (!osTimerEnabled()) { $("progressHeading").textContent = "課業完成進度"; $("progressDescription").textContent = "依據作業完成狀況，掌握課業進度"; }
  $("progressBar").firstElementChild.style.width = rate + "%";
  $("progressLabel").textContent =
    T("已完成 {n} / {total} 項作業",{n:done.length,total:tasks.length});
  const estimated = done.filter(
    (t) => Number(t.estimatedTime) > 0 && Number(t.actualTime) > 0,
  );
  const ratio = estimated.length
    ? estimated.reduce((a, t) => a + Number(t.actualTime), 0) /
      estimated.reduce((a, t) => a + Number(t.estimatedTime), 0)
    : null;
  const overdue = pending.filter((t) => diff(t.deadline) < 0).length;
  $("insight").textContent =
    (overdue
      ? T("目前有 {n} 項作業逾期，建議先確認是否能補交。",{n:overdue})
      : T("目前可以先依截止日期安排待完成作業。")) +
    (!osTimerEnabled() ? "" : ratio !== null
      ? ` 已有 ${estimated.length} 筆完整時間紀錄，實際／預估時間倍率約 ${ratio.toFixed(2)} 倍。`
      : " 完成作業並記錄實際時間後，這裡會顯示初步效率分析。");
  if (errors.length) {
    $("dataWarning").hidden = false;
    $("dataWarning").textContent = errors.join(" ");
  }
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
})();
