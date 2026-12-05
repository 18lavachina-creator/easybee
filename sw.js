const OFFLINE_FILES = ["./","./apple-touch-icon.png","./assets/index-DMXKtpol.css","./assets/index-aijfj_WE.js","./assets/inter-cyrillic-ext-wght-normal-BOeWTOD4.woff2","./assets/inter-cyrillic-wght-normal-DqGufNeO.woff2","./assets/inter-greek-ext-wght-normal-DlzME5K_.woff2","./assets/inter-greek-wght-normal-CkhJZR-_.woff2","./assets/inter-latin-ext-wght-normal-DO1Apj_S.woff2","./assets/inter-latin-wght-normal-Dx4kXJAl.woff2","./assets/inter-vietnamese-wght-normal-CBcvBZtf.woff2","./icon-192.png","./icon-512.png","./icon-maskable-512.png","./icon.svg","./index.html","./manifest.webmanifest","./starter-photos/dishwasher.jpg","./starter-photos/washing-machine.jpg"]
const OFFLINE_VERSION = '4dd4eb87d518'
/**
 * Keeps a copy of Easybee on the phone, so the app opens without internet.
 *
 * The build (see offlineCopy in vite.config.ts) writes this file to
 * dist/sw.js with two lines added in front: OFFLINE_FILES, every file the
 * app needs, and OFFLINE_VERSION, which changes whenever any of them does.
 * A new version saves the new files, then removes the old copy.
 */
/* global OFFLINE_FILES, OFFLINE_VERSION */

const CACHE_PREFIX = 'easybee-'
const CACHE_NAME = `${CACHE_PREFIX}${OFFLINE_VERSION}`
const APP_PAGE = new URL('./', self.location.href).href
// Some servers mark files as differing by who asks for them ("Vary"), and
// the page asks for its script differently from how it was saved, so
// without this the saved copy would never match. Each file is the same
// whoever asks.
const MATCH_ANY_ASKER = { ignoreVary: true }

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      // 'reload' skips the browser's own short-lived copy, so the saved
      // files are the ones just published.
      .then((cache) =>
        cache.addAll(
          OFFLINE_FILES.map((file) => new Request(file, { cache: 'reload' })),
        ),
      )
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter(
              (name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME,
            )
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  // Accounts and guides go to Firebase, which keeps its own offline copy.
  if (
    request.method !== 'GET' ||
    new URL(request.url).origin !== self.location.origin
  ) {
    return
  }
  if (request.mode === 'navigate') {
    // The page itself: the newest from the internet when there is some, so
    // updates arrive, and the saved copy when there isn't.
    event.respondWith(
      fetch(request).catch(() =>
        caches
          .match(APP_PAGE, MATCH_ANY_ASKER)
          .then((saved) => saved ?? Response.error()),
      ),
    )
    return
  }
  // Scripts, styles, fonts and pictures never change under the same name,
  // so the saved copy is used whenever there is one.
  event.respondWith(
    caches
      .match(request, MATCH_ANY_ASKER)
      .then((saved) => saved ?? fetch(request)),
  )
})
