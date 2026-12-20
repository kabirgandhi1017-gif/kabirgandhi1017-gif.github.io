// typing effect
const lines = [
  "Politics & IR at UCL",
  "Treasurer, UCL Entrepreneurs",
  "Making product films in code",
  "Into startups, VC & AI policy",
];
const typedEl = document.getElementById("typed");
let li = 0, ci = 0, deleting = false;
function tick() {
  const line = lines[li];
  typedEl.textContent = line.slice(0, ci);
  if (!deleting && ci < line.length) { ci++; setTimeout(tick, 55); }
  else if (!deleting) { deleting = true; setTimeout(tick, 1600); }
  else if (ci > 0) { ci--; setTimeout(tick, 25); }
  else { deleting = false; li = (li + 1) % lines.length; setTimeout(tick, 300); }
}
tick();

// cursor glow
const glow = document.querySelector(".glow");
window.addEventListener("pointermove", (e) => {
  glow.style.left = e.clientX + "px";
  glow.style.top = e.clientY + "px";
});

// nav border on scroll
const nav = document.querySelector(".nav");
window.addEventListener("scroll", () => nav.classList.toggle("scrolled", document.getElementById("top").getBoundingClientRect().top < 80));

// reveal on scroll
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll(".section-head, .vcard, .log li, .edu > div, .icard, .contact > *")
  .forEach((el) => { el.classList.add("reveal"); io.observe(el); });

// video hover preview + lightbox
const lb = document.getElementById("lightbox");
const lbVideo = document.getElementById("lbVideo");
function closeLightbox() { lbVideo.pause(); lbVideo.removeAttribute("src"); lbVideo.load(); lb.hidden = true; }
document.querySelectorAll(".vcard").forEach((card) => {
  const v = card.querySelector("video");
  card.addEventListener("mouseenter", () => v.play().catch(() => {}));
  card.addEventListener("mouseleave", () => v.pause());
  card.addEventListener("click", () => {
    lbVideo.src = card.dataset.src;
    lb.hidden = false;
    lbVideo.play().catch(() => {});
  });
});
document.getElementById("lbClose").addEventListener("click", closeLightbox);
lb.addEventListener("click", (e) => { if (e.target === lb) closeLightbox(); });

// command palette
const palette = document.getElementById("palette");
const pInput = document.getElementById("pInput");
const pList = document.getElementById("pList");
const commands = [
  { label: "Go to Work", k: "01", run: () => location.hash = "work" },
  { label: "Go to Experience", k: "02", run: () => location.hash = "experience" },
  { label: "Go to Interests", k: "03", run: () => location.hash = "interests" },
  { label: "Open CV", k: "pdf", run: () => window.open("kabir-gandhi-cv.pdf", "_blank") },
  { label: "Copy email", k: "@", run: () => navigator.clipboard.writeText("kabirgandhi1017@gmail.com") },
  { label: "Send email", k: "mail", run: () => location.href = "mailto:kabirgandhi1017@gmail.com" },
  { label: "Back to top", k: "↑", run: () => scrollTo({ top: 0 }) },
];
let active = 0, shown = commands;
function render() {
  const q = pInput.value.toLowerCase();
  shown = commands.filter((c) => c.label.toLowerCase().includes(q));
  active = Math.min(active, Math.max(shown.length - 1, 0));
  pList.innerHTML = "";
  shown.forEach((c, i) => {
    const li = document.createElement("li");
    li.className = i === active ? "active" : "";
    li.innerHTML = `<span>${c.label}</span><span class="k">${c.k}</span>`;
    li.addEventListener("click", () => runCmd(c));
    li.addEventListener("mousemove", () => { if (active !== i) { active = i; render(); } });
    pList.appendChild(li);
  });
}
function openPalette() { palette.hidden = false; pInput.value = ""; active = 0; render(); pInput.focus(); }
function closePalette() { palette.hidden = true; }
function runCmd(c) { closePalette(); c.run(); }
document.getElementById("openPalette").addEventListener("click", openPalette);
palette.addEventListener("click", (e) => { if (e.target === palette) closePalette(); });
pInput.addEventListener("input", () => { active = 0; render(); });
document.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palette.hidden ? openPalette() : closePalette(); return; }
  if (e.key === "Escape") { closePalette(); if (!lb.hidden) closeLightbox(); return; }
  if (palette.hidden) return;
  if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % shown.length; render(); }
  if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + shown.length) % shown.length; render(); }
  if (e.key === "Enter" && shown[active]) runCmd(shown[active]);
});

// London clock
const clock = document.getElementById("clock");
function updateClock() {
  clock.textContent = new Date().toLocaleTimeString("en-GB", { timeZone: "Europe/London", hour: "2-digit", minute: "2-digit" });
}
updateClock(); setInterval(updateClock, 30000);
