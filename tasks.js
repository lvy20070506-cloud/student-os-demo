const taskT=(key,vars)=>window.osTranslate(key,vars);


// 📦 讀取已儲存的作業資料
let tasks = [];
let tasksLoadSuccessful = false;

try {
  const savedTasks = JSON.parse(
    localStorage.getItem("studentTasks") || "[]"
  );

  if (!Array.isArray(savedTasks)) {
  throw new Error("作業資料格式錯誤");
}

  tasks = savedTasks;
  tasksLoadSuccessful = true;

} catch (error) {
  console.error("讀取作業資料失敗：", error);
  alert("作業資料讀取失敗，請先不要新增或刪除作業，以免覆蓋原有資料。");
}

// 🆔 替舊作業補上固定 ID
function migrateTaskIds() {

  // 資料讀取失敗時，禁止升級
  if (!tasksLoadSuccessful) {
    console.error("❌ 作業資料讀取失敗，停止 ID 升級");
    return false;
  }

  // 檢查每份作業的資料格式
  if (tasks.some(task =>
    !task ||
    typeof task !== "object" ||
    Array.isArray(task)
  )) {
    console.error("❌ 作業資料格式不正確，停止 ID 升級");
    return false;
  }

try {
  const usedIds = new Set();
  let needsUpdate = false;

  const upgradedTasks = tasks.map(task => {
    let id = task.id;

    // 沒有 ID、ID 無效或重複時，產生新 ID
    if (
      typeof id !== "string" ||
      id.trim() === "" ||
      usedIds.has(id)
    ) {
      do {
        id = crypto.randomUUID();
      } while (usedIds.has(id));

      needsUpdate = true;
    }

    usedIds.add(id);

    return {
      ...task,
      id: id
    };
  });

  // 原本就有有效 ID，不需要重複儲存
  if (!needsUpdate) {
    console.log("✅ 所有作業都已有固定 ID");
    return true;
  }

    localStorage.setItem(
      "studentTasks",
      JSON.stringify(upgradedTasks)
    );

    // 確認儲存成功後，才更新目前資料
    tasks = upgradedTasks;

    console.log("✅ 舊作業固定 ID 升級成功");
    return true;

  } catch (error) {
    console.error("❌ 固定 ID 升級失敗：", error);
    alert("作業 ID 升級失敗，請檢查 Console。");
    return false;
  }
}


// 🆔 啟動舊作業 ID 升級
const taskIdMigrationSuccessful = migrateTaskIds();
const taskInput = document.getElementById("taskInput");
// 取得課程選擇欄位
const courseInput = document.getElementById("courseInput");
const yearSelect = document.getElementById("yearSelect");
const monthSelect = document.getElementById("monthSelect");
const daySelect = document.getElementById("daySelect");
const estimatedTimeInput = document.getElementById("estimatedTime");

// 補零，例如 3 變成 03
function pad(number) {
  return String(number).padStart(2, "0");
}

// 建立下拉選項
function addOption(select, value) {
  let option = document.createElement("option");
  option.value = value;
  option.textContent = value;
  select.appendChild(option);
}

// 更新日期，避免出現 2 月 30 日
function updateDays() {
  let oldDay = daySelect.value;
  let year = Number(yearSelect.value);
  let month = Number(monthSelect.value);

  let totalDays = new Date(year, month, 0).getDate();

  daySelect.innerHTML = "";

  for (let d = 1; d <= totalDays; d++) {
    addOption(daySelect, pad(d));
  }

  if (Number(oldDay) <= totalDays && oldDay !== "") {
    daySelect.value = oldDay;
  }
}

// 初始化年月日
function initDate() {
  let today = new Date();
  let currentYear = today.getFullYear();

  for (let y = currentYear; y <= currentYear + 5; y++) {
    addOption(yearSelect, String(y));
  }

  for (let m = 1; m <= 12; m++) {
    addOption(monthSelect, pad(m));
  }

  yearSelect.value = String(currentYear);
  monthSelect.value = pad(today.getMonth() + 1);

  updateDays();
  daySelect.value = pad(today.getDate());
}

