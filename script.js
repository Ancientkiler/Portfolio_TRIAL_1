/* ANURAG.SEC — interaction layer (no build step, graceful without CDN) */
(() => {
  'use strict';

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------------- Navigation drawer ---------------- */
  const toggle = $('#menu-toggle');
  const drawer = $('#nav-drawer');
  let drawerOpen = false;

  function setDrawer(open) {
    drawerOpen = open;
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    $('.menu-label', toggle).textContent = open ? 'CLOSE' : 'MENU';
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) {
      $$('.drawer-links a', drawer)[0]?.focus();
    } else if (document.activeElement && drawer.contains(document.activeElement)) {
      toggle.focus();
    }
  }
  toggle.addEventListener('click', () => setDrawer(!drawerOpen));
  $$('.drawer-links a').forEach(a => a.addEventListener('click', () => setDrawer(false)));
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && drawerOpen) setDrawer(false);
  });

  /* ---------------- Scroll progress + active nav ---------------- */
  const progress = $('#scroll-progress');
  const navLinks = $$('.desktop-nav a');
  const sections = navLinks.map(a => $(a.getAttribute('href'))).filter(Boolean);
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? (scrollY / max) * 100 : 0) + '%';
      let current = '';
      for (const sec of sections) {
        if (sec.getBoundingClientRect().top <= 140) current = '#' + sec.id;
      }
      navLinks.forEach(a => a.classList.toggle('is-current', a.getAttribute('href') === current));
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- Custom cursor ---------------- */
  if (finePointer && !reduced) {
    const dot = $('.cursor-dot');
    const ring = $('.cursor-ring');
    let rx = 0, ry = 0, tx = 0, ty = 0;
    window.addEventListener('mousemove', e => {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = `translate(${tx}px, ${ty}px) translate(-50%, -50%)`;
    }, { passive: true });
    (function loop() {
      rx += (tx - rx) * 0.18;
      ry += (ty - ry) * 0.18;
      ring.style.transform = `translate(${rx}px, ${ry}px) translate(-50%, -50%)`;
      requestAnimationFrame(loop);
    })();
    $$('a, button').forEach(el => {
      el.addEventListener('mouseenter', () => ring.classList.add('is-hover'));
      el.addEventListener('mouseleave', () => ring.classList.remove('is-hover'));
    });
  }

  /* ---------------- Hero network canvas ---------------- */
  const canvas = $('#hero-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, nodes = [], edges = [], packets = [];
    function build() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.max(18, Math.min(42, Math.round((w * h) / 34000)));
      nodes = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - .5) * .22, vy: (Math.random() - .5) * .22,
        r: Math.random() * 1.6 + 1
      }));
      edges = [];
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x, dy = nodes[i].y - nodes[j].y;
          if (Math.hypot(dx, dy) < 165) edges.push([i, j]);
        }
      }
      packets = edges.length
        ? Array.from({ length: Math.min(12, Math.ceil(edges.length / 4)) }, () => ({
            e: Math.floor(Math.random() * edges.length), t: Math.random(), speed: .003 + Math.random() * .004
          }))
        : [];
    }
    function draw() {
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      for (const [i, j] of edges) {
        const a = nodes[i], b = nodes[j];
        const alpha = Math.max(0.03, .16 - Math.hypot(a.x - b.x, a.y - b.y) / 1400);
        ctx.strokeStyle = `rgba(198,255,61,${alpha})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      for (const n of nodes) {
        ctx.fillStyle = 'rgba(198,255,61,.45)';
        ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2); ctx.fill();
      }
      for (const p of packets) {
        const edge = edges[p.e]; if (!edge) continue;
        const a = nodes[edge[0]], b = nodes[edge[1]];
        const x = a.x + (b.x - a.x) * p.t, y = a.y + (b.y - a.y) * p.t;
        ctx.fillStyle = '#42e8ff';
        ctx.shadowColor = '#42e8ff'; ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    function tick() {
      if (!document.hidden) {
        for (const n of nodes) {
          n.x += n.vx; n.y += n.vy;
          if (n.x < 0 || n.x > w) n.vx *= -1;
          if (n.y < 0 || n.y > h) n.vy *= -1;
        }
        for (const p of packets) {
          p.t += p.speed;
          if (p.t > 1) { p.t = 0; p.e = Math.floor(Math.random() * edges.length); }
        }
        draw();
      }
      if (!reduced) requestAnimationFrame(tick);
    }
    build(); draw();
    if (!reduced) requestAnimationFrame(tick);
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => { build(); draw(); }, 180);
    });
  }

  /* ---------------- Telemetry HUD ---------------- */
  const clock = $('#packet-clock');
  const counters = $$('.proto-count');
  if (clock && !reduced) {
    const start = Date.now();
    setInterval(() => {
      const s = Math.floor((Date.now() - start) / 1000);
      clock.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
        .map(v => String(v).padStart(2, '0')).join(':');
      counters.forEach((el, i) => {
        const base = Number(el.dataset.base || 0);
        el.textContent = (base + s * (17 + i * 9)).toLocaleString('en-US');
      });
    }, 1000);
  }

  /* ---------------- GSAP reveals (opt-in, safe fallback) ---------------- */
  const hasGSAP = typeof window.gsap !== 'undefined';
  if (hasGSAP && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);
  if (hasGSAP && !reduced) {
    document.documentElement.classList.add('js-motion');
    const heroReveals = $$('.hero .reveal');
    gsap.fromTo(heroReveals, { opacity: 0, y: 24 }, {
      opacity: 1, y: 0, duration: .75, stagger: .08, ease: 'power3.out',
      delay: .1,
      onComplete: () => heroReveals.forEach(el => {
        el.classList.add('is-revealed');
        gsap.set(el, { clearProps: 'transform,opacity' });
      })
    });
    if (window.ScrollTrigger) {
      const others = $$('.reveal').filter(el => !el.closest('.hero'));
      others.forEach(el => {
        gsap.fromTo(el, { opacity: 0, y: 22 }, {
          opacity: 1, y: 0, duration: .55, ease: 'power2.out',
          onComplete: () => {
            el.classList.add('is-revealed');
            gsap.set(el, { clearProps: 'transform,opacity' });
          },
          scrollTrigger: { trigger: el, start: 'top 90%', once: true }
        });
      });
    } else {
      $$('.reveal').forEach(el => el.classList.add('is-revealed'));
    }
  }

  /* ---------------- Protocol selector ---------------- */
  const protocols = {
    snmp: { role: 'POLLING · 5s INTERVAL', name: 'SNMP', desc: 'Poller implemented in Python with snmpd. Reliable for interface counters and long-term trends — but a 5-second poll has less than a 1% chance of landing inside a ~40ms microburst.' },
    netflow: { role: 'FLOW EXPORT · CISCO-STYLE', name: 'NetFlow v5', desc: 'Flow records collected via softflowd, giving visibility into conversation volume, source/destination endpoints and traffic patterns across the emulated fabric.' },
    sflow: { role: 'SAMPLED PACKET HEADERS', name: 'sFlow v5', desc: 'Sampled packet-header telemetry for high-speed links, feeding the same unified SQLite schema alongside flow and polling data.' },
    ipfix: { role: 'STANDARDIZED FLOW EXPORT', name: 'IPFIX', desc: 'Modern flexible flow export format integrated into the collector pipeline for structured telemetry storage and dashboard correlation.' },
    gnmi: { role: 'STREAMING SUBSCRIPTION · gRPC', name: 'gNMI', desc: 'Custom Python gNMI agent and client streaming switch state over gRPC — low-latency configuration and operational telemetry.' },
    int: { role: 'IN-BAND · P4 STAMPED', name: 'In-band Network Telemetry (INT)', desc: 'A P4 program stamps switch ID, timestamp and queue depth directly into packets crossing each switch. Captured the ~40ms queue build-up of a 1,000-packet microburst that SNMP almost certainly misses.' }
  };
  const protoTabs = $$('.proto-tab');
  function showProtocol(key) {
    const p = protocols[key]; if (!p) return;
    $('#proto-role').textContent = p.role;
    $('#proto-name').textContent = p.name;
    $('#proto-desc').textContent = p.desc;
    protoTabs.forEach(btn => {
      const active = btn.dataset.protocol === key;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }
  protoTabs.forEach((btn, i) => {
    btn.addEventListener('click', () => showProtocol(btn.dataset.protocol));
    btn.addEventListener('keydown', e => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const next = protoTabs[(i + (e.key === 'ArrowRight' ? 1 : -1) + protoTabs.length) % protoTabs.length];
      next.focus(); showProtocol(next.dataset.protocol);
    });
  });

  /* ---------------- Skills filter ---------------- */
  const filterBtns = $$('.filter-btn');
  const stackCards = $$('.stack-card');
  filterBtns.forEach(btn => btn.addEventListener('click', () => {
    const cat = btn.dataset.filter;
    filterBtns.forEach(b => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    stackCards.forEach(card => {
      const show = cat === 'all' || card.dataset.cat === cat;
      card.classList.toggle('is-hidden', !show);
      if (show && hasGSAP && !reduced) {
        card.classList.add('is-revealed');
        gsap.fromTo(card, { opacity: .4, y: 8 }, { opacity: 1, y: 0, duration: .3, ease: 'power2.out', clearProps: 'transform,opacity' });
      }
    });
    if (window.ScrollTrigger) ScrollTrigger.refresh();
  }));

  /* ---------------- Copy email + toast ---------------- */
  const toast = $('#toast');
  let toastTimer;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('is-visible'), 2800);
  }
  $('#copy-email')?.addEventListener('click', async e => {
    const email = e.currentTarget.dataset.email;
    try {
      await navigator.clipboard.writeText(email);
      showToast('EMAIL COPIED · ' + email);
    } catch {
      showToast('EMAIL · ' + email);
    }
  });
})();
