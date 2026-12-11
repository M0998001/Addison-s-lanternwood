# Mochi art pack
Original generated character reference and editable starter SVG assets supplied for Addison’s Lanternwood.

- `character-reference.png`: generated art direction, not a transparent sprite atlas.
- `characters/`: 35 transparent SVGs (five stages × seven moods); use inline SVG for recoloring. Change fill attributes on `.mochi-fur` / `.mochi-paw` using validated catalog colors.
- `rooms/`: seven 800×480 scenic backdrops. Overlay furniture and pet in DOM; keep controls outside the scene.
- `props/`: eight transparent SVG icons. `companions/`: six starter companion icons.
- `manifest.json`: stage/mood names, anchor coordinates, and asset inventory.

Use as a coherent v1 starter kit; vector styling is intentionally simpler than the painted concept. Animate via CSS transforms/opacity (idle bob, blink, hop, sparkle) and swap moods; no frame-by-frame animation or complete furniture/clothing catalog is included. Keep existing wearable assets as fallbacks; extend the accessory layers with the supplied geometry/anchors. For inline SVG, scope IDs if any are added and do not interpolate arbitrary imported SVG. Cache all shipped files using existing build/service-worker workflow. Do not require external image services.
