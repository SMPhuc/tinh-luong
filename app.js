import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-analytics.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  orderBy,
  query,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDjAQ05KtZlKs8yIbGa-VBHa6V5jOuAN_A",
  authDomain: "checkbills-smphuc.firebaseapp.com",
  projectId: "checkbills-smphuc",
  storageBucket: "checkbills-smphuc.firebasestorage.app",
  messagingSenderId: "532002943598",
  appId: "1:532002943598:web:9806e7024804c766ebec7f",
  measurementId: "G-G1NX5HZNQT"
};

const app = initializeApp(firebaseConfig);
try {
  getAnalytics(app);
} catch {
  // Bỏ qua nếu trình duyệt chặn Analytics
}
const db = getFirestore(app);
const PAYROLLS_COLLECTION = "payrolls";
const STORAGE_KEY = "payroll_tool_v4";

function createEmptyState() {
  const now = new Date();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  const workingDays = countWeekdaysInMonth(year, month);
  return {
    employeeName: "",
    month,
    year,
    workingDays,
    standardHours: workingDays * 8,
    standardHoursManual: false,
    contractSalary: 13000000,
    actualHours: 0,
    leaveHolidayHours: 0,
    insuranceMode: "contract",
    customInsuranceSalary: 0,
    otNormalHours: 0,
    otWeekendHours: 0,
    otHolidayHours: 0,
    additions: 0,
    unionFee: 0,
    advancePay: 0,
    otherDeductions: 0,
    dependents: 0,
    taxRegime: "2026"
  };
}

const els = {
  employeeName: document.getElementById("employeeName"),
  month: document.getElementById("month"),
  year: document.getElementById("year"),
  stdHoursBadge: document.getElementById("stdHoursBadge"),
  workingDays: document.getElementById("workingDays"),
  standardHours: document.getElementById("standardHours"),
  standardHoursHint: document.getElementById("standardHoursHint"),
  contractSalary: document.getElementById("contractSalary"),
  actualHours: document.getElementById("actualHours"),
  leaveHolidayHours: document.getElementById("leaveHolidayHours"),
  insuranceMode: document.getElementById("insuranceMode"),
  customInsuranceWrap: document.getElementById("customInsuranceWrap"),
  customInsuranceSalary: document.getElementById("customInsuranceSalary"),
  hourlyRateDisplay: document.getElementById("hourlyRateDisplay"),
  otNormalHours: document.getElementById("otNormalHours"),
  otWeekendHours: document.getElementById("otWeekendHours"),
  otHolidayHours: document.getElementById("otHolidayHours"),
  additions: document.getElementById("additions"),
  unionFee: document.getElementById("unionFee"),
  advancePay: document.getElementById("advancePay"),
  otherDeductions: document.getElementById("otherDeductions"),
  dependents: document.getElementById("dependents"),
  taxRegime: document.getElementById("taxRegime"),
  netPayDisplay: document.getElementById("netPayDisplay"),
  heroHourly: document.getElementById("heroHourly"),
  heroStdHours: document.getElementById("heroStdHours"),
  payActual: document.getElementById("payActual"),
  payLeaveHoliday: document.getElementById("payLeaveHoliday"),
  payOtTotal: document.getElementById("payOtTotal"),
  totalHourlyPay: document.getElementById("totalHourlyPay"),
  additionsDisplay: document.getElementById("additionsDisplay"),
  insuranceDeduction: document.getElementById("insuranceDeduction"),
  otherDeductionTotal: document.getElementById("otherDeductionTotal"),
  grossAfterDeductions: document.getElementById("grossAfterDeductions"),
  taxableIncome: document.getElementById("taxableIncome"),
  pitTax: document.getElementById("pitTax"),
  compareTableBody: document.getElementById("compareTableBody"),
  btnCalculate: document.getElementById("btnCalculate"),
  btnSaveFirebase: document.getElementById("btnSaveFirebase"),
  btnReset: document.getElementById("btnReset"),
  btnPrint: document.getElementById("btnPrint"),
  btnReloadHistory: document.getElementById("btnReloadHistory"),
  historyContainer: document.getElementById("historyContainer"),
  statusBanner: document.getElementById("statusBanner")
};

