# Huikau

A static, interactive visit to Honolulu with Captain Ula. The site runs from this directory on GitHub Pages and needs no build step.

## Run locally

```sh
python3 -m http.server 8765 --bind 127.0.0.1
```

Open [the local site](http://127.0.0.1:8765/). Cast with the main button or tap the hanging float. Pull the float left and release to send it higher. Reel in when the ring turns gold, or turn on **No timer for bites**. Catches and the timer preference are saved in the current browser.

## Run checks

```sh
npm ci
npm test
```

Browser tests use Playwright Chromium or an installed Chromium. Set `CHROME_PATH` if Chromium is in a custom location. The weather, tides, and surf tests use recorded fixtures.
