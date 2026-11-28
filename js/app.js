(function () {
  "use strict";

  const RAW = window.MILK_REPLACER_RAW;
  const META = window.MILK_REPLACER_META;

  if (!RAW || !META) {
    console.error("Missing data.js payload");
    return;
  }

  const PRODUCTS = RAW.products;
  const PROTEIN_CATS = META.proteinCategories || [];

  function escapeHtml(str) {
    if (str === null || str === undefined) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fmtPct(val) {
    if (val === null || val === undefined || val === "") {
      return '<span class="not-declared">غير معلن</span>';
    }
    return `<span class="ltr">${escapeHtml(val)}%</span>`;
  }

  function parseNumeric(val) {
    if (val === null || val === undefined) return null;
    if (typeof val === "number") return val;
    const cleaned = String(val).replace(/[≥<>~,\s]/g, "");
    const n = parseFloat(cleaned);
    return Number.isFinite(n) ? n : null;
  }

  function getProductById(id) {
    return PRODUCTS.find((p) => p.id === id);
  }

  function getMeta(id) {
    return META.productMeta[id] || {};
  }

  function getProteinCategory(id) {
    return PROTEIN_CATS.find((c) => c.product_ids.includes(id)) || PROTEIN_CATS[0];
  }

  function companyBadge(company) {
    if (company.includes("Celtilait")) return '<span class="badge badge-navy">Celtilait · فرنسا</span>';
    if (company.includes("LITAMILK")) return '<span class="badge badge-teal">LITAMILK · ليتوانيا</span>';
    return '<span class="badge badge-warning">BEWITAL · ألمانيا</span>';
  }

  const state = {
    activeSection: "overview",
    filterCat: "all",
    filterCompany: "all",
    search: "",
    compareIds: ["mb", "super50"]
  };

  function switchSection(sectionId) {
    state.activeSection = sectionId;
    document.querySelectorAll("#main-tabs .tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.section === sectionId);
    });
    document.querySelectorAll(".section-view").forEach((s) => {
      s.classList.toggle("active", s.id === "sec-" + sectionId);
    });
  }

  function initNavigation() {
    document.getElementById("main-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".tab-btn");
      if (!btn) return;
      switchSection(btn.dataset.section);
    });
  }

  function initTheme() {
    const btn = document.getElementById("theme-toggle-btn");
    const icon = document.getElementById("theme-icon");
    const label = document.getElementById("theme-label");
    const saved = localStorage.getItem("mr_theme") || "light";

    function applyTheme(theme) {
      document.documentElement.setAttribute("data-theme", theme);
      localStorage.setItem("mr_theme", theme);
      icon.textContent = theme === "dark" ? "☀️" : "🌙";
      label.textContent = theme === "dark" ? "الوضع النهاري" : "الوضع الداكن";
    }

    applyTheme(saved);
    btn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") || "light";
      applyTheme(cur === "dark" ? "light" : "dark");
    });
  }

  // 1. OVERVIEW & 3 PROTEIN CATEGORIES
  function renderOverview() {
    const el = document.getElementById("sec-overview");

    const catCardsHtml = PROTEIN_CATS.map((cat) => {
      const catClass = cat.id === "whey" ? "cat-whey" : (cat.id === "plant_milk" ? "cat-plant" : "");
      const prods = cat.product_ids.map((id) => getProductById(id)).filter(Boolean);
      return `
        <div class="protein-card ${catClass}">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="badge ${cat.id === "whey" ? "badge-teal" : (cat.id === "plant_milk" ? "badge-warning" : "badge-navy")}">${escapeHtml(cat.badge)}</span>
              <span class="badge badge-neutral">${prods.length} منتجات</span>
            </div>
            <h3 class="ltr" style="margin-top:10px;">${escapeHtml(cat.title_en)}</h3>
            <div style="font-weight:700;color:var(--teal-700);font-size:13.5px;margin-bottom:6px;">${escapeHtml(cat.title_ar)}</div>
            <p style="font-size:12.5px;color:var(--text-secondary);margin:0;">${escapeHtml(cat.desc_ar)}</p>

            <div class="protein-pill-list">
              ${prods.map((p) => `
                <button class="btn btn-outline btn-sm" data-open-product="${p.id}">
                  #${p.provisional_rank} <span class="ltr">${escapeHtml(p.name)}</span>
                </button>
              `).join("")}
            </div>
          </div>

          <button class="btn btn-primary btn-sm" data-filter-cat="${cat.id}" style="width:100%;">
            عرض ومقارنة منتجات هذه الفئة ←
          </button>
        </div>
      `;
    }).join("");

    el.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-3d">
          <div class="kpi-label">إجمالي الشركات الموردة</div>
          <div class="kpi-value ltr">3</div>
          <div class="kpi-meta">فرنسا · ليتوانيا · ألمانيا</div>
        </div>
        <div class="kpi-3d teal">
          <div class="kpi-label">إجمالي المنتجات والتركيبات</div>
          <div class="kpi-value ltr">15</div>
          <div class="kpi-meta">مقسمة إلى 3 فئات بروتين</div>
        </div>
        <div class="kpi-3d">
          <div class="kpi-label">أعلى نسبة لبن فرز (SMP)</div>
          <div class="kpi-value ltr">55%</div>
          <div class="kpi-meta">Celtilait MB (المرشح الفني #1)</div>
        </div>
        <div class="kpi-3d teal">
          <div class="kpi-label">أقوى بديل فني متكامل</div>
          <div class="kpi-value" style="font-size:19px;">NutriCalf Super 50</div>
          <div class="kpi-meta">50% SMP · 6% رماد · 0% ألياف</div>
        </div>
      </div>

      <div class="card-3d" style="padding:14px 18px;">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <h2 style="margin:0;font-size:16px;">تقسيم بدائل الألبان حسب مصدر البروتين الأساسي</h2>
            <p style="margin:2px 0 0;font-size:12.5px;color:var(--text-muted);">اضغط على أي منتج لعرض تفاصيله ومستنداته الأصلية، أو اعرض الفئة كاملة للمقارنة</p>
          </div>
          <span class="badge badge-teal">تحليل فني بحت بدون أسعار</span>
        </div>
      </div>

      <div class="protein-grid">${catCardsHtml}</div>

      <div class="grid-2">
        <div class="card-3d">
          <h3 style="margin:0 0 10px;font-size:15px;">الخلاصة الفنية السريعة</h3>
          <ul class="detail-list" style="font-size:13px;">
            <li><strong>فئة Based on Skimmed Milk (9 منتجات):</strong> الأنسب للرضاعة المبكرة (الأيام 4–5) بفضل وجود الكازين وتجبن الحليب، وتتصدرها <span class="ltr">Celtilait MB</span> (55% SMP) و<span class="ltr">NutriCalf Super 50</span> (50% SMP).</li>
            <li><strong>فئة Based on Whey (3 منتجات):</strong> تعتمد على شرش اللبن أو WPC بدون SMP معلن (<span class="ltr">NutriCalf Start, Lactostart-B, NutriCalf Regular</span>).</li>
            <li><strong>فئة Based on Plant Protein (3 منتجات):</strong> تعتمد بشكل بارز على مصادر نباتية (الصويا والقمح والكتان)، وتضم <span class="ltr">SmartFeed 101 BT</span> (مع تضارب SMP) ومنتجات الأعمار الأكبر (<span class="ltr">Standard</span> يوم 14، <span class="ltr">Plus</span> يوم 21).</li>
          </ul>
        </div>

        <div class="card-3d">
          <h3 style="margin:0 0 10px;font-size:15px;color:var(--danger-text);">تنبيهات جودة البيانات</h3>
          <div class="alert alert-danger" style="margin-bottom:8px;">
            <strong>SmartFeed 101 BT:</strong> تضارب بين <span class="ltr">0% SMP</span> في العرض وإدراج <span class="ltr">skimmed milk</span> في النشرة الفنية.
          </div>
          <div class="alert alert-warning" style="margin-bottom:0;">
            <strong>مراجعة الوحدات والشهادات:</strong> فيتامين <span class="ltr">B12 (34 mg)</span> والصوديوم (<span class="ltr">1 mg/kg</span>) في BEWITAL، وانتهاء صلاحية شهادات 2022 استنتاجياً في 2025 دون تجديد مرفق.
          </div>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-open-product]").forEach((btn) => {
      btn.addEventListener("click", () => openProductModal(btn.dataset.openProduct));
    });

    el.querySelectorAll("[data-filter-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.filterCat = btn.dataset.filterCat;
        switchSection("products");
        renderProductsSection();
      });
    });
  }

  // 2. PRODUCTS & SIDE-BY-SIDE COMPARISON
  function renderProductsSection() {
    const el = document.getElementById("sec-products");
    el.innerHTML = `
      <div class="filter-bar">
        <div class="form-group" style="flex:1;min-width:200px;">
          <label for="p-search">بحث سريع</label>
          <input id="p-search" class="input" type="text" placeholder="اسم المنتج أو المكونات..." value="${escapeHtml(state.search)}" />
        </div>
        <div class="form-group">
          <label for="p-cat">تصنيف البروتين</label>
          <select id="p-cat" class="select">
            <option value="all">جميع الفئات (15)</option>
            ${PROTEIN_CATS.map((c) => `<option value="${c.id}">${escapeHtml(c.title_en)} (${c.product_ids.length})</option>`).join("")}
          </select>
        </div>
        <div class="form-group">
          <label for="p-company">الشركة</label>
          <select id="p-company" class="select">
            <option value="all">جميع الشركات</option>
            <option value="Celtilait">Celtilait / Ouest Elevage</option>
            <option value="LITAMILK">LITAMILK / Nutrik</option>
            <option value="BEWITAL">BEWITAL agri</option>
          </select>
        </div>
      </div>

      <div id="products-grid" class="products-grid" style="margin-bottom:28px;"></div>

      <div class="card-3d">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div>
            <h3 style="margin:0;font-size:16px;">المقارنة الفنية السريعة (اختر 2 إلى 4 منتجات)</h3>
            <p style="margin:2px 0 0;font-size:12px;color:var(--text-muted);">قارن التركيب الغذائي ومصادر البروتين والإضافات جنباً إلى جنب</p>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            ${META.predefinedComparisons.map((c) => `
              <button class="btn btn-outline btn-sm" data-preset="${c.id}"><span class="ltr">${escapeHtml(c.title)}</span></button>
            `).join("")}
          </div>
        </div>
        <div class="compare-chips" id="cmp-chips">
          ${PRODUCTS.map((p) => `
            <button class="compare-chip ${state.compareIds.includes(p.id) ? "selected" : ""}" data-cmp-id="${p.id}">
              <span class="ltr">${escapeHtml(p.name)}</span>
            </button>
          `).join("")}
        </div>
        <div id="cmp-table-wrap"></div>
      </div>
    `;

    document.getElementById("p-cat").value = state.filterCat;
    document.getElementById("p-company").value = state.filterCompany;

    document.getElementById("p-search").addEventListener("input", (e) => {
      state.search = e.target.value;
      updateProductsGrid();
    });
    document.getElementById("p-cat").addEventListener("change", (e) => {
      state.filterCat = e.target.value;
      updateProductsGrid();
    });
    document.getElementById("p-company").addEventListener("change", (e) => {
      state.filterCompany = e.target.value;
      updateProductsGrid();
    });

    el.querySelectorAll("[data-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = META.predefinedComparisons.find((x) => x.id === btn.dataset.preset);
        if (!preset) return;
        state.compareIds = [...preset.ids];
        refreshCompareChips();
        renderCompareTable();
      });
    });

    el.querySelectorAll("[data-cmp-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.cmpId;
        if (state.compareIds.includes(id)) {
          if (state.compareIds.length <= 2) return;
          state.compareIds = state.compareIds.filter((x) => x !== id);
        } else {
          if (state.compareIds.length >= 4) state.compareIds.shift();
          state.compareIds.push(id);
        }
        refreshCompareChips();
        renderCompareTable();
      });
    });

    updateProductsGrid();
    renderCompareTable();
  }

  function updateProductsGrid() {
    const q = state.search.trim().toLowerCase();
    const list = PRODUCTS.filter((p) => {
      const cat = getProteinCategory(p.id);
      if (state.filterCat !== "all" && cat.id !== state.filterCat) return false;
      if (state.filterCompany !== "all" && !p.company.includes(state.filterCompany)) return false;
      if (q) {
        const hay = [p.name, p.company, p.ingredients, p.notes, p.age].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const grid = document.getElementById("products-grid");
    if (!list.length) {
      grid.innerHTML = `<div class="card-3d" style="grid-column:1/-1;text-align:center;color:var(--text-muted);">لا توجد منتجات مطابقة.</div>`;
      return;
    }

    grid.innerHTML = list.map((p) => {
      const cat = getProteinCategory(p.id);
      const m = getMeta(p.id);
      const rc = p.provisional_rank <= 3 ? `top${p.provisional_rank}` : "";
      return `
        <div class="product-card-3d">
          <div>
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <div>
                <h3 class="ltr" style="margin:0;font-size:15.5px;">${escapeHtml(p.name)}</h3>
                <div style="margin-top:4px;display:flex;gap:5px;flex-wrap:wrap;">
                  ${companyBadge(p.company)}
                  <span class="badge badge-neutral ltr">${escapeHtml(cat.badge)}</span>
                </div>
              </div>
              <span class="rank-pill ${rc}" title="الترتيب الفني المبدئي">${p.provisional_rank}</span>
            </div>

            <div class="metric-strip" style="margin-top:12px;">
              <div><div class="m-lbl">SMP</div><div class="m-val">${fmtPct(p.smp_pct)}</div></div>
              <div><div class="m-lbl">بروتين</div><div class="m-val">${fmtPct(p.protein_pct)}</div></div>
              <div><div class="m-lbl">دهن</div><div class="m-val">${fmtPct(p.fat_pct)}</div></div>
              <div><div class="m-lbl">ألياف</div><div class="m-val">${fmtPct(p.fibre_pct)}</div></div>
            </div>

            <div style="font-size:12px;color:var(--text-secondary);margin-top:10px;">
              <strong>العمر:</strong> ${escapeHtml(p.age)}<br/>
              <strong>البروبيوتيك:</strong> ${escapeHtml(m.probiotics || "غير معلن")}
            </div>
          </div>

          <div style="display:flex;gap:8px;">
            <button class="btn btn-primary btn-sm" style="flex:1;" data-open-product="${p.id}">التفاصيل والمستندات</button>
          </div>
        </div>
      `;
    }).join("");

    grid.querySelectorAll("[data-open-product]").forEach((btn) => {
      btn.addEventListener("click", () => openProductModal(btn.dataset.openProduct));
    });
  }

  function refreshCompareChips() {
    document.querySelectorAll("#cmp-chips .compare-chip").forEach((ch) => {
      ch.classList.toggle("selected", state.compareIds.includes(ch.dataset.cmpId));
    });
  }

  function renderCompareTable() {
    const prods = state.compareIds.map((id) => getProductById(id)).filter(Boolean);
    const wrap = document.getElementById("cmp-table-wrap");
    const rows = [
      { label: "فئة البروتين", fn: (p) => `<span class="badge badge-neutral ltr">${escapeHtml(getProteinCategory(p.id).title_en)}</span>` },
      { label: "الشركة", fn: (p) => companyBadge(p.company) },
      { label: "الترتيب الفني المبدئي", fn: (p) => `<span class="rank-pill ${p.provisional_rank <= 3 ? "top" + p.provisional_rank : ""}">${p.provisional_rank}</span>` },
      { label: "العمر الموصى به", fn: (p) => escapeHtml(p.age) },
      { label: "SMP %", fn: (p) => `<strong>${fmtPct(p.smp_pct)}</strong>` },
      { label: "البروتين الخام %", fn: (p) => fmtPct(p.protein_pct) },
      { label: "الدهن الخام %", fn: (p) => fmtPct(p.fat_pct) },
      { label: "الرماد الخام %", fn: (p) => fmtPct(p.ash_pct) },
      { label: "الألياف الخام %", fn: (p) => fmtPct(p.fibre_pct) },
      { label: "اللاكتوز %", fn: (p) => fmtPct(p.lactose_pct) },
      { label: "Ca / P / Na %", fn: (p) => `${fmtPct(p.calcium_pct)} / ${fmtPct(p.phosphorus_pct)} / ${fmtPct(p.sodium_pct)}` },
      { label: "البروبيوتيك", fn: (p) => escapeHtml(getMeta(p.id).probiotics || "غير معلن") },
      { label: "الإضافات الوظيفية", fn: (p) => escapeHtml(getMeta(p.id).additives || "غير معلن") },
      { label: "المكونات", fn: (p) => `<span class="ltr" style="font-size:12px;">${escapeHtml(p.ingredients)}</span>` }
    ];

    wrap.innerHTML = `
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th style="min-width:150px;">المعيار</th>
              ${prods.map((p) => `<th style="min-width:180px;"><span class="ltr">${escapeHtml(p.name)}</span></th>`).join("")}
            </tr>
          </thead>
          <tbody>
            ${rows.map((r) => `
              <tr>
                <th>${r.label}</th>
                ${prods.map((p) => `<td>${r.fn(p)}</td>`).join("")}
              </tr>
            `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  // 3. TECHNICAL CHARTS (3D-styled SVG bars, NO prices)
  function render3DBarChartSvg(items, options) {
    const { maxVal, unit, color = "#0d9488", height = 300 } = options;
    const width = 740;
    const padL = 44, padR = 16, padT = 22, padB = 88;
    const chartW = width - padL - padR;
    const chartH = height - padT - padB;
    const barGap = 11;
    const barW = Math.max(14, (chartW / items.length) - barGap);

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map((t) => {
      const y = padT + chartH * (1 - t);
      const val = (maxVal * t).toFixed(maxVal >= 100 ? 0 : 1);
      return `
        <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="var(--border-color)" stroke-dasharray="3,3" />
        <text x="${padL - 6}" y="${y + 4}" text-anchor="end" font-size="10" fill="var(--text-muted)">${val}</text>
      `;
    }).join("");

    const bars = items.map((item, i) => {
      const x = padL + i * (barW + barGap) + barGap / 2;
      const num = item.num;
      const h = num !== null ? Math.max(3, (num / maxVal) * chartH) : 0;
      const y = padT + chartH - h;
      const fill = item.color || color;
      const label = item.label.length > 14 ? item.label.slice(0, 13) + "…" : item.label;

      // Subtle 3D extruded side face
      const depth = 4;
      const sidePoly = num !== null ? `<polygon points="${x + barW},${y} ${x + barW + depth},${y - depth} ${x + barW + depth},${padT + chartH - depth} ${x + barW},${padT + chartH}" fill="rgba(7,20,38,0.28)" />` : "";
      const topPoly = num !== null ? `<polygon points="${x},${y} ${x + depth},${y - depth} ${x + barW + depth},${y - depth} ${x + barW},${y}" fill="rgba(255,255,255,0.28)" />` : "";

      return `
        <g class="svg-bar-group" data-tip-title="${escapeHtml(item.label)}" data-tip-val="${escapeHtml(item.display)} ${escapeHtml(unit)}" style="cursor:pointer;">
          ${num !== null ? `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="2" fill="${fill}" />${sidePoly}${topPoly}` : `<text x="${x + barW / 2}" y="${padT + chartH - 6}" text-anchor="middle" font-size="9" fill="var(--text-muted)">—</text>`}
          ${num !== null ? `<text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--text-primary)">${escapeHtml(item.display)}</text>` : ""}
          <text x="${x + barW / 2}" y="${padT + chartH + 12}" text-anchor="end" transform="rotate(-38 ${x + barW / 2} ${padT + chartH + 12})" font-size="10" fill="var(--text-secondary)">${escapeHtml(label)}</text>
        </g>
      `;
    }).join("");

    return `
      <svg viewBox="0 0 ${width} ${height}" style="width:100%;height:auto;max-height:${height}px;direction:ltr;">
        ${gridLines}
        <line x1="${padL}" y1="${padT + chartH}" x2="${width - padR}" y2="${padT + chartH}" stroke="var(--border-strong)" />
        ${bars}
      </svg>
    `;
  }

  function renderCharts() {
    const el = document.getElementById("sec-charts");
    const smpItems = PRODUCTS.map((p) => ({
      label: p.name, num: p.smp_pct,
      display: p.smp_pct === null ? "غير معلن" : String(p.smp_pct),
      color: p.smp_pct >= 50 ? "#0d9488" : (p.smp_pct >= 30 ? "#13315c" : "#64748b")
    }));
    const protItems = PRODUCTS.map((p) => ({ label: p.name, num: parseNumeric(p.protein_pct), display: String(p.protein_pct), color: "#1b437a" }));
    const fatItems = PRODUCTS.map((p) => ({ label: p.name, num: parseNumeric(p.fat_pct), display: String(p.fat_pct), color: "#0f766e" }));
    const ashItems = PRODUCTS.map((p) => ({ label: p.name, num: parseNumeric(p.ash_pct), display: String(p.ash_pct), color: p.ash_pct >= 8.5 ? "#d97706" : "#475569" }));
    const fibreItems = PRODUCTS.map((p) => ({ label: p.name, num: parseNumeric(p.fibre_pct), display: String(p.fibre_pct), color: parseNumeric(p.fibre_pct) >= 0.8 ? "#dc2626" : "#0d9488" }));
    const lacItems = PRODUCTS.filter((p) => p.lactose_pct !== null).map((p) => ({ label: p.name, num: p.lactose_pct, display: String(p.lactose_pct), color: "#0d9488" }));

    el.innerHTML = `
      <div class="grid-2">
        <div class="card-3d"><h3 style="margin:0 0 8px;font-size:15px;">نسبة اللبن الفرز المجفف (SMP %)</h3><div class="chart-box">${render3DBarChartSvg(smpItems, { maxVal: 60, unit: "% SMP" })}</div></div>
        <div class="card-3d"><h3 style="margin:0 0 8px;font-size:15px;">نسبة البروتين الخام (%)</h3><div class="chart-box">${render3DBarChartSvg(protItems, { maxVal: 28, unit: "% Protein" })}</div></div>
        <div class="card-3d"><h3 style="margin:0 0 8px;font-size:15px;">نسبة الدهن الخام (%)</h3><div class="chart-box">${render3DBarChartSvg(fatItems, { maxVal: 24, unit: "% Fat" })}</div></div>
        <div class="card-3d"><h3 style="margin:0 0 8px;font-size:15px;">نسبة الرماد الخام (%)</h3><div class="chart-box">${render3DBarChartSvg(ashItems, { maxVal: 10, unit: "% Ash" })}</div></div>
        <div class="card-3d"><h3 style="margin:0 0 8px;font-size:15px;">نسبة الألياف الخام (%)</h3><div class="chart-box">${render3DBarChartSvg(fibreItems, { maxVal: 2.2, unit: "% Fibre" })}</div></div>
        <div class="card-3d"><h3 style="margin:0 0 8px;font-size:15px;">نسبة اللاكتوز المعلنة (%)</h3><div class="chart-box">${render3DBarChartSvg(lacItems, { maxVal: 50, unit: "% Lactose" })}</div></div>
      </div>
    `;

    const tip = document.getElementById("chart-tooltip");
    el.querySelectorAll(".svg-bar-group").forEach((g) => {
      g.addEventListener("mouseenter", () => {
        tip.innerHTML = `<div class="ltr" style="font-weight:700;">${g.dataset.tipTitle}</div><div class="ltr" style="color:#5eead4;">${g.dataset.tipVal}</div>`;
        tip.style.display = "block";
      });
      g.addEventListener("mousemove", (e) => {
        tip.style.left = (e.clientX + 12) + "px";
        tip.style.top = (e.clientY - 36) + "px";
      });
      g.addEventListener("mouseleave", () => { tip.style.display = "none"; });
    });
  }

  // 4. REGULATORY & ORIGINAL DOCUMENTS
  function renderRegulatory() {
    const el = document.getElementById("sec-regulatory");
    el.innerHTML = `
      <div class="grid-2">
        <div class="card-3d">
          <h3 style="margin:0 0 10px;font-size:15px;">التدقيق التنظيمي وجودة البيانات</h3>
          ${META.regulatoryIssues.map((iss) => `
            <div class="alert alert-${iss.severity === "critical" ? "danger" : (iss.severity === "warning" ? "warning" : "info")}">
              <strong>${escapeHtml(iss.title_ar)}:</strong> ${escapeHtml(iss.detail_ar)}
            </div>
          `).join("")}
        </div>

        <div class="card-3d">
          <h3 style="margin:0 0 10px;font-size:15px;">شهادات التسجيل التاريخية وشروطها</h3>
          <p style="font-size:12.5px;color:var(--text-secondary);">
            شهادتا <span class="ltr">Lactostart Premium</span> (انتهاء مستنتج <span class="ltr">2025-09-08</span>) و<span class="ltr">Lactostart-B</span> (انتهاء مستنتج <span class="ltr">2025-11-09</span>) صادرتان في 2022 بصلاحية 3 سنوات دون تقديم تجديد.
          </p>
          <div class="alert alert-info" style="font-size:12.5px;">
            <strong>الشروط التاريخية الموثقة:</strong><br/>
            <span class="ltr">${escapeHtml(RAW.registration.historical_conditions)}</span>
          </div>
          <h4 style="margin:12px 0 6px;font-size:13.5px;">المتطلبات الواجب طلبها من الموردين:</h4>
          <ul class="detail-list" style="font-size:12.5px;">
            ${META.supplierRequests.filter((r) => !r.includes("أسعار")).map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
          </ul>
        </div>
      </div>

      <div class="card-3d">
        <h3 style="margin:0 0 12px;font-size:16px;">مكتبة المستندات الأصلية (<span class="ltr">sources/</span>)</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr><th>المستند</th><th>الشركة</th><th>النوع</th><th>إجراءات</th></tr>
            </thead>
            <tbody>
              ${RAW.source_manifest.map((item) => {
                const info = META.documentRoles[item.file] || {};
                const isPdf = info.type === "PDF";
                const fileUrl = encodeURI(item.file);
                return `
                  <tr>
                    <td>
                      <strong>${escapeHtml(info.title_ar || item.file)}</strong>
                      <div class="ltr" style="font-size:11px;color:var(--text-muted);">${escapeHtml(item.file)}</div>
                    </td>
                    <td>${companyBadge(info.company || "")}</td>
                    <td><span class="badge ${isPdf ? "badge-navy" : "badge-teal"}">${escapeHtml(info.type || "FILE")}</span></td>
                    <td>
                      <div style="display:flex;gap:6px;flex-wrap:wrap;">
                        ${isPdf ? `<button class="btn btn-primary btn-sm" data-preview-pdf="${fileUrl}#page=1" data-pdf-title="${escapeHtml(info.title_ar || item.file)}" data-pdf-dl="${fileUrl}">معاينة PDF</button>` : ""}
                        <a href="${fileUrl}" download class="btn btn-teal btn-sm">تحميل</a>
                      </div>
                    </td>
                  </tr>
                `;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    el.querySelectorAll("[data-preview-pdf]").forEach((btn) => {
      btn.addEventListener("click", () => openPdfModal(btn.dataset.previewPdf, btn.dataset.pdfTitle, btn.dataset.pdfDl));
    });
  }

  // PRODUCT MODAL (NO PRICES)
  function buildSourceButtons(product) {
    const btns = [];
    (product.sources || []).forEach((src) => {
      const roleInfo = META.documentRoles[src.file] || {};
      if (roleInfo.role === "offer") return; // User asked for no prices/offers focus
      const isExcel = src.file.toLowerCase().endsWith(".xlsx");
      if (isExcel) {
        btns.push(`<a href="${src.url}" download class="btn btn-teal btn-sm">تحميل ملف التركيبة الأصلي (Excel)</a>`);
        return;
      }
      if (roleInfo.role === "certificate") {
        const lbl = src.page === 2 ? "عرض الشهادة الأصلية (ص2)" : "عرض المستند الفني الأصلي (ص1)";
        btns.push(`<button class="btn btn-primary btn-sm" data-preview-pdf="${src.url}" data-pdf-title="${escapeHtml(product.name)}" data-pdf-dl="${encodeURI(src.file)}">${lbl}</button>`);
      } else {
        btns.push(`<button class="btn btn-primary btn-sm" data-preview-pdf="${src.url}" data-pdf-title="${escapeHtml(product.name + " ص" + (src.page || 1))}" data-pdf-dl="${encodeURI(src.file)}">عرض المستند الفني الأصلي (ص${src.page || 1})</button>`);
      }
    });
    return btns.join("");
  }

  function openProductModal(productId) {
    const p = getProductById(productId);
    if (!p) return;
    const m = getMeta(p.id);
    const cat = getProteinCategory(p.id);

    document.getElementById("pm-title").innerHTML = `<span class="ltr">${escapeHtml(p.name)}</span> — #${p.provisional_rank}`;
    document.getElementById("pm-subtitle").textContent = `${p.company} · ${cat.title_en}`;

    const microEntries = Object.entries(p.micronutrients_per_kg || {});
    const bodyEl = document.getElementById("pm-body");
    bodyEl.innerHTML = `
      <div class="alert alert-teal no-print" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
        <strong>المستندات الفنية:</strong>
        ${buildSourceButtons(p) || '<span class="not-declared">لا يوجد مستند فني مرفق</span>'}
      </div>

      <div class="grid-2">
        <div class="card-3d" style="margin-bottom:0;">
          <h4 style="margin:0 0 8px;">التحليل الغذائي</h4>
          <table class="data-table">
            <tbody>
              <tr><th>SMP %</th><td>${fmtPct(p.smp_pct)}</td></tr>
              <tr><th>البروتين الخام %</th><td>${fmtPct(p.protein_pct)}</td></tr>
              <tr><th>الدهن الخام %</th><td>${fmtPct(p.fat_pct)}</td></tr>
              <tr><th>الرماد الخام %</th><td>${fmtPct(p.ash_pct)}</td></tr>
              <tr><th>الألياف الخام %</th><td>${fmtPct(p.fibre_pct)}</td></tr>
              <tr><th>اللاكتوز %</th><td>${fmtPct(p.lactose_pct)}</td></tr>
              <tr><th>Ca / P / Na %</th><td>${fmtPct(p.calcium_pct)} / ${fmtPct(p.phosphorus_pct)} / ${fmtPct(p.sodium_pct)}</td></tr>
            </tbody>
          </table>
        </div>

        <div class="card-3d" style="margin-bottom:0;">
          <h4 style="margin:0 0 8px;">المواصفات التشغيلية</h4>
          <table class="data-table">
            <tbody>
              <tr><th>فئة البروتين</th><td class="ltr">${escapeHtml(cat.title_en)}</td></tr>
              <tr><th>العمر الموصى به</th><td>${escapeHtml(p.age)}</td></tr>
              <tr><th>البروبيوتيك</th><td>${escapeHtml(m.probiotics || "غير معلن")}</td></tr>
              <tr><th>الإضافات الوظيفية</th><td>${escapeHtml(m.additives || "غير معلن")}</td></tr>
              <tr><th>تعليمات الخلط</th><td>${p.mixing ? escapeHtml(p.mixing) : '<span class="not-declared">غير معلن</span>'}</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card-3d" style="margin-top:16px;margin-bottom:0;">
        <p style="margin:0 0 6px;"><strong>المكونات:</strong> <span class="ltr">${escapeHtml(p.ingredients)}</span></p>
        <p style="margin:0;"><strong>ملاحظات:</strong> ${escapeHtml(p.notes)}</p>
      </div>

      ${microEntries.length ? `
        <div class="card-3d" style="margin-top:16px;margin-bottom:0;">
          <h4 style="margin:0 0 8px;">الفيتامينات والمعادن (لكل كجم)</h4>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:8px;">
            ${microEntries.map(([k, v]) => `
              <div style="background:var(--bg-subtle);padding:8px;border-radius:6px;border:1px solid var(--border-color);">
                <div style="font-size:11px;color:var(--text-muted);" class="ltr">${escapeHtml(k)}</div>
                <div style="font-weight:700;" class="ltr">${v === null ? '<span class="not-declared">غير معلن</span>' : escapeHtml(v)}</div>
              </div>
            `).join("")}
          </div>
        </div>
      ` : ""}
    `;

    bodyEl.querySelectorAll("[data-preview-pdf]").forEach((btn) => {
      btn.addEventListener("click", () => openPdfModal(btn.dataset.previewPdf, btn.dataset.pdfTitle, btn.dataset.pdfDl));
    });

    document.getElementById("pm-footer").innerHTML = `
      <button class="btn btn-outline btn-sm" id="pm-print-btn">طباعة البطاقة</button>
      <button class="btn btn-primary btn-sm" id="pm-close-footer">إغلاق</button>
    `;
    document.getElementById("pm-print-btn").addEventListener("click", () => {
      document.body.classList.add("print-modal-only");
      window.print();
      document.body.classList.remove("print-modal-only");
    });
    document.getElementById("pm-close-footer").addEventListener("click", closeProductModal);
    document.getElementById("product-modal").classList.add("open");
  }

  function closeProductModal() { document.getElementById("product-modal").classList.remove("open"); }

  function openPdfModal(url, title, downloadUrl) {
    document.getElementById("pdfm-title").textContent = title || "معاينة المستند";
    document.getElementById("pdfm-frame").src = url;
    document.getElementById("pdfm-newtab").href = url;
    document.getElementById("pdfm-download").href = downloadUrl || url.split("#")[0];
    document.getElementById("pdf-modal").classList.add("open");
  }

  function closePdfModal() {
    document.getElementById("pdf-modal").classList.remove("open");
    document.getElementById("pdfm-frame").src = "about:blank";
  }

  function exportCsv() {
    const headers = ["Rank", "Protein Category", "Product", "Company", "Age", "SMP %", "Protein %", "Fat %", "Ash %", "Fibre %", "Lactose %", "Ingredients", "Notes"];
    const rows = [...PRODUCTS].sort((a, b) => a.provisional_rank - b.provisional_rank).map((p) => [
      p.provisional_rank, getProteinCategory(p.id).title_en, p.name, p.company, p.age,
      p.smp_pct ?? "Not Declared", p.protein_pct ?? "Not Declared", p.fat_pct ?? "Not Declared",
      p.ash_pct ?? "Not Declared", p.fibre_pct ?? "Not Declared", p.lactose_pct ?? "Not Declared",
      p.ingredients, p.notes
    ]);
    const csv = "\uFEFF" + [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "milk_replacer_technical_comparison.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function initGlobalActions() {
    document.getElementById("export-csv-btn").addEventListener("click", exportCsv);
    document.getElementById("print-full-btn").addEventListener("click", () => window.print());
    document.getElementById("pm-close-btn").addEventListener("click", closeProductModal);
    document.getElementById("pdfm-close-btn").addEventListener("click", closePdfModal);
    document.getElementById("product-modal").addEventListener("click", (e) => { if (e.target.id === "product-modal") closeProductModal(); });
    document.getElementById("pdf-modal").addEventListener("click", (e) => { if (e.target.id === "pdf-modal") closePdfModal(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") { closePdfModal(); closeProductModal(); } });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initNavigation();
    initGlobalActions();
    renderOverview();
    renderProductsSection();
    renderCharts();
    renderRegulatory();
  });
})();
