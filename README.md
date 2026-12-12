# Huikau · Gone fishin’

[**Cast a line**](https://huikau.com/) · [Explore Ula’s reef](https://huikau.com/#reef) · [Check Honolulu conditions](https://huikau.com/#conditions)

[![Captain Ula fishing below sunlit clouds and palm-lined green ridges in Honolulu](docs/honolulu.webp)](https://huikau.com/?date=2027-05-04&t=12:00)

The sun follows Honolulu time. A shadow circles your bait. When the float goes under, reel in to discover what’s on the line.

**First cast?** Tap the float or choose **Cast your line**. For a higher arc, pull the float left and release. Reel in when the ring turns gold, or select **No timer for bites** to take your time.

## A reef that remembers your catches

The field guide keeps your discoveries in this browser. Scroll below the waterline to see your catches join the resident fish. Hover over a species name or focus it with the keyboard to light up its school. Select it to open the guide.

[![Schools of mahimahi, uhu and kala swimming between coral gardens, with a heʻe on the seabed](docs/reef.webp)](https://huikau.com/#reef)

## Pick a day in Hawaiʻi

[![Sailing canoes cross the bay under peach-colored clouds on King Kamehameha Day](docs/sunset.webp)](https://huikau.com/?date=2027-06-11&t=18:38)

These links open the live site at a specific Honolulu date and time. Open [Huikau](https://huikau.com/) without a date to return to today.

| Visit | Watch for |
| --- | --- |
| [Lei Day · May 1](https://huikau.com/?date=2027-05-01&t=15:10) | Blossoms drifting across the bay |
| [Memorial Day · May 31, 2027](https://huikau.com/?date=2027-05-31&t=19:20) | Candlelit lanterns on the water |
| [King Kamehameha Day · June 11](https://huikau.com/?date=2027-06-11&t=18:38) | Sailing canoes at sunset |
| [Christmas · December 25](https://huikau.com/?date=2027-12-25&t=20:45) | Lights on the canopy and along the shore |
| [New Year’s Eve · December 31](https://huikau.com/?date=2027-12-31&t=23:59) | Fireworks over the ridge |

## Run locally

GitHub Pages serves the static files directly. From the repository root, start a local server with Python 3.

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [localhost:8765](http://127.0.0.1:8765/). The site needs no build step. Node.js and Playwright are used for development checks.

### Test and preview

```sh
npm ci
npx playwright install chromium
npm test
```

If you already have Chromium, set `CHROME_PATH` to its executable and skip the browser download. Browser tests use recorded weather, tide and surf data.

| Command | Purpose |
| --- | --- |
| `npm run test:unit` | Check game rules, sky calculations and data handling |
| `npm run test:e2e` | Exercise the site in Chromium |
| `npm run shots -- --label night --only t-2200` | Capture the night scene in `shots/night/` |
| `npm run budget` | Compare page resources with the size targets |

### Find your way around

- [Scene](js/scene/) and [sky](js/sky/) draw the boat, lagoon, reef and changing light.
- [Game](js/game/) handles casting, catches and the field guide.
- [Seasonal effects](js/ui/seasons.js) follow the Honolulu calendar.
- [Service worker](sw.js) caches the site for offline visits. Update its asset list when files change and bump the cache version for a release.
