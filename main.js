// One More Shift — small page behaviours. No dependencies.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Top bar turns solid after the hero starts scrolling away.
  const bar = document.querySelector(".bar");
  const onScroll = () => bar.classList.toggle("is-solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ----- Payroll multiplier: climbs while in view, drains when you look away -----
  const mult = document.getElementById("mult-val");
  const multBar = document.getElementById("mult-bar");
  if (mult) {
    let m = 1, timer = null;
    const draw = () => { mult.textContent = `×${m.toFixed(1)}`; multBar.style.width = `${((m - 1) / 7) * 100}%`; };
    const run = () => {
      clearInterval(timer);
      timer = setInterval(() => {
        m = Math.min(8, m + (Math.random() < 0.25 ? 0.5 : 0.1));
        draw();
        if (m >= 8) clearInterval(timer);
      }, 260);
    };
    const drain = () => { clearInterval(timer); m = 1; draw(); };
    if (reduce) { m = 8; draw(); }
    else new IntersectionObserver(([e]) => (e.isIntersecting ? run() : drain()), { threshold: 0.5 })
      .observe(mult.closest(".mult"));
  }

  // ----- Gallery lightbox -----
  const box = document.getElementById("lightbox");
  const boxImg = box?.querySelector("img");
  document.querySelectorAll(".shot, .monitor__screen").forEach((a) => {
    a.addEventListener("click", (ev) => {
      if (!box?.showModal) return;
      ev.preventDefault();
      boxImg.src = a.href;
      boxImg.alt = a.querySelector("img").alt;
      box.showModal();
    });
  });
  box?.addEventListener("click", (ev) => { if (ev.target === box) box.close(); });

  // ----- Copy hash -----
  document.querySelectorAll("[data-copy]").forEach((b) => {
    b.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = "Copied"; }
      catch { b.textContent = "Select it"; }
      setTimeout(() => (b.textContent = "Copy"), 1600);
    });
  });
})();

const menu = document.querySelector(".menu");
const collapse = () => menu.setAttribute("aria-expanded", "false");
menu.addEventListener("click", () => menu.setAttribute("aria-expanded", menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", e => { if (!menu.contains(e.target)) collapse(); });
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && menu.getAttribute("aria-expanded") === "true") {
    collapse();
    menu.focus();
  }
});

const trailer = document.querySelector(".trailer");
const film = trailer.querySelector("video");
if (matchMedia("(max-width: 760px)").matches || navigator.connection?.saveData) {
  film.src = "assets/video/trailer-720p.mp4";
}
document.querySelector("#watch").addEventListener("click", e => {
  if (!trailer.showModal || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  trailer.showModal(); updateYard();
  film.play().catch(() => { /* Native controls remain available. */ });
});
trailer.addEventListener("close", () => film.pause());
trailer.addEventListener("click", e => { if (e.target === trailer) trailer.close(); });

const yard = document.querySelector(".hero__image");
const motion = document.querySelector(".motion");
let animate = !matchMedia("(prefers-reduced-motion: reduce)").matches && !navigator.connection?.saveData;
let onScreen = false;
function updateYard() {
  if (animate && onScreen && !trailer.open && !document.hidden) {
    if (!yard.src) yard.src = "assets/kiln.mp4";
    yard.play().catch(() => { if (yard.paused) showMotionState(); });
  } else yard.pause();
}
function showMotionState() {
  motion.textContent = yard.paused ? "▶" : "Ⅱ";
  motion.setAttribute("aria-label", yard.paused ? "Play background video" : "Pause background video");
}
motion.hidden = false;
motion.onclick = () => { animate = yard.paused; updateYard(); };
yard.onplay = yard.onpause = showMotionState;
new IntersectionObserver(([entry]) => {
  onScreen = entry.isIntersecting;
  updateYard();
}).observe(yard);
document.addEventListener("visibilitychange", updateYard);
trailer.addEventListener("close", updateYard);
