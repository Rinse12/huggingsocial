// Cloudflare Worker: serves web/ as static assets and exposes POST /api/subscribe
// and POST /api/e (first-party analytics, see recordEvent).
//
// /api/subscribe creates a Buttondown subscriber through the authenticated API. Going
// through the API (rather than Buttondown's embed form) means no CAPTCHA page and
// no redirect, so the signup widget can stay on the page.
//
// Requires the secret BUTTONDOWN_API_KEY (see web/README.md).

const MAX_NOTE = 500;
const ALLOWED_TAGS = new Set([
  'dev-ts-libp2p', 'dev-rust-libtorrent', 'design', 'run-hub', 'run-indexer',
  'run-seedbox', 'publisher-wants-tips', 'would-tip-authors',
]);

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

const TURNSTILE_HOSTNAMES = new Set(['huggingsocial.co', 'www.huggingsocial.co', 'localhost']);

async function verifyTurnstile(env, token, ip) {
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET_KEY, response: token, remoteip: ip }),
  });
  const v = await res.json().catch(() => ({}));
  const ok = !!v.success && v.action === 'signup' && TURNSTILE_HOSTNAMES.has(v.hostname);
  if (!ok) console.error('Turnstile rejected token', v['error-codes'], v.action, v.hostname);
  return ok;
}

async function subscribe(request, env) {
  if (!env.BUTTONDOWN_API_KEY || !env.TURNSTILE_SECRET_KEY) {
    return json({ error: 'Signup is not configured yet.' }, 500);
  }

  // Accept JSON (main.js) or a plain form post (no-JS fallback).
  let body;
  const isForm = !(request.headers.get('content-type') || '').includes('application/json');
  try {
    if (isForm) {
      const fd = await request.formData();
      body = { email: fd.get('email'), tags: fd.getAll('tag'), note: fd.get('metadata__note'), turnstileToken: fd.get('cf-turnstile-response') };
    } else {
      body = await request.json();
    }
  } catch (_) { return json({ error: 'Bad request.' }, 400); }
  const reply = (obj, status) =>
    isForm
      ? Response.redirect(new URL(obj.ok ? '/?subscribed=1' : `/?error=${encodeURIComponent(obj.error)}`, request.url), 303)
      : json(obj, status);

  const email = String(body.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return reply({ error: 'Please enter a valid email address.' }, 400);
  }
  const token = String(body.turnstileToken || '');
  if (!token) return reply({ error: 'Please complete the human check.' }, 400);
  if (!(await verifyTurnstile(env, token, request.headers.get('CF-Connecting-IP')))) {
    return reply({ error: 'Human check failed. Please try again.' }, 400);
  }

  const tags = (Array.isArray(body.tags) ? body.tags : []).filter((t) => ALLOWED_TAGS.has(t));
  const note = String(body.note || '').trim().slice(0, MAX_NOTE);

  // Tags are a paid Buttondown feature, so interests go into metadata instead.
  const metadata = {};
  if (tags.length) metadata.interests = tags.join(', ');
  if (note) metadata.note = note;
  const payload = { email_address: email, type: 'unactivated', metadata };

  const res = await fetch('https://api.buttondown.com/v1/subscribers', {
    method: 'POST',
    headers: {
      Authorization: `Token ${env.BUTTONDOWN_API_KEY}`,
      'content-type': 'application/json',
      // If the email already exists, merge the new metadata instead of failing.
      'X-Buttondown-Collision-Behavior': 'add',
      // Turnstile already vouched for this visitor; skip Buttondown's firewall,
      // which was blocking legitimate signups.
      'X-Buttondown-Bypass-Firewall': 'true',
    },
    body: JSON.stringify(payload),
  });

  if (res.ok) return reply({ ok: true });

  let detail = '';
  try { detail = (await res.json()).detail || ''; } catch (_) {}
  console.error('Buttondown error', res.status, detail);
  const status = res.status >= 500 ? 502 : 400;
  return reply({ error: detail || 'Could not subscribe right now. Please try again later.' }, status);
}

// First-party analytics (main.js beacons here). Deliberately records nothing that
// identifies a visitor: no IP, no user agent, no cookie, no id of any kind - only
// the event, a short label, the path, and the referring site. Cloudflare Web
// Analytics covers pageviews; this covers read depth and which CTA was used.
const EVENTS = new Set(['scroll', 'cta', 'signup_submit', 'faq', 'outbound']);
const noContent = () => new Response(null, { status: 204 });

async function recordEvent(request, env) {
  // The Analytics Engine binding is optional: without it this is a no-op rather
  // than a 500, so the site still deploys before the dataset exists.
  if (!env.ANALYTICS) return noContent();

  let body;
  try { body = await request.json(); } catch (_) { return noContent(); }

  const event = String(body.event || '');
  if (!EVENTS.has(event)) return noContent();

  env.ANALYTICS.writeDataPoint({
    indexes: [event],
    blobs: [
      event,
      String(body.label || '').slice(0, 80),
      String(body.path || '/').slice(0, 120),
      String(body.ref || '').slice(0, 200),
      (request.cf && request.cf.country) || '',
    ],
    doubles: [1],
  });
  return noContent();
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/subscribe') {
      if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
      return subscribe(request, env);
    }
    if (url.pathname === '/api/e') {
      if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
      return recordEvent(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
