// Pantry recipe library — read-only static build.
// No stock checks, no cooking, no edits, no substitutions. Just the book.

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
));

let RECS = [];
const RF = { q: "", sort: "default", healthy: false, cuisine: "", meal: "" };

function fmtMl(ml) {
  if (ml >= 1000) return (ml / 1000).toFixed(ml >= 10000 ? 0 : 1) + " L";
  return Math.round(ml) + " ml";
}

function kcalPerProtein(r) {
  const p = Number(r.protein_srv) || 0;
  const k = Number(r.kcal_srv) || 0;
  if (p <= 0 || k <= 0) return "—";
  return Math.round(k / p) + " kcal/g protein";
}

function filtered() {
  let rows = RECS.slice();
  const q = RF.q.toLowerCase().trim();
  if (q) {
    rows = rows.filter((r) =>
      r.name.toLowerCase().includes(q) ||
      r.items.some((i) => String(i.name).toLowerCase().includes(q)) ||
      (r.cuisine || "").toLowerCase().includes(q));
  }
  if (RF.healthy) rows = rows.filter((r) => r.healthy);
  if (RF.cuisine) rows = rows.filter((r) => (r.cuisine || "") === RF.cuisine);
  if (RF.meal) rows = rows.filter((r) => (r.meal_type || "") === RF.meal);
  const s = RF.sort;
  if (s === "density") rows.sort((a, b) => (a.kcal_per_100ml || 9999) - (b.kcal_per_100ml || 9999));
  else if (s === "kcal") rows.sort((a, b) => a.kcal_srv - b.kcal_srv);
  else if (s === "protein") rows.sort((a, b) => {
    const pa = a.protein_srv / Math.max(1, a.kcal_srv), pb = b.protein_srv / Math.max(1, b.kcal_srv);
    return pb - pa;
  });
  else if (s === "volume") rows.sort((a, b) => (b.volume_ml || 0) - (a.volume_ml || 0));
  else if (s === "name") rows.sort((a, b) => a.name.localeCompare(b.name));
  return rows;
}

function card(r) {
  const srv = r.servings || 1;
  const img = r.image
    ? `<img src="${esc(r.image)}" alt="" loading="lazy" onerror="this.style.display='none'">`
    : "";
  const tags = [];
  if (r.healthy) tags.push(`<span class="tag healthy">healthy</span>`);
  if (r.cuisine) tags.push(`<span class="tag">${esc(r.cuisine)}</span>`);
  if (r.meal_type) tags.push(`<span class="tag">${esc(r.meal_type)}</span>`);
  return `<div class="card" data-recipe="${esc(r.id)}">
    <div class="thumb">
      ${img}
      <span class="ph">${esc((r.name || "?")[0])}</span>
    </div>
    <div class="body">
      <div class="name">${esc(r.name)}</div>
      <div class="macline">${Math.round(r.kcal_srv)} <span>kcal/srv</span> ·
        ${Math.round(r.protein_srv)} <span>P</span> ·
        ${Math.round(r.carb_srv)} <span>C</span> ·
        ${Math.round(r.fat_srv)} <span>F</span></div>
      ${r.volume_ml ? `<div class="vol">≈ ${fmtMl(r.volume_ml / srv)}/srv ·
        ${Math.round(r.kcal_per_100ml || 0)} kcal/100 ml · ${kcalPerProtein(r)}</div>` : ""}
      <div class="tags">${tags.join("")}</div>
      <div class="meta">prepared ${r.times_prepared || 1}×${r.source_url ? " · source" : ""}</div>
    </div>
  </div>`;
}

function render() {
  const rows = filtered();
  const grid = $("#grid");
  if (!grid) return;
  grid.innerHTML = rows.map(card).join("");
  $("#empty").hidden = rows.length > 0;
  $("#stats").textContent = `${rows.length} of ${RECS.length} recipes`;
}

