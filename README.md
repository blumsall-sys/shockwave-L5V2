# SHOCKWAVE

A gravity-powered arena survival game with Sunny and Peaches.

Browser test: https://blumsall-sys.github.io/shockwave-L5V2/

## Play

Use current Chrome on Windows with WebGPU enabled. Click Play when the game has loaded. Solo, local cooperative split-screen, and local versus modes are included. Keyboard/mouse and Xbox controller mappings are available under Settings & Help.

The first load downloads game content and may reload once to enable browser isolation. Online multiplayer requires a separate game server and relay and is unavailable on this static-host test.

## Deployment

The Shipping website contains 463,244,772 bytes (below the 1,000,000,000-byte limit). The `browser-test` release contains `shockwave-browser-site.zip`. The deployment workflow downloads this package and publishes only its extracted contents to GitHub Pages.

Unreal source, editor assets, SDK files, and debug symbols are not published.
