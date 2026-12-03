// The build fills in these two values. See vite.config.ts.
const CACHE = `gpa-calculator-${__VERSION__}`
const FILES = __FILES__

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))),
  )
})

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return
  event.respondWith(
    request.mode === 'navigate'
      ? // Prefer the latest page, and fall back to the saved one offline.
        fetch(request).catch(() => caches.match('/'))
      : // Some servers send "Vary: Origin", which would stop scripts matching their saved copy.
        caches.match(request, { ignoreVary: true }).then((saved) => saved ?? fetch(request)),
  )
})
