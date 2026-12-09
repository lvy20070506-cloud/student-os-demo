
// 儲存所有課程
const courseStorageKey = "studentCourses";

let courses = [];
let canSaveCourses = true;

// 讀取已儲存的課程
try {
  const saved = JSON.parse(
    localStorage.getItem(courseStorageKey) || "[]"
  );

  if (!Array.isArray(saved)) {
    throw new Error("課程資料格式錯誤");
  }

  courses = saved;
} catch (error) {
  canSaveCourses = false;
  console.error("讀取課程失敗：", error);
  alert("課程資料讀取失敗，為避免覆蓋原資料，已停用課程新增與刪除。");
}

// 儲存課程
async function saveCourses() {
  if (!canSaveCourses) return false;
  try {
    await window.studentOSCloud.saveCourses(courses.map(c => ({ ...c })), window.studentOSCloud.courses);
    localStorage.setItem(courseStorageKey, JSON.stringify(courses));
    return true;
  } catch (error) {
    console.error("課程雲端儲存失敗：", error);
    alert("課程雲端儲存失敗：" + error.message);
    return false;
  }
}
const periodList = document.getElementById("periodList");
const addPeriodBtn = document.getElementById("addPeriodBtn");
const savePeriodsBtn = document.getElementById("savePeriodsBtn");

const storageKey = window.studentOSCloud.key("studentPeriods");

// 預設節次，使用者之後可以自由修改
const defaultPeriods = [
  { start: "08:10", end: "09:00" },
  { start: "09:10", end: "10:00" },
  { start: "10:10", end: "11:00" },
  { start: "11:10", end: "12:00" }
];

let periods = defaultPeriods.map(p => ({ ...p }));
let canSave = true;

// 讀取之前儲存的節次
function loadPeriods() {
  try {
    const saved = localStorage.getItem(storageKey);

    if (saved !== null) {
      const parsed = JSON.parse(saved);

      if (!Array.isArray(parsed)) {
        throw new Error("儲存格式不正確");
      }

      if (!parsed.every(p =>
        p && typeof p.start === "string" &&
        typeof p.end === "string"
      )) {
        throw new Error("節次資料不完整");
      }

      periods = parsed;
    }
  } catch (error) {
    canSave = false;
    console.error("讀取節次失敗：", error);
    alert("讀取設定失敗，為避免覆蓋原資料，已停用儲存。");
  }

  renderPeriods();
}

// 顯示節次設定
function renderPeriods() {
  periodList.innerHTML = "";

  periods.forEach((period, index) => {
    const row = document.createElement("div");
    row.className = "period-row";

    const label = document.createElement("span");
    label.textContent = window.osTranslate('第 {n} 節',{n:index+1});

    const startInput = document.createElement("input");
    startInput.type = "time";
    startInput.value = period.start;

    const endInput = document.createElement("input");
    endInput.type = "time";
    endInput.value = period.end;

    startInput.addEventListener("change", () => {
      periods[index].start = startInput.value;
    });

    endInput.addEventListener("change", () => {
      periods[index].end = endInput.value;
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "刪除";
    deleteBtn.className = "delete-btn";

    deleteBtn.addEventListener("click", async () => {
      periods.splice(index, 1);
      renderPeriods();
    });

    row.append(label, startInput, endInput, deleteBtn);
    periodList.appendChild(row);
  });
}

// 更新新增課程的節次選單
function updateCoursePeriodOptions() {
  const startSelect = document.getElementById("courseStart");
  const endSelect = document.getElementById("courseEnd");

  if (!startSelect || !endSelect) return;

  startSelect.innerHTML =
    '<option value="" data-os-i18n="請選擇開始節次">請選擇開始節次</option>';

  endSelect.innerHTML =
    '<option value="" data-os-i18n="請選擇結束節次">請選擇結束節次</option>';

  periods.forEach((period, index) => {
    const value = index + 1;

    const startOption = document.createElement("option");
    startOption.value = value;
    startOption.dataset.osI18n = "第 {n} 節";
    startOption.dataset.osNumber = String(value);
    startOption.textContent = (window.osTranslate?.("第 {n} 節") || "第 {n} 節").replace("{n}", value);

    const endOption = document.createElement("option");
    endOption.value = value;
    endOption.dataset.osI18n = "第 {n} 節";
    endOption.dataset.osNumber = String(value);
    endOption.textContent = (window.osTranslate?.("第 {n} 節") || "第 {n} 節").replace("{n}", value);

    startSelect.appendChild(startOption);
    endSelect.appendChild(endOption);
  });
}

// 新增一節課
addPeriodBtn.addEventListener("click", () => {
  periods.push({ start: "", end: "" });
  renderPeriods();
  updateCoursePeriodOptions();
});

// 儲存設定
savePeriodsBtn.addEventListener("click", () => {
  if (!canSave) {
    alert("原有資料讀取失敗，請先備份或修復資料。");
    return;
  }

  for (const period of periods) {
    if (!period.start || !period.end ||
        period.start >= period.end) {
      alert("請確認每節課都有正確的開始及結束時間！");
      return;
    }
  }

  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify(periods)
    );
    alert("課表時間設定已儲存！💜");
    renderWeeklySchedule();
  } catch (error) {
    console.error("儲存失敗：", error);
    alert("儲存失敗，請檢查瀏覽器儲存空間。");
  }
});


