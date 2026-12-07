/**
 * ============================================================================
 * 宅在家 × 企劃設計 MARCOM & DESIGN — 接案工作台核心邏輯 (app.js)
 * Apple HIG 雙主題 / 手風琴展開 / 交付微膠囊 / 業績財報 / 橫式請款單套版中心
 * ============================================================================
 */

const DEFAULT_API_URL =
  "https://script.google.com/macros/s/AKfycbwpk57S0226X_k6FYjJe92uNZvtw5nsFu_2FMjNWcc35TC_GNeEy4CXsULWsz6b6lX3/exec";

const KEYS = {
  API_URL: "marcom_gas_api_url",
  TOKEN: "marcom_gas_token",
  THEME: "marcom_ui_theme",
  CAL_COLOR: "marcom_cal_color",
  INV_BG: "marcom_invoice_bg_dataurl",
  INV_CALIB: "marcom_invoice_calib_v1",
};

const PAGE_TITLES = {
  projects: "案件總覽",
  reports: "業績財報",
  invoices: "橫式請款單套版中心",
  clients: "窗口客戶庫",
  settings: "系統偏好設定",
};

const DEFAULT_CALIB = {
  titleX: 8.5,
  titleY: 16.5,
  tableX: 8.5,
  tableY: 32.2,
  rowH: 6.2,
  qtyX: 54.0,
  unitX: 64.5,
  totalX: 76.5,
  remarkX: 83.0,
  sumX: 76.5,
  sumY: 85.2,
  companyX: 16.0,
  companyY: 85.0,
  dateX: 16.0,
  dateY: 91.2,
  fontSz: 24,
  titleSz: 40,
};

const state = {
  apiUrl: localStorage.getItem(KEYS.API_URL) || DEFAULT_API_URL,
  token: localStorage.getItem(KEYS.TOKEN) || "",
  theme: localStorage.getItem(KEYS.THEME) || "light",
  calColor: localStorage.getItem(KEYS.CAL_COLOR) || "SAGE",

  clients: [],
  projects: [],
  items: [],
  statuses: [],
  lastSyncedAt: "",

  // 案件總覽狀態
  projectsSubMode: "accordion", // accordion | kanban | pricing
  expandedProjectIds: new Set(),
  activeProjectId: null,
  openStatusPopoverId: null,

  // 業績財報篩選狀態
  reportSelectedYears: new Set(), // 空表示全部年度
  reportSelectedClients: new Set(), // 空表示全部窗口／單位

  // 請款單套版狀態
  invMode: "A", // A = 多案合併明細, B = 單案統包請款
  invMergeByProject: false,
  invPaginate: false,
  invPage: 1,
  invSelectedIds: new Set(),
  invBgImage: null,
  invBgSourceLabel: "內建「宅在家 × 企劃設計」橫式底圖",
  invCalibMode: false,
  invCalib: loadSavedCalib(),

  // 深色極簡月曆狀態
  dcalTargetInput: null,
  dcalYear: new Date().getFullYear(),
  dcalMonth: new Date().getMonth(),
};

const $ = (id) => document.getElementById(id);

function loadSavedCalib() {
  try {
    const raw = localStorage.getItem(KEYS.INV_CALIB);
    if (!raw) return { ...DEFAULT_CALIB };
    return { ...DEFAULT_CALIB, ...JSON.parse(raw) };
  } catch (e) {
    return { ...DEFAULT_CALIB };
  }
}

function saveCalib() {
  try {
    localStorage.setItem(KEYS.INV_CALIB, JSON.stringify(state.invCalib));
  } catch (e) {
    // 忽略儲存空間例外
  }
}

// ==================== 基礎工具 ====================

function esc(val) {
  return String(val === null || val === undefined ? "" : val)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function fmtMoney(v, dashWhenEmpty = false) {
  if (dashWhenEmpty && (v === "" || v === null || v === undefined)) return "—";
  return "NT$ " + Math.round(num(v)).toLocaleString("en-US");
}

function fmtPlain(v) {
  if (v === "" || v === null || v === undefined) return "—";
  return Math.round(num(v)).toLocaleString("en-US");
}

function todayYMD() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function toROCDate(ymd) {
  const m = String(ymd || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return "";
  const rocY = Number(m[1]) - 1911;
  return `${rocY}.${m[2]}.${m[3]}`;
}

function getStatusObj(name) {
  return (
    state.statuses.find((s) => s["進度名稱"] === name) || {
      進度名稱: name || "未分類",
      莫蘭迪色票: "#6B7280",
      排序權重: 99,
      自動補填結案日: false,
    }
  );
}

function getProjectItems(pid) {
  return state.items.filter((it) => it["Project_ID"] === pid);
}

function computePayInfo(p) {
  const quote = num(p["實際對外報價"]);
  const paid = num(p["已收款項"]);
  const balance = Math.max(0, quote - paid);
  const hasInvoice = String(p["請款單紀錄"] || "").trim() !== "";
  const isInvoicing = p["案件進度"] === "請款中";

  if ((quote > 0 && paid >= quote) || (quote === 0 && paid > 0)) {
    return {
      status: "已收款結清",
      cls: "settled",
      label: "✓ 已入帳",
      balance: 0,
      isSettled: true,
    };
  }
  if (paid > 0 && paid < quote) {
    return {
      status: "部分收款",
      cls: "partial",
      label: `部分收款 · 已收 ${fmtPlain(paid)} / 餘 ${fmtPlain(balance)}`,
      balance,
      isSettled: false,
    };
  }
  if (hasInvoice || isInvoicing) {
    return {
      status: "待收款",
      cls: "pending",
      label: "待收款",
      balance,
      isSettled: false,
    };
  }
  return {
    status: "未請款",
    cls: "unbilled",
    label: "尚未請款",
    balance,
    isSettled: false,
  };
}

function showToast(msg, type = "info", ms = 3200) {
  const stack = $("toastStack");
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transform = "translateY(8px)";
    el.style.transition = "0.22s ease";
    setTimeout(() => el.remove(), 240);
  }, ms);
}

function setBtnLoading(btn, loading, text = "處理中...") {
  if (!btn) return;
  if (loading) {
    btn.dataset.orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner"></span> ${esc(text)}`;
  } else {
    btn.disabled = false;
    if (btn.dataset.orig !== undefined) btn.innerHTML = btn.dataset.orig;
  }
}

function openModal(id) {
  const el = $(id);
  if (el) el.classList.add("open");
}

function closeModal(id) {
  const el = $(id);
  if (el) el.classList.remove("open");
}

// ==================== 主題切換（日照紙感 / 夜間對稿） ====================

function applyTheme(theme) {
  state.theme = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", state.theme);
  localStorage.setItem(KEYS.THEME, state.theme);
  const btn = $("themeToggleBtn");
  if (btn) {
    btn.textContent = state.theme === "dark" ? "☀️ 日照紙感" : "🌙 夜間對稿";
  }
  const sel = $("prefThemeSelect");
  if (sel) sel.value = state.theme;
  // 重新繪製圖表以適配文字顏色
  if (state.projects.length) renderReportsView();
}

// ==================== 雲端資料庫連線（GAS） ====================

async function apiGet(action) {
  const url = new URL(state.apiUrl);
  url.searchParams.set("token", state.token);
  url.searchParams.set("action", action);

  const res = await fetch(url.toString(), { method: "GET", redirect: "follow" });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw new Error("無法讀取雲端資料，請檢查偏好設定中的連線網址。");
  }
  if (!json.ok) {
    const err = new Error(json.message || "連線驗證未通過");
    err.code = json.error;
    err.response = json;
    throw err;
  }
  return json;
}

