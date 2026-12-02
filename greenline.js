const menuToggle = document.querySelector("#menuToggle");
const siteNav = document.querySelector("#siteNav");

menuToggle?.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Open menu" : "Close menu");
  siteNav?.classList.toggle("is-open", !isOpen);
});

siteNav?.querySelectorAll("a").forEach((link) => link.addEventListener("click", () => {
  menuToggle?.setAttribute("aria-expanded", "false");
  menuToggle?.setAttribute("aria-label", "Open menu");
  siteNav.classList.remove("is-open");
}));

const year = document.querySelector("#year");
if (year) year.textContent = String(new Date().getFullYear());

const catalogGrid = document.querySelector("#catalogGrid");
const categoryList = document.querySelector("#categoryList");
const catalogSearch = document.querySelector("#catalogSearch");
const catalogCount = document.querySelector("#catalogCount");
const escapeHTML = (value) => String(value ?? "").replace(/[&<>\"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
const categories = ["All products", "Solar Street Lights", "Flood & Ceiling Lights", "Garden Lights", "Post, Wall & Stake Lights", "Portable & Indoor Lights", "Portable & Emergency Lights", "Solar Fans", "Solar Light Strips"];
let allProducts = [];
let activeCategory = "All products";

function renderCatalog() {
  if (!catalogGrid) return;
  const query = catalogSearch?.value.trim().toLowerCase() || "";
  const visible = allProducts.filter((item) => {
    const categoryMatch = activeCategory === "All products" || item.category === activeCategory;
    const searchable = `${item.name} ${item.source_name} ${item.category} ${item.variants.map((v) => Object.values(v).join(" ")).join(" ")}`.toLowerCase();
    return categoryMatch && (!query || searchable.includes(query));
  });
  catalogCount.textContent = `${visible.length} products`;
  catalogGrid.innerHTML = visible.length ? visible.map((item) => {
    const first = item.variants[0] || {};
    const image = first.image || item.gallery[0] || "./assets/greenline-logo.png";
    const variantLabel = first.model && first.model !== "—" ? first.model : item.category;
    const specs = item.variants.map((v) => `<tr><th scope="row">${escapeHTML(v.model)}</th><td>${escapeHTML(v.led)}</td><td>${escapeHTML(v.battery)}</td><td>${escapeHTML(v.panel)}</td><td>${escapeHTML(v.size)}</td><td>${escapeHTML(v.carton)}${v.carton_qty !== "—" ? ` · ${escapeHTML(v.carton_qty)}` : ""}</td></tr>`).join("");
    const notes = item.variants.map((v) => v.notes).filter((note) => note && note !== "—").filter((note, index, list) => list.indexOf(note) === index);
    const extraImages = item.gallery.filter((src) => src !== image);
    return `<article class="product-card catalog-card"><img class="product-image" src="${escapeHTML(image)}" alt="${escapeHTML(item.name)} product photograph on white" loading="lazy"><div class="product-caption"><span class="product-category">${escapeHTML(item.category)}</span><h3>${escapeHTML(item.name)}</h3><p>${escapeHTML(variantLabel)}</p><details class="spec-details"><summary>View specifications</summary><div class="spec-table-wrap"><table class="spec-table"><thead><tr><th>Model / power</th><th>LEDs</th><th>Battery</th><th>Solar panel</th><th>Product size</th><th>Carton / pack</th></tr></thead><tbody>${specs}</tbody></table></div>${notes.length ? `<p class="spec-note">${notes.map(escapeHTML).join(" · ")}</p>` : ""}${extraImages.length ? `<div class="model-gallery" aria-label="More model photos">${extraImages.map((src) => `<img src="${escapeHTML(src)}" alt="${escapeHTML(item.name)} model photo" loading="lazy">`).join("")}</div>` : ""}<p class="source-note">Source: GREENLINE catalogue · ${escapeHTML(first.source_page || "")}</p></details></div></article>`;
  }).join("") : `<p class="catalog-empty">No matching products. Try another category or search term.</p>`;
}

if (catalogGrid && categoryList) {
  categoryList.innerHTML = categories.map((category) => `<button type="button" class="category-chip${category === activeCategory ? " is-active" : ""}" aria-pressed="${category === activeCategory}" data-category="${escapeHTML(category)}">${escapeHTML(category)}</button>`).join("");
  categoryList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    categoryList.querySelectorAll(".category-chip").forEach((chip) => {
      chip.classList.toggle("is-active", chip === button);
      chip.setAttribute("aria-pressed", String(chip === button));
    });
    renderCatalog();
  });
  catalogSearch?.addEventListener("input", renderCatalog);
  fetch("./catalog.json").then((response) => {
    if (!response.ok) throw new Error("Product catalogue unavailable");
    return response.json();
  }).then((products) => {
    allProducts = products;
    renderCatalog();
  }).catch(() => {
    catalogCount.textContent = "The product catalogue is temporarily unavailable.";
  });
}