function renderWeeklySchedule() {
  updateCoursePeriodOptions();

  const weeklySchedule =
    document.getElementById("weeklySchedule");

  if (!weeklySchedule) return;

  weeklySchedule.innerHTML = "";

  const days = [
    "星期一", "星期二", "星期三",
    "星期四", "星期五", "星期六", "星期日"
  ];

  const table = document.createElement("table");
  table.className = "weekly-table";

  // 建立星期標題
  const thead = document.createElement("thead");
  const headerRow = document.createElement("tr");

  const periodHeader = document.createElement("th");
  periodHeader.textContent = window.osTranslate("節次");
  headerRow.appendChild(periodHeader);

  days.forEach(day => {
    const th = document.createElement("th");
    th.textContent = window.osTranslate(day);
    headerRow.appendChild(th);
  });

  thead.appendChild(headerRow);
  table.appendChild(thead);

  // 建立課表內容
  const tbody = document.createElement("tbody");

  periods.forEach((period, index) => {
    const currentPeriod = index + 1;
    const row = document.createElement("tr");

    // 顯示節次與時間
    const timeCell = document.createElement("th");
    timeCell.textContent = window.osTranslate("第 {n} 節", {n:currentPeriod});

    const timeText = document.createElement("small");
    timeText.textContent =
      `${period.start}～${period.end}`;

    timeCell.appendChild(document.createElement("br"));
    timeCell.appendChild(timeText);
    row.appendChild(timeCell);

    // 星期一至星期日
    days.forEach((day, dayIndex) => {
      const dayNumber = dayIndex + 1;

      // 找出對應時段的課程
      const course = courses.find(c =>
        Number(c.day) === dayNumber &&
        Number(c.start) <= currentPeriod &&
        Number(c.end) >= currentPeriod
      );

      // 已合併的節次，不再建立重複格子
      if (course && Number(course.start) < currentPeriod) {
        return;
      }

      const cell = document.createElement("td");

      if (course) {
        cell.className = "course-cell";

        // 自動計算連堂節數
        const span =
          Number(course.end) - Number(course.start) + 1;

        cell.rowSpan = span;

        // 設定課程顏色
        cell.style.backgroundColor = course.colorMode === "theme" ? "var(--os-primary)" : course.color;
        cell.style.color = course.colorMode === "theme" ? "#ffffff" : (window.osColorInk?.(course.color) || "#30264b");

        // 建立課程資訊容器
        const content = document.createElement("div");
        content.className = "course-content";
        content.style.color = cell.style.color;

        const name = document.createElement("strong");
        name.textContent = course.name;
        content.appendChild(name);

        if (course.room) {
          const room = document.createElement("div");
          room.textContent = course.room;
          content.appendChild(room);
        }

        if (course.teacher) {
          const teacher = document.createElement("div");
          teacher.textContent = course.teacher;
          content.appendChild(teacher);
        }

        const date = document.getElementById('leaveViewDate')?.value;
        const r = window.osLeave?.rows().find(x=>x.leave_date===date);
        if(r && (new Date(date+'T12:00:00').getDay()||7)===dayNumber){const missed=Array.from({length:span},(_,i)=>currentPeriod+i).filter(p=>r.all_day||r.periods.includes(p));if(missed.length){const mark=document.createElement('small');mark.className='leave-mark';mark.textContent=window.osTranslate('請假')+': '+window.osTranslate('第 {n} 節',{n:missed.join(', ')});content.append(mark)}}
        cell.appendChild(content);
      } else {
        cell.className = "empty-cell";
      }

      cell.tabIndex = 0;
      cell.setAttribute("role", "button");
      cell.setAttribute("aria-label", `${window.osTranslate(day)} ${window.osTranslate("第 {n} 節",{n:currentPeriod})} ${course ? window.osTranslate("編輯") + " " + course.name : window.osTranslate("新增課程")}`);
      const open = () => openQuickCourse(dayNumber, currentPeriod, course);
      cell.addEventListener("click", open);
      cell.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); }
      });
      row.appendChild(cell);
    });

    tbody.appendChild(row);
  });

  table.appendChild(tbody);
  weeklySchedule.appendChild(table);
}

