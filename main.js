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
