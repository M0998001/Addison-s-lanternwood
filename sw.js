// Lanternwood offline cache. GENERATED: build.py fills in the version and asset list. Edit src/sw.template.js.
const VERSION = 'b3f02fdd69';
const PREFIX = 'lanternwood-';
const CACHE = PREFIX + VERSION;
const ASSETS = ["./", "./index.html", "./manifest.webmanifest", "./icons/apple-touch-icon.png", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./art/bub_bunny.webp", "./art/bub_fox.webp", "./art/bub_hedgehog.webp", "./art/bub_owl.webp", "./art/bub_squirrel.webp", "./art/cafe_bg.webp", "./art/coloring_cottage.webp", "./art/coloring_garden.webp", "./art/coloring_pip.webp", "./art/cook_bowl.webp", "./art/crystal_bg.webp", "./art/dash_bg.webp", "./art/dash_flag.webp", "./art/dash_log.webp", "./art/dash_mushroom.webp", "./art/dash_star.webp", "./art/dash_stump.webp", "./art/dish_berrybowl.webp", "./art/dish_cheeseplate.webp", "./art/dish_chocobanana.webp", "./art/dish_cocoa.webp", "./art/dish_honeyapple.webp", "./art/dish_muffin.webp", "./art/dish_mystery.webp", "./art/dish_oatmeal.webp", "./art/dish_parfait.webp", "./art/dish_smoothie.webp", "./art/dish_sunsalad.webp", "./art/game_bubblemagic.webp", "./art/game_cafe.webp", "./art/game_crystal.webp", "./art/game_forestdash.webp", "./art/game_music.webp", "./art/game_treasure.webp", "./art/hunt_acorn.webp", "./art/hunt_attic.webp", "./art/hunt_bell.webp", "./art/hunt_crown.webp", "./art/hunt_feather.webp", "./art/hunt_grass.webp", "./art/hunt_key.webp", "./art/hunt_leaves.webp", "./art/hunt_meadow.webp", "./art/hunt_mitten.webp", "./art/hunt_pond.webp", "./art/hunt_shell.webp", "./art/hunt_teacup.webp", "./art/music_bg.webp", "./art/pip_cheer.webp", "./art/pip_count.webp", "./art/pip_hello.webp", "./art/region_art.webp", "./art/region_health.webp", "./art/region_history.webp", "./art/region_math.webp", "./art/region_reading.webp", "./art/region_science.webp", "./art/story_1.webp", "./art/story_2.webp", "./art/story_3.webp", "./art/story_4.webp", "./art/wear_astro.webp", "./art/wear_beanie.webp", "./art/wear_bflywings.webp", "./art/wear_bowtie.webp", "./art/wear_bunnybud.webp", "./art/wear_bunnyears.webp", "./art/wear_cape.webp", "./art/wear_daisychain.webp", "./art/wear_dflywings.webp", "./art/wear_freckles.webp", "./art/wear_heartshades.webp", "./art/wear_monocle.webp", "./art/wear_pearls.webp", "./art/wear_pirate.webp", "./art/wear_raincoat.webp", "./art/wear_snail.webp", "./art/wear_sunhat.webp", "./art/wear_sweater.webp", "./art/wear_tiara.webp", "./art/wear_tutu.webp", "./art/mochi/companions/blossom.svg", "./art/mochi/companions/ember.svg", "./art/mochi/companions/luna.svg", "./art/mochi/companions/nimbus.svg", "./art/mochi/companions/prism.svg", "./art/mochi/companions/twinkle.svg", "./art/mochi/props/ball.svg", "./art/mochi/props/bow.svg", "./art/mochi/props/brush.svg", "./art/mochi/props/bubble.svg", "./art/mochi/props/heart.svg", "./art/mochi/props/lantern.svg", "./art/mochi/props/sparkle.svg", "./art/mochi/props/strawberry.svg", "./art/mochi/rooms/bathroom.svg", "./art/mochi/rooms/bedroom.svg", "./art/mochi/rooms/garden.svg", "./art/mochi/rooms/kitchen.svg", "./art/mochi/rooms/playroom.svg", "./art/mochi/rooms/treasure.svg", "./art/mochi/rooms/wardrobe.svg"];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => {
    // First install: take over right away. Updates wait until the page asks (between lessons).
    if (!self.registration.active) return self.skipWaiting();
  }));
});
self.addEventListener('message', e => { if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting(); });
self.addEventListener('activate', e => {
  // Only remove older Lanternwood caches; never touch caches belonging to anything else on this origin.
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // the app makes no third-party requests
  if (req.mode === 'navigate') {
    // Network first so updates are noticed; only successful pages are cached; offline falls back to the cached app.
    e.respondWith(fetch(req).then(r => {
      if (r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', copy)); return r; }
      return caches.match('./index.html', { cacheName: CACHE }).then(hit => hit || r);
    }).catch(() => caches.match('./index.html', { cacheName: CACHE }).then(hit => hit || caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(req, { cacheName: CACHE }).then(hit => hit || fetch(req).then(r => {
    if (r.ok && r.type === 'basic') { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