// null 代表新增模式；有 ID 代表編輯模式
let editingCourseId = null;

async function addCourse() {
  if (courseBusy) return;
  courseBusy = true;
  setQuickBusy(true);
  try { await persistCourseForm(); } finally { courseBusy = false; setQuickBusy(false); }
}

async function persistCourseForm() {
  const name = document.getElementById("courseName").value.trim();
  const day = document.getElementById("courseDay").value;
  const start = Number(document.getElementById("courseStart").value);
  const end = Number(document.getElementById("courseEnd").value);
  const room = document.getElementById("courseRoom").value.trim();
  const teacher = document.getElementById("courseTeacher").value.trim();
  const color = document.getElementById("courseColor").value;

  // 檢查必填資料
  if (!name || !day || !start || !end) {
    alert("請填寫課程名稱、星期及上課節次！");
    return;
  }

  if (start > end || end > periods.length) {
    alert("請確認開始與結束節次是否正確！");
    return;
  }

  // 編輯時，排除正在修改的那門課，避免誤判衝堂
  const conflict = courses.some(course => {
    return course.id !== editingCourseId &&
      String(course.day) === String(day) &&
      start <= Number(course.end) &&
      end >= Number(course.start);
  });

  if (conflict) {
    alert("這個時段已有其他課程，請確認是否衝堂！");
    return;
  }

  const courseData = {
    name,
    day,
    start,
    end,
    room,
    teacher,
    color,
    colorMode: document.getElementById("courseColorMode").value
  };

  const isEditing = editingCourseId !== null;

  if (isEditing) {
    // 編輯既有課程
    const index = courses.findIndex(
      course => course.id === editingCourseId
    );

    if (index === -1) {
      alert("找不到要編輯的課程！");
      return;
    }

    const oldCourse = courses[index];

    courses[index] = {
      ...oldCourse,
      ...courseData
    };

    // 儲存失敗時還原
    if (!await saveCourses()) {
      courses[index] = oldCourse;
      return;
    }

  } else {
    // 新增課程
    const newCourse = {
      id: crypto.randomUUID(),
      ...courseData
    };

    courses.push(newCourse);

    if (!await saveCourses()) {
      courses.pop();
      return;
    }
  }

  // 更新課表和課程清單
  renderWeeklySchedule();
  renderCourseList();

  // 清空表單
  document.getElementById("courseName").value = "";
  document.getElementById("courseDay").value = "";
  document.getElementById("courseStart").value = "";
  document.getElementById("courseEnd").value = "";
  document.getElementById("courseRoom").value = "";
  document.getElementById("courseTeacher").value = "";
  document.getElementById("courseColor").value = "#b5a5ef";
  setCourseColorMode("theme");

  // 恢復新增模式
  editingCourseId = null;
  setCourseText("addCourseBtn", "新增課程");
  
  document.getElementById("cancelEditBtn").hidden = true;
  
  if (quickDialog.open) quickDialog.close();
  alert(isEditing ? "課程修改成功！💜" : "課程新增成功！💜");
}
// 編輯課程：將原本的資料帶回表單
function editCourse(courseId, scroll = true) {
  const course = courses.find(c => c.id === courseId);

  if (!course) return;

  editingCourseId = courseId;

  document.getElementById("courseName").value = course.name;
  document.getElementById("courseDay").value = course.day;

  updateCoursePeriodOptions();

  document.getElementById("courseStart").value = course.start;
  document.getElementById("courseEnd").value = course.end;
  document.getElementById("courseRoom").value = course.room || "";
  document.getElementById("courseTeacher").value = course.teacher || "";
  document.getElementById("courseColor").value =
    course.color || "#b5a5ef";
  setCourseColorMode(course.colorMode === "theme" ? "theme" : "custom");

  setCourseText("addCourseBtn", "儲存課程修改");
  document.getElementById("cancelEditBtn").hidden = false;

  if (scroll) document.getElementById("courseName").scrollIntoView({
    behavior: "smooth",
    block: "center"
  });
}

