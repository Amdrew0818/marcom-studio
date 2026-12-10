/**
 * ============================================================================
 * AR 宅在家 × 企劃設計 MARCOM & DESIGN — 極簡科技感前端核心 (app.js)
 * 自訂品牌 LOGO｜統一 Lucide 1.5px 圖示｜即時搜尋與反白｜多維度篩選｜智能排序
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
  INV_CALIB: "marcom_invoice_layout_v1",
  LOGO_SRC: "marcom_brand_logo_src",
  LOGO_INVERT: "marcom_brand_logo_invert",
  SORT_BY: "marcom_sort_by",
  STUDIO_PROFILE: "marcom_studio_profile_v1",
  QUOTE_TERMS: "marcom_quote_terms",
};

const DEFAULT_STUDIO_PROFILE = {
  studioName: "宅在家 × 企劃設計 MARCOM & DESIGN",
  contactPerson: "陳佑昌 Andrew",
  phone: "",
  email: "",
  bankName: "",
  accountName: "",
  accountNo: "",
  showBank: true,
};

function loadStudioProfile() {
  try {
    const raw = localStorage.getItem(KEYS.STUDIO_PROFILE);
    if (raw) return { ...DEFAULT_STUDIO_PROFILE, ...JSON.parse(raw) };
  } catch (e) {}
  return { ...DEFAULT_STUDIO_PROFILE };
}

const TECH_STATUS_COLORS = {
  進行中: "#2563EB",
  已結案: "#16A34A",
  請款中: "#D97706",
  報價中: "#64748B",
  校稿發包: "#7C3AED",
};

const FALLBACK_STATUSES = [
  { 進度名稱: "報價中", 莫蘭迪色票: "#64748B", 排序權重: 1, 自動補填結案日: false },
  { 進度名稱: "進行中", 莫蘭迪色票: "#2563EB", 排序權重: 2, 自動補填結案日: false },
  { 進度名稱: "校稿發包", 莫蘭迪色票: "#7C3AED", 排序權重: 3, 自動補填結案日: false },
  { 進度名稱: "請款中", 莫蘭迪色票: "#D97706", 排序權重: 4, 自動補填結案日: false },
  { 進度名稱: "已結案", 莫蘭迪色票: "#16A34A", 排序權重: 5, 自動補填結案日: true },
];

const DEFAULT_CALIB = {
  titleX: 10.5,
  titleY: 27.5,
  tableX: 10.5,
  tableY: 50.6,
  rowH: 5.27,
  qtyX: 43.4,
  unitX: 59.5,
  totalX: 73.8,
  remarkX: 85.9,
  sumX: 87.5,
  sumY: 87.0,
  companyX: 33.5,
  companyY: 92.5,
  dateX: 14.5,
  dateY: 92.5,

  tableAlign: "left",
  qtyAlign: "center",
  unitAlign: "right",
  totalAlign: "right",
  remarkAlign: "center",

  showGridLines: true,
  lineStartX: 9.8,
  lineEndX: 90.2,
  lineWidth: 1,
  lineColor: "#D4D4D8",
  lineOffsetY: 16,

  fontFamily: "sans",
  textColor: "#1C1C1E",
  titleSz: 32,
  titleWeight: "400",
  fontSz: 21,
  bodyWeight: "400",
  showSumPrefix: true,
  sumPrefixText: "合計： ",
  sumSz: 34,
  sumWeight: "500",
  footSz: 19,
  footWeight: "400",
};

// 與請款單建築美學一致的預設極簡「AR」幾何線條 SVG 徽標（28x28）
const DEFAULT_AR_LOGO_SVG = `
<svg class="brand-ar-svg" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="square" stroke-linejoin="miter" aria-label="AR">
  <rect x="1.5" y="1.5" width="25" height="25" rx="2" stroke-opacity="0.22"/>
  <polyline points="5.2,20.5 9.4,7.5 13.6,20.5"/>
  <line x1="6.8" y1="16" x2="12" y2="16"/>
  <line x1="16.2" y1="20.5" x2="16.2" y2="7.5"/>
  <path d="M16.2,7.5 H20.4 C22.2,7.5 23.2,8.7 23.2,10.6 C23.2,12.5 22.2,13.7 20.4,13.7 H16.2"/>
  <line x1="19.6" y1="13.7" x2="23.4" y2="20.5"/>
</svg>
`;

const state = {
  apiUrl: localStorage.getItem(KEYS.API_URL) || DEFAULT_API_URL,
  token: localStorage.getItem(KEYS.TOKEN) || "",
  theme: localStorage.getItem(KEYS.THEME) || "light",
  calColor: localStorage.getItem(KEYS.CAL_COLOR) || "SAGE",

  // 品牌 LOGO 狀態
  logoSrc: localStorage.getItem(KEYS.LOGO_SRC) || "",
  logoAutoDetected: "",
  logoAutoInvert: localStorage.getItem(KEYS.LOGO_INVERT) !== "false",

  clients: [],
  projects: [],
  items: [],
  statuses: [...FALLBACK_STATUSES],
  lastSyncedAt: "",
  aiConfig: { enabled: true, hasKey: false },

  // 案件總覽：搜尋、多維篩選與智能排序
  subMode: "list", // list | calendar | timeline | kanban | pricing
  calScale: "month", // week | month | year
  calYear: new Date().getFullYear(),
  calMonth: new Date().getMonth(),
  calFocusYmd: "",
  calSelectedYmd: "",
  calExpandedDays: new Set(),
  tlScale: "week", // week | month | year
  showHistoryOnSchedule: true,
  searchQuery: "",
  filterStatus: "",
  filterPay: "",
  filterUnpaidOnly: false,
  filterUrgentOnly: false,
  filterTodoFile: false,
  filterTodoPrint: false,
  filterClient: "",
  filterYear: "",
  sortBy: localStorage.getItem(KEYS.SORT_BY) || "deadline", // deadline | start_desc | start_asc | quote_desc | unpaid_desc

  expandedIds: new Set(),
  activeProjectId: null,
  openStatusPopId: null,

  // 業績財報
  reportYears: new Set(),
  reportClients: new Set(),
  reportCheckedIds: new Set(),

  // 單據中心（橫式請款單 ＋ A4 正式報價單）
  docMode: "invoice", // invoice | quote
  quoteLayoutMode: "flat", // flat | grouped | summary
  quoteTaxIncl: false,
  quoteDateFmt: "AD", // AD | ROC
  studioProfile: loadStudioProfile(),
  invMode: "A",
  invMergeByProject: false,
  invMergeByZone: false,
  invPaginate: false,
  invPage: 1,
  invSelectedIds: new Set(),
  invDraftRows: null,
  invDraftDirty: false,
  invBgImage: null,
  invCalibMode: false,
  invCalib: loadSavedCalib(),

  // 微型深色月曆
  mcalOnPick: null,
  mcalCurrentVal: "",
  mcalYear: new Date().getFullYear(),
  mcalMonth: new Date().getMonth(),
};

const $ = (id) => document.getElementById(id);

// ==================== Lucide 1.5px 單色圖示庫 ====================

function svgIcon(name, cls = "ico") {
  const paths = {
    "chevron-right": '<polyline points="9 18 15 12 9 6"/>',
    "chevron-up": '<polyline points="18 15 12 9 6 15"/>',
    "chevron-down": '<polyline points="6 9 12 15 18 9"/>',
    zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
    x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    pencil: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
    trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    "file-check": '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><polyline points="9 15 11 17 15 13"/>',
    printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    panel: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="15" y1="3" x2="15" y2="21"/>',
  };
  return `<svg class="${cls}" viewBox="0 0 24 24">${paths[name] || ""}</svg>`;
}

// ==================== 品牌 LOGO 管理（自動偵測 ＋ 本機記憶 ＋ 暗色反白） ====================

const DEFAULT_ICON_SRC = "./icon.svg?v=20261210logo";

function getActiveLogoSrc() {
  return state.logoSrc || state.logoAutoDetected || DEFAULT_ICON_SRC;
}

function renderBrandLogos() {
  const src = getActiveLogoSrc();
  const invertCls = state.logoAutoInvert ? "auto-invert" : "";
  const markup = `<img src="${esc(src)}" alt="宅在家 × 企劃設計" class="brand-logo ${invertCls}" />`;

  ["brandLogoSlot", "authLogoSlot", "settingsLogoPreview", "modalLogoPreview"].forEach((id) => {
    const el = $(id);
    if (el) el.innerHTML = markup;
  });

  const hint = $("logoSourceHint");
  if (hint) {
    if (state.logoSrc) hint.textContent = "已套用自訂品牌 LOGO（本機記憶）";
    else if (state.logoAutoDetected) hint.textContent = `已自動載入專案同層檔案：${state.logoAutoDetected}`;
    else hint.textContent = "目前使用專案根目錄 icon.svg";
  }

  if ($("prefLogoAutoInvert")) $("prefLogoAutoInvert").checked = state.logoAutoInvert;
  if ($("modalLogoAutoInvert")) $("modalLogoAutoInvert").checked = state.logoAutoInvert;
}

function probeLocalLogoFile() {
  const candidates = ["logo.svg", "logo.png"];
  let idx = 0;
  const tryNext = () => {
    if (idx >= candidates.length) return;
    const fname = candidates[idx++];
    const img = new Image();
    img.onload = () => {
      state.logoAutoDetected = fname;
      renderBrandLogos();
    };
    img.onerror = tryNext;
    img.src = fname;
  };
  tryNext();
}

function applyLogoDataOrUrl(src) {
  state.logoSrc = src;
  try {
    localStorage.setItem(KEYS.LOGO_SRC, src);
  } catch (e) {
    showToast("LOGO 已套用（檔案過大，建議壓縮至 500KB 內以永久記憶）", "warning");
  }
  renderBrandLogos();
  showToast("品牌 LOGO 已更新", "success");
}

function handleLogoFileInput(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => applyLogoDataOrUrl(reader.result);
  reader.readAsDataURL(file);
}

function resetBrandLogo() {
  localStorage.removeItem(KEYS.LOGO_SRC);
  state.logoSrc = "";
  renderBrandLogos();
  showToast("已重設為預設 AR 徽標", "success");
}

function setLogoAutoInvert(enabled) {
  state.logoAutoInvert = !!enabled;
  localStorage.setItem(KEYS.LOGO_INVERT, state.logoAutoInvert ? "true" : "false");
  renderBrandLogos();
}

// ==================== 基礎工具 ====================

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

function highlightText(raw, kw) {
  const safe = esc(raw);
  if (!kw) return safe;
  const escapedKw = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return safe.replace(new RegExp(`(${escapedKw})`, "gi"), '<mark class="hl">$1</mark>');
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

function normalizeYmd(v) {
  const s = String(v || "").trim();
  if (!s) return "";
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:$|[\sT])/);
  if (m) {
    const yy = Number(m[1]);
    const mm = Number(m[2]);
    const dd = Number(m[3]);
    if (s.includes("T") && /Z|[+-]\d{2}:?\d{2}$/.test(s)) {
      const dt = new Date(s);
      if (!isNaN(dt.getTime())) {
        return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      }
    }
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return `${String(yy).padStart(4, "0")}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
    }
  }
  m = s.match(/^(\d{2,3})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) {
    const yy = Number(m[1]) + 1911;
    const mm = Number(m[2]);
    const dd = Number(m[3]);
    if (mm >= 1 && mm <= 12 && dd >= 1 && dd <= 31) {
      return `${yy}-${String(mm).padStart(2, "0")}-${String(dd).padStart(2, "0")}`;
    }
  }
  const dt = new Date(s);
  if (!isNaN(dt.getTime())) {
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
  }
  return "";
}

function getItemDeadline(it) {
  if (!it) return "";
  const direct = normalizeYmd(it["細項交期"]);
  if (direct) return direct;
  const m = String(it["規格與備註"] || "").match(/\[交期[:：]\s*(\d{4}[-/.]\d{1,2}[-/.]\d{1,2})\]/);
  return m ? normalizeYmd(m[1]) : "";
}

function stripItemDeadlineTag(notes) {
  return String(notes || "")
    .replace(/\s*\[交期[:：]\s*\d{4}[-/.]\d{1,2}[-/.]\d{1,2}\]/g, "")
    .replace(/\s*\[校稿[:：]\s*\d+\]/g, "")
    .trim();
}

function getItemRev(it) {
  if (!it) return 0;
  if (it["校稿次數"] !== undefined && it["校稿次數"] !== "" && !isNaN(Number(it["校稿次數"]))) {
    return Math.max(0, Math.floor(Number(it["校稿次數"])));
  }
  const m = String(it["規格與備註"] || "").match(/\[校稿[:：]\s*(\d+)\]/);
  return m ? Math.max(0, Number(m[1])) : 0;
}

function mergeItemDeadlineToNotes(notes, ymd, rev = 0) {
  const clean = stripItemDeadlineTag(notes);
  const parts = [];
  if (clean) parts.push(clean);
  if (ymd) parts.push(`[交期:${ymd}]`);
  const r = Math.max(0, Math.floor(Number(rev) || 0));
  if (r > 0) parts.push(`[校稿:${r}]`);
  return parts.join(" ");
}

function isProjectUrgent(p) {
  if (!p) return false;
  if (p["急件"] === true || String(p["急件"] || "").toUpperCase() === "TRUE") return true;
  return /\[急件\]/.test(String(p["客戶討論備註"] || ""));
}

function stripProjectUrgentTag(notes) {
  return String(notes || "").replace(/\s*\[急件\]/g, "").trim();
}

function mergeProjectUrgentTag(notes, urgent) {
  const clean = stripProjectUrgentTag(notes);
  if (!urgent) return clean;
  return clean ? `${clean} [急件]` : "[急件]";
}

function getItemUrgency(it, p, closedSet) {
  if (!it || it["是否完成"]) return { urgent: false, diffDays: null, label: "" };
  if (p) {
    const pay = computePayInfo(p);
    if (closedSet.has(p["案件進度"]) || pay.isSettled) return { urgent: false, diffDays: null, label: "" };
  }
  const dl = getItemDeadline(it);
  if (!dl) return { urgent: false, diffDays: null, label: "" };
  const m = dl.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return { urgent: false, diffDays: null, label: "" };
  const dlDate = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((dlDate - todayMid) / 86400000);
  if (diffDays < 0) return { urgent: true, diffDays, label: `逾期 ${Math.abs(diffDays)} 天` };
  if (diffDays <= 3) return { urgent: true, diffDays, label: diffDays === 0 ? "今日交期" : `剩 ${diffDays} 天` };
  return { urgent: false, diffDays, label: "" };
}

function addDaysYMD(ymd, days) {
  const m = String(ymd || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const base = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
  base.setDate(base.getDate() + days);
  return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, "0")}-${String(base.getDate()).padStart(2, "0")}`;
}

function toROCDate(ymd) {
  const m = String(ymd || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${Number(m[1]) - 1911} . ${m[2]} . ${m[3]}` : "";
}

function toROCDateLong(ymd) {
  const m = String(ymd || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `民國 ${Number(m[1]) - 1911} 年 ${m[2]} 月 ${m[3]} 日` : "";
}

function getStatusColor(name, fallbackHex) {
  return TECH_STATUS_COLORS[name] || fallbackHex || "#71717A";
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

function getProjectActualCost(p) {
  if (!p) return 0;
  const itemSum = getProjectItems(p["Project_ID"]).reduce((a, it) => a + num(it["實支成本"]), 0);
  const baseActual = itemSum > 0 ? itemSum : num(p["實支成本"]);
  const printCost = p["我方印刷"] || num(p["印刷金額"]) > 0 ? num(p["印刷金額"]) : 0;
  return baseActual + printCost;
}

function getProjectYear(p) {
  const ds = p["接案日期"] || p["結案日期"] || p["預計死線"] || "";
  const m = ds.match(/^(\d{4})/);
  return m ? m[1] : "";
}

function computePayInfo(p) {
  const quote = num(p["實際對外報價"]);
  const paid = num(p["已收款項"]);
  const balance = Math.max(0, quote - paid);
  const hasInv = String(p["請款單紀錄"] || "").trim() !== "";
  const isInvSt = p["案件進度"] === "請款中";

  if ((quote > 0 && paid >= quote) || (quote === 0 && paid > 0)) {
    return { status: "已收款結清", cls: "settled", dot: "#16A34A", label: "已入帳", balance: 0, isSettled: true };
  }
  if (paid > 0 && paid < quote) {
    return { status: "部分收款", cls: "partial", dot: "#D97706", label: `待收款 ${fmtPlain(balance)}`, balance, isSettled: false };
  }
  if (hasInv || isInvSt) {
    return { status: "待收款", cls: "pending", dot: "#D97706", label: balance > 0 ? `待收款 ${fmtPlain(balance)}` : "待收款", balance, isSettled: false };
  }
  return { status: "未請款", cls: "unbilled", dot: "#71717A", label: "未請款", balance, isSettled: false };
}

function setSyncStatus(mode, text) {
  const txt = $("sidebarSyncText");
  const dot = $("sidebarSyncDot");
  if (txt) txt.textContent = text || (mode === "syncing" ? "雲端同步中..." : mode === "error" ? "同步失敗" : `已同步 ${state.lastSyncedAt || ""}`);
  if (dot) {
    dot.style.background =
      mode === "syncing" ? "#D97706" : mode === "error" ? "#DC2626" : "var(--st-done)";
  }
}

function showToast(msg, type = "info", ms = 2600) {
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
  if (btn) btn.innerHTML = svgIcon(state.theme === "dark" ? "sun" : "moon", "ico ico-16");
  const sel = $("prefThemeSelect");
  if (sel) sel.value = state.theme;
  if (state.projects.length) renderReportsView();
}

// ==================== 雲端讀寫（沿用現有 Code.gs） ====================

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
  state.projects = (Array.isArray(d.projects) ? d.projects : []).map((p) => ({
    ...p,
    接案日期: normalizeYmd(p["接案日期"]) || p["接案日期"] || "",
    預計死線: normalizeYmd(p["預計死線"]) || p["預計死線"] || "",
    結案日期: normalizeYmd(p["結案日期"]) || p["結案日期"] || "",
    印刷日: normalizeYmd(p["印刷日"]) || p["印刷日"] || "",
    我方印刷: !!(p["我方印刷"] === true || String(p["我方印刷"] || "").toUpperCase() === "TRUE"),
    急件: isProjectUrgent(p),
  }));
  state.items = (Array.isArray(d.items) ? d.items : []).map((it) => ({
    ...it,
    細項交期: getItemDeadline(it),
    校稿次數: getItemRev(it),
  }));
  state.statuses = Array.isArray(d.statuses) && d.statuses.length ? d.statuses : [...FALLBACK_STATUSES];
  if (res.meta && res.meta.aiConfig) {
    state.aiConfig = {
      enabled: res.meta.aiConfig.enabled !== false,
      hasKey: !!res.meta.aiConfig.hasKey,
    };
  }
  renderAiConfigStatus();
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
  syncFilterStripUI();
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
    <span class="kpi-inline-item"><span class="dot-6" style="background:var(--st-progress);"></span><span class="kpi-inline-label">進行中</span><span class="kpi-inline-val num">${activeCount}</span></span>
    <span class="kpi-inline-item"><span class="kpi-inline-label">報價</span><span class="kpi-inline-val num">${fmtMoney(totalQuote)}</span></span>
    <span class="kpi-inline-item"><span class="dot-6" style="background:var(--st-done);"></span><span class="kpi-inline-label">實收</span><span class="kpi-inline-val num">${fmtMoney(totalPaid)}</span></span>
    <span class="kpi-inline-item"><span class="dot-6" style="background:var(--st-pending);"></span><span class="kpi-inline-label">待收</span><span class="kpi-inline-val num">${fmtMoney(totalDue)}</span></span>
  `;
}

function renderSidebarFilters() {
  $("sidebarStatusFilters").innerHTML =
    `<button class="sfilter-btn ${state.filterStatus === "" ? "active" : ""}" type="button" data-sf-status="">
       <span class="sfilter-left"><span>全部案件</span></span>
       <span class="sfilter-count num">${state.projects.length}</span>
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

  const payList = [
    { key: "", label: "全部帳務", color: "#78756E" },
    { key: "未請款", label: "未請款", color: "#78756E" },
    { key: "待收款", label: "待收款", color: "#A67746" },
    { key: "部分收款", label: "部分收款", color: "#5B7586" },
    { key: "已收款結清", label: "已入帳", color: "#557360" },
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
    `<option value="__NONE__">未指定窗口</option>`;
  $("filterClient").value = state.filterClient;

  const yearSet = new Set();
  state.projects.forEach((p) => {
    const y = getProjectYear(p);
    if (y) yearSet.add(y);
  });
  const years = Array.from(yearSet).sort().reverse();
  $("filterYear").innerHTML =
    `<option value="">全部年度</option>` +
    years.map((y) => `<option value="${esc(y)}">${esc(y)} 年</option>`).join("");
  $("filterYear").value = state.filterYear;

  const curInvC = $("invClientFilter").value;
  $("invClientFilter").innerHTML =
    `<option value="">全部窗口</option>` +
    contacts.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
  $("invClientFilter").value = curInvC;

  if (!state.statuses.length) state.statuses = [...FALLBACK_STATUSES];
  const stOpts = state.statuses
    .map((s) => `<option value="${esc(s["進度名稱"])}">${esc(s["進度名稱"])}</option>`)
    .join("");
  const prevDSt = $("dStatus").value;
  $("dStatus").innerHTML = stOpts;
  if (prevDSt) $("dStatus").value = prevDSt;
  const prevNpSt = $("npStatus").value;
  $("npStatus").innerHTML = stOpts;
  $("npStatus").value = prevNpSt || (state.statuses.some((s) => s["進度名稱"] === "進行中") ? "進行中" : state.statuses[0]["進度名稱"]);
  $("clientNamesList").innerHTML = contacts.map((c) => `<option value="${esc(c)}"></option>`).join("");
}

function syncFilterStripUI() {
  document.querySelectorAll("[data-quick-status]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.quickStatus === state.filterStatus);
  });
  $("toggleUnpaidOnly").classList.toggle("active", state.filterUnpaidOnly);
  if ($("toggleUrgentOnly")) $("toggleUrgentOnly").classList.toggle("active", state.filterUrgentOnly);
  $("toggleTodoFile").classList.toggle("active", state.filterTodoFile);
  $("toggleTodoPrint").classList.toggle("active", state.filterTodoPrint);
  $("sortSelect").value = state.sortBy;
  $("searchKbd").style.display = state.searchQuery ? "none" : "inline-block";

  const hasAnyFilter = !!(
    state.searchQuery ||
    state.filterStatus ||
    state.filterPay ||
    state.filterUnpaidOnly ||
    state.filterUrgentOnly ||
    state.filterTodoFile ||
    state.filterTodoPrint ||
    state.filterClient ||
    state.filterYear
  );
  $("resetFiltersBtn").style.display = hasAnyFilter ? "inline-flex" : "none";

  const drawerFilterCount = [
    state.filterStatus,
    state.filterPay,
    state.filterUnpaidOnly,
    state.filterUrgentOnly,
    state.filterTodoFile,
    state.filterTodoPrint,
    state.filterClient,
    state.filterYear,
  ].filter(Boolean).length;
  const badge = $("mobileFilterBadge");
  if (badge) {
    badge.textContent = String(drawerFilterCount);
    badge.style.display = drawerFilterCount > 0 ? "inline-flex" : "none";
  }
}

// ==================== 1. 即時搜尋 ＋ 多維篩選 ＋ 智能排序 ====================

function getFilteredAndSortedProjects() {
  const kw = state.searchQuery.trim().toLowerCase();
  const closedSet = new Set(
    state.statuses.filter((s) => s["自動補填結案日"]).map((s) => s["進度名稱"])
  );

  const filtered = state.projects.filter((p) => {
    const pid = p["Project_ID"];
    const pItems = getProjectItems(pid);
    const pay = computePayInfo(p);
    const isClosed = closedSet.has(p["案件進度"]);

    if (state.filterStatus && p["案件進度"] !== state.filterStatus) return false;
    if (state.filterPay && pay.status !== state.filterPay) return false;
    if (state.filterUnpaidOnly && pay.balance <= 0) return false;
    if (state.filterUrgentOnly && !isProjectUrgent(p)) return false;

    if (state.filterTodoFile) {
      const hasTodoFile =
        pItems.some((it) => it["需給檔"] && !it["已給檔"]) ||
        (!isClosed && pItems.length > 0 && pItems.some((it) => !it["已給檔"]));
      if (!hasTodoFile) return false;
    }

    if (state.filterTodoPrint) {
      const hasTodoPrint =
        pItems.some((it) => it["需印刷"] && !it["已印刷"]) ||
        (!isClosed && pItems.length > 0 && pItems.some((it) => !it["已印刷"]));
      if (!hasTodoPrint) return false;
    }

    if (state.filterClient === "__NONE__" && p["窗口名稱"]) return false;
    if (state.filterClient && state.filterClient !== "__NONE__" && p["窗口名稱"] !== state.filterClient) {
      return false;
    }

    if (state.filterYear && getProjectYear(p) !== state.filterYear) return false;

    if (kw) {
      const hay = [
        pid,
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

  // 智能排序
  filtered.sort((a, b) => {
    if (state.sortBy === "deadline") {
      const aClosed = closedSet.has(a["案件進度"]) ? 1 : 0;
      const bClosed = closedSet.has(b["案件進度"]) ? 1 : 0;
      if (aClosed !== bClosed) return aClosed - bClosed;

      if (!aClosed) {
        const aUrg = isProjectUrgent(a) ? 1 : 0;
        const bUrg = isProjectUrgent(b) ? 1 : 0;
        if (aUrg !== bUrg) return bUrg - aUrg;
        const ad = a["預計死線"] || "";
        const bd = b["預計死線"] || "";
        if (ad && bd) return ad.localeCompare(bd);
        if (ad && !bd) return -1;
        if (!ad && bd) return 1;
        return (b["接案日期"] || "").localeCompare(a["接案日期"] || "");
      }
      const ac = a["結案日期"] || a["接案日期"] || "";
      const bc = b["結案日期"] || b["接案日期"] || "";
      return bc.localeCompare(ac);
    }

    if (state.sortBy === "start_desc") {
      const ad = a["接案日期"] || "0000-00-00";
      const bd = b["接案日期"] || "0000-00-00";
      return bd.localeCompare(ad);
    }
    if (state.sortBy === "start_asc") {
      const ad = a["接案日期"] || "9999-99-99";
      const bd = b["接案日期"] || "9999-99-99";
      return ad.localeCompare(bd);
    }
    if (state.sortBy === "quote_desc") {
      return num(b["實際對外報價"]) - num(a["實際對外報價"]);
    }
    if (state.sortBy === "unpaid_desc") {
      return computePayInfo(b).balance - computePayInfo(a).balance;
    }
    return 0;
  });

  return filtered;
}

function renderProjectsView() {
  const list = getFilteredAndSortedProjects();
  $("modeListBtn").classList.toggle("active", state.subMode === "list");
  $("modeCalendarBtn").classList.toggle("active", state.subMode === "calendar");
  $("modeTimelineBtn").classList.toggle("active", state.subMode === "timeline");
  $("modeKanbanBtn").classList.toggle("active", state.subMode === "kanban");
  $("modePricingBtn").classList.toggle("active", state.subMode === "pricing");

  if ($("sortSelect")) $("sortSelect").value = state.sortBy;
  document.querySelectorAll("[data-col-sort]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.colSort === state.sortBy);
  });

  $("projectsListFrame").style.display = state.subMode === "list" ? "block" : "none";
  $("projectsCalendarWrap").style.display = state.subMode === "calendar" ? "block" : "none";
  $("projectsTimelineWrap").style.display = state.subMode === "timeline" ? "block" : "none";
  $("projectsKanbanWrap").style.display = state.subMode === "kanban" ? "grid" : "none";
  $("projectsPricingWrap").style.display = state.subMode === "pricing" ? "block" : "none";

  if (state.subMode === "list") renderProjectRows(list);
  else if (state.subMode === "calendar") renderCalendarView(list);
  else if (state.subMode === "timeline") renderTimelineView(list);
  else if (state.subMode === "kanban") renderKanbanBoard(list);
  else renderPricingTable();
}

function renderDeliveryButton(it, type) {
  const isFile = type === "file";
  const done = !!(isFile ? it["已給檔"] : it["已印刷"]);
  const ico = isFile ? "file-check" : "printer";
  const label = isFile ? "交檔" : "印刷";

  return `
    <button class="deliv-tag ${done ? "done" : ""}" type="button" data-deliv-id="${esc(it["Item_ID"])}" data-deliv-type="${type}">
      ${svgIcon(ico, "ico")}
      <span>${label}</span>
    </button>
  `;
}

function renderGroupedItemsHtml(projectId, showActions = false, kw = "") {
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

  const closedSet = new Set(state.statuses.filter((s) => s["自動補填結案日"]).map((s) => s["進度名稱"]));
  const parentProj = state.projects.find((p) => p["Project_ID"] === projectId);

  return sortedKeys
    .map((zKey) => {
      const rows = groups.get(zKey);
      const doneCnt = rows.filter((it) => it["是否完成"]).length;
      const sum = rows.reduce((a, it) => a + (num(it["內部估計費用"]) || num(it["數量"]) * num(it["單價"])), 0);
      const titleHtml = zKey ? highlightText(zKey, kw) : "主案細項";

      const lines = rows
        .map((it) => {
          const cost =
            it["內部估計費用"] !== ""
              ? num(it["內部估計費用"])
              : it["數量"] !== "" && it["單價"] !== ""
              ? num(it["數量"]) * num(it["單價"])
              : "";
          const cleanNote = stripItemDeadlineTag(it["規格與備註"]);
          const itemDl = getItemDeadline(it);
          const itemUrg = getItemUrgency(it, parentProj, closedSet);
          const itemRev = getItemRev(it);
          return `
            <div class="item-line ${it["是否完成"] ? "done" : ""}">
              <div class="item-line-top">
                <input class="item-check" type="checkbox" data-toggle-item="${esc(it["Item_ID"])}" ${it["是否完成"] ? "checked" : ""} />
                <div class="item-body">
                  <span class="item-title">${highlightText(it["細項名稱"], kw)}</span>
                  ${cleanNote ? `<span class="item-note">${highlightText(cleanNote, kw)}</span>` : ""}
                  ${
                    it["完稿圖檔雲端連結"]
                      ? `<a href="${esc(it["完稿圖檔雲端連結"])}" target="_blank" rel="noopener" style="margin-left:8px;font-size:11.5px;">完稿</a>`
                      : ""
                  }
                </div>
              </div>
              <div class="item-right">
                <span class="item-cost num">${cost !== "" ? fmtMoney(cost) : "—"}</span>
                <div class="rev-stepper ${itemRev >= 3 ? "over" : ""}" title="目前第 ${itemRev} 校（點擊上下箭頭增減修改次數）">
                  <span class="rev-label num">${itemRev} 校</span>
                  <div class="rev-btns">
                    <button class="rev-btn" type="button" data-rev-id="${esc(it["Item_ID"])}" data-rev-delta="1" title="增加 1 校">${svgIcon("chevron-up")}</button>
                    <button class="rev-btn" type="button" data-rev-id="${esc(it["Item_ID"])}" data-rev-delta="-1" title="減少 1 校" ${itemRev <= 0 ? "disabled" : ""}>${svgIcon("chevron-down")}</button>
                  </div>
                </div>
                <button class="item-deadline-btn num ${itemDl ? "has-date" : ""} ${itemUrg.urgent ? "urgent" : ""} ${it["是否完成"] ? "done" : ""}" type="button" data-inline-item-date="${esc(it["Item_ID"])}" title="${itemUrg.label ? itemUrg.label : "點擊設定細項交期"}">
                  ${svgIcon("calendar", "ico")}
                  <span>${itemDl ? itemDl.slice(5) : "交期"}</span>
                </button>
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
            <span>${titleHtml}</span>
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
    body.innerHTML = `<div class="empty-state">沒有符合目前條件的案件</div>`;
    return;
  }

  const kw = state.searchQuery.trim();

  body.innerHTML = list
    .map((p) => {
      const pid = p["Project_ID"];
      const st = getStatusObj(p["案件進度"]);
      const pay = computePayInfo(p);
      const pItems = getProjectItems(pid);
      const doneCnt = pItems.filter((it) => it["是否完成"]).length;

      // 搜尋時自動展開符合條件的手風琴
      const autoExpanded = kw.length > 0 && pItems.length > 0;
      const expanded = autoExpanded || state.expandedIds.has(pid);

      const quote = num(p["實際對外報價"]);
      const actualCost = getProjectActualCost(p);
      const overAmt = quote > 0 && actualCost > quote ? actualCost - quote : 0;

      const isCalOn = p["日曆同步狀態"] === "已同步";
      const nextItemDl = pItems
        .filter((it) => !it["是否完成"] && getItemDeadline(it))
        .map((it) => getItemDeadline(it))
        .sort()[0] || "";
      const displayDate = p["預計死線"] || nextItemDl || p["結案日期"] || "";

      const isUrgent = isProjectUrgent(p);
      const hasPrintByUs = !!(p["我方印刷"] || num(p["印刷金額"]) > 0 || p["印刷日"]);
      const printCostVal = num(p["印刷金額"]);
      const printDateVal = normalizeYmd(p["印刷日"]);
      const stBg = hexToRgba(st["色標"], 0.14);
      const stBd = hexToRgba(st["色標"], 0.42);
      const compName = (p["公司抬頭"] || "").trim();
      const contactName = (p["窗口名稱"] || "").trim();
      const primaryClient = compName || contactName || "—";
      const secondaryClient = compName && contactName && compName !== contactName ? contactName : "";
      return `
        <div class="proj-row-block ${expanded ? "expanded" : ""} ${pay.isSettled ? "settled" : ""} ${isUrgent ? "is-urgent" : ""}">
          <div class="proj-row-main">
            <button class="exp-btn ${pItems.length ? "" : "disabled"}" type="button" data-toggle-exp="${esc(pid)}" title="展開細項">
              ${svgIcon("chevron-right")}
            </button>

            <div class="proj-name-cell" data-open-drawer="${esc(pid)}">
              <div class="proj-name-line">
                <span class="proj-name-text">${highlightText(p["案件名稱"], kw)}</span>
                <button class="urgent-toggle-btn ${isUrgent ? "active" : ""}" type="button" data-toggle-urgent="${esc(pid)}" title="${isUrgent ? "點擊切回普件" : "點擊切換為急件"}">
                  ${isUrgent ? `${svgIcon("zap", "ico")}<span>急件</span>` : `<span>普件</span>`}
                </button>
                ${overAmt > 0 ? `<span class="over-alert num">超支 +$${Math.round(overAmt).toLocaleString("en-US")}</span>` : ""}
              </div>
              <div class="proj-meta-sub">
                <span class="num">${esc(pid)}</span>
                ${pItems.length ? `<span class="num">${doneCnt}/${pItems.length} 細項</span>` : `<span>單件</span>`}
                ${nextItemDl ? `<span class="num" style="color:var(--st-progress);">細項交期 ${esc(nextItemDl.slice(5))}</span>` : ""}
                ${
                  hasPrintByUs
                    ? `<span class="print-badge-tag num">${printCostVal > 0 ? `代印 $${Math.round(printCostVal).toLocaleString("en-US")}` : "我方代印"}${printDateVal ? ` · 印 ${printDateVal.slice(5)}` : ""}</span>`
                    : ""
                }
                ${stripProjectUrgentTag(p["客戶討論備註"]) && kw ? `<span>${highlightText(stripProjectUrgentTag(p["客戶討論備註"]), kw)}</span>` : ""}
              </div>
            </div>

            <div style="min-width:0;">
              <div class="client-primary">${highlightText(primaryClient, kw)}</div>
              ${secondaryClient ? `<div class="client-secondary">${highlightText(secondaryClient, kw)}</div>` : ""}
            </div>

            <div class="status-wrap">
              <button class="status-tag" type="button" data-open-status-pop="${esc(pid)}" style="--st-col:${esc(st["色標"])};--st-bg:${stBg};--st-bd:${stBd};">
                <span class="dot-6" style="background:${esc(st["色標"])};"></span>
                <span>${esc(st["進度名稱"])}</span>
              </button>
            </div>

            <div class="inline-edit-cell num" data-inline-money="${esc(pid)}" data-field="實際對外報價" title="雙擊修改報價">
              ${fmtMoney(p["實際對外報價"], true)}
            </div>

            <div class="inline-edit-cell num" data-inline-money="${esc(pid)}" data-field="已收款項" title="雙擊修改實收">
              ${fmtMoney(p["已收款項"])}
            </div>

            <div>
              <span class="pay-text ${pay.cls} num">
                <span>${esc(pay.label)}</span>
              </span>
            </div>

            <div>
              <button class="inline-date-btn num" type="button" data-inline-date="${esc(pid)}" title="點擊選取日期">
                ${svgIcon("calendar")}
                <span>${displayDate || "排期"}</span>
                ${isCalOn ? `<span class="dot-6" style="background:var(--st-done);" title="已排入日曆"></span>` : ""}
              </button>
            </div>

            <div>
              <button class="btn btn-ghost btn-icon" type="button" data-open-drawer="${esc(pid)}" title="詳情">
                ${svgIcon("panel")}
              </button>
            </div>
          </div>

          ${pItems.length ? `<div class="proj-children">${renderGroupedItemsHtml(pid, false, kw)}</div>` : ""}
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
                    <span style="font-size:11px;color:var(--ink-secondary);">${esc([p["窗口名稱"], p["公司抬頭"]].filter(Boolean).join(" / ") || "未指定")}</span>
                    <span class="pay-tag ${pay.cls} num"><span class="dot-6" style="background:${pay.dot};"></span>${esc(pay.label)}</span>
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
              <span class="num" style="color:var(--ink-secondary);font-size:11.5px;">${colItems.length}</span>
            </span>
            <span class="num" style="font-size:11.5px;color:var(--ink-secondary);">${fmtMoney(sum)}</span>
          </div>
          ${cards}
        </div>
      `;
    })
    .join("");
}

// ==================== 日曆與時間表（甘特圖 / 手機時間軸） ====================

function hexToRgba(hex, alpha) {
  const clean = String(hex || "").replace("#", "");
  if (clean.length !== 6) return `rgba(91, 117, 134, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getDeadlineUrgency(p, closedSet) {
  const pay = computePayInfo(p);
  const isClosed = closedSet.has(p["案件進度"]) || pay.isSettled;
  const manualUrgent = !isClosed && isProjectUrgent(p);
  const dl = normalizeYmd(p["預計死線"]);
  if (isClosed) return { urgent: false, diffDays: null, label: "" };
  if (!dl) return manualUrgent ? { urgent: true, diffDays: null, label: "急件" } : { urgent: false, diffDays: null, label: "" };
  const m = dl.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return manualUrgent ? { urgent: true, diffDays: null, label: "急件" } : { urgent: false, diffDays: null, label: "" };
  const dlDate = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((dlDate - todayMid) / 86400000);
  if (diffDays < 0) return { urgent: true, diffDays, label: `逾期 ${Math.abs(diffDays)} 天` };
  if (diffDays <= 3) return { urgent: true, diffDays, label: diffDays === 0 ? "今日交期" : `剩 ${diffDays} 天` };
  if (manualUrgent) return { urgent: true, diffDays, label: "急件" };
  return { urgent: false, diffDays, label: "" };
}

function renderEmptyViewHtml(msg = "無符合條件案件") {
  return `
    <div class="view-empty-state">
      <span>${esc(msg)}</span>
      <button class="btn btn-sm" type="button" data-clear-all-filters="1">清除篩選</button>
    </div>
  `;
}

function closeStatusPopoverFixed() {
  state.openStatusPopId = null;
  const pop = $("statusPopoverFixed");
  if (pop) {
    pop.style.display = "none";
    pop.innerHTML = "";
  }
}

function openStatusPopoverFixed(anchorEl, pid) {
  const pop = $("statusPopoverFixed");
  if (!pop || !anchorEl) return;
  if (state.openStatusPopId === pid && pop.style.display === "block") {
    closeStatusPopoverFixed();
    return;
  }
  state.openStatusPopId = pid;
  const statusesList = state.statuses.length
    ? state.statuses
    : [
        { 進度名稱: "報價中", 莫蘭迪色票: "#78756E" },
        { 進度名稱: "進行中", 莫蘭迪色票: "#5B7586" },
        { 進度名稱: "校稿發包", 莫蘭迪色票: "#82717E" },
        { 進度名稱: "請款中", 莫蘭迪色票: "#A67746" },
        { 進度名稱: "已結案", 莫蘭迪色票: "#557360" },
      ];
  pop.innerHTML = statusesList
    .map((opt) => {
      const col = getStatusColor(opt["進度名稱"], opt["莫蘭迪色票"]);
      return `
        <button class="status-pop-opt" type="button" data-pick-status="${esc(opt["進度名稱"])}" data-pid="${esc(pid)}">
          <span class="dot-6" style="background:${esc(col)};"></span>
          <span>${esc(opt["進度名稱"])}</span>
        </button>
      `;
    })
    .join("");
  pop.style.position = "fixed";
  pop.style.zIndex = "9999";
  pop.style.display = "block";

  const rect = anchorEl.getBoundingClientRect();
  const popH = Math.min(280, pop.offsetHeight || statusesList.length * 32 + 12);
  const popW = Math.max(152, pop.offsetWidth || 152);
  const safeBottom = window.innerWidth < 768 ? 74 : 10;
  const spaceBelow = window.innerHeight - safeBottom - rect.bottom;
  const top = spaceBelow >= popH + 8 ? rect.bottom + 5 : Math.max(8, rect.top - popH - 5);
  const left = Math.min(window.innerWidth - popW - 10, Math.max(8, rect.left));
  pop.style.top = `${Math.round(top)}px`;
  pop.style.left = `${Math.round(left)}px`;
}

function renderCalendarView(list) {
  const wrap = $("projectsCalendarWrap");
  if (!wrap) return;
  if (!list.length) {
    wrap.innerHTML = renderEmptyViewHtml("無符合條件案件");
    return;
  }

  const closedSet = new Set(state.statuses.filter((s) => s["自動補填結案日"]).map((s) => s["進度名稱"]));
  const scale = state.calScale || "month";
  const y = state.calYear;
  const m = state.calMonth;
  const today = todayYMD();
  if (!state.calSelectedYmd) state.calSelectedYmd = today;
  if (!state.calFocusYmd) state.calFocusYmd = today;

  // 統一彙整「主案交期」＋「細項交期」＋（可選）無交期歷史案件的結案/接案日
  const byDate = new Map();
  const unscheduled = [];
  let periodCount = 0;

  const pushEntry = (ymd, entry) => {
    if (!byDate.has(ymd)) byDate.set(ymd, []);
    byDate.get(ymd).push(entry);
  };

  list.forEach((p) => {
    const pid = p["Project_ID"];
    const dl = normalizeYmd(p["預計死線"]);
    const pItems = getProjectItems(pid);
    let hasAnyDatedItem = false;

    if (dl) {
      pushEntry(dl, { kind: "project", proj: p, item: null, ymd: dl, isArchive: false });
    }

    pItems.forEach((it) => {
      const idl = getItemDeadline(it);
      if (idl) {
        hasAnyDatedItem = true;
        pushEntry(idl, { kind: "item", proj: p, item: it, ymd: idl, isArchive: false });
      }
    });

    if (!dl && !hasAnyDatedItem) {
      const histDate = normalizeYmd(p["結案日期"]) || normalizeYmd(p["接案日期"]);
      if (state.showHistoryOnSchedule && histDate) {
        const histLabel = normalizeYmd(p["結案日期"]) ? "結案" : "接案";
        pushEntry(histDate, { kind: "archive", proj: p, item: null, ymd: histDate, isArchive: true, archiveTag: histLabel });
      } else {
        unscheduled.push(p);
      }
    }
  });

  const isDark = state.theme === "dark";
  const renderChip = (ent) => {
    const p = ent.proj;
    const st = getStatusObj(p["案件進度"]);
    const col = st["色標"];
    const urg =
      ent.kind === "item"
        ? getItemUrgency(ent.item, p, closedSet)
        : ent.isArchive
          ? { urgent: false, diffDays: null, label: "" }
          : getDeadlineUrgency(p, closedSet);
    const bg = hexToRgba(col, isDark ? 0.22 : 0.14);
    const border = hexToRgba(col, 0.42);
    const label =
      ent.kind === "item"
        ? `${p["案件名稱"]} · ${ent.item["細項名稱"]}`
        : ent.isArchive
          ? `[${ent.archiveTag}] ${p["案件名稱"]}`
          : p["案件名稱"];
    const itemDoneCls = ent.kind === "item" && ent.item["是否完成"] ? "done" : "";
    return `
      <button class="cal-chip ${ent.kind === "item" ? "is-item" : ""} ${urg.urgent ? "urgent" : ""} ${itemDoneCls}" type="button" data-open-drawer="${esc(p["Project_ID"])}" style="--chip-col:${esc(col)};--chip-bg:${bg};--chip-border:${border};" title="${esc(label)}${urg.label ? " · " + urg.label : ""}">
        <span class="cal-chip-name">${esc(label)}</span>
      </button>
    `;
  };

  let navTitle = "";
  let prevLbl = "‹ 上月";
  let nextLbl = "下月 ›";
  let bodyHtml = "";

  if (scale === "week") {
    const fm = state.calFocusYmd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const focusDt = fm ? new Date(Number(fm[1]), Number(fm[2]) - 1, Number(fm[3])) : new Date();
    const weekStart = new Date(focusDt.getFullYear(), focusDt.getMonth(), focusDt.getDate() - focusDt.getDay());
    const weekEnd = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + 6);
    const fmtShort = (dt) => `${dt.getFullYear()}.${String(dt.getMonth() + 1).padStart(2, "0")}.${String(dt.getDate()).padStart(2, "0")}`;
    navTitle = `${fmtShort(weekStart)} – ${String(weekEnd.getMonth() + 1).padStart(2, "0")}.${String(weekEnd.getDate()).padStart(2, "0")}`;
    prevLbl = "‹ 上週";
    nextLbl = "下週 ›";

    const wNames = ["日", "一", "二", "三", "四", "五", "六"];
    let weekCols = "";
    for (let i = 0; i < 7; i++) {
      const dt = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i);
      const ymd = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
      const dayEntries = byDate.get(ymd) || [];
      periodCount += dayEntries.length;
      const isToday = ymd === today;
      weekCols += `
        <div class="cal-week-col ${isToday ? "today" : ""}">
          <div class="cal-week-head">
            <span class="cal-week-dow">週${wNames[i]}</span>
            <span class="cal-day-num num">${dt.getMonth() + 1}/${dt.getDate()}</span>
            ${dayEntries.length ? `<span class="cal-day-count num">${dayEntries.length}</span>` : ""}
          </div>
          <div class="cal-week-items">
            ${
              dayEntries.length
                ? dayEntries
                    .map((ent) => {
                      const p = ent.proj;
                      const st = getStatusObj(p["案件進度"]);
                      const col = st["色標"];
                      const urg =
                        ent.kind === "item"
                          ? getItemUrgency(ent.item, p, closedSet)
                          : ent.isArchive
                            ? { urgent: false, label: ent.archiveTag }
                            : getDeadlineUrgency(p, closedSet);
                      const bg = hexToRgba(col, isDark ? 0.22 : 0.14);
                      const border = hexToRgba(col, 0.42);
                      const titleTxt = ent.kind === "item" ? `${p["案件名稱"]} · ${ent.item["細項名稱"]}` : p["案件名稱"];
                      return `
                        <button class="cal-week-card ${urg.urgent ? "urgent" : ""}" type="button" data-open-drawer="${esc(p["Project_ID"])}" style="--chip-col:${esc(col)};--chip-bg:${bg};--chip-border:${border};">
                          <div class="cal-week-card-title">${esc(titleTxt)}</div>
                          <div class="cal-week-card-meta num">${esc([p["窗口名稱"], ent.kind === "item" ? "細項交期" : st["進度名稱"], urg.label].filter(Boolean).join(" · "))}</div>
                        </button>
                      `;
                    })
                    .join("")
                : `<div class="cal-week-empty">—</div>`
            }
          </div>
        </div>
      `;
    }
    bodyHtml = `<div class="cal-week-grid">${weekCols}</div>`;
  } else if (scale === "year") {
    navTitle = `${y} 年全年排程`;
    prevLbl = "‹ 去年";
    nextLbl = "明年 ›";
    let monthsHtml = "";
    for (let mo = 0; mo < 12; mo++) {
      const mPrefix = `${y}-${String(mo + 1).padStart(2, "0")}`;
      const mEntries = [];
      byDate.forEach((arr, ymd) => {
        if (ymd.startsWith(mPrefix)) mEntries.push(...arr);
      });
      mEntries.sort((a, b) => a.ymd.localeCompare(b.ymd));
      periodCount += mEntries.length;
      const urgentCnt = mEntries.filter((ent) =>
        ent.kind === "item" ? getItemUrgency(ent.item, ent.proj, closedSet).urgent : !ent.isArchive && getDeadlineUrgency(ent.proj, closedSet).urgent
      ).length;
      const isCurMonth = y === new Date().getFullYear() && mo === new Date().getMonth();
      monthsHtml += `
        <div class="cal-year-card ${isCurMonth ? "today" : ""}">
          <div class="cal-year-head">
            <button class="cal-year-title-btn num" type="button" data-cal-pick-month="${mo}">
              ${String(mo + 1).padStart(2, "0")} 月
            </button>
            <div style="display:flex;align-items:center;gap:6px;">
              ${urgentCnt ? `<span class="pay-tag num" style="border-color:var(--st-alert);color:var(--st-alert);font-size:10.5px;">急 ${urgentCnt}</span>` : ""}
              <span class="num" style="font-size:11.5px;color:var(--ink-secondary);">${mEntries.length} 項</span>
            </div>
          </div>
          <div class="cal-year-list">
            ${
              mEntries.length
                ? mEntries.slice(0, 4).map(renderChip).join("") +
                  (mEntries.length > 4
                    ? `<button class="cal-more-btn num" type="button" data-cal-pick-month="${mo}">+${mEntries.length - 4} 項，進入該月</button>`
                    : "")
                : `<div class="cal-week-empty">本月無排程</div>`
            }
          </div>
        </div>
      `;
    }
    bodyHtml = `<div class="cal-year-grid">${monthsHtml}</div>`;
  } else {
    navTitle = `${y} 年 ${String(m + 1).padStart(2, "0")} 月`;
    const firstDay = new Date(y, m, 1);
    const startDow = firstDay.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const totalCells = startDow + daysInMonth > 35 ? 42 : 35;
    const monthPrefix = `${y}-${String(m + 1).padStart(2, "0")}`;

    byDate.forEach((arr, ymd) => {
      if (ymd.startsWith(monthPrefix)) periodCount += arr.length;
    });

    let cellsHtml = "";
    for (let i = 0; i < totalCells; i++) {
      const cellDate = new Date(y, m, 1 - startDow + i);
      const cy = cellDate.getFullYear();
      const cm = cellDate.getMonth();
      const cd = cellDate.getDate();
      const ymd = `${cy}-${String(cm + 1).padStart(2, "0")}-${String(cd).padStart(2, "0")}`;
      const isOther = cm !== m;
      const isToday = ymd === today;
      const isSel = ymd === state.calSelectedYmd;
      const dayEntries = byDate.get(ymd) || [];
      const expanded = state.calExpandedDays.has(ymd);
      const visibleEntries = expanded ? dayEntries : dayEntries.slice(0, 3);
      const hiddenCount = dayEntries.length - visibleEntries.length;

      const chipsHtml = visibleEntries.map(renderChip).join("");
      const dotsHtml = dayEntries
        .slice(0, 6)
        .map((ent) => {
          const st = getStatusObj(ent.proj["案件進度"]);
          const urg = ent.kind === "item" ? getItemUrgency(ent.item, ent.proj, closedSet) : !ent.isArchive && getDeadlineUrgency(ent.proj, closedSet);
          return `<span class="dot-6" style="background:${urg && urg.urgent ? "var(--st-alert)" : esc(st["色標"])};"></span>`;
        })
        .join("");

      cellsHtml += `
        <div class="cal-cell ${isOther ? "other-month" : ""} ${isToday ? "today" : ""} ${isSel ? "selected-day" : ""}" data-cal-select-day="${ymd}">
          <div class="cal-day-head">
            <span class="cal-day-num num">${cd}</span>
            ${dayEntries.length ? `<span class="cal-day-count num">${dayEntries.length}</span>` : ""}
          </div>
          ${chipsHtml}
          ${hiddenCount > 0 ? `<button class="cal-more-btn num" type="button" data-cal-more="${ymd}">+${hiddenCount} 更多</button>` : ""}
          ${dayEntries.length ? `<div class="cal-dots-row">${dotsHtml}</div>` : ""}
        </div>
      `;
    }

    const selEntries = byDate.get(state.calSelectedYmd) || [];
    const mobileAgendaHtml = `
      <div class="cal-mobile-agenda">
        <div style="font-size:12px;font-weight:500;color:var(--ink-secondary);margin-bottom:6px;" class="num">
          ${esc(state.calSelectedYmd)}（${selEntries.length} 項）
        </div>
        ${
          selEntries.length
            ? selEntries
                .map((ent) => {
                  const p = ent.proj;
                  const st = getStatusObj(p["案件進度"]);
                  const urg =
                    ent.kind === "item"
                      ? getItemUrgency(ent.item, p, closedSet)
                      : ent.isArchive
                        ? { urgent: false, label: ent.archiveTag }
                        : getDeadlineUrgency(p, closedSet);
                  const titleTxt = ent.kind === "item" ? `${p["案件名稱"]} · ${ent.item["細項名稱"]}` : p["案件名稱"];
                  return `
                    <div class="cal-agenda-card" data-open-drawer="${esc(p["Project_ID"])}" style="border-left-color:${urg.urgent ? "var(--st-alert)" : esc(st["色標"])};">
                      <div style="min-width:0;">
                        <div style="font-weight:500;font-size:13px;">${esc(titleTxt)}</div>
                        <div style="font-size:11.5px;color:var(--ink-secondary);">${esc([p["窗口名稱"], ent.kind === "item" ? "細項交期" : st["進度名稱"], ent.isArchive ? `${ent.archiveTag}日` : ""].filter(Boolean).join(" · "))}</div>
                      </div>
                      ${urg.label ? `<span class="pay-tag num" style="border-color:var(--st-alert);color:var(--st-alert);">${esc(urg.label)}</span>` : `<span class="num" style="font-size:12px;">${fmtMoney(p["實際對外報價"], true)}</span>`}
                    </div>
                  `;
                })
                .join("")
            : `<div class="empty-state" style="padding:14px;background:var(--bg-surface);border:1px solid var(--border);border-radius:var(--radius);">該日無交期案件</div>`
        }
      </div>
    `;

    bodyHtml = `
      <div class="cal-grid-wrap">
        <div class="cal-weekdays">
          <span>日</span><span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span>
        </div>
        <div class="cal-grid">${cellsHtml}</div>
      </div>
      ${mobileAgendaHtml}
    `;
  }

  const unschedHtml = unscheduled.length
    ? `<div class="cal-unscheduled">
         <div style="font-size:12px;font-weight:500;color:var(--ink-secondary);">尚未設定任何日期案件（${unscheduled.length} 件）</div>
         <div class="cal-unscheduled-list">
           ${unscheduled
             .map((p) => {
               const st = getStatusObj(p["案件進度"]);
               return `<button class="pill-btn" type="button" data-open-drawer="${esc(p["Project_ID"])}"><span class="dot-6" style="background:${esc(st["色標"])};"></span><span>${esc(p["案件名稱"])}</span></button>`;
             })
             .join("")}
         </div>
       </div>`
    : "";

  let totalDatedEntries = 0;
  byDate.forEach((arr) => (totalDatedEntries += arr.length));
  const scaleLabel = scale === "week" ? "本週排期" : scale === "year" ? "全年排期" : "本月排期";
  wrap.innerHTML = `
    <div class="cal-toolbar">
      <div class="cal-nav-group">
        <div class="segmented" role="group" aria-label="日曆尺度">
          <button class="${scale === "week" ? "active" : ""}" type="button" data-cal-scale="week">週</button>
          <button class="${scale === "month" ? "active" : ""}" type="button" data-cal-scale="month">月</button>
          <button class="${scale === "year" ? "active" : ""}" type="button" data-cal-scale="year">年</button>
        </div>
        <button class="btn btn-sm" type="button" data-cal-nav="-1">${prevLbl}</button>
        <span class="cal-month-title num">${navTitle}</span>
        <button class="btn btn-sm" type="button" data-cal-nav="1">${nextLbl}</button>
        <button class="btn btn-ghost btn-sm" type="button" data-cal-nav="today">回到今日</button>
        <button class="pill-btn ${state.showHistoryOnSchedule ? "active" : ""}" type="button" data-toggle-history-sched="1">含歷史歸檔</button>
      </div>
      <span class="num" style="font-size:12px;color:var(--ink-secondary);">${scaleLabel} ${periodCount} 項（已同步 ${totalDatedEntries} 項）</span>
    </div>
    ${bodyHtml}
    ${unschedHtml}
  `;
}

function renderTimelineView(list) {
  const wrap = $("projectsTimelineWrap");
  if (!wrap) return;
  if (!list.length) {
    wrap.innerHTML = renderEmptyViewHtml("無符合條件案件");
    return;
  }

  const closedSet = new Set(state.statuses.filter((s) => s["自動補填結案日"]).map((s) => s["進度名稱"]));
  const resolveRange = (p) => {
    const dl = normalizeYmd(p["預計死線"]);
    const start = normalizeYmd(p["接案日期"]);
    const close = normalizeYmd(p["結案日期"]);
    const itemDates = getProjectItems(p["Project_ID"]).map(getItemDeadline).filter(Boolean).sort();
    const end = dl || itemDates[itemDates.length - 1] || (state.showHistoryOnSchedule ? close || start : "");
    return { start, end, isArchive: !dl && !itemDates.length && !!end };
  };

  const withRange = list.map((p) => ({ p, r: resolveRange(p) }));
  const scheduled = withRange.filter((x) => !!x.r.end);
  const unscheduled = withRange.filter((x) => !x.r.end).map((x) => x.p);

  const parseYmd = (s) => {
    const norm = normalizeYmd(s);
    const m = norm.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  };
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const isDark = state.theme === "dark";

  let minDate =
    state.tlScale === "year"
      ? new Date(now.getFullYear(), 0, 1)
      : new Date(todayMid.getTime() - 7 * 86400000);
  let maxDate =
    state.tlScale === "year"
      ? new Date(now.getFullYear(), 11, 31)
      : new Date(todayMid.getTime() + (state.tlScale === "week" ? 21 : 50) * 86400000);

  scheduled.forEach(({ p, r }) => {
    const dEnd = parseYmd(r.end);
    const dStart = parseYmd(r.start);
    if (dEnd && dEnd < minDate) minDate = new Date(dEnd.getTime() - 4 * 86400000);
    if (dEnd && dEnd > maxDate) maxDate = new Date(dEnd.getTime() + 6 * 86400000);
    if (dStart && dEnd && dStart <= dEnd && dStart < minDate) minDate = new Date(dStart.getTime() - 3 * 86400000);
    getProjectItems(p["Project_ID"]).forEach((it) => {
      const dIt = parseYmd(getItemDeadline(it));
      if (dIt && dIt < minDate) minDate = new Date(dIt.getTime() - 3 * 86400000);
      if (dIt && dIt > maxDate) maxDate = new Date(dIt.getTime() + 3 * 86400000);
    });
  });

  const totalDays = Math.max(state.tlScale === "year" ? 365 : 21, Math.round((maxDate - minDate) / 86400000) + 1);
  const pxPerDay = state.tlScale === "week" ? 32 : state.tlScale === "year" ? 3.2 : 14;
  const axisWidth = Math.max(700, Math.round(totalDays * pxPerDay));
  const todayOffsetPx = Math.round(((todayMid - minDate) / 86400000) * pxPerDay);

  let ticksHtml = "";
  for (let d = 0; d < totalDays; d++) {
    const cur = new Date(minDate.getTime() + d * 86400000);
    const showTick =
      state.tlScale === "week"
        ? cur.getDay() === 1 || d === 0
        : cur.getDate() === 1 || d === 0;
    if (showTick) {
      const lbl =
        state.tlScale === "week"
          ? `${cur.getMonth() + 1}/${cur.getDate()}`
          : state.tlScale === "year"
            ? (cur.getMonth() === 0 || d === 0 ? `${cur.getFullYear()}.${cur.getMonth() + 1}` : `${cur.getMonth() + 1}月`)
            : `${cur.getFullYear()}.${cur.getMonth() + 1}`;
      ticksHtml += `<div class="tl-tick num" style="left:${Math.round(d * pxPerDay)}px;">${lbl}</div>`;
    }
  }

  const ganttRowsHtml = scheduled.length
    ? scheduled
        .map(({ p, r }) => {
          const st = getStatusObj(p["案件進度"]);
          const col = st["色標"];
          const urg = r.isArchive ? { urgent: false, label: "" } : getDeadlineUrgency(p, closedSet);
          const dlNorm = r.end;
          const startNorm = r.start;
          const dEnd = parseYmd(dlNorm);
          const dStart = parseYmd(startNorm);
          const hasValidRange = dStart && dEnd && dStart <= dEnd;
          const leftDays = hasValidRange ? Math.round((dStart - minDate) / 86400000) : Math.round((dEnd - minDate) / 86400000);
          const spanDays = hasValidRange ? Math.max(1, Math.round((dEnd - dStart) / 86400000) + 1) : 1;
          const leftPx = Math.max(0, Math.round(leftDays * pxPerDay));
          const widthPx = hasValidRange ? Math.max(state.tlScale === "year" ? 18 : 36, Math.round(spanDays * pxPerDay)) : 118;
          const bg = hexToRgba(col, isDark ? 0.22 : 0.14);
          const border = hexToRgba(col, 0.42);
          const rangeTip = hasValidRange ? `${startNorm} ~ ${dlNorm}` : `交期 ${dlNorm}${dStart && dStart > dEnd ? "（單點交期）" : ""}`;

          const itemDotsHtml = getProjectItems(p["Project_ID"])
            .filter((it) => !!getItemDeadline(it))
            .map((it) => {
              const idl = getItemDeadline(it);
              const dIt = parseYmd(idl);
              if (!dIt) return "";
              const dotLeft = Math.max(4, Math.round(((dIt - minDate) / 86400000) * pxPerDay));
              const iUrg = getItemUrgency(it, p, closedSet);
              return `<button class="tl-item-dot ${it["是否完成"] ? "done" : ""} ${iUrg.urgent ? "urgent" : ""}" type="button" data-open-drawer="${esc(p["Project_ID"])}" style="left:${dotLeft}px;" title="細項：${esc(it["細項名稱"])}（${idl}）${iUrg.label ? " · " + iUrg.label : ""}"></button>`;
            })
            .join("");

          return `
            <div class="tl-row">
              <div class="tl-sticky-col">
                <button class="tl-proj-btn" type="button" data-open-drawer="${esc(p["Project_ID"])}">
                  <span class="dot-6" style="background:${urg.urgent ? "var(--st-alert)" : esc(col)};"></span>
                  <span>${esc(p["案件名稱"])}</span>
                </button>
                <div class="tl-proj-sub num">${esc(dlNorm)}${r.isArchive ? " · 歸檔" : ""}${urg.label ? ` · <span style="color:var(--st-alert);font-weight:500;">${esc(urg.label)}</span>` : ""}</div>
              </div>
              <div class="tl-track" style="width:${axisWidth}px;">
                <div class="tl-today-line" style="left:${todayOffsetPx}px;"></div>
                <button class="tl-bar ${urg.urgent ? "urgent" : ""}" type="button" data-open-drawer="${esc(p["Project_ID"])}" style="left:${leftPx}px;width:${widthPx}px;--bar-col:${esc(col)};--bar-bg:${bg};--bar-border:${border};" title="${esc(p["案件名稱"])} · ${esc(rangeTip)}">
                  <span style="overflow:hidden;text-overflow:ellipsis;">${esc(hasValidRange ? p["案件名稱"] : `交期 ${dlNorm.slice(5)}`)}</span>
                  ${urg.label ? `<span class="tl-bar-alert num">${esc(urg.label)}</span>` : ""}
                </button>
                ${itemDotsHtml}
              </div>
            </div>
          `;
        })
        .join("")
    : `<div class="empty-state" style="padding:28px;">目前篩選結果中沒有排期案件</div>`;

  // 手機版垂直時間軸（急件／逾期置頂，依日期由近到遠）
  const mobileSorted = [...scheduled].sort((a, b) => {
    const ua = a.r.isArchive ? { urgent: false } : getDeadlineUrgency(a.p, closedSet);
    const ub = b.r.isArchive ? { urgent: false } : getDeadlineUrgency(b.p, closedSet);
    if (ua.urgent !== ub.urgent) return ua.urgent ? -1 : 1;
    return a.r.end.localeCompare(b.r.end);
  });

  const mobileCardsHtml = mobileSorted.length
    ? mobileSorted
        .map(({ p, r }) => {
          const st = getStatusObj(p["案件進度"]);
          const urg = r.isArchive ? { urgent: false, label: "" } : getDeadlineUrgency(p, closedSet);
          const nextItem = getProjectItems(p["Project_ID"])
            .filter((it) => !it["是否完成"] && getItemDeadline(it))
            .sort((a, b) => getItemDeadline(a).localeCompare(getItemDeadline(b)))[0];
          return `
            <div class="tl-mobile-card ${urg.urgent ? "urgent" : ""}" data-open-drawer="${esc(p["Project_ID"])}" style="border-left-color:${urg.urgent ? "var(--st-alert)" : esc(st["色標"])};">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <strong style="font-size:13.5px;font-weight:500;">${esc(p["案件名稱"])}</strong>
                ${urg.label ? `<span class="pay-tag num" style="border-color:var(--st-alert);color:var(--st-alert);">${esc(urg.label)}</span>` : `<span class="status-tag"><span class="dot-6" style="background:${esc(st["色標"])};"></span>${esc(st["進度名稱"])}</span>`}
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:11.5px;color:var(--ink-secondary);">
                <span class="num">${esc(r.start ? `${r.start} → ${r.end}` : `交期 ${r.end}`)}</span>
                <span class="num">${fmtMoney(p["實際對外報價"], true)}</span>
              </div>
              ${nextItem ? `<div style="margin-top:4px;font-size:11px;color:var(--st-progress);" class="num">細項交期：${esc(nextItem["細項名稱"])}（${esc(getItemDeadline(nextItem))}）</div>` : ""}
            </div>
          `;
        })
        .join("")
    : `<div class="empty-state" style="padding:24px;background:var(--bg-surface);border:1px solid var(--border);border-radius:var(--radius);">目前無排期案件</div>`;

  const unschedHtml = unscheduled.length
    ? `<div class="cal-unscheduled">
         <div style="font-size:12px;font-weight:500;color:var(--ink-secondary);">尚未設定任何日期案件（${unscheduled.length} 件）</div>
         <div class="cal-unscheduled-list">
           ${unscheduled
             .map((p) => {
               const st = getStatusObj(p["案件進度"]);
               return `<button class="pill-btn" type="button" data-open-drawer="${esc(p["Project_ID"])}"><span class="dot-6" style="background:${esc(st["色標"])};"></span><span>${esc(p["案件名稱"])}</span></button>`;
             })
             .join("")}
         </div>
       </div>`
    : "";

  wrap.innerHTML = `
    <div class="tl-toolbar">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
        <div class="segmented" role="group" aria-label="時間表尺度">
          <button class="${state.tlScale === "week" ? "active" : ""}" type="button" data-tl-scale="week">週尺度</button>
          <button class="${state.tlScale === "month" ? "active" : ""}" type="button" data-tl-scale="month">月尺度</button>
          <button class="${state.tlScale === "year" ? "active" : ""}" type="button" data-tl-scale="year">年尺度</button>
        </div>
        <button class="btn btn-sm" type="button" id="tlJumpTodayBtn">定位今日</button>
        <button class="pill-btn ${state.showHistoryOnSchedule ? "active" : ""}" type="button" data-toggle-history-sched="1">含歷史歸檔</button>
      </div>
      <span class="num" style="font-size:12px;color:var(--ink-secondary);">已排期 ${scheduled.length} 件 · 未排期 ${unscheduled.length} 件</span>
    </div>
    <div id="tlGanttWrap" class="tl-gantt-wrap">
      <div class="tl-gantt-inner" style="width:${230 + axisWidth}px;">
        <div class="tl-header-row">
          <div class="tl-sticky-col">案件名稱 / 交期</div>
          <div class="tl-axis-track" style="width:${axisWidth}px;">
            ${ticksHtml}
            <div class="tl-today-line" style="left:${todayOffsetPx}px;"></div>
            <div class="tl-today-badge" style="left:${todayOffsetPx}px;">今日</div>
          </div>
        </div>
        ${ganttRowsHtml}
      </div>
    </div>
    <div class="tl-mobile-list">${mobileCardsHtml}</div>
    ${unschedHtml}
  `;

  const gw = $("tlGanttWrap");
  if (gw && gw.dataset.scrolledOnce !== "1") {
    gw.dataset.scrolledOnce = "1";
    gw.scrollLeft = Math.max(0, todayOffsetPx - 220);
  }
}

function renderPricingTable() {
  const kw = state.searchQuery.trim();
  const kwLower = kw.toLowerCase();
  const pMap = new Map(state.projects.map((p) => [p["Project_ID"], p]));

  const filtered = state.items.filter((it) => {
    if (!kwLower) return true;
    const p = pMap.get(it["Project_ID"]);
    return [it["細項名稱"], it["所屬分區"], it["規格與備註"], p ? p["案件名稱"] : ""]
      .join(" ")
      .toLowerCase()
      .includes(kwLower);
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
              <td style="font-weight:500;">${highlightText(it["細項名稱"], kw)}</td>
              <td>${highlightText(p ? p["案件名稱"] : "", kw)}</td>
              <td style="color:var(--ink-secondary);">${highlightText(it["所屬分區"] || "—", kw)}</td>
              <td class="num" style="text-align:right;">${cost ? fmtMoney(cost) : "—"}</td>
              <td style="color:var(--ink-secondary);">${highlightText(it["規格與備註"] || "—", kw)}</td>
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

    setSyncStatus("syncing", "雲端同步中...");
    try {
      const payload = { Project_ID: pid };
      payload[field] = nextVal;
      const res = await apiPost("updateProject", payload);
      const idx = state.projects.findIndex((p) => p["Project_ID"] === pid);
      if (idx !== -1 && res.data) state.projects[idx] = res.data;
      state.lastSyncedAt = new Date().toTimeString().slice(0, 5);
      setSyncStatus("synced", `已同步 ${state.lastSyncedAt}`);
      renderAll();
    } catch (err) {
      proj[field] = origVal;
      setSyncStatus("error", "同步失敗");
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

  $("drawerCalHint").textContent = formDate ? `交期 ${formDate}` : "尚未設定交期";

  const wrap = $("drawerCalActionWrap");
  if (dateChanged) {
    wrap.innerHTML = `
      <button id="syncCalBtn" class="btn btn-primary btn-sm" type="button">更新日曆</button>
      <button id="cancelCalBtn" class="btn btn-danger btn-sm" type="button">取消同步</button>
    `;
  } else if (isCalOn) {
    wrap.innerHTML = `
      <button id="cancelCalBtn" class="btn btn-sm cal-action-btn synced" type="button">
        <span class="dot-6" style="background:var(--st-done);"></span>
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
  $("drawerPayBadge").innerHTML = `<span class="dot-6" style="background:${pay.dot};"></span><span>${esc(pay.label)}</span>`;
  if ($("drawerUrgentBtn")) {
    const urgActive = isProjectUrgent(p);
    $("drawerUrgentBtn").classList.toggle("active", urgActive);
    $("drawerUrgentBtn").innerHTML = urgActive ? `${svgIcon("zap", "ico")}<span>急件</span>` : `<span>普件</span>`;
    $("drawerUrgentBtn").title = urgActive ? "點擊切回普件" : "點擊切換為急件";
  }
  const dSub = $("drawerClientSubtitle");
  if (dSub) {
    const cMain = (p["公司抬頭"] || p["窗口名稱"] || "").trim();
    const cSub = p["公司抬頭"] && p["窗口名稱"] && p["公司抬頭"] !== p["窗口名稱"] ? p["窗口名稱"] : "";
    if (cMain) {
      dSub.style.display = "flex";
      dSub.innerHTML = `<span style="font-size:14px;font-weight:400;letter-spacing:0.02em;line-height:1.4;color:var(--ink-primary);">${esc(cMain)}</span>${cSub ? `<span style="font-size:12px;color:#71717A;">· ${esc(cSub)}</span>` : ""}`;
    } else {
      dSub.style.display = "none";
      dSub.innerHTML = "";
    }
  }

  $("dName").value = p["案件名稱"] || "";
  $("dContact").value = p["窗口名稱"] || "";
  $("dCompany").value = p["公司抬頭"] || "";
  if (!state.statuses.length) populateSelects();
  $("dStatus").value = p["案件進度"] || "";
  $("dEstSum").value = p["細項估價加總"] !== "" ? p["細項估價加總"] : "";
  $("dQuote").value = p["實際對外報價"] !== "" ? p["實際對外報價"] : "";
  $("dPaid").value = p["已收款項"] !== "" ? p["已收款項"] : "";
  $("dActualCost").value = p["實支成本"] !== "" && p["實支成本"] !== undefined ? p["實支成本"] : "";
  $("dStartDate").value = p["接案日期"] || "";
  $("dDeadline").value = p["預計死線"] || "";
  $("dCloseDate").value = p["結案日期"] || "";
  $("dDriveUrl").value = p["專案雲端資料夾連結"] || "";
  const hasPrint = !!(p["我方印刷"] === true || String(p["我方印刷"] || "").toUpperCase() === "TRUE" || num(p["印刷金額"]) > 0 || p["印刷日"]);
  if ($("dPrintByUs")) $("dPrintByUs").checked = hasPrint;
  if ($("dPrintPanel")) $("dPrintPanel").style.display = hasPrint ? "block" : "none";
  if ($("dPrintCost")) $("dPrintCost").value = p["印刷金額"] !== "" && p["印刷金額"] !== undefined && num(p["印刷金額"]) > 0 ? p["印刷金額"] : "";
  if ($("dPrintDate")) $("dPrintDate").value = p["印刷日"] || "";
  if ($("dPrintSpec")) $("dPrintSpec").value = p["印刷規格備註"] || "";
  $("dNotes").value = stripProjectUrgentTag(p["客戶討論備註"]);
  $("dInvoiceLog").value = p["請款單紀錄"] || "";
  updateDriveOpenLink();

  const est = num(p["細項估價加總"]);
  const quote = num(p["實際對外報價"]);
  const actualCost = getProjectActualCost(p);
  const netProfit = quote - actualCost;
  const marginPct = quote > 0 ? Math.round((netProfit / quote) * 100) : 0;
  const overAmt = quote > 0 && actualCost > quote ? actualCost - quote : 0;

  let profitCol = "var(--st-done)";
  if (netProfit < 0) profitCol = "var(--st-alert)";
  else if (quote > 0 && marginPct < 40) profitCol = "var(--st-pending)";

  const cs = $("drawerCompareStrip");
  cs.className = `compare-strip ${overAmt > 0 || netProfit < 0 ? "overbudget" : ""}`;
  cs.innerHTML = `
    <div class="compare-cell"><small>細項估價 (參考)</small><strong class="num">${fmtMoney(est)}</strong></div>
    <div class="compare-cell"><small>對外報價</small><strong class="num">${fmtMoney(quote)}</strong></div>
    <div class="compare-cell"><small>實際支出 (含代印)</small><strong class="num">${fmtMoney(actualCost)}</strong></div>
    <div class="compare-cell">
      <small>淨毛利 / 毛利率</small>
      <strong class="num" style="color:${profitCol};">
        ${fmtMoney(netProfit)} · ${quote > 0 ? `${marginPct}%` : "—"}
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
  const w = 266;
  const h = 296;
  const safeBottom = window.innerWidth < 768 ? 74 : 10;
  let left = rect.left;
  let top = rect.bottom + 6;
  if (left + w > window.innerWidth - 10) left = window.innerWidth - w - 10;
  if (left < 10) left = 10;
  if (top + h > window.innerHeight - safeBottom) top = Math.max(10, rect.top - h - 6);
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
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

// ==================== 2. 業績財報 ====================

function getReportProjects() {
  return state.projects.filter((p) => {
    const y = getProjectYear(p) || "未填";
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
  const years = Array.from(new Set(state.projects.map((p) => getProjectYear(p) || "未填"))).sort().reverse();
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
  const totalCost = list.reduce((a, p) => a + getProjectActualCost(p), 0);
  const totalProfit = totalQ - totalCost;
  const overallMargin = totalQ > 0 ? Math.round((totalProfit / totalQ) * 100) : 0;
  const paidRate = totalQ > 0 ? Math.round((totalP / totalQ) * 100) : 0;

  let marginCol = "var(--st-done)";
  if (totalProfit < 0) marginCol = "var(--st-alert)";
  else if (totalQ > 0 && overallMargin < 40) marginCol = "var(--st-pending)";

  $("reportSummaryStrip").innerHTML = `
    <div class="rep-metric"><small>成交業績</small><strong class="num">${fmtMoney(totalQ)}</strong><span class="rep-metric-sub num">${list.length} 件</span></div>
    <div class="rep-metric"><small>已實收</small><strong class="num">${fmtMoney(totalP)}</strong><span class="rep-metric-sub num">收款率 ${paidRate}%</span></div>
    <div class="rep-metric"><small>未收餘額</small><strong class="num">${fmtMoney(totalU)}</strong><span class="rep-metric-sub num">${list.filter((p) => computePayInfo(p).balance > 0).length} 件待收</span></div>
    <div class="rep-metric"><small>總實支成本</small><strong class="num">${fmtMoney(totalCost)}</strong><span class="rep-metric-sub">代印 / 外包實支</span></div>
    <div class="rep-metric"><small>累積淨毛利</small><strong class="num" style="color:${marginCol};">${fmtMoney(totalProfit)}</strong><span class="rep-metric-sub">報價扣除實支</span></div>
    <div class="rep-metric"><small>整體毛利率</small><strong class="num" style="color:${marginCol};">${totalQ > 0 ? `${overallMargin}%` : "—"}</strong><span class="rep-metric-sub">基準目標 40%+</span></div>
  `;

  const map = new Map();
  list.forEach((p) => {
    const k = p["公司抬頭"] || p["窗口名稱"] || "未分類";
    const cur = map.get(k) || { amt: 0, cost: 0, cnt: 0 };
    cur.amt += num(p["實際對外報價"]);
    cur.cost += getProjectActualCost(p);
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
          const cProfit = info.amt - info.cost;
          const cMargin = info.amt > 0 ? Math.round((cProfit / info.amt) * 100) : 0;
          return `
            <div class="rank-item">
              <div class="rank-top">
                <span>${esc(name)} <span style="color:var(--ink-secondary);" class="num">${info.cnt}件 · 淨毛利 ${fmtMoney(cProfit)} (${info.amt > 0 ? `${cMargin}%` : "—"})</span></span>
                <span class="num">${fmtMoney(info.amt)} · ${share}%</span>
              </div>
              <div class="rank-track"><div class="rank-fill" style="width:${pct}%;"></div></div>
            </div>
          `;
        })
        .join("")
    : `<div class="empty-state">無資料</div>`;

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
  const txtCol = isDark ? "#A8A39B" : "#5E5B55";
  const lineCol = isDark ? "#2E2C28" : "#E2DFD7";
  const barQCol = isDark ? "#423F39" : "#CEC9BE";
  const barPCol = isDark ? "#F2EFE9" : "#2C2A27";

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
          const dMain = p["公司抬頭"] || p["窗口名稱"] || "—";
          const dSub = p["公司抬頭"] && p["窗口名稱"] && p["公司抬頭"] !== p["窗口名稱"] ? p["窗口名稱"] : "";
          return `
            <tr>
              <td class="no-print">
                <input type="checkbox" data-rep-check="${esc(p["Project_ID"])}" ${checked ? "checked" : ""} style="accent-color:var(--ink-primary);" />
              </td>
              <td class="num" style="color:var(--ink-secondary);">${esc(p["接案日期"] || "—")}</td>
              <td style="font-weight:500;cursor:pointer;" data-open-drawer="${esc(p["Project_ID"])}">${esc(p["案件名稱"])}</td>
              <td><span style="font-size:14px;font-weight:400;letter-spacing:0.02em;line-height:1.4;">${esc(dMain)}</span>${dSub ? `<span style="font-size:12px;color:#71717A;margin-left:5px;">${esc(dSub)}</span>` : ""}</td>
              <td><span class="status-tag" style="cursor:default;"><span class="dot-6" style="background:${esc(st["色標"])};"></span>${esc(st["進度名稱"])}</span></td>
              <td><span class="pay-tag ${pay.cls} num"><span class="dot-6" style="background:${pay.dot};"></span>${esc(pay.label)}</span></td>
              <td class="num" style="text-align:right;">${fmtMoney(p["實際對外報價"], true)}</td>
              <td class="num" style="text-align:right;">${fmtMoney(p["已收款項"])}</td>
              <td class="num" style="text-align:right;color:${pay.balance > 0 ? "var(--ink-primary)" : "var(--ink-secondary)"};">${fmtMoney(pay.balance)}</td>
            </tr>
          `;
        })
        .join("")
    : `<tr><td colspan="9" class="empty-state">無符合條件的案件</td></tr>`;
}

function handoffReportToInvoice() {
  const list = getReportProjects();
  let targets = list.filter((p) => state.reportCheckedIds.has(p["Project_ID"]));
  if (!targets.length) targets = list.filter((p) => computePayInfo(p).balance > 0);
  if (!targets.length) return showToast("目前篩選條件中沒有未收款案件", "warning");

  state.invSelectedIds = new Set(targets.map((p) => p["Project_ID"]));
  state.invMergeByProject = targets.length > 1;
  state.invMergeByZone = false;
  state.invDraftRows = null;
  state.invDraftDirty = false;
  state.invPaginate = false;
  state.invPage = 1;

  const first = targets[0];
  const clientObj = state.clients.find((c) => c["窗口名稱"] === first["窗口名稱"]);
  $("invCompany").value = (clientObj && clientObj["公司抬頭"]) || first["公司抬頭"] || first["窗口名稱"] || "";
  $("invDefaultRemark").value = first["公司抬頭"] || (clientObj && clientObj["備註簡稱"]) || first["窗口名稱"] || "";
  $("invDocTitle").value = targets.length === 1 ? first["案件名稱"] : `${$("invCompany").value || "合併"}請款單`;

  switchView("invoices");
  renderInvoiceChecklist();
  renderInvoiceDraftList();
  renderInvoiceCanvas();
  showToast(`已帶入 ${targets.length} 筆案件至請款單套版`, "success");
}

function exportReportCsv() {
  const list = getReportProjects();
  if (!list.length) return showToast("無可匯出案件", "warning");
  const headers = ["接案日期", "代碼", "案件名稱", "窗口", "公司抬頭", "進度", "帳務", "報價", "實收", "餘額", "實支成本", "淨毛利", "毛利率"];
  const rows = list.map((p) => {
    const pay = computePayInfo(p);
    const q = num(p["實際對外報價"]);
    const cost = getProjectActualCost(p);
    const profit = q - cost;
    const margin = q > 0 ? `${Math.round((profit / q) * 100)}%` : "—";
    return [p["接案日期"], p["Project_ID"], p["案件名稱"], p["窗口名稱"], p["公司抬頭"], p["案件進度"], pay.status, q, num(p["已收款項"]), pay.balance, cost, profit, margin]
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
      $("invBgStatus").textContent = `已載入本機記憶底圖（${img.naturalWidth}×${img.naturalHeight}）`;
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
      $("invBgStatus").textContent = `自動載入 ${f}（${img.naturalWidth}×${img.naturalHeight}）`;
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
        if (state.invMergeByZone) {
          const zoneMap = new Map();
          const unzoned = [];
          items.forEach((it) => {
            const z = (it["所屬分區"] || "").trim();
            if (z) {
              if (!zoneMap.has(z)) zoneMap.set(z, []);
              zoneMap.get(z).push(it);
            } else {
              unzoned.push(it);
            }
          });
          zoneMap.forEach((zItems, zName) => {
            const prefix = selected.length > 1 ? `${p["案件名稱"]}｜` : "";
            rows.push({
              name: `${prefix}${zName}（${zItems.length} 項）`,
              qty: "",
              unit: "",
              total: "",
              remark: "",
            });
          });
          if (unzoned.length > 1) {
            const prefix = selected.length > 1 ? `${p["案件名稱"]}｜` : "";
            rows.push({
              name: `${prefix}一般製作物（${unzoned.length} 項）`,
              qty: "",
              unit: "",
              total: "",
              remark: "",
            });
          } else if (unzoned.length === 1) {
            rows.push({ name: unzoned[0]["細項名稱"], qty: "", unit: "", total: "", remark: "" });
          }
        } else {
          items.forEach((it) => {
            rows.push({
              zone: it["所屬分區"] || "",
              name: it["所屬分區"] ? `${it["所屬分區"]}｜${it["細項名稱"]}` : it["細項名稱"],
              qty: "",
              unit: "",
              total: "",
              remark: "",
            });
          });
        }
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
        rows.push({ zone: it["所屬分區"] || "", name: `${p["案件名稱"]}｜${it["細項名稱"]}`, qty, unit, total: line, remark });
      });
      grandTotal += sum > 0 ? sum : due;
    }
  });
  return { rows, grandTotal };
}

function syncQuoteLayoutButtons() {
  document.querySelectorAll("[data-quote-layout]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.quoteLayout === state.quoteLayoutMode);
  });
}

function syncInvoiceDraftFromSelection() {
  const { rows } = buildInvoiceRows();
  state.invDraftRows = rows.map((r) => ({
    zone: r.zone !== undefined ? String(r.zone) : "",
    name: r.name !== undefined ? String(r.name) : "",
    qty: r.qty !== undefined && r.qty !== "" ? r.qty : "",
    unit: r.unit !== undefined && r.unit !== "" ? r.unit : "",
    total: r.total !== undefined && r.total !== "" ? r.total : "",
    remark: r.remark !== undefined ? String(r.remark) : "",
    isCustom: false,
  }));
  state.invDraftDirty = false;
  const distinctZones = new Set(state.invDraftRows.map((r) => r.zone.trim()).filter(Boolean));
  state.quoteLayoutMode = distinctZones.size >= 2 ? "grouped" : "flat";
  syncQuoteLayoutButtons();
}

function getActiveInvoiceData() {
  if (!Array.isArray(state.invDraftRows)) {
    syncInvoiceDraftFromSelection();
  }
  const rows = state.invDraftRows;
  if (state.invMode === "B") {
    const selected = state.projects.filter((p) => state.invSelectedIds.has(p["Project_ID"]));
    const baseTotal = selected.reduce((a, p) => {
      const q = num(p["實際對外報價"]);
      const paid = num(p["已收款項"]);
      return a + (q > paid ? q - paid : q);
    }, 0);
    const extraTotal = rows.reduce((a, r) => a + (r.total !== "" && r.total !== undefined ? num(r.total) : 0), 0);
    return { rows, grandTotal: baseTotal + extraTotal };
  }
  const grandTotal = rows.reduce((a, r) => a + num(r.total), 0);
  return { rows, grandTotal };
}

function renderInvoiceDraftList() {
  const box = $("invDraftList");
  if (!box) return;
  if (!Array.isArray(state.invDraftRows)) {
    syncInvoiceDraftFromSelection();
  }
  const rows = state.invDraftRows;
  if (!rows.length) {
    box.innerHTML = `<div class="empty-state" style="padding:14px;font-size:12px;">勾選案件或點擊下方新增臨時列</div>`;
    return;
  }
  const isModeB = state.invMode === "B";
  box.innerHTML = rows
    .map((r, idx) => {
      const metaHtml = isModeB
        ? `<div class="inv-draft-meta mode-b">
             <input class="input num" type="number" step="any" data-inv-draft="total" data-idx="${idx}" value="${esc(r.total)}" placeholder="加計金額" title="選填：加計額外費用" />
             <input class="input" type="text" data-inv-draft="remark" data-idx="${idx}" value="${esc(r.remark)}" placeholder="備註（選填）" />
           </div>`
        : `<div class="inv-draft-meta">
             <input class="input num" type="number" step="any" data-inv-draft="qty" data-idx="${idx}" value="${esc(r.qty)}" placeholder="數量" title="數量" />
             <input class="input num" type="number" step="any" data-inv-draft="unit" data-idx="${idx}" value="${esc(r.unit)}" placeholder="單價" title="單價" />
             <input class="input num" type="number" step="any" data-inv-draft="total" data-idx="${idx}" value="${esc(r.total)}" placeholder="總價" title="總價" />
             <input class="input" type="text" data-inv-draft="remark" data-idx="${idx}" value="${esc(r.remark)}" placeholder="備註" title="備註" />
           </div>`;
      return `
        <div class="inv-draft-row">
          <div class="inv-draft-top">
            <input class="input inv-draft-zone-input" type="text" data-inv-draft="zone" data-idx="${idx}" value="${esc(r.zone || "")}" placeholder="分區" title="所屬分區（僅本次有效）" />
            <input class="input" type="text" data-inv-draft="name" data-idx="${idx}" value="${esc(r.name)}" placeholder="品項名稱" />
            <div class="inv-draft-actions">
              <button class="btn btn-ghost btn-icon" type="button" data-inv-move="-1" data-idx="${idx}" title="上移" ${idx === 0 ? "disabled" : ""}>${svgIcon("chevron-up")}</button>
              <button class="btn btn-ghost btn-icon" type="button" data-inv-move="1" data-idx="${idx}" title="下移" ${idx === rows.length - 1 ? "disabled" : ""}>${svgIcon("chevron-down")}</button>
              <button class="btn btn-ghost btn-icon" type="button" data-inv-del="${idx}" title="移除此列">${svgIcon("x")}</button>
            </div>
          </div>
          ${metaHtml}
        </div>
      `;
    })
    .join("");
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
              <input type="checkbox" data-inv-check="${esc(pid)}" ${checked ? "checked" : ""} style="margin-top:2px;accent-color:var(--ink-primary);" />
              <div style="flex:1;min-width:0;font-size:12px;">
                <div style="font-weight:500;">${esc(p["案件名稱"])}</div>
                <div style="color:var(--ink-secondary);display:flex;justify-content:space-between;">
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
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#d4d4d8";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(44, 44, w - 88, h - 88);

  ctx.fillStyle = "#09090b";
  ctx.textAlign = "right";
  ctx.font = '500 26px "Noto Sans TC", "Inter", "Microsoft JhengHei", sans-serif';
  ctx.fillText("宅在家 × 企劃設計", w - 92, 114);
  ctx.fillStyle = "#71717a";
  ctx.font = '400 13px "Inter", "Noto Sans TC", sans-serif';
  ctx.fillText("MARCOM & DESIGN  ·  請款單", w - 92, 140);

  const c = state.invCalib;
  const sx = (c.tableX / 100) * w;
  const ex = w - 92;
  const sy = (c.tableY / 100) * h;
  const rh = (c.rowH / 100) * h;

  ctx.fillStyle = "#52525b";
  ctx.font = '500 17px "Noto Sans TC", "Inter", "Microsoft JhengHei", sans-serif';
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

  ctx.strokeStyle = "#09090b";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(sx, sy - rh * 0.45);
  ctx.lineTo(ex, sy - rh * 0.45);
  ctx.stroke();

  ctx.strokeStyle = "#e4e4e7";
  ctx.lineWidth = 1;
  for (let i = 0; i < 8; i++) {
    const y = sy + i * rh + rh * 0.28;
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(ex, y);
    ctx.stroke();
  }

  ctx.fillStyle = "#52525b";
  ctx.font = '500 19px "Noto Sans TC", "Inter", "Microsoft JhengHei", sans-serif';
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

  const { rows, grandTotal } = getActiveInvoiceData();
  const totalPages = Math.max(1, Math.ceil(rows.length / 8));
  if (state.invPage > totalPages) state.invPage = totalPages;

  const pill = $("invRowCountPill");
  const banner = $("invLimitBanner");
  const pager = $("invPaginationBar");

  if (rows.length > 8) {
    const canZoneMerge =
      state.invMode === "B" &&
      !state.invMergeByZone &&
      state.projects
        .filter((p) => state.invSelectedIds.has(p["Project_ID"]))
        .some((p) => getProjectItems(p["Project_ID"]).some((it) => (it["所屬分區"] || "").trim()));
    pill.innerHTML = `<span class="dot-6" style="background:var(--st-pending);"></span><span>${rows.length} / 8 超限</span>`;
    banner.style.display = "block";
    banner.innerHTML = `
      <div style="margin-bottom:6px;">目前 ${rows.length} 列，超過 8 列上限</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        ${state.invMode === "A" && !state.invMergeByProject ? `<button id="invAutoMergeBtn" class="btn btn-primary btn-sm" type="button">合併同專案</button>` : ""}
        ${canZoneMerge ? `<button id="invMergeZoneBtn" class="btn btn-primary btn-sm" type="button">依分區合併</button>` : ""}
        <button id="invSplitPagesBtn" class="btn btn-sm" type="button">${state.invPaginate ? `分頁中 (${totalPages}頁)` : `拆分為 ${totalPages} 頁`}</button>
      </div>
    `;
  } else {
    pill.innerHTML = `<span class="dot-6" style="background:var(--st-done);"></span><span>${rows.length} / 8${state.invMode === "B" && state.invMergeByZone ? " · 分區合併" : ""}</span>`;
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
  const fontStack =
    c.fontFamily === "serif"
      ? '"Noto Serif TC", "PMingLiU", "新細明體", serif'
      : '"Noto Sans TC", "Inter", "Microsoft JhengHei", sans-serif';
  ctx.fillStyle = c.textColor || "#1C1C1E";
  ctx.textBaseline = "alphabetic";

  const title = ($("invDocTitle").value || "").trim();
  if (title) {
    ctx.font = `${c.titleWeight || "400"} ${Math.round(num(c.titleSz) * sf)}px ${fontStack}`;
    ctx.textAlign = "left";
    ctx.fillText(title, (c.titleX / 100) * w, (c.titleY / 100) * h);
  }

  const sx = (c.tableX / 100) * w;
  const sy = (c.tableY / 100) * h;
  const rh = (c.rowH / 100) * h;

  // 固定繪製 8 列水平細線（每個明細下方與最末列下方，間距可微調）
  if (c.showGridLines !== false) {
    const lx1 = (num(c.lineStartX) / 100) * w;
    const lx2 = (num(c.lineEndX) / 100) * w;
    const offsetPx = num(c.lineOffsetY !== undefined ? c.lineOffsetY : 16) * sf;
    ctx.save();
    ctx.strokeStyle = c.lineColor || "#D4D4D8";
    ctx.lineWidth = Math.max(0.5, num(c.lineWidth) || 1) * sf;
    for (let i = 0; i < 8; i++) {
      const ly = sy + i * rh + offsetPx;
      ctx.beginPath();
      ctx.moveTo(lx1, ly);
      ctx.lineTo(lx2, ly);
      ctx.stroke();
    }
    ctx.restore();
  }

  const fPx = Math.round(num(c.fontSz) * sf);
  ctx.font = `${c.bodyWeight || "400"} ${fPx}px ${fontStack}`;
  visible.forEach((r, idx) => {
    const y = sy + idx * rh;
    ctx.textAlign = c.tableAlign || "left";
    ctx.fillText(String(r.name || ""), sx, y);
    if (state.invMode === "A") {
      ctx.textAlign = c.qtyAlign || "center";
      if (r.qty !== "") ctx.fillText(String(r.qty), (c.qtyX / 100) * w, y);
      ctx.textAlign = c.unitAlign || "right";
      if (r.unit !== "") ctx.fillText(fmtPlain(r.unit), (c.unitX / 100) * w, y);
      ctx.textAlign = c.totalAlign || "right";
      if (r.total !== "") ctx.fillText(fmtPlain(r.total), (c.totalX / 100) * w, y);
      ctx.textAlign = c.remarkAlign || "center";
      if (r.remark) ctx.fillText(String(r.remark), (c.remarkX / 100) * w, y);
    }
  });

  const ovRaw = $("invTotalOverride") ? $("invTotalOverride").value.trim() : "";
  const sumVal =
    ovRaw !== ""
      ? num(ovRaw)
      : rows.length > 8 && state.invPaginate && state.invPage < totalPages
        ? visible.reduce((a, r) => a + num(r.total), 0)
        : grandTotal;

  ctx.font = `${c.sumWeight || "500"} ${Math.round(num(c.sumSz || 34) * sf)}px ${fontStack}`;
  ctx.textAlign = "right";
  const sumPrefix = c.showSumPrefix !== false ? (c.sumPrefixText !== undefined ? c.sumPrefixText : "合計： ") : "";
  ctx.fillText(sumPrefix + fmtPlain(sumVal), (c.sumX / 100) * w, (c.sumY / 100) * h);

  ctx.font = `${c.footWeight || "400"} ${Math.round(num(c.footSz || 20) * sf)}px ${fontStack}`;
  ctx.textAlign = "left";
  const comp = ($("invCompany").value || "").trim();
  const rawDate = $("invDate").value || todayYMD();
  const roc = toROCDate(rawDate);
  if ($("invRocPreview")) $("invRocPreview").textContent = toROCDateLong(rawDate) || "—";
  if (comp) ctx.fillText(comp, (c.companyX / 100) * w, (c.companyY / 100) * h);
  if (roc) ctx.fillText(roc, (c.dateX / 100) * w, (c.dateY / 100) * h);

  renderCalibPins();
}

function syncCalibPanelInputs() {
  const c = state.invCalib;
  document.querySelectorAll("[data-calib]").forEach((el) => {
    const k = el.dataset.calib;
    if (el.type === "checkbox") el.checked = c[k] !== false;
    else if (c[k] !== undefined) el.value = c[k];
  });
}

function exportCalibJson() {
  const payload = {
    app: "MARCOM & DESIGN 請款單版面設定",
    exportedAt: new Date().toISOString(),
    layout: state.invCalib,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `請款單版面設定_${todayYMD().replace(/-/g, "")}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast("已匯出請款單版面設定 JSON", "success");
}

function importCalibJson(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || "{}"));
      const layout = parsed.layout || parsed;
      if (!layout || layout.tableX === undefined || layout.tableY === undefined) {
        return showToast("設定檔格式不符", "error");
      }
      state.invCalib = { ...DEFAULT_CALIB, ...layout };
      saveCalib();
      syncCalibPanelInputs();
      renderInvoiceCanvas();
      showToast("已匯入並套用版面設定", "success");
    } catch (err) {
      showToast("無法解析 JSON：" + err.message, "error");
    }
  };
  reader.readAsText(file, "utf-8");
}

function renderCalibPins() {
  const ov = $("calibOverlay");
  ov.classList.toggle("active", state.invCalibMode);
  $("calibControlsPanel").style.display = state.invCalibMode ? "block" : "none";
  if (!state.invCalibMode) {
    ov.innerHTML = "";
    return;
  }
  syncCalibPanelInputs();
  const c = state.invCalib;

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
  const { rows } = getActiveInvoiceData();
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

// ==================== 3B. A4 正式報價單輸出模組 ====================

const DEFAULT_QUOTE_TERMS = [
  "1. 本報價含 2 次版面微調，逾次或變更原始設計方向將依修改幅度另行報價；交期自確認風格與素材齊全後起算。",
  "2. 確認製作請簽章回傳並支付 50% 訂金，餘款於完稿交付或發包印刷前結清。",
  "3. 合版印刷色差 ±10% 屬正常範圍；款項未全額結清前，所有提案與完稿著作財產權歸屬本工作室。",
  "4. 本報價單自開立日起 14 日內有效，逾期請重新確認單價與檔期。",
].join("\n");

function syncStudioProfileInputs() {
  const sp = state.studioProfile;
  document.querySelectorAll("[data-studio-field]").forEach((el) => {
    const f = el.dataset.studioField;
    if (el.type === "checkbox") el.checked = !!sp[f];
    else el.value = sp[f] !== undefined ? sp[f] : "";
  });
}

function getStudioContactParts() {
  const sp = state.studioProfile;
  return [
    sp.contactPerson ? `聯絡人：${sp.contactPerson}` : "",
    sp.phone ? `電話：${sp.phone}` : "",
    sp.email ? `Email：${sp.email}` : "",
  ].filter(Boolean);
}

function getStudioBankSummary() {
  const sp = state.studioProfile;
  if (!sp.showBank) return null;
  if (!sp.bankName && !sp.accountName && !sp.accountNo) return null;
  return {
    bankName: sp.bankName || "",
    accountName: sp.accountName || "",
    accountNo: sp.accountNo || "",
  };
}

function switchDocCenterTab(mode) {
  state.docMode = mode === "quote" ? "quote" : "invoice";
  const isQuote = state.docMode === "quote";
  $("docTabInvoice").classList.toggle("active", !isQuote);
  $("docTabQuote").classList.toggle("active", isQuote);

  $("invModeGroup").style.display = isQuote ? "none" : "block";
  $("invBgGroup").style.display = isQuote ? "none" : "block";
  $("invOnlyControls").style.display = isQuote ? "none" : "block";
  $("invoiceStageWrap").style.display = isQuote ? "none" : "block";
  $("calibControlsPanel").style.display = !isQuote && state.invCalibMode ? "block" : "none";

  $("quoteOnlyControls").style.display = isQuote ? "block" : "none";
  $("quoteStageWrap").style.display = isQuote ? "block" : "none";

  renderDocumentPreview();
}

function renderDocumentPreview() {
  if (state.docMode === "quote") renderQuoteA4Sheet();
  else renderInvoiceCanvas();
}

function formatDocDate(ymd) {
  if (!ymd) return "—";
  if (state.quoteDateFmt === "ROC") {
    return toROCDateLong(ymd) || ymd;
  }
  return ymd;
}

function computeQuoteTotals() {
  const { rows, grandTotal: fallbackTotal } = getActiveInvoiceData();
  const rowSum = rows.reduce((a, r) => a + num(r.total), 0);
  const subTotal = rowSum > 0 ? rowSum : fallbackTotal;
  const taxAmt = state.quoteTaxIncl ? Math.round(subTotal * 0.05) : 0;
  const total = subTotal + taxAmt;
  return { rows, subTotal, taxAmt, total };
}

function groupQuoteRowsByZone(rows) {
  const zoneMap = new Map();
  const unzoned = [];
  rows.forEach((r) => {
    const z = (r.zone || "").trim();
    if (z) {
      if (!zoneMap.has(z)) zoneMap.set(z, []);
      zoneMap.get(z).push(r);
    } else {
      unzoned.push(r);
    }
  });
  const groups = [];
  zoneMap.forEach((items, zoneName) => {
    groups.push({
      zoneName,
      items,
      subtotal: items.reduce((a, x) => a + num(x.total), 0),
    });
  });
  if (unzoned.length) {
    groups.push({
      zoneName: "通用 / 其他項目",
      items: unzoned,
      subtotal: unzoned.reduce((a, x) => a + num(x.total), 0),
    });
  }
  return groups;
}

function renderQuoteA4Sheet() {
  const sheet = $("quoteA4Sheet");
  if (!sheet) return;
  const { rows, subTotal, taxAmt, total } = computeQuoteTotals();
  if ($("quoteTotalHint")) $("quoteTotalHint").textContent = `NT$ ${fmtPlain(total)}`;

  const logoSrc = getActiveLogoSrc();
  const logoHtml = `<img src="${esc(logoSrc)}" alt="宅在家 × 企劃設計" style="object-fit:contain;" />`;

  const title = ($("invDocTitle").value || "設計企劃專案").trim();
  const company = ($("invCompany").value || "—").trim();
  const contact = ($("quoteContact").value || "—").trim();
  const phone = ($("quoteClientPhone").value || "—").trim();
  const qDate = formatDocDate($("invDate").value || todayYMD());
  const validDate = formatDocDate($("quoteValidUntil").value || addDaysYMD(todayYMD(), 14));
  const studioName = (state.studioProfile.studioName || DEFAULT_STUDIO_PROFILE.studioName).trim();
  const studioParts = getStudioContactParts();
  const bankObj = getStudioBankSummary();
  const terms = ($("quoteTerms").value || DEFAULT_QUOTE_TERMS).trim();

  const bankHtml = bankObj
    ? `<div class="qa4-bank-box">
         <div style="font-weight:500;color:#09090b;margin-bottom:2px;">匯款帳號資訊</div>
         <div>${[
           bankObj.bankName ? `銀行：${esc(bankObj.bankName)}` : "",
           bankObj.accountName ? `戶名：${esc(bankObj.accountName)}` : "",
         ].filter(Boolean).join(" ｜ ")}</div>
         ${bankObj.accountNo ? `<div class="num" style="font-weight:500;color:#09090b;">帳號：${esc(bankObj.accountNo)}</div>` : ""}
       </div>`
    : "";

  const renderItemTr = (r, i) => {
    const qtyStr = r.qty !== "" && r.qty !== undefined ? String(r.qty) : "1";
    const unitVal = r.unit !== "" && r.unit !== undefined ? fmtPlain(r.unit) : r.total !== "" ? fmtPlain(r.total) : "—";
    const totVal = r.total !== "" && r.total !== undefined ? fmtPlain(r.total) : "—";
    return `
      <tr>
        <td class="num" style="color:#71717a;width:36px;">${String(i + 1).padStart(2, "0")}</td>
        <td>
          <div style="font-weight:500;">${esc(r.name || "—")}</div>
          ${r.remark ? `<div style="font-size:11px;color:#71717a;margin-top:2px;">${esc(r.remark)}</div>` : ""}
        </td>
        <td class="num" style="text-align:right;width:54px;">${esc(qtyStr)}</td>
        <td class="num" style="text-align:right;width:88px;">${esc(unitVal)}</td>
        <td class="num" style="text-align:right;width:96px;font-weight:500;">${esc(totVal)}</td>
      </tr>
    `;
  };

  let bodyContentHtml = "";
  if (!rows.length) {
    bodyContentHtml = `
      <table class="qa4-table">
        <tbody><tr><td colspan="5" style="text-align:center;color:#71717a;padding:28px 0;">請於左側勾選案件或新增報價明細列</td></tr></tbody>
      </table>
    `;
  } else if (state.quoteLayoutMode === "grouped") {
    const groups = groupQuoteRowsByZone(rows);
    bodyContentHtml = groups
      .map(
        (g) => `
          <div class="qa4-zone-block">
            <div class="qa4-zone-bar">
              <span>${esc(g.zoneName)}</span>
              <span class="num" style="color:#71717a;font-size:11px;">${g.items.length} 項</span>
            </div>
            <table class="qa4-table">
              <thead>
                <tr>
                  <th style="width:36px;">#</th>
                  <th>項目明細與規格說明</th>
                  <th style="text-align:right;width:54px;">數量</th>
                  <th style="text-align:right;width:88px;">單價</th>
                  <th style="text-align:right;width:96px;">小計</th>
                </tr>
              </thead>
              <tbody>${g.items.map((r, i) => renderItemTr(r, i)).join("")}</tbody>
            </table>
            <div class="qa4-zone-sub">
              <span style="color:#52525b;">分區小計</span>
              <span class="num" style="font-weight:600;">NT$ ${fmtPlain(g.subtotal)}</span>
            </div>
          </div>
        `
      )
      .join("");
  } else if (state.quoteLayoutMode === "summary") {
    const groups = groupQuoteRowsByZone(rows);
    bodyContentHtml = `
      <table class="qa4-table">
        <thead>
          <tr>
            <th style="width:36px;">#</th>
            <th>分區項目摘要</th>
            <th style="text-align:right;width:64px;">項數</th>
            <th style="text-align:right;width:120px;">分區金額</th>
          </tr>
        </thead>
        <tbody>
          ${groups
            .map((g, i) => {
              const summaryText = g.items
                .map((it) => it.name)
                .filter(Boolean)
                .slice(0, 6)
                .join("、");
              const more = g.items.length > 6 ? ` 等 ${g.items.length} 項` : "";
              return `
                <tr>
                  <td class="num" style="color:#71717a;width:36px;">${String(i + 1).padStart(2, "0")}</td>
                  <td>
                    <div style="font-weight:500;">${esc(g.zoneName)}</div>
                    <div style="font-size:11px;color:#71717a;margin-top:2px;">${esc(summaryText + more)}</div>
                  </td>
                  <td class="num" style="text-align:right;">${g.items.length}</td>
                  <td class="num" style="text-align:right;font-weight:500;">NT$ ${fmtPlain(g.subtotal)}</td>
                </tr>
              `;
            })
            .join("")}
        </tbody>
      </table>
    `;
  } else {
    bodyContentHtml = `
      <table class="qa4-table">
        <thead>
          <tr>
            <th style="width:36px;">#</th>
            <th>項目明細與規格說明</th>
            <th style="text-align:right;width:54px;">數量</th>
            <th style="text-align:right;width:88px;">單價</th>
            <th style="text-align:right;width:96px;">小計</th>
          </tr>
        </thead>
        <tbody>${rows.map((r, i) => renderItemTr(r, i)).join("")}</tbody>
      </table>
    `;
  }

  sheet.innerHTML = `
    <table class="qa4-print-table">
      <thead class="qa4-print-running-head">
        <tr>
          <td>
            <div class="qa4-running-bar">
              <span>${esc(studioName)} ｜ 報價單 QUOTATION</span>
              <span class="num">${esc(title)} · ${esc(qDate)}</span>
            </div>
          </td>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <div>
              <div class="qa4-head">
                <div class="qa4-brand">
                  ${logoHtml}
                  <div>
                    <div style="font-size:15px;font-weight:500;letter-spacing:0.04em;">${esc(studioName)}</div>
                    ${studioParts.length ? `<div style="font-size:11px;color:#52525b;margin-top:4px;">${esc(studioParts.join(" ｜ "))}</div>` : ""}
                  </div>
                </div>
                <div class="qa4-title-wrap">
                  <div class="qa4-title">報 價 單</div>
                  <div class="qa4-sub">QUOTATION</div>
                </div>
              </div>

              <div class="qa4-meta-grid">
                <div>
                  <div class="qa4-meta-row"><span class="qa4-meta-lbl">客戶單位</span><strong>${esc(company)}</strong></div>
                  <div class="qa4-meta-row"><span class="qa4-meta-lbl">聯絡窗口</span><span>${esc(contact)}</span></div>
                  <div class="qa4-meta-row"><span class="qa4-meta-lbl">聯絡方式</span><span>${esc(phone)}</span></div>
                </div>
                <div>
                  <div class="qa4-meta-row"><span class="qa4-meta-lbl">專案名稱</span><strong>${esc(title)}</strong></div>
                  <div class="qa4-meta-row"><span class="qa4-meta-lbl">報價日期</span><span class="num">${esc(qDate)}</span></div>
                  <div class="qa4-meta-row"><span class="qa4-meta-lbl">有效期限</span><span class="num">${esc(validDate)}</span></div>
                </div>
              </div>

              ${bodyContentHtml}

              <div class="qa4-totals">
                <div class="qa4-total-row">
                  <span style="color:#71717a;">未稅小計</span>
                  <span class="num">NT$ ${fmtPlain(subTotal)}</span>
                </div>
                ${
                  state.quoteTaxIncl
                    ? `<div class="qa4-total-row">
                         <span style="color:#71717a;">營業稅 (5%)</span>
                         <span class="num">NT$ ${fmtPlain(taxAmt)}</span>
                       </div>`
                    : `<div class="qa4-total-row">
                         <span style="color:#71717a;">稅別</span>
                         <span>未稅報價</span>
                       </div>`
                }
                <div class="qa4-total-row grand">
                  <span>${state.quoteTaxIncl ? "含稅總計" : "報價總計"}</span>
                  <span class="num">NT$ ${fmtPlain(total)}</span>
                </div>
              </div>
            </div>

            <div class="qa4-foot">
              <div>
                <div style="font-weight:500;color:#09090b;margin-bottom:5px;">報價說明與條款</div>
                <div class="qa4-terms">${esc(terms)}</div>
                ${bankHtml}
              </div>
              <div class="qa4-sign-box">
                <div style="font-weight:500;color:#09090b;">客戶確認簽章</div>
                <div style="border-top:1px solid #d4d4d8;padding-top:5px;font-size:10.5px;color:#71717a;">
                  簽名 / 日期
                </div>
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  `;
}

function drawCanvasARLogo(ctx, x, y, size) {
  const s = size / 28;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = "#09090b";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(1.5, 1.5, 25, 25);
  ctx.beginPath();
  ctx.moveTo(5.2, 20.5);
  ctx.lineTo(9.4, 7.5);
  ctx.lineTo(13.6, 20.5);
  ctx.moveTo(6.8, 16);
  ctx.lineTo(12, 16);
  ctx.moveTo(16.2, 20.5);
  ctx.lineTo(16.2, 7.5);
  ctx.lineTo(20.4, 7.5);
  ctx.bezierCurveTo(22.2, 7.5, 23.2, 8.7, 23.2, 10.6);
  ctx.bezierCurveTo(23.2, 12.5, 22.2, 13.7, 20.4, 13.7);
  ctx.lineTo(16.2, 13.7);
  ctx.moveTo(19.6, 13.7);
  ctx.lineTo(23.4, 20.5);
  ctx.stroke();
  ctx.restore();
}

function exportQuotePng() {
  const { rows, subTotal, taxAmt, total } = computeQuoteTotals();
  const canvas = document.createElement("canvas");
  canvas.width = 1240;
  canvas.height = 1754;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  const padX = 84;
  const rightX = w - padX;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  const finishDraw = (logoImg) => {
    if (logoImg) {
      const lh = 56;
      const lw = Math.min(180, (logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight)) * lh);
      ctx.drawImage(logoImg, padX, 82, lw, lh);
      var brandX = padX + lw + 18;
    } else {
      drawCanvasARLogo(ctx, padX, 84, 52);
      var brandX = padX + 70;
    }

    const studioName = (state.studioProfile.studioName || DEFAULT_STUDIO_PROFILE.studioName).trim();
    const studioParts = getStudioContactParts();
    ctx.fillStyle = "#09090b";
    ctx.textAlign = "left";
    ctx.font = '500 22px "Noto Sans TC", sans-serif';
    ctx.fillText(studioName, brandX, 114);
    if (studioParts.length) {
      ctx.fillStyle = "#52525b";
      ctx.font = '400 15px "Noto Sans TC", sans-serif';
      ctx.fillText(studioParts.join(" ｜ "), brandX, 144);
    }

    ctx.textAlign = "right";
    ctx.fillStyle = "#09090b";
    ctx.font = '600 38px "Noto Serif TC", serif';
    ctx.fillText("報 價 單", rightX, 118);
    ctx.fillStyle = "#71717a";
    ctx.font = '400 15px "Inter", sans-serif';
    ctx.fillText("QUOTATION", rightX, 145);

    ctx.strokeStyle = "#09090b";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, 184);
    ctx.lineTo(rightX, 184);
    ctx.stroke();

    const title = ($("invDocTitle").value || "設計企劃專案").trim();
    const company = ($("invCompany").value || "—").trim();
    const contact = ($("quoteContact").value || "—").trim();
    const phone = ($("quoteClientPhone").value || "—").trim();
    const qDate = formatDocDate($("invDate").value || todayYMD());
    const validDate = formatDocDate($("quoteValidUntil").value || addDaysYMD(todayYMD(), 14));

    const drawMeta = (lbl, val, x, y, bold = false) => {
      ctx.textAlign = "left";
      ctx.fillStyle = "#71717a";
      ctx.font = '400 17px "Noto Sans TC", sans-serif';
      ctx.fillText(lbl, x, y);
      ctx.fillStyle = "#09090b";
      ctx.font = `${bold ? "600" : "400"} 19px "Noto Sans TC", sans-serif`;
      ctx.fillText(val, x + 96, y);
    };
    drawMeta("客戶單位", company, padX, 226, true);
    drawMeta("聯絡窗口", contact, padX, 260, false);
    drawMeta("聯絡方式", phone, padX, 294, false);
    drawMeta("專案名稱", title, 660, 226, true);
    drawMeta("報價日期", qDate, 660, 260, false);
    drawMeta("有效期限", validDate, 660, 294, false);

    ctx.strokeStyle = "#e4e4e7";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, 322);
    ctx.lineTo(rightX, 322);
    ctx.stroke();

    let y = 374;
    if (state.quoteLayoutMode === "grouped") {
      const groups = groupQuoteRowsByZone(rows);
      groups.forEach((g) => {
        if (y > h - 420) return;
        ctx.fillStyle = "#f4f4f5";
        ctx.fillRect(padX, y - 26, rightX - padX, 34);
        ctx.strokeStyle = "#e4e4e7";
        ctx.lineWidth = 1;
        ctx.strokeRect(padX, y - 26, rightX - padX, 34);

        ctx.fillStyle = "#09090b";
        ctx.font = '500 17px "Noto Sans TC", sans-serif';
        ctx.textAlign = "left";
        ctx.fillText(g.zoneName, padX + 12, y - 4);
        ctx.textAlign = "right";
        ctx.fillStyle = "#71717a";
        ctx.font = '400 15px "Inter", sans-serif';
        ctx.fillText(`${g.items.length} 項`, rightX - 12, y - 4);

        y += 34;
        g.items.forEach((r, idx) => {
          if (y > h - 380) return;
          ctx.textAlign = "left";
          ctx.fillStyle = "#71717a";
          ctx.font = '400 15px "Inter", monospace';
          ctx.fillText(String(idx + 1).padStart(2, "0"), padX + 12, y);

          ctx.fillStyle = "#09090b";
          ctx.font = '500 17px "Noto Sans TC", sans-serif';
          ctx.fillText(String(r.name || "—").slice(0, 34), padX + 54, y);

          const qtyStr = r.qty !== "" && r.qty !== undefined ? String(r.qty) : "1";
          const unitVal = r.unit !== "" && r.unit !== undefined ? fmtPlain(r.unit) : r.total !== "" ? fmtPlain(r.total) : "—";
          const totVal = r.total !== "" && r.total !== undefined ? fmtPlain(r.total) : "—";
          ctx.textAlign = "right";
          ctx.font = '400 16px "Inter", monospace';
          ctx.fillText(qtyStr, 880, y);
          ctx.fillText(unitVal, 1015, y);
          ctx.font = '500 16px "Inter", monospace';
          ctx.fillText(totVal, rightX - 12, y);

          y += 16;
          ctx.strokeStyle = "#e4e4e7";
          ctx.beginPath();
          ctx.moveTo(padX, y);
          ctx.lineTo(rightX, y);
          ctx.stroke();
          y += 28;
        });

        ctx.fillStyle = "#fafafa";
        ctx.fillRect(padX, y - 22, rightX - padX, 32);
        ctx.fillStyle = "#52525b";
        ctx.font = '400 15px "Noto Sans TC", sans-serif';
        ctx.textAlign = "right";
        ctx.fillText("分區小計", rightX - 150, y);
        ctx.fillStyle = "#09090b";
        ctx.font = '600 17px "Inter", monospace';
        ctx.fillText(`NT$ ${fmtPlain(g.subtotal)}`, rightX - 12, y);
        y += 42;
      });
    } else if (state.quoteLayoutMode === "summary") {
      const groups = groupQuoteRowsByZone(rows);
      ctx.fillStyle = "#fafafa";
      ctx.fillRect(padX, y - 30, rightX - padX, 40);
      ctx.strokeStyle = "#09090b";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padX, y + 10);
      ctx.lineTo(rightX, y + 10);
      ctx.stroke();

      ctx.fillStyle = "#52525b";
      ctx.font = '500 17px "Noto Sans TC", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("#", padX + 10, y - 4);
      ctx.fillText("分區項目摘要", padX + 60, y - 4);
      ctx.textAlign = "right";
      ctx.fillText("項數", 930, y - 4);
      ctx.fillText("分區金額", rightX - 10, y - 4);

      y += 46;
      groups.slice(0, 12).forEach((g, idx) => {
        ctx.textAlign = "left";
        ctx.fillStyle = "#71717a";
        ctx.font = '400 17px "Inter", monospace';
        ctx.fillText(String(idx + 1).padStart(2, "0"), padX + 10, y);

        ctx.fillStyle = "#09090b";
        ctx.font = '500 19px "Noto Sans TC", sans-serif';
        ctx.fillText(String(g.zoneName).slice(0, 32), padX + 60, y);

        ctx.textAlign = "right";
        ctx.font = '400 18px "Inter", monospace';
        ctx.fillText(String(g.items.length), 930, y);
        ctx.font = '500 18px "Inter", monospace';
        ctx.fillText(`NT$ ${fmtPlain(g.subtotal)}`, rightX - 10, y);

        y += 24;
        ctx.textAlign = "left";
        ctx.fillStyle = "#71717a";
        ctx.font = '400 15px "Noto Sans TC", sans-serif';
        const sumText = g.items.map((it) => it.name).filter(Boolean).slice(0, 5).join("、");
        ctx.fillText(sumText.slice(0, 46), padX + 60, y);

        y += 22;
        ctx.strokeStyle = "#e4e4e7";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(rightX, y);
        ctx.stroke();
        y += 34;
      });
    } else {
      ctx.fillStyle = "#fafafa";
      ctx.fillRect(padX, y - 30, rightX - padX, 40);
      ctx.strokeStyle = "#09090b";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(padX, y + 10);
      ctx.lineTo(rightX, y + 10);
      ctx.stroke();

      ctx.fillStyle = "#52525b";
      ctx.font = '500 17px "Noto Sans TC", sans-serif';
      ctx.textAlign = "left";
      ctx.fillText("#", padX + 10, y - 4);
      ctx.fillText("項目明細與規格說明", padX + 60, y - 4);
      ctx.textAlign = "right";
      ctx.fillText("數量", 880, y - 4);
      ctx.fillText("單價", 1015, y - 4);
      ctx.fillText("小計", rightX - 10, y - 4);

      y += 46;
      rows.slice(0, 14).forEach((r, idx) => {
        ctx.textAlign = "left";
        ctx.fillStyle = "#71717a";
        ctx.font = '400 17px "Inter", monospace';
        ctx.fillText(String(idx + 1).padStart(2, "0"), padX + 10, y);

        ctx.fillStyle = "#09090b";
        ctx.font = '500 19px "Noto Sans TC", sans-serif';
        ctx.fillText(String(r.name || "—").slice(0, 32), padX + 60, y);

        const qtyStr = r.qty !== "" && r.qty !== undefined ? String(r.qty) : "1";
        const unitVal = r.unit !== "" && r.unit !== undefined ? fmtPlain(r.unit) : r.total !== "" ? fmtPlain(r.total) : "—";
        const totVal = r.total !== "" && r.total !== undefined ? fmtPlain(r.total) : "—";

        ctx.textAlign = "right";
        ctx.font = '400 18px "Inter", monospace';
        ctx.fillText(qtyStr, 880, y);
        ctx.fillText(unitVal, 1015, y);
        ctx.font = '500 18px "Inter", monospace';
        ctx.fillText(totVal, rightX - 10, y);

        if (r.remark) {
          y += 24;
          ctx.textAlign = "left";
          ctx.fillStyle = "#71717a";
          ctx.font = '400 15px "Noto Sans TC", sans-serif';
          ctx.fillText(String(r.remark).slice(0, 44), padX + 60, y);
        }

        y += 22;
        ctx.strokeStyle = "#e4e4e7";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX, y);
        ctx.lineTo(rightX, y);
        ctx.stroke();
        y += 34;
      });
    }

    const ty = Math.max(y + 18, 1240);
    ctx.strokeStyle = "#09090b";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(790, ty);
    ctx.lineTo(rightX, ty);
    ctx.stroke();

    ctx.font = '400 18px "Noto Sans TC", sans-serif';
    ctx.textAlign = "left";
    ctx.fillStyle = "#71717a";
    ctx.fillText("未稅小計", 790, ty + 34);
    ctx.textAlign = "right";
    ctx.fillStyle = "#09090b";
    ctx.fillText(`NT$ ${fmtPlain(subTotal)}`, rightX - 10, ty + 34);

    ctx.textAlign = "left";
    ctx.fillStyle = "#71717a";
    ctx.fillText(state.quoteTaxIncl ? "營業稅 (5%)" : "稅別", 790, ty + 68);
    ctx.textAlign = "right";
    ctx.fillStyle = "#09090b";
    ctx.fillText(state.quoteTaxIncl ? `NT$ ${fmtPlain(taxAmt)}` : "未稅報價", rightX - 10, ty + 68);

    ctx.strokeStyle = "#e4e4e7";
    ctx.beginPath();
    ctx.moveTo(790, ty + 84);
    ctx.lineTo(rightX, ty + 84);
    ctx.stroke();

    ctx.font = '600 24px "Noto Sans TC", sans-serif';
    ctx.textAlign = "left";
    ctx.fillText(state.quoteTaxIncl ? "含稅總計" : "報價總計", 790, ty + 120);
    ctx.textAlign = "right";
    ctx.fillText(`NT$ ${fmtPlain(total)}`, rightX - 10, ty + 120);

    // 底部條款與回簽
    const fy = h - 300;
    ctx.strokeStyle = "#e4e4e7";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(padX, fy);
    ctx.lineTo(rightX, fy);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#09090b";
    ctx.font = '500 17px "Noto Sans TC", sans-serif';
    ctx.fillText("報價說明與條款", padX, fy + 32);

    ctx.fillStyle = "#52525b";
    ctx.font = '400 14.5px "Noto Sans TC", sans-serif';
    const termsLines = ($("quoteTerms").value || DEFAULT_QUOTE_TERMS).split(/\r?\n/).slice(0, 6);
    let tyCursor = fy + 58;
    termsLines.forEach((line) => {
      ctx.fillText(line, padX, tyCursor);
      tyCursor += 23;
    });

    const bankObj = getStudioBankSummary();
    if (bankObj) {
      const boxTop = tyCursor + 6;
      ctx.fillStyle = "#fafafa";
      ctx.fillRect(padX, boxTop, 680, 68);
      ctx.strokeStyle = "#e4e4e7";
      ctx.lineWidth = 1;
      ctx.strokeRect(padX, boxTop, 680, 68);

      ctx.fillStyle = "#09090b";
      ctx.font = '500 14px "Noto Sans TC", sans-serif';
      const line1 = [
        bankObj.bankName ? `銀行：${bankObj.bankName}` : "",
        bankObj.accountName ? `戶名：${bankObj.accountName}` : "",
      ].filter(Boolean).join(" ｜ ");
      ctx.fillText(`匯款帳號資訊${line1 ? "  ·  " + line1 : ""}`, padX + 12, boxTop + 26);
      if (bankObj.accountNo) {
        ctx.font = '500 15px "Inter", monospace';
        ctx.fillText(`帳號：${bankObj.accountNo}`, padX + 12, boxTop + 50);
      }
    }

    ctx.strokeStyle = "#d4d4d8";
    ctx.strokeRect(820, fy + 26, rightX - 820, 150);
    ctx.fillStyle = "#09090b";
    ctx.font = '500 17px "Noto Sans TC", sans-serif';
    ctx.fillText("客戶確認簽章", 840, fy + 56);
    ctx.strokeStyle = "#d4d4d8";
    ctx.beginPath();
    ctx.moveTo(840, fy + 142);
    ctx.lineTo(rightX - 20, fy + 142);
    ctx.stroke();
    ctx.fillStyle = "#71717a";
    ctx.font = '400 15px "Noto Sans TC", sans-serif';
    ctx.fillText("簽名 / 日期", 840, fy + 166);

    const ymd = ($("invDate").value || todayYMD()).replace(/-/g, "");
    const safeTitle = title.replace(/[\\/:*?"<>|]/g, "_");
    const fileName = `${ymd} 報價單_${safeTitle}.png`;
    const a = document.createElement("a");
    a.download = fileName;
    a.href = canvas.toDataURL("image/png", 1.0);
    a.click();
    showToast(`已匯出 ${fileName}`, "success");
  };

  const logoSrc = getActiveLogoSrc();
  if (logoSrc) {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => finishDraw(img);
    img.onerror = () => finishDraw(null);
    img.src = logoSrc;
  } else {
    finishDraw(null);
  }
}

function printQuoteA4() {
  document.body.classList.add("printing-quote");
  const cleanup = () => document.body.classList.remove("printing-quote");
  window.addEventListener("afterprint", cleanup, { once: true });
  window.print();
  setTimeout(cleanup, 1500);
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
          <td class="num" style="text-align:right;">
            ${
              unpaid > 0
                ? `<span class="pay-tag num"><span class="dot-6" style="background:var(--st-pending);"></span>${fmtMoney(unpaid)}</span>`
                : `<span class="pay-tag"><span class="dot-6" style="background:var(--st-done);"></span>已結清</span>`
            }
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
  closeStatusPopoverFixed();
  const idx = state.projects.findIndex((p) => p["Project_ID"] === pid);
  if (idx === -1) return;
  const prev = state.projects[idx]["案件進度"];
  state.projects[idx]["案件進度"] = nextStatus;
  renderAll();
  setSyncStatus("syncing", "雲端同步中...");
  try {
    const res = await apiPost("updateProject", { Project_ID: pid, 案件進度: nextStatus });
    if (res.data) state.projects[idx] = res.data;
    state.lastSyncedAt = new Date().toTimeString().slice(0, 5);
    setSyncStatus("synced", `已同步 ${state.lastSyncedAt}`);
    renderAll();
    if (res.autoFilledCloseDate) showToast("已結案並補填今日", "success", 2000);
  } catch (err) {
    state.projects[idx]["案件進度"] = prev;
    setSyncStatus("error", "同步失敗");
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
  setSyncStatus("syncing", "雲端同步中...");
  try {
    const res = await apiPost("updateProject", { Project_ID: pid, 預計死線: ymd });
    if (res.data) state.projects[idx] = res.data;
    state.lastSyncedAt = new Date().toTimeString().slice(0, 5);
    setSyncStatus("synced", `已同步 ${state.lastSyncedAt}`);
    renderAll();
  } catch (err) {
    state.projects[idx]["預計死線"] = prev;
    setSyncStatus("error", "同步失敗");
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

async function handleStepItemRev(itemId, delta) {
  const idx = state.items.findIndex((it) => it["Item_ID"] === itemId);
  if (idx === -1) return;
  const it = state.items[idx];
  const prevRev = getItemRev(it);
  const nextRev = Math.max(0, prevRev + delta);
  if (nextRev === prevRev) return;

  const dl = getItemDeadline(it);
  const prevNotes = it["規格與備註"] || "";
  const nextNotes = mergeItemDeadlineToNotes(prevNotes, dl, nextRev);

  it["校稿次數"] = nextRev;
  it["規格與備註"] = nextNotes;
  renderProjectsView();
  if (state.activeProjectId) renderDrawerContent(state.activeProjectId);

  try {
    const res = await apiPost("updateItem", {
      Item_ID: itemId,
      校稿次數: nextRev,
      規格與備註: nextNotes,
      recalcEstimate: false,
    });
    if (res.data) {
      state.items[idx] = {
        ...res.data,
        細項交期: getItemDeadline(res.data) || dl,
        校稿次數: getItemRev(res.data) || nextRev,
      };
    }
  } catch (err) {
    it["校稿次數"] = prevRev;
    it["規格與備註"] = prevNotes;
    renderProjectsView();
    if (state.activeProjectId) renderDrawerContent(state.activeProjectId);
    showToast(err.message, "error");
  }
}

async function handleInlineItemDateSave(itemId, ymd) {
  const idx = state.items.findIndex((it) => it["Item_ID"] === itemId);
  if (idx === -1) return;
  const it = state.items[idx];
  const prevDl = getItemDeadline(it);
  const curRev = getItemRev(it);
  const prevNotes = it["規格與備註"] || "";
  const nextNotes = mergeItemDeadlineToNotes(prevNotes, ymd, curRev);

  it["細項交期"] = ymd;
  it["規格與備註"] = nextNotes;
  renderProjectsView();
  if (state.activeProjectId) renderDrawerContent(state.activeProjectId);

  try {
    const res = await apiPost("updateItem", {
      Item_ID: itemId,
      細項交期: ymd,
      規格與備註: nextNotes,
      recalcEstimate: false,
    });
    if (res.data) {
      state.items[idx] = {
        ...res.data,
        細項交期: getItemDeadline(res.data) || ymd,
        校稿次數: getItemRev(res.data),
      };
    }
    renderAll();
    if (state.activeProjectId) renderDrawerContent(state.activeProjectId);
    showToast(ymd ? `細項交期設為 ${ymd}` : "已清除細項交期", "success", 1800);
  } catch (err) {
    it["細項交期"] = prevDl;
    it["規格與備註"] = prevNotes;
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
    if (checked) {
      const pItems = getProjectItems(it["Project_ID"]);
      const proj = state.projects.find((p) => p["Project_ID"] === it["Project_ID"]);
      const closedSet = new Set(state.statuses.filter((s) => s["自動補填結案日"]).map((s) => s["進度名稱"]));
      if (pItems.length && pItems.every((x) => x["是否完成"]) && proj && !closedSet.has(proj["案件進度"])) {
        showToast("此案細項已全數完成，可於進度欄切換為請款中或已結案", "success", 2800);
      }
    }
  } catch (err) {
    it["是否完成"] = prev;
    renderProjectsView();
    if (state.activeProjectId) renderDrawerContent(state.activeProjectId);
    showToast(err.message, "error");
  }
}

async function handleToggleProjectUrgent(pid) {
  const idx = state.projects.findIndex((x) => x["Project_ID"] === pid);
  if (idx === -1) return;
  const p = state.projects[idx];
  const prevUrg = isProjectUrgent(p);
  const nextUrg = !prevUrg;
  const prevNotes = p["客戶討論備註"] || "";
  const nextNotes = mergeProjectUrgentTag(prevNotes, nextUrg);

  p["急件"] = nextUrg;
  p["客戶討論備註"] = nextNotes;
  renderProjectsView();
  if (state.activeProjectId === pid) renderDrawerContent(pid);

  try {
    const res = await apiPost("updateProject", {
      Project_ID: pid,
      急件: nextUrg,
      客戶討論備註: nextNotes,
    });
    if (res.data) {
      state.projects[idx] = { ...res.data, 急件: isProjectUrgent(res.data) || nextUrg };
    }
    renderAll();
    if (state.activeProjectId === pid) renderDrawerContent(pid);
    showToast(nextUrg ? "已標記為急件" : "已取消急件標記", "success", 1800);
  } catch (err) {
    p["急件"] = prevUrg;
    p["客戶討論備註"] = prevNotes;
    renderProjectsView();
    if (state.activeProjectId === pid) renderDrawerContent(pid);
    showToast(err.message, "error");
  }
}

async function handleCreateProject(e) {
  e.preventDefault();
  $("npSubmitBtn").disabled = true;
  const npUrg = !!($("npUrgent") && $("npUrgent").checked);
  const npNotes = mergeProjectUrgentTag($("npNotes").value.trim(), npUrg);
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
      客戶討論備註: npNotes,
      急件: npUrg,
    });
    if (res.data) {
      state.projects.push({ ...res.data, 急件: isProjectUrgent(res.data) || npUrg });
    }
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
  const pid = state.activeProjectId;
  const idx = state.projects.findIndex((p) => p["Project_ID"] === pid);
  if (idx === -1) return;

  const prevSnapshot = { ...state.projects[idx] };
  const curUrg = isProjectUrgent(prevSnapshot);
  const mergedNotes = mergeProjectUrgentTag($("dNotes").value, curUrg);
  const printByUs = !!($("dPrintByUs") && $("dPrintByUs").checked);
  const payload = {
    Project_ID: pid,
    案件名稱: $("dName").value.trim(),
    窗口名稱: $("dContact").value.trim(),
    公司抬頭: $("dCompany").value.trim(),
    案件進度: $("dStatus").value,
    細項估價加總: $("dEstSum").value,
    實際對外報價: $("dQuote").value,
    已收款項: $("dPaid").value,
    實支成本: $("dActualCost").value,
    接案日期: $("dStartDate").value,
    預計死線: $("dDeadline").value,
    結案日期: $("dCloseDate").value,
    專案雲端資料夾連結: $("dDriveUrl").value.trim(),
    我方印刷: printByUs,
    印刷金額: printByUs ? $("dPrintCost").value : 0,
    印刷日: printByUs ? $("dPrintDate").value : "",
    印刷規格備註: printByUs ? $("dPrintSpec").value : "",
    客戶討論備註: mergedNotes,
    請款單紀錄: $("dInvoiceLog").value,
    急件: curUrg,
  };

  // 0 延遲樂觀更新：立即更新本地與重繪畫面
  state.projects[idx] = {
    ...prevSnapshot,
    ...payload,
    接案日期: normalizeYmd(payload["接案日期"]) || payload["接案日期"],
    預計死線: normalizeYmd(payload["預計死線"]) || payload["預計死線"],
    結案日期: normalizeYmd(payload["結案日期"]) || payload["結案日期"],
    印刷日: normalizeYmd(payload["印刷日"]) || payload["印刷日"],
  };
  renderAll();
  if (state.activeProjectId === pid) renderDrawerContent(pid);
  setSyncStatus("syncing", "雲端同步中...");
  showToast("已儲存", "success", 1200);

  try {
    const res = await apiPost("updateProject", payload);
    const curIdx = state.projects.findIndex((p) => p["Project_ID"] === pid);
    if (curIdx !== -1 && res.data) {
      state.projects[curIdx] = {
        ...res.data,
        印刷日: normalizeYmd(res.data["印刷日"]) || res.data["印刷日"] || "",
        我方印刷: !!(res.data["我方印刷"] === true || String(res.data["我方印刷"] || "").toUpperCase() === "TRUE"),
        急件: isProjectUrgent(res.data) || curUrg,
      };
    }
    state.lastSyncedAt = new Date().toTimeString().slice(0, 5);
    setSyncStatus("synced", `已同步 ${state.lastSyncedAt}`);
    renderAll();
    if (state.activeProjectId === pid) renderDrawerContent(pid);
  } catch (err) {
    const curIdx = state.projects.findIndex((p) => p["Project_ID"] === pid);
    if (curIdx !== -1) state.projects[curIdx] = prevSnapshot;
    setSyncStatus("error", "同步失敗");
    renderAll();
    if (state.activeProjectId === pid) renderDrawerContent(pid);
    showToast("雲端寫入失敗，已還原：" + err.message, "error");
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
    $("imActualCost").value = item["實支成本"] !== "" && item["實支成本"] !== undefined ? item["實支成本"] : "";
    $("imDeadline").value = getItemDeadline(item);
    $("imRev").value = getItemRev(item);
    $("imFileUrl").value = item["完稿圖檔雲端連結"] || "";
    $("imNotes").value = stripItemDeadlineTag(item["規格與備註"]);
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
  const itemDl = normalizeYmd($("imDeadline").value);
  const itemRev = Math.max(0, Math.floor(num($("imRev").value)));
  const mergedNotes = mergeItemDeadlineToNotes($("imNotes").value.trim(), itemDl, itemRev);
  const payload = {
    Project_ID: state.activeProjectId,
    所屬分區: $("imZone").value.trim(),
    細項名稱: $("imName").value.trim(),
    數量: $("imQty").value,
    單價: $("imUnitPrice").value,
    內部估計費用: $("imCost").value,
    實支成本: $("imActualCost").value,
    細項交期: itemDl,
    校稿次數: itemRev,
    完稿圖檔雲端連結: $("imFileUrl").value.trim(),
    規格與備註: mergedNotes,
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
      if (idx !== -1 && res.data) {
        state.items[idx] = {
          ...res.data,
          細項交期: getItemDeadline(res.data) || itemDl,
          校稿次數: getItemRev(res.data) || itemRev,
        };
      }
    } else {
      res = await apiPost("createItem", payload);
      if (res.data) {
        state.items.push({
          ...res.data,
          細項交期: getItemDeadline(res.data) || itemDl,
          校稿次數: getItemRev(res.data) || itemRev,
        });
      }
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
  const { grandTotal } = getActiveInvoiceData();
  const ovRaw = $("invTotalOverride") ? $("invTotalOverride").value.trim() : "";
  const finalAmount = ovRaw !== "" ? num(ovRaw) : grandTotal;
  const invDate = $("invDate").value || todayYMD();
  const title = ($("invDocTitle").value || "請款單").trim();
  try {
    await apiPost("markInvoiced", {
      projectIds: ids,
      invoiceNo: `INV-${invDate.replace(/-/g, "")}`,
      invoiceDate: invDate,
      amount: finalAmount,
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
  if (!view) return;
  document.querySelectorAll(".nav-btn[data-view], .mnav-btn[data-view]").forEach((b) => {
    b.classList.toggle("active", b.dataset.view === view);
  });
  document.querySelectorAll(".view-panel").forEach((p) => {
    p.classList.toggle("active", p.id === "view-" + view);
  });
  if (view === "invoices") {
    renderInvoiceDraftList();
    renderDocumentPreview();
  }
  if (view === "reports") renderReportsView();
  window.scrollTo({ top: 0 });
}

function resetAllFilters() {
  state.searchQuery = "";
  state.filterStatus = "";
  state.filterPay = "";
  state.filterUnpaidOnly = false;
  state.filterUrgentOnly = false;
  state.filterTodoFile = false;
  state.filterTodoPrint = false;
  state.filterClient = "";
  state.filterYear = "";
  $("projectSearch").value = "";
  $("filterClient").value = "";
  $("filterYear").value = "";
  renderSidebarFilters();
  syncFilterStripUI();
  renderProjectsView();
}

function bindEvents() {
  $("authForm").addEventListener("submit", handleLogin);
  document.querySelectorAll(".nav-btn[data-view], .mnav-btn[data-view]").forEach((b) => {
    b.addEventListener("click", () => switchView(b.dataset.view));
  });

  // 品牌 LOGO 互動（點擊左上角開啟快速更換 Modal ＋ 偏好設定同步）
  $("brandLogoBtn").addEventListener("click", () => {
    $("logoModalUrlInput").value = state.logoSrc && /^https?:\/\//i.test(state.logoSrc) ? state.logoSrc : "";
    openModal("logoModal");
  });
  $("logoFileUpload").addEventListener("change", (e) => handleLogoFileInput(e.target.files[0]));
  $("logoModalFileUpload").addEventListener("change", (e) => handleLogoFileInput(e.target.files[0]));
  $("applyLogoUrlBtn").addEventListener("click", () => {
    const u = $("logoUrlInput").value.trim();
    if (u) applyLogoDataOrUrl(u);
  });
  $("logoModalApplyUrlBtn").addEventListener("click", () => {
    const u = $("logoModalUrlInput").value.trim();
    if (u) applyLogoDataOrUrl(u);
  });
  $("resetLogoBtn").addEventListener("click", resetBrandLogo);
  $("modalResetLogoBtn").addEventListener("click", resetBrandLogo);
  $("prefLogoAutoInvert").addEventListener("change", (e) => setLogoAutoInvert(e.target.checked));
  $("modalLogoAutoInvert").addEventListener("change", (e) => setLogoAutoInvert(e.target.checked));

  // 主題與日曆色標
  $("themeToggleBtn").addEventListener("click", () => applyTheme(state.theme === "dark" ? "light" : "dark"));
  $("prefThemeSelect").addEventListener("change", (e) => applyTheme(e.target.value));
  $("prefCalColorSelect").addEventListener("change", (e) => {
    state.calColor = e.target.value;
    localStorage.setItem(KEYS.CAL_COLOR, state.calColor);
    showToast("已更新日曆色標", "success", 1800);
  });
  if ($("prefAiEnabled")) {
    $("prefAiEnabled").addEventListener("change", async (e) => {
      const enabled = !!e.target.checked;
      try {
        const res = await apiPost("updateAiConfig", { enabled });
        if (res.aiConfig) state.aiConfig = res.aiConfig;
        renderAiConfigStatus();
        showToast(enabled ? "已開啟雲端 Gemini 助理" : "已關閉雲端 Gemini 助理", "success", 1800);
      } catch (err) {
        e.target.checked = !enabled;
        showToast("更新失敗：" + err.message, "error");
      }
    });
  }
  if ($("saveAiConfigBtn")) {
    $("saveAiConfigBtn").addEventListener("click", async () => {
      const apiKey = ($("prefGeminiKey") ? $("prefGeminiKey").value : "").trim();
      const enabled = $("prefAiEnabled") ? !!$("prefAiEnabled").checked : true;
      $("saveAiConfigBtn").disabled = true;
      try {
        const res = await apiPost("updateAiConfig", { enabled, apiKey });
        if (res.aiConfig) state.aiConfig = res.aiConfig;
        if ($("prefGeminiKey")) $("prefGeminiKey").value = "";
        renderAiConfigStatus();
        showToast("已安全儲存 AI 設定至 Apps Script 後端", "success");
      } catch (err) {
        showToast("儲存失敗：" + err.message, "error");
      } finally {
        $("saveAiConfigBtn").disabled = false;
      }
    });
  }

  $("refreshBtn").addEventListener("click", async () => {
    try {
      await loadAllData();
      showToast("已更新最新資料", "success", 1800);
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // 即時搜尋、篩選開關與智能排序
  $("projectSearch").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    syncFilterStripUI();
    renderProjectsView();
  });
  $("mobileFilterToggleBtn").addEventListener("click", () => {
    $("filterStrip").classList.toggle("mobile-open");
  });
  $("toggleUnpaidOnly").addEventListener("click", () => {
    state.filterUnpaidOnly = !state.filterUnpaidOnly;
    syncFilterStripUI();
    renderProjectsView();
  });
  if ($("toggleUrgentOnly")) {
    $("toggleUrgentOnly").addEventListener("click", () => {
      state.filterUrgentOnly = !state.filterUrgentOnly;
      syncFilterStripUI();
      renderProjectsView();
    });
  }
  if ($("drawerUrgentBtn")) {
    $("drawerUrgentBtn").addEventListener("click", () => {
      if (state.activeProjectId) handleToggleProjectUrgent(state.activeProjectId);
    });
  }
  if ($("dPrintByUs")) {
    $("dPrintByUs").addEventListener("change", (e) => {
      if ($("dPrintPanel")) $("dPrintPanel").style.display = e.target.checked ? "block" : "none";
    });
  }
  $("toggleTodoFile").addEventListener("click", () => {
    state.filterTodoFile = !state.filterTodoFile;
    syncFilterStripUI();
    renderProjectsView();
  });
  $("toggleTodoPrint").addEventListener("click", () => {
    state.filterTodoPrint = !state.filterTodoPrint;
    syncFilterStripUI();
    renderProjectsView();
  });
  $("filterClient").addEventListener("change", (e) => {
    state.filterClient = e.target.value;
    syncFilterStripUI();
    renderProjectsView();
  });
  $("filterYear").addEventListener("change", (e) => {
    state.filterYear = e.target.value;
    syncFilterStripUI();
    renderProjectsView();
  });
  $("sortSelect").addEventListener("change", (e) => {
    state.sortBy = e.target.value;
    localStorage.setItem(KEYS.SORT_BY, state.sortBy);
    renderProjectsView();
  });
  $("resetFiltersBtn").addEventListener("click", resetAllFilters);

  $("modeListBtn").addEventListener("click", () => {
    state.subMode = "list";
    renderProjectsView();
  });
  $("modeCalendarBtn").addEventListener("click", () => {
    state.subMode = "calendar";
    renderProjectsView();
  });
  $("modeTimelineBtn").addEventListener("click", () => {
    state.subMode = "timeline";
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
    if (!$("npStatus").options.length) populateSelects();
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
  $("drawerFullPaidBtn").addEventListener("click", () => {
    const q = num($("dQuote").value);
    if (q <= 0) return showToast("請先填寫對外報價金額", "warning");
    $("dPaid").value = q;
    handleSaveProjectDrawer();
  });
  $("drawerDeleteProjectBtn").addEventListener("click", handleDeleteProjectDrawer);
  $("drawerCloneProjectBtn").addEventListener("click", openCloneProjectModal);
  $("cloneProjectForm").addEventListener("submit", handleConfirmCloneProject);
  $("cloneCheckAllBtn").addEventListener("click", () => {
    document.querySelectorAll("[data-clone-item]").forEach((cb) => (cb.checked = true));
  });
  $("cloneUncheckAllBtn").addEventListener("click", () => {
    document.querySelectorAll("[data-clone-item]").forEach((cb) => (cb.checked = false));
  });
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

  // 微型月曆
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

  // 單據中心分頁切換（橫式請款單 / A4 正式報價單）
  $("docTabInvoice").addEventListener("click", () => switchDocCenterTab("invoice"));
  $("docTabQuote").addEventListener("click", () => switchDocCenterTab("quote"));

  document.querySelectorAll("[data-quote-layout]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.quoteLayoutMode = btn.dataset.quoteLayout;
      syncQuoteLayoutButtons();
      renderQuoteA4Sheet();
    });
  });

  $("quoteTaxExclBtn").addEventListener("click", () => {
    state.quoteTaxIncl = false;
    $("quoteTaxExclBtn").classList.add("active");
    $("quoteTaxInclBtn").classList.remove("active");
    renderQuoteA4Sheet();
  });
  $("quoteTaxInclBtn").addEventListener("click", () => {
    state.quoteTaxIncl = true;
    $("quoteTaxInclBtn").classList.add("active");
    $("quoteTaxExclBtn").classList.remove("active");
    renderQuoteA4Sheet();
  });
  $("quoteDateADBtn").addEventListener("click", () => {
    state.quoteDateFmt = "AD";
    $("quoteDateADBtn").classList.add("active");
    $("quoteDateROCBtn").classList.remove("active");
    renderQuoteA4Sheet();
  });
  $("quoteDateROCBtn").addEventListener("click", () => {
    state.quoteDateFmt = "ROC";
    $("quoteDateROCBtn").classList.add("active");
    $("quoteDateADBtn").classList.remove("active");
    renderQuoteA4Sheet();
  });
  ["quoteValidUntil", "quoteContact", "quoteClientPhone"].forEach((id) =>
    $(id).addEventListener("input", renderQuoteA4Sheet)
  );
  document.querySelectorAll("[data-studio-field]").forEach((el) => {
    const evtName = el.type === "checkbox" ? "change" : "input";
    el.addEventListener(evtName, () => {
      const f = el.dataset.studioField;
      state.studioProfile[f] = el.type === "checkbox" ? el.checked : el.value;
      try {
        localStorage.setItem(KEYS.STUDIO_PROFILE, JSON.stringify(state.studioProfile));
      } catch (e) {}
      document.querySelectorAll(`[data-studio-field="${f}"]`).forEach((other) => {
        if (other === el) return;
        if (other.type === "checkbox") other.checked = !!state.studioProfile[f];
        else other.value = state.studioProfile[f];
      });
      if (state.docMode === "quote") renderQuoteA4Sheet();
    });
  });

  // 報價單本次微調條款（不覆蓋預設模板）
  $("quoteTerms").addEventListener("input", renderQuoteA4Sheet);
  $("setDefaultQuoteTermsBtn").addEventListener("click", () => {
    const val = $("quoteTerms").value.trim() || DEFAULT_QUOTE_TERMS;
    try {
      localStorage.setItem(KEYS.QUOTE_TERMS, val);
    } catch (e) {}
    if ($("prefDefaultQuoteTerms")) $("prefDefaultQuoteTerms").value = val;
    showToast("已設為預設報價條款", "success", 1800);
  });

  // 偏好設定：預設報價條款模板
  $("prefDefaultQuoteTerms").addEventListener("input", () => {
    const val = $("prefDefaultQuoteTerms").value;
    try {
      localStorage.setItem(KEYS.QUOTE_TERMS, val);
    } catch (e) {}
    $("quoteTerms").value = val;
    if (state.docMode === "quote") renderQuoteA4Sheet();
  });
  $("prefResetQuoteTermsBtn").addEventListener("click", () => {
    try {
      localStorage.setItem(KEYS.QUOTE_TERMS, DEFAULT_QUOTE_TERMS);
    } catch (e) {}
    $("prefDefaultQuoteTerms").value = DEFAULT_QUOTE_TERMS;
    $("quoteTerms").value = DEFAULT_QUOTE_TERMS;
    if (state.docMode === "quote") renderQuoteA4Sheet();
    showToast("已恢復系統預設條款", "success", 1800);
  });
  $("exportQuotePngBtn").addEventListener("click", exportQuotePng);
  $("printQuoteA4Btn").addEventListener("click", printQuoteA4);

  // 請款單
  $("invModeABtn").addEventListener("click", () => {
    state.invMode = "A";
    state.invMergeByZone = false;
    state.invDraftRows = null;
    state.invDraftDirty = false;
    state.invPage = 1;
    $("invModeABtn").classList.add("active");
    $("invModeBBtn").classList.remove("active");
    renderInvoiceDraftList();
    renderDocumentPreview();
  });
  $("invModeBBtn").addEventListener("click", () => {
    state.invMode = "B";
    state.invMergeByZone = false;
    state.invDraftRows = null;
    state.invDraftDirty = false;
    state.invPage = 1;
    $("invModeBBtn").classList.add("active");
    $("invModeABtn").classList.remove("active");
    renderInvoiceDraftList();
    renderDocumentPreview();
  });

  $("invResetDraftBtn").addEventListener("click", () => {
    syncInvoiceDraftFromSelection();
    state.invPage = 1;
    renderInvoiceDraftList();
    renderDocumentPreview();
    showToast("已還原預設明細", "success", 1600);
  });

  $("invAddRowBtn").addEventListener("click", () => {
    if (!Array.isArray(state.invDraftRows)) syncInvoiceDraftFromSelection();
    state.invDraftRows.push({
      zone: "",
      name: "臨時追加項目",
      qty: state.invMode === "A" ? 1 : "",
      unit: state.invMode === "A" ? 0 : "",
      total: state.invMode === "A" ? 0 : "",
      remark: "",
      isCustom: true,
    });
    state.invDraftDirty = true;
    renderInvoiceDraftList();
    renderDocumentPreview();
    const listEl = $("invDraftList");
    if (listEl) listEl.scrollTop = listEl.scrollHeight;
  });

  $("invDraftList").addEventListener("input", (e) => {
    const inp = e.target.closest("[data-inv-draft]");
    if (!inp || !Array.isArray(state.invDraftRows)) return;
    const idx = Number(inp.dataset.idx);
    const field = inp.dataset.invDraft;
    const row = state.invDraftRows[idx];
    if (!row) return;
    state.invDraftDirty = true;

    if (field === "zone" || field === "name" || field === "remark") {
      row[field] = inp.value;
    } else {
      row[field] = inp.value === "" ? "" : Number(inp.value);
      if (state.invMode === "A" && (field === "qty" || field === "unit")) {
        const q = row.qty === "" ? 1 : num(row.qty);
        const u = num(row.unit);
        if (row.unit !== "") {
          row.total = Math.round(q * u);
          const totalInp = $("invDraftList").querySelector(`[data-inv-draft="total"][data-idx="${idx}"]`);
          if (totalInp) totalInp.value = row.total;
        }
      }
    }
    renderDocumentPreview();
  });

  $("invDraftList").addEventListener("click", (e) => {
    const moveBtn = e.target.closest("[data-inv-move]");
    if (moveBtn && Array.isArray(state.invDraftRows)) {
      const idx = Number(moveBtn.dataset.idx);
      const delta = Number(moveBtn.dataset.invMove);
      const nextIdx = idx + delta;
      if (nextIdx >= 0 && nextIdx < state.invDraftRows.length) {
        const tmp = state.invDraftRows[idx];
        state.invDraftRows[idx] = state.invDraftRows[nextIdx];
        state.invDraftRows[nextIdx] = tmp;
        state.invDraftDirty = true;
        renderInvoiceDraftList();
        renderDocumentPreview();
      }
      return;
    }
    const delBtn = e.target.closest("[data-inv-del]");
    if (delBtn && Array.isArray(state.invDraftRows)) {
      const idx = Number(delBtn.dataset.invDel);
      state.invDraftRows.splice(idx, 1);
      state.invDraftDirty = true;
      renderInvoiceDraftList();
      renderDocumentPreview();
    }
  });

  $("invBgUpload").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        state.invBgImage = img;
        $("invBgStatus").textContent = `${file.name}（${img.naturalWidth}×${img.naturalHeight}）`;
        try {
          localStorage.setItem(KEYS.INV_BG, reader.result);
        } catch (err) {}
        renderInvoiceCanvas();
        showToast("已載入並記憶底圖", "success");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  });
  $("invBgResetBtn").addEventListener("click", () => {
    localStorage.removeItem(KEYS.INV_BG);
    state.invBgImage = null;
    $("invBgStatus").textContent = "使用內建橫式底圖（已清除記憶）";
    renderInvoiceCanvas();
    showToast("已清除記憶底圖並恢復內建橫式底圖", "success");
  });

  $("invClientFilter").addEventListener("change", renderInvoiceChecklist);
  ["invDocTitle", "invDate", "invCompany", "invTotalOverride"].forEach((id) =>
    $(id).addEventListener("input", renderDocumentPreview)
  );
  $("invDefaultRemark").addEventListener("input", () => {
    if (!state.invDraftDirty) {
      state.invDraftRows = null;
      renderInvoiceDraftList();
    }
    renderDocumentPreview();
  });
  $("toggleCalibBtn").addEventListener("click", () => {
    state.invCalibMode = !state.invCalibMode;
    renderInvoiceCanvas();
  });
  $("resetCalibBtn").addEventListener("click", () => {
    state.invCalib = { ...DEFAULT_CALIB };
    saveCalib();
    syncCalibPanelInputs();
    renderInvoiceCanvas();
    showToast("已重設預設版面與字型", "success", 1600);
  });
  $("exportCalibJsonBtn").addEventListener("click", exportCalibJson);
  $("importCalibJsonInput").addEventListener("change", (e) => {
    const f = e.target.files && e.target.files[0];
    if (f) importCalibJson(f);
    e.target.value = "";
  });
  $("calibControlsPanel").addEventListener("input", (e) => {
    const el = e.target.closest("[data-calib]");
    if (!el) return;
    const k = el.dataset.calib;
    if (el.type === "checkbox") state.invCalib[k] = el.checked;
    else if (el.type === "number") state.invCalib[k] = el.value === "" ? DEFAULT_CALIB[k] : Number(el.value);
    else state.invCalib[k] = el.value;
    if (k === "textColor") {
      document.querySelectorAll('[data-calib="textColor"]').forEach((other) => {
        if (other !== el) other.value = el.value;
      });
    }
    saveCalib();
    renderInvoiceCanvas();
  });
  $("calibControlsPanel").addEventListener("change", (e) => {
    const el = e.target.closest("[data-calib]");
    if (!el || el.type !== "checkbox") return;
    state.invCalib[el.dataset.calib] = el.checked;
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
    state.apiUrl = $("settingApiUrl").value.trim() || DEFAULT_API_URL;
    state.token = $("settingToken").value.trim();
    $("settingApiUrl").value = state.apiUrl;
    const stEl = $("connTestStatus");
    if (stEl) stEl.textContent = "連線測試中...";
    $("saveSettingsBtn").disabled = true;
    try {
      await loadAllData();
      localStorage.setItem(KEYS.API_URL, state.apiUrl);
      localStorage.setItem(KEYS.TOKEN, state.token);
      if (stEl) stEl.textContent = `已儲存至本機 · 連線測試正常 (${state.lastSyncedAt})`;
      showToast("已儲存並通過連線測試", "success");
    } catch (err) {
      if (stEl) stEl.textContent = `連線失敗：${err.message}`;
      showToast(err.message, "error");
    } finally {
      $("saveSettingsBtn").disabled = false;
    }
  });
  $("logoutBtn").addEventListener("click", () => {
    localStorage.removeItem(KEYS.TOKEN);
    state.token = "";
    $("loginToken").value = "";
    $("authOverlay").classList.remove("hidden");
  });

  $("exportBackupJsonBtn").addEventListener("click", exportFullBackupJson);
  $("backupSafeMergeBtn").addEventListener("click", handleSafeMergeBackupToCloud);
  $("importBackupJsonInput").addEventListener("change", (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) handleLoadBackupJsonFile(file);
    e.target.value = "";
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

    if (state.openStatusPopId && !e.target.closest(".status-wrap") && !e.target.closest("#statusPopoverFixed")) {
      closeStatusPopoverFixed();
    }

    // 表頭點擊快速排序
    const colSort = e.target.closest("[data-col-sort]");
    if (colSort) {
      state.sortBy = colSort.dataset.colSort;
      localStorage.setItem(KEYS.SORT_BY, state.sortBy);
      renderProjectsView();
      return;
    }

    // 頂部進度快篩膠囊
    const qs = e.target.closest("[data-quick-status]");
    if (qs) {
      state.filterStatus = qs.dataset.quickStatus;
      renderSidebarFilters();
      syncFilterStripUI();
      renderProjectsView();
      return;
    }

    // 側邊欄篩選
    const sfSt = e.target.closest("[data-sf-status]");
    if (sfSt) {
      state.filterStatus = sfSt.dataset.sfStatus;
      switchView("projects");
      renderSidebarFilters();
      syncFilterStripUI();
      renderProjectsView();
      return;
    }
    const sfPay = e.target.closest("[data-sf-pay]");
    if (sfPay) {
      state.filterPay = sfPay.dataset.sfPay;
      switchView("projects");
      renderSidebarFilters();
      syncFilterStripUI();
      renderProjectsView();
      return;
    }

    if (e.target.closest("#syncCalBtn")) return handleSyncCalendar();
    if (e.target.closest("#cancelCalBtn")) return handleCancelCalendar();

    const expBtn = e.target.closest("[data-toggle-exp]");
    if (expBtn) {
      const pid = expBtn.dataset.toggleExp;
      if (!getProjectItems(pid).length) return;
      if (state.expandedIds.has(pid)) state.expandedIds.delete(pid);
      else state.expandedIds.add(pid);
      renderProjectsView();
      return;
    }

    const inDate = e.target.closest("[data-inline-date]");
    if (inDate) {
      e.stopPropagation();
      const pid = inDate.dataset.inlineDate;
      const p = state.projects.find((x) => x["Project_ID"] === pid);
      openMiniCal(inDate, p ? p["預計死線"] || p["結案日期"] || "" : "", (ymd) => handleInlineDateSave(pid, ymd));
      return;
    }

    const revBtn = e.target.closest("[data-rev-id]");
    if (revBtn) {
      e.stopPropagation();
      handleStepItemRev(revBtn.dataset.revId, Number(revBtn.dataset.revDelta || 0));
      return;
    }

    const inItemDate = e.target.closest("[data-inline-item-date]");
    if (inItemDate) {
      e.stopPropagation();
      const iid = inItemDate.dataset.inlineItemDate;
      const it = state.items.find((x) => x["Item_ID"] === iid);
      openMiniCal(inItemDate, it ? getItemDeadline(it) : "", (ymd) => handleInlineItemDateSave(iid, ymd));
      return;
    }

    const popBtn = e.target.closest("[data-open-status-pop]");
    if (popBtn) {
      e.stopPropagation();
      openStatusPopoverFixed(popBtn, popBtn.dataset.openStatusPop);
      return;
    }
    const pickSt = e.target.closest("[data-pick-status]");
    if (pickSt) {
      e.stopPropagation();
      handlePickStatus(pickSt.dataset.pid, pickSt.dataset.pickStatus);
      return;
    }

    const deliv = e.target.closest("[data-deliv-id]");
    if (deliv) {
      e.stopPropagation();
      handleToggleDelivery(deliv.dataset.delivId, deliv.dataset.delivType);
      return;
    }

    const cm = e.target.closest("[data-close-modal]");
    if (cm) return closeModal(cm.dataset.closeModal);

    const ei = e.target.closest("[data-edit-item]");
    if (ei) {
      const it = state.items.find((x) => x["Item_ID"] === ei.dataset.editItem);
      if (it) openItemModal(it);
      return;
    }
    const di = e.target.closest("[data-delete-item]");
    if (di) return handleDeleteItem(di.dataset.deleteItem);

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

    if (e.target.id === "invAutoMergeBtn") {
      state.invMergeByProject = true;
      state.invDraftRows = null;
      state.invDraftDirty = false;
      state.invPage = 1;
      renderInvoiceDraftList();
      renderInvoiceCanvas();
      return;
    }
    if (e.target.id === "invMergeZoneBtn") {
      state.invMergeByZone = true;
      state.invDraftRows = null;
      state.invDraftDirty = false;
      state.invPage = 1;
      renderInvoiceDraftList();
      renderInvoiceCanvas();
      showToast("已依分區合併列項", "success", 1800);
      return;
    }
    if (e.target.id === "invSplitPagesBtn") {
      state.invPaginate = !state.invPaginate;
      state.invPage = 1;
      renderInvoiceCanvas();
      return;
    }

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

    const urgBtn = e.target.closest("[data-toggle-urgent]");
    if (urgBtn) {
      e.stopPropagation();
      handleToggleProjectUrgent(urgBtn.dataset.toggleUrgent);
      return;
    }

    const od = e.target.closest("[data-open-drawer]");
    if (od) {
      openDrawer(od.dataset.openDrawer);
      return;
    }

    if (e.target.closest("[data-clear-all-filters]")) {
      resetAllFilters();
      return;
    }

    if (e.target.closest("[data-toggle-history-sched]")) {
      state.showHistoryOnSchedule = !state.showHistoryOnSchedule;
      renderProjectsView();
      return;
    }

    const calScaleBtn = e.target.closest("[data-cal-scale]");
    if (calScaleBtn) {
      state.calScale = calScaleBtn.dataset.calScale || "month";
      renderProjectsView();
      return;
    }

    const calPickMonth = e.target.closest("[data-cal-pick-month]");
    if (calPickMonth) {
      state.calMonth = Number(calPickMonth.dataset.calPickMonth);
      state.calScale = "month";
      const ymPrefix = `${state.calYear}-${String(state.calMonth + 1).padStart(2, "0")}-`;
      const monthDates = getFilteredAndSortedProjects()
        .map((p) => normalizeYmd(p["預計死線"]))
        .filter((d) => d && d.startsWith(ymPrefix))
        .sort();
      state.calSelectedYmd = monthDates[0] || `${ymPrefix}01`;
      renderProjectsView();
      return;
    }

    const calNav = e.target.closest("[data-cal-nav]");
    if (calNav) {
      const v = calNav.dataset.calNav;
      const sc = state.calScale || "month";
      if (v === "today") {
        const now = new Date();
        state.calYear = now.getFullYear();
        state.calMonth = now.getMonth();
        state.calFocusYmd = todayYMD();
        state.calSelectedYmd = todayYMD();
      } else if (sc === "week") {
        const delta = Number(v) * 7;
        const base = state.calFocusYmd || todayYMD();
        state.calFocusYmd = addDaysYMD(base, delta);
        const m = state.calFocusYmd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (m) {
          state.calYear = Number(m[1]);
          state.calMonth = Number(m[2]) - 1;
        }
      } else if (sc === "year") {
        state.calYear += Number(v);
      } else {
        state.calMonth += Number(v);
        if (state.calMonth < 0) {
          state.calMonth = 11;
          state.calYear--;
        } else if (state.calMonth > 11) {
          state.calMonth = 0;
          state.calYear++;
        }
        const ymPrefix = `${state.calYear}-${String(state.calMonth + 1).padStart(2, "0")}-`;
        const monthDates = getFilteredAndSortedProjects()
          .map((p) => normalizeYmd(p["預計死線"]))
          .filter((d) => d && d.startsWith(ymPrefix))
          .sort();
        state.calSelectedYmd = monthDates[0] || `${ymPrefix}01`;
      }
      renderProjectsView();
      return;
    }

    const calMore = e.target.closest("[data-cal-more]");
    if (calMore) {
      e.stopPropagation();
      state.calExpandedDays.add(calMore.dataset.calMore);
      renderProjectsView();
      return;
    }

    const calDay = e.target.closest("[data-cal-select-day]");
    if (calDay && window.innerWidth < 768) {
      state.calSelectedYmd = calDay.dataset.calSelectDay;
      renderProjectsView();
      return;
    }

    const tlScaleBtn = e.target.closest("[data-tl-scale]");
    if (tlScaleBtn) {
      state.tlScale = tlScaleBtn.dataset.tlScale;
      renderProjectsView();
      return;
    }

    if (e.target.id === "tlJumpTodayBtn") {
      const gw = $("tlGanttWrap");
      const badge = gw && gw.querySelector(".tl-today-badge");
      if (gw && badge) {
        gw.scrollTo({ left: Math.max(0, parseInt(badge.style.left, 10) - 220), behavior: "smooth" });
      }
      return;
    }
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
        if ($("quoteContact") && !$("quoteContact").value.trim()) $("quoteContact").value = f["窗口名稱"] || "";
        if ($("quoteClientPhone") && !$("quoteClientPhone").value.trim()) $("quoteClientPhone").value = (cObj && cObj["聯絡方式"]) || "";
      }
      state.invMergeByProject = false;
      state.invMergeByZone = false;
      state.invDraftRows = null;
      state.invDraftDirty = false;
      state.invPage = 1;
      renderInvoiceChecklist();
      renderInvoiceDraftList();
      renderDocumentPreview();
    }
  });

  // 快捷鍵：`/` 聚焦即時搜尋框、`ESC` 關閉彈窗與抽屜
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    const inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

    if (e.key === "/" && !inField && $("authOverlay").classList.contains("hidden")) {
      e.preventDefault();
      switchView("projects");
      $("projectSearch").focus();
      $("projectSearch").select();
      return;
    }

    if (e.key === "Escape") {
      closeMiniCal();
      closeHelpPopover();
      const openM = document.querySelectorAll(".modal-backdrop.open");
      if (openM.length) openM.forEach((m) => m.classList.remove("open"));
      else if ($("assistantDrawer").classList.contains("open")) closeAssistant();
      else if (state.activeProjectId) closeDrawer();
    }
  });

  // 簡易操作說明面板切換
  $("helpToggleBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    $("helpPopover").classList.toggle("open");
  });
  $("helpCloseBtn").addEventListener("click", closeHelpPopover);
  document.addEventListener("click", (e) => {
    if (!e.target.closest("#helpPopover") && !e.target.closest("#helpToggleBtn")) {
      closeHelpPopover();
    }
  });

  // 匯入建案 Modal
  const openImportModal = () => {
    openModal("importModal");
    renderImportPreview();
    $("importRawInput").focus();
  };
  $("openImportBtn").addEventListener("click", openImportModal);
  $("sidebarImportBtn").addEventListener("click", openImportModal);
  $("importRawInput").addEventListener("input", renderImportPreview);
  $("importSampleBtn").addEventListener("click", () => {
    $("importRawInput").value = [
      "案件：2026 台日交流論壇",
      "窗口：永日",
      "公司：台日協會",
      "交期：2026-12-22",
      "報價：28000",
      "備註：風格沿用極簡藍灰",
      "",
      "【A 主舞台區】",
      "- 主視覺背板 x1 $8000（印刷輸出）",
      "- 報到桌牌 x6 $500（印刷）",
      "",
      "【B 線上宣傳】",
      "- 電子邀請卡 $2500（交檔）",
      "- 簡報 PPT 公版 $3500（交檔）",
    ].join("\n");
    renderImportPreview();
  });
  $("importCommitBtn").addEventListener("click", handleCommitImportModal);

  // 語音輸入按鈕
  $("searchMicBtn").addEventListener("click", () => {
    toggleVoiceMic($("searchMicBtn"), (text) => {
      $("projectSearch").value = text;
      state.searchQuery = text;
      syncFilterStripUI();
      renderProjectsView();
    });
  });
  $("notesMicBtn").addEventListener("click", () => {
    toggleVoiceMic($("notesMicBtn"), (text) => {
      const box = $("dNotes");
      const prev = box.value.trim();
      box.value = prev ? `${prev}\n${text}` : text;
      showToast("語音備註已附加", "success", 1800);
    });
  });
  $("assistantMicBtn").addEventListener("click", () => {
    toggleVoiceMic($("assistantMicBtn"), (text) => {
      const inp = $("assistantInput");
      inp.value = inp.value.trim() ? `${inp.value}\n${text}` : text;
      inp.focus();
    });
  });

  // AI 業務助理開關與互動
  $("assistantFab").addEventListener("click", toggleAssistant);
  $("sidebarAssistantBtn").addEventListener("click", toggleAssistant);
  $("mobileAssistantBtn").addEventListener("click", toggleAssistant);
  $("assistantCloseBtn").addEventListener("click", closeAssistant);
  $("assistantClearBtn").addEventListener("click", () => {
    $("assistantMessages").innerHTML = "";
    initAssistantWelcome();
  });
  $("assistantSendBtn").addEventListener("click", sendAssistantInput);
  $("assistantInput").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendAssistantInput();
    }
  });
  document.querySelectorAll("[data-assist-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.dataset.assistCmd;
      if (cmd === "貼上清單建案") {
        appendBotBubble(
          "請直接將 Gemini 整理的專案與製作物清單（純文字條列或 JSON）貼到下方輸入框送出，我會自動解析交期、分區、品項與交檔／印刷標籤，讓您確認後一鍵寫入案件表。"
        );
        $("assistantInput").focus();
      } else {
        handleAssistantQuery(cmd);
      }
    });
  });

  // 助理內動態按鈕事件委派
  $("assistantMessages").addEventListener("click", (e) => {
    const openProj = e.target.closest("[data-assist-open-proj]");
    if (openProj) {
      openDrawer(openProj.dataset.assistOpenProj);
      return;
    }
    const quickPrice = e.target.closest("[data-assist-price-kw]");
    if (quickPrice) {
      handleAssistantQuery(`${quickPrice.dataset.assistPriceKw} 單價`);
      return;
    }
    const quickLineClient = e.target.closest("[data-assist-line-client]");
    if (quickLineClient) {
      handleAssistantQuery(`${quickLineClient.dataset.assistLineClient} 請款文字`);
      return;
    }
    const copyBtn = e.target.closest("[data-assist-copy-id]");
    if (copyBtn) {
      const txt = assistantStore.copyTexts.get(copyBtn.dataset.assistCopyId);
      if (txt) {
        navigator.clipboard
          .writeText(txt)
          .then(() => showToast("已複製對帳文案", "success"))
          .catch(() => prompt("請複製以下文案：", txt));
      }
      return;
    }
    const invBtn = e.target.closest("[data-assist-inv-id]");
    if (invBtn) {
      const pids = assistantStore.invoiceSets.get(invBtn.dataset.assistInvId);
      if (pids && pids.length) {
        handoffProjectsToInvoice(pids);
        closeAssistant();
      }
      return;
    }
    const commitBtn = e.target.closest("[data-assist-commit-id]");
    if (commitBtn) {
      const draft = assistantStore.drafts.get(commitBtn.dataset.assistCommitId);
      if (draft) {
        commitBtn.disabled = true;
        commitBtn.textContent = "寫入中...";
        commitParsedProject(draft)
          .then((createdProj) => {
            commitBtn.textContent = "已寫入案件表";
            appendBotBubble(
              `已完成建案「${esc(createdProj["案件名稱"])}」（${esc(createdProj["Project_ID"])}），共寫入 ${draft.items.length} 筆設計細項。`,
              `<div class="msg-actions"><button class="btn btn-sm" type="button" data-assist-open-proj="${esc(createdProj["Project_ID"])}">開啟案件詳情</button></div>`
            );
          })
          .catch((err) => {
            commitBtn.disabled = false;
            commitBtn.textContent = "確認寫入案件表";
            showToast("寫入失敗：" + err.message, "error");
          });
      }
    }
  });
}

// ==================== 簡易操作說明面板 ====================

function closeHelpPopover() {
  const el = $("helpPopover");
  if (el) el.classList.remove("open");
}

// ==================== 極簡語音輸入引擎（Web Speech API zh-TW） ====================

let activeRecognition = null;
let activeMicButton = null;

function initSpeechRecognition() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const sw = $("searchWrap");
  if (sw) sw.classList.add("has-mic");
  ["searchMicBtn", "notesMicBtn", "assistantMicBtn"].forEach((id) => {
    const el = $(id);
    if (!el) return;
    if (SR) {
      el.classList.add("supported");
      el.classList.remove("unsupported");
    } else {
      el.classList.add("unsupported");
      el.classList.remove("supported");
      el.title = "此瀏覽器或本機檔案模式不支援語音，請以 Chrome／Edge 開啟遠端網址";
    }
  });
}

function stopActiveMic() {
  if (activeRecognition) {
    try {
      activeRecognition.stop();
    } catch (e) {}
    activeRecognition = null;
  }
  if (activeMicButton) {
    activeMicButton.classList.remove("listening");
    activeMicButton = null;
  }
}

function toggleVoiceMic(btnEl, onResult) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return showToast("此瀏覽器或本機模式不支援語音，請以 Chrome／Edge 開啟遠端網址使用", "warning", 3600);

  if (activeMicButton === btnEl) {
    stopActiveMic();
    return;
  }
  stopActiveMic();

  const rec = new SR();
  rec.lang = "zh-TW";
  rec.interimResults = false;
  rec.continuous = false;
  activeRecognition = rec;
  activeMicButton = btnEl;
  btnEl.classList.add("listening");

  rec.onresult = (event) => {
    const transcript =
      (event.results && event.results[0] && event.results[0][0] && event.results[0][0].transcript) || "";
    if (transcript.trim()) onResult(transcript.trim());
  };
  rec.onerror = (ev) => {
    if (ev.error !== "aborted") showToast("語音辨識未成功，請再試一次", "warning", 2200);
    stopActiveMic();
  };
  rec.onend = () => stopActiveMic();

  try {
    rec.start();
  } catch (e) {
    stopActiveMic();
  }
}

// ==================== Gemini 清單 / JSON 智慧解析與批次建案 ====================

let currentImportDraft = null;

function normalizeFlexDate(raw) {
  const s = String(raw || "").trim();
  if (!s) return "";
  const full = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (full) {
    return `${full[1]}-${String(full[2]).padStart(2, "0")}-${String(full[3]).padStart(2, "0")}`;
  }
  const md = s.match(/^(\d{1,2})[-/.](\d{1,2})$/);
  if (md) {
    const y = new Date().getFullYear();
    return `${y}-${String(md[1]).padStart(2, "0")}-${String(md[2]).padStart(2, "0")}`;
  }
  return "";
}

function detectDeliveryFlags(text) {
  const s = String(text || "");
  const printRe = /印|印刷|輸出|海報|立牌|背板|DM|手冊|信封|貼紙|旗|桌牌|集點卡|壓克力|展架|地貼/i;
  const fileRe = /交檔|給檔|電子|PPT|AI|PDF|線上|完稿|圖檔|主視覺|社群|banner/i;
  return {
    needFile: fileRe.test(s),
    needPrint: printRe.test(s),
  };
}

function parseImportText(rawText) {
  const text = String(rawText || "").trim();
  if (!text) return null;

  // 1. 優先嘗試 JSON 解析（含去除 Markdown ```json 圍欄）
  const jsonClean = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  if (jsonClean.startsWith("{") || jsonClean.startsWith("[")) {
    try {
      const parsed = JSON.parse(jsonClean);
      const obj = Array.isArray(parsed) ? { 案件名稱: "匯入案件", items: parsed } : parsed;
      const rawItems = Array.isArray(obj.items || obj.細項 || obj.製作物) ? obj.items || obj.細項 || obj.製作物 : [];
      const items = rawItems
        .map((it) => {
          const name = String(it["細項名稱"] || it.name || it.item || it["名稱"] || "").trim();
          if (!name) return null;
          const qty = it["數量"] ?? it.qty ?? "";
          const unit = it["單價"] ?? it.unitPrice ?? it.price ?? "";
          const cost = it["內部估計費用"] ?? it.cost ?? it.total ?? (qty !== "" && unit !== "" ? Number(qty) * Number(unit) : "");
          const notes = String(it["規格與備註"] || it.notes || it["備註"] || "").trim();
          const flags = detectDeliveryFlags(`${name} ${notes}`);
          return {
            所屬分區: String(it["所屬分區"] || it.zone || it["分區"] || "").trim(),
            細項名稱: name,
            數量: qty,
            單價: unit,
            內部估計費用: cost,
            規格與備註: notes,
            需給檔: it["需給檔"] !== undefined ? !!it["需給檔"] : flags.needFile,
            需印刷: it["需印刷"] !== undefined ? !!it["需印刷"] : flags.needPrint,
          };
        })
        .filter(Boolean);

      const estSum = items.reduce((a, x) => a + (num(x["內部估計費用"]) || num(x["數量"]) * num(x["單價"])), 0);
      return {
        案件名稱: String(obj["案件名稱"] || obj["案件"] || obj.title || obj.project || "新匯入案件").trim(),
        窗口名稱: String(obj["窗口名稱"] || obj["窗口"] || obj.contact || "").trim(),
        公司抬頭: String(obj["公司抬頭"] || obj["公司"] || obj["單位"] || obj.company || "").trim(),
        交期: normalizeFlexDate(obj["交期"] || obj["預計死線"] || obj.deadline || obj.dueDate || ""),
        實際對外報價: obj["實際對外報價"] ?? obj["報價"] ?? obj.quote ?? (estSum || ""),
        客戶討論備註: String(obj["客戶討論備註"] || obj["備註"] || obj.notes || "").trim(),
        items,
      };
    } catch (e) {
      // 若不是合法 JSON，往下走純文字條列解析
    }
  }

  // 2. 純文字 / Gemini Markdown 清單解析
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const draft = {
    案件名稱: "",
    窗口名稱: "",
    公司抬頭: "",
    交期: "",
    實際對外報價: "",
    客戶討論備註: "",
    items: [],
  };

  let curZone = "";

  lines.forEach((line) => {
    const clean = line.replace(/\*\*/g, "").trim();

    // 專案欄位鍵值
    const metaMatch = clean.match(/^(案件名稱|案件|案名|專案名稱|專案|窗口名稱|窗口|公司抬頭|公司|單位|客戶|預計交期|交期|預計死線|死線|截止日?|實際對外報價|對外報價|總報價|報價|預算|備註|說明)\s*[:：]\s*(.+)$/);
    if (metaMatch) {
      const k = metaMatch[1];
      const v = metaMatch[2].trim();
      if (/案件|案名|專案/.test(k)) draft["案件名稱"] = v;
      else if (/窗口/.test(k)) draft["窗口名稱"] = v;
      else if (/公司|單位|客戶/.test(k)) draft["公司抬頭"] = v;
      else if (/交期|死線|截止/.test(k)) draft["交期"] = normalizeFlexDate(v) || v;
      else if (/報價|預算/.test(k)) draft["實際對外報價"] = Number(v.replace(/[^\d.]/g, "")) || "";
      else if (/備註|說明/.test(k)) draft["客戶討論備註"] = draft["客戶討論備註"] ? `${draft["客戶討論備註"]}\n${v}` : v;
      return;
    }

    // Markdown 一級標題視為案名
    if (/^#\s+/.test(clean) && !draft["案件名稱"]) {
      draft["案件名稱"] = clean.replace(/^#+\s+/, "").trim();
      return;
    }

    // 第二層分區標題：【A 主舞台區】 / ## D 沉浸空間 / [分區]
    const bracketZone = clean.match(/^[【\[]([^】\]]+)[】\]]$/);
    if (bracketZone) {
      curZone = bracketZone[1].trim();
      return;
    }
    if (/^#{2,4}\s+/.test(clean)) {
      curZone = clean.replace(/^#+\s+/, "").trim();
      return;
    }
    if (/^([A-Z]\s*[^\d$＄：:]+)[:：]$/.test(clean)) {
      curZone = clean.replace(/[:：]$/, "").trim();
      return;
    }

    // 細項條列（- / * / • / 1. / 1、）
    const bulletMatch = clean.match(/^(?:[-*•・]|(?:\d+[.、]))\s*(.+)$/);
    if (bulletMatch) {
      let body = bulletMatch[1].trim();
      let notes = "";

      // 括號內容當規格備註
      const parenMatch = body.match(/[（(]([^）)]+)[）)]/);
      if (parenMatch) {
        notes = parenMatch[1].trim();
        body = body.replace(parenMatch[0], " ").trim();
      }

      // 擷取數量（x3 / *3 / ×3）
      let qty = "";
      const qtyMatch = body.match(/[xX×*]\s*(\d+(?:\.\d+)?)/);
      if (qtyMatch) {
        qty = Number(qtyMatch[1]);
        body = body.replace(qtyMatch[0], " ").trim();
      }

      // 擷取金額（$3,000 / NT$3000 / 3000元）
      let price = "";
      const priceMatch = body.match(/(?:NT\$|NT|\$|＄)\s*([\d,]+(?:\.\d+)?)|([\d,]+)\s*元/i);
      if (priceMatch) {
        const rawP = (priceMatch[1] || priceMatch[2] || "").replace(/,/g, "");
        price = Number(rawP) || "";
        body = body.replace(priceMatch[0], " ").trim();
      }

      const name = body.replace(/\s+/g, " ").replace(/[｜|—\-]+$/, "").trim();
      if (!name) return;

      const unitPrice = price;
      const totalCost = qty !== "" && unitPrice !== "" ? qty * unitPrice : unitPrice;
      const flags = detectDeliveryFlags(`${name} ${notes}`);

      draft.items.push({
        所屬分區: curZone,
        細項名稱: name,
        數量: qty !== "" ? qty : price !== "" ? 1 : "",
        單價: unitPrice,
        內部估計費用: totalCost,
        規格與備註: notes,
        需給檔: flags.needFile,
        需印刷: flags.needPrint,
      });
      return;
    }

    // 第一行純文字若還沒有案名則當案名
    if (!draft["案件名稱"]) {
      draft["案件名稱"] = clean;
    }
  });

  if (!draft["案件名稱"] && draft.items.length) {
    draft["案件名稱"] = "未命名匯入案件";
  }
  if (!draft["實際對外報價"] && draft.items.length) {
    const sum = draft.items.reduce((a, x) => a + num(x["內部估計費用"]), 0);
    if (sum > 0) draft["實際對外報價"] = sum;
  }
  return draft["案件名稱"] ? draft : null;
}

