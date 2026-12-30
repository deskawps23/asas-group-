import { supabase } from "./portal/portal/supabase-client.js";

function escapeHTML(val) {
  return String(val || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function createLeadershipCard(profile) {
  const card = document.createElement("article");
  card.className = "leadership-card";

  const name = escapeHTML(profile.full_name || profile.fullName || "ASAS Leadership");
  const pos = escapeHTML(profile.position || profile.role || "");
  const unit = escapeHTML(profile.business_unit || profile.businessUnit || "");
  const loc = escapeHTML(profile.location || profile.branch || "");
  const bio = escapeHTML(profile.bio || "");
  const photo = profile.photo_url || profile.photoUrl || "";

  card.innerHTML =
    (photo
      ? `<div class="leadership-card-photo"><img src="${escapeHTML(photo)}" alt="${name}" loading="lazy" /></div>`
      : `<div class="leadership-card-photo leadership-card-placeholder"><span>${name.slice(0, 2).toUpperCase()}</span></div>`) +
    `<div class="leadership-card-content">` +
      `<span class="leadership-status">Published</span>` +
      `<h3>${name}</h3>` +
      (pos ? `<p class="leadership-position">${pos}</p>` : "") +
      ((unit || loc)
        ? `<p class="leadership-meta">${[unit, loc].filter(Boolean).join(" · ")}</p>`
        : "") +
      (bio ? `<p class="leadership-bio">${bio}</p>` : "") +
    `</div>`;

  return card;
}

const gridMap = {
  "Board of Commissioners": "commissionersGrid",
  "Board of Directors": "directorsGrid",
  "General Manager": "gmGrid",
  "Manager": "managersGrid",
  "Branch Business Manager": "branchManagersGrid"
};

async function loadPublishedLeadership() {
  const fallbackContainer =
    document.getElementById("publishedLeadershipContainer") ||
    document.getElementById("leadershipGrid") ||
    document.querySelector(".leadership-grid") ||
    document.querySelector("main");

  try {
    const { data, error } = await supabase
      .from("leadership_profiles")
      .select("*")
      .eq("status", "published")
      .order("updated_at", { ascending: false });

    if (error) {
      throw error;
    }

    const rows = Array.isArray(data) ? data : [];
    const hasMappedGrids = Object.values(gridMap).some((id) => document.getElementById(id));

    if (hasMappedGrids) {
      Object.values(gridMap).forEach((id) => {
        const g = document.getElementById(id);
        if (g) g.innerHTML = "";
      });
    } else if (fallbackContainer) {
      fallbackContainer.innerHTML = "";
    }

    if (!rows.length) {
      if (fallbackContainer) {
        fallbackContainer.innerHTML =
          `<div class="empty-state"><strong>Published Leadership</strong><p>Belum ada profil Leadership yang dipublikasikan.</p></div>`;
      }
      return;
    }

    rows.forEach((profile) => {
      const level = profile.level || profile.leadership_level || profile.leadershipLevel || "";
      const targetGrid =
        (level && gridMap[level] && document.getElementById(gridMap[level])) ||
        fallbackContainer;
      if (targetGrid) {
        targetGrid.appendChild(createLeadershipCard(profile));
      }
    });
  } catch (error) {
    console.error("Failed to load published Leadership:", error);
    if (fallbackContainer) {
      fallbackContainer.innerHTML =
        `<div class="empty-state"><strong>Leadership Data Unavailable</strong><p>Data Leadership belum dapat dimuat.</p></div>`;
    }
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", loadPublishedLeadership);
} else {
  loadPublishedLeadership();
}
