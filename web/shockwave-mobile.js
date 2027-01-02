/* Browser-only touch adapter. Uses the game's existing standard gamepad bindings. */
(() => {
  'use strict';
  if (window.ShockwaveTouch) return;
  const query = new URLSearchParams(location.search);
  const compatibility=query.get('meshcompat')==='1';
  const storageCap=query.get('meshcap')==='12'?12:16;
  const touchDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    (navigator.maxTouchPoints > 0 && (matchMedia('(pointer: coarse)').matches || /Macintosh/.test(navigator.userAgent)));
  let enabled = query.get('touch') === '1' || (query.get('touch') !== '0' && touchDevice);
  const axes = [0, 0, 0, 0], held = Array.from({length: 17}, () => new Set());
  const originalPads = navigator.getGamepads?.bind(navigator);
  let installed = false, root, stage, viewportFrame = 0, viewportKey = '', mode = 'loading', ready = false;
  const keyCodes = {Escape: 27};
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
    root?.querySelectorAll('.sw-pressed,.sw-toggled').forEach(el => {el.classList.remove('sw-pressed','sw-toggled'); if(el.hasAttribute('aria-pressed'))el.setAttribute('aria-pressed','false');});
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
    ensureStage();
  }
  function fitViewport() {
    viewportFrame = 0;
    if (!stage) return;
    const view = window.visualViewport;
    const width = view?.width || innerWidth, height = view?.height || innerHeight;
    const left = view?.offsetLeft || 0, top = view?.offsetTop || 0;
    const key = [width,height,left,top].map(v=>Math.round(v*100)/100).join('/');
    if (key === viewportKey) return;
    viewportKey = key;
    Object.assign(stage.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'});
    stage.style.setProperty('--sw-rail',Math.max(104,Math.min(124,width*.14))+'px');
    stage.style.setProperty('--sw-left-rail',Math.max(104,Math.min(124,width*.14))+'px');
    stage.dataset.compact = height < 320 ? 'true' : 'false';
    release(); window.dispatchEvent(new Event('resize'));
  }
  function scheduleViewport() { if(!viewportFrame)viewportFrame=requestAnimationFrame(fitViewport); }
  function fitHUDTargets(){
    if(!root||!stage||mode!=='game')return;
    const native=window.ShockwaveNativeUI;
    const group=root.querySelector('.sw-hud-targets');
    group.hidden=!!native?.nativeTactical;
    if(group.hidden)return;
    const canvas=document.getElementById('canvas'),r=canvas.getBoundingClientRect(),s=stage.getBoundingClientRect();
    // The panel is scaled around its bottom-left pivot. Its anchor offset is unscaled.
    const shortest=Math.min(canvas.width,canvas.height),keys=[[480,.444],[720,.666],[1080,1],[8640,8]];
    let dpi=keys[0][1];
    for(let i=1;i<keys.length;i++)if(shortest>=keys[i-1][0]){
      const t=Math.min(1,(shortest-keys[i-1][0])/(keys[i][0]-keys[i-1][0]));dpi=keys[i-1][1]+t*(keys[i][1]-keys[i-1][1]);
    }
    const x=dpi*r.width/canvas.width,y=dpi*r.height/canvas.height;
    const panelScale=.72;
    group.querySelectorAll('button').forEach((button,i)=>Object.assign(button.style,{left:(r.left-s.left+(32+(12+i*145)*panelScale)*x)+'px',top:(r.bottom-s.top-(32+(201-19)*panelScale)*y)+'px',width:(137*panelScale*x)+'px',height:(164*panelScale*y)+'px'}));
  }
  function ensureStage() {
    const canvas = document.getElementById('canvas');
    if (!enabled || !canvas || stage) return;
    stage = document.createElement('div'); stage.id='sw-touch-stage'; stage.className='sw-touch-stage';
    canvas.before(stage); stage.append(canvas); if(root)stage.append(root);
    fitViewport();
    window.addEventListener('resize',scheduleViewport);
    window.visualViewport?.addEventListener('resize',scheduleViewport);
    window.visualViewport?.addEventListener('scroll',scheduleViewport);
  }
  if (enabled) {
    activate();
    // The existing Wasm flag selects external gamepad controls, suppressing duplicate native sticks.
    const args = document.querySelector('meta[name="ue-args"]');
    if (args) args.content += ' -joystick';
    // Opt-in A/B test only: both switches are supported by the existing Shipping RHI.
    if(args&&compatibility)args.content+=' -WebGPUNoPageDevice -WebGPUMaxStorageBuffersPerStage='+storageCap;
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
    if(action===6)node.setAttribute('aria-pressed','false');
    let lastAim = null, aimReset, grabGesture = null, grabTimer;
    const pressedAt=new Map(),inputSources=new Map();
    const beginGrab = () => {
      if(!grabGesture || grabGesture.started)return;
      grabGesture.started=true;held[4].add(grabGesture.id);poll();
      lastAim={id:grabGesture.id,x:grabGesture.x,y:grabGesture.y};
    };
    node.addEventListener('pointerdown', e => {
      if(action===4 && grabGesture)return;
      e.preventDefault(); e.stopPropagation();
      node.setPointerCapture(e.pointerId); node.classList.add('sw-pressed');
      pressedAt.set(e.pointerId,performance.now());
      inputSources.set(e.pointerId,node.classList.contains('sw-hud-target')?Symbol('HUD touch'):e.pointerId);
      if (action===6) {
        const on=!held[6].has('toggle'); if(on)held[6].add('toggle');else held[6].delete('toggle');
        node.classList.toggle('sw-toggled',on);node.setAttribute('aria-pressed',String(on));poll();
      }
      else if(action===4) {
        grabGesture={id:e.pointerId,x:e.clientX,y:e.clientY,started:false};
        grabTimer=setTimeout(beginGrab,240);
      }
      else if (typeof action === 'number') { held[action].add(inputSources.get(e.pointerId)); poll(); }
      else if (keyCodes[action]) tap(action);
      else if (action === 'more') root.classList.toggle('sw-more-open');
      else if (action === 'help') { release(); if(mode==='game')tap('Escape'); document.getElementById('sw-touch-help').showModal(); }
      else if (action === 'close') document.getElementById('sw-touch-help').close();
      else if (action === 'diagnostics') window.ShockwaveDiagnostics?.save();
      else if (action === 'character-test') {release();window.ShockwaveRenderTest?.start();}
      else if (action === 'character-test-stop') {release();window.ShockwaveRenderTest?.stop();}
      else if (action === 'fullscreen') {
        const request = document.documentElement.requestFullscreen?.();
        request?.then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
      }
      if(action===7)lastAim={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    node.addEventListener('pointermove',e=>{
      if(grabGesture?.id===e.pointerId && !grabGesture.started && Math.hypot(e.clientX-grabGesture.x,e.clientY-grabGesture.y)>10){
        clearTimeout(grabTimer);beginGrab();
      }
      if(lastAim?.id!==e.pointerId)return;
      axes[2]=Math.max(-1,Math.min(1,(e.clientX-lastAim.x)/6));
      axes[3]=Math.max(-1,Math.min(1,(e.clientY-lastAim.y)/6));
      lastAim.x=e.clientX;lastAim.y=e.clientY;poll();clearTimeout(aimReset);
      aimReset=setTimeout(()=>{axes[2]=axes[3]=0;poll();},75);
    });
    const up = e => {
      if(!pressedAt.has(e.pointerId))return;
      if(grabGesture?.id===e.pointerId){
        clearTimeout(grabTimer);
        if(!grabGesture.started && e.type==='pointerup'){
          const pulse=Symbol('touch melee');held[11].add(pulse);poll();
          setTimeout(()=>{held[11].delete(pulse);poll();},140);
        }
        grabGesture=null;
      }
      if (typeof action === 'number'&&action!==6) {
        const source=inputSources.get(e.pointerId),remove=()=>{held[action].delete(source);poll();};
        const delay=(node.classList.contains('sw-hud-target')||action===0||action===1)&&e.type==='pointerup'?Math.max(0,120-(performance.now()-(pressedAt.get(e.pointerId)||0))):0;
        if(delay)setTimeout(remove,delay);else remove();
      }
      pressedAt.delete(e.pointerId);
      inputSources.delete(e.pointerId);
      if(lastAim?.id===e.pointerId){lastAim=null;clearTimeout(aimReset);axes[2]=axes[3]=0;poll();}
      node.classList.remove('sw-pressed');
      if(node.closest('.sw-extra-controls'))root.classList.remove('sw-more-open');
    };
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) node.addEventListener(name, up);
    document.addEventListener('sw-touch-reset',()=>{lastAim=null;grabGesture=null;pressedAt.clear();inputSources.clear();clearTimeout(aimReset);clearTimeout(grabTimer);});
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
    const game = el('div', 'sw-game-controls'); root.append(game);
    stick(game, 'MOVE', 0); stick(game, 'LOOK', 2);
    const main = el('div', 'sw-action-grid'); game.append(main);
    for (const [label, index, help] of [['JUMP',0],['CAST / FIRE',7,'Hold to cast or fire; drag to aim; release to launch'],['AIM',6,'Toggle aim'],['GRAB / MELEE',4,'Tap for melee; hold to grab; drag to aim; release to launch'],['CROUCH',1],['MORE','more']]) button(main, label, index, help);
    const hudTargets=el('div','sw-hud-targets');game.append(hudTargets);
    for(const [label,action] of [['Shockwave',14],['Overdrive',12],['Med patch',15]]){
      const target=button(hudTargets,'',action,label+' HUD icon');target.classList.add('sw-hud-target');
    }
    const extras = el('div', 'sw-extra-controls'); game.append(extras);
    for (const [label, index] of [['PICKUP',2],['SPRINT',10],['GRENADE',13]]) button(extras, label, index);
    button(extras,'MENU','Escape','Pause or go back');button(extras,'HELP','help','Touch controls help');button(extras,'FULL SCREEN','fullscreen','Enter fullscreen when supported');
    const help = el('dialog', 'sw-touch-help'); help.id = 'sw-touch-help';
    help.append(el('h2', '', 'Touch controls'), el('p', '', 'Use landscape. MOVE, CAST and AIM are on the left; LOOK and JUMP are on the right, with CROUCH beside GRAB / MELEE. Tap the existing shockwave, overdrive and med-patch HUD icons to use them. Tap GRAB / MELEE to strike; hold to lift, drag to aim, then release to launch. Tap AIM to toggle aiming.'),
      el('p', '', 'MORE contains pickup/drop/revive, sprint, grenade and menu tools. MENU pauses. Tap game menus directly; swipe to scroll long menus.'),
      el('p', '', 'Mobile play is solo. Two-player cooperative and versus play are intended for desktop. Device support depends on WebGPU, browser memory and the textures in this release.'),
      el('p', '', 'Missing characters? SAVE DIAGNOSTICS downloads a local rendering report you can share. Nothing is uploaded automatically.'));
    help.append(el('p','sw-render-test-status',compatibility?'Character test ACTIVE. Start a match, check Sunny and the Dogbots, then save diagnostics. This comparison is not a confirmed fix.':'Character test OFF. If characters are missing, start the character test. This reloads the game and restarts the match.'));
    button(help,compatibility?'EXIT CHARACTER TEST':'START CHARACTER TEST',compatibility?'character-test-stop':'character-test',compatibility?'Exit character test and reload game':'Start character rendering test and reload game');
    if(compatibility){const badge=el('div','sw-render-test-badge','CHARACTER TEST ACTIVE');badge.setAttribute('role','status');root.append(badge);}
    button(help,'SAVE DIAGNOSTICS','diagnostics','Save local rendering diagnostics');
    button(help, 'CLOSE', 'close'); root.append(help); (stage||document.body).append(root);ensureStage();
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
      const next = window.ShockwaveNativeUI ? (window.ShockwaveNativeUI.inGame?'game':'menu') : (module?.ueWebPageWanted ? 'game' : 'menu');
      const layoutChanged = next !== mode;
      if (layoutChanged) { release(); mode = next; root.dataset.mode = mode; root.classList.remove('sw-more-open'); }
      document.documentElement.classList.toggle('sw-menu-active', mode === 'menu');
      document.documentElement.classList.toggle('sw-game-active', mode === 'game');
      if (layoutChanged) window.dispatchEvent(new Event('resize'));
      fitHUDTargets();
    }, 120);
  }
  window.ShockwaveTouch = Object.freeze({version: 7, get enabled() {return enabled;}, get mode() {return mode;},get compatibility(){return compatibility?'conservative-test':'default';}});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build, {once:true}); else build();
})();
