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

// Submit the signup form in place. Buttondown's embed endpoint allows CORS,
// so on success we show a message without leaving the page. If Buttondown
// answers with anything but 2xx (validation error, CAPTCHA challenge), we fall
// back to a normal same-tab form submit so the user can follow its response.
(function () {
  document.querySelectorAll('form.signup').forEach((form) => {
    const status = form.querySelector('[data-status]');
    const button = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      button.disabled = true;
      status.textContent = 'Sending…';

      try {
        const res = await fetch(form.action, {
          method: 'POST',
          body: new FormData(form), // keeps every checked `tag` checkbox
          headers: { Accept: 'application/json' },
        });
        if (res.ok) {
          const picked = form.querySelectorAll('input[name="tag"]:checked').length;
          status.textContent =
            'Thanks! Check your inbox for a confirmation email' +
            (picked ? ` (we noted ${picked} interest${picked > 1 ? 's' : ''})` : '') + '.';
          form.querySelectorAll('input').forEach((i) => (i.disabled = true));
          return;
        }
      } catch (_) {
        // network/CORS failure: fall through to native submit
      }
      button.disabled = false;
      form.submit(); // form.submit() bypasses this listener, so no loop
    });
  });
})();