let state = createEmptyState();
let savedRecords = [];

function showStatus(message, type = "info") {
  els.statusBanner.textContent = message;
  els.statusBanner.className = `status-banner ${type}`;
}

function hideStatus() {
  els.statusBanner.className = "status-banner hidden";
}

function formatMoney(value) {
  return `${Math.round(value).toLocaleString("vi-VN")} đ`;
}

function formatNumberInput(value) {
  const num = Math.round(Number(value) || 0);
  return num === 0 ? "0" : num.toLocaleString("vi-VN");
}

function parseMoneyInput(str) {
  const digits = String(str || "").replace(/[^\d]/g, "");
  return digits ? Number(digits) : 0;
}

function countWeekdaysInMonth(year, month) {
  const daysInMonth = new Date(year, month, 0).getDate();
  let count = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dayOfWeek = new Date(year, month - 1, d).getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      count++;
    }
  }
  return count;
}

function calculatePIT(taxableIncome) {
  if (taxableIncome <= 0) return 0;
  const brackets = [
    { limit: 5000000, rate: 0.05 },
    { limit: 10000000, rate: 0.10 },
    { limit: 18000000, rate: 0.15 },
    { limit: 32000000, rate: 0.20 },
    { limit: 52000000, rate: 0.25 },
    { limit: 80000000, rate: 0.30 },
    { limit: Infinity, rate: 0.35 }
  ];

  let tax = 0;
  let prevLimit = 0;
  for (const b of brackets) {
    if (taxableIncome <= prevLimit) break;
    const taxableSlice = Math.min(taxableIncome, b.limit) - prevLimit;
    tax += taxableSlice * b.rate;
    prevLimit = b.limit;
  }
  return Math.round(tax);
}

function computePayroll(s, overrideStdHours = null) {
  const stdHours = Math.max(1, overrideStdHours ?? s.standardHours);
  const rawHourlyRate = s.contractSalary / stdHours;

  const payActual = Math.round(s.actualHours * rawHourlyRate);
  const payLeaveHoliday = Math.round(s.leaveHolidayHours * rawHourlyRate);
  const payOt150 = Math.round(s.otNormalHours * rawHourlyRate * 1.5);
  const payOt200 = Math.round(s.otWeekendHours * rawHourlyRate * 2.0);
  const payOt300 = Math.round(s.otHolidayHours * rawHourlyRate * 3.0);
  const payOtTotal = payOt150 + payOt200 + payOt300;

  const totalHourlyPay = payActual + payLeaveHoliday + payOtTotal;

  let insuranceBase = 0;
  if (s.insuranceMode === "contract") {
    insuranceBase = s.contractSalary;
  } else if (s.insuranceMode === "custom") {
    insuranceBase = s.customInsuranceSalary;
  }
  const insuranceDeduction = Math.round(insuranceBase * 0.105);
  const otherDeductionTotal = s.unionFee + s.advancePay + s.otherDeductions;
  const totalDeductions = insuranceDeduction + otherDeductionTotal;

  const grossAfterDeductions = totalHourlyPay + s.additions - totalDeductions;

  const personalDeduction = s.taxRegime === "2026" ? 15500000 : 11000000;
  const dependentDeduction = s.taxRegime === "2026" ? 6200000 : 4400000;
  const taxableIncome = Math.max(
    0,
    grossAfterDeductions - personalDeduction - s.dependents * dependentDeduction
  );
  const pitTax = calculatePIT(taxableIncome);
  const netPay = grossAfterDeductions - pitTax;

  return {
    stdHours,
    hourlyRate: Math.round(rawHourlyRate),
    payActual,
    payLeaveHoliday,
    payOtTotal,
    totalHourlyPay,
    insuranceDeduction,
    otherDeductionTotal,
    grossAfterDeductions,
    taxableIncome,
    pitTax,
    netPay
  };
}