async function apiPost(action, payload = {}) {
  const res = await fetch(state.apiUrl, {
    method: "POST",
    redirect: "follow",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify({ token: state.token, action, payload }),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (e) {
    throw new Error("雲端儲存回應異常，請稍後再試。");
  }
  if (!json.ok) {
    const err = new Error(json.message || "雲端儲存失敗");
    err.code = json.error;
    err.response = json;
    throw err;
  }
  return json;
}

async function loadAllData(silent = false) {
  const btn = $("refreshBtn");
  if (!silent) setBtnLoading(btn, true, "更新中");
  try {
    const res = await apiGet("getAllData");
    const d = res.data || {};
    state.clients = Array.isArray(d.clients) ? d.clients : [];
    state.projects = Array.isArray(d.projects) ? d.projects : [];
    state.items = Array.isArray(d.items) ? d.items : [];
    state.statuses = Array.isArray(d.statuses) ? d.statuses : [];
    state.lastSyncedAt =
      (res.meta && res.meta.generatedAt && res.meta.generatedAt.slice(11, 16)) ||
      new Date().toTimeString().slice(0, 5);

    $("sidebarSyncText").textContent = `雲端已連線 · ${state.lastSyncedAt}`;
    renderAll();

    if (state.activeProjectId) {
      const exists = state.projects.some((p) => p["Project_ID"] === state.activeProjectId);
      if (exists) renderDrawerContent(state.activeProjectId);
      else closeDrawer();
    }
    return res;
  } finally {
    if (!silent) setBtnLoading(btn, false);
  }
}

// ==================== 全域渲染 ====================

function renderAll() {
  populateDropdowns();
  renderKpiStrip();
  renderProjectsSection();
  renderReportsView();
  renderInvoiceChecklist();
  renderInvoiceCanvas();
  renderClientsView();
  renderStatusesTable();
}

function populateDropdowns() {
  // 進度選單
  const curS = $("filterStatus").value;
  $("filterStatus").innerHTML =
    `<option value="">全部進度 (${state.projects.length})</option>` +
    state.statuses
      .map((s) => {
        const c = state.projects.filter((p) => p["案件進度"] === s["進度名稱"]).length;
        return `<option value="${esc(s["進度名稱"])}">${esc(s["進度名稱"])} (${c})</option>`;
      })
      .join("");
  $("filterStatus").value = curS;

  const contactSet = new Set();
  state.clients.forEach((c) => c["窗口名稱"] && contactSet.add(c["窗口名稱"]));
  state.projects.forEach((p) => p["窗口名稱"] && contactSet.add(p["窗口名稱"]));
  const contacts = Array.from(contactSet);

  const curC = $("filterClient").value;
  $("filterClient").innerHTML =
    `<option value="">全部窗口</option>` +
    contacts.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("") +
    `<option value="__NONE__">未指定窗口</option>`;
  $("filterClient").value = curC;

  const curIC = $("invClientFilter").value;
  $("invClientFilter").innerHTML =
    `<option value="">全部窗口</option>` +
    contacts.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
  $("invClientFilter").value = curIC;

  const stOpts = state.statuses
    .map((s) => `<option value="${esc(s["進度名稱"])}">${esc(s["進度名稱"])}</option>`)
    .join("");
  $("dStatus").innerHTML = stOpts;
  $("npStatus").innerHTML = stOpts;

  $("clientNamesList").innerHTML = contacts.map((c) => `<option value="${esc(c)}"></option>`).join("");
}

// ==================== 1. 案件總覽（KPI + 手風琴卡片 + 看板 + 歷史單價） ====================

function renderKpiStrip() {
  const closedNames = new Set(
    state.statuses.filter((s) => s["自動補填結案日"]).map((s) => s["進度名稱"])
  );
  const activeCount = state.projects.filter((p) => !closedNames.has(p["案件進度"])).length;
  const calCount = state.projects.filter((p) => p["日曆同步狀態"] === "已同步").length;

  let totalQuote = 0;
  let totalPaid = 0;
  let totalDue = 0;
  let dueCnt = 0;

  state.projects.forEach((p) => {
    const q = num(p["實際對外報價"]);
    const paid = num(p["已收款項"]);
    totalQuote += q;
    totalPaid += paid;
    const bal = Math.max(0, q - paid);
    if (bal > 0) {
      totalDue += bal;
      dueCnt++;
    }
  });
  const payPct = totalQuote > 0 ? Math.round((totalPaid / totalQuote) * 100) : 0;

  $("kpiStrip").innerHTML = `
    <div class="kpi-pill-card">
      <div class="kpi-head"><span>進行中案件</span><span>📁</span></div>
      <div class="kpi-val num">${activeCount} <span style="font-size:13px;font-weight:500;color:var(--ink-muted);">/ ${state.projects.length} 件</span></div>
      <div class="kpi-foot">已排入工作表日曆：${calCount} 件</div>
    </div>
    <div class="kpi-pill-card">
      <div class="kpi-head"><span>累積成交報價</span><span>✨</span></div>
      <div class="kpi-val num">${fmtMoney(totalQuote)}</div>
      <div class="kpi-foot">含 ${state.items.length} 筆設計細項</div>
    </div>
    <div class="kpi-pill-card">
      <div class="kpi-head"><span>已實收款項</span><span>🌿</span></div>
      <div class="kpi-val num" style="color:var(--sage);">${fmtMoney(totalPaid)}</div>
      <div class="kpi-foot">收款達成率 ${payPct}%</div>
      <div class="progress-track"><div class="progress-fill" style="width:${payPct}%;"></div></div>
    </div>
    <div class="kpi-pill-card">
      <div class="kpi-head"><span>待收餘額</span><span>⏳</span></div>
      <div class="kpi-val num" style="color:var(--amber);">${fmtMoney(totalDue)}</div>
      <div class="kpi-foot">共 ${dueCnt} 件尚未全額入帳</div>
    </div>
  `;
}

function getFilteredProjects() {
  const kw = ($("projectSearch").value || "").trim().toLowerCase();
  const fStatus = $("filterStatus").value;
  const fPay = $("filterPayStatus").value;
  const fClient = $("filterClient").value;

  return state.projects.filter((p) => {
    if (fStatus && p["案件進度"] !== fStatus) return false;
    if (fPay && computePayInfo(p).status !== fPay) return false;
    if (fClient === "__NONE__" && p["窗口名稱"]) return false;
    if (fClient && fClient !== "__NONE__" && p["窗口名稱"] !== fClient) return false;

    if (kw) {
      const pItems = getProjectItems(p["Project_ID"]);
      const hay = [
        p["Project_ID"],
        p["案件名稱"],
        p["窗口名稱"],
        p["公司抬頭"],
        p["客戶討論備註"],
        ...pItems.map((it) => `${it["所屬分區"]} ${it["細項名稱"]} ${it["規格與備註"]}`),
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(kw)) return false;
    }
    return true;
  });
}

function renderProjectsSection() {
  const list = getFilteredProjects();
  const mode = state.projectsSubMode;

  $("modeAccordionBtn").classList.toggle("active", mode === "accordion");
  $("modeKanbanBtn").classList.toggle("active", mode === "kanban");
  $("modePricingBtn").classList.toggle("active", mode === "pricing");

  $("projectsAccordionList").style.display = mode === "accordion" ? "flex" : "none";
  $("projectsKanbanWrap").style.display = mode === "kanban" ? "grid" : "none";
  $("projectsPricingWrap").style.display = mode === "pricing" ? "block" : "none";

  if (mode === "accordion") renderAccordionCards(list);
  else if (mode === "kanban") renderKanbanBoard(list);
  else renderPricingTable();
}

function renderDeliveryPill(item, type) {
  const needKey = type === "file" ? "需給檔" : "需印刷";
  const doneKey = type === "file" ? "已給檔" : "已印刷";
  const need = !!item[needKey];
  const done = !!item[doneKey];
  const ico = type === "file" ? "📁" : "🖨️";

  let cls = "state-none";
  let text = type === "file" ? `${ico} 給檔` : `${ico} 印刷`;
  let title = type === "file" ? "不需給檔（點擊切換為待給檔）" : "不需印刷（點擊切換為待印刷）";

  if (done) {
    cls = "state-done";
    text = type === "file" ? `${ico} 已給檔` : `${ico} 已印刷`;
    title = type === "file" ? "已給檔完成（點擊重設）" : "已送印完成（點擊重設）";
  } else if (need) {
    cls = "state-todo";
    text = type === "file" ? `${ico} 待給檔` : `${ico} 待印刷`;
    title = type === "file" ? "待給檔（點擊標記已給檔）" : "待送印（點擊標記已印刷）";
  }

  return `<button class="delivery-pill ${cls}" type="button" title="${esc(title)}" data-delivery-toggle="${esc(item["Item_ID"])}" data-delivery-type="${type}">${text}</button>`;
}

function renderGroupedItemsHtml(projectId, showEditButtons = false) {
  const pItems = getProjectItems(projectId);
  if (!pItems.length) {
    return `<div class="empty-state" style="padding:20px;font-size:13px;">尚無設計細項，點擊案件進入詳情即可新增。</div>`;
  }

  const groups = new Map();
  pItems.forEach((it) => {
    const k = it["所屬分區"] || "";
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it);
  });

  const sortedKeys = Array.from(groups.keys()).sort((a, b) => {
    if (a === "") return -1;
    if (b === "") return 1;
    return a.localeCompare(b, "zh-Hant");
  });

  return sortedKeys
    .map((zKey) => {
      const list = groups.get(zKey);
      const doneCnt = list.filter((it) => it["是否完成"]).length;
      const sum = list.reduce(
        (acc, it) => acc + (num(it["內部估計費用"]) || num(it["數量"]) * num(it["單價"])),
        0
      );
      const heading = zKey ? `📍 ${zKey}` : "📌 主案直屬細項";

      const linesHtml = list
        .map((it) => {
          const cost =
            it["內部估計費用"] !== ""
              ? num(it["內部估計費用"])
              : it["數量"] !== "" && it["單價"] !== ""
              ? num(it["數量"]) * num(it["單價"])
              : "";
          return `
            <div class="item-line ${it["是否完成"] ? "done" : ""}">
              <input class="item-check" type="checkbox" data-toggle-item="${esc(it["Item_ID"])}" ${it["是否完成"] ? "checked" : ""} />
              <div class="item-info">
                <div class="item-title">${esc(it["細項名稱"])}</div>
                <div class="item-sub">
                  ${cost !== "" ? `<span class="num">${fmtMoney(cost)}</span>` : ""}
                  ${it["規格與備註"] ? `<span>${esc(it["規格與備註"])}</span>` : ""}
                  ${
                    it["完稿圖檔雲端連結"]
                      ? `<a href="${esc(it["完稿圖檔雲端連結"])}" target="_blank" rel="noopener">↗ 完稿連結</a>`
                      : ""
                  }
                </div>
              </div>
              <div class="item-right">
                ${renderDeliveryPill(it, "file")}
                ${renderDeliveryPill(it, "print")}
                ${
                  showEditButtons
                    ? `<button class="btn btn-ghost btn-sm" type="button" title="編輯細項" data-edit-item="${esc(it["Item_ID"])}">✏️</button>
                       <button class="btn btn-ghost btn-sm" type="button" title="刪除細項" data-delete-item="${esc(it["Item_ID"])}">🗑️</button>`
                    : ""
                }
              </div>
            </div>
          `;
        })
        .join("");

      return `
        <div class="zone-box">
          <div class="zone-title-bar">
            <span>${esc(heading)}</span>
            <span class="num">${doneCnt}/${list.length} 完成 · ${fmtMoney(sum)}</span>
          </div>
          ${linesHtml}
        </div>
      `;
    })
    .join("");
}

function renderAccordionCards(list) {
  const wrap = $("projectsAccordionList");
  if (!list.length) {
    wrap.innerHTML = `<div class="surface-card empty-state">目前沒有符合篩選條件的案件</div>`;
    return;
  }

  wrap.innerHTML = list
    .map((p) => {
      const pid = p["Project_ID"];
      const st = getStatusObj(p["案件進度"]);
      const pay = computePayInfo(p);
      const pItems = getProjectItems(pid);
      const doneCnt = pItems.filter((it) => it["是否完成"]).length;
      const expanded = state.expandedProjectIds.has(pid);

      const est = num(p["細項估價加總"]);
      const quote = num(p["實際對外報價"]);
      const isOverBudget = quote > 0 && est > quote;

      const isCalOn = p["日曆同步狀態"] === "已同步";
      const dateStr = p["預計死線"] || p["結案日期"] || "";
      const dateLabel = p["預計死線"] ? `死線 ${p["預計死線"]}` : p["結案日期"] ? `結案 ${p["結案日期"]}` : "";

      const popOpen = state.openStatusPopoverId === pid;
      const popoverHtml = popOpen
        ? `<div class="status-popover" onclick="event.stopPropagation()">
             ${state.statuses
               .map(
                 (opt) => `
                   <button class="status-pop-option" type="button" data-pick-status="${esc(opt["進度名稱"])}" data-pid="${esc(pid)}">
                     <span class="status-pop-dot" style="background:${esc(opt["莫蘭迪色票"])};"></span>
                     <span>${esc(opt["進度名稱"])}</span>
                   </button>
                 `
               )
               .join("")}
           </div>`
        : "";

      const todoDeliveries = pItems.filter(
        (it) => (it["需給檔"] && !it["已給檔"]) || (it["需印刷"] && !it["已印刷"])
      ).length;

      return `
        <article class="proj-card ${expanded ? "expanded" : ""} ${pay.isSettled ? "settled" : ""}">
          <div class="proj-card-head" data-open-drawer="${esc(pid)}">
            <button class="accordion-btn ${pItems.length ? "" : "no-children"}" type="button"
              data-toggle-accordion="${esc(pid)}"
              title="${pItems.length ? "原地展開／收起設計細項" : "此為單件案（無子細項）"}">
              <span class="chev">▸</span>
            </button>

            <div class="proj-card-main">
              <div class="proj-card-row1">
                <div class="proj-card-title-group">
                  <span class="proj-title">${esc(p["案件名稱"])}</span>
                  <div class="status-pill-wrap" onclick="event.stopPropagation()">
                    <button class="status-pill-btn" type="button" data-open-status-pop="${esc(pid)}" style="background:${esc(st["莫蘭迪色票"])};">
                      <span>${esc(p["案件進度"] || "未分類")}</span>
                      <span style="font-size:10px;opacity:0.85;">▾</span>
                    </button>
                    ${popoverHtml}
                  </div>
                  ${isOverBudget ? `<span class="overbudget-chip">⚠ 估價超支</span>` : ""}
                </div>

                <span class="pay-badge ${pay.cls} num">${esc(pay.label)}</span>
              </div>

              <div class="proj-sub-meta">
                <span>${esc([p["窗口名稱"], p["公司抬頭"]].filter(Boolean).join(" · ") || "未指定窗口")}</span>
                <span class="num">對外報價 <strong>${fmtMoney(quote, true)}</strong></span>
                ${est > 0 ? `<span class="num">內部估價 ${fmtPlain(est)}</span>` : ""}
                ${
                  pItems.length
                    ? `<span class="num">細項 <strong>${doneCnt}/${pItems.length}</strong>${todoDeliveries ? ` · 待交付 ${todoDeliveries}` : ""}</span>`
                    : `<span>單件案</span>`
                }
                ${dateLabel ? `<span class="num">${esc(dateLabel)}</span>` : ""}
                <span class="cal-chip ${isCalOn ? "on" : "off"}">${isCalOn ? "📅 已排入工作表日曆" : "尚未排入日曆"}</span>
              </div>
            </div>
          </div>

          ${
            pItems.length
              ? `<div class="proj-accordion-body">
                   ${renderGroupedItemsHtml(pid, false)}
                 </div>`
              : ""
          }
        </article>
      `;
    })
    .join("");
}

function renderKanbanBoard(list) {
  const wrap = $("projectsKanbanWrap");
  wrap.innerHTML = state.statuses
    .map((st) => {
      const col = list.filter((p) => p["案件進度"] === st["進度名稱"]);
      const sum = col.reduce((a, p) => a + num(p["實際對外報價"]), 0);
      const cards = col.length
        ? col
            .map((p) => {
              const pay = computePayInfo(p);
              const items = getProjectItems(p["Project_ID"]);
              const done = items.filter((it) => it["是否完成"]).length;
              return `
                <div class="kanban-card ${pay.isSettled ? "settled" : ""}" data-open-drawer="${esc(p["Project_ID"])}">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px;">
                    <span style="font-size:11.5px;color:var(--ink-muted);">${esc([p["窗口名稱"], p["公司抬頭"]].filter(Boolean).join(" · ") || "未指定")}</span>
                    <span class="pay-badge ${pay.cls}" style="font-size:10.5px;padding:2px 8px;">${esc(pay.status === "部分收款" ? "部分收款" : pay.label)}</span>
                  </div>
                  <div style="font-weight:700;margin-bottom:8px;">${esc(p["案件名稱"])}</div>
                  <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink-secondary);">
                    <span class="num" style="font-weight:600;color:var(--ink-primary);">${fmtMoney(p["實際對外報價"], true)}</span>
                    <span class="num">${items.length ? `${done}/${items.length} 細項` : "單件案"}</span>
                  </div>
                </div>
              `;
            })
            .join("")
        : `<div class="empty-state" style="padding:20px 6px;font-size:12.5px;">尚無案件</div>`;

      return `
        <div class="kanban-col">
          <div class="kanban-head" style="border-bottom-color:${esc(st["莫蘭迪色票"])};">
            <span><span class="status-pop-dot" style="display:inline-block;background:${esc(st["莫蘭迪色票"])};margin-right:6px;"></span>${esc(st["進度名稱"])} (${col.length})</span>
            <span class="num" style="font-size:12px;color:var(--ink-secondary);">${fmtMoney(sum)}</span>
          </div>
          ${cards}
        </div>
      `;
    })
    .join("");
}

function renderPricingTable() {
  const kw = ($("projectSearch").value || "").trim().toLowerCase();
  const projMap = new Map(state.projects.map((p) => [p["Project_ID"], p]));

  const filtered = state.items.filter((it) => {
    if (!kw) return true;
    const p = projMap.get(it["Project_ID"]);
    const txt = [it["細項名稱"], it["所屬分區"], it["規格與備註"], p ? p["案件名稱"] : ""]
      .join(" ")
      .toLowerCase();
    return txt.includes(kw);
  });

  const prices = filtered
    .map((it) => num(it["內部估計費用"]) || num(it["數量"]) * num(it["單價"]))
    .filter((v) => v > 0);
  const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;

  $("pricingStatsText").textContent = prices.length
    ? `共 ${filtered.length} 筆｜參考均價 ${fmtMoney(avg)}（${fmtPlain(Math.min(...prices))} ～ ${fmtPlain(Math.max(...prices))}）`
    : `共 ${filtered.length} 筆`;

  $("pricingTableBody").innerHTML = filtered.length
    ? filtered
        .map((it) => {
          const p = projMap.get(it["Project_ID"]);
          const cost = num(it["內部估計費用"]) || num(it["數量"]) * num(it["單價"]);
          return `
            <tr style="cursor:pointer;" data-open-drawer="${esc(it["Project_ID"])}">
              <td style="font-weight:600;">${esc(it["細項名稱"])}</td>
              <td>${esc(p ? p["案件名稱"] : "")}</td>
              <td>${esc(it["所屬分區"] || "—")}</td>
              <td class="num" style="text-align:right;font-weight:600;">${cost ? fmtMoney(cost) : "—"}</td>
              <td style="color:var(--ink-secondary);">${esc(it["規格與備註"] || "—")}</td>
              <td onclick="event.stopPropagation()">
                <div style="display:flex;gap:5px;flex-wrap:wrap;">
                  ${renderDeliveryPill(it, "file")}
                  ${renderDeliveryPill(it, "print")}
                </div>
              </td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="6" class="empty-state">找不到相符的歷史細項</td></tr>`;
}

// ==================== 詳情抽屜（桌機右側滑出 / 手機 Bottom Sheet） ====================

function openDrawer(projectId) {
  state.activeProjectId = projectId;
  state.openStatusPopoverId = null;
  renderDrawerContent(projectId);
  $("drawerBackdrop").classList.add("open");
  $("projectDrawer").classList.add("open");
  $("projectDrawer").setAttribute("aria-hidden", "false");
}

function closeDrawer() {
  state.activeProjectId = null;
  $("drawerBackdrop").classList.remove("open");
  $("projectDrawer").classList.remove("open");
  $("projectDrawer").setAttribute("aria-hidden", "true");
  closeDarkCalendar();
}

function renderDrawerContent(projectId) {
  const p = state.projects.find((x) => x["Project_ID"] === projectId);
  if (!p) return;

  const pay = computePayInfo(p);
  $("drawerHeaderMeta").innerHTML = `<span class="pay-badge ${pay.cls}" style="padding:2px 9px;font-size:11.5px;">${esc(pay.label)}</span>`;
  $("drawerProjectTitle").textContent = p["案件名稱"];

  $("dName").value = p["案件名稱"] || "";
  $("dContact").value = p["窗口名稱"] || "";
  $("dCompany").value = p["公司抬頭"] || "";
  $("dStatus").value = p["案件進度"] || "";
  $("dEstSum").value = p["細項估價加總"] !== "" ? p["細項估價加總"] : "";
  $("dQuote").value = p["實際對外報價"] !== "" ? p["實際對外報價"] : "";
  $("dPaid").value = p["已收款項"] !== "" ? p["已收款項"] : "";
  $("dStartDate").value = p["接案日期"] || "";
  $("dDeadline").value = p["預計死線"] || "";
  $("dCloseDate").value = p["結案日期"] || "";
  $("dDriveUrl").value = p["專案雲端資料夾連結"] || "";
  $("dNotes").value = p["客戶討論備註"] || "";
  $("dInvoiceLog").value = p["請款單紀錄"] || "";
  updateDriveLinkPreview();

  // 左側細項估價 vs 右側實際報價 ＋ 超支磚紅警示燈
  const est = num(p["細項估價加總"]);
  const quote = num(p["實際對外報價"]);
  const diff = quote - est;
  const overBudget = quote > 0 && est > quote;

  const cg = $("drawerCompareGrid");
  cg.className = `compare-grid ${overBudget ? "overbudget" : ""}`;
  cg.innerHTML = `
    <div>
      <small>細項估價拆解加總</small>
      <strong class="num">${fmtMoney(est)}</strong>
    </div>
    <div>
      <small>實際對外報價</small>
      <strong class="num">${fmtMoney(quote)}</strong>
    </div>
    <div>
      <small>${overBudget ? "⚠ 超支警示（報價低於估價）" : "預估毛利空間"}</small>
      <strong class="num" style="color:${overBudget ? "var(--brick)" : "var(--sage)"};">
        ${diff > 0 ? "+" : ""}${fmtMoney(diff)}
      </strong>
    </div>
  `;

  // 工作表日曆獨立手動開關
  const isCalOn = p["日曆同步狀態"] === "已同步";
  const badge = $("drawerCalBadge");
  badge.className = `cal-chip ${isCalOn ? "on" : "off"}`;
  badge.textContent = isCalOn ? "● 已排入工作表日曆" : "○ 尚未排入日曆";

  const targetDate = p["預計死線"] || p["結案日期"];
  $("drawerCalHint").innerHTML = targetDate
    ? `全天排程標題：<strong>[${esc(p["案件名稱"])}] 死線</strong>（日期：<strong>${esc(targetDate)}</strong>）`
    : `<span style="color:var(--amber);">請先在下方選擇「預計死線」或「結案日期」，即可手動排入工作表日曆。</span>`;
  $("cancelCalBtn").disabled = !isCalOn;

  // 細項分區與自動補全
  const pItems = getProjectItems(projectId);
  const doneCnt = pItems.filter((it) => it["是否完成"]).length;
  $("drawerItemsCount").textContent = `已完成 ${doneCnt} / ${pItems.length} 筆`;
  const zones = Array.from(new Set(pItems.map((it) => it["所屬分區"]).filter(Boolean)));
  $("zoneNamesList").innerHTML = zones.map((z) => `<option value="${esc(z)}"></option>`).join("");
  $("drawerItemsContainer").innerHTML = renderGroupedItemsHtml(projectId, true);
}

function updateDriveLinkPreview() {
  const url = ($("dDriveUrl").value || "").trim();
  const a = $("dDriveOpenLink");
  if (url && /^https?:\/\//i.test(url)) {
    a.href = url;
    a.style.display = "inline";
  } else {
    a.style.display = "none";
  }
}

// ==================== 深色極簡月曆選取器 ====================

function openDarkCalendar(inputEl) {
  state.dcalTargetInput = inputEl;
  const curVal = (inputEl.value || "").trim();
  const m = curVal.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    state.dcalYear = Number(m[1]);
    state.dcalMonth = Number(m[2]) - 1;
  } else {
    const now = new Date();
    state.dcalYear = now.getFullYear();
    state.dcalMonth = now.getMonth();
  }

  renderDarkCalendarDays();
  const pop = $("darkCalendarPopover");
  pop.classList.add("open");

  const rect = inputEl.getBoundingClientRect();
  const popW = 286;
  const popH = 325;
  let left = rect.left;
  let top = rect.bottom + 8;
  if (left + popW > window.innerWidth - 12) left = window.innerWidth - popW - 12;
  if (left < 12) left = 12;
  if (top + popH > window.innerHeight - 12) top = Math.max(12, rect.top - popH - 8);

  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}

function closeDarkCalendar() {
  $("darkCalendarPopover").classList.remove("open");
  state.dcalTargetInput = null;
}

function renderDarkCalendarDays() {
  const y = state.dcalYear;
  const m = state.dcalMonth;
  $("dcalTitle").textContent = `${y} 年 ${m + 1} 月`;

  const firstDay = new Date(y, m, 1).getDay();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const prevDays = new Date(y, m, 0).getDate();

  const today = todayYMD();
  const selected = state.dcalTargetInput ? (state.dcalTargetInput.value || "").trim() : "";

  let html = "";
  for (let i = firstDay - 1; i >= 0; i--) {
    html += `<button class="dcal-day muted" type="button" disabled>${prevDays - i}</button>`;
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const ymd = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const cls = ["dcal-day"];
    if (ymd === today) cls.push("today");
    if (ymd === selected) cls.push("selected");
    html += `<button class="${cls.join(" ")}" type="button" data-dcal-pick="${ymd}">${d}</button>`;
  }
  $("dcalDays").innerHTML = html;
}

function commitDarkCalendarValue(ymd) {
  if (!state.dcalTargetInput) return;
  const el = state.dcalTargetInput;
  el.value = ymd;
  el.dispatchEvent(new Event("input", { bubbles: true }));
  el.dispatchEvent(new Event("change", { bubbles: true }));
  closeDarkCalendar();
}

// ==================== 2. 業績財報（年度與客戶多維分析） ====================

function getProjectYear(p) {
  const dateStr = p["接案日期"] || p["結案日期"] || p["預計死線"] || "";
  const m = dateStr.match(/^(\d{4})/);
  return m ? m[1] : "未填年度";
}

function getProjectClientGroupLabel(p) {
  return p["公司抬頭"] || p["窗口名稱"] || "直客／未分類";
}

function getReportFilteredProjects() {
  return state.projects.filter((p) => {
    const y = getProjectYear(p);
    if (state.reportSelectedYears.size > 0 && !state.reportSelectedYears.has(y)) {
      return false;
    }
    if (state.reportSelectedClients.size > 0) {
      const matchContact = p["窗口名稱"] && state.reportSelectedClients.has(p["窗口名稱"]);
      const matchUnit = p["公司抬頭"] && state.reportSelectedClients.has(p["公司抬頭"]);
      const matchFallback =
        !p["窗口名稱"] && !p["公司抬頭"] && state.reportSelectedClients.has("直客／未分類");
      if (!matchContact && !matchUnit && !matchFallback) return false;
    }
    return true;
  });
}

function renderReportsView() {
  // 年度膠囊
  const yearSet = new Set();
  state.projects.forEach((p) => yearSet.add(getProjectYear(p)));
  const years = Array.from(yearSet).sort().reverse();

  const allYearsActive = state.reportSelectedYears.size === 0;
  $("reportYearChips").innerHTML =
    `<button class="filter-chip ${allYearsActive ? "active" : ""}" type="button" data-rep-year="__ALL__">全部年度</button>` +
    years
      .map(
        (y) =>
          `<button class="filter-chip num ${state.reportSelectedYears.has(y) ? "active" : ""}" type="button" data-rep-year="${esc(y)}">${esc(y)}</button>`
      )
      .join("");

  // 窗口與客戶單位複選膠囊
  const clientTagSet = new Set();
  state.clients.forEach((c) => c["窗口名稱"] && clientTagSet.add(c["窗口名稱"]));
  state.projects.forEach((p) => {
    if (p["窗口名稱"]) clientTagSet.add(p["窗口名稱"]);
    if (p["公司抬頭"]) clientTagSet.add(p["公司抬頭"]);
    if (!p["窗口名稱"] && !p["公司抬頭"]) clientTagSet.add("直客／未分類");
  });
  const clientTags = Array.from(clientTagSet);

  $("reportClientChips").innerHTML = clientTags
    .map(
      (name) =>
        `<button class="filter-chip ${state.reportSelectedClients.has(name) ? "active" : ""}" type="button" data-rep-client="${esc(name)}">${esc(name)}</button>`
    )
    .join("");

  const list = getReportFilteredProjects();

  // 4 張財務摘要卡
  const totalQuote = list.reduce((a, p) => a + num(p["實際對外報價"]), 0);
  const totalPaid = list.reduce((a, p) => a + num(p["已收款項"]), 0);
  const totalUnpaid = list.reduce((a, p) => a + Math.max(0, num(p["實際對外報價"]) - num(p["已收款項"])), 0);
  const avgPerProject = list.length ? totalQuote / list.length : 0;
  const rate = totalQuote > 0 ? Math.round((totalPaid / totalQuote) * 100) : 0;

  $("reportKpiGrid").innerHTML = `
    <div class="kpi-pill-card">
      <div class="kpi-head"><span>總成交業績</span><span>💰</span></div>
      <div class="kpi-val num">${fmtMoney(totalQuote)}</div>
      <div class="kpi-foot">共計 ${list.length} 件專案</div>
    </div>
    <div class="kpi-pill-card">
      <div class="kpi-head"><span>已實收金額</span><span>🌿</span></div>
      <div class="kpi-val num" style="color:var(--sage);">${fmtMoney(totalPaid)}</div>
      <div class="kpi-foot">實收比例 ${rate}%</div>
    </div>
    <div class="kpi-pill-card">
      <div class="kpi-head"><span>未收帳款餘額</span><span>⏳</span></div>
      <div class="kpi-val num" style="color:var(--amber);">${fmtMoney(totalUnpaid)}</div>
      <div class="kpi-foot">對帳催收追蹤金額</div>
    </div>
    <div class="kpi-pill-card">
      <div class="kpi-head"><span>平均單案客單價</span><span>📈</span></div>
      <div class="kpi-val num" style="color:var(--slate);">${fmtMoney(avgPerProject)}</div>
      <div class="kpi-foot">依篩選條件即時計算</div>
    </div>
  `;

  // 圖表 1：客戶業績貢獻佔比橫向長條排行
  const groupTotals = new Map();
  list.forEach((p) => {
    const label = getProjectClientGroupLabel(p);
    const cur = groupTotals.get(label) || { amount: 0, count: 0 };
    cur.amount += num(p["實際對外報價"]);
    cur.count += 1;
    groupTotals.set(label, cur);
  });
  const ranked = Array.from(groupTotals.entries()).sort((a, b) => b[1].amount - a[1].amount);
  const maxAmt = ranked.length ? Math.max(...ranked.map((r) => r[1].amount), 1) : 1;

  $("reportClientRankChart").innerHTML = ranked.length
    ? ranked
        .map(([name, info]) => {
          const share = totalQuote > 0 ? Math.round((info.amount / totalQuote) * 100) : 0;
          const widthPct = Math.max(4, Math.round((info.amount / maxAmt) * 100));
          return `
            <div class="rank-row">
              <div class="rank-head">
                <span style="font-weight:600;">${esc(name)} <span style="color:var(--ink-muted);font-weight:400;">(${info.count} 件)</span></span>
                <span class="num"><strong>${fmtMoney(info.amount)}</strong> <span style="color:var(--ink-muted);">· ${share}%</span></span>
              </div>
              <div class="rank-bar-bg"><div class="rank-bar-fill" style="width:${widthPct}%;"></div></div>
            </div>
          `;
        })
        .join("")
    : `<div class="empty-state" style="padding:28px;">尚無業績資料</div>`;

  // 圖表 2：1–12 月份接案業績趨勢圖（純 SVG）
  const monthlyQuote = new Array(12).fill(0);
  const monthlyPaid = new Array(12).fill(0);
  list.forEach((p) => {
    const ds = p["接案日期"] || p["結案日期"] || "";
    const m = ds.match(/^\d{4}-(\d{2})/);
    if (m) {
      const idx = Number(m[1]) - 1;
      if (idx >= 0 && idx < 12) {
        monthlyQuote[idx] += num(p["實際對外報價"]);
        monthlyPaid[idx] += num(p["已收款項"]);
      }
    }
  });

  const maxM = Math.max(...monthlyQuote, 10000);
  const svgW = 580;
  const svgH = 225;
  const padL = 16;
  const padR = 16;
  const padT = 26;
  const padB = 30;
  const plotH = svgH - padT - padB;
  const slotW = (svgW - padL - padR) / 12;
  const barW = Math.min(22, slotW * 0.52);

  const isDark = state.theme === "dark";
  const labelFill = isDark ? "#a4abb5" : "#5e656e";
  const gridStroke = isDark ? "rgba(255,255,255,0.08)" : "rgba(42,47,53,0.08)";
  const quoteBarFill = isDark ? "rgba(100,153,187,0.45)" : "rgba(74,124,155,0.34)";
  const paidBarFill = isDark ? "#629d80" : "#4e8068";

  let barsSvg = "";
  const linePts = [];
  for (let i = 0; i < 12; i++) {
    const cx = padL + slotW * i + slotW / 2;
    const qH = Math.round((monthlyQuote[i] / maxM) * plotH);
    const pH = Math.round((monthlyPaid[i] / maxM) * plotH);
    const qY = padT + plotH - qH;
    const pY = padT + plotH - pH;
    linePts.push(`${cx},${qY}`);

    const valLabel =
      monthlyQuote[i] >= 10000
        ? (monthlyQuote[i] / 10000).toFixed(1).replace(/\.0$/, "") + "萬"
        : monthlyQuote[i] > 0
        ? Math.round(monthlyQuote[i] / 1000) + "k"
        : "";

    barsSvg += `
      <rect x="${cx - barW / 2}" y="${qY}" width="${barW}" height="${Math.max(2, qH)}" rx="5" fill="${quoteBarFill}">
        <title>${i + 1}月 成交報價：${fmtMoney(monthlyQuote[i])} / 已收：${fmtMoney(monthlyPaid[i])}</title>
      </rect>
      ${pH > 0 ? `<rect x="${cx - barW / 2}" y="${pY}" width="${barW}" height="${pH}" rx="5" fill="${paidBarFill}"></rect>` : ""}
      ${valLabel ? `<text x="${cx}" y="${qY - 6}" text-anchor="middle" font-size="10" fill="${labelFill}">${valLabel}</text>` : ""}
      <text x="${cx}" y="${svgH - 8}" text-anchor="middle" font-size="11" fill="${labelFill}">${i + 1}月</text>
    `;
  }

  $("reportMonthlyTrendChart").innerHTML = `
    <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%;height:auto;display:block;">
      <line x1="${padL}" y1="${padT + plotH}" x2="${svgW - padR}" y2="${padT + plotH}" stroke="${gridStroke}" stroke-width="1"/>
      <line x1="${padL}" y1="${padT + plotH / 2}" x2="${svgW - padR}" y2="${padT + plotH / 2}" stroke="${gridStroke}" stroke-dasharray="4 4"/>
      ${barsSvg}
      <polyline fill="none" stroke="${paidBarFill}" stroke-width="2" stroke-opacity="0.55" points="${linePts.join(" ")}"/>
    </svg>
    <div style="display:flex;gap:14px;justify-content:flex-end;font-size:11.5px;color:var(--ink-muted);margin-top:6px;">
      <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${quoteBarFill};margin-right:4px;"></span>當月成交報價</span>
      <span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${paidBarFill};margin-right:4px;"></span>已實收款項</span>
    </div>
  `;

  // 明細表
  $("reportTableCount").textContent = `共 ${list.length} 筆案件`;
  $("reportTableBody").innerHTML = list.length
    ? list
        .map((p) => {
          const pay = computePayInfo(p);
          const st = getStatusObj(p["案件進度"]);
          return `
            <tr style="cursor:pointer;" data-open-drawer="${esc(p["Project_ID"])}">
              <td class="num">${esc(p["接案日期"] || "—")}</td>
              <td style="font-weight:600;">${esc(p["案件名稱"])}</td>
              <td>${esc([p["窗口名稱"], p["公司抬頭"]].filter(Boolean).join(" · ") || "—")}</td>
              <td><span class="status-pill-btn" style="background:${esc(st["莫蘭迪色票"])};padding:2px 9px;font-size:11.5px;cursor:default;">${esc(p["案件進度"])}</span></td>
              <td><span class="pay-badge ${pay.cls}" style="font-size:11.5px;">${esc(pay.status)}</span></td>
              <td class="num" style="text-align:right;font-weight:600;">${fmtMoney(p["實際對外報價"], true)}</td>
              <td class="num" style="text-align:right;color:var(--sage);">${fmtMoney(p["已收款項"])}</td>
              <td class="num" style="text-align:right;color:${pay.balance > 0 ? "var(--amber)" : "var(--ink-muted)"};">${fmtMoney(pay.balance)}</td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="8" class="empty-state">目前篩選條件下沒有案件</td></tr>`;
}

function exportReportCsv() {
  const list = getReportFilteredProjects();
  if (!list.length) {
    showToast("目前沒有可匯出的案件明細", "warning");
    return;
  }
  const headers = ["接案日期", "案件代碼", "案件名稱", "窗口名稱", "公司抬頭", "案件進度", "帳務狀態", "實際對外報價", "已收款項", "未收餘額", "結案日期"];
  const rows = list.map((p) => {
    const pay = computePayInfo(p);
    return [
      p["接案日期"],
      p["Project_ID"],
      p["案件名稱"],
      p["窗口名稱"],
      p["公司抬頭"],
      p["案件進度"],
      pay.status,
      num(p["實際對外報價"]),
      num(p["已收款項"]),
      pay.balance,
      p["結案日期"],
    ]
      .map((cell) => `"${String(cell === undefined ? "" : cell).replace(/"/g, '""')}"`)
      .join(",");
  });
  const csv = "\uFEFF" + [headers.join(","), ...rows].join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `宅在家_業績對帳報表_${todayYMD().replace(/-/g, "")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("已匯出 CSV 對帳報表", "success");
}

// ==================== 3. 橫式請款單套版中心 ====================

function probeDefaultInvoiceTemplate() {
  // 1. 優先讀取使用者先前載入並記憶於瀏覽器的空白底圖
  const savedBg = localStorage.getItem(KEYS.INV_BG);
  if (savedBg) {
    const img = new Image();
    img.onload = () => {
      state.invBgImage = img;
      state.invBgSourceLabel = "已載入本機記憶空白請款單底圖";
      $("invBgStatus").textContent = state.invBgSourceLabel;
      renderInvoiceCanvas();
    };
    img.src = savedBg;
    return;
  }

  // 2. 自動偵測專案資料夾常見空白底圖檔名
  const candidates = ["空白請款單.png", "請款單底圖.png", "空白請款單.jpg", "invoice_template.png"];
  let idx = 0;
  function tryNext() {
    if (idx >= candidates.length) return;
    const fname = candidates[idx++];
    const img = new Image();
    img.onload = () => {
      state.invBgImage = img;
      state.invBgSourceLabel = `已自動偵測專案底圖：${fname}`;
      $("invBgStatus").textContent = state.invBgSourceLabel;
      renderInvoiceCanvas();
    };
    img.onerror = tryNext;
    img.src = fname;
  }
  tryNext();
}

function getClientByContact(contactName) {
  return state.clients.find((c) => c["窗口名稱"] === contactName) || null;
}

function buildInvoiceRows() {
  const selectedProjects = state.projects.filter((p) => state.invSelectedIds.has(p["Project_ID"]));
  const defaultRemark = ($("invDefaultRemark").value || "").trim();
  const rows = [];

  if (state.invMode === "B") {
    // 模式 B：單案統包請款（僅列細項名稱，隱藏單項金額，僅底部顯示總合計）
    selectedProjects.forEach((p) => {
      const pItems = getProjectItems(p["Project_ID"]);
      if (pItems.length) {
        pItems.forEach((it) => {
          const label = it["所屬分區"] ? `${it["所屬分區"]}｜${it["細項名稱"]}` : it["細項名稱"];
          rows.push({ name: label, qty: "", unit: "", total: "", remark: "" });
        });
      } else {
        rows.push({ name: p["案件名稱"], qty: "", unit: "", total: "", remark: "" });
      }
    });
    const grandTotal = selectedProjects.reduce((acc, p) => {
      const q = num(p["實際對外報價"]);
      const paid = num(p["已收款項"]);
      return acc + (q > paid ? q - paid : q);
    }, 0);
    return { rows, grandTotal, selectedProjects };
  }

  // 模式 A：多案合併明細
  let grandTotal = 0;
  selectedProjects.forEach((p) => {
    const clientObj = getClientByContact(p["窗口名稱"]);
    const remark =
      defaultRemark ||
      p["公司抬頭"] ||
      (clientObj && clientObj["備註簡稱"]) ||
      p["窗口名稱"] ||
      "";
    const pItems = getProjectItems(p["Project_ID"]);
    const projQuote = num(p["實際對外報價"]);
    const projPaid = num(p["已收款項"]);
    const projDue = projQuote > projPaid ? projQuote - projPaid : projQuote;

    if (state.invMergeByProject || !pItems.length) {
      grandTotal += projDue;
      rows.push({
        name: p["案件名稱"],
        qty: 1,
        unit: projDue,
        total: projDue,
        remark,
      });
    } else {
      let itemsSum = 0;
      pItems.forEach((it) => {
        const qty = it["數量"] !== "" ? num(it["數量"]) : 1;
        const lineTotal =
          it["內部估計費用"] !== ""
            ? num(it["內部估計費用"])
            : num(it["數量"]) * num(it["單價"]);
        const unitP = it["單價"] !== "" ? num(it["單價"]) : qty > 0 ? Math.round(lineTotal / qty) : lineTotal;
        itemsSum += lineTotal;
        rows.push({
          name: `${p["案件名稱"]}｜${it["細項名稱"]}`,
          qty,
          unit: unitP,
          total: lineTotal,
          remark,
        });
      });
      grandTotal += itemsSum > 0 ? itemsSum : projDue;
    }
  });

  return { rows, grandTotal, selectedProjects };
}

function renderInvoiceChecklist() {
  if (!$("invDate").value) $("invDate").value = todayYMD();

  const filterContact = $("invClientFilter").value;
  const list = state.projects.filter((p) => !filterContact || p["窗口名稱"] === filterContact);
  const box = $("invProjectChecklist");

  box.innerHTML = list.length
    ? list
        .map((p) => {
          const pid = p["Project_ID"];
          const checked = state.invSelectedIds.has(pid);
          const pay = computePayInfo(p);
          return `
            <label style="display:flex;align-items:flex-start;gap:8px;padding:7px 8px;border-radius:9px;cursor:pointer;${checked ? "background:var(--sage-soft);" : ""}">
              <input type="checkbox" data-inv-check="${esc(pid)}" ${checked ? "checked" : ""} style="margin-top:3px;accent-color:var(--sage);" />
              <div style="flex:1;min-width:0;">
                <div style="font-weight:600;font-size:13px;">${esc(p["案件名稱"])}</div>
                <div style="font-size:11.5px;color:var(--ink-secondary);display:flex;justify-content:space-between;gap:6px;">
                  <span>${esc([p["窗口名稱"], p["公司抬頭"]].filter(Boolean).join(" · ") || "未指定")}</span>
                  <span class="num">${fmtMoney(p["實際對外報價"], true)}</span>
                </div>
                ${p["請款單紀錄"] ? `<div style="font-size:11px;color:var(--amber);">已有請款紀錄</div>` : ""}
              </div>
            </label>
          `;
        })
        .join("")
    : `<div class="empty-state" style="padding:18px;font-size:12.5px;">尚無案件</div>`;
}

function drawBuiltinInvoiceBackdrop(ctx, w, h) {
  ctx.fillStyle = "#fcfbf8";
  ctx.fillRect(0, 0, w, h);

  // 外框細線
  ctx.strokeStyle = "#d5cfc4";
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  // 右上品牌標頭
  ctx.fillStyle = "#2b3036";
  ctx.textAlign = "right";
  ctx.font = '600 28px "Noto Serif TC", "PMingLiU", serif';
  ctx.fillText("宅在家 × 企劃設計", w - 95, 118);
  ctx.fillStyle = "#7a818a";
  ctx.font = '500 14px "Plus Jakarta Sans", sans-serif';
  ctx.fillText("MARCOM & DESIGN  ·  請 款 單", w - 95, 146);

  // 8 條橫式表格線（依據目前座標微調器位置動態對齊）
  const c = state.invCalib;
  const startX = (c.tableX / 100) * w;
  const endX = w - 95;
  const startY = (c.tableY / 100) * h;
  const rowPx = (c.rowH / 100) * h;

  // 表頭列
  const headY = startY - rowPx * 0.72;
  ctx.fillStyle = "#4b525a";
  ctx.font = '600 18px "Noto Serif TC", "PMingLiU", serif';
  ctx.textAlign = "left";
  ctx.fillText("項 目 明 細", startX, headY);
  if (state.invMode === "A") {
    ctx.textAlign = "right";
    ctx.fillText("數量", (c.qtyX / 100) * w, headY);
    ctx.fillText("單價", (c.unitX / 100) * w, headY);
    ctx.fillText("總價", (c.totalX / 100) * w, headY);
    ctx.textAlign = "left";
    ctx.fillText("備註", (c.remarkX / 100) * w, headY);
  }

  ctx.strokeStyle = "#3a4047";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(startX, startY - rowPx * 0.45);
  ctx.lineTo(endX, startY - rowPx * 0.45);
  ctx.stroke();

  // 8 條細橫線
  ctx.strokeStyle = "#d9d4ca";
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 8; i++) {
    const y = startY + i * rowPx + rowPx * 0.28;
    ctx.beginPath();
    ctx.moveTo(startX, y);
    ctx.lineTo(endX, y);
    ctx.stroke();
  }

  // 左下標籤 Company: / date: 與右下合計標籤
  ctx.fillStyle = "#5f666f";
  ctx.font = '500 20px "Noto Serif TC", "PMingLiU", serif';
  ctx.textAlign = "left";
  ctx.fillText("Company:", startX, (c.companyY / 100) * h);
  ctx.fillText("date:", startX, (c.dateY / 100) * h);
  ctx.textAlign = "right";
  ctx.fillText("合計  NT$", (c.sumX / 100) * w - 165, (c.sumY / 100) * h);
}

function renderInvoiceCanvas() {
  const canvas = $("invoiceCanvas");
  const ctx = canvas.getContext("2d");

  // 若已上傳本機底圖，採用底圖真實寬高比例以 100% 貼合
  if (state.invBgImage) {
    const targetW = Math.min(2000, Math.max(1400, state.invBgImage.naturalWidth || 1600));
    const ratio = (state.invBgImage.naturalHeight || 1131) / (state.invBgImage.naturalWidth || 1600);
    canvas.width = targetW;
    canvas.height = Math.round(targetW * ratio);
  } else {
    canvas.width = 1600;
    canvas.height = 1131;
  }

  const w = canvas.width;
  const h = canvas.height;
  const c = state.invCalib;
  const scaleFactor = w / 1600;

  // 1. 繪製底圖
  if (state.invBgImage) {
    ctx.drawImage(state.invBgImage, 0, 0, w, h);
  } else {
    drawBuiltinInvoiceBackdrop(ctx, w, h);
  }

  // 2. 取得目前請款列並檢查 8 條橫線上限
  const { rows, grandTotal } = buildInvoiceRows();
  const totalPages = Math.max(1, Math.ceil(rows.length / 8));
  if (state.invPage > totalPages) state.invPage = totalPages;

  const limitBanner = $("invLimitBanner");
  const pager = $("invPaginationBar");
  const pill = $("invRowCountPill");

  if (rows.length > 8) {
    pill.className = "cal-chip";
    pill.style.background = "var(--amber-soft)";
    pill.style.color = "var(--amber)";
    pill.textContent = `${rows.length} / 8 列（超出上限）`;

    limitBanner.style.display = "block";
    limitBanner.innerHTML = `
      <div style="font-weight:700;margin-bottom:6px;">⚠️ 目前共有 ${rows.length} 列，超過底圖 8 條橫線上限！</div>
      <div style="display:flex;flex-wrap:wrap;gap:6px;">
        ${
          state.invMode === "A" && !state.invMergeByProject
            ? `<button id="invAutoMergeBtn" class="btn btn-sm btn-primary" type="button">✨ 自動合併同專案</button>`
            : ""
        }
        <button id="invSplitPagesBtn" class="btn btn-sm" type="button">📄 ${state.invPaginate ? "已啟用分頁（共 " + totalPages + " 頁）" : "拆分為第 1 / " + totalPages + " 頁"}</button>
      </div>
    `;
  } else {
    pill.className = "cal-chip on";
    pill.style.background = "";
    pill.style.color = "";
    pill.textContent = `${rows.length} / 8 列`;
    limitBanner.style.display = "none";
  }

  if (rows.length > 8 && state.invPaginate) {
    pager.style.display = "flex";
    $("invPageLabel").textContent = `第 ${state.invPage} / ${totalPages} 頁`;
    $("invPrevPageBtn").disabled = state.invPage <= 1;
    $("invNextPageBtn").disabled = state.invPage >= totalPages;
  } else {
    pager.style.display = "none";
  }

  const visibleRows =
    rows.length > 8 && state.invPaginate
      ? rows.slice((state.invPage - 1) * 8, state.invPage * 8)
      : rows.slice(0, 8);

  // 3. 高質感細明體／襯線體渲染文字
  const serifFont = '"Noto Serif TC", "PMingLiU", "新細明體", serif';
  ctx.fillStyle = "#1f2328";
  ctx.textBaseline = "alphabetic";

  // 模式 B：左上大型專案標題
  const docTitle = ($("invDocTitle").value || "").trim();
  if (state.invMode === "B" && docTitle) {
    ctx.font = `700 ${Math.round(c.titleSz * scaleFactor)}px ${serifFont}`;
    ctx.textAlign = "left";
    ctx.fillText(docTitle, (c.titleX / 100) * w, (c.titleY / 100) * h);
  }

  // 表格逐列渲染（最多 8 列）
  const fPx = Math.round(c.fontSz * scaleFactor);
  ctx.font = `500 ${fPx}px ${serifFont}`;
  const startX = (c.tableX / 100) * w;
  const startY = (c.tableY / 100) * h;
  const rowPx = (c.rowH / 100) * h;

  visibleRows.forEach((r, idx) => {
    const y = startY + idx * rowPx;
    ctx.textAlign = "left";
    ctx.fillText(String(r.name || ""), startX, y);

    if (state.invMode === "A") {
      ctx.textAlign = "right";
      if (r.qty !== "") ctx.fillText(String(r.qty), (c.qtyX / 100) * w, y);
      if (r.unit !== "") ctx.fillText(fmtPlain(r.unit), (c.unitX / 100) * w, y);
      if (r.total !== "") ctx.fillText(fmtPlain(r.total), (c.totalX / 100) * w, y);
      ctx.textAlign = "left";
      if (r.remark) ctx.fillText(String(r.remark), (c.remarkX / 100) * w, y);
    }
  });

  // 合計金額（分頁時僅在最後一頁或未分頁時顯示總計；多頁非末頁顯示小計）
  const sumAmount =
    rows.length > 8 && state.invPaginate && state.invPage < totalPages
      ? visibleRows.reduce((a, r) => a + num(r.total), 0)
      : grandTotal;

  ctx.font = `700 ${Math.round((c.fontSz + 5) * scaleFactor)}px ${serifFont}`;
  ctx.textAlign = "right";
  ctx.fillText(fmtPlain(sumAmount), (c.sumX / 100) * w, (c.sumY / 100) * h);

  // Company 與 台灣民國年 date（如 115.12.07）
  ctx.font = `600 ${fPx}px ${serifFont}`;
  ctx.textAlign = "left";
  const companyText = ($("invCompany").value || "").trim();
  const rocDateText = toROCDate($("invDate").value || todayYMD());
  if (companyText) {
    ctx.fillText(companyText, (c.companyX / 100) * w, (c.companyY / 100) * h);
  }
  if (rocDateText) {
    ctx.fillText(rocDateText, (c.dateX / 100) * w, (c.dateY / 100) * h);
  }

  renderCalibPins();
}

function renderCalibPins() {
  const overlay = $("calibOverlay");
  overlay.classList.toggle("active", state.invCalibMode);
  $("calibControlsPanel").style.display = state.invCalibMode ? "block" : "none";
  if (!state.invCalibMode) {
    overlay.innerHTML = "";
    return;
  }

  const c = state.invCalib;
  $("slRowH").value = c.rowH;
  $("valRowH").textContent = c.rowH.toFixed(1);
  $("slFontSz").value = c.fontSz;
  $("valFontSz").textContent = c.fontSz;
  $("slTitleSz").value = c.titleSz;
  $("valTitleSz").textContent = c.titleSz;

  const pins = [
    { id: "title", label: "大標題", x: c.titleX, y: c.titleY, xKey: "titleX", yKey: "titleY" },
    { id: "table", label: "明細起點", x: c.tableX, y: c.tableY, xKey: "tableX", yKey: "tableY" },
    { id: "qty", label: "數量欄", x: c.qtyX, y: c.tableY, xKey: "qtyX", yKey: null },
    { id: "unit", label: "單價欄", x: c.unitX, y: c.tableY, xKey: "unitX", yKey: null },
    { id: "total", label: "總價欄", x: c.totalX, y: c.tableY, xKey: "totalX", yKey: null },
    { id: "remark", label: "備註欄", x: c.remarkX, y: c.tableY, xKey: "remarkX", yKey: null },
    { id: "sum", label: "合計", x: c.sumX, y: c.sumY, xKey: "sumX", yKey: "sumY" },
    { id: "company", label: "Company", x: c.companyX, y: c.companyY, xKey: "companyX", yKey: "companyY" },
    { id: "date", label: "date民國年", x: c.dateX, y: c.dateY, xKey: "dateX", yKey: "dateY" },
  ];

  overlay.innerHTML = pins
    .map(
      (pin) => `
        <div class="calib-pin"
          style="left:${pin.x}%;top:${pin.y}%;"
          data-pin-x="${pin.xKey}"
          data-pin-y="${pin.yKey || ""}">
          ${pin.label}
        </div>
      `
    )
    .join("");
}

function setupCalibDragging() {
  let activePin = null;

  const onMove = (clientX, clientY) => {
    if (!activePin) return;
    const rect = $("invCanvasWrapper").getBoundingClientRect();
    const px = Math.max(2, Math.min(96, ((clientX - rect.left) / rect.width) * 100));
    const py = Math.max(2, Math.min(96, ((clientY - rect.top) / rect.height) * 100));
    const xKey = activePin.dataset.pinX;
    const yKey = activePin.dataset.pinY;
    if (xKey) state.invCalib[xKey] = Number(px.toFixed(1));
    if (yKey) state.invCalib[yKey] = Number(py.toFixed(1));
    renderInvoiceCanvas();
  };

  $("calibOverlay").addEventListener("pointerdown", (e) => {
    const pin = e.target.closest(".calib-pin");
    if (!pin) return;
    e.preventDefault();
    activePin = pin;
    pin.setPointerCapture(e.pointerId);
  });

  $("calibOverlay").addEventListener("pointermove", (e) => {
    if (!activePin) return;
    onMove(e.clientX, e.clientY);
  });

  $("calibOverlay").addEventListener("pointerup", () => {
    if (!activePin) return;
    activePin = null;
    saveCalib();
    showToast("已記憶新座標位置", "success", 1600);
  });
}

function exportInvoicePng() {
  if (!state.invSelectedIds.size) {
    showToast("請先在左側勾選至少 1 筆案件", "warning");
    return;
  }

  // 確保畫布最新且無校準線
  const wasCalib = state.invCalibMode;
  state.invCalibMode = false;
  renderInvoiceCanvas();

  const ymd = ($("invDate").value || todayYMD()).replace(/-/g, "");
  const rawTitle = ($("invDocTitle").value || "請款單").trim();
  const safeTitle = rawTitle.replace(/[\\/:*?"<>|]/g, "_");
  const { rows } = buildInvoiceRows();
  const pageSuffix = rows.length > 8 && state.invPaginate ? `_P${state.invPage}` : "";
  const fileName = `${ymd} ${safeTitle}${pageSuffix}.png`;

  const canvas = $("invoiceCanvas");
  const link = document.createElement("a");
  link.download = fileName;
  link.href = canvas.toDataURL("image/png", 1.0);
  link.click();

  if (wasCalib) {
    state.invCalibMode = true;
    renderInvoiceCanvas();
  }

  showToast(`已下載請款單：${fileName}`, "success", 3600);

  setTimeout(() => {
    if (confirm(`已成功下載「${fileName}」！\n是否要同步回寫至 Google 試算表記錄為「已請款」（防止重複請款）？`)) {
      handleMarkInvoiced(false);
    }
  }, 450);
}

// ==================== 4. 窗口客戶庫 + 一鍵複製 LINE 未收款對帳 ====================

function renderClientsView() {
  const tbody = $("clientsTableBody");
  if (!state.clients.length) {
    tbody.innerHTML = `<tr><td colspan="7" class="empty-state">尚未建立窗口客戶</td></tr>`;
    return;
  }

  tbody.innerHTML = state.clients
    .map((c) => {
      const rel = state.projects.filter((p) => p["窗口名稱"] === c["窗口名稱"]);
      const sumQ = rel.reduce((a, p) => a + num(p["實際對外報價"]), 0);
      const unpaid = rel.reduce((a, p) => a + Math.max(0, num(p["實際對外報價"]) - num(p["已收款項"])), 0);

      return `
        <tr>
          <td style="font-weight:700;">${esc(c["窗口名稱"])}</td>
          <td>${esc(c["公司抬頭"] || "—")}</td>
          <td>${esc(c["備註簡稱"] || "—")}</td>
          <td>
            <div>${esc(c["聯絡方式"] || "—")}</div>
            <div style="font-size:11.5px;color:var(--ink-muted);">${esc(c["預設付款條件"] || "")}</div>
          </td>
          <td class="num" style="text-align:right;">
            <strong>${rel.length}</strong> 件 · ${fmtMoney(sumQ)}
          </td>
          <td class="num" style="text-align:right;font-weight:700;color:${unpaid > 0 ? "var(--amber)" : "var(--sage)"};">
            ${unpaid > 0 ? fmtMoney(unpaid) : "已全額結清"}
          </td>
          <td style="text-align:center;">
            <div style="display:inline-flex;gap:6px;flex-wrap:wrap;justify-content:center;">
              <button class="btn btn-sm btn-pill" type="button" data-copy-line="${esc(c["窗口名稱"])}" title="複製 LINE 未收款對帳明細">💬 LINE 對帳</button>
              <button class="btn btn-sm" type="button" data-edit-client="${esc(c["Client_ID"])}">編輯</button>
              <button class="btn btn-sm btn-danger-soft" type="button" data-delete-client="${esc(c["Client_ID"])}">刪除</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function copyLineReconciliation(contactName) {
  const unpaidProjects = state.projects.filter((p) => {
    if (p["窗口名稱"] !== contactName) return false;
    return computePayInfo(p).balance > 0;
  });

  if (!unpaidProjects.length) {
    showToast(`「${contactName}」目前沒有未收款案件，帳務已全數結清！`, "success");
    return;
  }

  let totalDue = 0;
  const lines = unpaidProjects.map((p, idx) => {
    const q = num(p["實際對外報價"]);
    const paid = num(p["已收款項"]);
    const bal = Math.max(0, q - paid);
    totalDue += bal;
    const paidPart = paid > 0 ? `（報價 ${fmtPlain(q)}，已收 ${fmtPlain(paid)}）` : "";
    return `${idx + 1}. ${p["案件名稱"]}${p["公司抬頭"] ? `（${p["公司抬頭"]}）` : ""}：${fmtMoney(bal)}${paidPart}`;
  });

  const text = [
    `${contactName} 您好，提供近期設計案件對帳明細如下：`,
    "",
    ...lines,
    "",
    `合計待收款項：${fmtMoney(totalDue)}`,
    "再麻煩協助確認，謝謝您！",
    "— 宅在家 × 企劃設計 MARCOM & DESIGN",
  ].join("\n");

  try {
    await navigator.clipboard.writeText(text);
    showToast(`已複製「${contactName}」的 LINE 未收款對帳明細（共 ${unpaidProjects.length} 件）`, "success", 3600);
  } catch (e) {
    prompt("請直接按 Ctrl+C 複製以下 LINE 對帳明細：", text);
  }
}

// ==================== 5. 系統偏好設定（進度標籤） ====================

function renderStatusesTable() {
  $("statusesTableBody").innerHTML = state.statuses
    .map(
      (s) => `
        <tr>
          <td>
            <span class="status-pill-btn" style="background:${esc(s["莫蘭迪色票"])};cursor:default;font-size:12px;">
              ${esc(s["進度名稱"])}
            </span>
          </td>
          <td class="num">${esc(s["排序權重"])}</td>
          <td>${s["自動補填結案日"] ? "✓ 自動填入" : "—"}</td>
          <td style="text-align:center;">
            <button class="btn btn-sm" type="button" data-edit-status="${esc(s["進度名稱"])}">編輯</button>
            <button class="btn btn-sm btn-danger-soft" type="button" data-delete-status="${esc(s["進度名稱"])}">刪除</button>
          </td>
        </tr>
      `
    )
    .join("");
}

// ==================== 雲端寫入動作 ====================

async function handleLogin(e) {
  e.preventDefault();
  const url = $("loginApiUrl").value.trim();
  const token = $("loginToken").value.trim();
  const errBox = $("authError");
  const btn = $("loginSubmitBtn");

  errBox.classList.remove("show");
  state.apiUrl = url;
  state.token = token;

  setBtnLoading(btn, true, "正在進入工作台...");
  try {
    await loadAllData(true);
    if ($("rememberLogin").checked) {
      localStorage.setItem(KEYS.API_URL, url);
      localStorage.setItem(KEYS.TOKEN, token);
    } else {
      localStorage.removeItem(KEYS.TOKEN);
    }
    $("settingApiUrl").value = state.apiUrl;
    $("settingToken").value = state.token;
    $("authOverlay").classList.add("hidden");
    showToast("歡迎回到宅在家接案工作台", "success");
  } catch (err) {
    errBox.textContent = "連線失敗：" + err.message;
    errBox.classList.add("show");
  } finally {
    setBtnLoading(btn, false);
  }
}

async function handlePickStatus(projectId, nextStatus) {
  state.openStatusPopoverId = null;
  const idx = state.projects.findIndex((p) => p["Project_ID"] === projectId);
  if (idx === -1) return;
  const prevStatus = state.projects[idx]["案件進度"];
  state.projects[idx]["案件進度"] = nextStatus;
  renderProjectsSection();

  try {
    const res = await apiPost("updateProject", { Project_ID: projectId, 案件進度: nextStatus });
    if (res.data) state.projects[idx] = res.data;
    renderAll();
    showToast(
      res.autoFilledCloseDate
        ? `已切換為「${nextStatus}」並自動補填今日結案日`
        : `進度已切換為「${nextStatus}」`,
      "success"
    );
  } catch (err) {
    state.projects[idx]["案件進度"] = prevStatus;
    renderProjectsSection();
    showToast("進度更新失敗：" + err.message, "error");
  }
}

async function handleToggleDelivery(itemId, type) {
  const item = state.items.find((it) => it["Item_ID"] === itemId);
  if (!item) return;

  const needKey = type === "file" ? "需給檔" : "需印刷";
  const doneKey = type === "file" ? "已給檔" : "已印刷";
  const prevNeed = !!item[needKey];
  const prevDone = !!item[doneKey];

  // 三態循環：不需此項 -> 待處理 -> 已完成 -> 不需此項
  let nextNeed = false;
  let nextDone = false;
  if (!prevNeed && !prevDone) {
    nextNeed = true;
    nextDone = false;
  } else if (prevNeed && !prevDone) {
    nextNeed = true;
    nextDone = true;
  } else {
    nextNeed = false;
    nextDone = false;
  }

  // 樂觀更新
  item[needKey] = nextNeed;
  item[doneKey] = nextDone;
  renderProjectsSection();
  if (state.activeProjectId) renderDrawerContent(state.activeProjectId);

  try {
    const payload = { Item_ID: itemId, recalcEstimate: false };
    payload[needKey] = nextNeed;
    payload[doneKey] = nextDone;
    await apiPost("updateItem", payload);
  } catch (err) {
    item[needKey] = prevNeed;
    item[doneKey] = prevDone;
    renderProjectsSection();
    if (state.activeProjectId) renderDrawerContent(state.activeProjectId);
    showToast("更新交付狀態失敗：" + err.message, "error");
  }
}

async function handleToggleItemDone(itemId, checked) {
  const item = state.items.find((it) => it["Item_ID"] === itemId);
  if (!item) return;
  const prev = !!item["是否完成"];
  item["是否完成"] = checked;
  renderProjectsSection();
  if (state.activeProjectId) renderDrawerContent(state.activeProjectId);

  try {
    await apiPost("toggleItemDone", { Item_ID: itemId, 是否完成: checked });
  } catch (err) {
    item["是否完成"] = prev;
    renderProjectsSection();
    if (state.activeProjectId) renderDrawerContent(state.activeProjectId);
    showToast("更新勾選失敗：" + err.message, "error");
  }
}

async function handleCreateProject(e) {
  e.preventDefault();
  const btn = $("npSubmitBtn");
  setBtnLoading(btn, true, "建立中...");
  try {
    const res = await apiPost("createProject", {
      案件名稱: $("npName").value.trim(),
      窗口名稱: $("npContact").value.trim(),
      公司抬頭: $("npCompany").value.trim(),
      案件進度: $("npStatus").value,
      實際對外報價: $("npQuote").value,
      接案日期: $("npStartDate").value,
      預計死線: $("npDeadline").value,
      專案雲端資料夾連結: $("npDriveUrl").value.trim(),
      客戶討論備註: $("npNotes").value.trim(),
    });
    state.projects.push(res.data);
    closeModal("projectModal");
    $("createProjectForm").reset();
    renderAll();
    showToast("已建立新案件", "success");
    if (res.data && res.data["Project_ID"]) openDrawer(res.data["Project_ID"]);
  } catch (err) {
    showToast("建立案件失敗：" + err.message, "error");
  } finally {
    setBtnLoading(btn, false);
  }
}

async function handleSaveProjectDrawer() {
  if (!state.activeProjectId) return;
  const btn = $("saveProjectBtn");
  setBtnLoading(btn, true, "儲存中...");
  try {
    const res = await apiPost("updateProject", {
      Project_ID: state.activeProjectId,
      案件名稱: $("dName").value.trim(),
      窗口名稱: $("dContact").value.trim(),
      公司抬頭: $("dCompany").value.trim(),
      案件進度: $("dStatus").value,
      細項估價加總: $("dEstSum").value,
      實際對外報價: $("dQuote").value,
      已收款項: $("dPaid").value,
      接案日期: $("dStartDate").value,
      預計死線: $("dDeadline").value,
      結案日期: $("dCloseDate").value,
      專案雲端資料夾連結: $("dDriveUrl").value.trim(),
      客戶討論備註: $("dNotes").value,
      請款單紀錄: $("dInvoiceLog").value,
    });
    const idx = state.projects.findIndex((p) => p["Project_ID"] === state.activeProjectId);
    if (idx !== -1 && res.data) state.projects[idx] = res.data;
    renderAll();
    renderDrawerContent(state.activeProjectId);
    showToast(res.autoFilledCloseDate ? "已儲存並自動補填今日結案日" : "案件修改已儲存", "success");
  } catch (err) {
    showToast("儲存失敗：" + err.message, "error");
  } finally {
    setBtnLoading(btn, false);
  }
}

async function handleDeleteProjectDrawer() {
  if (!state.activeProjectId) return;
  const p = state.projects.find((x) => x["Project_ID"] === state.activeProjectId);
  if (!confirm(`確定要刪除案件「${p ? p["案件名稱"] : ""}」嗎？底下的設計細項與日曆排程也會一併移除。`)) {
    return;
  }
  const btn = $("drawerDeleteProjectBtn");
  setBtnLoading(btn, true, "刪除中");
  try {
    await apiPost("deleteProject", { Project_ID: state.activeProjectId });
    state.projects = state.projects.filter((x) => x["Project_ID"] !== state.activeProjectId);
    state.items = state.items.filter((x) => x["Project_ID"] !== state.activeProjectId);
    closeDrawer();
    renderAll();
    showToast("案件已刪除", "success");
  } catch (err) {
    showToast("刪除失敗：" + err.message, "error");
  } finally {
    setBtnLoading(btn, false);
  }
}

async function handleSyncCalendar() {
  if (!state.activeProjectId) return;
  const btn = $("syncCalBtn");
  setBtnLoading(btn, true, "排入中...");
  try {
    const p = state.projects.find((x) => x["Project_ID"] === state.activeProjectId);
    if (
      p &&
      (p["預計死線"] !== $("dDeadline").value ||
        p["結案日期"] !== $("dCloseDate").value ||
        p["案件名稱"] !== $("dName").value.trim())
    ) {
      const up = await apiPost("updateProject", {
        Project_ID: state.activeProjectId,
        案件名稱: $("dName").value.trim(),
        預計死線: $("dDeadline").value,
        結案日期: $("dCloseDate").value,
      });
      const i = state.projects.findIndex((x) => x["Project_ID"] === state.activeProjectId);
      if (i !== -1 && up.data) state.projects[i] = up.data;
    }

    const res = await apiPost("syncCalendar", {
      Project_ID: state.activeProjectId,
      color: state.calColor,
    });
    const idx = state.projects.findIndex((x) => x["Project_ID"] === state.activeProjectId);
    if (idx !== -1 && res.data) state.projects[idx] = res.data;
    renderAll();
    renderDrawerContent(state.activeProjectId);
    showToast(
      res.usedFallbackCalendar
        ? "已排入主日曆（找不到名為「工作表」的日曆）"
        : "已排入工作表日曆",
      res.usedFallbackCalendar ? "warning" : "success",
      4500
    );
  } catch (err) {
    showToast("排入日曆失敗：" + err.message, "error", 4500);
  } finally {
    setBtnLoading(btn, false);
  }
}

async function handleCancelCalendar() {
  if (!state.activeProjectId) return;
  const btn = $("cancelCalBtn");
  setBtnLoading(btn, true, "取消中...");
  try {
    const res = await apiPost("cancelCalendar", { Project_ID: state.activeProjectId });
    const idx = state.projects.findIndex((x) => x["Project_ID"] === state.activeProjectId);
    if (idx !== -1 && res.data) state.projects[idx] = res.data;
    renderAll();
    renderDrawerContent(state.activeProjectId);
    showToast("已取消該案件的日曆排程", "success");
  } catch (err) {
    showToast("取消排程失敗：" + err.message, "error");
  } finally {
    setBtnLoading(btn, false);
  }
}

function openItemModal(item = null) {
  $("itemForm").reset();
  if (item) {
    $("itemModalTitle").textContent = "編輯設計細項";
    $("imItemId").value = item["Item_ID"];
    $("imZone").value = item["所屬分區"] || "";
    $("imName").value = item["細項名稱"] || "";
    $("imQty").value = item["數量"] !== "" ? item["數量"] : "";
    $("imUnitPrice").value = item["單價"] !== "" ? item["單價"] : "";
    $("imCost").value = item["內部估計費用"] !== "" ? item["內部估計費用"] : "";
    $("imFileUrl").value = item["完稿圖檔雲端連結"] || "";
    $("imNotes").value = item["規格與備註"] || "";
    $("imDone").checked = !!item["是否完成"];
    $("imNeedFile").checked = !!item["需給檔"];
    $("imNeedPrint").checked = !!item["需印刷"];
  } else {
    $("itemModalTitle").textContent = "新增設計細項";
    $("imItemId").value = "";
  }
  openModal("itemModal");
}

async function handleSaveItem(e) {
  e.preventDefault();
  if (!state.activeProjectId) return;
  const btn = $("imSubmitBtn");
  const itemId = $("imItemId").value.trim();

  const payload = {
    Project_ID: state.activeProjectId,
    所屬分區: $("imZone").value.trim(),
    細項名稱: $("imName").value.trim(),
    數量: $("imQty").value,
    單價: $("imUnitPrice").value,
    內部估計費用: $("imCost").value,
    完稿圖檔雲端連結: $("imFileUrl").value.trim(),
    規格與備註: $("imNotes").value.trim(),
    是否完成: $("imDone").checked,
    需給檔: $("imNeedFile").checked,
    需印刷: $("imNeedPrint").checked,
  };

  setBtnLoading(btn, true, "儲存中...");
  try {
    let res;
    if (itemId) {
      payload.Item_ID = itemId;
      res = await apiPost("updateItem", payload);
      const idx = state.items.findIndex((it) => it["Item_ID"] === itemId);
      if (idx !== -1 && res.data) state.items[idx] = res.data;
    } else {
      res = await apiPost("createItem", payload);
      if (res.data) state.items.push(res.data);
    }

    if (res.projectEstimateTotal !== null && res.projectEstimateTotal !== undefined) {
      const pIdx = state.projects.findIndex((p) => p["Project_ID"] === state.activeProjectId);
      if (pIdx !== -1) state.projects[pIdx]["細項估價加總"] = res.projectEstimateTotal;
    }
    closeModal("itemModal");
    renderAll();
    renderDrawerContent(state.activeProjectId);
    showToast("設計細項已儲存", "success");
  } catch (err) {
    showToast("儲存細項失敗：" + err.message, "error");
  } finally {
    setBtnLoading(btn, false);
  }
}

async function handleDeleteItem(itemId) {
  const it = state.items.find((x) => x["Item_ID"] === itemId);
  if (!confirm(`確定刪除細項「${it ? it["細項名稱"] : ""}」嗎？`)) return;
  try {
    const res = await apiPost("deleteItem", { Item_ID: itemId });
    state.items = state.items.filter((x) => x["Item_ID"] !== itemId);
    if (res.projectEstimateTotal !== null && res.projectEstimateTotal !== undefined) {
      const pIdx = state.projects.findIndex((p) => p["Project_ID"] === state.activeProjectId);
      if (pIdx !== -1) state.projects[pIdx]["細項估價加總"] = res.projectEstimateTotal;
    }
    renderAll();
    if (state.activeProjectId) renderDrawerContent(state.activeProjectId);
    showToast("細項已刪除", "success");
  } catch (err) {
    showToast("刪除失敗：" + err.message, "error");
  }
}

function openClientModal(client = null) {
  $("clientForm").reset();
  if (client) {
    $("clientModalTitle").textContent = "編輯窗口客戶";
    $("cmClientId").value = client["Client_ID"];
    $("cmName").value = client["窗口名稱"] || "";
    $("cmCompany").value = client["公司抬頭"] || "";
    $("cmAlias").value = client["備註簡稱"] || "";
    $("cmPayment").value = client["預設付款條件"] || "";
    $("cmContact").value = client["聯絡方式"] || "";
    $("cmNotes").value = client["客戶備註"] || "";
  } else {
    $("clientModalTitle").textContent = "新增窗口客戶";
    $("cmClientId").value = "";
  }
  openModal("clientModal");
}

async function handleSaveClient(e) {
  e.preventDefault();
  const btn = $("cmSubmitBtn");
  const cid = $("cmClientId").value.trim();
  const payload = {
    窗口名稱: $("cmName").value.trim(),
    公司抬頭: $("cmCompany").value.trim(),
    備註簡稱: $("cmAlias").value.trim(),
    預設付款條件: $("cmPayment").value.trim(),
    聯絡方式: $("cmContact").value.trim(),
    客戶備註: $("cmNotes").value.trim(),
  };

  setBtnLoading(btn, true, "儲存中...");
  try {
    let res;
    if (cid) {
      payload.Client_ID = cid;
      res = await apiPost("updateClient", payload);
      const idx = state.clients.findIndex((c) => c["Client_ID"] === cid);
      if (idx !== -1 && res.data) state.clients[idx] = res.data;
    } else {
      res = await apiPost("createClient", payload);
      if (res.data) state.clients.push(res.data);
    }
    closeModal("clientModal");
    renderAll();
    showToast("客戶資料已儲存", "success");
  } catch (err) {
    showToast("儲存失敗：" + err.message, "error");
  } finally {
    setBtnLoading(btn, false);
  }
}

async function handleDeleteClient(cid) {
  const c = state.clients.find((x) => x["Client_ID"] === cid);
  if (!confirm(`確定刪除窗口「${c ? c["窗口名稱"] : ""}」嗎？（不影響既有案件紀錄）`)) return;
  try {
    await apiPost("deleteClient", { Client_ID: cid });
    state.clients = state.clients.filter((x) => x["Client_ID"] !== cid);
    renderAll();
    showToast("已刪除客戶資料", "success");
  } catch (err) {
    showToast("刪除失敗：" + err.message, "error");
  }
}

function openStatusModal(st = null) {
  $("statusForm").reset();
  if (st) {
    $("statusModalTitle").textContent = "編輯進度標籤";
    $("smOriginalName").value = st["進度名稱"];
    $("smName").value = st["進度名稱"];
    $("smColor").value = st["莫蘭迪色票"] || "#6B7280";
    $("smColorPicker").value = st["莫蘭迪色票"] || "#6B7280";
    $("smOrder").value = st["排序權重"] || 1;
    $("smAutoClose").checked = !!st["自動補填結案日"];
  } else {
    $("statusModalTitle").textContent = "新增進度標籤";
    $("smOriginalName").value = "";
    $("smColor").value = "#5B7B7A";
    $("smColorPicker").value = "#5B7B7A";
    $("smOrder").value = state.statuses.length + 1;
    $("smAutoClose").checked = false;
  }
  openModal("statusModal");
}

async function handleSaveStatus(e) {
  e.preventDefault();
  const btn = $("smSubmitBtn");
  const orig = $("smOriginalName").value.trim();
  const payload = {
    進度名稱: $("smName").value.trim(),
    莫蘭迪色票: $("smColor").value.trim(),
    排序權重: Number($("smOrder").value) || 1,
    自動補填結案日: $("smAutoClose").checked,
  };
  setBtnLoading(btn, true, "儲存中...");
  try {
    if (orig) {
      payload.originalName = orig;
      await apiPost("updateStatus", payload);
    } else {
      await apiPost("createStatus", payload);
    }
    closeModal("statusModal");
    await loadAllData(true);
    showToast("進度標籤已更新", "success");
  } catch (err) {
    showToast("儲存失敗：" + err.message, "error");
  } finally {
    setBtnLoading(btn, false);
  }
}

async function handleDeleteStatus(name) {
  if (!confirm(`確定刪除進度標籤「${name}」嗎？`)) return;
  try {
    await apiPost("deleteStatus", { 進度名稱: name });
    await loadAllData(true);
    showToast("已刪除進度標籤", "success");
  } catch (err) {
    showToast("刪除失敗：" + err.message, "error");
  }
}

async function handleMarkInvoiced(force = false) {
  const ids = Array.from(state.invSelectedIds);
  if (!ids.length) {
    showToast("請先勾選至少 1 筆案件", "warning");
    return;
  }
  const { grandTotal } = buildInvoiceRows();
  const invDate = $("invDate").value || todayYMD();
  const title = ($("invDocTitle").value || "請款單").trim();
  const invoiceNo = `INV-${invDate.replace(/-/g, "")}`;

  const btn = $("markInvoicedBtn");
  setBtnLoading(btn, true, "回寫紀錄中...");
  try {
    await apiPost("markInvoiced", {
      projectIds: ids,
      invoiceNo,
      invoiceDate: invDate,
      amount: grandTotal,
      note: title,
      updateStatusToInvoicing: true,
      force,
    });
    await loadAllData(true);
    showToast("已標記為已請款並同步寫回雲端試算表", "success", 4000);
  } catch (err) {
    if (err.code === "ALREADY_INVOICED" && !force) {
      const dups = (err.response && err.response.alreadyInvoiced) || [];
      const listTxt = dups.map((d) => `• ${d["案件名稱"]}（${d.existingRecord}）`).join("\n");
      if (confirm(`以下案件已有請款紀錄，系統已防呆攔截：\n\n${listTxt}\n\n若本次為分期或補開請款，按「確定」可累加紀錄。`)) {
        setBtnLoading(btn, false);
        return handleMarkInvoiced(true);
      }
    } else {
      showToast("寫回請款紀錄失敗：" + err.message, "error");
    }
  } finally {
    setBtnLoading(btn, false);
  }
}

// ==================== 視圖切換與事件綁定 ====================

function switchView(viewName) {
  document.querySelectorAll(".nav-item, .mtab-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === viewName);
  });
  document.querySelectorAll(".view-panel").forEach((p) => {
    p.classList.toggle("active", p.id === "view-" + viewName);
  });
  $("currentPageTitle").textContent = PAGE_TITLES[viewName] || "接案工作台";
  if (viewName === "invoices") renderInvoiceCanvas();
  if (viewName === "reports") renderReportsView();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function bindEvents() {
  $("authForm").addEventListener("submit", handleLogin);

  // 導覽切換（桌機側邊欄 ＋ 手機底部列）
  document.querySelectorAll(".nav-item, .mtab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  // 雙主題切換
  $("themeToggleBtn").addEventListener("click", () => {
    applyTheme(state.theme === "dark" ? "light" : "dark");
  });
  $("prefThemeSelect").addEventListener("change", (e) => applyTheme(e.target.value));
  $("prefCalColorSelect").addEventListener("change", (e) => {
    state.calColor = e.target.value;
    localStorage.setItem(KEYS.CAL_COLOR, state.calColor);
    showToast("已更新工作表日曆預設色票", "success", 2000);
  });

  // 更新雲端資料
  $("refreshBtn").addEventListener("click", async () => {
    try {
      await loadAllData(false);
      showToast("已同步最新雲端資料", "success", 2000);
    } catch (err) {
      showToast("同步失敗：" + err.message, "error");
    }
  });

  // 案件總覽篩選與子檢視
  $("projectSearch").addEventListener("input", renderProjectsSection);
  $("filterStatus").addEventListener("change", renderProjectsSection);
  $("filterPayStatus").addEventListener("change", renderProjectsSection);
  $("filterClient").addEventListener("change", renderProjectsSection);

  $("modeAccordionBtn").addEventListener("click", () => {
    state.projectsSubMode = "accordion";
    renderProjectsSection();
  });
  $("modeKanbanBtn").addEventListener("click", () => {
    state.projectsSubMode = "kanban";
    renderProjectsSection();
  });
  $("modePricingBtn").addEventListener("click", () => {
    state.projectsSubMode = "pricing";
    renderProjectsSection();
  });

  const openNewProj = () => {
    $("createProjectForm").reset();
    $("npStartDate").value = todayYMD();
    openModal("projectModal");
  };
  $("newProjectBtn").addEventListener("click", openNewProj);
  $("sidebarNewProjectBtn").addEventListener("click", openNewProj);
  $("createProjectForm").addEventListener("submit", handleCreateProject);

  // 抽屜事件
  $("drawerCloseBtn").addEventListener("click", closeDrawer);
  $("drawerBackdrop").addEventListener("click", closeDrawer);
  $("saveProjectBtn").addEventListener("click", handleSaveProjectDrawer);
  $("drawerDeleteProjectBtn").addEventListener("click", handleDeleteProjectDrawer);
  $("syncCalBtn").addEventListener("click", handleSyncCalendar);
  $("cancelCalBtn").addEventListener("click", handleCancelCalendar);
  $("drawerAddItemBtn").addEventListener("click", () => openItemModal(null));
  $("dDriveUrl").addEventListener("input", updateDriveLinkPreview);

  // 細項 Modal 數量×單價自動計算
  const calcCost = () => {
    const q = $("imQty").value;
    const u = $("imUnitPrice").value;
    if (q !== "" && u !== "") $("imCost").value = Number(q) * Number(u);
  };
  $("imQty").addEventListener("input", calcCost);
  $("imUnitPrice").addEventListener("input", calcCost);
  $("itemForm").addEventListener("submit", handleSaveItem);

  // 深色極簡月曆事件
  document.querySelectorAll(".date-input-display").forEach((inp) => {
    inp.addEventListener("click", (e) => {
      e.stopPropagation();
      openDarkCalendar(inp);
    });
  });
  $("dcalPrev").addEventListener("click", (e) => {
    e.stopPropagation();
    state.dcalMonth--;
    if (state.dcalMonth < 0) {
      state.dcalMonth = 11;
      state.dcalYear--;
    }
    renderDarkCalendarDays();
  });
  $("dcalNext").addEventListener("click", (e) => {
    e.stopPropagation();
    state.dcalMonth++;
    if (state.dcalMonth > 11) {
      state.dcalMonth = 0;
      state.dcalYear++;
    }
    renderDarkCalendarDays();
  });
  $("dcalToday").addEventListener("click", (e) => {
    e.stopPropagation();
    commitDarkCalendarValue(todayYMD());
  });
  $("dcalClear").addEventListener("click", (e) => {
    e.stopPropagation();
    commitDarkCalendarValue("");
  });

  // 業績財報事件
  $("reportSelectAllClients").addEventListener("click", () => {
    state.reportSelectedClients.clear();
    renderReportsView();
  });
  $("reportClearClients").addEventListener("click", () => {
    state.reportSelectedClients.clear();
    state.reportSelectedYears.clear();
    renderReportsView();
  });
  $("exportReportCsvBtn").addEventListener("click", exportReportCsv);
  $("printReportBtn").addEventListener("click", () => window.print());

  // 橫式請款單套版事件
  $("invModeABtn").addEventListener("click", () => {
    state.invMode = "A";
    state.invPage = 1;
    $("invModeABtn").classList.add("active");
    $("invModeBBtn").classList.remove("active");
    renderInvoiceCanvas();
  });
  $("invModeBBtn").addEventListener("click", () => {
    state.invMode = "B";
    state.invPage = 1;
    $("invModeBBtn").classList.add("active");
    $("invModeABtn").classList.remove("active");
    renderInvoiceCanvas();
  });

  $("invBgUpload").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result;
      const img = new Image();
      img.onload = () => {
        state.invBgImage = img;
        state.invBgSourceLabel = `已載入空白底圖：${file.name}`;
        $("invBgStatus").textContent = state.invBgSourceLabel;
        try {
          localStorage.setItem(KEYS.INV_BG, dataUrl);
        } catch (err) {
          showToast("圖片已套用（檔案較大，僅於本次開啟生效）", "warning");
        }
        renderInvoiceCanvas();
        showToast("已載入空白請款單底圖", "success");
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });

  $("invBgResetBtn").addEventListener("click", () => {
    localStorage.removeItem(KEYS.INV_BG);
    state.invBgImage = null;
    state.invBgSourceLabel = "目前使用內建「宅在家 × 企劃設計」橫式底圖";
    $("invBgStatus").textContent = state.invBgSourceLabel;
    renderInvoiceCanvas();
    showToast("已恢復內建橫式底圖");
  });

  $("invClientFilter").addEventListener("change", renderInvoiceChecklist);
  ["invDocTitle", "invDate", "invCompany", "invDefaultRemark"].forEach((id) =>
    $(id).addEventListener("input", renderInvoiceCanvas)
  );

  $("toggleCalibBtn").addEventListener("click", () => {
    state.invCalibMode = !state.invCalibMode;
    $("toggleCalibBtn").textContent = state.invCalibMode
      ? "✓ 完成座標校準"
      : "⌖ 開啟可視化座標微調器";
    renderInvoiceCanvas();
  });

  $("resetCalibBtn").addEventListener("click", () => {
    state.invCalib = { ...DEFAULT_CALIB };
    saveCalib();
    renderInvoiceCanvas();
    showToast("已恢復預設對齊座標");
  });

  $("slRowH").addEventListener("input", (e) => {
    state.invCalib.rowH = Number(e.target.value);
    saveCalib();
    renderInvoiceCanvas();
  });
  $("slFontSz").addEventListener("input", (e) => {
    state.invCalib.fontSz = Number(e.target.value);
    saveCalib();
    renderInvoiceCanvas();
  });
  $("slTitleSz").addEventListener("input", (e) => {
    state.invCalib.titleSz = Number(e.target.value);
    saveCalib();
    renderInvoiceCanvas();
  });

  $("invPrevPageBtn").addEventListener("click", () => {
    if (state.invPage > 1) {
      state.invPage--;
      renderInvoiceCanvas();
    }
  });
  $("invNextPageBtn").addEventListener("click", () => {
    state.invPage++;
    renderInvoiceCanvas();
  });

  $("exportInvoicePngBtn").addEventListener("click", exportInvoicePng);
  $("markInvoicedBtn").addEventListener("click", () => handleMarkInvoiced(false));
  setupCalibDragging();

  // 窗口客戶庫與進度標籤
  $("newClientBtn").addEventListener("click", () => openClientModal(null));
  $("clientForm").addEventListener("submit", handleSaveClient);
  $("newStatusBtn").addEventListener("click", () => openStatusModal(null));
  $("statusForm").addEventListener("submit", handleSaveStatus);

  $("smColorPicker").addEventListener("input", () => {
    $("smColor").value = $("smColorPicker").value.toUpperCase();
  });
  $("smColor").addEventListener("input", () => {
    if (/^#[0-9A-Fa-f]{6}$/.test($("smColor").value)) {
      $("smColorPicker").value = $("smColor").value;
    }
  });

  // 偏好設定連線儲存與登出
  $("saveSettingsBtn").addEventListener("click", async () => {
    const newUrl = $("settingApiUrl").value.trim();
    const newToken = $("settingToken").value.trim();
    if (!newUrl || !newToken) {
      showToast("請輸入完整的連線網址與專屬密碼", "warning");
      return;
    }
    state.apiUrl = newUrl;
    state.token = newToken;
    try {
      await loadAllData(false);
      localStorage.setItem(KEYS.API_URL, newUrl);
      localStorage.setItem(KEYS.TOKEN, newToken);
      showToast("連線設定已更新並重新載入資料", "success");
    } catch (err) {
      showToast("連線失敗：" + err.message, "error");
    }
  });

  $("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem(KEYS.TOKEN);
    state.token = "";
    $("loginToken").value = "";
    $("authOverlay").classList.remove("hidden");
    showToast("已登出並清除本機密碼");
  });

  // 全域事件委派
  document.addEventListener("click", (e) => {
    // 關閉深色月曆（點外部時）
    if (!e.target.closest("#darkCalendarPopover") && !e.target.closest(".date-input-display")) {
      closeDarkCalendar();
    }

    // 點選深色月曆日期
    const dcalBtn = e.target.closest("[data-dcal-pick]");
    if (dcalBtn) {
      e.stopPropagation();
      commitDarkCalendarValue(dcalBtn.dataset.dcalPick);
      return;
    }

    // 關閉進度浮動選單（點外部時）
    if (state.openStatusPopoverId && !e.target.closest(".status-pill-wrap")) {
      state.openStatusPopoverId = null;
      renderProjectsSection();
    }

    // 手風琴展開／收起
    const accBtn = e.target.closest("[data-toggle-accordion]");
    if (accBtn) {
      e.stopPropagation();
      const pid = accBtn.dataset.toggleAccordion;
      if (getProjectItems(pid).length === 0) return;
      if (state.expandedProjectIds.has(pid)) state.expandedProjectIds.delete(pid);
      else state.expandedProjectIds.add(pid);
      renderProjectsSection();
      return;
    }

    // 開啟進度莫蘭迪下拉
    const popBtn = e.target.closest("[data-open-status-pop]");
    if (popBtn) {
      e.stopPropagation();
      const pid = popBtn.dataset.openStatusPop;
      state.openStatusPopoverId = state.openStatusPopoverId === pid ? null : pid;
      renderProjectsSection();
      return;
    }

    // 選擇進度
    const pickSt = e.target.closest("[data-pick-status]");
    if (pickSt) {
      e.stopPropagation();
      handlePickStatus(pickSt.dataset.pid, pickSt.dataset.pickStatus);
      return;
    }

    // 切換「📁 給檔 / 🖨️ 印刷」微膠囊
    const delivBtn = e.target.closest("[data-delivery-toggle]");
    if (delivBtn) {
      e.stopPropagation();
      handleToggleDelivery(delivBtn.dataset.deliveryToggle, delivBtn.dataset.deliveryType);
      return;
    }

    // 關閉 Modal
    const closeM = e.target.closest("[data-close-modal]");
    if (closeM) {
      closeModal(closeM.dataset.closeModal);
      return;
    }

    // 編輯／刪除細項
    const editItem = e.target.closest("[data-edit-item]");
    if (editItem) {
      e.stopPropagation();
      const it = state.items.find((x) => x["Item_ID"] === editItem.dataset.editItem);
      if (it) openItemModal(it);
      return;
    }
    const delItem = e.target.closest("[data-delete-item]");
    if (delItem) {
      e.stopPropagation();
      handleDeleteItem(delItem.dataset.deleteItem);
      return;
    }

    // 財報年度／客戶複選膠囊
    const repY = e.target.closest("[data-rep-year]");
    if (repY) {
      const y = repY.dataset.repYear;
      if (y === "__ALL__") state.reportSelectedYears.clear();
      else if (state.reportSelectedYears.has(y)) state.reportSelectedYears.delete(y);
      else state.reportSelectedYears.add(y);
      renderReportsView();
      return;
    }
    const repC = e.target.closest("[data-rep-client]");
    if (repC) {
      const c = repC.dataset.repClient;
      if (state.reportSelectedClients.has(c)) state.reportSelectedClients.delete(c);
      else state.reportSelectedClients.add(c);
      renderReportsView();
      return;
    }

    // 請款單 8 列上限按鈕
    if (e.target.id === "invAutoMergeBtn") {
      state.invMergeByProject = true;
      state.invPage = 1;
      renderInvoiceCanvas();
      showToast("已自動依專案合併列項", "success");
      return;
    }
    if (e.target.id === "invSplitPagesBtn") {
      state.invPaginate = !state.invPaginate;
      state.invPage = 1;
      renderInvoiceCanvas();
      return;
    }

    // 客戶 LINE 對帳複製／編輯／刪除
    const copyLine = e.target.closest("[data-copy-line]");
    if (copyLine) {
      copyLineReconciliation(copyLine.dataset.copyLine);
      return;
    }
    const editClient = e.target.closest("[data-edit-client]");
    if (editClient) {
      const c = state.clients.find((x) => x["Client_ID"] === editClient.dataset.editClient);
      if (c) openClientModal(c);
      return;
    }
    const delClient = e.target.closest("[data-delete-client]");
    if (delClient) {
      handleDeleteClient(delClient.dataset.deleteClient);
      return;
    }

    // 進度標籤編輯／刪除
    const editSt = e.target.closest("[data-edit-status]");
    if (editSt) {
      const s = state.statuses.find((x) => x["進度名稱"] === editSt.dataset.editStatus);
      if (s) openStatusModal(s);
      return;
    }
    const delSt = e.target.closest("[data-delete-status]");
    if (delSt) {
      handleDeleteStatus(delSt.dataset.deleteStatus);
      return;
    }

    // 點擊案件卡片開啟詳情抽屜
    const openD = e.target.closest("[data-open-drawer]");
    if (openD) {
      openDrawer(openD.dataset.openDrawer);
    }
  });

  document.addEventListener("change", (e) => {
    if (e.target.matches("[data-toggle-item]")) {
      e.stopPropagation();
      handleToggleItemDone(e.target.dataset.toggleItem, e.target.checked);
    } else if (e.target.matches("[data-inv-check]")) {
      const pid = e.target.dataset.invCheck;
      if (e.target.checked) state.invSelectedIds.add(pid);
      else state.invSelectedIds.delete(pid);

      // 自動帶入 Company、預設備註簡稱與檔名標題
      const selected = state.projects.filter((p) => state.invSelectedIds.has(p["Project_ID"]));
      if (selected.length) {
        const first = selected[0];
        const clientObj = getClientByContact(first["窗口名稱"]);
        if (!$("invCompany").value.trim()) {
          $("invCompany").value =
            (clientObj && clientObj["公司抬頭"]) || first["公司抬頭"] || first["窗口名稱"] || "";
        }
        if (!$("invDefaultRemark").value.trim()) {
          $("invDefaultRemark").value =
            first["公司抬頭"] || (clientObj && clientObj["備註簡稱"]) || first["窗口名稱"] || "";
        }
        if (!$("invDocTitle").value.trim() || selected.length === 1) {
          $("invDocTitle").value = first["案件名稱"];
        }
      }
      state.invMergeByProject = false;
      state.invPage = 1;
      renderInvoiceChecklist();
      renderInvoiceCanvas();
    }
  });

  // ESC 鍵關閉彈窗與抽屜
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    closeDarkCalendar();
    const modals = document.querySelectorAll(".modal-backdrop.open");
    if (modals.length) modals.forEach((m) => m.classList.remove("open"));
    else if (state.activeProjectId) closeDrawer();
  });
}

// ==================== 啟動 ====================

async function bootstrap() {
  applyTheme(state.theme);
  $("prefCalColorSelect").value = state.calColor;
  $("loginApiUrl").value = state.apiUrl;
  $("settingApiUrl").value = state.apiUrl;
  $("settingToken").value = state.token;
  $("invDate").value = todayYMD();

  bindEvents();
  probeDefaultInvoiceTemplate();

  if (state.apiUrl && state.token) {
    try {
      await loadAllData(true);
      $("authOverlay").classList.add("hidden");
    } catch (err) {
      $("authError").textContent = "自動登入失敗，請確認密碼是否正確：" + err.message;
      $("authError").classList.add("show");
      $("authOverlay").classList.remove("hidden");
    }
  }
}

document.addEventListener("DOMContentLoaded", bootstrap);
