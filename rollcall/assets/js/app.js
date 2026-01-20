// cleanup legacy password storage (safe)
if (localStorage.getItem("rolecall_users")) {
  localStorage.removeItem("rolecall_users");
}


/* ================= SAFE AUTH ================= */
if (typeof sessionStorage === "undefined") {
  alert("Your browser does not support session storage");
}

const role = sessionStorage.getItem("rolecall_role") || "editor";
const isAdmin = role === "admin";

if (sessionStorage.getItem("rolecall_logged_in") !== "true") {
  location.href = "login.html";
}

/* ================= PASSWORD INIT ================= */
function initPasswords() {
  if (!localStorage.getItem("rolecall_users")) {
    localStorage.setItem(
      "rolecall_users",
      JSON.stringify({
        admin: "admin123",
        editor: "editor123",
      })
    );
  }
}
initPasswords();

/* ================= ELEMENTS ================= */
const regNoEl = document.getElementById("regNo");
const nameEl = document.getElementById("name");
const schoolEl = document.getElementById("school");
const courseEl = document.getElementById("course");
const formTitleEl = document.getElementById("formTitle");
const cancelBtnEl = document.getElementById("cancelBtn");

const schoolFilter = document.getElementById("schoolFilter");
const courseFilter = document.getElementById("courseFilter");
const periodFilter = document.getElementById("periodFilter");
const tableBody = document.getElementById("tableBody");
const attendanceNote = document.getElementById("attendanceNote");

/* ================= DATA ================= */
let students = JSON.parse(localStorage.getItem("rolecall_students")) || [];
let editingRegNo = null;

/* ================= TIME ================= */
function updateTime() {
  const el = document.getElementById("datetime");
  if (el) el.innerText = new Date().toLocaleString();
}
setInterval(updateTime, 1000);
updateTime();

/* ================= RULES ================= */
function attendanceAllowed() {
  const d = new Date();
  return !(
    d.getDay() === 0 ||
    d.getDay() === 6 ||
    d.getHours() < 8 ||
    d.getHours() >= 14
  );
}

/* ================= STORAGE ================= */
function persist() {
  localStorage.setItem("rolecall_students", JSON.stringify(students));
}

/* ================= FILTER ================= */
function filteredStudents() {
  return students.filter(
    (s) =>
      (!schoolFilter.value || s.school === schoolFilter.value) &&
      (!courseFilter.value || s.course === courseFilter.value)
  );
}

/* ================= PROGRESS ================= */
function progress(student) {
  if (!student.attendance) return 0;

  const now = new Date();
  const p = periodFilter.value;
  let total = 0,
    present = 0;

  for (let d in student.attendance) {
    const date = new Date(d);

    if (p === "daily" && date.toDateString() !== now.toDateString()) continue;

    if (p === "weekly") {
      const w = new Date(now);
      w.setDate(now.getDate() - now.getDay() + 1);
      w.setHours(0, 0, 0, 0);
      if (date < w) continue;
    }

    if (
      p === "monthly" &&
      (date.getMonth() !== now.getMonth() ||
        date.getFullYear() !== now.getFullYear())
    )
      continue;

    total++;
    if (student.attendance[d]) present++;
  }

  return total ? Math.round((present / total) * 100) : 0;
}

/* ================= SUMMARY ================= */
function updateSummary() {
  const list = filteredStudents();

  document.getElementById("totalStudents").innerText = list.length;

  const today = new Date().toISOString().split("T")[0];
  const markedToday = list.filter(
    (s) => s.attendance && today in s.attendance
  );
  const presentToday = markedToday.filter(
    (s) => s.attendance[today]
  ).length;

  document.getElementById("todayAttendance").innerText = markedToday.length
    ? Math.round((presentToday / markedToday.length) * 100) + "%"
    : "0%";

  const avg = list.length
    ? Math.round(list.reduce((a, s) => a + progress(s), 0) / list.length)
    : 0;

  document.getElementById("avgAttendance").innerText = avg + "%";

  document.getElementById("schoolCount").innerText = new Set(
    list.map((s) => s.school)
  ).size;
}

