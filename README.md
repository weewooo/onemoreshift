# One More Shift — website

Static one-page site for **One More Shift** (free Windows FPS with offline solo and private two-player modes, fully vibe-coded by Astra 6.3).
Plain HTML/CSS/JS. No build step, no dependencies, no external requests (fonts are self-hosted).

The media comes from the game's Website-Kit (0.3.3, 18 December 2026). The download is the public Windows playtest v0.3.4.1.

## Files

| Path | What |
|---|---|
| `index.html` | The whole page |
| `style.css` | Styles (colours and type from the game UI) |
| `main.js` | Small behaviours: promo slot, section videos play only on screen, multiplier gauge, gallery lightbox, copy hash |
| `assets/video/` | 4 hero loops: `-720p.webm` (used first), `.mp4` (Safari fallback), `-poster.jpg` |
| `assets/img/` | 9 screenshots, each as 1920 px original and `-960.jpg` |
| `assets/fonts/` | Barlow + Barlow Condensed, SIL OFL 1.1 (licence file included) |
| `assets/brand/` | Favicon, touch icon, 512 px icon, social share image |

Total ~120 MB, almost all video. Largest single file is the 1080p trailer (47 MB), under GitHub's 100 MB limit.

## Deploy

It is a static folder: upload everything as-is to the web root.

**Live:** GitHub Pages from `main`, `/ (root)`, custom domain `onemoreshift.relicstech.site` (`CNAME` file; Cloudflare DNS: `CNAME onemoreshift → weewooo.github.io`, grey cloud). Push to `main` = deploy.

`.nojekyll` is already there so Pages serves the files untouched.

**Caddy (alternative, not used)**
```
shift.example.com {
    root * /srv/one-more-shift-site
    encode zstd gzip
    file_server
    header /assets/* Cache-Control "public, max-age=604800"
}
```

**Domain:** the trailer's end card shows `onemoreshift.relicstech.site`, so the page is set up for it: `CNAME` file for GitHub Pages and absolute `og:`/`twitter:` URLs (link previews with image and video). DNS: a `CNAME` record `onemoreshift` → `<user>.github.io` (or an A record to the server when using Caddy). Different domain → change `CNAME` and the URLs in the `<head>` of `index.html`.

## Trailer

Section 01 plays `assets/video/trailer-1080p.mp4` (~4 Mbit/s, 47 MB) or `trailer-720p.mp4` (24 MB) on phones and data-saver connections, both re-encoded from `Website-Kit/video/trailer-v2-1080p.mp4` (176 MB, too big for GitHub's 100 MB file limit). Poster: `trailer-poster.jpg` (the "Built with Astra 6.3" frame at 0:15). The chapter buttons under the player jump to the times in their `data-t` attribute (seconds). The hero button "Watch the trailer" scrolls there and starts it with sound.

Sound credits (CC BY, required wherever the video is published) are in the "Music & sound credits" fold under the player. **The music licence (kulakovka, Pixabay) still has to be checked before the site goes public**, as the Website-Kit notes.

New trailer: re-encode with
```
ffmpeg -i trailer.mp4 -c:v libx264 -preset slow -crf 23 -maxrate 5M -bufsize 10M -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart assets/video/trailer-1080p.mp4
ffmpeg -i trailer.mp4 -vf scale=-2:720 -c:v libx264 -preset slow -crf 24 -maxrate 2500k -bufsize 5M -pix_fmt yuv420p -c:a aac -b:a 128k -movflags +faststart assets/video/trailer-720p.mp4
```
and update the chapter times.

## Updating for a new build

Check the published release asset on GitHub. Update both download links, version labels, size in decimal MB, exact byte count and release notes link in `index.html`. Use the same SHA-256 for the visible hash and `data-copy`. Add a Build log entry, move `is-now` and adjust the desktop column count in `style.css` to fit the list. Update the public download link below.

## Links used

- Download: `https://github.com/weewooo/one-more-shift/releases/download/v0.3.4.1/OneMoreShift-Setup.exe`
- Discord: `https://discord.gg/uGYAzs5kNr` (nav, hero, briefing, download card, footer)
- Source / issues: `https://github.com/weewooo/one-more-shift`
- Credits: `https://github.com/weewooo/one-more-shift/blob/main/source/ASSET_LICENSES.md`

## Rights

Screenshots, videos and icon belong to the project and may be used on the site (Website-Kit README). No raw Mixamo/Pixabay files are included. Fonts: SIL OFL 1.1, see `assets/fonts/OFL_Barlow.txt`.

**Seeking needs HTTP range requests.** GitHub Pages and Caddy support them. `python3 -m http.server` does not, so chapter jumps restart at 0:00 when testing locally with it.
