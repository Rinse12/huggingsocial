// Theme toggle: system preference by default, explicit choice remembered.
(function () {
  const root = document.documentElement;
  const KEY = 'theme';
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'light' || saved === 'dark') root.dataset.theme = saved;
  } catch (_) {}

  const isDark = () =>
    root.dataset.theme === 'dark' ||
    (!root.dataset.theme && window.matchMedia('(prefers-color-scheme: dark)').matches);

  document.getElementById('theme-toggle').addEventListener('click', () => {
    const next = isDark() ? 'light' : 'dark';
    root.dataset.theme = next;
    try { localStorage.setItem(KEY, next); } catch (_) {}
  });
})();

// Signup form: one template, rendered inside the signup dialog.
(function () {
  const tpl = document.getElementById('signup-template');
  document.querySelectorAll('.signup-wrap').forEach((wrap) => {
    wrap.appendChild(tpl.content.cloneNode(true));
  });
})();

// Signup dialog: every [data-signup-open] button opens the one modal.
(function () {
  const dialog = document.getElementById('signup-dialog');

  document.querySelectorAll('[data-signup-open]').forEach((btn) => {
    btn.addEventListener('click', () => {
      dialog.showModal();
      window.renderTurnstileWidgets();
    });
  });

  dialog
    .querySelector('[data-dialog-close]')
    .addEventListener('click', () => dialog.close());

  // Backdrop click closes: the dialog element itself is only the click target
  // outside its content box. Esc already works natively.
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
})();

