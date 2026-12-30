// Newest version when online, the saved one when not. Only the app's own files are kept here, never the journal's data.
const NAME = 'journal-v22', FILES = ['./', 'app.css', 'font-title.woff2', 'font-text.woff2', 'app.js', 'motion.js', 'speech.js', 'cloud.js', 'config.js', 'supabase.js', 'manifest.webmanifest', 'icon-180.png'];
addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== NAME).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(NAME), saved = () => c.match(e.request, {ignoreSearch: true}).then(r => r || (e.request.mode === 'navigate' ? c.match('./') : undefined));
    const net = fetch(e.request, {cache: 'no-cache'}).then(r => { if (r.ok) c.put(e.request, r.clone()); return r });
    net.catch(() => {});
    try { return await Promise.race([net, new Promise((_, no) => setTimeout(no, 4000))]) } catch { return await saved() || net }
  })());
});
