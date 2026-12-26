# Real-time scene assets

The live stage uses original project geometry and the following local assets. The visual work is representative. It should not be presented as a record of fleet availability or past events.

| Runtime | Source and purpose |
| --- | --- |
| `/journey/valley.webp` | Generated mountain panorama on the distant horizon. |
| `/journey/tea.webp` | Generated tileable canopy texture mapped over shaped hills and banks. |
| `/journey/grove.webp` | Generated transparent coconut grove atlas on instanced planes. |
| `/journey/opening-arch.glb`, `/journey/arch/*.webp` | Project-created ornate carved heritage arch, trailing vines and palm fronds from `assets/journey/opening-arch.blend`. Runtime uses slim 586 KB geometry GLB plus same-origin WebP PBR maps (warm honey sandstone albedos and tapered palm fronds, zero blob fetches). |
| `/journey/arch-backwaters.webp` | Representative Kerala backwaters golden-hour landscape (houseboat, coconut palms, sunrise, and water reflections) viewed through the opening heritage arch (`assets/journey/source/arch-backwaters.png`), fading seamlessly into the 3D Munnar valley on scroll. |
| `/journey/ui/leaf-tl.webp`, `/journey/ui/leaf-tr.webp`, `/journey/ui/leaf-bl.webp`, `/journey/ui/heritage-skyline.webp` | Representative opening-chapter decorative corner foliage and etched heritage skyline artwork (hills, Kerala houseboat, palms, Taj Mahal palace, Gateway arch and temple gopuram) extracted from the supplied `Happiness Projects – Homepage.html` reference artwork. Transparent RGBA master PNGs live in `assets/journey/source/ui/`; optimized runtime WebP derivatives live in `public/journey/ui/` (82.8 KB total). |
| `/story/studio.webp` | Generated plaster and light texture on the arcade wall and floor. |
| `/journey/zedone.glb` | Active Vehicles-chapter coach: user-supplied `Zedone.glb` prepared losslessly via `assets/journey/prepare_zedone.py` (`assets/journey/zedone_prepared.blend`, 14.11 MB, zero embedded images so `connect-src 'self'` CSP remains strict). Stray orphan wheel `prakash-Wheel.Bk.R.004` removed, front nose (`-Y`) aligned to `-X`, centered on road axis and grounded at `y = 0`. Styled at runtime in `src/components/journey/subjects.tsx` with pure glossy white clearcoat paint, sky-reflective laminated glass, flashing LED headlights/roof strobes, and radial lens flares. Representative vehicle model; catalogue remains authoritative for fleet availability and specs. |
| `/journey/luxury-coach.glb`, `/journey/coach/*.webp` | Project-created 12.00 m × 2.55 m × 3.55 m white luxury touring coach retained as alternate asset. Built in Blender 5.3.1 (`assets/journey/build_coach_master.py`, `assets/journey/Happiness_Touring_Bus_Master.blend`, plus `Happiness_Touring_Bus.glb`, `Happiness_Touring_Bus.fbx`, and 6 `1920×1080` studio renders in `assets/journey/renders/`). |
| `/journey/supper.glb`, `/journey/trellis.glb` | Original Blender geometry and materials from `assets/journey/garden.blend`. Run `blender -b -t 2 -P assets/journey/build_garden.py` from the project root to regenerate. Save hand edits separately before regenerating. |
| Scene lighting | Three.js RoomEnvironment with generated PMREM, hemisphere and directional lights, local reception lamps and point sprites. Three.js is MIT licensed. |

The browser loads precompressed copies of the larger GLBs from `/journey/compressed/`. Next.js sends these with `Content-Encoding: gzip`, so the browser hands the original bytes to the GLB loader. Run `node scripts/pack-journey-models.mjs` after re-exporting a model listed in the script. The original GLBs remain at their existing paths.

Generated master PNGs are in `assets/journey/source`. The imagegen prompts are retained in [the texture brief](../assets/journey/texture-brief.md). WebP derivatives were encoded with Sharp at quality 88. The panorama retains its original width. The plant textures are 900 px wide.

## Earlier artwork and fallbacks

The original static compositions below are retained for review and for unsupported WebGL or asset-loading failures. In fallback mode, only a single service illustration is selected. The intermediate plates and concept ribbon export are outside the live rendering path.

The source PNGs live in `assets/journey/source/`. The runtime derivatives are WebP files in `public/journey/`. The supplied reference was used to guide composition and lighting. Each generated plate is an editorial illustration of the service, including the vehicle and reception scene.

| Plate | Source and direction | Portrait version |
| --- | --- | --- |
| Opening | `opening.png`. Warm ivory arcade, palm shadows, tropical garden and a sculptural champagne loop. | Independently composed `opening-portrait.png` with the loop below the text area. |
| Threshold | `threshold.png`. Camera passes through the opening arches into the Munnar horizon, with silk close to the lens. Edited using the opening and tours plates. | Subject-centered crop. |
| Tours | `tours.png`. Tea terraces and a winding satin path in golden dawn haze. | Subject-centered crop. |
| Road | `road-match.png`. Existing vehicle camera and landmarks retained from the vehicle plate. Satin lies along the asphalt and the minibus approaches from the bend. | Subject-centered crop. |
| Vehicles | `vehicles.png`. White passenger minibus on the tea estate road. | Independently recomposed `vehicles-portrait.png` shows the same unbranded reference vehicle with a complete silhouette. |
| Canopy | `canopy.png`. Silk peels up above a tropical road and reveals garden lights. | Subject-centered crop. |
| Events | `events.png`. Tropical reception design, with draped cloth, linen, jasmine and warm light by the water. | Subject-centered crop. |
| Closing | `closing.png`. Dusk backwaters and a restrained closing gold wave. | Subject-centered crop. |

