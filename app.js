const STORAGE_KEY = "payroll_tool_v1";

const DEFAULT_STATE = {
  month: 10,
  year: new Date().getFullYear(),
  workingDays: 21,
  standardHours: 168,
  standardHoursManual: false,
  insuranceSalary: 5682000,
  otherSalary: 7318000,
  actualHours: 111,
  leaveHours: 16,
  holidayHours: 8,
  otNormalHours: 0,
  otWeekendHours: 0,
  otHolidayHours: 0,
  additions: 5918182,
  unionFee: 0,
  advancePay: 0,
  otherDeductions: 0,
  hasInsurance: true,
  dependents: 0,
  taxRegime: "2026"
};

const els = {
  month: document.getElementById("month"),
  year: document.getElementById("year"),
  workingDays: document.getElementById("workingDays"),
  standardHours: document.getElementById("standardHours"),
  standardHoursHint: document.getElementById("standardHoursHint"),
  hourlyRateDisplay: document.getElementById("hourlyRateDisplay"),
  insuranceSalary: document.getElementById("insuranceSalary"),
  otherSalary: document.getElementById("otherSalary"),
  totalBaseSalaryDisplay: document.getElementById("totalBaseSalaryDisplay"),
  actualHours: document.getElementById("actualHours"),
  leaveHours: document.getElementById("leaveHours"),
  holidayHours: document.getElementById("holidayHours"),
  otNormalHours: document.getElementById("otNormalHours"),
  otWeekendHours: document.getElementById("otWeekendHours"),
  otHolidayHours: document.getElementById("otHolidayHours"),
  additions: document.getElementById("additions"),
  unionFee: document.getElementById("unionFee"),
  advancePay: document.getElementById("advancePay"),
  otherDeductions: document.getElementById("otherDeductions"),
  hasInsurance: document.getElementById("hasInsurance"),
  dependents: document.getElementById("dependents"),
  taxRegime: document.getElementById("taxRegime"),
  netPayDisplay: document.getElementById("netPayDisplay"),
  heroHourly: document.getElementById("heroHourly"),
  heroStdHours: document.getElementById("heroStdHours"),
  payActual: document.getElementById("payActual"),
  payLeaveHoliday: document.getElementById("payLeaveHoliday"),
  payOt150: document.getElementById("payOt150"),
  payOt200: document.getElementById("payOt200"),
  payOt300: document.getElementById("payOt300"),
  totalHourlyPay: document.getElementById("totalHourlyPay"),
  additionsDisplay: document.getElementById("additionsDisplay"),
  insuranceDeduction: document.getElementById("insuranceDeduction"),
  otherDeductionTotal: document.getElementById("otherDeductionTotal"),
  grossAfterDeductions: document.getElementById("grossAfterDeductions"),
  taxableIncome: document.getElementById("taxableIncome"),
  pitTax: document.getElementById("pitTax"),
  compareTableBody: document.getElementById("compareTableBody"),
  btnSample: document.getElementById("btnSample"),
  btnReset: document.getElementById("btnReset"),
  btnPrint: document.getElementById("btnPrint")
};

let state = { ...DEFAULT_STATE };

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

