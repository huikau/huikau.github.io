# Huikau • A day on the water

## What to keep

The best part of the previous version was how much you could learn just by lingering. The clock knew Honolulu time, the moon had the right phase, Ula reacted to a missed bite, and a catch became a page in your field guide. The desktop split layout gave most of that landscape the space of a small postcard. On a phone, the controls competed with Ula for the same few inches.

## The first minute

1. **Arrive in Honolulu.** Open on the actual local hour. Let the horizon run to both edges. A cream and mango title sits in the darker left side of the sky. The original Ula and her boat ride in front of the skyline, with their reflection broken into strips by the water.
2. **Change the light.** Try Sunset, then Starlight. The clouds turn from warm ochre to violet, hotel lights appear and flecks of blue light replace the daytime sparkle. Dawn and sunset follow the date. Starlight goes to 10 pm HST. Live returns to the current clock. The preview changes the light, not the weather observations.
3. **Stay a while.** Turn on ocean sound, then choose the four corners for Scenic view. Move across the water to leave ripples. Escape or the same button brings the controls back. Fishing time continues in this view.
4. **Cast and dive.** Cast from the float or the button. Keep the generous no-timer option. Scroll into a paper field guide and the deeper, cooler reef. Tomorrow's light, lunar phase, conditions, seasonal visitors and unfinished collection are the reasons to come back.

## How the art works

The composition borrows from illustrated Hawaiian travel posters. The skyline is an imagined view of the coast. Its ridges and buildings are stylized. The perspective comes from compressed wave spacing near the horizon, overlapping shore silhouettes and reflected light.

- The cloud canvas uses seeded contours so dragging time recolors the same clouds. It repaints on a palette, size or weather change.
- The SVG shore uses the existing daylight signal. The postcard renderer reads the new view box and gradient colors.
- The lagoon draws into the existing glints canvas. It samples the actual sun, moon and boat positions. Pixel density and animation rate are capped. Reduced motion keeps a still frame.
- Ula uses a WebGL 2 relief mesh with 21,168 triangles. The original art supplies the texture. Shallow depth, changing highlights, wind and rod flex give the crew and boat movement from a fixed viewpoint. The line follows the projected tip. Reduced motion or missing WebGL keeps the original SVG rig. There is no new dependency, build step, server function or model download.
- The page retains its offline cache, separate 404 scene, catches and local preferences. The original character image stays unchanged.

## Review before publishing

Run npm ci and npm test with Chromium available. Run npm run budget separately. The current styles total 112.6 KiB uncompressed against the 90 KiB target. Scripts total 307.3 KiB against 260 KiB. Keep the budget visible during review.

Check the following on the review branch before merging into master.

- Compare 320, 390, 768 and 1440 pixel layouts. Check the bobber against the clock, the logo against the navigation, and contrast at noon.
- Try the three time shortcuts and the slider. Verify Live, keyboard focus, Scenic view and Escape.
- Land a catch, open its entry, export a postcard and revisit offline. Check the reef and audio on a real phone.
- Check reduced motion, rain and a winter evening. Assess frame pacing while scrubbing time on a low-power device.

## A cast from the boat

The stitched Fat Boy Fishing Club patch sits beneath the headline. It links directly to the club and remains within reach on phones. Scenic view hides it with the other controls.

The float hangs from the tip. A tap or keyboard press casts it. Pulling left and releasing adds height. The line follows the eyelet as the float spins through the air. At splashdown, the surface hides the submerged part of the float. A shadow circles beneath the ripples. Two tugs pull the stem down while the tap target stays still. Reel on gold to see the actual catch break the surface. Sound adds a spool hiss, water impact and two bubble notes.

Watch for the forked tail of the ʻiwa as it banks over the coast. In whale season, surfacing, spray and the final fluke are one sighting. At night, click a meteor or press W to make a wish. The former seasonal light poles and their cables are gone. The skyline keeps its own illuminated windows.

## Boat finish

Keep the original 740 × 493 illustration as the texture. Separate fittings add parallax to the motor vents, cleat and bow lamp. The hull shader shades the underside of the rail and catches shifting water light. The surface follows the pitching hull, with separate foam crests, a soft contact shadow and broken reflections. After sunset the courtesy light and blue stern lighting spill onto the water.

## Holidays and the living reef

Keep the club patch readable against any sky with a deep teal field and stitched gold edge. Hang December lights directly from the canopy so they follow the hull. Light the coast with small points in the tree line. On December 31 and January 1 in Hawaiʻi, stagger fireworks over the ridge and reflect their colours in the water. Preview with `?season=winter&t=21:00` and `?season=newyear&t=21:00`. October lights and the Friday lei retain their own calendars.

Frame a sandy channel with coral fans, plate corals and tube sponges. Paint that layer at viewport size on resize. Give resident fish separate swimming lanes, fin beats and perspective turns. The field guide counts only catches. Residents use the reef’s visibility and motion controls so a still scene also works with reduced motion.

## Following a catch

Carry the same species markings and reflected light from the catch card into the guide and reef. Animate each tail and side fin at its own joint. Narrow the visible flank through a turn and stagger the school at entry. Reduce resident density as the collection grows. Hovering or focusing a species label illuminates its school. Selecting it opens the guide. Keep the silhouettes flat until a species is discovered.

## A year with Ula

Use the Honolulu date at page load. Try each scene locally by adding the query to the preview URL. The holiday lei takes precedence over Friday flowers while the Friday badge remains available.

| Occasion | Preview | Scene |
| --- | --- | --- |
| Lei Day | `?date=2027-05-01&t=15:10` | Blossoms carried by the wind |
| Memorial Day, last Monday in May | `?date=2027-05-31&t=19:20` | Floating lanterns and reflected candlelight |
| King Kamehameha Day | `?date=2027-06-11&t=16:30` | A procession of sailing canoes |
| Independence Day | `?date=2027-07-04&t=21:00` | Red, white and blue fireworks |
| Halloween | `?date=2027-10-31&t=18:50` | Pumpkin float, purple and orange lights |
| Christmas | `?date=2027-12-25&t=20:45` | Harbor and canopy lights |
| December 26–30 | `?date=2027-12-28&t=18:30` | Six gold stars on the canopy |
| New Year | `?date=2027-12-31&t=23:59` | Multicolor fireworks through January 1 |

The two captioned video previews are separate from the deployed static assets. Their musical score plays only in the videos.