// 切換年月時，重新計算日期
yearSelect.addEventListener("change", updateDays);
monthSelect.addEventListener("change", updateDays);

initDate();

const addTaskBtn = document.getElementById("addTaskBtn");
const taskList = document.getElementById("taskList");


// 💾 統一安全儲存作業資料
async function saveTasks(updatedTasks = tasks) {
  if (!tasksLoadSuccessful || !taskIdMigrationSuccessful) return false;
  if (!Array.isArray(updatedTasks) || updatedTasks.some(t => !t || typeof t.id !== "string")) return false;
  try {
    await window.studentOSCloud.saveTasks(updatedTasks, tasks);
    localStorage.setItem("studentTasks", JSON.stringify(updatedTasks));
    return true;
  } catch (error) {
    console.error("作業雲端儲存失敗", error);
    alert("雲端儲存失敗，資料未更新：" + error.message);
    return false;
  }
}

// ✏️ 記錄目前正在編輯的作業 ID（所有函式共用）
let editingTaskId = null;

// ✏️ 使用固定 ID 編輯作業
function editTask(taskId) {
  if (!tasksLoadSuccessful || !taskIdMigrationSuccessful) {
    alert("作業資料讀取異常，無法編輯！");
    return;
  }

  const task = tasks.find(item => item.id === taskId);
  if (!task) {
    alert("找不到這份作業！");
    return;
  }

  editingTaskId = taskId;
  taskInput.value = task.name;
  courseInput.value = task.course || "";

  const courseSelect = document.getElementById("courseSelect");
  if (courseSelect) {
    const hasOption = [...courseSelect.options].some(
      option => option.value === task.course
    );
    courseSelect.value = hasOption ? task.course : "";
  }

  const [year, month, day] = task.deadline.split("-");
  if (![...yearSelect.options].some(option => option.value === year)) {
    addOption(yearSelect, year);
  }
  yearSelect.value = year;
  monthSelect.value = month;
  updateDays();
  daySelect.value = day;
  estimatedTimeInput.value = task.estimatedTime;

  addTaskBtn.dataset.osI18n="儲存作業修改";addTaskBtn.textContent=taskT("儲存作業修改");
  document.getElementById("cancelTaskEditBtn").hidden = false;
  taskInput.scrollIntoView({ behavior: "smooth", block: "center" });
}

// ✖ 取消編輯作業
function cancelTaskEdit() {
  editingTaskId = null;
  taskInput.value = "";
  courseInput.value = "";
  const courseSelect = document.getElementById("courseSelect");
  if (courseSelect) courseSelect.value = "";
  estimatedTimeInput.value = "";
  addTaskBtn.dataset.osI18n="新增作業";addTaskBtn.textContent=taskT("新增作業");
  document.getElementById("cancelTaskEditBtn").hidden = true;
}

// 綁定取消編輯按鈕（只綁定一次）
document.getElementById("cancelTaskEditBtn")
  .addEventListener("click", cancelTaskEdit);