/* ================= SCHOOL CHART ================= */
function drawSchoolChart() {
  const canvas = document.getElementById("schoolChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const schools = {};
  filteredStudents().forEach((s) => {
    if (!schools[s.school]) schools[s.school] = [];
    schools[s.school].push(progress(s));
  });

  const keys = Object.keys(schools);
  if (!keys.length) return;

  const bw = canvas.width / keys.length;

  keys.forEach((school, i) => {
    const avg = Math.round(
      schools[school].reduce((a, b) => a + b, 0) / schools[school].length
    );

    const h = (avg / 100) * 200;
    ctx.fillStyle = "#1a73e8";
    ctx.fillRect(i * bw + 20, 250 - h, bw - 40, h);

    ctx.fillStyle = "#000";
    ctx.fillText(school, i * bw + 20, 270);
    ctx.fillText(avg + "%", i * bw + 20, 230 - h);
  });
}

/* ================= COURSE CHART ================= */
function drawCourseChart() {
  const canvas = document.getElementById("courseChart");
  if (!canvas) return;

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  const courses = {};
  filteredStudents().forEach((s) => {
    if (!courses[s.course]) courses[s.course] = [];
    courses[s.course].push(progress(s));
  });

  const keys = Object.keys(courses);
  if (!keys.length) return;

  const bw = canvas.width / keys.length;

  keys.forEach((course, i) => {
    const avg = Math.round(
      courses[course].reduce((a, b) => a + b, 0) / courses[course].length
    );

    const h = (avg / 100) * 200;
    ctx.fillStyle = "#34a853";
    ctx.fillRect(i * bw + 20, 250 - h, bw - 40, h);

    ctx.fillStyle = "#000";
    ctx.fillText(course, i * bw + 20, 270);
    ctx.fillText(avg + "%", i * bw + 20, 230 - h);
  });
}

/* ================= SAVE ================= */
function saveStudent() {
  if (isAdmin) return alert("Admin is view-only");

  const reg = regNoEl.value.trim();
  const nm = nameEl.value.trim();
  if (!reg || !nm) return alert("Fill all fields");

  if (editingRegNo) {
    const s = students.find((x) => x.regNo === editingRegNo);
    s.name = nm;
    s.school = schoolEl.value;
    s.course = courseEl.value;
  } else {
    if (students.some((s) => s.regNo === reg))
      return alert("Duplicate registration number");

    students.push({
      regNo: reg,
      name: nm,
      school: schoolEl.value,
      course: courseEl.value,
      attendance: {},
    });
  }

  persist();
  cancelEdit();
  render();
}

/* ================= EDIT ================= */
function editStudent(reg) {
  if (isAdmin) return;

  const s = students.find(x => x.regNo === reg);
  if (!s) return alert("Student not found");

  editingRegNo = reg;

  regNoEl.value = s.regNo;
  regNoEl.disabled = true;
  nameEl.value = s.name;
  schoolEl.value = s.school;
  courseEl.value = s.course;

  formTitleEl.innerText = "Edit Student";
  cancelBtnEl.style.display = "inline";
}

function cancelEdit() {
  editingRegNo = null;

  regNoEl.disabled = false;
  regNoEl.value = "";
  nameEl.value = "";
  schoolEl.value = schoolEl.options[0].value;
  courseEl.value = courseEl.options[0].value;

  formTitleEl.innerText = "Add Student";
  cancelBtnEl.style.display = "none";
}

function deleteStudent(reg) {
  if (isAdmin) return;

  const s = students.find(x => x.regNo === reg);
  if (!s) return alert("Student not found");

  if (!confirm(`Drop student:\n${s.name} (${s.regNo}) ?`)) return;

  students = students.filter(st => st.regNo !== reg);

  persist();
  render();
}


/* ================= MARK ================= */
function mark(reg, val) {
  if (isAdmin || !attendanceAllowed()) return;

  const today = new Date().toISOString().split("T")[0];
  const s = students.find((x) => x.regNo === reg);

  if (today in s.attendance) return;

  s.attendance[today] = val;
  persist();
  render();
}



function updatePrintHeader() {
  document.getElementById("printSchool").innerText =
    schoolFilter.value || "All";

  document.getElementById("printCourse").innerText =
    courseFilter.value || "All";
}

/* ================= RENDER ================= */
function render() {
  tableBody.innerHTML = "";

  attendanceNote.innerText = attendanceAllowed()
    ? ""
    : "Attendance allowed Monday–Friday, 8AM–2PM";

  let row = 1;
  const today = new Date().toISOString().split("T")[0];

  filteredStudents().forEach((s) => {
    const p = progress(s);

    tableBody.innerHTML += `
      <tr>
        <td>${row++}</td>
        <td>${s.regNo}</td>
        <td>${s.name}</td>
        <td>${s.school}</td>
        <td>${s.course}</td>
        <td style="text-align:center">
          <input type="checkbox"
            ${s.attendance[today] ? "checked" : ""}
            ${isAdmin || !attendanceAllowed() ? "disabled" : ""}
            onchange="mark('${s.regNo}',this.checked)">
        </td>
        <td>
  ${p}%
  <div class="progress-bar">
    <div class="progress-fill" style="width:${p}%"></div>
  </div>
</td>
<td class="no-print">
  ${isAdmin ? "" : `
    <button onclick="editStudent('${s.regNo}')">Edit</button>
    <button onclick="deleteStudent('${s.regNo}')" style="margin-left:6px;color:red;">
      Drop
    </button>
  `}
</td>

      </tr>`;
  });

  updateSummary();
  drawSchoolChart();
  drawCourseChart();
  updatePrintHeader();
}

/* ================= PASSWORD ================= */
function openPasswordModal() {
  document.getElementById("passwordModal").style.display = "flex";
}

function closePasswordModal() {
  document.getElementById("passwordModal").style.display = "none";
}

function changePassword() {
  const oldPass = document.getElementById("oldPassword").value;
  const newPass = document.getElementById("newPassword").value;
  const confirmPass = document.getElementById("confirmPassword").value;
  const error = document.getElementById("passwordError");

  const role = sessionStorage.getItem("rolecall_role");
  const key = role === "admin"
    ? "rolecall_admin_pass"
    : "rolecall_editor_pass";

  const currentPassword = localStorage.getItem(key);

  if (oldPass !== currentPassword) {
    error.innerText = "Old password is incorrect";
    return;
  }

  if (newPass.length < 5) {
    error.innerText = "Password must be at least 5 characters";
    return;
  }

  if (newPass !== confirmPass) {
    error.innerText = "Passwords do not match";
    return;
  }

  localStorage.setItem(key, newPass);
  alert("Password changed successfully");

  closePasswordModal();
}


/* ================= LOGOUT ================= */
function logout() {
  sessionStorage.clear();
  location.href = "login.html";
}

/* ================= PRINT & EXPORT ================= */
function printRegister() {
  const d = document.getElementById("printDate");
  if (d) d.innerText = new Date().toLocaleString();
  window.print();
}

function exportToExcel() {
  const today = new Date().toLocaleDateString();

  let csv = "";
  csv += "ROLECALL ATTENDANCE REPORT\n";
  csv += `Date:,${today}\n`;
  csv += `School:,${schoolFilter.value || "All"}\n`;
  csv += `Course:,${courseFilter.value || "All"}\n\n`;

  csv += "No,Registration Number,Full Name,School,Course,Attendance %,Marked Today\n";

  let i = 1;
  const todayKey = new Date().toISOString().split("T")[0];

  filteredStudents().forEach(s => {
    csv += [
      i++,
      s.regNo,
      `"${s.name}"`,
      `"${s.school}"`,
      `"${s.course}"`,
      progress(s) + "%",
      s.attendance && todayKey in s.attendance
        ? (s.attendance[todayKey] ? "Present" : "Absent")
        : "Not Marked"
    ].join(",") + "\n";
  });

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "ROLECALL_Attendance_Report.csv";
  a.click();
}


/* ================= INIT ================= */
if (isAdmin) {
  formTitleEl.innerText = "View Only (Admin)";
  [regNoEl, nameEl, schoolEl, courseEl].forEach((e) => (e.disabled = true));
}

[schoolFilter, courseFilter, periodFilter].forEach((e) =>
  e.addEventListener("change", render)
);

render();
