// Cat behavior on the page: stands on the bottom edge of the browser, drag and drop with gravity,
// reacts to mouse, typing and scrolling on this page, shows Pomodoro and reminders.
const cat = $('cat'), sprite = $('sprite'), bubble = $('bubble'), timer = $('timer'), note = $('note');
const DEF = { enabled: true, color: '#e8943b', pattern: 'tabby', name: '', size: 0.6, pinned: '',
  stretchOn: true, stretchMin: 45, waterOn: true, waterMin: 30, pomoFocus: 25, pomoBreak: 5 };
let cfg = { ...DEF }, xf = 0.85, x = 0, y = 0, falling = null, pomo = null, lastOver = false, bt, last = now(), dw = 144, dh = 122;
mouse.x = innerWidth / 2; mouse.y = innerHeight / 2;
const nm = () => st.name ? ', ' + st.name : '';
const foot = () => Math.round(24 * cfg.size); // blank rows under the cat's feet

function say(txt, ms = 3600) { bubble.textContent = txt; bubble.hidden = false; clearTimeout(bt); bt = setTimeout(() => bubble.hidden = true, ms); }
function applyCfg(c) {
  cfg = { ...DEF, ...c }; Object.assign(st, { color: cfg.color, pattern: cfg.pattern, name: cfg.name });
  dw = Math.round(240 * cfg.size); dh = Math.round(204 * cfg.size);
  for (const el of [cat, sprite]) { el.style.width = dw + 'px'; el.style.height = dh + 'px'; }
  note.textContent = cfg.pinned; note.hidden = !cfg.pinned;
  host.style.display = cfg.enabled ? 'block' : 'none';
}
function fire(k) {
  if (k === 'stretch') { setM('stretch', 3600); say('Time to stretch' + nm() + '!'); }
  else { setM('happy', 1500); say('Drink some water' + nm() + '!'); }
}

// ---- settings, position and Pomodoro state shared across tabs ----
try {
  chrome.storage.sync.get(null).then(applyCfg);
  chrome.storage.local.get(['xf', 'pomo']).then(r => { if (typeof r.xf === 'number') xf = r.xf; pomo = r.pomo || null; });
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === 'sync') { const c = {}; for (const k in ch) c[k] = ch[k].newValue; applyCfg({ ...cfg, ...c }); }
    if (area === 'local' && ch.pomo) pomo = ch.pomo.newValue || null;
    if (area === 'local' && ch.xf && !drag && !falling) xf = ch.xf.newValue;
  });
  chrome.runtime.onMessage.addListener(m => {
    if (m.type === 'fire') fire(m.k);
    if (m.type === 'phase') { setM('happy', 1400); say(m.ph === 'focus' ? 'Focus time' + nm() + '!' : 'Break time' + nm() + '. Stretch a little!'); }
  });
} catch {}
applyCfg(cfg);

// ---- drag and drop ----
sprite.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  e.preventDefault(); sprite.setPointerCapture(e.pointerId);
  drag = { ox: e.clientX - x, oy: e.clientY - y, lx: e.clientX, ly: e.clientY, lt: performance.now(), vx: 0, vy: 0 }; falling = null;
});
sprite.addEventListener('pointermove', e => {
  if (!drag) return;
  const vw = host.clientWidth, gy = host.clientHeight - dh + foot();
  x = clamp(e.clientX - drag.ox, -dw * .3, vw - dw * .7); y = clamp(e.clientY - drag.oy, 0, gy);
 const dt = Math.max(1, performance.now() - drag.lt);
 drag.vx = drag.vx * .65 + (e.clientX - drag.lx) / dt * 16 * .35; // px per frame, smoothed
 drag.vy = drag.vy * .65 + (e.clientY - drag.ly) / dt * 16 * .35;
 drag.lx = e.clientX; drag.ly = e.clientY; drag.lt = performance.now(); vx = drag.vx;
});
function release() {
  if (!drag) return; drag = null;
  xf = (x + dw / 2) / host.clientWidth;
 falling = { vx: clamp(drag.vx, -30, 30), vy: clamp(drag.vy, -26, 26) }; // fling it
}
sprite.addEventListener('pointerup', release); sprite.addEventListener('pointercancel', release);
sprite.addEventListener('dblclick', () => { setM('happy', 1200); say('Mrrp' + nm() + '!'); });

