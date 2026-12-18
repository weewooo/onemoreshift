// One More Shift — small page behaviours. No dependencies.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Top bar turns solid after the hero starts scrolling away.
  const bar = document.querySelector(".bar");
  const onScroll = () => bar.classList.toggle("is-solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // ----- Trailer -----
  const trailer = document.getElementById("trailer");
  const promo = document.getElementById("promo");
  if (trailer) {
    const start = document.getElementById("trailer-start");
    const chapters = [...promo.querySelectorAll(".chapters button")];
    const conn = navigator.connection || {};
    const small = window.matchMedia("(max-width: 900px)").matches;
    const src = (small || conn.saveData) ? trailer.dataset.srcSd : trailer.dataset.srcHd;
    trailer.replaceChildren();
    trailer.src = src;

    const seek = (t) => {
      if (typeof t !== "number") return;
      // Before metadata has loaded a seek can be dropped, so wait for it.
      if (trailer.readyState >= 1) trailer.currentTime = t;
      else trailer.addEventListener("loadedmetadata", () => { trailer.currentTime = t; }, { once: true });
    };
    const play = (t) => {
      seek(t);
      trailer.controls = true;
      promo.classList.add("is-playing");
      trailer.play().catch(() => {});
    };
    start.addEventListener("click", () => play());
    chapters.forEach((c) => c.addEventListener("click", () => play(Number(c.dataset.t))));

    // Hero button: scroll to the monitor and start (the click counts as the gesture, so sound is allowed).
    document.querySelectorAll("[data-play-trailer]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        promo.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
        play(0);
      });
    });

    // Highlight the running chapter.
    trailer.addEventListener("timeupdate", () => {
      const t = trailer.currentTime;
      let cur = 0;
      chapters.forEach((c, i) => { if (t >= Number(c.dataset.t)) cur = i; });
      chapters.forEach((c, i) => c.classList.toggle("is-on", i === cur));
    });
    trailer.addEventListener("ended", () => { promo.classList.remove("is-playing"); trailer.controls = false; trailer.load(); });

    // Don't keep talking from off-screen.
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(([e]) => { if (!e.isIntersecting && !trailer.paused) trailer.pause(); }, { threshold: 0.2 })
        .observe(trailer);
    }
  }

  // ----- Section videos: play only while on screen -----
  const vids = document.querySelectorAll("video[data-autoplay]");
  if ("IntersectionObserver" in window && !reduce) {
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.preload = "auto"; e.target.play().catch(() => {}); }
        else e.target.pause();
      }
    }, { threshold: 0.35 });
    vids.forEach((v) => io.observe(v));
  }
  if (reduce) document.querySelector(".hero__video")?.pause();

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
  document.querySelectorAll(".shot").forEach((a) => {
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
