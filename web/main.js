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