// Hero "how it works" vignettes: four small animated SVG scenes (create a
// hub, gossip a listing to the network, the index spreads over pubsub,
// peers swarm the weights over BitTorrent). Packets only move when the OS
// doesn't ask for reduced motion.
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const el = (name, attrs, parent) => {
    const node = document.createElementNS(NS, name);
    for (const key in attrs) node.setAttribute(key, attrs[key]);
    if (parent) parent.appendChild(node);
    return node;
  };
  const dashedLine = (svg, a, b) =>
    el('line', {
      x1: a[0], y1: a[1], x2: b[0], y2: b[1],
      stroke: 'var(--muted)', 'stroke-width': 1,
      'stroke-dasharray': '3 4', opacity: 0.6,
    }, svg);
  const thickLine = (svg, a, b) =>
    el('line', {
      x1: a[0], y1: a[1], x2: b[0], y2: b[1],
      stroke: 'var(--accent)', 'stroke-width': 2.5,
      'stroke-linecap': 'round', opacity: 0.4,
    }, svg);
  const glide = (node, from, to, dur, begin) =>
    el('animateMotion', {
      dur: dur + 's', begin: begin + 's', repeatCount: 'indefinite',
      path: 'M' + from[0] + ' ' + from[1] + ' L' + to[0] + ' ' + to[1],
    }, node);
  const tag = (svg, x, y, text, anchor) => {
    el('text', {
      x, y, fill: 'var(--muted)',
      'font-family': 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
      'font-size': 9.5, 'text-anchor': anchor || 'middle',
    }, svg).textContent = text;
  };
  const person = (svg, x, y) => {
    el('circle', {
      cx: x, cy: y - 6, r: 4, fill: 'var(--bg)',
      stroke: 'var(--fg)', 'stroke-width': 1.6,
    }, svg);
    el('path', {
      d: 'M' + (x - 7) + ' ' + (y + 9) + ' c 0 -8, 14 -8, 14 0',
      fill: 'none', stroke: 'var(--fg)', 'stroke-width': 1.6, 'stroke-linecap': 'round',
    }, svg);
  };
  const monitor = (svg, x, y, accent) => {
    const stroke = accent ? 'var(--accent)' : 'var(--fg)';
    el('rect', {
      x: x - 9, y: y - 8, width: 18, height: 12, rx: 1.5,
      fill: 'var(--bg)', stroke, 'stroke-width': 1.6,
    }, svg);
    el('line', { x1: x, y1: y + 4, x2: x, y2: y + 8, stroke, 'stroke-width': 1.6 }, svg);
    el('line', {
      x1: x - 5, y1: y + 8, x2: x + 5, y2: y + 8,
      stroke, 'stroke-width': 1.6, 'stroke-linecap': 'round',
    }, svg);
  };
  const hubIcon = (svg, x, y) => {
    el('circle', {
      cx: x, cy: y, r: 11, fill: 'none',
      stroke: 'var(--accent)', 'stroke-width': 1.4, class: 'hub-ring',
    }, svg);
    el('circle', { cx: x, cy: y, r: 6, fill: 'var(--accent)' }, svg);
  };
  // A signed-listing document: card with text lines and a signature seal.
  const signedDoc = (svg) => {
    const g = el('g', {}, svg);
    el('rect', {
      x: -5, y: -7, width: 10, height: 14, rx: 1,
      fill: 'var(--bg)', stroke: 'var(--fg)', 'stroke-width': 1.4,
    }, g);
    el('line', { x1: -2.5, y1: -2.5, x2: 2.5, y2: -2.5, stroke: 'var(--fg)', 'stroke-width': 1, opacity: 0.55 }, g);
    el('line', { x1: -2.5, y1: 0.5, x2: 2.5, y2: 0.5, stroke: 'var(--fg)', 'stroke-width': 1, opacity: 0.55 }, g);
    el('circle', { cx: 4, cy: 5, r: 3.4, fill: 'var(--accent)' }, g);
    el('path', {
      d: 'M2.4 5.2 l1.2 1.4 l2.4 -3', fill: 'none',
      stroke: 'var(--accent-fg)', 'stroke-width': 1.2, 'stroke-linecap': 'round',
    }, g);
    return g;
  };

  const VIGNETTES = {
    // The founder mints the hub record beside them (ring pulses into being);
    // the announcement, not the record, reaches listening peers as dots.
    create(svg) {
      dashedLine(svg, [92, 20], [224, 12]);
      dashedLine(svg, [92, 20], [252, 32]);
      if (!reduced) {
        [[224, 12], [252, 32]].forEach((p, i) => {
          const dot = el('circle', { r: 2.2, fill: 'var(--accent)' }, svg);
          glide(dot, [92, 20], p, 2.6, -(i * 1.1));
        });
      }
      person(svg, 30, 20);
      signedDoc(svg).setAttribute('transform', 'translate(76 20)');
      el('circle', {
        cx: 76, cy: 20, r: 13, fill: 'none',
        stroke: 'var(--accent)', 'stroke-width': 1.4,
      }, svg);
      el('circle', {
        cx: 76, cy: 20, r: 13, fill: 'none',
        stroke: 'var(--accent)', 'stroke-width': 1.4, class: 'hub-ring',
      }, svg);
      monitor(svg, 238, 12);
      monitor(svg, 266, 32);
      tag(svg, 76, 46, 'hub');
      tag(svg, 238, 48, 'peers');
    },
    publish(svg) {
      dashedLine(svg, [40, 20], [254, 20]);
      el('path', { d: 'M248 16 L256 20 L248 24 Z', fill: 'var(--muted)', opacity: 0.7 }, svg);
      if (!reduced) glide(signedDoc(svg), [46, 20], [240, 20], 5, 0);
      person(svg, 30, 20);
      hubIcon(svg, 272, 20);
      tag(svg, 30, 46, 'publisher');
      tag(svg, 147, 10, 'signed listing');
      tag(svg, 272, 46, 'hub');
    },
    spread(svg) {
      const ends = [[224, 12], [260, 26], [224, 40]];
      ends.forEach((p, i) => {
        dashedLine(svg, [42, 22], p);
        if (!reduced) {
          const card = el('rect', {
            x: -2, y: -2.8, width: 4, height: 5.6, rx: 0.8, fill: 'var(--muted)',
          }, svg);
          glide(card, [42, 22], p, 2.8, -(i * 0.9));
        }
      });
      [[238, 12], [274, 26], [238, 40]].forEach((p) => monitor(svg, p[0], p[1]));
      hubIcon(svg, 28, 22);
      tag(svg, 28, 46, 'hub');
      tag(svg, 135, 10, 'listing + discussion');
      tag(svg, 274, 48, 'peers');
    },
    swarm(svg) {
      const you = [26, 22];
      const a = [105, 12];
      const b = [185, 34];
      const c = [264, 14];
      const edges = [[you, a], [you, b], [a, b], [a, c], [b, c]];
      edges.forEach((e) => thickLine(svg, e[0], e[1]));
      if (!reduced) {
        edges.forEach((e, i) => {
          const from = i % 2 ? e[1] : e[0];
          const to = i % 2 ? e[0] : e[1];
          const chunk = el('rect', {
            x: -2.5, y: -2.5, width: 5, height: 5, rx: 1, fill: 'var(--accent)',
          }, svg);
          glide(chunk, from, to, 2.2 + (i % 3) * 0.6, -(i * 0.8));
        });
      }
      monitor(svg, a[0], a[1]);
      monitor(svg, b[0], b[1]);
      monitor(svg, c[0], c[1]);
      monitor(svg, you[0], you[1], true);
      tag(svg, 26, 46, 'you');
      tag(svg, 185, 8, 'weight chunks');
    },
  };

  document.querySelectorAll('[data-vignette]').forEach((svg) => {
    VIGNETTES[svg.dataset.vignette](svg);
  });
})();