function openModal(id) {
  const r = RECS.find((x) => x.id === id);
  if (!r) return;
  const srv = r.servings || 1;
  const ingRows = r.items.map((i) => `<tr class="${i.optional ? "opt" : ""}">
      <td>${esc(i.name)}${i.note ? `<span class="note">${esc(i.note)}</span>` : ""}</td>
      <td class="qty">${esc(i.qty)}</td>
      <td class="num">${i.kcal}</td>
      <td class="num">${i.protein}</td>
      <td class="num">${i.fat}</td>
      <td class="num">${i.carb}</td>
    </tr>`).join("");
  const vol = r.volume_ml
    ? `<div class="volbox">
         <span><b>≈ ${fmtMl(r.volume_ml)}</b> total</span>
         <span><b>${Math.round(r.kcal_per_100ml || 0)}</b> kcal / 100 ml</span>
         <span><b>${kcalPerProtein(r).replace(" kcal/g protein", "")}</b> kcal per g protein</span>
       </div>`
    : "";
  const modal = $("#modal");
  modal.innerHTML = `<div class="sheet">
    ${r.image ? `<img class="hero" src="${esc(r.image)}" alt="" onerror="this.style.display='none'">` : ""}
    <div class="inner">
      <button class="close" id="close">Close</button>
      <h2>${esc(r.name)}</h2>
      <div class="sub">${[r.cuisine, r.meal_type].filter(Boolean).map(esc).join(" · ")}
        ${r.cuisine || r.meal_type ? "· " : ""}base ${srv} serving${srv === 1 ? "" : "s"}
        · prepared ${r.times_prepared || 1}×</div>
      <div class="macs">
        <div><b>${Math.round(r.kcal_srv)}</b>kcal / srv</div>
        <div><b>${r.protein_srv.toFixed(1)}</b>g protein</div>
        <div><b>${r.carb_srv.toFixed(1)}</b>g carbs</div>
        <div><b>${r.fat_srv.toFixed(1)}</b>g fat</div>
        <div><b>${Math.round(r.kcal_total)}</b>kcal total</div>
      </div>
      ${vol}
      <h3>Ingredients</h3>
      <table class="ing">
        <thead><tr><th>Ingredient</th><th>Amount</th><th>kcal</th><th>P</th><th>F</th><th>C</th></tr></thead>
        <tbody>${ingRows}</tbody>
      </table>
      <h3>Method</h3>
      <div class="steps">${esc(r.instructions)}</div>
      ${r.notes ? `<div class="notes">${esc(r.notes)}</div>` : ""}
      ${r.source_url ? `<p style="margin-top:14px"><a class="src" href="${esc(r.source_url)}" target="_blank" rel="noopener">${esc(r.source_url)}</a></p>` : ""}
    </div>
  </div>`;
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
}

function closeModal() {
  $("#modal").classList.add("hidden");
  document.body.style.overflow = "";
}

function init() {
  const modal = $("#modal");
  modal.addEventListener("click", (e) => { if (e.target.id === "close" || e.target === modal) closeModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });
  $("#grid").addEventListener("click", (e) => {
    const c = e.target.closest("[data-recipe]");
    if (c) openModal(c.dataset.recipe);
  });
  $("#q").addEventListener("input", (e) => { RF.q = e.target.value; render(); });
  $("#sort").addEventListener("change", (e) => { RF.sort = e.target.value; render(); });
  $("#healthy").addEventListener("change", (e) => { RF.healthy = e.target.checked; render(); });
  $("#cuisine").addEventListener("change", (e) => { RF.cuisine = e.target.value; render(); });
  $("#meal").addEventListener("change", (e) => { RF.meal = e.target.value; render(); });
}

fetch("recipes.json").then((r) => r.json()).then((data) => {
  RECS = data;
  const cuisines = [...new Set(RECS.map((r) => r.cuisine).filter(Boolean))].sort();
  const meals = [...new Set(RECS.map((r) => r.meal_type).filter(Boolean))].sort();
  $("#cuisine").innerHTML += cuisines.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("");
  $("#meal").innerHTML += meals.map((m) => `<option value="${esc(m)}">${esc(m)}</option>`).join("");
  init();
  render();
}).catch((e) => {
  $("#grid").innerHTML = `<div class="empty">Could not load recipes.json — ${esc(e.message)}</div>`;
});
