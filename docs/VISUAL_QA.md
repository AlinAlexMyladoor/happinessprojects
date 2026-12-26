## Home journey loop

## Fleet card misty valley background

- Checked the full-bleed landscape and cream fade behind all 12 Fleet vehicles at 1440 pixels and the first four at 390 and 360 pixels. The vehicle silhouettes, heading, navigation arrows, and specification tiles remain clear.
- Verified that the optimized backdrop loads and that the WhatsApp preview retains the selected vehicle. No enquiry or message was sent.

## Fleet card copy

- Checked 12 distinct local catalogue descriptions and their trip suggestions at 1440 pixels. At 390 and 360 pixels, checked the first four vehicles for readable spec text, wrapping, and horizontal overflow.
- Confirmed that the cards ask customers to confirm air conditioning and share their bag count when those specs are missing. Published catalogue descriptions remain editable in the existing catalogue.

## Fleet road and selector buses

- Verified the selector order and next-arrow wraparound at 1440, 390, and 360 pixels. On mobile, the selector leaves room for the floating contact buttons beside its next arrow.
- Checked at 1440, 390, and 360 pixels that Bus replaces Mercedes and BharatBenz Glider occupies the previous Bus slot on the road and in the selector. Both use their matching vehicle artwork and open Bus 49 or BharatBenz Glider 53 without moving the page.

## Fleet vehicle order and reference artwork

- On the local seed catalogue, Chrome verified all 12 cards in the requested order at 1440 pixels and the opening four cards at 390 and 360 pixels. Checked the Urbania 12 and 16, Traveller 26, and BharatBenz Glider image sources.
- Checked that the A/C mark and luggage icon use the same dark green. The smaller white-rimmed WhatsApp logo remains aligned beside Book Now and keeps a tap target of at least 44 pixels. The WhatsApp preview retained the selected vehicle. No message or enquiry was sent.
- The local catalogue keeps the existing booking identifiers for Traveller 12 and 19. Shared production catalogue records were not edited.

## Fleet studio photos and specification tiles

- Checked all 11 catalogue photos in the desktop carousel at 1440 pixels and sampled compact cars and vans at 390 and 360 pixels. The photos remain static and fully in frame. Catalogue-uploaded photos still take priority over representative artwork.
- Checked the quieter border, icon dividers, and the adapted A/C and WhatsApp artwork on desktop and mobile. The WhatsApp preview retained the selected vehicle. No message or enquiry was sent.

## Fleet vehicle card styling

- Checked the thinner gold frame, smaller typography, and static vehicle cutouts against the softened mountain backdrop at 1440, 390, and 360 pixels. Verified that hovering no longer tilts the vehicle and that the WhatsApp logo beside Book Now opens the preview with the vehicle name.
- Checked the circular A/C mark and the left-aligned specification text with icon dividers. All three specs share a row on desktop. On narrow screens, Ideal for takes the full second row. The options toggle is gone, and Book Now still opens the enquiry drawer with the selected vehicle. Checked Escape, focus restoration, scroll position, and the direct card link. No enquiry was submitted.

## Fleet vehicle cards

- Chrome at 1440, 390, and 360 pixels verified that the selector and Explore Our Vehicles open a card without moving the page. Escape closes the card and restores focus to the trigger.
- Checked vehicle browsing, the traveller count, and the enquiry drawer receiving the selected Innova Crysta. No enquiry was submitted. The direct Fleet catalogue link opens the dialog, and the Mercedes road label opens an availability card with a Contact link.

## Fleet hero typography

- Inspected the title in Chrome at widths of 1536, 1440, 390, and 360 pixels. Checked that the gold script and flourishes fit, the heading has a single accessible name, and the mobile layout has no horizontal overflow.
- Verified the staged entrance on desktop and the static title with reduced motion at both mobile widths. Rechecked the wider serif line, gold script, and tapered flourishes against the supplied close-up on localhost port 3000. Rechecked the smaller text and the tighter spacing between “for Your” and “Journey” at the same four widths. The flourish appears only beneath “Journey.”