// 📚 新增或編輯作業（固定 ID 版本）
async function addTask() {

  // 確認作業資料成功載入
  if (!tasksLoadSuccessful || !taskIdMigrationSuccessful) {
    alert("作業資料尚未成功載入或升級，無法修改！");
    return;
  }

  // 取得作業名稱與課程
  const taskName = taskInput.value.trim();
  const course = courseInput.value.trim() || document.getElementById("courseSelect")?.value?.trim() || "";

  // 取得截止日期
  const deadline =
    yearSelect.value + "-" +
    monthSelect.value + "-" +
    daySelect.value;

  // 取得預估完成時間
  const estimatedTime = osTimerEnabled() ? Number(estimatedTimeInput.value) : (tasks.find(t=>t.id===editingTaskId)?.estimatedTime || 1);

  // 驗證資料
  if (
    taskName === "" ||
    !yearSelect.value ||
    !monthSelect.value ||
    !daySelect.value ||
    (osTimerEnabled() && (estimatedTimeInput.value.trim() === "" ||
    !Number.isInteger(estimatedTime) ||
    estimatedTime <= 0))
  ) {
    alert("請輸入作業名稱、截止日期及有效的預估時間！");
    return;
  }

  if (course === "") {
    alert("請先選擇課程！");
    return;
  }

  // 判斷目前是否為編輯模式
  const isEditing = editingTaskId !== null;

  // 建立新的作業陣列，先不修改原始資料
  let updatedTasks;

  if (isEditing) {

    // 使用固定 ID 尋找作業
    const index = tasks.findIndex(
      task => task.id === editingTaskId
    );

    if (index === -1) {
      alert("找不到要編輯的作業！");
      return;
    }

    // 保留 ID、完成狀態、實際時間
    updatedTasks = tasks.map(task =>
      task.id === editingTaskId
        ? {
            ...task,
            name: taskName,
            course: course,
            deadline: deadline,
            estimatedTime: estimatedTime
          }
        : task
    );

  } else {

    // 新增作業並產生固定 ID
    const newTask = {
      id: crypto.randomUUID(),
      name: taskName,
      course: course,
      deadline: deadline,
      estimatedTime: estimatedTime,
      actualTime: null,
      completed: false
    };

    updatedTasks = [...tasks, newTask];
  }

  
// 💾 透過統一儲存函式保存作業
  const saved = await saveTasks(updatedTasks);

  // 儲存失敗就停止，不修改原本資料
  if (!saved) {
    console.error("❌ 新增或編輯作業失敗，原始資料未修改");
    return;
  }

  // 儲存成功後，才更新記憶體資料
  tasks = updatedTasks;


  // 清空表單
  taskInput.value = "";
  courseInput.value = "";

  const courseSelect = document.getElementById("courseSelect");
  if (courseSelect) {
    courseSelect.value = "";
  }

  estimatedTimeInput.value = "";

  // 恢復新增模式
  editingTaskId = null;
  addTaskBtn.dataset.osI18n="新增作業";addTaskBtn.textContent=taskT("新增作業");

  document.getElementById("cancelTaskEditBtn").hidden = true;

  // 更新畫面
  showTasks();

  alert(isEditing ? "作業修改成功！💜" : "作業新增成功！💜");
}

// 計算距離截止日期還有幾天
function getDaysLeft(deadline) {
  let today = new Date();
  today.setHours(0, 0, 0, 0);

  let endDate = new Date(deadline + "T00:00:00");

  let difference = endDate - today;

  return Math.round(difference / (1000 * 60 * 60 * 24));
}

// 判斷緊急程度
function getPriority(days) {
  if (days < 0) {
    return "⚫ "+taskT("已逾期");
  } else if (days <= 1) {
    return "🔴 "+taskT("緊急");
  } else if (days <= 3) {
    return "🟡 "+taskT("優先");
  } else {
    return "🟢 "+taskT("尚有時間");
  }
}

// 📚 作業課程篩選
const courseFilter = document.getElementById("courseFilter");

// 更新篩選選單
function updateCourseFilter() {
  if (!courseFilter) return;

  const previousValue = courseFilter.value;

  // 從現有作業取得課程名稱
  const courseNames = new Set();

  tasks.forEach(task => {
    const name = String(task.course || "").trim();

    if (name) {
      courseNames.add(name);
    }
  });

  courseFilter.innerHTML = "";

  // 全部課程
  const allOption = document.createElement("option");
  allOption.value = "all";
  allOption.dataset.osI18n="全部課程";allOption.textContent=taskT("全部課程");
  courseFilter.appendChild(allOption);

  // 未分類
  const uncategorizedOption = document.createElement("option");
  uncategorizedOption.value = "__uncategorized__";
  uncategorizedOption.dataset.osI18n="未分類";uncategorizedOption.textContent=taskT("未分類");
  courseFilter.appendChild(uncategorizedOption);

  // 各課程
  [...courseNames].sort((a, b) =>
    a.localeCompare(b, "zh-Hant")
  ).forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    courseFilter.appendChild(option);
  });

  // 保留使用者原本選擇的篩選條件
  const exists = [...courseFilter.options].some(
    option => option.value === previousValue
  );

  courseFilter.value = exists ? previousValue : "all";
}

