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

// Signup form: one template, rendered in the hero and at the bottom.
(function () {
  const tpl = document.getElementById('signup-template');
  document.querySelectorAll('.signup-wrap').forEach((wrap) => {
    wrap.appendChild(tpl.content.cloneNode(true));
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

  window.onTurnstileLoad = () => {
    document.querySelectorAll('form.signup').forEach((form) => {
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
    });
  };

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