// Biểu thuế TNCN lũy tiến từng phần (Việt Nam)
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
  const totalBase = s.insuranceSalary + s.otherSalary;
  // Giữ độ chính xác khi nhân giờ công, chỉ làm tròn ở kết quả từng khoản giống Excel
  const rawHourlyRate = totalBase / stdHours;

  const payActual = Math.round(s.actualHours * rawHourlyRate);
  const payLeaveHoliday = Math.round((s.leaveHours + s.holidayHours) * rawHourlyRate);
  const payOt150 = Math.round(s.otNormalHours * rawHourlyRate * 1.5);
  const payOt200 = Math.round(s.otWeekendHours * rawHourlyRate * 2.0);
  const payOt300 = Math.round(s.otHolidayHours * rawHourlyRate * 3.0);

  const totalHourlyPay = payActual + payLeaveHoliday + payOt150 + payOt200 + payOt300;
  const insuranceDeduction = s.hasInsurance ? Math.round(s.insuranceSalary * 0.105) : 0;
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
    totalBase,
    hourlyRate: Math.round(rawHourlyRate),
    payActual,
    payLeaveHoliday,
    payOt150,
    payOt200,
    payOt300,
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

  els.hourlyRateDisplay.textContent = `${formatMoney(res.hourlyRate)}/giờ`;
  els.totalBaseSalaryDisplay.textContent = formatMoney(res.totalBase);

  els.netPayDisplay.textContent = formatMoney(res.netPay);
  els.heroHourly.textContent = formatMoney(res.hourlyRate);
  els.heroStdHours.textContent = `${res.stdHours}h`;

  els.payActual.textContent = formatMoney(res.payActual);
  els.payLeaveHoliday.textContent = formatMoney(res.payLeaveHoliday);
  els.payOt150.textContent = formatMoney(res.payOt150);
  els.payOt200.textContent = formatMoney(res.payOt200);
  els.payOt300.textContent = formatMoney(res.payOt300);
  els.totalHourlyPay.textContent = formatMoney(res.totalHourlyPay);
  els.additionsDisplay.textContent = formatMoney(state.additions);
  els.insuranceDeduction.textContent = `-${formatMoney(res.insuranceDeduction)}`;
  els.otherDeductionTotal.textContent = `-${formatMoney(res.otherDeductionTotal)}`;
  els.grossAfterDeductions.textContent = formatMoney(res.grossAfterDeductions);
  els.taxableIncome.textContent = formatMoney(res.taxableIncome);
  els.pitTax.textContent = `-${formatMoney(res.pitTax)}`;

  // Bảng so sánh 20, 21, 22, 23 ngày công (và giờ chuẩn hiện tại nếu khác)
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
  els.month.value = state.month;
  els.year.value = state.year;
  els.workingDays.value = state.workingDays;
  els.standardHours.value = state.standardHours;
  els.standardHoursHint.textContent = state.standardHoursManual
    ? "Đang nhập giờ chuẩn thủ công"
    : "Tự động = Ngày làm việc × 8";

  els.insuranceSalary.value = formatNumberInput(state.insuranceSalary);
  els.otherSalary.value = formatNumberInput(state.otherSalary);
  els.actualHours.value = state.actualHours;
  els.leaveHours.value = state.leaveHours;
  els.holidayHours.value = state.holidayHours;
  els.otNormalHours.value = state.otNormalHours;
  els.otWeekendHours.value = state.otWeekendHours;
  els.otHolidayHours.value = state.otHolidayHours;

  els.additions.value = formatNumberInput(state.additions);
  els.unionFee.value = formatNumberInput(state.unionFee);
  els.advancePay.value = formatNumberInput(state.advancePay);
  els.otherDeductions.value = formatNumberInput(state.otherDeductions);
  els.hasInsurance.checked = state.hasInsurance;
  els.dependents.value = state.dependents;
  els.taxRegime.value = state.taxRegime;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      state = { ...DEFAULT_STATE, ...JSON.parse(raw) };
    }
  } catch {
    state = { ...DEFAULT_STATE };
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

function bindEvents() {
  const onMonthYearChange = () => {
    state.month = Number(els.month.value) || 1;
    state.year = Number(els.year.value) || new Date().getFullYear();
    state.workingDays = countWeekdaysInMonth(state.year, state.month);
    state.standardHoursManual = false;
    state.standardHours = state.workingDays * 8;
    syncInputsFromState();
    saveState();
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
    saveState();
    render();
  });

  els.standardHours.addEventListener("input", () => {
    state.standardHoursManual = true;
    state.standardHours = Math.max(1, Number(els.standardHours.value) || 1);
    els.standardHoursHint.textContent = "Đang nhập giờ chuẩn thủ công";
    saveState();
    render();
  });

  const moneyFields = [
    ["insuranceSalary", els.insuranceSalary],
    ["otherSalary", els.otherSalary],
    ["additions", els.additions],
    ["unionFee", els.unionFee],
    ["advancePay", els.advancePay],
    ["otherDeductions", els.otherDeductions]
  ];

  for (const [key, input] of moneyFields) {
    input.addEventListener("input", () => {
      state[key] = parseMoneyInput(input.value);
      saveState();
      render();
    });
    input.addEventListener("blur", () => {
      input.value = formatNumberInput(state[key]);
    });
  }

  const numberFields = [
    ["actualHours", els.actualHours],
    ["leaveHours", els.leaveHours],
    ["holidayHours", els.holidayHours],
    ["otNormalHours", els.otNormalHours],
    ["otWeekendHours", els.otWeekendHours],
    ["otHolidayHours", els.otHolidayHours],
    ["dependents", els.dependents]
  ];

  for (const [key, input] of numberFields) {
    input.addEventListener("input", () => {
      state[key] = Math.max(0, Number(input.value) || 0);
      saveState();
      render();
    });
  }

  els.hasInsurance.addEventListener("change", () => {
    state.hasInsurance = els.hasInsurance.checked;
    saveState();
    render();
  });

  els.taxRegime.addEventListener("change", () => {
    state.taxRegime = els.taxRegime.value;
    saveState();
    render();
  });

  els.btnSample.addEventListener("click", () => {
    state = { ...DEFAULT_STATE };
    syncInputsFromState();
    saveState();
    render();
  });

  els.btnReset.addEventListener("click", () => {
    const now = new Date();
    const m = now.getMonth() + 1;
    const y = now.getFullYear();
    const wd = countWeekdaysInMonth(y, m);
    state = {
      ...DEFAULT_STATE,
      month: m,
      year: y,
      workingDays: wd,
      standardHours: wd * 8,
      actualHours: wd * 8,
      leaveHours: 0,
      holidayHours: 0,
      additions: 0
    };
    syncInputsFromState();
    saveState();
    render();
  });

  els.btnPrint.addEventListener("click", () => window.print());
}

initMonthSelect();
loadState();
syncInputsFromState();
bindEvents();
render();