## Fleet hover and tagline

- Local Chrome at 1536 × 1024 verified the gold vehicle hover, green selection with its persistent marker, and gold sheen on Explore Our Vehicles. At 390 × 844 with reduced motion, keyboard focus retained the color treatments without movement. Checked that the tagline sits below the selector with no horizontal overflow and that the button still opens the catalogue section.

## Shared navbar and contact shortcuts

- Verified the revised floating WhatsApp mark at 1440, 390, and 360 pixels across Home, Fleet, Services, and Contact. Its preview opens alongside the existing Call and Travel Concierge shortcuts.
- Chrome at 1440, 390, and 360 pixels verified matching navbar and shortcut dimensions on Home, Fleet, Services, and Contact. Each route highlighted its own tab.
- Opened WhatsApp preview and Travel Concierge and checked the telephone link on all four routes. Ran the local journey regression with the 1440 × 900 matrix and intercepted enquiries.

## Fleet reference update

- Compared the Fleet hero in local Chrome at 1536 × 1024 and 390 × 844. Checked the six vehicle images, keyboard selection, the mobile layout for horizontal overflow, and the directions link.
- Verified that the Mercedes tile opens Contact when the catalogue has no Mercedes listing. The road illustration and vehicle images are representative.
- Ran the local journey verification script with the 1440 × 900 matrix and intercepted enquiries.

- The browser check verifies that the fade fully covers the Events-to-Opening swap and clears with the same canvas mounted.

## Kerala Fleet and vehicle selector (2026-12-24)

- [Compare all 11 vehicle views](qa/fleet/card-vehicles.jpg). This is a browser contact sheet for review. The live layout retains one vehicle card. Verified the restored Mini Coach wheels, sharper Grand Coach, isolated BharatBenz frames and soft light at the edge of the viewer.
- Checked the vehicle bounds near the corners of the tilt area on all 11 selections at 1440 × 960, 390 × 844 and 320 × 568 in Chrome. All 33 checks kept the image inside the viewer and the platform stationary.
- [Watch the local Fleet preview](qa/fleet/motion.webm). Two trails start on the arch and follow the road down to the foreground. The vehicles use separate image layers, perspective, headlight glows and shadows.
- On the local production Fleet route at 1440 × 900, Chrome averaged 60 animation frame callbacks per second over 4.2 seconds with the road active. The 95th percentile frame interval was 17 ms. This sample does not measure physical phone performance.
- In Chrome, pausing held the same canvas frame and resuming advanced it. Changing to reduced motion restored the complete still illustration. Blocking `empty-road.webp` also kept the still illustration, hid the pause control and left the Travellers link working.
- In touch-enabled Chrome at 390 × 844 with 2× scaling, tapping the Innova opened its card. Swiping left selected Urbania and swiping right returned to Innova. A vertical swipe over the vehicle scrolled the page and kept the selection. This was browser emulation on a computer.
- Increasing the passenger count from 17 to 18 selected Traveller 20. Browsing back to Traveller 17 preserved the count and offered a link to return to Traveller 20. The right arrow key then selected Mini Coach 26.
- Restored the single “Find your ride” card and vehicle list. The second reference guided the vehicle images only. See the [desktop hero](qa/fleet/hero-1536.jpg), [desktop card](qa/fleet/cards-1648.jpg), [phone hero](qa/fleet/hero-390.jpg) and [phone card](qa/fleet/cards-390.jpg).
- Chrome showed a single detail card without horizontal page overflow at 320 × 568, 360 × 800, 390 × 844, 768 × 1024, 1024 × 640, 1366 × 768, 1536 × 1024, 1648 × 916 and 1920 × 1080 with reduced motion.
- Verified the road links, category arrows, keyboard navigation, mobile selector, passenger matching for all 11 vehicles, invalid input and the multiple-vehicle prompt for 54 passengers. Each selection displayed the corresponding image and opened an enquiry for that vehicle. The WhatsApp preview contained the selected BharatBenz 45. Closed the forms without sending anything.
- Used the sample catalogue and [representative vehicle artwork](../assets/journey/source/fleet/manifest.json). No database changes.
- TypeScript and the production build passed. Vitest reported 55 passed and 38 skipped. The local Journey checks ran with the screenshot matrix disabled. During the card retest the homepage drag assertion failed on the first run. The remaining flows passed on a targeted retry that waited for the homepage slider to accept pointer input before dragging. The homepage and the shared test script are unchanged.