function renderImportPreview() {
  const box = $("importPreviewBox");
  const raw = $("importRawInput").value;
  currentImportDraft = parseImportText(raw);

  if (!currentImportDraft) {
    box.innerHTML = `<div class="empty-state" style="padding:48px 12px;">貼上清單後將即時顯示解析結果</div>`;
    return;
  }

  const d = currentImportDraft;
  const itemSum = d.items.reduce((a, x) => a + num(x["內部估計費用"]), 0);

  const itemsHtml = d.items.length
    ? `<table class="data-table" style="margin-top:10px;">
         <thead>
           <tr>
             <th>分區 / 品項</th>
             <th style="text-align:right;">金額</th>
             <th style="text-align:center;">交檔</th>
             <th style="text-align:center;">印刷</th>
           </tr>
         </thead>
         <tbody>
           ${d.items
             .map(
               (it, idx) => `
                 <tr>
                   <td>
                     <div style="font-weight:500;">${esc(it["細項名稱"])}</div>
                     <div style="font-size:11px;color:var(--ink-secondary);">${esc([it["所屬分區"], it["規格與備註"]].filter(Boolean).join(" · "))}</div>
                   </td>
                   <td class="num" style="text-align:right;">${it["內部估計費用"] !== "" ? fmtMoney(it["內部估計費用"]) : "—"}</td>
                   <td style="text-align:center;"><input type="checkbox" data-imp-flag="${idx}" data-imp-key="需給檔" ${it["需給檔"] ? "checked" : ""} style="accent-color:var(--ink-primary);"/></td>
                   <td style="text-align:center;"><input type="checkbox" data-imp-flag="${idx}" data-imp-key="需印刷" ${it["需印刷"] ? "checked" : ""} style="accent-color:var(--ink-primary);"/></td>
                 </tr>
               `
             )
             .join("")}
         </tbody>
       </table>`
    : `<div style="margin-top:10px;font-size:12px;color:var(--ink-secondary);">未解析出細項（將建立為單件案）</div>`;

  box.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;">
      <label style="display:flex;flex-direction:column;gap:3px;">
        <span style="color:var(--ink-secondary);font-size:11px;">案名</span>
        <input class="input" data-imp-field="案件名稱" value="${esc(d["案件名稱"])}" style="height:28px;font-size:12px;" />
      </label>
      <label style="display:flex;flex-direction:column;gap:3px;">
        <span style="color:var(--ink-secondary);font-size:11px;">交期 (YYYY-MM-DD)</span>
        <input class="input num" data-imp-field="交期" value="${esc(d["交期"])}" placeholder="2026-12-31" style="height:28px;font-size:12px;" />
      </label>
      <label style="display:flex;flex-direction:column;gap:3px;">
        <span style="color:var(--ink-secondary);font-size:11px;">窗口</span>
        <input class="input" data-imp-field="窗口名稱" value="${esc(d["窗口名稱"])}" placeholder="如：永日" style="height:28px;font-size:12px;" />
      </label>
      <label style="display:flex;flex-direction:column;gap:3px;">
        <span style="color:var(--ink-secondary);font-size:11px;">單位 / 公司抬頭</span>
        <input class="input" data-imp-field="公司抬頭" value="${esc(d["公司抬頭"])}" placeholder="如：台日協會" style="height:28px;font-size:12px;" />
      </label>
      <label style="display:flex;flex-direction:column;gap:3px;">
        <span style="color:var(--ink-secondary);font-size:11px;">對外報價</span>
        <input class="input num" type="number" data-imp-field="實際對外報價" value="${esc(d["實際對外報價"])}" placeholder="0" style="height:28px;font-size:12px;" />
      </label>
      <div style="display:flex;flex-direction:column;justify-content:flex-end;padding-bottom:4px;">
        <span style="color:var(--ink-secondary);font-size:11px;">細項估價合計</span>
        <span class="num" style="font-weight:500;">${fmtMoney(itemSum)}（${d.items.length} 筆）</span>
      </div>
    </div>
    ${itemsHtml}
  `;

  box.querySelectorAll("[data-imp-field]").forEach((inp) => {
    inp.addEventListener("input", () => {
      if (!currentImportDraft) return;
      const f = inp.dataset.impField;
      currentImportDraft[f] = f === "實際對外報價" ? (inp.value !== "" ? Number(inp.value) : "") : inp.value.trim();
    });
  });

  box.querySelectorAll("[data-imp-flag]").forEach((cb) => {
    cb.addEventListener("change", () => {
      const i = Number(cb.dataset.impFlag);
      const k = cb.dataset.impKey;
      if (currentImportDraft && currentImportDraft.items[i]) {
        currentImportDraft.items[i][k] = cb.checked;
      }
    });
  });
}

async function commitParsedProject(draft) {
  if (!draft || !draft["案件名稱"]) throw new Error("請確認至少包含案件名稱");

  const projRes = await apiPost("createProject", {
    案件名稱: draft["案件名稱"],
    窗口名稱: draft["窗口名稱"] || "",
    公司抬頭: draft["公司抬頭"] || "",
    案件進度: "進行中",
    實際對外報價: draft["實際對外報價"] || "",
    接案日期: todayYMD(),
    預計死線: draft["交期"] || "",
    客戶討論備註: draft["客戶討論備註"] || "",
  });

  const createdProj = projRes.data;
  const pid = createdProj["Project_ID"];

  for (let i = 0; i < draft.items.length; i++) {
    const it = draft.items[i];
    await apiPost("createItem", {
      Project_ID: pid,
      所屬分區: it["所屬分區"] || "",
      細項名稱: it["細項名稱"],
      數量: it["數量"],
      單價: it["單價"],
      內部估計費用: it["內部估計費用"],
      規格與備註: it["規格與備註"] || "",
      是否完成: false,
      需給檔: !!it["需給檔"],
      已給檔: false,
      需印刷: !!it["需印刷"],
      已印刷: false,
      recalcEstimate: i === draft.items.length - 1,
    });
  }

  await loadAllData();
  return createdProj;
}

async function handleCommitImportModal() {
  if (!currentImportDraft) return showToast("請先貼上專案清單", "warning");
  const btn = $("importCommitBtn");
  btn.disabled = true;
  btn.textContent = "寫入中...";
  try {
    const created = await commitParsedProject(currentImportDraft);
    closeModal("importModal");
    $("importRawInput").value = "";
    currentImportDraft = null;
    showToast(`已建立「${created["案件名稱"]}」`, "success");
    openDrawer(created["Project_ID"]);
  } catch (err) {
    showToast("匯入失敗：" + err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "確認寫入案件表";
  }
}

// ==================== 零成本本地「AI 業務助理」對話引擎 ====================

const assistantStore = {
  seq: 1,
  drafts: new Map(),
  copyTexts: new Map(),
  invoiceSets: new Map(),
};

function openAssistant() {
  $("assistantDrawer").classList.add("open");
  $("assistantDrawer").setAttribute("aria-hidden", "false");
  if (!$("assistantMessages").children.length) initAssistantWelcome();
  setTimeout(() => $("assistantInput").focus(), 180);
}

function closeAssistant() {
  $("assistantDrawer").classList.remove("open");
  $("assistantDrawer").setAttribute("aria-hidden", "true");
}

function toggleAssistant() {
  if ($("assistantDrawer").classList.contains("open")) closeAssistant();
  else openAssistant();
}

function initAssistantWelcome() {
  appendBotBubble(
    "您好，我是內建業務助理（直接檢索本機已載入的案件與單價資料庫，零外部費用）。\n您可以點上方快捷鍵，或直接詢問：\n• 永日還有多少沒收\n• 本週交期 / 待印刷 / 待交檔\n• 背板單價 / 海報報價\n• 永日請款文字\n• 直接貼上 Gemini 清單一鍵建案"
  );
}

function appendUserBubble(text) {
  const wrap = $("assistantMessages");
  const row = document.createElement("div");
  row.className = "msg-row user";
  row.innerHTML = `<div class="msg-bubble">${esc(text)}</div>`;
  wrap.appendChild(row);
  wrap.scrollTop = wrap.scrollHeight;
}

function formatAssistantTextHtml(text) {
  const escaped = esc(text);
  // 自動將 [P2026-001] 或 P2026-001 轉成可點擊開啟抽屜的按鈕
  return escaped.replace(/\[?(P\d{4}-\d{3,})\]?/g, (_, pid) => {
    return `<button class="ai-proj-chip" type="button" data-open-drawer="${pid}">${pid}</button>`;
  });
}

function appendBotBubble(text, extraHtml = "") {
  const wrap = $("assistantMessages");
  const row = document.createElement("div");
  row.className = "msg-row bot";
  row.innerHTML = `<div class="msg-bubble">${formatAssistantTextHtml(text)}${extraHtml}</div>`;
  wrap.appendChild(row);
  wrap.scrollTop = wrap.scrollHeight;
}

// 嚴格隱私去識別化：絕不傳送電話、Email、地址、統編、匯款帳號或私人討論備註
function buildSanitizedAiContext() {
  return state.projects.map((p) => {
    const pid = p["Project_ID"];
    const pay = computePayInfo(p);
    const pItems = getProjectItems(pid).map((it) => ({
      分區: it["所屬分區"] || "",
      品項名稱: it["細項名稱"] || "",
      數量: it["數量"] !== "" ? Number(it["數量"]) : "",
      單價: it["單價"] !== "" ? Number(it["單價"]) : "",
      交檔完成: !!it["已給檔"],
      印刷完成: !!it["已印刷"],
    }));
    return {
      案件編號: pid,
      案件名稱: p["案件名稱"] || "",
      公司抬頭: p["公司抬頭"] || "",
      案件進度: p["案件進度"] || "",
      交期: p["預計死線"] || "",
      是否急件: isProjectUrgent(p),
      實際對外報價: num(p["實際對外報價"]),
      已收款項: num(p["已收款項"]),
      未收餘額: pay.balance,
      印刷金額: p["我方印刷"] || num(p["印刷金額"]) > 0 ? num(p["印刷金額"]) : 0,
      印刷日: p["印刷日"] || "",
      設計細項: pItems,
    };
  });
}

function renderAiConfigStatus() {
  const dot = $("aiConfigStatusDot");
  const txt = $("aiConfigStatusText");
  const chk = $("prefAiEnabled");
  const cfg = state.aiConfig || { enabled: true, hasKey: false };
  if (chk) chk.checked = cfg.enabled !== false;
  if (!dot || !txt) return;
  if (!cfg.enabled) {
    dot.style.background = "var(--ink-muted)";
    txt.textContent = "雲端 AI 助理：已停用（僅使用離線檢索）";
  } else if (cfg.hasKey) {
    dot.style.background = "var(--st-done)";
    txt.textContent = "雲端 AI 助理：已啟用（金鑰已安全託管）";
  } else {
    dot.style.background = "var(--st-pending)";
    txt.textContent = "雲端 AI 助理：已開啟，尚未設定後端金鑰";
  }
}

async function callGeminiAssistant(userPrompt) {
  const cfg = state.aiConfig || { enabled: true, hasKey: false };
  if (!cfg.enabled || !cfg.hasKey) return null;

  const summaryData = buildSanitizedAiContext();
  const systemPrompt =
    "你是「宅在家 × 企劃設計 MARCOM & DESIGN」的商業設計專案幕僚。" +
    "請使用台灣繁體中文回答，語氣精簡俐落、直接條列重點、禁止寒暄與廢話。" +
    "系統日期為 " +
    todayYMD() +
    "。當使用者輸入模糊關鍵字（如案件簡稱、品項、金額、未收款或這週要交什麼）時，" +
    "請根據提供的去識別化案件摘要作答；若命中多筆相似案件，請主動條列並反問確認是哪一筆。" +
    "提及任何案件時，請務必附上其案件編號格式如 [P2026-001]，以便前端渲染點擊開啟。";

  const userText = `【目前非敏感案件摘要 JSON】\n${JSON.stringify(summaryData)}\n\n【使用者提問】\n${userPrompt}`;
  const res = await apiPost("askGemini", { systemPrompt, userText });
  if (res && res.status === "disabled") {
    state.aiConfig.enabled = false;
    renderAiConfigStatus();
    return null;
  }
  return res && res.reply ? String(res.reply).trim() : null;
}

function handoffProjectsToInvoice(pids) {
  const targets = state.projects.filter((p) => pids.includes(p["Project_ID"]));
  if (!targets.length) return;
  state.invSelectedIds = new Set(pids);
  state.invMergeByProject = targets.length > 1;
  state.invMergeByZone = false;
  state.invDraftRows = null;
  state.invDraftDirty = false;
  state.invPaginate = false;
  state.invPage = 1;

  const f = targets[0];
  const cObj = state.clients.find((c) => c["窗口名稱"] === f["窗口名稱"]);
  $("invCompany").value = (cObj && cObj["公司抬頭"]) || f["公司抬頭"] || f["窗口名稱"] || "";
  $("invDefaultRemark").value = f["公司抬頭"] || (cObj && cObj["備註簡稱"]) || f["窗口名稱"] || "";
  $("invDocTitle").value = targets.length === 1 ? f["案件名稱"] : `${$("invCompany").value || "合併"}請款單`;

  switchView("invoices");
  renderInvoiceChecklist();
  renderInvoiceDraftList();
  renderInvoiceCanvas();
  showToast(`已帶入 ${targets.length} 筆案件至請款單`, "success");
}

function findMentionedClientOrUnit(text) {
  const names = new Set();
  state.clients.forEach((c) => {
    if (c["窗口名稱"]) names.add(c["窗口名稱"]);
    if (c["公司抬頭"]) names.add(c["公司抬頭"]);
  });
  state.projects.forEach((p) => {
    if (p["窗口名稱"]) names.add(p["窗口名稱"]);
    if (p["公司抬頭"]) names.add(p["公司抬頭"]);
  });
  // 最長優先比對，避免短詞誤判
  const sorted = Array.from(names).sort((a, b) => b.length - a.length);
  return sorted.find((n) => n && text.includes(n)) || "";
}

function sendAssistantInput() {
  const inp = $("assistantInput");
  const text = inp.value.trim();
  if (!text) return;
  inp.value = "";
  handleAssistantQuery(text);
}

async function handleAssistantQuery(rawText) {
  const text = String(rawText || "").trim();
  if (!text) return;
  appendUserBubble(text);

  // 1. 偵測是否直接貼入多行清單或 JSON 建案
  const isMultiLineList =
    text.startsWith("{") ||
    text.startsWith("[") ||
    (text.includes("\n") && /(?:^|\n)\s*(?:案件|案名|交期|[-*•]|\d+[.、]|【)/m.test(text));
  if (isMultiLineList) {
    const parsed = parseImportText(text);
    if (parsed && (parsed.items.length > 0 || parsed["交期"] || parsed["實際對外報價"])) {
      const id = `draft_${assistantStore.seq++}`;
      assistantStore.drafts.set(id, parsed);
      const sum = parsed.items.reduce((a, x) => a + num(x["內部估計費用"]), 0);
      const itemsHtml = parsed.items.length
        ? `<ul class="msg-list">${parsed.items
            .map(
              (it) =>
                `<li><span>${esc(it["所屬分區"] ? `${it["所屬分區"]}｜${it["細項名稱"]}` : it["細項名稱"])}</span><span class="num">${it["內部估計費用"] !== "" ? fmtMoney(it["內部估計費用"]) : "—"}</span></li>`
            )
            .join("")}</ul>`
        : "";
      const actionHtml = `<div class="msg-actions"><button class="btn btn-primary btn-sm" type="button" data-assist-commit-id="${id}">確認寫入案件表</button></div>`;
      appendBotBubble(
        `已解析出專案「${parsed["案件名稱"]}」\n窗口／單位：${[parsed["窗口名稱"], parsed["公司抬頭"]].filter(Boolean).join(" / ") || "未填"}\n交期：${parsed["交期"] || "未填"}｜報價：${fmtMoney(parsed["實際對外報價"], true)}｜細項：${parsed.items.length} 筆（合計 ${fmtMoney(sum)}）`,
        itemsHtml + actionHtml
      );
      return;
    }
  }

  const mentionedClient = findMentionedClientOrUnit(text);

  // 2. 生成 LINE 請款文字 / 對帳單
  if (/請款文字|對帳單|對帳文字|line/i.test(text)) {
    if (!mentionedClient) {
      const clientsWithUnpaid = Array.from(
        new Set(
          state.projects
            .filter((p) => computePayInfo(p).balance > 0)
            .map((p) => p["窗口名稱"] || p["公司抬頭"])
            .filter(Boolean)
        )
      );
      if (!clientsWithUnpaid.length) {
        appendBotBubble("目前所有案件皆已收款結清，沒有需要生成對帳單的客戶。");
        return;
      }
      const chips = `<div class="msg-actions">${clientsWithUnpaid
        .map((c) => `<button class="btn btn-sm" type="button" data-assist-line-client="${esc(c)}">${esc(c)} 對帳文字</button>`)
        .join("")}</div>`;
      appendBotBubble("請點選要生成 LINE 請款對帳文字的窗口或單位：", chips);
      return;
    }

    const unpaid = state.projects.filter(
      (p) => (p["窗口名稱"] === mentionedClient || p["公司抬頭"] === mentionedClient) && computePayInfo(p).balance > 0
    );
    if (!unpaid.length) {
      appendBotBubble(`「${mentionedClient}」目前沒有未收款案件，帳務已全數結清。`);
      return;
    }

    let total = 0;
    const lines = unpaid.map((p, i) => {
      const q = num(p["實際對外報價"]);
      const paid = num(p["已收款項"]);
      const bal = Math.max(0, q - paid);
      total += bal;
      return `${i + 1}. ${p["案件名稱"]}${p["公司抬頭"] && p["公司抬頭"] !== mentionedClient ? `（${p["公司抬頭"]}）` : ""}：${fmtMoney(bal)}${paid > 0 ? `（報價 ${fmtPlain(q)}，已收 ${fmtPlain(paid)}）` : ""}`;
    });
    const copyText = [
      `${mentionedClient} 您好，提供近期設計案件對帳明細如下：`,
      "",
      ...lines,
      "",
      `待收合計：${fmtMoney(total)}`,
      "再麻煩協助確認，謝謝您。",
      "— 宅在家 × 企劃設計 MARCOM & DESIGN",
    ].join("\n");

    const cid = `copy_${assistantStore.seq++}`;
    assistantStore.copyTexts.set(cid, copyText);
    const invId = `inv_${assistantStore.seq++}`;
    assistantStore.invoiceSets.set(invId, unpaid.map((p) => p["Project_ID"]));

    appendBotBubble(
      `已為「${mentionedClient}」組裝商務對帳文案（共 ${unpaid.length} 件，待收 ${fmtMoney(total)}）：`,
      `<div class="msg-quote-box">${esc(copyText)}</div><div class="msg-actions"><button class="btn btn-primary btn-sm" type="button" data-assist-copy-id="${cid}">一鍵複製</button><button class="btn btn-sm" type="button" data-assist-inv-id="${invId}">一鍵開立請款單</button></div>`
    );
    return;
  }

  // 3. 查詢未收款 / 帳務
  if (/未收|沒收|還沒收|欠款|餘額|帳款|帳務|請款/.test(text)) {
    const unpaid = state.projects.filter((p) => {
      if (computePayInfo(p).balance <= 0) return false;
      if (mentionedClient) {
        return p["窗口名稱"] === mentionedClient || p["公司抬頭"] === mentionedClient;
      }
      return true;
    });

    if (!unpaid.length) {
      appendBotBubble(mentionedClient ? `「${mentionedClient}」目前沒有未收款案件。` : "目前沒有未收款案件，全部帳務已結清。");
      return;
    }

    const total = unpaid.reduce((a, p) => a + computePayInfo(p).balance, 0);
    const invId = `inv_${assistantStore.seq++}`;
    assistantStore.invoiceSets.set(invId, unpaid.map((p) => p["Project_ID"]));

    const listHtml = `<ul class="msg-list">${unpaid
      .map((p) => {
        const bal = computePayInfo(p).balance;
        return `<li><button class="msg-link" type="button" data-assist-open-proj="${esc(p["Project_ID"])}">${esc(p["案件名稱"])}</button><span class="num">${fmtMoney(bal)}</span></li>`;
      })
      .join("")}</ul>`;
    const actionsHtml = `<div class="msg-actions"><button class="btn btn-primary btn-sm" type="button" data-assist-inv-id="${invId}">一鍵開立請款單</button>${
      mentionedClient ? `<button class="btn btn-sm" type="button" data-assist-line-client="${esc(mentionedClient)}">生成對帳文字</button>` : ""
    }</div>`;

    appendBotBubble(
      `${mentionedClient ? `「${mentionedClient}」` : "全站"}共有 ${unpaid.length} 件未收款案件，合計未收餘額 ${fmtMoney(total)}：`,
      listHtml + actionsHtml
    );
    return;
  }

  // 4. 查詢交期 / 待印刷 / 待交檔
  if (/交期|本週|急件|待印刷|待交檔|印刷|交檔|死線/.test(text)) {
    const closedSet = new Set(state.statuses.filter((s) => s["自動補填結案日"]).map((s) => s["進度名稱"]));

    if (/待印刷|印刷/.test(text) || /待交檔|交檔/.test(text)) {
      const checkPrint = /印刷/.test(text);
      const label = checkPrint ? "待印刷" : "待交檔";
      const keyNeed = checkPrint ? "需印刷" : "需給檔";
      const keyDone = checkPrint ? "已印刷" : "已給檔";

      const pMap = new Map(state.projects.map((p) => [p["Project_ID"], p]));
      const pendingItems = state.items.filter((it) => {
        const p = pMap.get(it["Project_ID"]);
        const isClosed = p ? closedSet.has(p["案件進度"]) : false;
        return (it[keyNeed] && !it[keyDone]) || (!isClosed && !it[keyDone]);
      });

      if (!pendingItems.length) {
        appendBotBubble(`目前沒有${label}的製作物細項。`);
        return;
      }

      const shown = pendingItems.slice(0, 14);
      const listHtml = `<ul class="msg-list">${shown
        .map((it) => {
          const p = pMap.get(it["Project_ID"]);
          return `<li><button class="msg-link" type="button" data-assist-open-proj="${esc(it["Project_ID"])}">${esc(p ? p["案件名稱"] : "")}｜${esc(it["細項名稱"])}</button><span style="color:var(--ink-secondary);">${esc(it["所屬分區"] || label)}</span></li>`;
        })
        .join("")}</ul>`;
      appendBotBubble(
        `共有 ${pendingItems.length} 筆${label}細項${pendingItems.length > shown.length ? `（先顯示前 ${shown.length} 筆）` : ""}：`,
        listHtml
      );
      return;
    }

    // 查詢近期交期案件
    const active = state.projects
      .filter((p) => !closedSet.has(p["案件進度"]))
      .sort((a, b) => (a["預計死線"] || "9999-99-99").localeCompare(b["預計死線"] || "9999-99-99"));

    if (!active.length) {
      appendBotBubble("目前沒有進行中的案件交期。");
      return;
    }

    const listHtml = `<ul class="msg-list">${active
      .map((p) => {
        const pItems = getProjectItems(p["Project_ID"]);
        const undone = pItems.filter((it) => !it["是否完成"]).length;
        return `<li><button class="msg-link" type="button" data-assist-open-proj="${esc(p["Project_ID"])}">${esc(p["案件名稱"])}</button><span class="num">${esc(p["預計死線"] || "未排期")} · 未完 ${undone}</span></li>`;
      })
      .join("")}</ul>`;
    appendBotBubble(`目前進行中案件共 ${active.length} 件（依交期由近到遠排序）：`, listHtml);
    return;
  }

  // 5. 查詢歷史報價單價
  if (/單價|報價|行情|估價|查歷史/.test(text)) {
    const kw = text
      .replace(/查歷史|歷史|單價|報價|行情|估價|多少錢|多少|請問|幫我查|的/g, "")
      .trim();

    if (!kw) {
      const samples = ["主視覺", "海報", "背板", "立牌", "手冊", "信封", "插畫", "桌牌"];
      const chips = `<div class="msg-actions">${samples
        .map((s) => `<button class="btn btn-sm" type="button" data-assist-price-kw="${s}">${s}</button>`)
        .join("")}</div>`;
      appendBotBubble("請輸入品項關鍵字（例如「背板單價」），或直接點選常見設計品項查詢歷史價格：", chips);
      return;
    }

    const kwLow = kw.toLowerCase();
    const pMap = new Map(state.projects.map((p) => [p["Project_ID"], p]));
    const matched = state.items.filter((it) =>
      `${it["細項名稱"]} ${it["所屬分區"]} ${it["規格與備註"]}`.toLowerCase().includes(kwLow)
    );

    if (!matched.length) {
      appendBotBubble(`歷史細項庫中找不到包含「${kw}」的紀錄，建議換個較短的關鍵字（如海報、立牌、手冊）。`);
      return;
    }

    const prices = matched
      .map((it) => num(it["內部估計費用"]) || num(it["數量"]) * num(it["單價"]))
      .filter((v) => v > 0);
    const avg = prices.length ? prices.reduce((a, b) => a + b, 0) / prices.length : 0;
    const statsLine = prices.length
      ? `最低 ${fmtMoney(Math.min(...prices))}｜最高 ${fmtMoney(Math.max(...prices))}｜平均 ${fmtMoney(avg)}`
      : "尚無金額紀錄";

    const listHtml = `<ul class="msg-list">${matched
      .slice(0, 12)
      .map((it) => {
        const p = pMap.get(it["Project_ID"]);
        const c = num(it["內部估計費用"]) || num(it["數量"]) * num(it["單價"]);
        return `<li><button class="msg-link" type="button" data-assist-open-proj="${esc(it["Project_ID"])}">${esc(it["細項名稱"])}（${esc(p ? p["案件名稱"] : "")}）</button><span class="num">${c ? fmtMoney(c) : "—"}</span></li>`;
      })
      .join("")}</ul>`;

    appendBotBubble(`「${kw}」共找到 ${matched.length} 筆歷史紀錄：\n${statsLine}`, listHtml);
    return;
  }

  // 6. 優先透過 Apps Script 後端安全代轉隱私過濾版 Gemini 2.5 Flash 智慧推理
  const aiReady = state.aiConfig && state.aiConfig.enabled && state.aiConfig.hasKey;
  if (aiReady) {
    const wrap = $("assistantMessages");
    const loadingRow = document.createElement("div");
    loadingRow.className = "msg-row bot";
    loadingRow.innerHTML = `<div class="msg-bubble" style="color:var(--ink-secondary);">Gemini 思考中...</div>`;
    wrap.appendChild(loadingRow);
    wrap.scrollTop = wrap.scrollHeight;
    try {
      const reply = await callGeminiAssistant(text);
      loadingRow.remove();
      if (reply) {
        appendBotBubble(reply);
        return;
      }
    } catch (err) {
      loadingRow.remove();
      appendBotBubble(`（Gemini 暫時無法連線：${err.message}，自動切換為本機離線檢索）`);
    }
  }

  // 7. 本機離線泛用關鍵字智慧檢索（直接搜客戶、案名或品項）
  const low = text.toLowerCase();
  const matchedProjs = state.projects.filter((p) =>
    `${p["案件名稱"]} ${p["窗口名稱"]} ${p["公司抬頭"]} ${p["客戶討論備註"]}`.toLowerCase().includes(low)
  );
  if (matchedProjs.length) {
    const listHtml = `<ul class="msg-list">${matchedProjs
      .slice(0, 10)
      .map((p) => {
        const pay = computePayInfo(p);
        return `<li><button class="msg-link" type="button" data-assist-open-proj="${esc(p["Project_ID"])}">${esc(p["案件名稱"])}</button><span class="num">${fmtMoney(p["實際對外報價"], true)} · ${esc(pay.label)}</span></li>`;
      })
      .join("")}</ul>`;
    appendBotBubble(`找到 ${matchedProjs.length} 件與「${text}」相關的案件：`, listHtml);
    return;
  }

  appendBotBubble(
    `找不到與「${text}」直接相符的資料。您可以試試：\n• 查未收款\n• 本週交期 / 待印刷 / 待交檔\n• 海報單價\n• 永日請款文字`
  );
}

// ==================== 一鍵「複製歷史案件為模板」 ====================

function openCloneProjectModal() {
  const src = state.projects.find((p) => p["Project_ID"] === state.activeProjectId);
  if (!src) return;
  const items = getProjectItems(src["Project_ID"]);

  $("cloneName").value = `${src["案件名稱"]} (複製)`;
  $("cloneContact").value = src["窗口名稱"] || "";
  $("cloneCompany").value = src["公司抬頭"] || "";
  $("cloneQuote").value = src["實際對外報價"] !== "" ? src["實際對外報價"] : "";
  $("cloneStartDate").value = todayYMD();
  $("cloneDeadline").value = "";
  $("cloneNotes").value = src["客戶討論備註"] || "";

  const closedSet = new Set(state.statuses.filter((s) => s["自動補填結案日"]).map((s) => s["進度名稱"]));
  const defStatus =
    state.statuses.find((s) => s["進度名稱"] === "進行中")?.["進度名稱"] ||
    state.statuses.find((s) => !closedSet.has(s["進度名稱"]))?.["進度名稱"] ||
    (state.statuses[0] && state.statuses[0]["進度名稱"]) ||
    "進行中";
  $("cloneStatus").innerHTML = state.statuses
    .map((s) => `<option value="${esc(s["進度名稱"])}">${esc(s["進度名稱"])}</option>`)
    .join("");
  $("cloneStatus").value = defStatus;

  const box = $("cloneItemsChecklist");
  if (!items.length) {
    box.innerHTML = `<div class="empty-state" style="padding:32px 12px;">原案件尚無設計細項</div>`;
  } else {
    box.innerHTML = items
      .map((it, idx) => {
        const cost = it["內部估計費用"] !== "" ? num(it["內部估計費用"]) : num(it["數量"]) * num(it["單價"]);
        const flags = [it["需給檔"] ? "交檔" : "", it["需印刷"] ? "印刷" : ""].filter(Boolean).join(" / ");
        return `
          <label style="display:flex;align-items:flex-start;gap:8px;padding:7px 8px;border-bottom:1px solid var(--border);cursor:pointer;font-size:12px;">
            <input type="checkbox" data-clone-item="${esc(it["Item_ID"])}" data-idx="${idx}" checked style="margin-top:2px;accent-color:var(--ink-primary);" />
            <div style="flex:1;min-width:0;">
              <div style="font-weight:500;">${esc(it["細項名稱"])}</div>
              <div style="color:var(--ink-secondary);font-size:11px;">
                ${esc([it["所屬分區"], flags, it["規格與備註"]].filter(Boolean).join(" · ") || "一般細項")}
              </div>
            </div>
            <span class="num" style="color:var(--ink-secondary);">${cost > 0 ? fmtMoney(cost) : "—"}</span>
          </label>
        `;
      })
      .join("");
  }

  openModal("cloneProjectModal");
}

async function handleConfirmCloneProject(e) {
  e.preventDefault();
  const src = state.projects.find((p) => p["Project_ID"] === state.activeProjectId);
  if (!src) return;
  const newName = $("cloneName").value.trim();
  if (!newName) return showToast("請填寫新案件名稱", "warning");

  const srcItems = getProjectItems(src["Project_ID"]);
  const checkedIds = new Set(
    Array.from(document.querySelectorAll("[data-clone-item]:checked")).map((cb) => cb.dataset.cloneItem)
  );
  const pickedItems = srcItems.filter((it) => checkedIds.has(it["Item_ID"]));

  const btn = $("cloneConfirmBtn");
  btn.disabled = true;
  btn.textContent = "建立中...";

  try {
    const res = await apiPost("createProject", {
      案件名稱: newName,
      窗口名稱: $("cloneContact").value.trim(),
      公司抬頭: $("cloneCompany").value.trim(),
      案件進度: $("cloneStatus").value || "進行中",
      實際對外報價: $("cloneQuote").value !== "" ? Number($("cloneQuote").value) : "",
      已收款項: 0,
      接案日期: $("cloneStartDate").value.trim() || todayYMD(),
      預計死線: $("cloneDeadline").value.trim(),
      結案日期: "",
      客戶討論備註: $("cloneNotes").value.trim(),
    });

    const createdProj = res.data;
    const newPid = createdProj["Project_ID"];

    for (let i = 0; i < pickedItems.length; i++) {
      const it = pickedItems[i];
      await apiPost("createItem", {
        Project_ID: newPid,
        所屬分區: it["所屬分區"] || "",
        細項名稱: it["細項名稱"],
        數量: it["數量"] !== "" ? it["數量"] : "",
        單價: it["單價"] !== "" ? it["單價"] : "",
        內部估計費用: it["內部估計費用"] !== "" ? it["內部估計費用"] : "",
        規格與備註: it["規格與備註"] || "",
        是否完成: false,
        需給檔: !!it["需給檔"],
        已給檔: false,
        需印刷: !!it["需印刷"],
        已印刷: false,
        recalcEstimate: i === pickedItems.length - 1,
      });
    }

    await loadAllData();
    closeModal("cloneProjectModal");
    showToast(`已建立複製案件「${newName}」`, "success");
    openDrawer(newPid);
  } catch (err) {
    showToast("複製建立失敗：" + err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "確認建立新案";
  }
}

// ==================== 全庫 JSON 冷備份與唯讀預覽 ====================

function exportFullBackupJson() {
  const ymd = todayYMD().replace(/-/g, "");
  const payload = {
    app: "宅在家 × 企劃設計 MARCOM & DESIGN",
    exportedAt: new Date().toISOString(),
    counts: {
      clients: state.clients.length,
      projects: state.projects.length,
      items: state.items.length,
      statuses: state.statuses.length,
    },
    data: {
      Clients: state.clients,
      Projects: state.projects,
      Items: state.items,
      Statuses: state.statuses,
    },
    studioSettings: {
      studioProfile: state.studioProfile,
      defaultQuoteTerms: localStorage.getItem(KEYS.QUOTE_TERMS) || DEFAULT_QUOTE_TERMS,
    },
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `宅在家案件庫備份_${ymd}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast(`已下載宅在家案件庫備份_${ymd}.json`, "success");
}

