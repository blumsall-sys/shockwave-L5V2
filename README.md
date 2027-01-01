# SHOCKWAVE

A gravity-powered arena survival game with Sunny and Peaches.

[Play the browser test](https://blumsall-sys.github.io/shockwave-L5V2/)

## Play

Use current Chrome on Windows with WebGPU enabled. Click Play when the game has loaded. Solo, local cooperative split-screen, and local versus modes are included. Online / LAN is disabled for this local test. Keyboard/mouse and Xbox controller mappings are available under Settings & Help; play controls also appear before a match starts.

The first load downloads game content and may reload once to enable browser isolation.

## Updated menu

The menu uses a clean background, separate animated Sunny and Peaches artwork, glowing selection outlines, a 40% panel fill, and looping background music. Solo defaults to Sunny and allows either character. Two-player setup highlights both characters, and local versus allows swapping their player assignments.

## Deployment

The Shipping website contains 487,314,561 bytes, below the 1,000,000,000-byte limit. Release `browser-test-2027-01-01-layered-selection` contains `shockwave-browser-site.zip` (382,169,088 bytes). The deployment workflow downloads this package and publishes its extracted contents to GitHub Pages.

ZIP SHA-256: `c5ede812f9154df56abdc031d775e5a1192fb638831955535f6974f7b56f2142`.

Chrome checks passed for forward and deferred rendering with zero WebGPU errors, Peaches solo selection and gameplay, and local cooperative split-screen under a static-host subpath with service-worker isolation.

The previous `browser-test` release remains available for rollback through the workflow's `release_tag` input. Unreal source, editor assets, SDK files, and debug symbols are not published.