// ---- page-level input: mouse, typing, scrolling (counts only, key contents are never read) ----
addEventListener('mousemove', e => {
  const n = now(), dt = Math.max(1, n - mouse.t);
  mouse.v = mouse.v * .6 + Math.hypot(e.clientX - mouse.x, e.clientY - mouse.y) / dt * .4;
  mouse.x = e.clientX; mouse.y = e.clientY; mouse.t = n;
  if (drag || !cfg.enabled) return;
  if (mouse.v > 2.4 && n > (until.cool || 0)) { setM('hunt', 1000); until.cool = n + 2600; }
  // only the cat's own pixels catch the mouse; everything else reaches the page
  const r = cv.getBoundingClientRect(), u = (e.clientX - r.left) / r.width, w = (e.clientY - r.top) / r.height;
  let over = false;
  if (u >= 0 && u < 1 && w >= 0 && w < 1) over = g.getImageData(Math.floor(u * cv.width), Math.floor(w * cv.height), 1, 1).data[3] > 0;
  if (over !== lastOver) { lastOver = over; sprite.style.pointerEvents = over ? 'auto' : 'none'; }
  if (over && u > .22 && u < .78 && w > .15 && w < .62) { petAmt += Math.hypot(e.movementX, e.movementY); if (petAmt > 70) setM('purr', 1200); }
}, { capture: true, passive: true });
addEventListener('keydown', () => {
  const n = now(); keys.push(n); keys = keys.filter(k => k > n - 2000); setM('knead', 350);
  if (keys.length >= 16) { setM('hot', 2600); keys = []; }
}, { capture: true, passive: true });
const scrolled = d => { paper = Math.min(34, paper + clamp(d, 1, 60) / 18); setM('scroll', 450); };
addEventListener('wheel', e => scrolled(Math.abs(e.deltaY)), { capture: true, passive: true });
addEventListener('scroll', () => scrolled(25), { capture: true, passive: true });

setInterval(() => {
  if (pomo) {
    const s = Math.max(0, Math.ceil((pomo.end - Date.now()) / 1000)); timer.hidden = false;
    timer.textContent = (pomo.ph === 'focus' ? 'Focus ' : 'Break ') + String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  } else timer.hidden = true;
}, 500);

function frame() {
  const t = now(), dt = Math.min(50, t - last); last = t;
  if (cfg.enabled) {
    const vw = host.clientWidth, gy = host.clientHeight - dh + foot();
    if (!drag && !falling) { x = clamp(xf * vw - dw / 2, -dw * .3, vw - dw * .7); y = gy; } // resting: follows window resizes
    if (falling) {
      falling.vy += .9; x += falling.vx; y += falling.vy;
      const minX = -dw * .3, maxX = vw - dw * .7;
      if (x < minX || x > maxX) { x = clamp(x, minX, maxX); falling.vx *= -.55; sy = .85; vsy = 0; } // wall bounce
      if (y >= gy) {
        y = gy;
        if (falling.vy > 7) { falling.vy *= -.42; falling.vx *= .72; sy = .72; vsy = 0; } // floor bounce + squash
        else if (Math.abs(falling.vx) > 2) { falling.vy = 0; falling.vx *= .8; } // skid to a stop
        else { falling = null; xf = (x + dw / 2) / vw; try { chrome.storage.local.set({ xf }); } catch {} }
      }
    }
    cat.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
    const r = cv.getBoundingClientRect();
    look.x = clamp((mouse.x - (r.left + r.width / 2)) / 160, -1, 1); look.y = clamp((mouse.y - (r.top + r.height * .45)) / 160, -1, 1);
    if (!drag && now() - mouse.t > 4000) { look.x = Math.sin(now() / 1300); look.y = Math.sin(now() / 2100) * .5; } // idle glance around
    mouse.v *= Math.pow(.98, dt / 16);
    if (!on('scroll')) paper = Math.max(0, paper - dt * .012);
    petAmt = Math.max(0, petAmt - dt * .08);
    const lifted = drag ? 1.05 + Math.min(.4, Math.hypot(drag.vx, drag.vy) * .012) : 1;
    vsy += (lifted - sy) * .3; vsy *= .7; sy += vsy;
    const trot = drag ? clamp(vx * .9, -22, 22) : falling ? clamp(falling.vx * 1.4, -34, 34) : 0;
    vrot += (trot - rot) * .25; vrot *= .7; rot += vrot; vx *= .85;
    sf += ((on('stretch') ? 1.5 : 1) - sf) * .12;
    sprite.style.transform = `rotate(${rot}deg) scale(${(1 / Math.sqrt(sy) * sf).toFixed(3)},${(sf * sy).toFixed(3)})`;
    draw(t);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