// 取消編輯課程
function cancelEditCourse() {
  editingCourseId = null;

  // 清空課程表單
  document.getElementById("courseName").value = "";
  document.getElementById("courseDay").value = "";
  document.getElementById("courseStart").value = "";
  document.getElementById("courseEnd").value = "";
  document.getElementById("courseRoom").value = "";
  document.getElementById("courseTeacher").value = "";
  document.getElementById("courseColor").value = "#b5a5ef";
  setCourseColorMode("theme");

  // 恢復新增模式
  setCourseText("addCourseBtn", "新增課程");

  document.getElementById("cancelEditBtn").hidden = true;
}

// 綁定取消編輯按鈕
document.getElementById("cancelEditBtn")
  .addEventListener("click", () => {
    if (courseBusy) return;
    if (quickDialog.open) quickDialog.close();
    else cancelEditCourse();
  });

document.getElementById("addCourseBtn")
  .addEventListener("click", addCourse);

loadPeriods();
renderWeeklySchedule();

// 顯示已新增的課程清單
function renderCourseList() {
  const courseList = document.getElementById("courseList");

  if (!courseList) return;

  courseList.innerHTML = "";

  if (courses.length === 0) {
    courseList.textContent = window.osTranslate("目前還沒有新增課程！");
    return;
  }

  const days = [
    "星期一", "星期二", "星期三",
    "星期四", "星期五", "星期六", "星期日"
  ];

  courses.forEach(course => {
    const card = document.createElement("div");
    card.className = "course-list-card";

    const info = document.createElement("div");

    const name = document.createElement("h3");
    name.textContent = "📚 " + course.name;

    const detail = document.createElement("p");
    detail.textContent =
      `${window.osTranslate(days[Number(course.day) - 1] || "未設定")}｜` +
      window.osTranslate("第 {n} 節",{n: `${course.start}–${course.end}`});

    const room = document.createElement("p");
    room.textContent = "🏫 " + window.osTranslate("上課教室") + ": " + (course.room || window.osTranslate("未設定"));

    const teacher = document.createElement("p");
    teacher.textContent = "👩‍🏫 " + window.osTranslate("授課老師") + ": " + (course.teacher || window.osTranslate("未設定"));

    info.append(name, detail, room, teacher);
    // 編輯按鈕
    const editBtn = document.createElement("button");
    editBtn.textContent = "✏️ " + window.osTranslate("編輯");
    editBtn.className = "edit-btn";

    editBtn.addEventListener("click", () => {
      editCourse(course.id);
    });

    const deleteBtn = document.createElement("button");
    deleteBtn.textContent = "🗑️ " + window.osTranslate("刪除");
    deleteBtn.className = "delete-btn";

    deleteBtn.addEventListener("click", async () => {
      await removeCourse(course.id);
    });

    const buttonGroup = document.createElement("div");
    buttonGroup.className = "course-actions";

    buttonGroup.append(editBtn, deleteBtn);
    card.append(info, buttonGroup);
    courseList.appendChild(card);
  });
}

renderCourseList();

