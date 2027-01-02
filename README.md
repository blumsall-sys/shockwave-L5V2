# SHOCKWAVE

A gravity-powered arena survival game with Sunny and Peaches.

[Play the browser test](https://blumsall-sys.github.io/shockwave-L5V2/)

## Play

Use current Chrome on Windows with WebGPU enabled. Click Play when the game has loaded. Solo, local cooperative split-screen, and local versus modes are included. Online / LAN is disabled for this local test. Keyboard/mouse and Xbox controller mappings are available under Settings & Help; play controls also appear before a match starts.

The first load downloads game content and may reload once to enable browser isolation.

## Updated menu

The menu uses a clean background, separate animated Sunny and Peaches artwork, glowing selection outlines, a 40% panel fill, and looping background music. Solo defaults to Sunny and allows either character. Two-player setup highlights both characters, and local versus allows swapping their player assignments.

## Mobile touch controls

On supported touchscreen devices, two thumb zones flank a full-height game view. MOVE, CAST/FIRE and AIM sit on the left; LOOK and JUMP sit on the right, with CROUCH beside GRAB/MELEE. Tap the existing shockwave, overdrive and med-patch HUD icons to activate their abilities. There is no extra WAVE button, and overdrive/med patch are no longer in MORE. The HUD hit areas account for its 72% render scale and bottom-left pivot. Tap GRAB/MELEE to strike; hold for 240 ms to grab, then drag to aim and release to launch. Cancelling a touch never triggers melee. The layout follows the browser's visible viewport and safe areas. Desktop controls remain unchanged.

MORE → HELP → SAVE DIAGNOSTICS downloads a bounded local JSON report of the current browser, adapter/device features, GPU limits and both scoped and unhandled rendering errors. Nothing is uploaded automatically. HELP → START CHARACTER TEST reloads into the optional rendering comparison. A CHARACTER TEST ACTIVE badge confirms selection; it persists in this browser tab across reloads. HELP → EXIT CHARACTER TEST restores normal rendering and reloads. The equivalent `?meshcompat=1&prewarm=0&freshmodules=0&meshdiag=1` comparison uses the engine's own device with a 16-storage-buffer limit, disables optional prewarming/fresh-module handling, and records shader/pipeline/draw counters. This is an investigation mode, not a confirmed iPhone mesh fix. Default rendering settings remain unchanged. Version 7 reports explicitly identify active test switches; uncollected draw counters are null rather than misleading zeroes. The newest iPhone report ran default rendering with detailed tracking off, so it did not establish the comparison result. The in-page launcher was verified against the existing game: the native device requested and received 16 storage buffers, and detailed tracking captured live skeletal-candidate draws without GPU errors on Windows/Nvidia. Physical iPhone validation is still required.

A physical-phone report of the player character remaining invisible is still under investigation; this control-layout update does not claim to fix that rendering/camera issue.

Mobile-only solo menus, a one-local-player cap, direct native HUD touch routing and co-op/versus start guards have been implemented in the Unreal project. These native changes are not in the existing browser release and require a future browser rebuild. The browser shell alone does not enforce those backend restrictions in the old release. Testing used Chrome mobile emulation, including simultaneous touches and cancellation; physical phone performance has not been certified.

This release still requires WebGPU and BC-compressed texture support. Some phones do not support those textures. The compatibility check remains active; broader phone coverage requires a future ASTC texture cook. No Unreal compile, cook or package was performed for the touch update.

The `web/` files are applied over the existing release during Pages deployment. The original release ZIP is unchanged. Changes to `web/` automatically redeploy the website; manual deployment can disable `mobile_controls` to restore the original browser shell.

## Deployment

The base Shipping release contains 487,314,561 bytes. Deployment adds the small mobile browser shell and enforces the 1,000,000,000-byte limit again. Release `browser-test-2027-01-01-layered-selection` contains `shockwave-browser-site.zip` (382,169,088 bytes). The deployment workflow downloads this package and publishes its extracted contents to GitHub Pages.

ZIP SHA-256: `c5ede812f9154df56abdc031d775e5a1192fb638831955535f6974f7b56f2142`.

Chrome checks passed for forward and deferred rendering with zero WebGPU errors, Peaches solo selection and gameplay, and local cooperative split-screen under a static-host subpath with service-worker isolation.

The previous `browser-test` release remains available for rollback through the workflow's `release_tag` input. Unreal source, editor assets, SDK files, and debug symbols are not published.