// Submit the signup form in place via our Worker endpoint (worker.js), which
// creates the subscriber through Buttondown's API: no CAPTCHA page, no redirect.
// A Cloudflare Turnstile widget rendered inside each form vouches that the
// visitor is human; worker.js verifies the token and bypasses Buttondown's
// firewall (which was blocking legitimate signups).
(function () {
  const TURNSTILE_SITE_KEY = '0x4AAAAAAEijv8BRCi_Dwqu3';
  const widgets = new WeakMap();

  // The submit button stays greyed out until the Turnstile check is solved.
  const READY_LABEL = 'Keep me posted';
  const WAITING_LABEL = 'Solve the check above first';
  const setReady = (form, ready) => {
    const button = form.querySelector('button[type="submit"]');
    button.disabled = !ready;
    button.textContent = ready ? READY_LABEL : WAITING_LABEL;
  };

  // Widgets render per container, and only once that container is visible: the
  // widget mis-sizes inside a hidden element, and most visitors never reach
  // either form. Containers asked for before the script lands are queued.
  let scriptReady = false;
  const pending = new Set();

  const renderForm = (form) => {
    if (widgets.has(form)) return;
    setReady(form, false);
    const id = window.turnstile.render(form.querySelector('.turnstile-slot'), {
      sitekey: TURNSTILE_SITE_KEY,
      action: 'signup',
      theme: 'auto',
      'response-field': false,
      callback: () => setReady(form, true),
      'expired-callback': () => setReady(form, false),
      'error-callback': () => setReady(form, false),
    });
    widgets.set(form, id);
  };

  window.renderTurnstileWidgets = (root) => {
    const scope = root || document.getElementById('signup-dialog');
    if (!scriptReady) {
      pending.add(scope);
      return;
    }
    scope.querySelectorAll('form.signup').forEach(renderForm);
  };

  window.onTurnstileLoad = () => {
    scriptReady = true;
    const queued = [...pending];
    pending.clear();
    queued.forEach((scope) => window.renderTurnstileWidgets(scope));
    // If the visitor beat the script to the dialog, render now.
    if (document.getElementById('signup-dialog').open) {
      window.renderTurnstileWidgets();
    }
  };

  // The inline form at the bottom of the page is always in the DOM, so it gets
  // its widget when it first scrolls into view.
  const bottom = document.getElementById('signup-bottom');
  if (bottom) {
    const io = new IntersectionObserver((entries, obs) => {
      if (entries.some((e) => e.isIntersecting)) {
        obs.disconnect();
        window.renderTurnstileWidgets(bottom);
      }
    });
    io.observe(bottom);
  }

  document.querySelectorAll('form.signup').forEach((form) => {
    const status = form.querySelector('[data-status]');
    const button = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      button.disabled = true;
      status.classList.remove('error');
      status.textContent = 'Sending…';

      const token = window.turnstile && widgets.has(form)
        ? window.turnstile.getResponse(widgets.get(form))
        : '';
      if (!token) {
        status.classList.add('error');
        status.textContent = "Please complete the human check above (it may still be loading).";
        button.disabled = false;
        return;
      }

      const tags = [...form.querySelectorAll('input[name="tag"]:checked')].map((i) => i.value);
      const payload = {
        email: form.elements.email.value,
        tags,
        note: form.elements.metadata__note.value,
        turnstileToken: token,
      };

      let result;
      try {
        const res = await fetch('/api/subscribe', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        });
        result = await res.json();
        if (!res.ok) throw new Error(result.error || 'Something went wrong.');
      } catch (err) {
        status.classList.add('error');
        status.textContent = (err && err.message) || 'Something went wrong.';
        button.disabled = false;
        // Turnstile tokens are single-use; get a fresh one for the retry.
        // The button greys out again until the new check completes.
        if (window.turnstile && widgets.has(form)) {
          setReady(form, false);
          window.turnstile.reset(widgets.get(form));
        }
        return;
      }

      const n = tags.length;
      status.textContent =
        'Thanks! Check your inbox for a confirmation email' +
        (n ? ` (we noted ${n} interest${n > 1 ? 's' : ''})` : '') + '.';
      form.querySelectorAll('input').forEach((i) => (i.disabled = true));
    });
  });
})();

