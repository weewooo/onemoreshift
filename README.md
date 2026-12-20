# One More Shift website

The [public website](https://onemoreshift.relicstech.site/) reads [public releases](https://github.com/weewooo/one-more-shift/releases) on load and refreshes the download while the page is open. Publish a release or prerelease with a numeric tag like v0.3.6 or v0.3.6.1 and attach OneMoreShift-Setup.exe. Both buttons, the release page, byte count and SHA-256 update together. A source push alone does not publish an installer.

The HTML contains a known working fallback for browsers without JavaScript or GitHub API access. Keep the fallback links, labels, size and digest in sync when changing that baseline. Historical patch notes remain editorial.

GitHub Pages publishes the root of main. Keep CNAME and .nojekyll. No build step is needed. The site uses local screenshots and self-hosted fonts. The font licence is included in assets/fonts.