let loadedBackupPayload = null;

function handleLoadBackupJsonFile(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || "{}"));
      const data = parsed.data || parsed;
      const projects = Array.isArray(data.Projects) ? data.Projects : [];
      const items = Array.isArray(data.Items) ? data.Items : [];
      const clients = Array.isArray(data.Clients) ? data.Clients : [];
      const statuses = Array.isArray(data.Statuses) ? data.Statuses : [];

      if (!projects.length && !items.length && !clients.length) {
        return showToast("備份檔格式不符或無資料", "error");
      }

      loadedBackupPayload = { clients, projects, items, statuses };

      const exportedStr = parsed.exportedAt ? parsed.exportedAt.slice(0, 16).replace("T", " ") : "未知時間";
      $("backupPreviewMeta").innerHTML = `
        <div class="rep-metric"><small>備份時間</small><strong class="num" style="font-size:14px;">${esc(exportedStr)}</strong></div>
        <div class="rep-metric"><small>主案件數</small><strong class="num">${projects.length}</strong></div>
        <div class="rep-metric"><small>設計細項</small><strong class="num">${items.length}</strong></div>
        <div class="rep-metric"><small>窗口 / 標籤</small><strong class="num">${clients.length} / ${statuses.length}</strong></div>
      `;

      const itemCountMap = new Map();
      items.forEach((it) => {
        const pid = it["Project_ID"];
        itemCountMap.set(pid, (itemCountMap.get(pid) || 0) + 1);
      });

      $("backupPreviewBody").innerHTML = projects.length
        ? projects
            .map((p) => {
              const cnt = itemCountMap.get(p["Project_ID"]) || 0;
              return `
                <tr>
                  <td class="num">${esc(p["Project_ID"] || "—")}</td>
                  <td style="font-weight:500;">${esc(p["案件名稱"] || "—")}</td>
                  <td>${esc([p["窗口名稱"], p["公司抬頭"]].filter(Boolean).join(" / ") || "—")}</td>
                  <td>${esc(p["案件進度"] || "—")}</td>
                  <td class="num" style="text-align:right;">${fmtMoney(p["實際對外報價"], true)}</td>
                  <td class="num" style="text-align:right;">${fmtMoney(p["已收款項"])}</td>
                  <td class="num" style="text-align:right;">${cnt}</td>
                </tr>
              `;
            })
            .join("")
        : `<tr><td colspan="7" class="empty-state">備份檔中無案件紀錄</td></tr>`;

      openModal("backupPreviewModal");
      showToast("已開啟唯讀備份預覽", "success", 1800);
    } catch (err) {
      showToast("無法解析 JSON 備份檔：" + err.message, "error");
    }
  };
  reader.readAsText(file, "utf-8");
}

