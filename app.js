/**
 * ============================================================================
 * 宅在家 × 企劃設計 MARCOM & DESIGN — Linear / Cron / Swiss Grid 前端核心
 * 100% 無彩色 Emoji｜1.5px Lucide 單色線條｜行內快速編輯｜財報直通請款單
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

const RESTRAINED_STATUS_COLORS = {
  報價中: "#71717A",
  進行中: "#5B7A8C",
  校稿發包: "#786885",
  請款中: "#B47B38",
  已結案: "#4D7358",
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

  // 案件總覽篩選與子檢視
  subMode: "list", // list | kanban | pricing
  filterStatus: "",
  filterPay: "",
  filterClient: "",
  expandedIds: new Set(),
  activeProjectId: null,
  openStatusPopId: null,

  // 業績財報
  reportYears: new Set(),
  reportClients: new Set(),
  reportCheckedIds: new Set(),

  // 橫式請款單套版
  invMode: "A", // A = 明細請款, B = 統包請款
  invMergeByProject: false,
  invPaginate: false,
  invPage: 1,
  invSelectedIds: new Set(),
  invBgImage: null,
  invCalibMode: false,
  invCalib: loadSavedCalib(),

  // 微型深色月曆（支援表單欄位與列表原地日期點擊）
  mcalOnPick: null,
  mcalCurrentVal: "",
  mcalYear: new Date().getFullYear(),
  mcalMonth: new Date().getMonth(),
};

const $ = (id) => document.getElementById(id);

// ==================== Lucide 1.5px 單色線條 SVG 圖示庫 ====================

function svgIcon(name, cls = "ico ico-sm") {
  const paths = {
    "chevron-right": '<polyline points="9 18 15 12 9 6"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    pencil: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    "file-check": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    "external-link": '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    check: '<polyline points="20 6 9 17 4 12"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/>',
  };
  return `<svg class="${cls}" viewBox="0 0 24 24">${paths[name] || ""}</svg>`;
}

// ==================== 基礎工具 ====================

function loadSavedCalib() {
  try {
    const raw = localStorage.getItem(KEYS.INV_CALIB);
    return raw ? { ...DEFAULT_CALIB, ...JSON.parse(raw) } : { ...DEFAULT_CALIB };
  } catch (e) {
    return { ...DEFAULT_CALIB };
  }
}

function saveCalib() {
  try {
    localStorage.setItem(KEYS.INV_CALIB, JSON.stringify(state.invCalib));
  } catch (e) {}
}

function esc(v) {
  return String(v === null || v === undefined ? "" : v)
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
  return "$" + Math.round(num(v)).toLocaleString("en-US");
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
  return m ? `${Number(m[1]) - 1911}.${m[2]}.${m[3]}` : "";
}

function getStatusColor(name, fallbackHex) {
  return RESTRAINED_STATUS_COLORS[name] || fallbackHex || "#71717A";
}

function getStatusObj(name) {
  const found = state.statuses.find((s) => s["進度名稱"] === name);
  return {
    進度名稱: (found && found["進度名稱"]) || name || "未分類",
    色標: getStatusColor(name, found && found["莫蘭迪色票"]),
    自動補填結案日: !!(found && found["自動補填結案日"]),
  };
}

function getProjectItems(pid) {
  return state.items.filter((it) => it["Project_ID"] === pid);
}

function computePayInfo(p) {
  const quote = num(p["實際對外報價"]);
  const paid = num(p["已收款項"]);
  const balance = Math.max(0, quote - paid);
  const hasInv = String(p["請款單紀錄"] || "").trim() !== "";
  const isInvSt = p["案件進度"] === "請款中";

  if ((quote > 0 && paid >= quote) || (quote === 0 && paid > 0)) {
    return { status: "已收款結清", cls: "settled", label: "已入帳", balance: 0, isSettled: true };
  }
  if (paid > 0 && paid < quote) {
    return { status: "部分收款", cls: "partial", label: `餘 ${fmtPlain(balance)}`, balance, isSettled: false };
  }
  if (hasInv || isInvSt) {
    return { status: "待收款", cls: "pending", label: "待收款", balance, isSettled: false };
  }
  return { status: "未請款", cls: "unbilled", label: "未請款", balance, isSettled: false };
}

function showToast(msg, type = "info", ms = 2800) {
  const stack = $("toastStack");
  const el = document.createElement("div");
  el.className = `toast ${type}`;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => {
    el.style.opacity = "0";
    el.style.transition = "opacity 0.2s ease";
    setTimeout(() => el.remove(), 220);
  }, ms);
}

function openModal(id) {
  const el = $(id);
  if (el) el.classList.add("open");
}

function closeModal(id) {
  const el = $(id);
  if (el) el.classList.remove("open");
}

function applyTheme(theme) {
  state.theme = theme === "dark" ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", state.theme);
  localStorage.setItem(KEYS.THEME, state.theme);
  const btn = $("themeToggleBtn");
  if (btn) btn.innerHTML = svgIcon(state.theme === "dark" ? "sun" : "moon", "ico");
  const sel = $("prefThemeSelect");
  if (sel) sel.value = state.theme;
  if (state.projects.length) renderReportsView();
}

// ==================== 雲端介面（沿用既有 Code.gs） ====================

async function apiGet(action) {
  const url = new URL(state.apiUrl);
  url.searchParams.set("token", state.token);
  url.searchParams.set("action", action);
  const res = await fetch(url.toString(), { method: "GET", redirect: "follow" });
  const json = JSON.parse(await res.text());
  if (!json.ok) {
    const err = new Error(json.message || "連線驗證失敗");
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
  const json = JSON.parse(await res.text());
  if (!json.ok) {
    const err = new Error(json.message || "儲存失敗");
    err.code = json.error;
    err.response = json;
    throw err;
  }
  return json;
}

async function loadAllData() {
  const res = await apiGet("getAllData");
  const d = res.data || {};
  state.clients = Array.isArray(d.clients) ? d.clients : [];
  state.projects = Array.isArray(d.projects) ? d.projects : [];
  state.items = Array.isArray(d.items) ? d.items : [];
  state.statuses = Array.isArray(d.statuses) ? d.statuses : [];
  state.lastSyncedAt =
    (res.meta && res.meta.generatedAt && res.meta.generatedAt.slice(11, 16)) ||
    new Date().toTimeString().slice(0, 5);

  $("sidebarSyncText").textContent = `已連線 ${state.lastSyncedAt}`;
  renderAll();
  if (state.activeProjectId) {
    if (state.projects.some((p) => p["Project_ID"] === state.activeProjectId)) {
      renderDrawerContent(state.activeProjectId);
    } else {
      closeDrawer();
    }
  }
}

// ==================== 全域渲染 ====================

function renderAll() {
  renderKpiInlineBar();
  renderSidebarFilters();
  populateSelects();
  renderProjectsView();
  renderReportsView();
  renderInvoiceChecklist();
  renderInvoiceCanvas();
  renderClientsView();
  renderStatusesTable();
}

function renderKpiInlineBar() {
  const closedSet = new Set(
    state.statuses.filter((s) => s["自動補填結案日"]).map((s) => s["進度名稱"])
  );
  const activeCount = state.projects.filter((p) => !closedSet.has(p["案件進度"])).length;
  let totalQuote = 0;
  let totalPaid = 0;
  let totalDue = 0;
  state.projects.forEach((p) => {
    const q = num(p["實際對外報價"]);
    const paid = num(p["已收款項"]);
    totalQuote += q;
    totalPaid += paid;
    totalDue += Math.max(0, q - paid);
  });

  $("kpiInlineBar").innerHTML = `
    <span class="kpi-inline-item"><span class="kpi-inline-label">進行中</span><span class="kpi-inline-val num">${activeCount}</span></span>
    <span class="kpi-inline-item"><span class="kpi-inline-label">累積報價</span><span class="kpi-inline-val num">${fmtMoney(totalQuote)}</span></span>
    <span class="kpi-inline-item"><span class="kpi-inline-label">已實收</span><span class="kpi-inline-val accent-done num">${fmtMoney(totalPaid)}</span></span>
    <span class="kpi-inline-item"><span class="kpi-inline-label">待收餘額</span><span class="kpi-inline-val accent-pending num">${fmtMoney(totalDue)}</span></span>
  `;
}

function renderSidebarFilters() {
  // 進度快速篩選
  const allCnt = state.projects.length;
  $("sidebarStatusFilters").innerHTML =
    `<button class="sfilter-btn ${state.filterStatus === "" ? "active" : ""}" type="button" data-sf-status="">
       <span class="sfilter-left"><span>全部案件</span></span>
       <span class="sfilter-count num">${allCnt}</span>
     </button>` +
    state.statuses
      .map((s) => {
        const name = s["進度名稱"];
        const color = getStatusColor(name, s["莫蘭迪色票"]);
        const cnt = state.projects.filter((p) => p["案件進度"] === name).length;
        return `
          <button class="sfilter-btn ${state.filterStatus === name ? "active" : ""}" type="button" data-sf-status="${esc(name)}">
            <span class="sfilter-left"><span class="dot-6" style="background:${esc(color)};"></span><span>${esc(name)}</span></span>
            <span class="sfilter-count num">${cnt}</span>
          </button>
        `;
      })
      .join("");

  // 帳務快速篩選
  const payList = [
    { key: "", label: "全部帳務", color: "#98989D" },
    { key: "未請款", label: "未請款", color: "#71717A" },
    { key: "待收款", label: "待收款", color: "#B47B38" },
    { key: "部分收款", label: "部分收款", color: "#5B7A8C" },
    { key: "已收款結清", label: "已入帳", color: "#4D7358" },
  ];
  $("sidebarPayFilters").innerHTML = payList
    .map((item) => {
      const cnt =
        item.key === ""
          ? state.projects.length
          : state.projects.filter((p) => computePayInfo(p).status === item.key).length;
      return `
        <button class="sfilter-btn ${state.filterPay === item.key ? "active" : ""}" type="button" data-sf-pay="${esc(item.key)}">
          <span class="sfilter-left"><span class="dot-6" style="background:${item.color};"></span><span>${item.label}</span></span>
          <span class="sfilter-count num">${cnt}</span>
        </button>
      `;
    })
    .join("");
}

function populateSelects() {
  const contactSet = new Set();
  state.clients.forEach((c) => c["窗口名稱"] && contactSet.add(c["窗口名稱"]));
  state.projects.forEach((p) => p["窗口名稱"] && contactSet.add(p["窗口名稱"]));
  const contacts = Array.from(contactSet);

  $("filterClient").innerHTML =
    `<option value="">全部窗口</option>` +
    contacts.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("") +
    `<option value="__NONE__">未指定</option>`;
  $("filterClient").value = state.filterClient;

  $("filterStatusMobile").innerHTML =
    `<option value="">全部進度</option>` +
    state.statuses.map((s) => `<option value="${esc(s["進度名稱"])}">${esc(s["進度名稱"])}</option>`).join("");
  $("filterStatusMobile").value = state.filterStatus;

  const curInvC = $("invClientFilter").value;
  $("invClientFilter").innerHTML =
    `<option value="">全部窗口</option>` +
    contacts.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
  $("invClientFilter").value = curInvC;

  const stOpts = state.statuses
    .map((s) => `<option value="${esc(s["進度名稱"])}">${esc(s["進度名稱"])}</option>`)
    .join("");
  $("dStatus").innerHTML = stOpts;
  $("npStatus").innerHTML = stOpts;

  $("clientNamesList").innerHTML = contacts.map((c) => `<option value="${esc(c)}"></option>`).join("");
}

// ==================== 1. 案件總覽（瑞士網格 ＋ 行內原地操作） ====================

function getFilteredProjects() {
  const kw = ($("projectSearch").value || "").trim().toLowerCase();
  return state.projects.filter((p) => {
    if (state.filterStatus && p["案件進度"] !== state.filterStatus) return false;
    if (state.filterPay && computePayInfo(p).status !== state.filterPay) return false;
    if (state.filterClient === "__NONE__" && p["窗口名稱"]) return false;
    if (state.filterClient && state.filterClient !== "__NONE__" && p["窗口名稱"] !== state.filterClient) return false;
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

function renderProjectsView() {
  const list = getFilteredProjects();
  $("modeListBtn").classList.toggle("active", state.subMode === "list");
  $("modeKanbanBtn").classList.toggle("active", state.subMode === "kanban");
  $("modePricingBtn").classList.toggle("active", state.subMode === "pricing");

  $("projectsListFrame").style.display = state.subMode === "list" ? "block" : "none";
  $("projectsKanbanWrap").style.display = state.subMode === "kanban" ? "grid" : "none";
  $("projectsPricingWrap").style.display = state.subMode === "pricing" ? "block" : "none";

  if (state.subMode === "list") renderProjectRows(list);
  else if (state.subMode === "kanban") renderKanbanBoard(list);
  else renderPricingTable();
}

function renderDeliveryButton(it, type) {
  const isFile = type === "file";
  const need = !!(isFile ? it["需給檔"] : it["需印刷"]);
  const done = !!(isFile ? it["已給檔"] : it["已印刷"]);
  const cls = done ? "done" : need ? "pending" : "";
  const ico = isFile ? "file-check" : "printer";
  const label = isFile ? "交檔" : "印刷";

  return `
    <button class="deliv-tag ${cls}" type="button" data-deliv-id="${esc(it["Item_ID"])}" data-deliv-type="${type}">
      ${svgIcon(ico, "ico ico-sm")}
      <span>${label}</span>
    </button>
  `;
}

function renderGroupedItemsHtml(projectId, showActions = false) {
  const pItems = getProjectItems(projectId);
  if (!pItems.length) {
    return `<div class="empty-state" style="padding:18px;">尚無設計細項</div>`;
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
      const rows = groups.get(zKey);
      const doneCnt = rows.filter((it) => it["是否完成"]).length;
      const sum = rows.reduce((a, it) => a + (num(it["內部估計費用"]) || num(it["數量"]) * num(it["單價"])), 0);
      const title = zKey || "主案細項";

      const lines = rows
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
              <div class="item-body">
                <span class="item-title">${esc(it["細項名稱"])}</span>
                ${it["規格與備註"] ? `<span class="item-note">${esc(it["規格與備註"])}</span>` : ""}
                ${
                  it["完稿圖檔雲端連結"]
                    ? `<a href="${esc(it["完稿圖檔雲端連結"])}" target="_blank" rel="noopener" style="margin-left:8px;font-size:11.5px;">完稿</a>`
                    : ""
                }
              </div>
              <div class="item-right">
                <span class="item-cost num">${cost !== "" ? fmtMoney(cost) : "—"}</span>
                ${renderDeliveryButton(it, "file")}
                ${renderDeliveryButton(it, "print")}
                ${
                  showActions
                    ? `<button class="btn btn-ghost btn-icon" type="button" title="編輯" data-edit-item="${esc(it["Item_ID"])}">${svgIcon("pencil")}</button>
                       <button class="btn btn-ghost btn-icon" type="button" title="刪除" data-delete-item="${esc(it["Item_ID"])}">${svgIcon("trash")}</button>`
                    : ""
                }
              </div>
            </div>
          `;
        })
        .join("");

      return `
        <div class="zone-group">
          <div class="zone-head">
            <span>${esc(title)}</span>
            <span class="num">${doneCnt}/${rows.length} · ${fmtMoney(sum)}</span>
          </div>
          ${lines}
        </div>
      `;
    })
    .join("");
}

function renderProjectRows(list) {
  const body = $("projectsListBody");
  if (!list.length) {
    body.innerHTML = `<div class="empty-state">沒有符合條件的案件</div>`;
    return;
  }

  body.innerHTML = list
    .map((p) => {
      const pid = p["Project_ID"];
      const st = getStatusObj(p["案件進度"]);
      const pay = computePayInfo(p);
      const pItems = getProjectItems(pid);
      const doneCnt = pItems.filter((it) => it["是否完成"]).length;
      const expanded = state.expandedIds.has(pid);

      const est = num(p["細項估價加總"]);
      const quote = num(p["實際對外報價"]);
      const overAmt = quote > 0 && est > quote ? est - quote : 0;

      const isCalOn = p["日曆同步狀態"] === "已同步";
      const displayDate = p["預計死線"] || p["結案日期"] || "";

      const popHtml =
        state.openStatusPopId === pid
          ? `<div class="status-popover" onclick="event.stopPropagation()">
               ${state.statuses
                 .map((opt) => {
                   const col = getStatusColor(opt["進度名稱"], opt["莫蘭迪色票"]);
                   return `
                     <button class="status-pop-opt" type="button" data-pick-status="${esc(opt["進度名稱"])}" data-pid="${esc(pid)}">
                       <span class="dot-6" style="background:${esc(col)};"></span>
                       <span>${esc(opt["進度名稱"])}</span>
                     </button>
                   `;
                 })
                 .join("")}
             </div>`
          : "";

      return `
        <div class="proj-row-block ${expanded ? "expanded" : ""} ${pay.isSettled ? "settled" : ""}">
          <div class="proj-row-main">
            <button class="exp-btn ${pItems.length ? "" : "disabled"}" type="button" data-toggle-exp="${esc(pid)}" title="展開細項">
              ${svgIcon("chevron-right")}
            </button>

            <div class="proj-name-cell" data-open-drawer="${esc(pid)}">
              <div class="proj-name-line">
                <span class="proj-name-text">${esc(p["案件名稱"])}</span>
                ${overAmt > 0 ? `<span class="over-alert num">超支 +$${Math.round(overAmt).toLocaleString("en-US")}</span>` : ""}
              </div>
              <div class="proj-meta-sub">
                <span class="num">${esc(pid)}</span>
                ${pItems.length ? `<span class="num">${doneCnt}/${pItems.length} 細項</span>` : `<span>單件</span>`}
                ${p["請款單紀錄"] ? `<span>已開請款</span>` : ""}
              </div>
            </div>

            <div style="min-width:0;font-size:12.5px;">
              <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p["窗口名稱"] || "—")}</div>
              <div style="font-size:11.5px;color:var(--ink-muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(p["公司抬頭"] || "")}</div>
            </div>

            <div class="status-wrap">
              <button class="status-tag" type="button" data-open-status-pop="${esc(pid)}">
                <span class="dot-6" style="background:${esc(st["色標"])};"></span>
                <span>${esc(st["進度名稱"])}</span>
              </button>
              ${popHtml}
            </div>

            <div class="inline-edit-cell num" data-inline-money="${esc(pid)}" data-field="實際對外報價" title="雙擊原地修改報價">
              ${fmtMoney(p["實際對外報價"], true)}
            </div>

            <div class="inline-edit-cell num" data-inline-money="${esc(pid)}" data-field="已收款項" title="雙擊原地修改實收" style="color:${num(p["已收款項"]) > 0 ? "var(--st-done)" : "var(--ink-muted)"};">
              ${fmtMoney(p["已收款項"])}
            </div>

            <div>
              <span class="pay-tag ${pay.cls} num">${esc(pay.label)}</span>
            </div>

            <div>
              <button class="inline-date-btn num" type="button" data-inline-date="${esc(pid)}" title="點擊選取死線日期">
                ${svgIcon("calendar")}
                <span>${displayDate || "排期"}</span>
                ${isCalOn ? `<span class="cal-indicator" title="已排入日曆"></span>` : ""}
              </button>
            </div>

            <div>
              <button class="btn btn-ghost btn-icon" type="button" data-open-drawer="${esc(pid)}" title="詳情">
                ${svgIcon("panel")}
              </button>
            </div>
          </div>

          ${pItems.length ? `<div class="proj-children">${renderGroupedItemsHtml(pid, false)}</div>` : ""}
        </div>
      `;
    })
    .join("");
}

function renderKanbanBoard(list) {
  const wrap = $("projectsKanbanWrap");
  wrap.innerHTML = state.statuses
    .map((s) => {
      const name = s["進度名稱"];
      const col = getStatusColor(name, s["莫蘭迪色票"]);
      const colItems = list.filter((p) => p["案件進度"] === name);
      const sum = colItems.reduce((a, p) => a + num(p["實際對外報價"]), 0);
      const cards = colItems.length
        ? colItems
            .map((p) => {
              const pay = computePayInfo(p);
              const items = getProjectItems(p["Project_ID"]);
              const done = items.filter((it) => it["是否完成"]).length;
              return `
                <div class="kanban-card ${pay.isSettled ? "settled" : ""}" data-open-drawer="${esc(p["Project_ID"])}">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;gap:6px;">
                    <span style="font-size:11px;color:var(--ink-muted);">${esc([p["窗口名稱"], p["公司抬頭"]].filter(Boolean).join(" / ") || "未指定")}</span>
                    <span class="pay-tag ${pay.cls} num">${esc(pay.label)}</span>
                  </div>
                  <div style="font-weight:500;margin-bottom:8px;">${esc(p["案件名稱"])}</div>
                  <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--ink-secondary);">
                    <span class="num">${fmtMoney(p["實際對外報價"], true)}</span>
                    <span class="num">${items.length ? `${done}/${items.length}` : "單件"}</span>
                  </div>
                </div>
              `;
            })
            .join("")
        : `<div class="empty-state" style="padding:18px 6px;">無案件</div>`;

      return `
        <div class="kanban-col">
          <div class="kanban-head">
            <span style="display:inline-flex;align-items:center;gap:6px;">
              <span class="dot-6" style="background:${esc(col)};"></span>
              <span>${esc(name)}</span>
              <span class="num" style="color:var(--ink-muted);font-size:11.5px;">${colItems.length}</span>
            </span>
            <span class="num" style="font-size:11.5px;color:var(--ink-muted);">${fmtMoney(sum)}</span>
          </div>
          ${cards}
        </div>
      `;
    })
    .join("");
}

function renderPricingTable() {
  const kw = ($("projectSearch").value || "").trim().toLowerCase();
  const pMap = new Map(state.projects.map((p) => [p["Project_ID"], p]));

  const filtered = state.items.filter((it) => {
    if (!kw) return true;
    const p = pMap.get(it["Project_ID"]);
    return [it["細項名稱"], it["所屬分區"], it["規格與備註"], p ? p["案件名稱"] : ""]
      .join(" ")
      .toLowerCase()
      .includes(kw);
  });

  const prices = filtered
    .map((it) => num(it["內部估計費用"]) || num(it["數量"]) * num(it["單價"]))
    .filter((v) => v > 0);
  const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
  $("pricingStatsText").textContent = prices.length
    ? `${filtered.length} 筆 · 均價 ${fmtMoney(avg)} · ${fmtPlain(Math.min(...prices))}–${fmtPlain(Math.max(...prices))}`
    : `${filtered.length} 筆`;

  $("pricingTableBody").innerHTML = filtered.length
    ? filtered
        .map((it) => {
          const p = pMap.get(it["Project_ID"]);
          const cost = num(it["內部估計費用"]) || num(it["數量"]) * num(it["單價"]);
          return `
            <tr style="cursor:pointer;" data-open-drawer="${esc(it["Project_ID"])}">
              <td style="font-weight:500;">${esc(it["細項名稱"])}</td>
              <td>${esc(p ? p["案件名稱"] : "")}</td>
              <td style="color:var(--ink-secondary);">${esc(it["所屬分區"] || "—")}</td>
              <td class="num" style="text-align:right;">${cost ? fmtMoney(cost) : "—"}</td>
              <td style="color:var(--ink-secondary);">${esc(it["規格與備註"] || "—")}</td>
              <td onclick="event.stopPropagation()">
                <div style="display:flex;gap:5px;">
                  ${renderDeliveryButton(it, "file")}
                  ${renderDeliveryButton(it, "print")}
                </div>
              </td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="6" class="empty-state">查無細項</td></tr>`;
}

// ==================== 行內原地編輯金額 ====================

function startInlineMoneyEdit(cellEl) {
  if (cellEl.querySelector("input")) return;
  const pid = cellEl.dataset.inlineMoney;
  const field = cellEl.dataset.field;
  const proj = state.projects.find((p) => p["Project_ID"] === pid);
  if (!proj) return;

  const origVal = proj[field] === "" || proj[field] === undefined ? "" : proj[field];
  const inp = document.createElement("input");
  inp.type = "number";
  inp.className = "inline-money-input num";
  inp.value = origVal;

  cellEl.innerHTML = "";
  cellEl.appendChild(inp);
  inp.focus();
  inp.select();

  let done = false;
  const commit = async (save) => {
    if (done) return;
    done = true;
    const nextVal = inp.value.trim();
    if (!save || String(nextVal) === String(origVal)) {
      renderProjectsView();
      return;
    }
    proj[field] = nextVal === "" ? "" : Number(nextVal);
    renderKpiInlineBar();
    renderSidebarFilters();
    renderProjectsView();

    try {
      const payload = { Project_ID: pid };
      payload[field] = nextVal;
      const res = await apiPost("updateProject", payload);
      const idx = state.projects.findIndex((p) => p["Project_ID"] === pid);
      if (idx !== -1 && res.data) state.projects[idx] = res.data;
      renderAll();
      showToast("金額已更新", "success", 1800);
    } catch (err) {
      proj[field] = origVal;
      renderAll();
      showToast("更新失敗：" + err.message, "error");
    }
  };

  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      commit(true);
    } else if (e.key === "Escape") {
      e.preventDefault();
      commit(false);
    }
  });
  inp.addEventListener("blur", () => commit(true));
}

// ==================== 右側詳情抽屜 ====================

function openDrawer(pid) {
  state.activeProjectId = pid;
  state.openStatusPopId = null;
  renderDrawerContent(pid);
  $("drawerBackdrop").classList.add("open");
  $("projectDrawer").classList.add("open");
  $("projectDrawer").setAttribute("aria-hidden", "false");
}

function closeDrawer() {
  state.activeProjectId = null;
  $("drawerBackdrop").classList.remove("open");
  $("projectDrawer").classList.remove("open");
  $("projectDrawer").setAttribute("aria-hidden", "true");
  closeMiniCal();
}

function renderDrawerCalendarControls(p) {
  const isCalOn = p["日曆同步狀態"] === "已同步";
  const formDate = $("dDeadline").value || $("dCloseDate").value;
  const savedDate = p["預計死線"] || p["結案日期"];
  const dateChanged = isCalOn && formDate && formDate !== savedDate;

  $("drawerCalHint").textContent = formDate ? `死線 ${formDate}` : "尚未設定死線";

  const wrap = $("drawerCalActionWrap");
  if (dateChanged) {
    wrap.innerHTML = `
      <button id="syncCalBtn" class="btn btn-primary btn-sm" type="button">更新日曆</button>
      <button id="cancelCalBtn" class="btn btn-danger btn-sm" type="button">取消同步</button>
    `;
  } else if (isCalOn) {
    wrap.innerHTML = `
      <button id="cancelCalBtn" class="btn btn-sm cal-action-btn synced" type="button">
        <span class="default-label">日曆：已排入</span>
        <span class="hover-label">取消同步</span>
      </button>
    `;
  } else {
    wrap.innerHTML = `
      <button id="syncCalBtn" class="btn btn-sm" type="button">排入日曆</button>
    `;
  }
}

function renderDrawerContent(pid) {
  const p = state.projects.find((x) => x["Project_ID"] === pid);
  if (!p) return;

  const pay = computePayInfo(p);
  $("drawerProjectTitle").textContent = p["案件名稱"];
  $("drawerPayBadge").className = `pay-tag ${pay.cls} num`;
  $("drawerPayBadge").textContent = pay.label;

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
  updateDriveOpenLink();

  const est = num(p["細項估價加總"]);
  const quote = num(p["實際對外報價"]);
  const overAmt = quote > 0 && est > quote ? est - quote : 0;
  const diff = quote - est;

  const cs = $("drawerCompareStrip");
  cs.className = `compare-strip ${overAmt > 0 ? "overbudget" : ""}`;
  cs.innerHTML = `
    <div class="compare-cell"><small>細項估價</small><strong class="num">${fmtMoney(est)}</strong></div>
    <div class="compare-cell"><small>實際報價</small><strong class="num">${fmtMoney(quote)}</strong></div>
    <div class="compare-cell">
      <small>${overAmt > 0 ? "警示" : "差額"}</small>
      <strong class="num" style="color:${overAmt > 0 ? "var(--st-alert)" : "var(--st-done)"};">
        ${overAmt > 0 ? `超支 +$${Math.round(overAmt).toLocaleString("en-US")}` : `${diff > 0 ? "+" : ""}${fmtMoney(diff)}`}
      </strong>
    </div>
  `;

  renderDrawerCalendarControls(p);

  const pItems = getProjectItems(pid);
  const doneCnt = pItems.filter((it) => it["是否完成"]).length;
  $("drawerItemsCount").textContent = `${doneCnt}/${pItems.length}`;
  const zones = Array.from(new Set(pItems.map((it) => it["所屬分區"]).filter(Boolean)));
  $("zoneNamesList").innerHTML = zones.map((z) => `<option value="${esc(z)}"></option>`).join("");
  $("drawerItemsContainer").innerHTML = renderGroupedItemsHtml(pid, true);
}

function updateDriveOpenLink() {
  const url = ($("dDriveUrl").value || "").trim();
  const a = $("dDriveOpenLink");
  if (url && /^https?:\/\//i.test(url)) {
    a.href = url;
    a.style.display = "inline";
  } else {
    a.style.display = "none";
  }
}

// ==================== 微型深色月曆 ====================

function openMiniCal(anchorEl, currentVal, onPick) {
  state.mcalOnPick = onPick;
  state.mcalCurrentVal = currentVal || "";
  const m = state.mcalCurrentVal.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) {
    state.mcalYear = Number(m[1]);
    state.mcalMonth = Number(m[2]) - 1;
  } else {
    const now = new Date();
    state.mcalYear = now.getFullYear();
    state.mcalMonth = now.getMonth();
  }
  renderMiniCalDays();

  const pop = $("miniCal");
  pop.classList.add("open");
  const rect = anchorEl.getBoundingClientRect();
  const w = 264;
  const h = 290;
  let left = rect.left;
  let top = rect.bottom + 6;
  if (left + w > window.innerWidth - 10) left = window.innerWidth - w - 10;
  if (left < 10) left = 10;
  if (top + h > window.innerHeight - 10) top = Math.max(10, rect.top - h - 6);
  pop.style.left = `${left}px`;
  pop.style.top = `${top}px`;
}

function closeMiniCal() {
  $("miniCal").classList.remove("open");
  state.mcalOnPick = null;
}

function renderMiniCalDays() {
  const y = state.mcalYear;
  const m = state.mcalMonth;
  $("mcalTitle").textContent = `${y}.${String(m + 1).padStart(2, "0")}`;

  const first = new Date(y, m, 1).getDay();
  const days = new Date(y, m + 1, 0).getDate();
  const prevDays = new Date(y, m, 0).getDate();
  const today = todayYMD();

  let html = "";
  for (let i = first - 1; i >= 0; i--) {
    html += `<button class="mcal-day muted num" type="button" disabled>${prevDays - i}</button>`;
  }
  for (let d = 1; d <= days; d++) {
    const ymd = `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    const cls = ["mcal-day", "num"];
    if (ymd === today) cls.push("today");
    if (ymd === state.mcalCurrentVal) cls.push("selected");
    html += `<button class="${cls.join(" ")}" type="button" data-mcal-pick="${ymd}">${d}</button>`;
  }
  $("mcalDays").innerHTML = html;
}

// ==================== 2. 業績財報（含直通請款單） ====================

function getProjectYear(p) {
  const ds = p["接案日期"] || p["結案日期"] || p["預計死線"] || "";
  const m = ds.match(/^(\d{4})/);
  return m ? m[1] : "未填";
}

function getReportProjects() {
  return state.projects.filter((p) => {
    const y = getProjectYear(p);
    if (state.reportYears.size && !state.reportYears.has(y)) return false;
    if (state.reportClients.size) {
      const m1 = p["窗口名稱"] && state.reportClients.has(p["窗口名稱"]);
      const m2 = p["公司抬頭"] && state.reportClients.has(p["公司抬頭"]);
      const m3 = !p["窗口名稱"] && !p["公司抬頭"] && state.reportClients.has("未分類");
      if (!m1 && !m2 && !m3) return false;
    }
    return true;
  });
}

function renderReportsView() {
  const years = Array.from(new Set(state.projects.map(getProjectYear))).sort().reverse();
  $("reportYearChips").innerHTML =
    `<button class="chip ${state.reportYears.size === 0 ? "active" : ""}" type="button" data-rep-year="__ALL__">全部</button>` +
    years
      .map((y) => `<button class="chip num ${state.reportYears.has(y) ? "active" : ""}" type="button" data-rep-year="${esc(y)}">${esc(y)}</button>`)
      .join("");

  const cSet = new Set();
  state.clients.forEach((c) => c["窗口名稱"] && cSet.add(c["窗口名稱"]));
  state.projects.forEach((p) => {
    if (p["窗口名稱"]) cSet.add(p["窗口名稱"]);
    if (p["公司抬頭"]) cSet.add(p["公司抬頭"]);
    if (!p["窗口名稱"] && !p["公司抬頭"]) cSet.add("未分類");
  });
  $("reportClientChips").innerHTML = Array.from(cSet)
    .map((c) => `<button class="chip ${state.reportClients.has(c) ? "active" : ""}" type="button" data-rep-client="${esc(c)}">${esc(c)}</button>`)
    .join("");

  const list = getReportProjects();
  const totalQ = list.reduce((a, p) => a + num(p["實際對外報價"]), 0);
  const totalP = list.reduce((a, p) => a + num(p["已收款項"]), 0);
  const totalU = list.reduce((a, p) => a + Math.max(0, num(p["實際對外報價"]) - num(p["已收款項"])), 0);
  const avg = list.length ? totalQ / list.length : 0;

  $("reportSummaryStrip").innerHTML = `
    <div class="rep-metric"><small>成交業績</small><strong class="num">${fmtMoney(totalQ)}</strong></div>
    <div class="rep-metric"><small>已實收</small><strong class="num" style="color:var(--st-done);">${fmtMoney(totalP)}</strong></div>
    <div class="rep-metric"><small>未收餘額</small><strong class="num" style="color:var(--st-pending);">${fmtMoney(totalU)}</strong></div>
    <div class="rep-metric"><small>平均客單</small><strong class="num">${fmtMoney(avg)}</strong></div>
  `;

  // 客戶排行長條
  const map = new Map();
  list.forEach((p) => {
    const k = p["公司抬頭"] || p["窗口名稱"] || "未分類";
    const cur = map.get(k) || { amt: 0, cnt: 0 };
    cur.amt += num(p["實際對外報價"]);
    cur.cnt++;
    map.set(k, cur);
  });
  const ranked = Array.from(map.entries()).sort((a, b) => b[1].amt - a[1].amt);
  const maxAmt = ranked.length ? Math.max(...ranked.map((r) => r[1].amt), 1) : 1;

  $("reportClientRankChart").innerHTML = ranked.length
    ? ranked
        .map(([name, info]) => {
          const share = totalQ > 0 ? Math.round((info.amt / totalQ) * 100) : 0;
          const pct = Math.max(3, Math.round((info.amt / maxAmt) * 100));
          return `
            <div class="rank-item">
              <div class="rank-top">
                <span>${esc(name)} <span style="color:var(--ink-muted);" class="num">${info.cnt}件</span></span>
                <span class="num">${fmtMoney(info.amt)} · ${share}%</span>
              </div>
              <div class="rank-track"><div class="rank-fill" style="width:${pct}%;"></div></div>
            </div>
          `;
        })
        .join("")
    : `<div class="empty-state">無資料</div>`;

  // 1–12 月 SVG 趨勢圖
  const mQ = new Array(12).fill(0);
  const mP = new Array(12).fill(0);
  list.forEach((p) => {
    const m = (p["接案日期"] || p["結案日期"] || "").match(/^\d{4}-(\d{2})/);
    if (m) {
      const i = Number(m[1]) - 1;
      if (i >= 0 && i < 12) {
        mQ[i] += num(p["實際對外報價"]);
        mP[i] += num(p["已收款項"]);
      }
    }
  });
  const maxM = Math.max(...mQ, 10000);
  const svgW = 560;
  const svgH = 200;
  const padT = 22;
  const padB = 26;
  const plotH = svgH - padT - padB;
  const slot = (svgW - 24) / 12;
  const bw = Math.min(18, slot * 0.48);
  const isDark = state.theme === "dark";
  const txtCol = isDark ? "#8E8E93" : "#6E6E73";
  const lineCol = isDark ? "#27272A" : "#E4E4E0";
  const barQCol = isDark ? "rgba(111,147,168,0.42)" : "rgba(91,122,140,0.32)";
  const barPCol = isDark ? "#608F6E" : "#4D7358";

  let bars = "";
  for (let i = 0; i < 12; i++) {
    const cx = 12 + slot * i + slot / 2;
    const qh = Math.round((mQ[i] / maxM) * plotH);
    const ph = Math.round((mP[i] / maxM) * plotH);
    const qy = padT + plotH - qh;
    const py = padT + plotH - ph;
    const lbl = mQ[i] >= 10000 ? (mQ[i] / 10000).toFixed(1).replace(/\.0$/, "") + "w" : mQ[i] > 0 ? Math.round(mQ[i] / 1000) + "k" : "";
    bars += `
      <rect x="${cx - bw / 2}" y="${qy}" width="${bw}" height="${Math.max(1, qh)}" rx="2" fill="${barQCol}"></rect>
      ${ph > 0 ? `<rect x="${cx - bw / 2}" y="${py}" width="${bw}" height="${ph}" rx="2" fill="${barPCol}"></rect>` : ""}
      ${lbl ? `<text x="${cx}" y="${qy - 5}" text-anchor="middle" font-size="9.5" fill="${txtCol}">${lbl}</text>` : ""}
      <text x="${cx}" y="${svgH - 7}" text-anchor="middle" font-size="10" fill="${txtCol}">${i + 1}</text>
    `;
  }
  $("reportMonthlyTrendChart").innerHTML = `
    <svg viewBox="0 0 ${svgW} ${svgH}" style="width:100%;height:auto;display:block;">
      <line x1="12" y1="${padT + plotH}" x2="${svgW - 12}" y2="${padT + plotH}" stroke="${lineCol}" stroke-width="1"/>
      <line x1="12" y1="${padT + plotH / 2}" x2="${svgW - 12}" y2="${padT + plotH / 2}" stroke="${lineCol}" stroke-dasharray="3 3"/>
      ${bars}
    </svg>
  `;

  // 明細表與未收勾選
  const unpaidInList = list.filter((p) => computePayInfo(p).balance > 0);
  $("reportTableCount").textContent = `${list.length} 筆 · 未收 ${unpaidInList.length} 筆`;

  const checkedInList = list.filter((p) => state.reportCheckedIds.has(p["Project_ID"]));
  $("reportSelectedUnpaidHint").textContent = checkedInList.length
    ? `已勾選 ${checkedInList.length} 筆案件`
    : `未勾選時將自動帶入目前篩選中的 ${unpaidInList.length} 筆未收案件`;

  $("reportTableBody").innerHTML = list.length
    ? list
        .map((p) => {
          const pay = computePayInfo(p);
          const st = getStatusObj(p["案件進度"]);
          const checked = state.reportCheckedIds.has(p["Project_ID"]);
          return `
            <tr>
              <td class="no-print">
                <input type="checkbox" data-rep-check="${esc(p["Project_ID"])}" ${checked ? "checked" : ""} style="accent-color:var(--st-done);" />
              </td>
              <td class="num" style="color:var(--ink-secondary);">${esc(p["接案日期"] || "—")}</td>
              <td style="font-weight:500;cursor:pointer;" data-open-drawer="${esc(p["Project_ID"])}">${esc(p["案件名稱"])}</td>
              <td>${esc([p["窗口名稱"], p["公司抬頭"]].filter(Boolean).join(" / ") || "—")}</td>
              <td><span class="status-tag" style="cursor:default;"><span class="dot-6" style="background:${esc(st["色標"])};"></span>${esc(st["進度名稱"])}</span></td>
              <td><span class="pay-tag ${pay.cls} num">${esc(pay.label)}</span></td>
              <td class="num" style="text-align:right;">${fmtMoney(p["實際對外報價"], true)}</td>
              <td class="num" style="text-align:right;color:var(--st-done);">${fmtMoney(p["已收款項"])}</td>
              <td class="num" style="text-align:right;color:${pay.balance > 0 ? "var(--st-pending)" : "var(--ink-muted)"};">${fmtMoney(pay.balance)}</td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="9" class="empty-state">無符合條件的案件</td></tr>`;
}

function handoffReportToInvoice() {
  const list = getReportProjects();
  let targets = list.filter((p) => state.reportCheckedIds.has(p["Project_ID"]));
  if (!targets.length) {
    targets = list.filter((p) => computePayInfo(p).balance > 0);
  }
  if (!targets.length) {
    showToast("目前篩選條件中沒有未收款案件", "warning");
    return;
  }

  state.invSelectedIds = new Set(targets.map((p) => p["Project_ID"]));
  state.invMergeByProject = targets.length > 1;
  state.invPaginate = false;
  state.invPage = 1;

  const first = targets[0];
  const clientObj = state.clients.find((c) => c["窗口名稱"] === first["窗口名稱"]);
  $("invCompany").value = (clientObj && clientObj["公司抬頭"]) || first["公司抬頭"] || first["窗口名稱"] || "";
  $("invDefaultRemark").value = first["公司抬頭"] || (clientObj && clientObj["備註簡稱"]) || first["窗口名稱"] || "";
  $("invDocTitle").value = targets.length === 1 ? first["案件名稱"] : `${$("invCompany").value || "合併"}請款單`;

  switchView("invoices");
  renderInvoiceChecklist();
  renderInvoiceCanvas();
  showToast(`已帶入 ${targets.length} 筆案件至請款單套版`, "success");
}

function exportReportCsv() {
  const list = getReportProjects();
  if (!list.length) return showToast("無可匯出案件", "warning");
  const headers = ["接案日期", "代碼", "案件名稱", "窗口", "公司抬頭", "進度", "帳務", "報價", "實收", "餘額"];
  const rows = list.map((p) => {
    const pay = computePayInfo(p);
    return [p["接案日期"], p["Project_ID"], p["案件名稱"], p["窗口名稱"], p["公司抬頭"], p["案件進度"], pay.status, num(p["實際對外報價"]), num(p["已收款項"]), pay.balance]
      .map((c) => `"${String(c === undefined ? "" : c).replace(/"/g, '""')}"`)
      .join(",");
  });
  const blob = new Blob(["\uFEFF" + [headers.join(","), ...rows].join("\r\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `宅在家_對帳報表_${todayYMD().replace(/-/g, "")}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("已匯出 CSV", "success");
}

// ==================== 3. 橫式請款單套版中心 ====================

function probeDefaultInvoiceTemplate() {
  const saved = localStorage.getItem(KEYS.INV_BG);
  if (saved) {
    const img = new Image();
    img.onload = () => {
      state.invBgImage = img;
      $("invBgStatus").textContent = "已載入本機記憶底圖";
      renderInvoiceCanvas();
    };
    img.src = saved;
    return;
  }
  const files = ["空白請款單.png", "請款單底圖.png", "空白請款單.jpg", "invoice_template.png"];
  let i = 0;
  const next = () => {
    if (i >= files.length) return;
    const f = files[i++];
    const img = new Image();
    img.onload = () => {
      state.invBgImage = img;
      $("invBgStatus").textContent = `自動載入 ${f}`;
      renderInvoiceCanvas();
    };
    img.onerror = next;
    img.src = f;
  };
  next();
}

function buildInvoiceRows() {
  const selected = state.projects.filter((p) => state.invSelectedIds.has(p["Project_ID"]));
  const defRemark = ($("invDefaultRemark").value || "").trim();
  const rows = [];

  if (state.invMode === "B") {
    selected.forEach((p) => {
      const items = getProjectItems(p["Project_ID"]);
      if (items.length) {
        items.forEach((it) => {
          rows.push({
            name: it["所屬分區"] ? `${it["所屬分區"]}｜${it["細項名稱"]}` : it["細項名稱"],
            qty: "",
            unit: "",
            total: "",
            remark: "",
          });
        });
      } else {
        rows.push({ name: p["案件名稱"], qty: "", unit: "", total: "", remark: "" });
      }
    });
    const grandTotal = selected.reduce((a, p) => {
      const q = num(p["實際對外報價"]);
      const paid = num(p["已收款項"]);
      return a + (q > paid ? q - paid : q);
    }, 0);
    return { rows, grandTotal };
  }

  let grandTotal = 0;
  selected.forEach((p) => {
    const cObj = state.clients.find((c) => c["窗口名稱"] === p["窗口名稱"]);
    const remark = defRemark || p["公司抬頭"] || (cObj && cObj["備註簡稱"]) || p["窗口名稱"] || "";
    const items = getProjectItems(p["Project_ID"]);
    const q = num(p["實際對外報價"]);
    const paid = num(p["已收款項"]);
    const due = q > paid ? q - paid : q;

    if (state.invMergeByProject || !items.length) {
      grandTotal += due;
      rows.push({ name: p["案件名稱"], qty: 1, unit: due, total: due, remark });
    } else {
      let sum = 0;
      items.forEach((it) => {
        const qty = it["數量"] !== "" ? num(it["數量"]) : 1;
        const line = it["內部估計費用"] !== "" ? num(it["內部估計費用"]) : num(it["數量"]) * num(it["單價"]);
        const unit = it["單價"] !== "" ? num(it["單價"]) : qty > 0 ? Math.round(line / qty) : line;
        sum += line;
        rows.push({ name: `${p["案件名稱"]}｜${it["細項名稱"]}`, qty, unit, total: line, remark });
      });
      grandTotal += sum > 0 ? sum : due;
    }
  });
  return { rows, grandTotal };
}

function renderInvoiceChecklist() {
  if (!$("invDate").value) $("invDate").value = todayYMD();
  const fc = $("invClientFilter").value;
  const list = state.projects.filter((p) => !fc || p["窗口名稱"] === fc);
  $("invProjectChecklist").innerHTML = list.length
    ? list
        .map((p) => {
          const pid = p["Project_ID"];
          const checked = state.invSelectedIds.has(pid);
          return `
            <label style="display:flex;align-items:flex-start;gap:7px;padding:6px;border-radius:4px;cursor:pointer;${checked ? "background:var(--bg-active);" : ""}">
              <input type="checkbox" data-inv-check="${esc(pid)}" ${checked ? "checked" : ""} style="margin-top:2px;accent-color:var(--st-done);" />
              <div style="flex:1;min-width:0;font-size:12px;">
                <div style="font-weight:500;">${esc(p["案件名稱"])}</div>
                <div style="color:var(--ink-muted);display:flex;justify-content:space-between;">
                  <span>${esc([p["窗口名稱"], p["公司抬頭"]].filter(Boolean).join(" / ") || "未指定")}</span>
                  <span class="num">${fmtMoney(p["實際對外報價"], true)}</span>
                </div>
              </div>
            </label>
          `;
        })
        .join("")
    : `<div class="empty-state" style="padding:14px;">無案件</div>`;
}

function drawBuiltinBackdrop(ctx, w, h) {
  ctx.fillStyle = "#faf9f6";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#d4d4ce";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(44, 44, w - 88, h - 88);

  ctx.fillStyle = "#1c1c1e";
  ctx.textAlign = "right";
  ctx.font = '600 26px "Noto Serif TC", "PMingLiU", serif';
  ctx.fillText("宅在家 × 企劃設計", w - 92, 114);
  ctx.fillStyle = "#6e6e73";
  ctx.font = '400 13px "Inter", sans-serif';
  ctx.fillText("MARCOM & DESIGN  ·  請款單", w - 92, 140);

  const c = state.invCalib;
  const sx = (c.tableX / 100) * w;
  const ex = w - 92;
  const sy = (c.tableY / 100) * h;
  const rh = (c.rowH / 100) * h;

  ctx.fillStyle = "#52525b";
  ctx.font = '500 17px "Noto Serif TC", "PMingLiU", serif';
  const hy = sy - rh * 0.7;
  ctx.textAlign = "left";
  ctx.fillText("項目明細", sx, hy);
  if (state.invMode === "A") {
    ctx.textAlign = "right";
    ctx.fillText("數量", (c.qtyX / 100) * w, hy);
    ctx.fillText("單價", (c.unitX / 100) * w, hy);
    ctx.fillText("總價", (c.totalX / 100) * w, hy);
    ctx.textAlign = "left";
    ctx.fillText("備註", (c.remarkX / 100) * w, hy);
  }

  ctx.strokeStyle = "#27272a";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy - rh * 0.45);
  ctx.lineTo(ex, sy - rh * 0.45);
  ctx.stroke();

  ctx.strokeStyle = "#dcdcd6";
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const y = sy + i * rh + rh * 0.28;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(ex, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#52525b";
  ctx.font = '500 19px "Noto Serif TC", "PMingLiU", serif';
  ctx.textAlign = "left";
  ctx.fillText("Company:", sx, (c.companyY / 100) * h);
  ctx.fillText("date:", sx, (c.dateY / 100) * h);
  ctx.textAlign = "right";
  ctx.fillText("合計 NT$", (c.sumX / 100) * w - 155, (c.sumY / 100) * h);
}

function renderInvoiceCanvas() {
  const canvas = $("invoiceCanvas");
  const ctx = canvas.getContext("2d");

  if (state.invBgImage) {
    const tw = Math.min(2000, Math.max(1400, state.invBgImage.naturalWidth || 1600));
    const ratio = (state.invBgImage.naturalHeight || 1131) / (state.invBgImage.naturalWidth || 1600);
    canvas.width = tw;
    canvas.height = Math.round(tw * ratio);
  } else {
    canvas.width = 1600;
    canvas.height = 1131;
  }

  const w = canvas.width;
  const h = canvas.height;
  const c = state.invCalib;
  const sf = w / 1600;

  if (state.invBgImage) ctx.drawImage(state.invBgImage, 0, 0, w, h);
  else drawBuiltinBackdrop(ctx, w, h);

  const { rows, grandTotal } = buildInvoiceRows();
  const totalPages = Math.max(1, Math.ceil(rows.length / 8));
  if (state.invPage > totalPages) state.invPage = totalPages;

  const pill = $("invRowCountPill");
  const banner = $("invLimitBanner");
  const pager = $("invPaginationBar");

  if (rows.length > 8) {
    pill.className = "pay-tag pending num";
    pill.textContent = `${rows.length} / 8 超限`;
    banner.style.display = "block";
    banner.innerHTML = `
      <div style="margin-bottom:6px;">目前 ${rows.length} 列，超過 8 列上限</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        ${state.invMode === "A" && !state.invMergeByProject ? `<button id="invAutoMergeBtn" class="btn btn-primary btn-sm" type="button">合併同專案</button>` : ""}
        <button id="invSplitPagesBtn" class="btn btn-sm" type="button">${state.invPaginate ? `分頁中 (${totalPages}頁)` : `拆分為 ${totalPages} 頁`}</button>
      </div>
    `;
  } else {
    pill.className = "pay-tag settled num";
    pill.textContent = `${rows.length} / 8`;
    banner.style.display = "none";
  }

  if (rows.length > 8 && state.invPaginate) {
    pager.style.display = "flex";
    $("invPageLabel").textContent = `${state.invPage} / ${totalPages}`;
    $("invPrevPageBtn").disabled = state.invPage <= 1;
    $("invNextPageBtn").disabled = state.invPage >= totalPages;
  } else {
    pager.style.display = "none";
  }

  const visible = rows.length > 8 && state.invPaginate ? rows.slice((state.invPage - 1) * 8, state.invPage * 8) : rows.slice(0, 8);
  const serif = '"Noto Serif TC", "PMingLiU", "新細明體", serif';
  ctx.fillStyle = "#1c1c1e";
  ctx.textBaseline = "alphabetic";

  const title = ($("invDocTitle").value || "").trim();
  if (state.invMode === "B" && title) {
    ctx.font = `600 ${Math.round(c.titleSz * sf)}px ${serif}`;
    ctx.textAlign = "left";
    ctx.fillText(title, (c.titleX / 100) * w, (c.titleY / 100) * h);
  }

  const fPx = Math.round(c.fontSz * sf);
  ctx.font = `500 ${fPx}px ${serif}`;
  const sx = (c.tableX / 100) * w;
  const sy = (c.tableY / 100) * h;
  const rh = (c.rowH / 100) * h;

  visible.forEach((r, idx) => {
    const y = sy + idx * rh;
    ctx.textAlign = "left";
    ctx.fillText(String(r.name || ""), sx, y);
    if (state.invMode === "A") {
      ctx.textAlign = "right";
      if (r.qty !== "") ctx.fillText(String(r.qty), (c.qtyX / 100) * w, y);
      if (r.unit !== "") ctx.fillText(fmtPlain(r.unit), (c.unitX / 100) * w, y);
      if (r.total !== "") ctx.fillText(fmtPlain(r.total), (c.totalX / 100) * w, y);
      ctx.textAlign = "left";
      if (r.remark) ctx.fillText(String(r.remark), (c.remarkX / 100) * w, y);
    }
  });

  const sumVal =
    rows.length > 8 && state.invPaginate && state.invPage < totalPages
      ? visible.reduce((a, r) => a + num(r.total), 0)
      : grandTotal;

  ctx.font = `600 ${Math.round((c.fontSz + 4) * sf)}px ${serif}`;
  ctx.textAlign = "right";
  ctx.fillText(fmtPlain(sumVal), (c.sumX / 100) * w, (c.sumY / 100) * h);

  ctx.font = `500 ${fPx}px ${serif}`;
  ctx.textAlign = "left";
  const comp = ($("invCompany").value || "").trim();
  const roc = toROCDate($("invDate").value || todayYMD());
  if (comp) ctx.fillText(comp, (c.companyX / 100) * w, (c.companyY / 100) * h);
  if (roc) ctx.fillText(roc, (c.dateX / 100) * w, (c.dateY / 100) * h);

  renderCalibPins();
}

function renderCalibPins() {
  const ov = $("calibOverlay");
  ov.classList.toggle("active", state.invCalibMode);
  $("calibControlsPanel").style.display = state.invCalibMode ? "block" : "none";
  if (!state.invCalibMode) {
    ov.innerHTML = "";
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
    { label: "標題", x: c.titleX, y: c.titleY, xk: "titleX", yk: "titleY" },
    { label: "明細", x: c.tableX, y: c.tableY, xk: "tableX", yk: "tableY" },
    { label: "數量", x: c.qtyX, y: c.tableY, xk: "qtyX", yk: "" },
    { label: "單價", x: c.unitX, y: c.tableY, xk: "unitX", yk: "" },
    { label: "總價", x: c.totalX, y: c.tableY, xk: "totalX", yk: "" },
    { label: "備註", x: c.remarkX, y: c.tableY, xk: "remarkX", yk: "" },
    { label: "合計", x: c.sumX, y: c.sumY, xk: "sumX", yk: "sumY" },
    { label: "Company", x: c.companyX, y: c.companyY, xk: "companyX", yk: "companyY" },
    { label: "date", x: c.dateX, y: c.dateY, xk: "dateX", yk: "dateY" },
  ];
  ov.innerHTML = pins
    .map((p) => `<div class="calib-pin" style="left:${p.x}%;top:${p.y}%;" data-px="${p.xk}" data-py="${p.yk}">${p.label}</div>`)
    .join("");
}

function setupCalibDrag() {
  let active = null;
  $("calibOverlay").addEventListener("pointerdown", (e) => {
    const pin = e.target.closest(".calib-pin");
    if (!pin) return;
    e.preventDefault();
    active = pin;
    pin.setPointerCapture(e.pointerId);
  });
  $("calibOverlay").addEventListener("pointermove", (e) => {
    if (!active) return;
    const r = $("invCanvasWrapper").getBoundingClientRect();
    const px = Math.max(2, Math.min(96, ((e.clientX - r.left) / r.width) * 100));
    const py = Math.max(2, Math.min(96, ((e.clientY - r.top) / r.height) * 100));
    if (active.dataset.px) state.invCalib[active.dataset.px] = Number(px.toFixed(1));
    if (active.dataset.py) state.invCalib[active.dataset.py] = Number(py.toFixed(1));
    renderInvoiceCanvas();
  });
  $("calibOverlay").addEventListener("pointerup", () => {
    if (!active) return;
    active = null;
    saveCalib();
    showToast("座標已記憶", "success", 1500);
  });
}

function exportInvoicePng() {
  if (!state.invSelectedIds.size) return showToast("請先勾選請款案件", "warning");
  const wasCalib = state.invCalibMode;
  state.invCalibMode = false;
  renderInvoiceCanvas();

  const ymd = ($("invDate").value || todayYMD()).replace(/-/g, "");
  const title = ($("invDocTitle").value || "請款單").trim().replace(/[\\/:*?"<>|]/g, "_");
  const { rows } = buildInvoiceRows();
  const suffix = rows.length > 8 && state.invPaginate ? `_P${state.invPage}` : "";
  const fileName = `${ymd} ${title}${suffix}.png`;

  const a = document.createElement("a");
  a.download = fileName;
  a.href = $("invoiceCanvas").toDataURL("image/png", 1.0);
  a.click();

  if (wasCalib) {
    state.invCalibMode = true;
    renderInvoiceCanvas();
  }
  showToast(`已匯出 ${fileName}`, "success");
  setTimeout(() => {
    if (confirm(`已下載「${fileName}」，是否同步標記這些案件為已請款？`)) {
      handleMarkInvoiced(false);
    }
  }, 400);
}

// ==================== 4. 窗口客戶庫 ====================

function renderClientsView() {
  const body = $("clientsTableBody");
  if (!state.clients.length) {
    body.innerHTML = `<tr><td colspan="7" class="empty-state">尚無客戶</td></tr>`;
    return;
  }
  body.innerHTML = state.clients
    .map((c) => {
      const rel = state.projects.filter((p) => p["窗口名稱"] === c["窗口名稱"]);
      const sumQ = rel.reduce((a, p) => a + num(p["實際對外報價"]), 0);
      const unpaid = rel.reduce((a, p) => a + Math.max(0, num(p["實際對外報價"]) - num(p["已收款項"])), 0);
      return `
        <tr>
          <td style="font-weight:500;">${esc(c["窗口名稱"])}</td>
          <td>${esc(c["公司抬頭"] || "—")}</td>
          <td style="color:var(--ink-secondary);">${esc(c["備註簡稱"] || "—")}</td>
          <td style="font-size:12px;color:var(--ink-secondary);">
            <div>${esc(c["聯絡方式"] || "—")}</div>
            <div>${esc(c["預設付款條件"] || "")}</div>
          </td>
          <td class="num" style="text-align:right;">${rel.length} 件 · ${fmtMoney(sumQ)}</td>
          <td class="num" style="text-align:right;color:${unpaid > 0 ? "var(--st-pending)" : "var(--st-done)"};">
            ${unpaid > 0 ? fmtMoney(unpaid) : "已結清"}
          </td>
          <td style="text-align:right;">
            <div style="display:inline-flex;gap:5px;">
              <button class="btn btn-sm" type="button" data-copy-line="${esc(c["窗口名稱"])}">${svgIcon("copy")}<span>複製對帳</span></button>
              <button class="btn btn-sm" type="button" data-edit-client="${esc(c["Client_ID"])}">編輯</button>
              <button class="btn btn-danger btn-sm" type="button" data-delete-client="${esc(c["Client_ID"])}">刪除</button>
            </div>
          </td>
        </tr>
      `;
    })
    .join("");
}

async function copyLineReconciliation(contactName) {
  const unpaid = state.projects.filter((p) => p["窗口名稱"] === contactName && computePayInfo(p).balance > 0);
  if (!unpaid.length) return showToast(`${contactName} 目前無未收款案件`, "success");

  let total = 0;
  const lines = unpaid.map((p, i) => {
    const q = num(p["實際對外報價"]);
    const paid = num(p["已收款項"]);
    const bal = Math.max(0, q - paid);
    total += bal;
    return `${i + 1}. ${p["案件名稱"]}${p["公司抬頭"] ? `（${p["公司抬頭"]}）` : ""}：${fmtMoney(bal)}${paid > 0 ? `（報價 ${fmtPlain(q)}，已收 ${fmtPlain(paid)}）` : ""}`;
  });
  const txt = [
    `${contactName} 您好，近期案件對帳明細如下：`,
    "",
    ...lines,
    "",
    `待收合計：${fmtMoney(total)}`,
    "再煩請協助確認，謝謝。",
    "— 宅在家 × 企劃設計 MARCOM & DESIGN",
  ].join("\n");

  try {
    await navigator.clipboard.writeText(txt);
    showToast(`已複製 ${contactName} 對帳明細`, "success");
  } catch (e) {
    prompt("請複製以下對帳文字：", txt);
  }
}

// ==================== 5. 系統偏好設定 ====================

function renderStatusesTable() {
  $("statusesTableBody").innerHTML = state.statuses
    .map((s) => {
      const col = getStatusColor(s["進度名稱"], s["莫蘭迪色票"]);
      return `
        <tr>
          <td><span class="status-tag" style="cursor:default;"><span class="dot-6" style="background:${esc(col)};"></span>${esc(s["進度名稱"])}</span></td>
          <td class="num">${esc(s["排序權重"])}</td>
          <td>${s["自動補填結案日"] ? "是" : "—"}</td>
          <td style="text-align:right;">
            <button class="btn btn-sm" type="button" data-edit-status="${esc(s["進度名稱"])}">編輯</button>
            <button class="btn btn-danger btn-sm" type="button" data-delete-status="${esc(s["進度名稱"])}">刪除</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

// ==================== 寫入動作 ====================

async function handleLogin(e) {
  e.preventDefault();
  const url = $("loginApiUrl").value.trim();
  const token = $("loginToken").value.trim();
  const errEl = $("authError");
  errEl.classList.remove("show");
  state.apiUrl = url;
  state.token = token;
  $("loginSubmitBtn").disabled = true;
  try {
    await loadAllData();
    if ($("rememberLogin").checked) {
      localStorage.setItem(KEYS.API_URL, url);
      localStorage.setItem(KEYS.TOKEN, token);
    } else {
      localStorage.removeItem(KEYS.TOKEN);
    }
    $("settingApiUrl").value = state.apiUrl;
    $("settingToken").value = state.token;
    $("authOverlay").classList.add("hidden");
    showToast("連線成功", "success");
  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.add("show");
  } finally {
    $("loginSubmitBtn").disabled = false;
  }
}

async function handlePickStatus(pid, nextStatus) {
  state.openStatusPopId = null;
  const idx = state.projects.findIndex((p) => p["Project_ID"] === pid);
  if (idx === -1) return;
  const prev = state.projects[idx]["案件進度"];
  state.projects[idx]["案件進度"] = nextStatus;
  renderAll();
  try {
    const res = await apiPost("updateProject", { Project_ID: pid, 案件進度: nextStatus });
    if (res.data) state.projects[idx] = res.data;
    renderAll();
    showToast(res.autoFilledCloseDate ? "已結案並補填今日" : `進度改為 ${nextStatus}`, "success", 2000);
  } catch (err) {
    state.projects[idx]["案件進度"] = prev;
    renderAll();
    showToast(err.message, "error");
  }
}

async function handleInlineDateSave(pid, ymd) {
  const idx = state.projects.findIndex((p) => p["Project_ID"] === pid);
  if (idx === -1) return;
  const prev = state.projects[idx]["預計死線"];
  state.projects[idx]["預計死線"] = ymd;
  renderProjectsView();
  try {
    const res = await apiPost("updateProject", { Project_ID: pid, 預計死線: ymd });
    if (res.data) state.projects[idx] = res.data;
    renderAll();
    showToast(ymd ? `死線設為 ${ymd}` : "已清除死線", "success", 1800);
  } catch (err) {
    state.projects[idx]["預計死線"] = prev;
    renderProjectsView();
    showToast(err.message, "error");
  }
}

async function handleToggleDelivery(itemId, type) {
  const it = state.items.find((x) => x["Item_ID"] === itemId);
  if (!it) return;
  const needKey = type === "file" ? "需給檔" : "需印刷";
  const doneKey = type === "file" ? "已給檔" : "已印刷";
  const prevNeed = !!it[needKey];
  const prevDone = !!it[doneKey];
  const nextDone = !prevDone;

  it[needKey] = nextDone;
  it[doneKey] = nextDone;
  renderProjectsView();
  if (state.activeProjectId) renderDrawerContent(state.activeProjectId);

  try {
    const payload = { Item_ID: itemId, recalcEstimate: false };
    payload[needKey] = nextDone;
    payload[doneKey] = nextDone;
    await apiPost("updateItem", payload);
  } catch (err) {
    it[needKey] = prevNeed;
    it[doneKey] = prevDone;
    renderProjectsView();
    if (state.activeProjectId) renderDrawerContent(state.activeProjectId);
    showToast(err.message, "error");
  }
}

async function handleToggleItemDone(itemId, checked) {
  const it = state.items.find((x) => x["Item_ID"] === itemId);
  if (!it) return;
  const prev = !!it["是否完成"];
  it["是否完成"] = checked;
  renderProjectsView();
  if (state.activeProjectId) renderDrawerContent(state.activeProjectId);
  try {
    await apiPost("toggleItemDone", { Item_ID: itemId, 是否完成: checked });
  } catch (err) {
    it["是否完成"] = prev;
    renderProjectsView();
    if (state.activeProjectId) renderDrawerContent(state.activeProjectId);
    showToast(err.message, "error");
  }
}

async function handleCreateProject(e) {
  e.preventDefault();
  $("npSubmitBtn").disabled = true;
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
    showToast("已建立案件", "success");
    if (res.data && res.data["Project_ID"]) openDrawer(res.data["Project_ID"]);
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    $("npSubmitBtn").disabled = false;
  }
}

async function handleSaveProjectDrawer() {
  if (!state.activeProjectId) return;
  $("saveProjectBtn").disabled = true;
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
    showToast("已儲存修改", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    $("saveProjectBtn").disabled = false;
  }
}

async function handleDeleteProjectDrawer() {
  if (!state.activeProjectId) return;
  const p = state.projects.find((x) => x["Project_ID"] === state.activeProjectId);
  if (!confirm(`確定刪除「${p ? p["案件名稱"] : ""}」及其細項？`)) return;
  try {
    await apiPost("deleteProject", { Project_ID: state.activeProjectId });
    state.projects = state.projects.filter((x) => x["Project_ID"] !== state.activeProjectId);
    state.items = state.items.filter((x) => x["Project_ID"] !== state.activeProjectId);
    closeDrawer();
    renderAll();
    showToast("案件已刪除", "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function handleSyncCalendar() {
  if (!state.activeProjectId) return;
  const p = state.projects.find((x) => x["Project_ID"] === state.activeProjectId);
  try {
    if (p && (p["預計死線"] !== $("dDeadline").value || p["結案日期"] !== $("dCloseDate").value || p["案件名稱"] !== $("dName").value.trim())) {
      const up = await apiPost("updateProject", {
        Project_ID: state.activeProjectId,
        案件名稱: $("dName").value.trim(),
        預計死線: $("dDeadline").value,
        結案日期: $("dCloseDate").value,
      });
      const i = state.projects.findIndex((x) => x["Project_ID"] === state.activeProjectId);
      if (i !== -1 && up.data) state.projects[i] = up.data;
    }
    const res = await apiPost("syncCalendar", { Project_ID: state.activeProjectId, color: state.calColor });
    const idx = state.projects.findIndex((x) => x["Project_ID"] === state.activeProjectId);
    if (idx !== -1 && res.data) state.projects[idx] = res.data;
    renderAll();
    renderDrawerContent(state.activeProjectId);
    showToast(res.usedFallbackCalendar ? "已排入主日曆" : "已排入日曆", "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function handleCancelCalendar() {
  if (!state.activeProjectId) return;
  try {
    const res = await apiPost("cancelCalendar", { Project_ID: state.activeProjectId });
    const idx = state.projects.findIndex((x) => x["Project_ID"] === state.activeProjectId);
    if (idx !== -1 && res.data) state.projects[idx] = res.data;
    renderAll();
    renderDrawerContent(state.activeProjectId);
    showToast("已取消日曆同步", "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

function openItemModal(item = null) {
  $("itemForm").reset();
  if (item) {
    $("itemModalTitle").textContent = "編輯細項";
    $("imItemId").value = item["Item_ID"];
    $("imZone").value = item["所屬分區"] || "";
    $("imName").value = item["細項名稱"] || "";
    $("imQty").value = item["數量"] !== "" ? item["數量"] : "";
    $("imUnitPrice").value = item["單價"] !== "" ? item["單價"] : "";
    $("imCost").value = item["內部估計費用"] !== "" ? item["內部估計費用"] : "";
    $("imFileUrl").value = item["完稿圖檔雲端連結"] || "";
    $("imNotes").value = item["規格與備註"] || "";
    $("imDone").checked = !!item["是否完成"];
    $("imDoneFile").checked = !!item["已給檔"];
    $("imDonePrint").checked = !!item["已印刷"];
  } else {
    $("itemModalTitle").textContent = "新增細項";
    $("imItemId").value = "";
  }
  openModal("itemModal");
}

async function handleSaveItem(e) {
  e.preventDefault();
  if (!state.activeProjectId) return;
  const itemId = $("imItemId").value.trim();
  const doneFile = $("imDoneFile").checked;
  const donePrint = $("imDonePrint").checked;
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
    需給檔: doneFile,
    已給檔: doneFile,
    需印刷: donePrint,
    已印刷: donePrint,
  };
  $("imSubmitBtn").disabled = true;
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
      const pi = state.projects.findIndex((p) => p["Project_ID"] === state.activeProjectId);
      if (pi !== -1) state.projects[pi]["細項估價加總"] = res.projectEstimateTotal;
    }
    closeModal("itemModal");
    renderAll();
    renderDrawerContent(state.activeProjectId);
    showToast("細項已儲存", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    $("imSubmitBtn").disabled = false;
  }
}

async function handleDeleteItem(itemId) {
  const it = state.items.find((x) => x["Item_ID"] === itemId);
  if (!confirm(`確定刪除「${it ? it["細項名稱"] : ""}」？`)) return;
  try {
    const res = await apiPost("deleteItem", { Item_ID: itemId });
    state.items = state.items.filter((x) => x["Item_ID"] !== itemId);
    if (res.projectEstimateTotal !== null && res.projectEstimateTotal !== undefined) {
      const pi = state.projects.findIndex((p) => p["Project_ID"] === state.activeProjectId);
      if (pi !== -1) state.projects[pi]["細項估價加總"] = res.projectEstimateTotal;
    }
    renderAll();
    if (state.activeProjectId) renderDrawerContent(state.activeProjectId);
    showToast("已刪除細項", "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

function openClientModal(client = null) {
  $("clientForm").reset();
  if (client) {
    $("clientModalTitle").textContent = "編輯客戶";
    $("cmClientId").value = client["Client_ID"];
    $("cmName").value = client["窗口名稱"] || "";
    $("cmCompany").value = client["公司抬頭"] || "";
    $("cmAlias").value = client["備註簡稱"] || "";
    $("cmPayment").value = client["預設付款條件"] || "";
    $("cmContact").value = client["聯絡方式"] || "";
    $("cmNotes").value = client["客戶備註"] || "";
  } else {
    $("clientModalTitle").textContent = "新增客戶";
    $("cmClientId").value = "";
  }
  openModal("clientModal");
}

async function handleSaveClient(e) {
  e.preventDefault();
  const cid = $("cmClientId").value.trim();
  const payload = {
    窗口名稱: $("cmName").value.trim(),
    公司抬頭: $("cmCompany").value.trim(),
    備註簡稱: $("cmAlias").value.trim(),
    預設付款條件: $("cmPayment").value.trim(),
    聯絡方式: $("cmContact").value.trim(),
    客戶備註: $("cmNotes").value.trim(),
  };
  $("cmSubmitBtn").disabled = true;
  try {
    if (cid) {
      payload.Client_ID = cid;
      const res = await apiPost("updateClient", payload);
      const idx = state.clients.findIndex((c) => c["Client_ID"] === cid);
      if (idx !== -1 && res.data) state.clients[idx] = res.data;
    } else {
      const res = await apiPost("createClient", payload);
      if (res.data) state.clients.push(res.data);
    }
    closeModal("clientModal");
    renderAll();
    showToast("客戶已儲存", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    $("cmSubmitBtn").disabled = false;
  }
}

async function handleDeleteClient(cid) {
  const c = state.clients.find((x) => x["Client_ID"] === cid);
  if (!confirm(`確定刪除客戶「${c ? c["窗口名稱"] : ""}」？`)) return;
  try {
    await apiPost("deleteClient", { Client_ID: cid });
    state.clients = state.clients.filter((x) => x["Client_ID"] !== cid);
    renderAll();
    showToast("已刪除客戶", "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

function openStatusModal(st = null) {
  $("statusForm").reset();
  if (st) {
    $("statusModalTitle").textContent = "編輯標籤";
    $("smOriginalName").value = st["進度名稱"];
    $("smName").value = st["進度名稱"];
    const c = getStatusColor(st["進度名稱"], st["莫蘭迪色票"]);
    $("smColor").value = c;
    $("smColorPicker").value = c;
    $("smOrder").value = st["排序權重"] || 1;
    $("smAutoClose").checked = !!st["自動補填結案日"];
  } else {
    $("statusModalTitle").textContent = "新增標籤";
    $("smOriginalName").value = "";
    $("smColor").value = "#71717A";
    $("smColorPicker").value = "#71717A";
    $("smOrder").value = state.statuses.length + 1;
    $("smAutoClose").checked = false;
  }
  openModal("statusModal");
}

async function handleSaveStatus(e) {
  e.preventDefault();
  const orig = $("smOriginalName").value.trim();
  const payload = {
    進度名稱: $("smName").value.trim(),
    莫蘭迪色票: $("smColor").value.trim(),
    排序權重: Number($("smOrder").value) || 1,
    自動補填結案日: $("smAutoClose").checked,
  };
  $("smSubmitBtn").disabled = true;
  try {
    if (orig) {
      payload.originalName = orig;
      await apiPost("updateStatus", payload);
    } else {
      await apiPost("createStatus", payload);
    }
    closeModal("statusModal");
    await loadAllData();
    showToast("標籤已更新", "success");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    $("smSubmitBtn").disabled = false;
  }
}

async function handleDeleteStatus(name) {
  if (!confirm(`確定刪除標籤「${name}」？`)) return;
  try {
    await apiPost("deleteStatus", { 進度名稱: name });
    await loadAllData();
    showToast("已刪除標籤", "success");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function handleMarkInvoiced(force = false) {
  const ids = Array.from(state.invSelectedIds);
  if (!ids.length) return showToast("請先勾選請款案件", "warning");
  const { grandTotal } = buildInvoiceRows();
  const invDate = $("invDate").value || todayYMD();
  const title = ($("invDocTitle").value || "請款單").trim();
  try {
    await apiPost("markInvoiced", {
      projectIds: ids,
      invoiceNo: `INV-${invDate.replace(/-/g, "")}`,
      invoiceDate: invDate,
      amount: grandTotal,
      note: title,
      updateStatusToInvoicing: true,
      force,
    });
    await loadAllData();
    showToast("已回寫請款紀錄", "success");
  } catch (err) {
    if (err.code === "ALREADY_INVOICED" && !force) {
      const dups = (err.response && err.response.alreadyInvoiced) || [];
      const txt = dups.map((d) => `${d["案件名稱"]}（${d.existingRecord}）`).join("\n");
      if (confirm(`以下案件已有請款紀錄：\n${txt}\n\n確定要累加寫入本次紀錄嗎？`)) {
        return handleMarkInvoiced(true);
      }
    } else {
      showToast(err.message, "error");
    }
  }
}

// ==================== 導覽與事件綁定 ====================

function switchView(view) {
  document.querySelectorAll(".nav-btn, .mnav-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === view);
  });
  document.querySelectorAll(".view-panel").forEach((p) => {
    p.classList.toggle("active", p.id === "view-" + view);
  });
  if (view === "invoices") renderInvoiceCanvas();
  if (view === "reports") renderReportsView();
  window.scrollTo({ top: 0 });
}

function bindEvents() {
  $("authForm").addEventListener("submit", handleLogin);
  document.querySelectorAll(".nav-btn, .mnav-btn").forEach((b) => {
    b.addEventListener("click", () => switchView(b.dataset.view));
  });

  $("themeToggleBtn").addEventListener("click", () => applyTheme(state.theme === "dark" ? "light" : "dark"));
  $("prefThemeSelect").addEventListener("change", (e) => applyTheme(e.target.value));
  $("prefCalColorSelect").addEventListener("change", (e) => {
    state.calColor = e.target.value;
    localStorage.setItem(KEYS.CAL_COLOR, state.calColor);
    showToast("已更新日曆色標", "success", 1800);
  });

  $("refreshBtn").addEventListener("click", async () => {
    try {
      await loadAllData();
      showToast("已更新最新資料", "success", 1800);
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  $("projectSearch").addEventListener("input", renderProjectsView);
  $("filterClient").addEventListener("change", (e) => {
    state.filterClient = e.target.value;
    renderProjectsView();
  });
  $("filterStatusMobile").addEventListener("change", (e) => {
    state.filterStatus = e.target.value;
    renderSidebarFilters();
    renderProjectsView();
  });

  $("modeListBtn").addEventListener("click", () => {
    state.subMode = "list";
    renderProjectsView();
  });
  $("modeKanbanBtn").addEventListener("click", () => {
    state.subMode = "kanban";
    renderProjectsView();
  });
  $("modePricingBtn").addEventListener("click", () => {
    state.subMode = "pricing";
    renderProjectsView();
  });

  const openNewProj = () => {
    $("createProjectForm").reset();
    $("npStartDate").value = todayYMD();
    openModal("projectModal");
  };
  $("newProjectBtn").addEventListener("click", openNewProj);
  $("sidebarNewProjectBtn").addEventListener("click", openNewProj);
  $("createProjectForm").addEventListener("submit", handleCreateProject);

  // 抽屜
  $("drawerCloseBtn").addEventListener("click", closeDrawer);
  $("drawerBackdrop").addEventListener("click", closeDrawer);
  $("saveProjectBtn").addEventListener("click", handleSaveProjectDrawer);
  $("drawerDeleteProjectBtn").addEventListener("click", handleDeleteProjectDrawer);
  $("drawerAddItemBtn").addEventListener("click", () => openItemModal(null));
  $("dDriveUrl").addEventListener("input", updateDriveOpenLink);
  $("dDeadline").addEventListener("change", () => {
    const p = state.projects.find((x) => x["Project_ID"] === state.activeProjectId);
    if (p) renderDrawerCalendarControls(p);
  });
  $("dCloseDate").addEventListener("change", () => {
    const p = state.projects.find((x) => x["Project_ID"] === state.activeProjectId);
    if (p) renderDrawerCalendarControls(p);
  });

  const calcItemCost = () => {
    if ($("imQty").value !== "" && $("imUnitPrice").value !== "") {
      $("imCost").value = Number($("imQty").value) * Number($("imUnitPrice").value);
    }
  };
  $("imQty").addEventListener("input", calcItemCost);
  $("imUnitPrice").addEventListener("input", calcItemCost);
  $("itemForm").addEventListener("submit", handleSaveItem);

  // 表單日期觸發微型月曆
  document.querySelectorAll(".date-trigger").forEach((inp) => {
    inp.addEventListener("click", (e) => {
      e.stopPropagation();
      openMiniCal(inp, inp.value, (ymd) => {
        inp.value = ymd;
        inp.dispatchEvent(new Event("input", { bubbles: true }));
        inp.dispatchEvent(new Event("change", { bubbles: true }));
      });
    });
  });

  $("mcalPrev").addEventListener("click", (e) => {
    e.stopPropagation();
    state.mcalMonth--;
    if (state.mcalMonth < 0) {
      state.mcalMonth = 11;
      state.mcalYear--;
    }
    renderMiniCalDays();
  });
  $("mcalNext").addEventListener("click", (e) => {
    e.stopPropagation();
    state.mcalMonth++;
    if (state.mcalMonth > 11) {
      state.mcalMonth = 0;
      state.mcalYear++;
    }
    renderMiniCalDays();
  });
  $("mcalToday").addEventListener("click", (e) => {
    e.stopPropagation();
    if (state.mcalOnPick) state.mcalOnPick(todayYMD());
    closeMiniCal();
  });
  $("mcalClear").addEventListener("click", (e) => {
    e.stopPropagation();
    if (state.mcalOnPick) state.mcalOnPick("");
    closeMiniCal();
  });

  // 財報
  $("reportSelectAllClients").addEventListener("click", () => {
    state.reportClients.clear();
    renderReportsView();
  });
  $("reportClearClients").addEventListener("click", () => {
    state.reportClients.clear();
    state.reportYears.clear();
    state.reportCheckedIds.clear();
    renderReportsView();
  });
  $("reportCheckAllUnpaid").addEventListener("change", (e) => {
    const list = getReportProjects();
    if (e.target.checked) {
      list.filter((p) => computePayInfo(p).balance > 0).forEach((p) => state.reportCheckedIds.add(p["Project_ID"]));
    } else {
      state.reportCheckedIds.clear();
    }
    renderReportsView();
  });
  $("reportToInvoiceBtn").addEventListener("click", handoffReportToInvoice);
  $("exportReportCsvBtn").addEventListener("click", exportReportCsv);
  $("printReportBtn").addEventListener("click", () => window.print());

  // 請款單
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
      const img = new Image();
      img.onload = () => {
        state.invBgImage = img;
        $("invBgStatus").textContent = file.name;
        try {
          localStorage.setItem(KEYS.INV_BG, reader.result);
        } catch (err) {}
        renderInvoiceCanvas();
        showToast("已載入底圖", "success");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
  $("invBgResetBtn").addEventListener("click", () => {
    localStorage.removeItem(KEYS.INV_BG);
    state.invBgImage = null;
    $("invBgStatus").textContent = "使用內建橫式底圖";
    renderInvoiceCanvas();
  });

  $("invClientFilter").addEventListener("change", renderInvoiceChecklist);
  ["invDocTitle", "invDate", "invCompany", "invDefaultRemark"].forEach((id) =>
    $(id).addEventListener("input", renderInvoiceCanvas)
  );
  $("toggleCalibBtn").addEventListener("click", () => {
    state.invCalibMode = !state.invCalibMode;
    renderInvoiceCanvas();
  });
  $("resetCalibBtn").addEventListener("click", () => {
    state.invCalib = { ...DEFAULT_CALIB };
    saveCalib();
    renderInvoiceCanvas();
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
  setupCalibDrag();

  // 客戶與標籤
  $("newClientBtn").addEventListener("click", () => openClientModal(null));
  $("clientForm").addEventListener("submit", handleSaveClient);
  $("newStatusBtn").addEventListener("click", () => openStatusModal(null));
  $("statusForm").addEventListener("submit", handleSaveStatus);
  $("smColorPicker").addEventListener("input", () => {
    $("smColor").value = $("smColorPicker").value.toUpperCase();
  });
  $("smColor").addEventListener("input", () => {
    if (/^#[0-9A-Fa-f]{6}$/.test($("smColor").value)) $("smColorPicker").value = $("smColor").value;
  });

  $("saveSettingsBtn").addEventListener("click", async () => {
    state.apiUrl = $("settingApiUrl").value.trim();
    state.token = $("settingToken").value.trim();
    try {
      await loadAllData();
      localStorage.setItem(KEYS.API_URL, state.apiUrl);
      localStorage.setItem(KEYS.TOKEN, state.token);
      showToast("連線已更新", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  });
  $("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem(KEYS.TOKEN);
    state.token = "";
    $("loginToken").value = "";
    $("authOverlay").classList.remove("hidden");
  });

  // 雙擊原地編輯金額
  document.addEventListener("dblclick", (e) => {
    const cell = e.target.closest("[data-inline-money]");
    if (cell) startInlineMoneyEdit(cell);
  });

  // 全域點擊委派
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#miniCal") && !e.target.closest(".date-trigger") && !e.target.closest("[data-inline-date]")) {
      closeMiniCal();
    }

    const mcalDay = e.target.closest("[data-mcal-pick]");
    if (mcalDay) {
      e.stopPropagation();
      if (state.mcalOnPick) state.mcalOnPick(mcalDay.dataset.mcalPick);
      closeMiniCal();
      return;
    }

    if (state.openStatusPopId && !e.target.closest(".status-wrap")) {
      state.openStatusPopId = null;
      renderProjectsView();
    }

    // 側邊欄快速篩選
    const sfSt = e.target.closest("[data-sf-status]");
    if (sfSt) {
      state.filterStatus = sfSt.dataset.sfStatus;
      switchView("projects");
      renderSidebarFilters();
      populateSelects();
      renderProjectsView();
      return;
    }
    const sfPay = e.target.closest("[data-sf-pay]");
    if (sfPay) {
      state.filterPay = sfPay.dataset.sfPay;
      switchView("projects");
      renderSidebarFilters();
      renderProjectsView();
      return;
    }

    // 抽屜日曆動態按鈕
    if (e.target.closest("#syncCalBtn")) {
      handleSyncCalendar();
      return;
    }
    if (e.target.closest("#cancelCalBtn")) {
      handleCancelCalendar();
      return;
    }

    // 列表原地展開細項
    const expBtn = e.target.closest("[data-toggle-exp]");
    if (expBtn) {
      const pid = expBtn.dataset.toggleExp;
      if (!getProjectItems(pid).length) return;
      if (state.expandedIds.has(pid)) state.expandedIds.delete(pid);
      else state.expandedIds.add(pid);
      renderProjectsView();
      return;
    }

    // 列表原地日期點擊
    const inDate = e.target.closest("[data-inline-date]");
    if (inDate) {
      e.stopPropagation();
      const pid = inDate.dataset.inlineDate;
      const p = state.projects.find((x) => x["Project_ID"] === pid);
      openMiniCal(inDate, p ? p["預計死線"] || p["結案日期"] || "" : "", (ymd) => handleInlineDateSave(pid, ymd));
      return;
    }

    // 進度下拉
    const popBtn = e.target.closest("[data-open-status-pop]");
    if (popBtn) {
      e.stopPropagation();
      const pid = popBtn.dataset.openStatusPop;
      state.openStatusPopId = state.openStatusPopId === pid ? null : pid;
      renderProjectsView();
      return;
    }
    const pickSt = e.target.closest("[data-pick-status]");
    if (pickSt) {
      e.stopPropagation();
      handlePickStatus(pickSt.dataset.pid, pickSt.dataset.pickStatus);
      return;
    }

    // 交檔 / 印刷微標籤
    const deliv = e.target.closest("[data-deliv-id]");
    if (deliv) {
      e.stopPropagation();
      handleToggleDelivery(deliv.dataset.delivId, deliv.dataset.delivType);
      return;
    }

    // Modal 關閉
    const cm = e.target.closest("[data-close-modal]");
    if (cm) {
      closeModal(cm.dataset.closeModal);
      return;
    }

    // 細項編輯／刪除
    const ei = e.target.closest("[data-edit-item]");
    if (ei) {
      const it = state.items.find((x) => x["Item_ID"] === ei.dataset.editItem);
      if (it) openItemModal(it);
      return;
    }
    const di = e.target.closest("[data-delete-item]");
    if (di) {
      handleDeleteItem(di.dataset.deleteItem);
      return;
    }

    // 財報篩選
    const ry = e.target.closest("[data-rep-year]");
    if (ry) {
      const y = ry.dataset.repYear;
      if (y === "__ALL__") state.reportYears.clear();
      else if (state.reportYears.has(y)) state.reportYears.delete(y);
      else state.reportYears.add(y);
      renderReportsView();
      return;
    }
    const rc = e.target.closest("[data-rep-client]");
    if (rc) {
      const c = rc.dataset.repClient;
      if (state.reportClients.has(c)) state.reportClients.delete(c);
      else state.reportClients.add(c);
      renderReportsView();
      return;
    }

    // 請款 8 列上限動作
    if (e.target.id === "invAutoMergeBtn") {
      state.invMergeByProject = true;
      state.invPage = 1;
      renderInvoiceCanvas();
      return;
    }
    if (e.target.id === "invSplitPagesBtn") {
      state.invPaginate = !state.invPaginate;
      state.invPage = 1;
      renderInvoiceCanvas();
      return;
    }

    // 客戶與標籤動作
    const cl = e.target.closest("[data-copy-line]");
    if (cl) return copyLineReconciliation(cl.dataset.copyLine);
    const ec = e.target.closest("[data-edit-client]");
    if (ec) {
      const c = state.clients.find((x) => x["Client_ID"] === ec.dataset.editClient);
      if (c) openClientModal(c);
      return;
    }
    const dc = e.target.closest("[data-delete-client]");
    if (dc) return handleDeleteClient(dc.dataset.deleteClient);
    const es = e.target.closest("[data-edit-status]");
    if (es) {
      const s = state.statuses.find((x) => x["進度名稱"] === es.dataset.editStatus);
      if (s) openStatusModal(s);
      return;
    }
    const ds = e.target.closest("[data-delete-status]");
    if (ds) return handleDeleteStatus(ds.dataset.deleteStatus);

    // 開啟右側詳情抽屜
    const od = e.target.closest("[data-open-drawer]");
    if (od) openDrawer(od.dataset.openDrawer);
  });

  document.addEventListener("change", (e) => {
    if (e.target.matches("[data-toggle-item]")) {
      handleToggleItemDone(e.target.dataset.toggleItem, e.target.checked);
    } else if (e.target.matches("[data-rep-check]")) {
      const pid = e.target.dataset.repCheck;
      if (e.target.checked) state.reportCheckedIds.add(pid);
      else state.reportCheckedIds.delete(pid);
      renderReportsView();
    } else if (e.target.matches("[data-inv-check]")) {
      const pid = e.target.dataset.invCheck;
      if (e.target.checked) state.invSelectedIds.add(pid);
      else state.invSelectedIds.delete(pid);
      const selected = state.projects.filter((p) => state.invSelectedIds.has(p["Project_ID"]));
      if (selected.length) {
        const f = selected[0];
        const cObj = state.clients.find((c) => c["窗口名稱"] === f["窗口名稱"]);
        if (!$("invCompany").value.trim()) $("invCompany").value = (cObj && cObj["公司抬頭"]) || f["公司抬頭"] || f["窗口名稱"] || "";
        if (!$("invDefaultRemark").value.trim()) $("invDefaultRemark").value = f["公司抬頭"] || (cObj && cObj["備註簡稱"]) || f["窗口名稱"] || "";
        if (!$("invDocTitle").value.trim() || selected.length === 1) $("invDocTitle").value = f["案件名稱"];
      }
      state.invMergeByProject = false;
      state.invPage = 1;
      renderInvoiceChecklist();
      renderInvoiceCanvas();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    closeMiniCal();
    const openM = document.querySelectorAll(".modal-backdrop.open");
    if (openM.length) openM.forEach((m) => m.classList.remove("open"));
    else if (state.activeProjectId) closeDrawer();
  });
}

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
      await loadAllData();
      $("authOverlay").classList.add("hidden");
    } catch (err) {
      $("authError").textContent = err.message;
      $("authError").classList.add("show");
      $("authOverlay").classList.remove("hidden");
    }
  }
}

document.addEventListener("DOMContentLoaded", bootstrap);
