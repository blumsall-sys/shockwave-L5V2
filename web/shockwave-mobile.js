/* Browser-only touch adapter. Uses the game's existing standard gamepad bindings. */
(() => {
  'use strict';
  if (window.ShockwaveTouch) return;
  const query = new URLSearchParams(location.search);
  const touchDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 0 && (matchMedia('(pointer: coarse)').matches || /Macintosh/.test(navigator.userAgent)));
  let enabled = query.get('touch') === '1' || (query.get('touch') !== '0' && touchDevice);
  const axes = [0, 0, 0, 0], held = Array.from({length: 17}, () => new Set());
  const originalPads = navigator.getGamepads?.bind(navigator);
  let installed = false, root, mode = 'loading', ready = false;
  const keyCodes = {ArrowUp: 38, ArrowDown: 40, ArrowLeft:37, ArrowRight:39, Enter: 13, Escape: 27};
  function key(code, down) {
    const event = new KeyboardEvent(down ? 'keydown' : 'keyup', {
      key: code, code, keyCode: keyCodes[code], which: keyCodes[code], bubbles: true, cancelable: true
    });
    window.dispatchEvent(event);
  }
  function tap(code) { key(code, true); setTimeout(() => key(code, false), 90); }
  function poll() { window.Module?.ueGamepadPoll?.(); }
  function release() {
    axes.fill(0); held.forEach(s => s.clear());
    root?.querySelectorAll('.sw-pressed').forEach(el => el.classList.remove('sw-pressed'));
    root?.querySelectorAll('.sw-stick-knob').forEach(el => el.style.transform = 'translate(-50%,-50%)');
    document.dispatchEvent(new Event('sw-touch-reset'));
    poll();
  }
  function install() {
    if (installed || !enabled) return;
    try {
      Object.defineProperty(navigator, 'getGamepads', {configurable: true, value() {
        const real = Array.from(originalPads?.() || []);
        if (!enabled || !ready) return real;
        // Blend with a physical controller instead of inventing a second local player.
        let slot = real.findIndex(p => p?.connected);
        if (slot < 0) slot = 0;
        const physical = real[slot];
        const buttons = held.map((sources, i) => {
          const b = physical?.buttons[i], physicalValue = typeof b === 'number' ? b : b?.value || 0;
          const value = sources.size ? 1 : Math.max(physicalValue, b?.pressed ? 1 : 0);
          return {pressed: value > .5, touched: value > 0, value};
        });
        real[slot] = {id: physical?.id || 'SHOCKWAVE Touch', index: slot, connected: true,
          mapping: 'standard', timestamp: performance.now(), buttons,
          axes: axes.map((v, i) => Math.abs(v) > 0 ? v : physical?.axes[i] || 0)};
        return real;
      }});
      installed = true;
    } catch (e) { console.warn('SHOCKWAVE touch controller unavailable', e); }
  }
  function activate() {
    enabled = true; install(); document.documentElement.classList.add('sw-touch');
  }
  if (enabled) {
    activate();
    // The existing Wasm flag selects external gamepad controls, suppressing duplicate native sticks.
    const args = document.querySelector('meta[name="ue-args"]');
    if (args) args.content += ' -joystick';
    // These are page settings; all GPU/texture compatibility checks remain enabled.
    for (const [name, value] of [['ue-default-tier', 'forward'], ['ue-profile-ios', 'fps=30'], ['ue-profile-android', 'fps=30']]) {
      const meta = document.querySelector(`meta[name="${name}"]`);
      if (meta) meta.content = value;
    }
  }
  window.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' && query.get('touch') !== '0' && !enabled) activate();
  }, {capture: true});
  function el(tag, cls, text) {
    const node = document.createElement(tag); node.className = cls;
    if (text) node.textContent = text;
    return node;
  }
  function button(parent, label, action, help) {
    const node = el('button', 'sw-touch-button', label);
    node.type = 'button'; node.setAttribute('aria-label', help || label);
    node.dataset.action = String(action); parent.append(node);
    node.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      node.setPointerCapture(e.pointerId); node.classList.add('sw-pressed');
      if (typeof action === 'number') { held[action].add(e.pointerId); poll(); }
      else if (keyCodes[action]) tap(action);
      else if (action === 'more') root.classList.toggle('sw-more-open');
      else if (action === 'help') { release(); document.getElementById('sw-touch-help').showModal(); }
      else if (action === 'close') document.getElementById('sw-touch-help').close();
      else if (action === 'fullscreen') {
        const request = document.documentElement.requestFullscreen?.();
        request?.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
      }
    });
    const up = e => {
      if (typeof action === 'number') { held[action].delete(e.pointerId); poll(); }
      node.classList.remove('sw-pressed');
    };
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(name, up);
    return node;
  }
  function stick(parent, label, offset) {
    const pad = el('div', 'sw-stick sw-stick-' + label.toLowerCase());
    pad.setAttribute('aria-label', label + ' joystick'); pad.setAttribute('role', 'group');
    const knob = el('span', 'sw-stick-knob'); pad.append(knob, el('span', 'sw-stick-label', label));
    parent.append(pad); let finger = null;
    const move = e => {
      if (finger !== e.pointerId) return;
      const r = pad.getBoundingClientRect(), radius = r.width * .36;
      let x = (e.clientX - r.left - r.width / 2) / radius;
      let y = (e.clientY - r.top - r.height / 2) / radius;
      const length = Math.hypot(x, y); if (length > 1) { x /= length; y /= length; }
      const dead = v => Math.abs(v) < .12 ? 0 : v;
      axes[offset] = dead(x); axes[offset + 1] = dead(y);
      knob.style.transform = `translate(calc(-50% + ${x * radius}px),calc(-50% + ${y * radius}px))`;
      poll();
    };
    pad.addEventListener('pointerdown', e => {
      if (finger !== null) return;
      e.preventDefault(); finger = e.pointerId; pad.setPointerCapture(finger); move(e);
    });
    pad.addEventListener('pointermove', move);
    const end = e => {
      if (finger !== e.pointerId) return;
      finger = null; axes[offset] = axes[offset + 1] = 0;
      knob.style.transform = 'translate(-50%,-50%)'; poll();
    };
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(name, end);
    document.addEventListener('sw-touch-reset', () => { finger = null; });
  }
  function build() {
    root = el('section', 'sw-touch-ui'); root.id = 'sw-touch-ui'; root.hidden = true;
    root.setAttribute('aria-label', 'Touch controls');
    const bar = el('div', 'sw-touch-bar'); root.append(bar);
    button(bar, 'MENU', 'Escape', 'Pause or go back'); button(bar, 'HELP', 'help', 'Touch controls help');
    button(bar, 'FULL SCREEN', 'fullscreen', 'Enter fullscreen when supported');
    const menus = el('nav', 'sw-menu-nav'); menus.setAttribute('aria-label', 'Game menu navigation'); root.append(menus);
    button(menus, '▲', 'ArrowUp', 'Previous menu option'); button(menus, '▼', 'ArrowDown', 'Next menu option');
    button(menus, '◀', 'ArrowLeft', 'Decrease selected setting'); button(menus, '▶', 'ArrowRight', 'Increase selected setting');
    button(menus, 'SELECT', 'Enter', 'Select menu option'); button(menus, 'BACK', 'Escape', 'Back');
    const game = el('div', 'sw-game-controls'); root.append(game);
    stick(game, 'MOVE', 0); stick(game, 'LOOK', 2);
    const main = el('div', 'sw-action-grid'); game.append(main);
    for (const [label, index, help] of [['JUMP',0],['CAST / FIRE',7,'Hold to cast or fire; release to launch'],['AIM',6,'Hold to aim'],['GRAB',4,'Hold to lift and charge; release to launch'],['SHOCKWAVE',14],['PICKUP',2,'Pick up or drop gun; hold to revive'],['CROUCH',1],['MORE','more']]) button(main, label, index, help);
    const extras = el('div', 'sw-extra-controls'); game.append(extras);
    for (const [label, index] of [['SPRINT',10],['MELEE',11],['OVERDRIVE',12],['HEAL',15],['GRENADE',13]]) button(extras, label, index);
    const help = el('dialog', 'sw-touch-help'); help.id = 'sw-touch-help';
    help.append(el('h2', '', 'Touch controls'), el('p', '', 'Use landscape. Left stick moves; right stick looks. Hold CAST or GRAB to lift, then release to launch. Guns and grenades follow your match settings.'),
      el('p', '', 'MORE contains sprint, melee, overdrive, heal and grenade. MENU pauses. Use the arrows and SELECT in menus, or tap the game menu directly.'),
      el('p', '', 'Touch is intended for solo play. Local split-screen still needs separate physical controls. Device support depends on WebGPU, browser memory and the textures in this release.'));
    button(help, 'CLOSE', 'close'); root.append(help); document.body.append(root);
    window.addEventListener('ue-ready', () => { ready = true; }, {once: true});
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });
    window.addEventListener('orientationchange', release);
    window.addEventListener('resize', release);
    setInterval(() => {
      if (!enabled || !ready) return;
      const cover = document.getElementById('cover');
      const playing = !cover || cover.hidden || cover.classList.contains('lifting');
      root.hidden = !playing;
      if (!playing) return;
      const module = window.Module;
      if (module?.ueWebPage) module.ueWebPage.lock = () => {}; // Touch look uses a stick, not pointer lock.
      const next = module?.ueWebPageWanted ? 'game' : 'menu';
      if (next !== mode) { release(); mode = next; root.dataset.mode = mode; root.classList.remove('sw-more-open'); }
      document.documentElement.classList.toggle('sw-menu-active', mode === 'menu');
    }, 120);
  }
  window.ShockwaveTouch = Object.freeze({version: 1, get enabled() {return enabled;}, get mode() {return mode;}});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build, {once:true}); else build();
})();