// 切換課程時重新顯示作業
if (courseFilter) courseFilter.addEventListener("change", showTasks);

// 📊 統計各課程的作業完成率
function analyzeCourseProgress() {
  const progressList = document.getElementById("courseProgressList");

  if (!progressList) return;

  progressList.innerHTML = "";

  // 依照課程名稱分類
  const courseStats = {};

  tasks.forEach(task => {
    const courseName = String(task.course || "").trim() || "未分類";

    if (!courseStats[courseName]) {
      courseStats[courseName] = {
        total: 0,
        completed: 0
      };
    }

    courseStats[courseName].total++;

    if (task.completed === true) {
      courseStats[courseName].completed++;
    }
  });

  const courseNames = Object.keys(courseStats);

  if (courseNames.length === 0) {
    progressList.textContent = "目前還沒有作業可以統計！";
    return;
  }

  courseNames.sort((a, b) => a.localeCompare(b, "zh-Hant"));

  courseNames.forEach(courseName => {
    const stats = courseStats[courseName];

    const percentage = Math.round(
      (stats.completed / stats.total) * 100
    );

    // 課程卡片
    const card = document.createElement("div");
    card.className = "course-progress-card";

    // 課程名稱
    const title = document.createElement("h3");
    title.textContent = "📚 " + courseName;

    // 完成數量
    const detail = document.createElement("p");
    detail.textContent =
      taskT("已完成 {n} / 共 {total} 份作業",{n:stats.completed,total:stats.total});

    // 百分比
    const rate = document.createElement("p");
    rate.className = "progress-rate";
    rate.textContent = `${taskT("完成率")}：${percentage}%`;

    // 進度條外框
    const progressBar = document.createElement("div");
    progressBar.className = "progress-bar";

    // 進度條填滿部分
    const progressFill = document.createElement("div");
    progressFill.className = "progress-fill";
    progressFill.style.width = percentage + "%";

    progressBar.appendChild(progressFill);
    card.append(title, detail, rate, progressBar);
    progressList.appendChild(card);
  });
}

// 🎯 計算作業優先分數
function calculateTaskPriority(task) {
  if (task.completed === true) {
    return -1;
  }

  const days = getDaysLeft(task.deadline);
  const minutes = osTimerEnabled() ? Number(task.estimatedTime) || 0 : 0;

  let score = 0;

  // 截止日期越近，分數越高
  if (days < 0) {
    score += 100;
  } else if (days === 0) {
    score += 90;
  } else if (days <= 2) {
    score += 70;
  } else if (days <= 7) {
    score += 40;
  } else {
    score += 10;
  }

  // 耗時較長的作業，提醒提早準備
  if (minutes >= 180) {
    score += 20;
  } else if (minutes >= 60) {
    score += 10;
  }

  return score;
}