## Fleet page replacement (2026-12-24)

- Replaced the previous `/fleet` page components and `public/fleet/*` artwork with the supplied `fleet-page.zip` design (`FleetPageClient`, `fleet-page.module.css`, self-hosted `Cormorant Garamond`, `Great Vibes`, and `Mulish` via `next/font/google`, and `public/fleet/{hero,sedan,innova,traveller,urbania,coach,mercedes,logo}.{jpg,png}`). Trimmed/inpainted the clipped `"Tr"` hero label edge off `public/fleet/traveller.jpg` while preserving the full van frame.
- Connected vehicle inventory, specs (`seats`, `airConditioned`, `luggage`, `suitableFor`, `status`), and WhatsApp number to the existing catalogue provider (`useSiteState().catalog`) rather than hard-coding inventory, availability, or prices. Kept Next.js links (`/`, `/fleet`, `/services`, `/contact`), the official crisp `/brand/logo-full-800.png` lockup, keyboard arrow navigation, reduced-motion styling, and the shared `QuickContact` / Travel Concierge launcher.
- Verified in local headless Chrome against `next start` at `1440 × 900` and `390 × 844` (2× DPR, `prefers-reduced-motion: reduce`): all 4 fonts loaded, all images loaded cleanly, `0` console/page/log errors, and `0` horizontal overflow on desktop and mobile. Tested passenger count matching (`16` → `Best fit: 17-Seater Traveller` with 4 smaller vehicles dimmed, `60` → multi-coach prompt), next-arrow cycling (`26-Seater Traveller`), active `Fleet` nav pill, WhatsApp prefilled enquiry `href` (no external message sent), and reduced-motion disabling animations. Centered the selector bar (`max-width: 1100px`) and added bottom padding to clear the floating `QuickContact` stack.
- `npm run typecheck`, `npm test` (`55` passed, `38` DB-dependent skipped), and `npm run build` passed (`/fleet` static build: `5.77 kB`). Playwright was not installed locally for `scripts/verify-journey.cjs`.

## Mobile touch and rendering

- Used touch-enabled Chrome at 390 × 844 and 360 × 844 with a 2× device scale. Vertical swipes over the homepage vehicle continued to scroll without rotating it. Horizontal swipes rotated the vehicle. Checked vertical scrolling and horizontal swipes in Services, its photo controls, Fleet filters and the enquiry drawer, and Contact chat. No enquiries were sent.
- The mobile Home opening and Events frames, Services, Contact, and Admin sign-in screenshots matched before and after. A settled Fleet screenshot at 390 pixels also matched when isolating the catalogue from the floating shortcut stack.
- In the 390-pixel Events sample, WebGL submitted 1,588 visible-tile grass instances per measured frame, down from 3,187. Initial Fleet vehicle art transferred 626,118 bytes, down from 807,858 bytes in the mobile preview.
- The production build and unit tests passed. The local browser used software WebGL, so hardware-accelerated frame rates on physical phones were outside this test setup.

## Travel Concierge

- In Chrome at 1440 × 900 and 390 × 844, opened the restored concierge from Home, Fleet, Services, and Contact. Checked catalogue replies, the Fleet link, and Escape dismissal.
- Checked that chat replies leave the homepage scroll position in place. Verified that Prepare Enquiry opens the existing enquiry drawer, and that Admin sign-in has no concierge launcher. No enquiries were submitted.

