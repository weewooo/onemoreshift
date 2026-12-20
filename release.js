// Match the game's numeric version ordering, including public playtests.
(() => {
  const repo = "weewooo/one-more-shift";
  const releases = `https://github.com/${repo}/releases`;
  const filename = "OneMoreShift-Setup.exe";
  const status = document.querySelector("[data-release-status]");
  const interval = 5 * 60 * 1000;
  let lastCheck = 0;

  function newest(rows) {
    let best;
    for (const row of rows) {
      const tag = row?.tag_name;
      if (row?.draft !== false || typeof tag !== "string" ||
          !/^v(?:0|[1-9]\d{0,8})(?:\.(?:0|[1-9]\d{0,8})){2,3}$/.test(tag)) continue;
      const url = `${releases}/download/${tag}/${filename}`;
      const asset = Array.isArray(row.assets) && row.assets.find(a =>
        a?.name === filename && a.state === "uploaded" && a.browser_download_url === url &&
        Number.isSafeInteger(a.size) && a.size > 0 && /^sha256:[a-f0-9]{64}$/i.test(a.digest));
      if (!asset) continue;
      const parts = tag.slice(1).split(".");
      // Pad each field separately so 0.3.10 sorts above 0.3.9 and 0.3.9.9.
      const key = Array.from({ length: 4 }, (_, i) => (parts[i] || "0").padStart(9, "0")).join("");
      if (!best || key > best.key) best = { key, tag, url, size: asset.size, hash: asset.digest.slice(7) };
    }
    return best;
  }

  async function refresh() {
    if (document.hidden || Date.now() - lastCheck < interval) return;
    lastCheck = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, {
        signal: controller.signal, credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store"
      });
      if (!response.ok) throw new Error();
      const release = newest(await response.json());
      if (!release) throw new Error();
      document.querySelectorAll("[data-installer]").forEach(a => { a.href = release.url; });
      document.querySelectorAll("[data-version]").forEach(el => { el.textContent = release.tag; });
      document.querySelector("[data-release-page]").href = releases + "/tag/" + release.tag;
      document.querySelector("[data-size]").textContent = release.size;
      document.querySelector(".hash").textContent = release.hash;
      document.querySelector("[data-copy]").dataset.copy = release.hash;
      document.querySelectorAll(".buildlog__v").forEach(el => {
        el.parentElement.classList.toggle("is-now", "v" + el.textContent === release.tag);
      });
      status.hidden = true;
    } catch {
      // Keep the entire last known set of links and checksums intact.
      status.hidden = false;
    } finally {
      clearTimeout(timer);
    }
  }

  refresh();
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("pageshow", refresh);
  setInterval(refresh, interval);
})();
