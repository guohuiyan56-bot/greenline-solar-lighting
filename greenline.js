const menuToggle = document.querySelector("#menuToggle");
const siteNav = document.querySelector("#siteNav");
const observedSections = [...document.querySelectorAll("main > section[id]")];
const testimonialTrack = document.querySelector(".testimonial-track");
if (testimonialTrack?.animate) {
  testimonialTrack.animate(
    [{ transform: "translateX(0)" }, { transform: "translateX(-50%)" }],
    { duration: 28000, iterations: Infinity, easing: "linear" }
  );
}
if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    const active = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!active) return;
    const links = [...(siteNav?.querySelectorAll('a[href^="#"]') || [])];
    links.forEach((link) => {
      const current = link.getAttribute("href") === `#${active.target.id}`;
      link.classList.toggle("is-current", current);
      if (current) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
    });
  }, { rootMargin: "-25% 0px -60% 0px", threshold: [0, .2, .5] });
  observedSections.forEach((section) => sectionObserver.observe(section));
}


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
const productDialog = document.querySelector("#productDialog");
const productDialogContent = document.querySelector("#productDialogContent");
const escapeHTML = (value) => String(value ?? "").replace(/[&<>\"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char]);
const categories = ["All products", "Solar Street Lights", "Flood & Ceiling Lights", "Garden Lights", "Post, Wall & Stake Lights", "Portable & Indoor Lights", "Portable & Emergency Lights", "Solar Fans", "Solar Light Strips", "Energy Storage", "Solar Components & Accessories", "Decorative Lights", "Solar Camera & Lighting"];
const applicationScenes = [
  { src: "/assets/greenline-solar-lit-road.png", label: "Solar-lit road at night" },
  { src: "/assets/applications/residential-path.jpg", label: "Residential path" },
  { src: "/assets/applications/community-edge.jpg", label: "Community route" }
];
const sceneCategories = new Set(["Solar Street Lights", "Flood & Ceiling Lights", "Garden Lights", "Post, Wall & Stake Lights", "Portable & Emergency Lights"]);
let allProducts = [];
let activeCategory = "All products";
let activeProductIndex = -1;
let visibleProductLimit = 12;

function variantLabel(variant, index = 0) {
  if (variant.option_label) return variant.option_label;
  const model = variant.model && variant.model !== "—" ? variant.model : "";
  const size = variant.size && variant.size !== "—" ? variant.size : "";
  return [model, size].filter(Boolean).join(" · ") || "Photo listing";
}

function detailVariantLabel(variant, index, variants) {
  const label = variantLabel(variant, index);
  const duplicates = variants.filter((candidate, candidateIndex) => candidateIndex !== index && variantLabel(candidate, candidateIndex) === label);
  if (!duplicates.length) return label;
  const differentiator = [variant.led, variant.battery, variant.panel].find((value) => value && value !== "—");
  return differentiator ? `${label} · ${differentiator}` : `${label} · Option ${index + 1}`;
}

function sourceReference(item, selected) {
  const page = selected.source_page || "";
  const original = page.match(/^PDF p\.(\d+)$/);
  return original
    ? "Original catalogue spread " + original[1]
    : (item.source_label || "GREENLINE product catalogue") + " · " + page;
}

function variantSpecRows(item, selected) {
  const isEnergyStorage = item.category === "Energy Storage";
  return [
    ["Model / power", selected.model],
    ["Product size", selected.size],
    [isEnergyStorage ? "Energy capacity" : "LEDs / light source", isEnergyStorage ? selected.energy_capacity : selected.led],
    ["Battery", selected.battery],
    ["Solar panel", selected.panel],
    ["Carton size", selected.carton],
    ["Carton quantity", selected.carton_qty],
    ...(selected.specifications || []).map(({ label, value }) => [label, value])
  ].filter(([, value]) => value && value !== "—");
}

function productInquiryHref(item, selected) {
  const text = encodeURIComponent(`Hello GREENLINE, I’d like details about ${item.name}${selected.model && selected.model !== "—" ? `, ${selected.model}` : ""}${selected.option_label && !selected.model ? `, ${selected.option_label}` : ""}${selected.size && selected.size !== "—" ? `, size ${selected.size}` : ""}. Please share pricing, specifications, and availability.`);
  return `https://wa.me/8618924054044?text=${text}`;
}

function updateProductVariant(index) {
  const item = allProducts[activeProductIndex];
  if (!item) return;
  const variants = item.variants?.length ? item.variants : [{}];
  const selected = variants[index] || variants[0];
  const label = detailVariantLabel(selected, index, variants);
  const image = selected.image || item.gallery?.[0] || item.image || "/assets/greenline-logo.png";
  productDialogContent.querySelectorAll("[data-variant-index]").forEach((button) => {
    const active = Number(button.dataset.variantIndex) === index;
    button.classList.toggle("is-selected", active);
    button.setAttribute("aria-pressed", String(active));
  });
  const hero = productDialogContent.querySelector(".detail-hero");
  hero.src = image;
  hero.alt = `${item.name} — ${variantLabel(selected, index)} · Option: ${label}`;
  hero.classList.remove("is-scene");
  const selectedLabel = productDialogContent.querySelector(".detail-selected-option strong");
  if (selectedLabel) selectedLabel.textContent = label;
  const mediaButtons = [...productDialogContent.querySelectorAll("[data-media-index]")];
  const matchingMedia = mediaButtons.find((button) => button.querySelector("img")?.getAttribute("src") === image);
  mediaButtons.forEach((button) => {
    const active = button === matchingMedia;
    button.classList.toggle("is-selected", active);
    button.setAttribute("aria-pressed", String(active));
  });
  const isEnergyStorage = item.category === "Energy Storage";
  const rows = variantSpecRows(item, selected);
  productDialogContent.querySelector(".detail-spec-list").innerHTML = rows.length
    ? rows.map(([key, value]) => `<div class="detail-spec"><dt>${escapeHTML(key)}</dt><dd>${escapeHTML(value)}</dd></div>`).join("")
    : `<div class="detail-spec"><dt>Specifications</dt><dd>${isEnergyStorage ? "Refer to the source catalogue image for full specifications" : "Not listed in catalogue"}</dd></div>`;
  const notes = productDialogContent.querySelector(".detail-notes");
  notes.textContent = selected.notes && selected.notes !== "—" ? selected.notes : "";
  notes.hidden = !notes.textContent;
  productDialogContent.querySelector(".detail-source").textContent = sourceReference(item, selected);
  productDialogContent.querySelector(".detail-enquiry").href = productInquiryHref(item, selected);
}

function renderProductDetail(productIndex, variantIndex = 0, mediaIndex = 0) {
  const item = allProducts[productIndex];
  if (!item || !productDialogContent) return;
  const variants = item.variants?.length ? item.variants : [{}];
  const selected = variants[variantIndex] || variants[0];
  const productImage = selected.image || item.gallery?.[0] || "/assets/greenline-logo.png";
  const scenes = sceneCategories.has(item.category) ? applicationScenes : [];
  const variantGallery = (item.gallery || []).filter((src) => src && src !== productImage).map((src, index) => {
    const matchingVariant = variants.findIndex((variant) => variant.image === src);
    const label = matchingVariant >= 0
      ? `Option: ${detailVariantLabel(variants[matchingVariant], matchingVariant, variants)}`
      : `Product view ${index + 2}`;
    return { src, label, scene: false, variantIndex: matchingVariant >= 0 ? matchingVariant : undefined };
  });
  const seenProductImages = new Set([productImage, ...variantGallery.map((photo) => photo.src)]);
  const extraProductMedia = (item.media_gallery || []).filter((photo) => photo.src && !seenProductImages.has(photo.src));
  const media = [
    { src: productImage, label: `Option: ${detailVariantLabel(selected, variantIndex, variants)}`, scene: false, variantIndex },
    ...variantGallery,
    ...extraProductMedia.map((photo) => ({ ...photo, scene: false })),
    ...scenes.map((scene) => ({ ...scene, scene: true }))
  ];
  const currentMediaIndex = Math.max(0, Math.min(mediaIndex, media.length - 1));
  const currentMedia = media[currentMediaIndex];
  const isEnergyStorage = item.category === "Energy Storage";
  const specRows = variantSpecRows(item, selected);
  const hasVariantOptions = variants.length > 1 || variants.some((variant) => variant.option_label || (variant.model && variant.model !== "—") || (variant.size && variant.size !== "—"));
  const variantImages = variants.map((variant) => variant.image || item.gallery?.[0] || item.image || "");
  const options = variants.map((variant, index) => {
    const variantTitle = detailVariantLabel(variant, index, variants);
    const variantDetails = [variant.model, variant.size].filter((value) => value && value !== "—").join(" · ") || variant.option_label || "Catalogue option";
    const variantVisual = variantImages[index] ? `<img src="${escapeHTML(variantImages[index])}" alt="" loading="lazy">` : "";
    return `<button class="variant-card${index === variantIndex ? " is-selected" : ""}" type="button" data-variant-index="${index}" aria-pressed="${index === variantIndex}">${variantVisual}<span class="variant-card-copy"><strong>${escapeHTML(variantTitle)}</strong><small>${escapeHTML(variantDetails)}</small></span><span class="variant-card-check" aria-hidden="true">✓</span></button>`;
  }).join("");
  const mediaButtons = media.map((image, index) => `<button class="detail-media-option${index === currentMediaIndex ? " is-selected" : ""}" type="button" data-media-index="${index}"${image.variantIndex !== undefined ? ` data-media-variant="${image.variantIndex}"` : ""} data-media-scene="${Boolean(image.scene)}" aria-label="Show ${escapeHTML(image.label)}" aria-pressed="${index === currentMediaIndex}"><img src="${escapeHTML(image.src)}" alt="" loading="lazy"><span>${escapeHTML(image.label)}</span></button>`).join("");
  const specs = specRows.map(([label, value]) => `<div class="detail-spec"><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`).join("");
  const variantControls = hasVariantOptions ? `<section class="detail-options" aria-labelledby="variantHeading"><div class="detail-section-heading"><h3 id="variantHeading">Choose a size or model</h3><span>${variants.length} ${variants.length === 1 ? "option" : "options"}</span></div><div class="variant-grid" role="group" aria-label="Available product options">${options}</div></section>` : "";
  productDialogContent.innerHTML = `<div class="product-detail">
    <div class="detail-header"><div><p class="product-category">${escapeHTML(item.category)}</p><h2 id="productDialogTitle">${escapeHTML(item.name)}</h2></div><button class="detail-close" type="button" data-dialog-close aria-label="Close product details"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
    <div class="detail-layout"><div class="detail-visual"><div class="detail-image-stage"><img class="detail-hero${currentMedia.scene ? " is-scene" : ""}" src="${escapeHTML(currentMedia.src)}" alt="${escapeHTML(item.name)} — ${escapeHTML(variantLabel(selected, variantIndex))} · ${escapeHTML(currentMedia.label)}"></div>${hasVariantOptions ? `<p class="detail-selected-option"><span>Selected option</span><strong>${escapeHTML(detailVariantLabel(selected, variantIndex, variants))}</strong></p>` : ""}<div class="detail-media-carousel"><button class="detail-media-scroll" type="button" data-media-scroll="prev" aria-label="Previous product images">‹</button><div class="detail-media-options" aria-label="Product and application images">${mediaButtons}</div><button class="detail-media-scroll" type="button" data-media-scroll="next" aria-label="Next product images">›</button></div>${scenes.length ? `<p class="detail-image-note">Application images are illustrative scene references.</p>` : ""}</div>
      <div class="detail-information">${variantControls}
      <section class="detail-specifications" aria-labelledby="specHeading"><h3 id="specHeading">Specifications</h3><dl class="detail-spec-list">${specs || `<div class="detail-spec"><dt>Specifications</dt><dd>${isEnergyStorage ? "Refer to the source catalogue image for full specifications" : "Not listed in catalogue"}</dd></div>`}</dl></section>
      <p class="detail-notes"${selected.notes && selected.notes !== "—" ? "" : " hidden"}>${escapeHTML(selected.notes && selected.notes !== "—" ? selected.notes : "")}</p><p class="detail-source">${escapeHTML(sourceReference(item, selected))}</p></div></div><div class="detail-purchase-bar"><div><strong>Need pricing or bulk order details?</strong><span>Contact GREENLINE with your selected option.</span></div><a class="button button-primary detail-enquiry" href="${productInquiryHref(item, selected)}" target="_blank" rel="noopener noreferrer">Request a quote <span aria-hidden="true">→</span></a></div></div>`;
}

function openProductDetail(index) {
  if (!productDialog) return;
  activeProductIndex = index;
  renderProductDetail(index);
  productDialog.showModal();
}

function renderCatalog() {
  if (!catalogGrid) return;
  const query = catalogSearch?.value.trim().toLowerCase() || "";
  const visible = allProducts.filter((item) => {
    const categoryMatch = activeCategory === "All products" || item.category === activeCategory;
    const searchable = `${item.name} ${item.source_name} ${item.category} ${item.variants.map((v) => Object.values(v).join(" ")).join(" ")}`.toLowerCase();
    return categoryMatch && (!query || searchable.includes(query));
  });
  document.querySelector("[data-load-more]")?.remove();
  const shown = visible.slice(0, visibleProductLimit);
  catalogCount.textContent = visible.length > visibleProductLimit ? `Showing ${shown.length} of ${visible.length} products` : `${visible.length} products`;
  catalogGrid.innerHTML = shown.length ? shown.map((item) => {
    const first = item.variants[0] || {};
    const image = first.image || item.gallery[0] || "/assets/greenline-logo.png";
    const index = allProducts.indexOf(item);
    return `<article class="product-card catalog-card"><button class="product-open" type="button" data-product-index="${index}" aria-haspopup="dialog" aria-label="View ${escapeHTML(item.name)} product details"><img class="product-image" src="${escapeHTML(image)}" alt="${escapeHTML(item.name)} product photograph" loading="lazy"><div class="product-caption"><span class="product-category">${escapeHTML(item.category)}</span><h3>${escapeHTML(item.name)}</h3><p>${escapeHTML(variantLabel(first))}</p><span class="product-open-label">View product details</span></div></button></article>`;
  }).join("") : `<p class="catalog-empty">No matching products. Try another category or search term.</p>`;
  const more = visible.length > visibleProductLimit ? `<button class="catalog-load-more" type="button" data-load-more>Show more products <span>${visible.length - visibleProductLimit} remaining</span></button>` : "";
  catalogGrid.insertAdjacentHTML("afterend", more);
}

if (catalogGrid && categoryList) {
  categoryList.innerHTML = categories.map((category) => `<button type="button" class="category-chip${category === activeCategory ? " is-active" : ""}" aria-pressed="${category === activeCategory}" data-category="${escapeHTML(category)}">${escapeHTML(category)}</button>`).join("");
  categoryList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-category]");
    if (!button) return;
    activeCategory = button.dataset.category;
    visibleProductLimit = 12;
    categoryList.querySelectorAll(".category-chip").forEach((chip) => {
      chip.classList.toggle("is-active", chip === button);
      chip.setAttribute("aria-pressed", String(chip === button));
    });
    renderCatalog();
  });
  catalogSearch?.addEventListener("input", () => { visibleProductLimit = 12; renderCatalog(); });
  document.addEventListener("click", (event) => {
    if (!event.target.closest("[data-load-more]")) return;
    visibleProductLimit += 12;
    renderCatalog();
  });
  catalogGrid.addEventListener("click", (event) => {
    const button = event.target.closest("[data-product-index]");
    if (button) openProductDetail(Number(button.dataset.productIndex));
  });
  productDialogContent?.addEventListener("click", (event) => {
    const sliderControl = event.target.closest("[data-media-scroll]");
    if (sliderControl) {
      const slider = productDialogContent.querySelector(".detail-media-options");
      const direction = sliderControl.dataset.mediaScroll === "next" ? 1 : -1;
      slider?.scrollBy({ left: direction * slider.clientWidth * 0.82, behavior: "smooth" });
      return;
    }
    const close = event.target.closest("[data-dialog-close]");
    if (close) {
      productDialog.close();
      return;
    }
    const variant = event.target.closest("[data-variant-index]");
    if (variant) {
      updateProductVariant(Number(variant.dataset.variantIndex));
      return;
    }
    const media = event.target.closest("[data-media-index]");
    if (media) {
      const index = Number(media.dataset.mediaIndex);
      const currentVariant = productDialogContent.querySelector("[data-variant-index][aria-pressed=true]");
      const variantIndex = Number(media.dataset.mediaVariant ?? currentVariant?.dataset.variantIndex ?? 0);
      if (media.dataset.mediaVariant !== undefined && variantIndex !== Number(currentVariant?.dataset.variantIndex ?? 0)) {
        updateProductVariant(variantIndex);
      }
      const item = allProducts[activeProductIndex];
      const selected = item.variants?.[variantIndex] || {};
      const image = media.querySelector("img");
      const hero = productDialogContent.querySelector(".detail-hero");
      hero.src = image.src;
      hero.alt = `${item.name} — ${variantLabel(selected, variantIndex)} · ${media.getAttribute("aria-label").replace(/^Show /, "")}`;
      hero.classList.toggle("is-scene", media.dataset.mediaScene === "true");
      productDialogContent.querySelectorAll("[data-media-index]").forEach((button) => {
        const active = button === media;
        button.classList.toggle("is-selected", active);
        button.setAttribute("aria-pressed", String(active));
      });
    }
  });
  productDialog?.addEventListener("click", (event) => {
    if (event.target === productDialog) productDialog.close();
  });
  fetch("/catalog.json", { cache: "no-store" }).then((response) => {
    if (!response.ok) throw new Error("Product catalogue unavailable");
    return response.json();
  }).then((products) => {
    allProducts = products;
    renderCatalog();
  }).catch(() => {
    catalogCount.textContent = "The product catalogue is temporarily unavailable.";
  });
}


const siteViews = document.querySelector("#siteViews");
if (siteViews) {
  const counterUrl = "https://countapi.mileshilliard.com/api/v1/hit/greenline_glsolar_net_7c9e25a6";
  fetch(counterUrl, { cache: "no-store", signal: AbortSignal.timeout(8000), referrerPolicy: "no-referrer" })
    .then((response) => {
      if (!response.ok) throw new Error("Counter unavailable");
      return response.json();
    })
    .then((data) => {
      const count = Number(data.value);
      if (Number.isSafeInteger(count) && count >= 0) siteViews.textContent = count.toLocaleString("en-US");
    })
    .catch(() => { siteViews.textContent = "—"; });
}