// 互動課表：共用原有表單與驗證，不建立第二套資料。
const quickDialog = document.getElementById("quickCourseDialog");
const quickForm = document.querySelector(".course-form");
const formHome = document.createComment("course-form-home");
quickForm.before(formHome);
const quickDelete = document.getElementById("quickDelete");
let courseBusy = false;
function setQuickBusy(busy) {
  for (const el of [document.getElementById("addCourseBtn"), document.getElementById("cancelEditBtn"), document.getElementById("quickClose"), quickDelete]) el.disabled = busy;
}
function setCourseText(id, key) {
  const el = document.getElementById(id);
  el.dataset.osI18n = key;
  el.textContent = window.osTranslate?.(key) || key;
}
function openQuickCourse(day, period, course) {
  if (courseBusy || quickDialog.open) return;
  cancelEditCourse();
  updateCoursePeriodOptions();
  if (course) editCourse(course.id, false);
  else {
    document.getElementById("courseDay").value = String(day);
    document.getElementById("courseStart").value = String(period);
    document.getElementById("courseEnd").value = String(period);
  }
  setCourseText("quickCourseTitle", course ? "編輯課程" : "新增課程");
  const hint = document.getElementById("quickCourseHint");
  hint.dataset.osCourseHint = `星期${"一二三四五六日"[day-1]}`;
  hint.dataset.osNumber = String(period);
  hint.textContent = `${hint.dataset.osCourseHint}・第 ${period} 節（可調整開始與結束節次）`;
  document.getElementById("quickCourseBody").append(quickForm);
  document.getElementById("cancelEditBtn").hidden = false;
  quickDelete.hidden = !course;
  quickDialog.showModal();
  document.getElementById("courseName").focus();
}
quickDialog.addEventListener("close", () => {
  formHome.after(quickForm);
  cancelEditCourse();
});
quickDialog.addEventListener("cancel", event => { if (courseBusy) event.preventDefault(); });
document.getElementById("quickClose").addEventListener("click", () => { if (!courseBusy) quickDialog.close(); });
quickDelete.addEventListener("click", () => removeCourse(editingCourseId));
async function removeCourse(id) {
  if (courseBusy) return;
  const index = courses.findIndex(c => c.id === id);
  if (index === -1 || !confirm(`確定要刪除「${courses[index].name}」嗎？`)) return;
  courseBusy = true;
  setQuickBusy(true);
  try {
    const removed = courses.splice(index, 1)[0];
    if (!await saveCourses()) { courses.splice(index, 0, removed); return; }
    if (quickDialog.open) quickDialog.close();
    else if (editingCourseId === id) cancelEditCourse();
    renderWeeklySchedule();
    renderCourseList();
  } finally { courseBusy = false; setQuickBusy(false); }
}

