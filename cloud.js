/* Student OS 雲端資料層：請先載入 auth-guard.js，然後載入本檔。 */
window.studentOSCloudReady = (async () => {
  for (let i=0; !window.studentOSAuth && i<300; i++) {
    await new Promise(resolve => setTimeout(resolve, 40));
  }
  const { client, user } = window.studentOSAuth;
  const db = client.schema("student_os");
  const getAll = async (table) => {
    const rows = [];
    for(let offset=0;;offset+=500){
      const {data,error}=await db.from(table).select("*").eq("user_id",user.id).order("id").range(offset,offset+499);
      if(error) throw new Error(`${table}: ${error.message}`);
      rows.push(...data); if(data.length<500)return rows;
    }
  };
  const [rawTasks, rawCourses, logs, exams] = await Promise.all([getAll("tasks"), getAll("courses"), getAll("study_logs"), getAll("exams")]);
  const tasks = rawTasks.map(t => ({
    id: t.id, name: t.name, course: t.course, courseId: t.course_id,
    deadline: t.deadline, estimatedTime: t.estimated_time,
    actualTime: t.actual_time, completed: t.completed
  }));
  const courses = rawCourses.map(c => ({
    id: c.id, name: c.name, day: String(c.weekday), start: c.start_period,
    end: c.end_period, room: c.classroom || "", teacher: c.teacher || "",
    color: c.color || "#C4B5FD", colorMode: c.color_mode === "theme" ? "theme" : "custom"
  }));
  // 每個帳號獨立快取；不讀取舊的全域 localStorage，以免混用不同帳號的資料
  const key = (name) => `studentOS:${user.id}:${name}`;
  const backupKey = name => `studentOS:backup:${user.id}:${name}`;
  const writeCache = (name, value) => {
    const old = localStorage.getItem(key(name));
    if (old !== null) localStorage.setItem(backupKey(name), old);
    localStorage.setItem(key(name), JSON.stringify(value));
  };
  writeCache("studentTasks", tasks);
  writeCache("studentCourses", courses);
  const cloud = {
    user, db, key, tasks, courses, logs, exams,
    async saveTasks(next, previous) {
      const before = new Map(previous.map(t => [t.id, t]));
      const after = new Map(next.map(t => [t.id, t]));
      const removed = [...before.keys()].filter(id => !after.has(id));
      const changed = next.filter(t => JSON.stringify(t) !== JSON.stringify(before.get(t.id)));
      if (changed.length) {
        const rows = changed.map(t => ({
          id: t.id, user_id: user.id, name: t.name, course: t.course || "",
          course_id: t.courseId || null, deadline: t.deadline,
          estimated_time: Number(t.estimatedTime), actual_time: t.actualTime ?? null,
          completed: Boolean(t.completed)
        }));
        const { error } = await db.from("tasks").upsert(rows, { onConflict: "id" });
        if (error) throw error;
      }
      if (removed.length) {
        const { error } = await db.from("tasks").delete().eq("user_id", user.id).in("id", removed);
        if (error) throw error;
      }
      cloud.tasks = next;
      writeCache("studentTasks", next);
    },
    async saveCourses(next, previous) {
      const before = new Map(previous.map(c => [c.id, c]));
      const after = new Map(next.map(c => [c.id, c]));
      const removed = [...before.keys()].filter(id => !after.has(id));
      const changed = next.filter(c => JSON.stringify(c) !== JSON.stringify(before.get(c.id)));
      if (changed.length) {
        const rows = changed.map(c => ({
          id: c.id, user_id: user.id, name: c.name, weekday: Number(c.day),
          start_period: Number(c.start), end_period: Number(c.end),
          classroom: c.room || "", teacher: c.teacher || "", color: c.color || "#C4B5FD", color_mode: c.colorMode === "theme" ? "theme" : "custom"
        }));
        const { error } = await db.from("courses").upsert(rows, { onConflict: "id" });
        if (error) throw error;
      }
      if (removed.length) {
        const { error } = await db.from("courses").delete().eq("user_id", user.id).in("id", removed);
        if (error) throw error;
      }
      cloud.courses = next;
      writeCache("studentCourses", next);
    }
  };
  window.studentOSCloud = cloud;
  return cloud;
})();
