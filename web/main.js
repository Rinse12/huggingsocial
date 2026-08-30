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
// Without JavaScript the form still posts straight to Buttondown's embed endpoint.
(function () {
  document.querySelectorAll('form.signup').forEach((form) => {
    const status = form.querySelector('[data-status]');
    const button = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      button.disabled = true;
      status.classList.remove('error');
      status.textContent = 'Sending…';

      const tags = [...form.querySelectorAll('input[name="tag"]:checked')].map((i) => i.value);
      const payload = {
        email: form.elements.email.value,
        tags,
        note: form.elements.metadata__note.value,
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