// 🎯 顯示智慧作業推薦
function showTaskRecommendation() {
  const container = document.getElementById("taskRecommendation");

  if (!container) return;

  container.innerHTML = "";

  // 保留原始索引，不修改 tasks 陣列
  const pendingTasks = tasks
    .map((task, index) => ({ task, index }))
    .filter(item => item.task.completed !== true)
    .sort((a, b) => {
      const scoreDifference =
        calculateTaskPriority(b.task) -
        calculateTaskPriority(a.task);

      if (scoreDifference !== 0) return scoreDifference;

      // 分數相同時，截止日期較近的排前面
      return a.task.deadline.localeCompare(b.task.deadline);
    });

  if (pendingTasks.length === 0) {
    container.textContent = "🎉 目前沒有待完成的作業！";
    return;
  }

  // 只推薦最優先的一份作業
  const recommended = pendingTasks[0].task;
  const days = getDaysLeft(recommended.deadline);

  const card = document.createElement("div");
  card.className = "recommendation-card";

  const title = document.createElement("h3");
  title.textContent = "📚 " + recommended.name;

  const course = document.createElement("p");
  course.textContent =
    taskT("所屬課程")+": "+(recommended.course || taskT("未分類"));

  const time = document.createElement("p");
  time.textContent =
    taskT("預估完成時間")+"："+recommended.estimatedTime+" "+taskT("分鐘");

  const reason = document.createElement("p");
  reason.className = "recommendation-reason";

  if (days < 0) {
    reason.textContent =
      '⚠️ '+taskT('逾期 {n} 天',{n:Math.abs(days)})+' · '+taskT('目前有 {n} 項作業逾期，建議先確認是否能補交。',{n:1});
  } else if (days === 0) {
    reason.textContent =
      '🚨 '+taskT('今天截止')+' · '+taskT('優先');
  } else if (days <= 2) {
    reason.textContent =
      '⏰ '+taskT('剩餘 {n} 天',{n:days})+' · '+taskT('優先');
  } else if (osTimerEnabled() && Number(recommended.estimatedTime) >= 180) {
    reason.textContent =
      '📖 '+taskT('目前可以先依截止日期安排待完成作業。');
  } else {
    reason.textContent =
      '💜 '+taskT('目前可以先依截止日期安排待完成作業。');
  }

  card.append(title, course); if(osTimerEnabled())card.append(time); card.append(reason);
  container.appendChild(card);
}