function render() {
  const res = computePayroll(state);

  els.stdHoursBadge.textContent = `${state.workingDays} ngày = ${state.standardHours}h`;
  els.hourlyRateDisplay.textContent = `${formatMoney(res.hourlyRate)}/giờ`;
  els.customInsuranceWrap.classList.toggle("hidden", state.insuranceMode !== "custom");

  els.netPayDisplay.textContent = formatMoney(res.netPay);
  els.heroHourly.textContent = formatMoney(res.hourlyRate);
  els.heroStdHours.textContent = `${res.stdHours}h`;

  els.payActual.textContent = formatMoney(res.payActual);
  els.payLeaveHoliday.textContent = formatMoney(res.payLeaveHoliday);
  els.payOtTotal.textContent = formatMoney(res.payOtTotal);
  els.totalHourlyPay.textContent = formatMoney(res.totalHourlyPay);
  els.additionsDisplay.textContent = formatMoney(state.additions);
  els.insuranceDeduction.textContent = `-${formatMoney(res.insuranceDeduction)}`;
  els.otherDeductionTotal.textContent = `-${formatMoney(res.otherDeductionTotal)}`;
  els.grossAfterDeductions.textContent = formatMoney(res.grossAfterDeductions);
  els.taxableIncome.textContent = formatMoney(res.taxableIncome);
  els.pitTax.textContent = `-${formatMoney(res.pitTax)}`;

  const dayOptions = [20, 21, 22, 23];
  els.compareTableBody.innerHTML = dayOptions
    .map((days) => {
      const hours = days * 8;
      const cmp = computePayroll(state, hours);
      const isActive = Math.abs(state.standardHours - hours) < 0.01 ? "active-row" : "";
      return `
        <tr class="${isActive}">
          <td>${days} ngày</td>
          <td>${hours}h</td>
          <td>${formatMoney(cmp.hourlyRate)}</td>
          <td>${formatMoney(cmp.netPay)}</td>
        </tr>
      `;
    })
    .join("");
}

function syncInputsFromState() {
  els.employeeName.value = state.employeeName || "";
  els.month.value = state.month;
  els.year.value = state.year;
  els.workingDays.value = state.workingDays;
  els.standardHours.value = state.standardHours;
  els.standardHoursHint.textContent = state.standardHoursManual
    ? "Đang nhập giờ chuẩn thủ công"
    : "Tự động = Ngày làm việc × 8";

  els.contractSalary.value = formatNumberInput(state.contractSalary);
  els.actualHours.value = state.actualHours;
  els.leaveHolidayHours.value = state.leaveHolidayHours;
  els.insuranceMode.value = state.insuranceMode;
  els.customInsuranceSalary.value = formatNumberInput(state.customInsuranceSalary);

  els.otNormalHours.value = state.otNormalHours;
  els.otWeekendHours.value = state.otWeekendHours;
  els.otHolidayHours.value = state.otHolidayHours;

  els.additions.value = formatNumberInput(state.additions);
  els.unionFee.value = formatNumberInput(state.unionFee);
  els.advancePay.value = formatNumberInput(state.advancePay);
  els.otherDeductions.value = formatNumberInput(state.otherDeductions);
  els.dependents.value = state.dependents;
  els.taxRegime.value = state.taxRegime;
}

function saveDraft() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

function loadDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      state = { ...createEmptyState(), ...JSON.parse(raw) };
    }
  } catch {
    state = createEmptyState();
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderHistory() {
  if (!savedRecords.length) {
    els.historyContainer.innerHTML =
      '<p class="hint">Chưa có bảng lương nào được lưu trên Firebase.</p>';
    return;
  }

  const rows = savedRecords
    .map((rec) => {
      const label = rec.employeeName ? escapeHtml(rec.employeeName) : `Lương tháng ${rec.month}/${rec.year}`;
      const createdText = rec.createdAt?.toDate
        ? rec.createdAt.toDate().toLocaleString("vi-VN")
        : "Vừa lưu";
      return `
        <tr>
          <td>Tháng ${rec.month}/${rec.year}</td>
          <td>${label}</td>
          <td>${rec.standardHours}h</td>
          <td>${formatMoney(rec.summary?.hourlyRate || 0)}</td>
          <td><strong>${formatMoney(rec.summary?.netPay || 0)}</strong></td>
          <td>${createdText}</td>
          <td>
            <div class="history-actions">
              <button type="button" class="btn btn-secondary btn-sm" data-action="load" data-id="${rec.id}">Nạp lại</button>
              <button type="button" class="btn btn-danger-outline" data-action="delete" data-id="${rec.id}">Xóa</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");

  els.historyContainer.innerHTML = `
    <div class="history-table-wrap">
      <table class="history-table">
        <thead>
          <tr>
            <th>Kỳ lương</th>
            <th>Ghi chú</th>
            <th>Giờ chuẩn</th>
            <th>Lương giờ</th>
            <th>Thực lãnh</th>
            <th>Thời gian lưu</th>
            <th>Thao tác</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

async function fetchPayrollsFromFirebase() {
  els.btnReloadHistory.disabled = true;
  try {
    const q = query(collection(db, PAYROLLS_COLLECTION), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(q);
    savedRecords = snapshot.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderHistory();
  } catch (err) {
    console.error("Firestore read error:", err);
    const msg =
      err?.code === "permission-denied"
        ? "Chưa có quyền đọc/ghi Firestore. Hãy kiểm tra Security Rules trong Firebase Console (project checkbills-smphuc)."
        : `Không thể tải danh sách từ Firebase: ${err?.message || err}`;
    els.historyContainer.innerHTML = `<p class="hint" style="color:#dc2626">${escapeHtml(msg)}</p>`;
  } finally {
    els.btnReloadHistory.disabled = false;
  }
}

async function savePayrollToFirebase() {
  els.btnSaveFirebase.disabled = true;
  showStatus("Đang lưu bảng lương lên Firebase...", "info");
  try {
    const summary = computePayroll(state);
    await addDoc(collection(db, PAYROLLS_COLLECTION), {
      ...state,
      summary,
      createdAt: serverTimestamp()
    });
    showStatus(
      `Đã lưu bảng lương Tháng ${state.month}/${state.year} lên Firebase thành công!`,
      "success"
    );
    await fetchPayrollsFromFirebase();
  } catch (err) {
    console.error("Firestore write error:", err);
    const msg =
      err?.code === "permission-denied"
        ? "Lỗi quyền truy cập Firestore (permission-denied). Hãy bật quyền ghi cho collection 'payrolls' trong Firebase Console."
        : `Lưu lên Firebase thất bại: ${err?.message || err}`;
    showStatus(msg, "error");
  } finally {
    els.btnSaveFirebase.disabled = false;
  }
}

async function deletePayrollFromFirebase(id) {
  try {
    await deleteDoc(doc(db, PAYROLLS_COLLECTION, id));
    savedRecords = savedRecords.filter((r) => r.id !== id);
    renderHistory();
    showStatus("Đã xóa bảng lương khỏi Firebase.", "success");
  } catch (err) {
    console.error("Firestore delete error:", err);
    showStatus(`Xóa thất bại: ${err?.message || err}`, "error");
  }
}

function initMonthSelect() {
  for (let m = 1; m <= 12; m++) {
    const opt = document.createElement("option");
    opt.value = m;
    opt.textContent = `Tháng ${m}`;
    els.month.appendChild(opt);
  }
}

function initYearSelect() {
  const currentYear = new Date().getFullYear();
  for (let y = currentYear - 4; y <= currentYear + 4; y++) {
    const opt = document.createElement("option");
    opt.value = y;
    opt.textContent = `Năm ${y}`;
    els.year.appendChild(opt);
  }
}

function bindEvents() {
  els.employeeName.addEventListener("input", () => {
    state.employeeName = els.employeeName.value;
    saveDraft();
  });

  const onMonthYearChange = () => {
    state.month = Number(els.month.value) || 1;
    state.year = Number(els.year.value) || new Date().getFullYear();
    state.workingDays = countWeekdaysInMonth(state.year, state.month);
    state.standardHoursManual = false;
    state.standardHours = state.workingDays * 8;
    syncInputsFromState();
    saveDraft();
    render();
  };

  els.month.addEventListener("change", onMonthYearChange);
  els.year.addEventListener("change", onMonthYearChange);

  els.workingDays.addEventListener("input", () => {
    state.workingDays = Math.max(1, Number(els.workingDays.value) || 1);
    state.standardHoursManual = false;
    state.standardHours = Math.round(state.workingDays * 8);
    els.standardHours.value = state.standardHours;
    els.standardHoursHint.textContent = "Tự động = Ngày làm việc × 8";
    saveDraft();
    render();
  });

  els.standardHours.addEventListener("input", () => {
    state.standardHoursManual = true;
    state.standardHours = Math.max(1, Number(els.standardHours.value) || 1);
    els.standardHoursHint.textContent = "Đang nhập giờ chuẩn thủ công";
    saveDraft();
    render();
  });

  const moneyFields = [
    ["contractSalary", els.contractSalary],
    ["customInsuranceSalary", els.customInsuranceSalary],
    ["additions", els.additions],
    ["unionFee", els.unionFee],
    ["advancePay", els.advancePay],
    ["otherDeductions", els.otherDeductions]
  ];

  for (const [key, input] of moneyFields) {
    input.addEventListener("input", () => {
      state[key] = parseMoneyInput(input.value);
      saveDraft();
      render();
    });
    input.addEventListener("blur", () => {
      input.value = formatNumberInput(state[key]);
    });
  }

  const numberFields = [
    ["actualHours", els.actualHours],
    ["leaveHolidayHours", els.leaveHolidayHours],
    ["otNormalHours", els.otNormalHours],
    ["otWeekendHours", els.otWeekendHours],
    ["otHolidayHours", els.otHolidayHours],
    ["dependents", els.dependents]
  ];

  for (const [key, input] of numberFields) {
    input.addEventListener("input", () => {
      state[key] = Math.max(0, Number(input.value) || 0);
      saveDraft();
      render();
    });
  }

  els.insuranceMode.addEventListener("change", () => {
    state.insuranceMode = els.insuranceMode.value;
    saveDraft();
    render();
  });

  els.taxRegime.addEventListener("change", () => {
    state.taxRegime = els.taxRegime.value;
    saveDraft();
    render();
  });

  els.btnCalculate.addEventListener("click", () => {
    if (state.contractSalary <= 0) {
      showStatus("Vui lòng nhập Lương hợp đồng / tháng lớn hơn 0.", "error");
      els.contractSalary.focus();
      return;
    }
    if (state.actualHours <= 0 && state.leaveHolidayHours <= 0) {
      showStatus("Vui lòng nhập Giờ công thực tế của bạn.", "error");
      els.actualHours.focus();
      return;
    }
    render();
    const res = computePayroll(state);
    showStatus(
      `Đã tính lương Tháng ${state.month}/${state.year}: Thực lãnh ${formatMoney(res.netPay)}.`,
      "success"
    );
    document.querySelector(".hero-result")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });

  els.btnSaveFirebase.addEventListener("click", savePayrollToFirebase);
  els.btnReloadHistory.addEventListener("click", fetchPayrollsFromFirebase);

  els.btnReset.addEventListener("click", () => {
    state = createEmptyState();
    syncInputsFromState();
    saveDraft();
    render();
    hideStatus();
  });

  els.btnPrint.addEventListener("click", () => window.print());

  els.historyContainer.addEventListener("click", (e) => {
    const btn = e.target.closest("button[data-action]");
    if (!btn) return;
    const { action, id } = btn.dataset;
    if (action === "load") {
      const rec = savedRecords.find((r) => r.id === id);
      if (!rec) return;
      const { id: _id, createdAt: _createdAt, summary: _summary, ...rest } = rec;
      state = { ...createEmptyState(), ...rest };
      syncInputsFromState();
      saveDraft();
      render();
      showStatus(`Đã nạp lại bảng lương Tháng ${state.month}/${state.year}.`, "info");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (action === "delete") {
      deletePayrollFromFirebase(id);
    }
  });
}

initMonthSelect();
initYearSelect();
loadDraft();
syncInputsFromState();
bindEvents();
render();
fetchPayrollsFromFirebase();