## Rendering and loading optimization

- Compared reduced-motion Chrome screenshots before and after at 1440 × 900 and 390 × 844. The captures matched pixel for pixel on Home, Fleet, Services, Contact, and Admin sign-in.
- Fleet artwork transferred about 30% fewer bytes in the local browser. Each converted image decodes to the original RGBA pixels. The largest homepage model finished transferring in about 55 ms from the local precompressed response and about 330 ms from the original response with on-demand gzip. The decoded model bytes matched.
- The browser uses the same homepage timeline and service gallery spring settings. Scroll handling now reuses measurements between layout changes. The homepage requests reception assets together and updates foliage buffers only where the visible instances have changed.

- The isolated production build passed. Checked navigation and enquiry controls at 1440, 390, and 360 pixels wide. Checked the Services carousel and photo controls and the Fleet filters on desktop and mobile. The journey script passed with the screenshot matrix disabled, including scroll, drag, reduced-motion, and WebGL fallback checks.
- This environment renders WebGL through SwiftShader. The full 3D scene still drops frames under software rendering. Hardware-accelerated frame rates and database-backed Admin workflows were outside the local test setup.

## Shared site navigation

- The navbar kept Home selected throughout the 3D journey, including the scroll loop, at 1440 × 900 and 390 × 844. Fleet and Services became selected on their own pages.
- Checked Home, Fleet, Services, Contact, and direct access to Admin sign-in in local Chrome at 1440 × 900, 390 × 844, and 360 × 800. The cream pill navbar contains Home, Fleet, Services, and Contact. The Contact link opens the full contact page across the site.
- Checked Fleet’s preselected vehicle enquiry, the Services enquiry panel, and a successful Contact submission using an intercepted API response. Checked the Call, WhatsApp, Email, and Get directions links on Contact. Verified that removed routes return HTTP 404, the sitemap lists Home, Fleet, Services, and Contact, and that the driver portal redirects signed-out users to Admin sign-in.
- Ran `scripts/verify-journey.cjs` with the screenshot matrix disabled. The interaction and fallback checks passed. The script intercepted enquiry submissions.

## Vehicle booking page

- Checked Home’s Book Now link and Fleet’s Book Now link in local Chrome. Fleet carried the selected vehicle into the booking page. Catalogue photos loaded for the eligible vehicles, including the BharatBenz Glider.
- Inspected the scenic header, progress indicator, form, vehicle cards, and review at 1440 × 1000 and 390 × 844. Checked the review for horizontal overflow at 320 × 568.
- Exercised keyboard selection, step heading focus, missing fields, an invalid return date and mobile number, back navigation, and the vehicle recommendation option for a group larger than the catalogue’s vehicles.
- Intercepted estimate and enquiry requests. Verified the indicative price breakdown, quote-on-request fallback, retry with the original idempotency key, and printable acknowledgement with the request reference. Checked the prefilled WhatsApp preview and phone link. No production enquiries, messages, or calls were sent.
- The Journey interaction and fallback checks passed. TypeScript passed, and Vitest reported 55 tests passed and 38 database-dependent tests skipped.

### Booking viewport fit

- In local Chrome, checked the booking stages at 1440 × 900 and 1280 × 720, the trip and review layouts at 390 × 844, and the complete flow through review at 320 × 568. For the tested entries, the document stayed at scroll position zero, the form content fit within its panel, and the main action and support links stayed in view.
- Browsed all catalogue pages in the vehicle picker, confirmed that a Fleet selection survived paging and back navigation, and used all three review sections on the short mobile layout.
- Checked the price breakdown, quote-on-request result, acknowledgement, and print action with intercepted requests. TypeScript, unit tests, and the Journey interaction and fallback checks passed.