// 顯示所有作業
function showTasks() {
  updateCourseFilter();

  taskList.innerHTML = "";

  const selectedCourse = courseFilter ? courseFilter.value : "all";

  for (let i = 0; i < tasks.length; i++) {
    const taskCourse = String(tasks[i].course || "").trim();

    // 全部課程：顯示所有作業
    if (selectedCourse === "all") {
      // 不跳過任何作業
    } else if (selectedCourse === "__uncategorized__") {
      // 未分類：只顯示沒有課程名稱的作業
      if (taskCourse !== "") continue;
    } else {
      // 指定課程：只顯示符合的作業
      if (taskCourse !== selectedCourse) continue;
    }
    let task = tasks[i];
    let days = getDaysLeft(task.deadline);

    let li = document.createElement("li");

    let taskInfo = document.createElement("div");
    // 顯示作業基本資訊
    // 建立作業資訊
    taskInfo.className = "task-info";

    // 顯示作業基本資訊與所屬課程
    taskInfo.innerHTML = `
      <h3>📚 ${escapeHTML(task.name)}</h3>

      <p>📖 ${escapeHTML(taskT("所屬課程"))}：${escapeHTML(task.course || taskT("未分類"))}</p>

      <p>📅 ${escapeHTML(taskT("截止日期"))}：${task.deadline.replaceAll("-", "/")}</p>

      <p data-timer-only>⏱️ ${escapeHTML(taskT("預估時間"))}：${task.estimatedTime ?? escapeHTML(taskT("未設定"))} ${escapeHTML(taskT("分鐘"))}</p>
    `;

    // 判斷完成狀態
    if (task.completed === true) {

      taskInfo.innerHTML += `
        <p>✅ ${escapeHTML(taskT("已完成"))}${osTimerEnabled() && task.actualTime != null ? `｜${escapeHTML(taskT("實際時間"))}：${task.actualTime} ${escapeHTML(taskT("分鐘"))}` : ""}</p>
      `;

    } else {

      
      let deadlineText = "";

      // 判斷作業是否逾期
      if (days < 0) {
        deadlineText = "❌ "+taskT("未完成")+"｜"+taskT("逾期 {n} 天",{n:Math.abs(days)});
      } else if (days === 0) {
        deadlineText = "⏰ "+taskT("今天截止");
      } else {
        deadlineText = "⏳ "+taskT("剩餘 {n} 天",{n:days});
      }

      // 顯示作業狀態與緊急程度
      taskInfo.innerHTML += `
        <p>${deadlineText}｜${escapeHTML(taskT(getPriority(days)))}</p>
      `;

    }

    // ✏️ 建立編輯按鈕
    let editBtn = document.createElement("button");

    editBtn.textContent = "✏️ "+taskT("編輯");
    editBtn.className = "edit-task-btn";

    // 點擊後進入編輯模式
    editBtn.addEventListener("click", function() {
      editTask(task.id);
    });

    // 建立完成按鈕
    let completeBtn = document.createElement("button");

    completeBtn.className = "os-complete-btn";
    completeBtn.textContent = "✅ "+taskT("完成");

    // 已完成的作業不需要再次點擊
    completeBtn.disabled = task.completed === true;

    // 點擊完成按鈕
    completeBtn.addEventListener("click", function() {
      completeTask(task.id);
    });
    let deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "🗑️ "+taskT("刪除");

    deleteBtn.addEventListener("click", function() {
      deleteTask(task.id);
    });

    // 建立按鈕容器
    let buttonGroup = document.createElement("div");
    buttonGroup.className = "task-buttons";

    // 將完成、刪除按鈕放進容器
    buttonGroup.appendChild(editBtn);
    buttonGroup.appendChild(completeBtn);
    buttonGroup.appendChild(deleteBtn);

    // 將作業資訊和按鈕放進卡片
    li.appendChild(taskInfo);
    li.appendChild(buttonGroup);

    taskList.appendChild(li);
  }
    analyzeEfficiency();

    // 更新各課程完成率
    analyzeCourseProgress();
    showTaskRecommendation();
}
// 將使用者輸入的文字安全地顯示在 HTML 中
function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, function(char) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[char];
  });
}
// 📊 個人化學習效率分析
function analyzeEfficiency() {

  // 1. 找出已完成且時間資料有效的作業
  let completedTasks = tasks.filter(function(task) {
    return task.completed === true &&
           Number(task.estimatedTime) > 0 &&
           Number(task.actualTime) > 0;
  });

  // 2. 建立時間統計變數
  let totalEstimated = 0;
  let totalActual = 0;

  // 3. 加總所有已完成作業的時間
  for (let task of completedTasks) {
    totalEstimated += Number(task.estimatedTime);
    totalActual += Number(task.actualTime);
  }

  // 4. 顯示完成作業數量
  document.getElementById("completedCount").textContent =
    "已完成作業：" +
    tasks.filter(task => task.completed === true).length +
    " 份";

  // 5. 顯示總預估時間
  document.getElementById("totalEstimated").textContent =
    "總預估時間：" + totalEstimated + " 分鐘";

  // 6. 顯示總實際時間
  document.getElementById("totalActual").textContent =
    "總實際時間：" + totalActual + " 分鐘";

  // 7. 如果沒有完成紀錄
  if (completedTasks.length === 0) {

    document.getElementById("efficiencyRate").textContent =
      "個人時間係數：尚無資料";

    document.getElementById("efficiencyAdvice").textContent =
      "完成作業後，這裡會出現時間建議！";

    return;
  }

  // 8. 計算個人時間係數
  let rate = totalActual / totalEstimated;

  document.getElementById("efficiencyRate").textContent =
    "個人時間係數：" + rate.toFixed(2);

  // 9. 根據時間係數提供建議
  let advice = "";

  if (rate > 1.2) {

    advice = "💡 你的作業通常比預估花更多時間，建議下次多預留一些時間。";

  } else if (rate >= 0.8) {

    advice = "🌷 你的時間預估相當接近實際情況，繼續保持！";

  } else {

    advice = "✨ 你通常能比預估更快完成作業，可以逐步調整預估時間。";

  }

  // 10. 顯示學習建議
  document.getElementById("efficiencyAdvice").textContent = advice;

}


