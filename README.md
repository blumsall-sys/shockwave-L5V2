# SHOCKWAVE

A gravity-powered arena survival game with Sunny and Peaches.

[Play the browser test](https://blumsall-sys.github.io/shockwave-L5V2/)

## Play

Use a current browser with WebGPU. Desktop supports keyboard/mouse and gamepad, solo, local cooperative split-screen and local versus. Mobile play is solo, with landscape touch controls. Online/LAN remains disabled for this test. Unsupported GPUs receive the capability check before downloading the game.

The first visit downloads game content and may reload once to enable browser isolation. The site contains BC and ASTC texture sets; each device downloads its supported set. Phones prefer ASTC when available, while desktop keeps its BC preference.

## Mobile compatibility build

The refreshed native browser executable includes separate mobile meshes: Sunny 28,101 vertices, Peaches 29,567 and Dogbot 16,756. Original desktop meshes are retained. iPhone/iPad defaults to a CPU-skinning fallback; Android defaults to per-section GPU bone buffers. These are compatibility workarounds, not a confirmed Apple driver diagnosis. Native mobile solo-only menus, one-local-player limits and cooperative/versus start guards are now included in this release.

Local validation passed for the native Windows package, desktop browser forward/deferred rendering, Peaches selection, local cooperative split-screen, and iPhone/Android Chrome emulation. Character visibility, rendering policy, simultaneous touch controls, camera look, cancellation and native ability-icon touch were checked. Actual phone GPU rendering and performance still require physical-device verification; emulation on Windows/Nvidia does not certify Apple or Android GPUs.

## Touch controls

MOVE, CAST/FIRE and AIM sit on the left. LOOK and JUMP sit on the right, with CROUCH beside GRAB/MELEE. Tap the existing shockwave, overdrive and med-patch HUD icons to use their abilities. Tap GRAB/MELEE to strike; hold for 240 ms to grab, drag to aim and release to launch. Cancelling a touch does not trigger melee. MORE contains pickup/drop/revive, sprint, grenade and menu tools. Menus accept direct touch, with no arrow/select overlay. The layout follows the visible viewport and safe areas.

## Diagnostics

MORE → HELP → SAVE DIAGNOSTICS downloads a bounded local report. Version 8 / schema 4 includes the native skinning policy, CPU-skinned character count, missing mobile assets, device limits and GPU errors. Optional `?meshdiag=1` tracks GPU-skinning and fracture draws separately; CPU-skinned characters use local vertex factories and are excluded from the GPU-skin counter. Nothing is uploaded automatically.

The older HELP character comparison remains opt-in and reloads the game. Controlled mobile `?skinning=cpu`, `?skinning=legacy` and `?skinning=scene` comparisons are available for troubleshooting. Default mobile settings are selected automatically.

## Menu

The clean background, separate animated character art and selection glow, 40% panel fill, character choices and supplied looping background music are retained. Combat rules and desktop input remain unchanged.

## Deployment

Release `browser-test-2027-01-02-mobile-compatibility` contains the native base package `shockwave-browser-site.zip`. The Pages workflow applies the repository's `web/` touchscreen shell over it. Base website: 792,071,309 bytes; ZIP: 684,995,254 bytes. The workflow enforces the 1,000,000,000-byte Pages limit after applying the shell.

ZIP SHA-256: `639f834d4eb6eb235badf74c046b7ead3767f504005be21f1042b67ec32c2566`.

The previous `browser-test-2027-01-01-layered-selection` and `browser-test` releases remain available for rollback through the workflow's `release_tag` input. Native source, editor assets, SDK files and debug symbols are not published.
