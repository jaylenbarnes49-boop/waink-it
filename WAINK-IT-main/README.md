# WAINK IT

Unofficial fan-made camera scanner for vehicles and landmarks. Not affiliated with Rockstar Games or Take-Two Interactive.

## Put it online (free)

1. Create a **public** GitHub repository, for example `waink-it`.
2. Upload all of these files to the top level of the repository (**Add file > Upload files**).
3. Go to **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`, and **Save**.
4. After a minute or two the page shows your address: `https://YOUR-NAME.github.io/waink-it/`.

## Install on iPhone

1. Open the address in **Safari**.
2. Tap **Share**, then **Add to Home Screen** (leave "Open as Web App" on if shown).
3. Open WAINK IT from the new icon and allow the camera.

## Real recognition (optional, free tier)

The app starts in **Demo Mode** with sample results.

1. Create a key at https://aistudio.google.com/apikey (Google requires you to be 18 or older). Do not enable billing if you want it to stay free.
2. Open the **installed** app, go to **Settings**, paste the key and tap **Save**. The installed app keeps its data separately from Safari.

Never put your key in these files. The repository is public.

Free-tier limits and model names are set by Google and change. The app tries the faster Flash-Lite models first, then Flash; you can force one in Settings. Google may use free-tier images to improve its products.

## Run locally

No build step and no dependencies.

    python3 -m http.server 8000

Open http://localhost:8000. The camera needs `localhost` or HTTPS.

## Permissions

- Camera: for the viewfinder. Frames are sent out only when you scan with a key added.
- Location: off by default, used only for Places, rounded to about 1 km.

## Differences from SPEC.md

- A web app (PWA) instead of React Native/Expo, so it can be hosted on GitHub Pages and installed without an Apple developer account. There are no native iOS or Android builds.
- It is a home screen app icon, not an iOS widget.
- No live "subject detected" tracking. The frame locks when a scan succeeds.
- No haptics on iPhone, and no deep link to system settings (web limitations).
- No estimated value: there is no suitable free licensed source.

## Files

`index.html` and `styles.css` (interface), `app.js` (screens), `recognition.js` (providers), `store.js` (storage), `sw.js` (offline).