// First-party analytics: a beacon to our own /api/e (worker.js). No cookies, no
// identifiers, no third-party request, nothing that survives the page - which is
// what lets the signup form keep promising "no tracking pixels". Cloudflare Web
// Analytics already covers pageviews and referrers; this covers the things it
// can't see: how far people actually read, and which call to action they used.
(function () {
  const ref = document.referrer.slice(0, 200);
  const send = (event, label) => {
    const body = JSON.stringify({
      event,
      label: String(label || '').slice(0, 80),
      path: location.pathname,
      ref,
    });
    try {
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/e', new Blob([body], { type: 'application/json' }));
      } else {
        fetch('/api/e', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
          keepalive: true,
        }).catch(() => {});
      }
    } catch (_) {}
  };

  // How far down the page people get, as quarters, each reported once.
  const marks = [25, 50, 75, 100];
  let reached = 0;
  let ticking = false;
  const measure = () => {
    ticking = false;
    const doc = document.documentElement;
    const max = doc.scrollHeight - window.innerHeight;
    const pct = max > 0 ? (window.scrollY / max) * 100 : 100;
    while (reached < marks.length && pct >= marks[reached]) send('scroll', marks[reached++]);
    if (reached >= marks.length) window.removeEventListener('scroll', onScroll);
  };
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(measure);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  measure();

  // Which call to action got used. The label is where on the page it lives, so
  // we can tell the hero button from the nav one from the inline form.
  const place = (node) =>
    node.closest('.hero') ? 'hero'
      : node.closest('header') ? 'nav'
      : (node.closest('section') || {}).id || 'other';

  document.querySelectorAll('[data-signup-open]').forEach((btn) => {
    btn.addEventListener('click', () => send('cta', place(btn)));
  });
  document.querySelectorAll('form.signup').forEach((form) => {
    form.addEventListener('submit', () => send('signup_submit', place(form)));
  });

  // Which objections people actually open, and who leaves for the repo - for a
  // page aimed at contributors, a click through to GitHub is a conversion.
  document.querySelectorAll('#faq details').forEach((d) => {
    d.addEventListener('toggle', () => {
      if (d.open) send('faq', (d.querySelector('summary') || {}).textContent);
    });
  });
  document.addEventListener('click', (event) => {
    const a = event.target.closest && event.target.closest('a[href^="http"]');
    if (!a) return;
    const url = new URL(a.href);
    if (url.host !== location.host) send('outbound', url.host + url.pathname);
  });
})();
