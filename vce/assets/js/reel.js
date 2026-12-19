// The work reel: Jet PDP's edge-blur carousel (adapted there from Cycloto's component), in plain JS.
// An endless row of cards that keeps gliding on its own (slow, fast, slow), pausing only while you hold or drag it.
// The middle card is sharp; the edge cards melt and blur. Every card keeps its piece's own shape
// (a square logo stays square), all one height. Drawn with WebGL in one pass; plain <img>s if WebGL isn't there.
window.VCEReel = (() => {
  const MAX = 8; // cards the shader can hold
  const mod = (n, m) => ((n % m) + m) % m;
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // slow, fast, slow

  const VERT = 'attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }';
  const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uH; uniform vec2 uCur;
uniform float uCount; uniform float uTotal; uniform float uOff;
uniform float uCX[${MAX}]; uniform float uCW[${MAX}]; uniform vec4 uUV[${MAX}];
uniform float uBlur; uniform float uStretch; uniform float uSmear; uniform float uTime;
uniform float uWobble; uniform float uEdge; uniform float uStart; uniform float uRad;
uniform sampler2D uTex;
float box(vec2 p, vec2 b) {
  vec2 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
}
vec4 card(vec2 q) {
  vec2 c = uRes * 0.5;
  float wx = q.x - c.x + uOff;
  float m = mod(wx, uTotal);
  float ly = q.y - c.y;
  for (int i = 0; i < ${MAX}; i++) {
    if (float(i) >= uCount) break;
    float hw = uCW[i] * 0.5;
    for (int k = -1; k <= 1; k++) {
      float lx = m - uCX[i] + float(k) * uTotal;
      if (abs(lx) <= hw + 1.0) {
        vec2 l = vec2(lx, ly);
        vec2 hb = vec2(hw, uH * 0.5);
        float a = clamp(0.5 - (box(l, hb - uRad) - uRad), 0.0, 1.0);
        if (a <= 0.0) return vec4(0.0);
        vec2 uv = clamp(l / (hb * 2.0) + 0.5, 0.002, 0.998);
        vec3 rgb = texture2D(uTex, uUV[i].xy + uv * uUV[i].zw).rgb;
        return vec4(rgb * a, a);
      }
    }
  }
  return vec4(0.0);
}
vec2 warp(vec2 d, float e) {
  float e2 = e * e;
  float ny = min(abs(d.y) / max(1.0, uH * 0.5), 1.6);
  float sy = d.y / (1.0 + uStretch * e2 * (0.45 + 0.55 * ny));
  float sx = d.x * (1.0 - uSmear * e2 * 0.45);
  sx += uWobble * e * uCur.x * 0.05 * sin(d.y * 6.0 / uH + uTime * 1.3);
  sy += uWobble * e * uH * 0.03 * sin(d.x * 4.0 / uCur.x - uTime * 1.1);
  return uRes * 0.5 + vec2(sx, sy);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 d = p - uRes * 0.5;
  float e = smoothstep(uStart, 1.1, abs(d.x) / uEdge);
  if (e < 0.003) {
    gl_FragColor = card(p);
  } else {
    vec4 acc = vec4(0.0);
    float dir = d.x < 0.0 ? -1.0 : 1.0;
    for (int i = 0; i < 12; i++) {
      float t = float(i) / 11.0;
      vec2 j = vec2((t - 0.5) * uBlur * e * 2.0 * dir, (fract(t * 7.13) - 0.5) * uBlur * e * 0.7);
      acc += card(warp(d + j, e));
    }
    gl_FragColor = acc / 12.0;
  }
}`;
  const UNIFORMS = ['uRes', 'uH', 'uCur', 'uCount', 'uTotal', 'uOff', 'uCX', 'uCW', 'uUV', 'uBlur', 'uStretch',
    'uSmear', 'uTime', 'uWobble', 'uEdge', 'uStart', 'uRad', 'uTex'];

  function compile(gl, type, src) {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) { console.warn('reel:', gl.getShaderInfoLog(sh)); return null; }
    return sh;
  }

  function initGL(canvas) {
    const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true });
    if (!gl) return null;
    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    const u = {};
    UNIFORMS.forEach(n => { u[n] = gl.getUniformLocation(prog, n); });
    const maxTex = Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) || 2048);
    return { gl, tex, u, maxTex };
  }

  const loadImage = src => new Promise(resolve => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

  // The part of an image to show: all of it, less `crop` (px off each side, in the file's own pixels)
  function srcRect(img, it) {
    if (!img) return [0, 0, 1, 1];
    const [l, t, r, b] = it.crop || [0, 0, 0, 0];
    return [l, t, img.naturalWidth - l - r, img.naturalHeight - t - b];
  }

  // Every piece, whole and in colour, in its own cell of one texture; uv says where
  function buildAtlas(imgs, list, maxTex, mark) {
    const n = imgs.length;
    const cols = Math.ceil(Math.sqrt(n));
    const rows = Math.ceil(n / cols);
    const cell = Math.floor(Math.min(maxTex / cols, maxTex / rows, 1600));
    const canvas = document.createElement('canvas');
    canvas.width = cols * cell;
    canvas.height = rows * cell;
    const ctx = canvas.getContext('2d');
    const uv = imgs.map((img, i) => {
      const x = (i % cols) * cell;
      const y = Math.floor(i / cols) * cell;
      const [sx, sy, sw, sh] = srcRect(img, list[i]);
      const r = img ? sw / sh : 1;
      const w = r >= 1 ? cell : Math.round(cell * r);
      const h = r >= 1 ? Math.round(cell / r) : cell;
      ctx.fillStyle = list[i].bg || '#000';
      ctx.fillRect(x, y, w, h);
      // `glow`: a soft lighter centre over the bg, like the logo chips in the home statement
      if (list[i].glow) {
        const g = ctx.createRadialGradient(x + w / 2, y + h * 0.42, 0, x + w / 2, y + h * 0.42, Math.max(w, h) * 0.62);
        g.addColorStop(0, list[i].glow);
        g.addColorStop(1, list[i].bg || '#000');
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, h);
      }
      if (img) ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
      // `mark`: put the white V logo back in the bottom-right corner (for a piece cropped past its own)
      if (img && list[i].mark && mark) {
        const mw = w * 0.07, mh = mw * mark.naturalHeight / mark.naturalWidth;
        ctx.drawImage(mark, x + w - mw - w * 0.03, y + h - mh - h * 0.05, mw, mh);
      }
      return [x / canvas.width, y / canvas.height, w / canvas.width, h / canvas.height];
    });
    return { canvas, uv };
  }

  return function create(root, opts) {
    const o = {
      gap: 40, blur: 16, stretch: 50, smear: 55, wobble: 20,
      hold: 0.6, // seconds each piece rests in the middle
      duration: 1.8, // seconds a glide to the next piece takes
      label: 'Selected work', onActive: () => {}, onSelect: () => {}, ...opts,
    };
    const list = o.images.filter(i => i && i.src).slice(0, MAX);
    const n = list.length;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

    root.classList.add('ebc');
    root.tabIndex = 0;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-roledescription', 'carousel');
    root.setAttribute('aria-label', o.label);
    root.style.touchAction = 'pan-y';
    root.innerHTML = '<canvas class="ebc__canvas" aria-hidden="true"></canvas><div class="ebc__fallback" aria-hidden="true"></div><div class="sr-only" aria-live="polite"></div>';
    const canvas = root.querySelector('canvas');
    const fallbackEl = root.querySelector('.ebc__fallback');
    const live = root.querySelector('[aria-live]');

    let ratios = list.map(it => it.ratio || 1);
    let size = { w: 0, h: 0 };
    let geo = null; // { H, widths, centres, total, half }
    let pos = 0, target = 0, tween = 0, active = -1, timer = 0;
    let inView = false, held = false, dirty = true, raf = 0, atlas = null;
    const gl = initGL(canvas);
    const dpr = Math.min(devicePixelRatio || 1, 2);

    // One height for all; each card as wide as its piece's shape
    function measure() {
      const r = root.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return false;
      size = { w: r.width, h: r.height };
      const small = size.w < 810;
      const H = Math.min(size.h * 0.86, size.w * (small ? 0.5 : 0.34));
      const gap = small ? Math.round(o.gap * 0.5) : o.gap;
      const widths = ratios.map(q => H * q);
      const centres = [];
      let x = 0;
      widths.forEach(w => { centres.push(x + w / 2); x += w + gap; });
      geo = { H, widths, centres, total: x, half: size.w / 2 };
      dirty = true;
      return true;
    }

    // Where along the strip the view's middle is, for a (fractional) card position
    const centreOf = i => geo.centres[mod(i, n)] + Math.floor(i / n) * geo.total;
    function offsetOf(p) {
      const i = Math.floor(p);
      const f = p - i;
      return centreOf(i) + (centreOf(i + 1) - centreOf(i)) * f;
    }
    function widthAt(p) {
      const i = Math.floor(p);
      const f = p - i;
      return geo.widths[mod(i, n)] * (1 - f) + geo.widths[mod(i + 1, n)] * f;
    }

    function setPos(v) {
      pos = v;
      dirty = true;
      const a = mod(Math.round(v), n);
      if (a !== active) {
        active = a;
        live.textContent = `${a + 1} of ${n}: ${list[a].alt || ''}`;
        o.onActive(a);
      }
      if (!gl) drawFallback();
      wake();
    }

    function stopTween() { if (tween) cancelAnimationFrame(tween); tween = 0; }
    function goTo(to, ms = o.duration * 1000) {
      target = to;
      stopTween();
      clearTimeout(timer);
      if (reduced) { setPos(to); schedule(); return; }
      const from = pos;
      const t0 = performance.now();
      const frame = now => {
        const t = clamp((now - t0) / ms, 0, 1);
        setPos(from + (to - from) * easeInOut(t));
        if (t < 1) tween = requestAnimationFrame(frame);
        else { tween = 0; schedule(); }
      };
      tween = requestAnimationFrame(frame);
    }
    const go = d => goTo(Math.round(target) + d);

    // Always moving: a short rest in the middle, then a glide to the next. Not while held, off screen or reduced motion.
    function schedule() {
      clearTimeout(timer);
      if (reduced || n < 2 || !inView || held || tween) return;
      timer = setTimeout(() => go(1), o.hold * 1000);
    }

    function draw(time) {
      if (!gl || !atlas || !geo) return false;
      const W = Math.max(1, Math.round(size.w * dpr));
      const Hpx = Math.max(1, Math.round(size.h * dpr));
      if (canvas.width !== W || canvas.height !== Hpx) { canvas.width = W; canvas.height = Hpx; }
      const { gl: c, u } = gl;
      const cw = widthAt(pos);
      c.viewport(0, 0, W, Hpx);
      c.clearColor(0, 0, 0, 0);
      c.clear(c.COLOR_BUFFER_BIT);
      c.uniform2f(u.uRes, W, Hpx);
      c.uniform1f(u.uH, geo.H * dpr);
      c.uniform2f(u.uCur, cw * dpr, geo.H * dpr);
      c.uniform1f(u.uCount, n);
      c.uniform1f(u.uTotal, geo.total * dpr);
      c.uniform1f(u.uOff, offsetOf(pos) * dpr);
      const pad = a => { const r = new Float32Array(MAX); r.set(a.slice(0, MAX)); return r; };
      c.uniform1fv(u.uCX, pad(geo.centres.map(v => v * dpr)));
      c.uniform1fv(u.uCW, pad(geo.widths.map(v => v * dpr)));
      const uv = new Float32Array(MAX * 4);
      atlas.uv.forEach((r, i) => uv.set(r, i * 4));
      c.uniform4fv(u.uUV, uv);
      c.uniform1f(u.uBlur, o.blur * dpr);
      c.uniform1f(u.uStretch, o.stretch / 100);
      c.uniform1f(u.uSmear, o.smear / 100);
      c.uniform1f(u.uTime, time / 1000);
      c.uniform1f(u.uWobble, reduced ? 0 : o.wobble / 100);
      c.uniform1f(u.uEdge, geo.half * dpr);
      c.uniform1f(u.uStart, Math.min(0.85, (cw * 0.5) / Math.max(1, geo.half) + 0.03));
      c.uniform1f(u.uRad, Math.min(32, geo.H * 0.07) * dpr);
      c.uniform1i(u.uTex, 0);
      c.drawArrays(c.TRIANGLE_STRIP, 0, 4);
      return true;
    }
    function loop(time) {
      raf = 0;
      if ((dirty || (inView && !reduced)) && draw(time)) dirty = false;
      if (inView && !reduced) raf = requestAnimationFrame(loop);
    }
    function wake() { if (!raf && gl) raf = requestAnimationFrame(loop); }

    // No WebGL: the same row as plain images, blurred towards the edges
    function drawFallback() {
      if (!geo) return;
      const off = offsetOf(pos);
      let html = '';
      for (let k = -1; k <= 1; k++) {
        list.forEach((it, i) => {
          const x = geo.centres[i] + k * geo.total - off;
          if (Math.abs(x) - geo.widths[i] / 2 > geo.half + 40) return;
          const a = Math.min(Math.abs(x) / Math.max(1, geo.half), 1.25);
          const b = o.blur * Math.pow(a, 1.6);
          html += `<img src="${it.src}" alt="" draggable="false" style="position:absolute;left:50%;top:50%;width:${geo.widths[i]}px;height:${geo.H}px;margin:${-geo.H / 2}px 0 0 ${-geo.widths[i] / 2}px;object-fit:cover;border-radius:${Math.min(32, geo.H * 0.07)}px;background:${it.glow ? `radial-gradient(62% 62% at 50% 42%, ${it.glow}, ${it.bg || '#000'})` : it.bg || '#000'};transform:translateX(${x}px);${b > 0.2 ? `filter:blur(${b.toFixed(1)}px)` : ''}">`;
        });
      }
      fallbackEl.innerHTML = html;
    }

    // Which card sits under a point (in px from the reel's middle), as an unwrapped position
    function cardAt(lx, ly) {
      if (Math.abs(ly) > geo.H / 2) return null;
      const wx = lx + offsetOf(pos);
      const lap = Math.floor(wx / geo.total);
      const m = wx - lap * geo.total;
      for (let i = 0; i < n; i++) {
        for (const k of [-1, 0, 1]) {
          if (Math.abs(m - geo.centres[i] + k * geo.total) <= geo.widths[i] / 2) return (lap - k) * n + i;
        }
      }
      return null;
    }

    // Hold to stop it; drag or swipe to move; a tap on the middle card opens it, on a side card brings it to the middle
    const drag = { x: 0, start: 0, lastX: 0, lastT: 0, v: 0, on: false, moved: false };
    root.addEventListener('pointerdown', e => {
      if (e.button !== 0 || !geo) return;
      stopTween();
      held = true;
      schedule();
      Object.assign(drag, { x: e.clientX, start: pos, lastX: e.clientX, lastT: performance.now(), v: 0, on: true, moved: false });
      root.setPointerCapture(e.pointerId);
    });
    root.addEventListener('pointermove', e => {
      if (!drag.on) return;
      if (Math.abs(e.clientX - drag.x) > 6) { drag.moved = true; root.classList.add('is-dragging'); }
      const now = performance.now();
      drag.v = (e.clientX - drag.lastX) / Math.max(1, now - drag.lastT);
      drag.lastX = e.clientX;
      drag.lastT = now;
      setPos(drag.start - (e.clientX - drag.x) / (geo.total / n));
    });
    const up = e => {
      if (!drag.on) return;
      drag.on = false;
      held = false;
      root.classList.remove('is-dragging');
      if (!drag.moved && e.type === 'pointerup') {
        const r = root.getBoundingClientRect();
        const s = cardAt(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
        if (s !== null && s === Math.round(pos) && Math.abs(pos - s) < 0.08) { schedule(); o.onSelect(mod(s, n)); }
        else goTo(s ?? Math.round(pos), 700);
        return;
      }
      // Let go with some speed and it carries on, easing out
      const fling = clamp((-drag.v * 260) / (geo.total / n), -2, 2);
      goTo(Math.round(pos + fling), 900);
    };
    root.addEventListener('pointerup', up);
    root.addEventListener('pointercancel', up);
    root.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.onSelect(active); }
    });

    new ResizeObserver(() => { if (measure()) { if (gl) wake(); else drawFallback(); } }).observe(root);
    new IntersectionObserver(([en]) => {
      inView = en.isIntersecting;
      if (inView && !geo) measure();
      schedule();
      wake();
    }, { threshold: 0.05 }).observe(root);

    Promise.all([...list.map(it => loadImage(it.src)), loadImage(o.mark || 'assets/brand/lg.png')]).then(imgs => {
      const mark = imgs.pop();
      ratios = imgs.map((img, i) => { const [, , w, h] = srcRect(img, list[i]); return list[i].ratio || (img ? w / h : 1); });
      measure();
      if (gl) {
        canvas.addEventListener('webglcontextlost', e => e.preventDefault());
        atlas = buildAtlas(imgs, list, gl.maxTex, mark);
        const c = gl.gl;
        c.bindTexture(c.TEXTURE_2D, gl.tex);
        c.pixelStorei(c.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        c.texImage2D(c.TEXTURE_2D, 0, c.RGBA, c.RGBA, c.UNSIGNED_BYTE, atlas.canvas);
        wake();
      } else {
        canvas.style.display = 'none';
        drawFallback();
      }
      schedule();
    });

    setPos(0);
    return { go };
  };
})();
