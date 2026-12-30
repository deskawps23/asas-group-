const VISIBILITY_STORAGE_KEY = "asas_super_admin_visibility_v1";

export const DEFAULT_MODULE_VISIBILITY = {
  nexus_workspace: "active",
  cycle_rups: "active",
  facility_setrika: "active",
  revenue_share_panel: "hidden_public"
};

const SENSITIVE_SHARE_KEYS = [
  "bagi_hasil",
  "bagiHasil",
  "revenue_share",
  "revenueShare",
  "share_percent",
  "sharePercent",
  "porsi_bagi_hasil",
  "komisi"
];

export function canViewRevenueShare(role = "") {
  const normalized = String(role || "").trim().toUpperCase();
  return normalized === "SUPER_ADMIN" || normalized === "CFO" || normalized === "DIREKTUR_KEUANGAN";
}

export function loadModuleVisibility() {
  try {
    const raw = localStorage.getItem(VISIBILITY_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_MODULE_VISIBILITY };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_MODULE_VISIBILITY, ...(parsed && typeof parsed === "object" ? parsed : {}) };
  } catch (err) {
    console.warn("[SuperAdminVisibility] Gagal membaca konfigurasi visibilitas:", err);
    return { ...DEFAULT_MODULE_VISIBILITY };
  }
}

export function saveModuleVisibility(actorRole = "", nextConfig = {}) {
  if (String(actorRole || "").trim().toUpperCase() !== "SUPER_ADMIN") {
    throw new Error("Hanya SUPER_ADMIN yang dapat mengubah visibilitas modul.");
  }
  const allowedStates = new Set(["active", "maintenance", "hidden_public"]);
  const current = loadModuleVisibility();
  const merged = { ...current };

  for (const [moduleKey, stateValue] of Object.entries(nextConfig || {})) {
    if (allowedStates.has(stateValue)) {
      merged[moduleKey] = stateValue;
    }
  }

  localStorage.setItem(VISIBILITY_STORAGE_KEY, JSON.stringify(merged));
  return merged;
}

export function sanitizePublicPayload(record, viewerRole = "") {
  if (!record || typeof record !== "object") return record;
  if (canViewRevenueShare(viewerRole)) {
    return { ...record };
  }
  const cloned = Array.isArray(record) ? [...record] : { ...record };
  for (const key of SENSITIVE_SHARE_KEYS) {
    if (key in cloned) {
      delete cloned[key];
    }
  }
  return cloned;
}

export function applyModuleVisibilityToDom(viewerRole = "", config = loadModuleVisibility()) {
  const elements = document.querySelectorAll("[data-module-id]");
  const isSuperAdmin = String(viewerRole || "").trim().toUpperCase() === "SUPER_ADMIN";

  elements.forEach((el) => {
    const modId = el.getAttribute("data-module-id");
    const state = config[modId] || "active";

    el.dataset.visibilityState = state;
    if (state === "hidden_public" && !isSuperAdmin) {
      el.setAttribute("hidden", "true");
      el.style.display = "none";
    } else if (state === "maintenance" && !isSuperAdmin) {
      el.removeAttribute("hidden");
      el.style.display = "";
      el.setAttribute("aria-disabled", "true");
      el.classList.add("is-maintenance");
    } else {
      el.removeAttribute("hidden");
      el.style.display = "";
      el.removeAttribute("aria-disabled");
      el.classList.remove("is-maintenance");
    }
  });
}