const leaveView=document.getElementById('leaveViewDate');if(leaveView){const n=new Date();leaveView.value=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,'0')}-${String(n.getDate()).padStart(2,'0')}`;leaveView.addEventListener('change',renderWeeklySchedule);window.addEventListener('os-leave-change',renderWeeklySchedule);renderWeeklySchedule()}

// Import preview: only confirmed, validated new courses are saved.
(()=>{
const $=id=>document.getElementById(id), file=$('importFile'), topStatus=$('importStatus'), bottomStatus=$('importCommitStatus'), status={set textContent(value){topStatus.textContent=value;bottomStatus.textContent=value;}}, table=$('importPreview'), body=table.tBodies[0], text=$('importText');
let busy=false;const libs=new Map();
function load(url){if(!libs.has(url))libs.set(url,new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=url;s.onload=resolve;s.onerror=()=>{libs.delete(url);s.remove();reject(new Error('辨識套件載入失敗'))};document.head.append(s)}));return libs.get(url)}
function csv(source){const rows=[];let row=[],v='',quoted=false;source=source.replace(/^\uFEFF/,'');for(let i=0;i<source.length;i++){const c=source[i];if(c==='"'){if(quoted&&source[i+1]==='"'){v+='"';i++}else quoted=!quoted}else if(!quoted&&(c===','||c==='\t'||c==='，')){row.push(v);v=''}else if(!quoted&&(c==='\n'||c==='\r')){if(c==='\r'&&source[i+1]==='\n')i++;row.push(v);rows.push(row);row=[];v=''}else v+=c}if(quoted)throw Error('引號未關閉');row.push(v);rows.push(row);return rows.filter(r=>r.some(x=>String(x).trim()))}
function day(v){const s=String(v??'').trim().replace(/^(星期|週|周)/,'');return ({一:1,二:2,三:3,四:4,五:5,六:6,日:7,天:7,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6,sun:7})[s.toLowerCase()]||s}
function add(r=[]){const tr=body.insertRow();for(let i=0;i<6;i++){const input=document.createElement('input');input.type=i>=1&&i<=3?'number':'text';input.value=r[i]??'';input.setAttribute('aria-label',table.tHead.rows[0].cells[i].textContent);input.style.minWidth=i>=1&&i<=3?'65px':'120px';tr.insertCell().append(input)}const b=document.createElement('button');b.type='button';b.textContent='移除';b.onclick=()=>{tr.remove();$('importCommit').disabled=!body.rows.length};tr.insertCell().append(b);table.hidden=false;$('importCommit').disabled=false}
function preview(rows){body.replaceChildren();$('importCommit').disabled=true;const clean=rows.filter(r=>r.some(x=>String(x??'').trim()));if(clean.length&&/課程名稱|科目|course|name/i.test(String(clean[0][0])))clean.shift();for(const r of clean.slice(0,200)){if(r.length>=4)add([r[0],day(r[1]),String(r[2]).replace(/第|節/g,'').trim(),String(r[3]).replace(/第|節/g,'').trim(),r[4],r[5]])}if(!body.rows.length)add();status.textContent='請確認每列資料，並修正無法辨識的欄位。最多預覽 200 列。'}
async function ocr(image){await load('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');const worker=await Tesseract.createWorker('chi_tra+eng');try{return (await worker.recognize(image)).data.text}finally{await worker.terminate()}}
$('importRead').disabled=false;$('importAdd').disabled=false;$('importAdd').onclick=()=>add();$('importParse').onclick=()=>{try{preview(csv(text.value))}catch(e){status.textContent=e.message}};
$('importTemplate').onclick=()=>{const u=URL.createObjectURL(new Blob(['\uFEFF課程名稱,星期,開始節次,結束節次,教室,老師\n程式設計,3,1,2,B210,\n'],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download='student-os-timetable.csv';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
$('importRead').onclick=async()=>{if(busy)return;const f=file.files[0];if(!f){status.textContent='請先選擇檔案';return}if(f.size>20*1024*1024){status.textContent='檔案上限 20 MB';return}busy=true;$('importRead').disabled=true;$('importCommit').disabled=true;body.replaceChildren();table.hidden=true;$('importTextArea').hidden=true;$('importPeriods').hidden=true;$('importUsePeriods').checked=false;status.textContent='正在辨識，請稍候…';try{const ext=f.name.split('.').pop().toLowerCase();if(ext==='csv'){preview(csv(await f.text()))}else if(['xlsx','xls'].includes(ext)){await load('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js');const w=XLSX.read(await f.arrayBuffer());preview(XLSX.utils.sheet_to_json(w.Sheets[w.SheetNames[0]],{header:1,defval:''}))}else{let result='';if(ext==='pdf'){await load('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';const pdf=await pdfjsLib.getDocument({data:await f.arrayBuffer()}).promise;try{for(let i=1;i<=Math.min(pdf.numPages,5);i++){const page=await pdf.getPage(i),content=await page.getTextContent();let t=content.items.map(x=>x.str+(x.hasEOL?'\n':'\t')).join('');if(!t.trim()){const canvas=document.createElement('canvas'),viewport=page.getViewport({scale:2});canvas.width=viewport.width;canvas.height=viewport.height;await page.render({canvasContext:canvas.getContext('2d'),viewport}).promise;t=await ocr(canvas)}result+=t+'\n'}}finally{await pdf.destroy()}}else if(['jpg','jpeg','png','webp'].includes(ext)){
await load('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
const worker=await Tesseract.createWorker('chi_tra+eng');
try {const found=await window.osGridImport.read(f,worker,msg=>status.textContent=msg);if(!found.rows.length)throw Error('未辨識到課程');preview(found.rows);const host=$('importPeriodRows');host.replaceChildren();found.times.forEach((p,i)=>{const row=document.createElement('div');row.className='period-row';const label=document.createElement('span');label.textContent=window.osTranslate('第 {n} 節',{n:i+1});row.append(label);for(const k of ['start','end']){const input=document.createElement('input');input.type='time';input.value=p[k];input.setAttribute('aria-label',`${i+1} ${k}`);row.append(input)}host.append(row)});$('importPeriods').hidden=false;status.textContent=`辨識出 ${found.rows.length} 筆課程，請核對名稱、節次及時間；如有缺漏請手動補充。`;return;}finally{await worker.terminate()}
}else throw Error('不支援此格式');text.value=result;$('importTextArea').hidden=false;preview(csv(result));status.textContent='文字辨識完成（PDF 最多前 5 頁）。一般表格可能需要手動整理欄位。'}}catch(e){status.textContent='匯入失敗：'+e.message}finally{busy=false;$('importRead').disabled=false}};
$('importCommit').onclick=async()=>{
 const button=$('importCommit');
 if(busy||courseBusy){status.textContent='正在處理資料，請稍候。';return;}
 if(!canSaveCourses){status.textContent='課程資料讀取失敗，請重新整理後再試。';return;}
 const usePeriods=!$('importPeriods').hidden&&$('importUsePeriods').checked;
 const proposed=usePeriods?Array.from($('importPeriodRows').children,row=>{const [start,end]=Array.from(row.querySelectorAll('input'),x=>x.value);return {start,end}}):periods;
 if(usePeriods&&(!canSave||!proposed.length||proposed.some((p,i)=>!p.start||!p.end||p.start>=p.end||(i>0&&proposed[i-1].end>p.start))||courses.some(c=>Number(c.end)>proposed.length))){status.textContent='節次時間不完整、重疊或影響既有課程，請修正。';return;}
 const next=[];let skipped=0;
 try{
 for(const [i,tr] of Array.from(body.rows).entries()){
 const [name,d,s,e,room,teacher]=Array.from(tr.querySelectorAll('input'),x=>x.value.trim());
 const day=Number(d),start=Number(s),end=Number(e);
 if(!name||![day,start,end].every(Number.isInteger)||day<1||day>7||start<1||end<start){status.textContent=`第 ${i+1} 列（${name||'未命名'}）資料不完整，請修正。`;return;}
 if(end>proposed.length){status.textContent=`第 ${i+1} 列（${name}）需要第 ${end} 節，目前僅設定 ${proposed.length} 節。請先設定節次，或核對辨識時間後勾選同步採用。`;return;}
 if([...courses,...next].some(c=>c.name===name&&Number(c.day)===day&&Number(c.start)===start&&Number(c.end)===end)){skipped++;continue;}
 const conflict=[...courses,...next].find(c=>Number(c.day)===day&&start<=Number(c.end)&&end>=Number(c.start));
 if(conflict){status.textContent=`第 ${i+1} 列（${name}）與「${conflict.name}」衝堂，請修正。`;return;}
 next.push({id:crypto.randomUUID(),name,day:String(day),start,end,room,teacher,color:'#b5a5ef',colorMode:'theme'});
 }
 if(!next.length){status.textContent=skipped?`所有 ${skipped} 筆課程已存在，未重複新增。`:'沒有可匯入的課程。';return;}
 if(usePeriods&&!confirm('確定採用辨識的節次時間？既有課程的上課時間也會改變。')){status.textContent='已取消匯入。';return;}
 busy=courseBusy=true;button.disabled=true;$('importRead').disabled=true;$('importAdd').disabled=true;$('importParse').disabled=true;table.querySelectorAll('input,button').forEach(x=>x.disabled=true);
 status.textContent=`正在儲存 ${next.length} 門課程，請稍候…`;
 const old=courses;courses=[...old,...next];
 if(!await saveCourses()){courses=old;status.textContent='儲存失敗，請確認網路及錯誤訊息，重新整理確認資料。';return;}
 let warning='';
 if(usePeriods){periods=proposed;try{localStorage.setItem(storageKey,JSON.stringify(periods));}catch(e){warning=' 節次時間未能寫入瀏覽器，請手動儲存。';}renderPeriods();}
 $('importPeriods').hidden=true;body.replaceChildren();table.hidden=true;
 status.textContent=`已匯入 ${next.length} 門課程，略過 ${skipped} 筆重複課程。`+warning;
 renderWeeklySchedule();renderCourseList();
 }catch(e){status.textContent='處理失敗：'+e.message+'。請重新整理確認課程是否已儲存。';console.error(e);}
 finally{busy=courseBusy=false;button.disabled=!body.rows.length;$('importRead').disabled=false;$('importAdd').disabled=false;$('importParse').disabled=false;table.querySelectorAll('input,button').forEach(x=>x.disabled=false);}
};
})();

function setCourseColorMode(mode) {
  document.getElementById('courseColorMode').value = mode;
  document.getElementById('courseCustomColor').hidden = mode === 'theme';
}
document.getElementById('courseColorMode').addEventListener('change', e => setCourseColorMode(e.target.value));
setCourseColorMode('theme');
document.getElementById('allCourseTheme').addEventListener('click', async e => {
  if(courseBusy || !courses.length || !canSaveCourses) return;
  if(!confirm('確定將所有課程改為跟隨系統主題？原自訂色碼會保留。')) return;
  const old = courses; courseBusy = true; e.target.disabled = true;
  try {
    courses = courses.map(c => ({...c, colorMode:'theme'}));
    if(!await saveCourses()){courses=old;return;}
    renderWeeklySchedule();renderCourseList();
    if(editingCourseId !== null) setCourseColorMode('theme');
  } finally {courseBusy=false;e.target.disabled=false;}
});