// 🗑️ 使用固定 ID 刪除作業
async function deleteTask(taskId) {

  // 確認作業資料成功載入
  if (!tasksLoadSuccessful) {
    alert("作業資料讀取失敗，無法刪除！");
    return;
  }

  // 透過固定 ID 尋找作業
  const index = tasks.findIndex(task => task.id === taskId);

  if (index === -1) {
    alert("找不到這份作業！");
    return;
  }

  // 刪除前再次確認
  const confirmed = confirm(
    `確定要刪除「${tasks[index].name}」嗎？`
  );

  if (!confirmed) {
    return;
  }

  // 先建立刪除後的新陣列
  const updatedTasks = tasks.filter(task => task.id !== taskId);

  
// 💾 使用統一的安全儲存函式
const saved = await saveTasks(updatedTasks);

// 儲存失敗，不刪除原本的作業
if (!saved) {
  console.error("❌ 刪除作業失敗，原始資料未修改");
  return;
}

// 儲存成功後，才更新資料
tasks = updatedTasks;

// 如果刪除的是正在編輯的作業，自動取消編輯
if (editingTaskId === taskId) {
  cancelTaskEdit();
}

// 更新畫面
showTasks();

}


// ✅ 安全完成作業（固定 ID + 儲存失敗回復）
async function completeTask(taskId) {

  // 確認資料安全載入
  if (!tasksLoadSuccessful || !taskIdMigrationSuccessful) {
    alert("作業資料載入異常，無法修改！");
    return;
  }

  // 透過固定 ID 尋找作業
  const index = tasks.findIndex(task => task.id === taskId);

  if (index === -1) {
    alert("找不到這份作業！");
    return;
  }

  // 避免重複完成
  if (tasks[index].completed) {
    alert("這份作業已經完成！");
    return;
  }

  // 輸入實際完成時間
  const input = osTimerEnabled() ? prompt("這份作業實際花了多少分鐘？") : null;

  if (osTimerEnabled() && input === null) {
    return;
  }

  const actualTime = osTimerEnabled() ? Number(input) : tasks[index].actualTime ?? null;

  if (
    osTimerEnabled() && (input.trim() === "" ||
    !Number.isInteger(actualTime) ||
    actualTime <= 0)
  ) {
    alert("請輸入大於 0 的整數分鐘！");
    return;
  }

  // 先建立新資料，儲存成功前不修改原本 tasks
  const updatedTasks = tasks.map(task =>
    task.id === taskId
      ? { ...task, completed: true, actualTime: actualTime }
      : task
  );

  if (!await saveTasks(updatedTasks)) {
    console.error("❌ 完成作業失敗，原始資料未修改");
    return;
  }

  tasks = updatedTasks;

  // 儲存成功才更新畫面
  showTasks();

  console.log("✅ 作業完成狀態已安全儲存");
}



addTaskBtn.addEventListener("click", addTask);
if (tasksLoadSuccessful && taskIdMigrationSuccessful) {
  showTasks();
} else {
  console.error("❌ 作業資料未安全載入，停止顯示與操作，請檢查備份。");
}
// 課表課程選單：可選擇，也可手動輸入課程名稱。
(() => {
  const select = document.getElementById("courseSelect");
  if (!select) return;
  for (const course of window.studentOSCloud.courses) {
    const opt = document.createElement("option");
    opt.value = course.name;
    opt.textContent = course.name;
    select.appendChild(opt);
  }
  select.addEventListener("change", () => { if (select.value) courseInput.value = select.value; });
})();