async function handleSafeMergeBackupToCloud() {
  if (!loadedBackupPayload) return showToast("請先載入備份檔", "warning");
  const { clients, projects, items } = loadedBackupPayload;
  const existingClients = new Set(state.clients.map((c) => (c["窗口名稱"] || "").trim()));
  const existingProjs = new Set(state.projects.map((p) => (p["案件名稱"] || "").trim()));

  const newClients = clients.filter((c) => (c["窗口名稱"] || "").trim() && !existingClients.has((c["窗口名稱"] || "").trim()));
  const newProjs = projects.filter((p) => (p["案件名稱"] || "").trim() && !existingProjs.has((p["案件名稱"] || "").trim()));

  if (!newClients.length && !newProjs.length) {
    return showToast("所有窗口與案件皆已存在於雲端，無須重複補入", "info", 3200);
  }

  if (!confirm(`即將安全補入 ${newClients.length} 筆新窗口、${newProjs.length} 件新案件及其細項至雲端（已存在的案件會自動跳過不覆蓋），確定繼續？`)) {
    return;
  }

  const btn = $("backupSafeMergeBtn");
  btn.disabled = true;
  let addedProjs = 0;
  let addedItems = 0;

  try {
    for (const c of newClients) {
      await apiPost("createClient", {
        窗口名稱: c["窗口名稱"],
        公司抬頭: c["公司抬頭"] || "",
        備註簡稱: c["備註簡稱"] || c["窗口名稱"],
        聯絡方式: c["聯絡方式"] || "",
        預設付款條件: c["預設付款條件"] || "",
        客戶備註: c["客戶備註"] || "",
      });
    }

    for (let pi = 0; pi < newProjs.length; pi++) {
      const p = newProjs[pi];
      btn.textContent = `補入中 (${pi + 1}/${newProjs.length})...`;
      const pRes = await apiPost("createProject", {
        案件名稱: p["案件名稱"],
        窗口名稱: p["窗口名稱"] || "",
        公司抬頭: p["公司抬頭"] || "",
        案件進度: p["案件進度"] || "已結案",
        實際對外報價: p["實際對外報價"] !== "" ? p["實際對外報價"] : "",
        已收款項: p["已收款項"] !== "" ? p["已收款項"] : 0,
        接案日期: p["接案日期"] || "",
        預計死線: p["預計死線"] || "",
        結案日期: p["結案日期"] || "",
        專案雲端資料夾連結: p["專案雲端資料夾連結"] || "",
        客戶討論備註: p["客戶討論備註"] || "",
        實支成本: p["實支成本"] !== undefined ? p["實支成本"] : "",
      });
      addedProjs++;

      const newPid = pRes.data && pRes.data["Project_ID"];
      const relItems = items.filter((it) => it["Project_ID"] === p["Project_ID"]);
      for (let ii = 0; ii < relItems.length; ii++) {
        const it = relItems[ii];
        await apiPost("createItem", {
          Project_ID: newPid,
          所屬分區: it["所屬分區"] || "",
          細項名稱: it["細項名稱"],
          數量: it["數量"] !== "" ? it["數量"] : "",
          單價: it["單價"] !== "" ? it["單價"] : "",
          內部估計費用: it["內部估計費用"] !== "" ? it["內部估計費用"] : "",
          規格與備註: it["規格與備註"] || "",
          是否完成: !!it["是否完成"],
          需給檔: !!it["需給檔"],
          已給檔: !!it["已給檔"],
          需印刷: !!it["需印刷"],
          已印刷: !!it["已印刷"],
          實支成本: it["實支成本"] !== undefined ? it["實支成本"] : "",
          recalcEstimate: ii === relItems.length - 1,
        });
        addedItems++;
      }
    }

    await loadAllData();
    closeModal("backupPreviewModal");
    showToast(`已安全補入 ${addedProjs} 件案件、${addedItems} 筆細項`, "success", 4000);
  } catch (err) {
    showToast("補入過程發生錯誤：" + err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "補入未重複案件到雲端";
  }
}

async function bootstrap() {
  applyTheme(state.theme);
  renderBrandLogos();
  probeLocalLogoFile();
  initSpeechRecognition();

  $("prefCalColorSelect").value = state.calColor;
  renderAiConfigStatus();
  if ($("sortSelect")) $("sortSelect").value = state.sortBy;
  $("loginApiUrl").value = state.apiUrl;
  $("settingApiUrl").value = state.apiUrl;
  $("settingToken").value = state.token;
  $("invDate").value = todayYMD();
  if ($("quoteValidUntil")) $("quoteValidUntil").value = addDaysYMD(todayYMD(), 14);
  syncStudioProfileInputs();
  const savedTerms = localStorage.getItem(KEYS.QUOTE_TERMS) || DEFAULT_QUOTE_TERMS;
  if ($("quoteTerms")) $("quoteTerms").value = savedTerms;
  if ($("prefDefaultQuoteTerms")) $("prefDefaultQuoteTerms").value = savedTerms;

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
