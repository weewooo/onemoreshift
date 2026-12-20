# One More Shift website

The [public website](https://onemoreshift.relicstech.site/) serves the [Windows playtest](https://github.com/weewooo/one-more-shift/releases/tag/v0.3.5.2) from GitHub Releases. Both download buttons use the same pinned installer. To update the page, verify the release asset, then update the version, both links, byte count and both SHA-256 values in index.html.

GitHub Pages publishes the root of main. Keep CNAME and .nojekyll. No build step is needed. The site uses local screenshots and self-hosted fonts. The font licence is included in assets/fonts.