`road.png` is the earlier generated road composition retained in source for future editorial work. The eight shipped scenes and the two independently composed portraits were produced using the built-in OpenAI image generation tool. The runtime contains no flattened reference UI. Generated scenes do not represent specific owned vehicles, venues or completed projects.

| Additional asset | Provenance and rights information |
| --- | --- |
| `assets/journey/golden-ribbon.blend` and `golden-ribbon.glb` | Project-created geometry, materials, cameras and shape-key animation. No third-party model, HDRI or embedded texture. See `build_ribbon.py` for reproducible export. |
| `assets/journey/ribbon-poses.json` | Control points for the initial Blender concept. The runtime uses its own parametric path. Export contains seven morph targets including opening idle deformation and one animation. |
| `public/brand/logo-mark-256.png` | Existing Happiness Projects artwork. Preserved from the repository. |
| Cormorant Garamond and Manrope | Existing local Fontsource packages. The installed packages contain SIL Open Font License 1.1 texts. |
| Dashboard and service media | Existing catalogue and administration media. The site uses the source's representative-image flag and photographer attribution where supplied. |

Runtime derivatives use 1672 × 941 desktop plates and 540–690 px-wide portrait versions, compressed at WebP quality 80–82. The real-time stage requests the GLBs and texture maps together. The Blender source, GLB export and master PNGs stay outside the public path.

## Services page reference assets

The shared homepage header uses the official logo in `public/brand/logo-full-800.png`. Services shares the homepage’s Playfair Display, Yellowtail and Jost fonts.

| Runtime | Source and purpose |
| --- | --- |
| `/journey/services/golden-horizon.webp` | User-supplied Creamy Golden Horizon Wallpaper, stored as `assets/journey/source/services/golden-horizon.png`. The full-width image includes the houseboat, landmarks and gold-edged waves. |
| `/journey/services/foliage-top-left.webp`, `foliage-top-right.webp`, `foliage-bottom-left.webp` | Corner clusters from the user-supplied Premium Tropical Corner Foliage sheet. The source directory includes the original `tropical-foliage.png` and the ImageGen background removal `tropical-foliage-alpha.png`. |

The built-in ImageGen tool used `Happiness Projects Service Carousel.png` to complete the partly hidden scenes in the reference. The original generated sheet is `assets/journey/source/service-photography.png`. Its four representative photographs are served from `public/journey/services/` as `tours.webp`, `vehicles.webp`, `events.webp` and `backwaters.webp`. The page renders the lettering, controls, illustrations and poster geometry independently.

<details>
<summary>ImageGen prompt for the service photography</summary>

```text
Use case: precise-object-edit. Build one 4:3 landscape travel photography texture atlas, a perfectly regular 2x2 contact sheet to be split exactly in half vertically and horizontally, four equal full-bleed landscape photographs tightly tiled. Use the supplied "Happiness Projects" mockup as the edit target: extract the four original photographs INSIDE the cards at high resolution, remove everything except those photographs. Straighten each on its own to a full rectangular photograph including the portions that were hidden by other cards or labels. No white margins or rules or padding. Reproduce each original scene as closely as possible with clear, natural, cinematic editorial detail. No typography, UI, graphics, lettering, logos, or borders.
TOP LEFT quadrant: exact TOUR PACKAGES photograph, horizontal view over layered misty Munnar mountain ridges, warm yellow-green tea plantation hills, morning peach light, tiny scattered trees, very tall lone tree framing extreme left edge, one hiker with tan brimmed hat, dark jacket and charcoal backpack seen from behind sitting on dark rock, hiker head 44% from left and 44% from top within the quadrant; feet at 88%. Match scale of traveller exactly; peaceful and bright.
TOP RIGHT: exact VEHICLE BOOKING photograph: single white full-size premium touring coach bus on a smooth Indian asphalt road curving in from left, elegant black tinted windows, front and left side visible, bus facing RIGHT, full bus in shot toward center extending from 20% to 76% horizontally within quadrant, warm evening light from left, green trees framing both sides. Top third is calm pale peach sky, middle third trees, bottom half bus and road.
BOTTOM LEFT: exact EVENT MANAGEMENT photograph. Outdoor Indian wedding venue on a golden sunset lawn with white chairs in rows framing a central aisle and white gauze curtains opening on a wooden wedding arch adorned with leafy white flowers. Warm orange light, green trees in background. No people. Keep floral arch and chairs in bottom 2/3 of frame, upper third open light peach sky.
BOTTOM RIGHT: photograph visible at far left of mockup: Kerala backwaters lagoon at sunset with coconut palms, lush green foliage, traditional small boat. Top third open warm sky.
Make sure image divides at x=50% and y=50%. All photos level and straight as original unrotated, uncropped landscape photography, no curved or tilted cards.
```

</details>
