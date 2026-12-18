# tensaiasobi
give your kids something to do 

A modern, lightning-fast static web app designed for young children (ages 3-8). This project provides quick, educational, and fun mini-games perfect for short bursts of playtime, like waiting at a restaurant. 

**Live site:** [https://asobi.anoff.io](https://asobi.anoff.io) (GitHub Pages, current). Intended host: [https://tensai.anoff.app](https://tensai.anoff.app) once Cloudflare Pages is connected.

## 🎯 Project Goals
- **Instant Load & Performance:** Powered by Vite and React for snappy state transitions and rendering.
- **Progress Tracking:** Saves game settings and the child's streaks/milestones locally on the device using `localStorage`.
- **Kid-Friendly UX:** Mobile-first, massive tap targets, intuitive interactions, and strictly positive feedback loops (no "Game Over" screens).
- **Restaurant-Safe:** Muted by default. Relies on visual feedback (confetti, screen flashes, emojis) instead of sound effects.

## 🛠️ Tech Stack
- **Bundler & Tooling:** Vite (Fast, optimized production builds)
- **Frontend Framework:** React 18+ (Component-based architecture for game states)
- **Styling:** Tailwind CSS (For rapid, responsive layout development and heavy interactive feedback)
- **State Persistence:** Web Storage API (`localStorage`)
- **Hosting:** GitHub Pages (current live site) and Cloudflare Pages (native Git connection)

## 🕹️ The Games

The home screen sorts games into four colour-coded shelves. The 🧸 Preschool / 🎒 School switch hides games that don't fit the age, sets the starting level, and locks the level that doesn't fit. See [docs/game-review.md](docs/game-review.md) for the reasoning and ideas for new games.

**🔢 Numbers** (butter)
- **Math Pop 🎈**: add and subtract on a notebook sheet. Easy has fruit pictures and works within 5, medium within 10, hard within 20.
- **Croc Compare 🐊**: the crocodile eats the bigger side. Fruit groups, then numbers, then <, =, > on hard.
- **Number Train 🚂**: count the passengers, then tap the right station. *(preschool)*
- **Dice Flash 🎲**: a blank white card (the die) is tossed and lands, the dot pattern flashes while everything holds still, then it hides; tap how many you saw. Die faces up to 3, then up to 6, then up to 10 scattered dots with a shorter flash.
- **Fair Share Picnic 🧺**: share snacks equally (early division).
- **Balance ⚖️**: level the seesaw. Weights show dots on easy and medium. *(school)*

**🔤 Language** (coral)
- **Letter Pairs 🔠**: letter shapes only. Upper → lower case, then lower → upper case, then upper → lower case among look-alikes (b/d/p/q, m/n, u/n, i/l). Japanese: hiragana → katakana, katakana → hiragana, hiragana → romaji.
- **Letters ✏️**: trace letters (Latin, Hiragana, Katakana, Hangul).
- **Syllable Drum 🥁**: drum once per syllable (Gi-raf-fe = 3). Japanese counts morae.
- **First Sound 🍎**: find the starting letter. Hard fills the missing letter anywhere in the word (M_USE). *(school)*
- **Word Chain 🔗**: shiritori, matching the last letter to the next word's first letter. Easy and medium show the words. *(school)*

**🧠 Logic** (leaf)
- **Odd One 🧐**: pick the one that doesn't belong.
- **Pattern Train 🚃**: what wagon comes next? AB, then AAB/ABC, then a gap in the middle on hard.
- **Simon Lights 🐵**: four animals light up one at a time, then tap them back in order. Each repeat adds a step: 2 to 4 slowly on easy, 3 to 6 on medium, 4 to 8 fast on hard. A miss replays the sequence (easy/medium, with a hint after two misses on a step) or starts a new one (hard).
- **Sink or Float 🛁**: predict whether an object sinks or floats, then watch it drop. Easy has 2 obvious objects one at a time, medium 3-4 in any order, hard 4-5 with surprises, predicted all before the drops. The result is shown with icons only, after the splash: 🌊 or ⬇️ for what happened, ✅ or 💡 for the guess.
- **Match 🐯**: memory pairs.
- **Shadow 🔦**: identify a silhouette with a flashlight. *(preschool)*
- **Pearl Finder 🤿**: sort pearls into matching clams. *(preschool)*
- **Magic Puzzle 🧩**: interlocking SVG jigsaw. Opens on a picture gallery. Easy is 2×2, medium 3×3, hard 5×5 (hard also hides the picture hints in the empty slots). Every level is open for both age groups; the age switch only picks the starting level (easy for preschool, medium for school). The play view has one compact top bar (Back, level picker, Show Picture, Reset) and no title or helper caption. On phones the board fills the width above a sideways-scrolling piece tray; from tablet width up the board sits beside a vertical 2–3 column tray. The 16 pictures are 1024×1024 WebP illustrations in public/puzzles/.
- **Tower Sort 🗼**: stack matching emojis. *(school)*

**📒 Sticker Book**: every finished round earns the next drawn sticker on that game's shelf (12 per shelf, plus character moods and a scene set), at most 5 a day. Stars buy accessories (hats, bows, glasses…) to drag onto any sticker.

**🎲 Just for fun** (chalk / pebble / coal). These unlock after a learn-first star goal.
- **Doodle Pad 🎨**, **Trace ⭐** *(preschool)*, **Mazes 🗺️**, **Emoji Match ⚡** (Time Attack or 2-player duel), **City Dispatch 🚒**
- **Coupons 🎟️**: parent-approved real-world rewards.
- **Animal Genie 🧞**: think of an animal, the genie asks yes/no questions and guesses it. On easy and medium the animals that no longer fit fade out.


## 🚀 Local Development

1. **Clone the repository:**
   ```bash
   git clone [https://github.com/anoff/tensaiasobi.git](https://github.com/anoff/tensaiasobi.git)
   cd tensaiasobi

```
 2. **Install dependencies:**
   ```bash
   npm install
   
   ```
 3. **Run the development server:**
   ```bash
   npm run dev
   
   ```
 4. **Build for production:**
   ```bash
   npm run build
   npm run preview
   ```

   `vite.config.ts` uses `base: process.env.VITE_BASE_PATH || './'`. Leave `VITE_BASE_PATH` unset (or set it to `/`) for a root-safe build, which is what Cloudflare Pages needs. GitHub Pages production sets `VITE_BASE_PATH=/`. PR previews set `VITE_BASE_PATH=/pr-preview/pr-N/`. The Capacitor iOS build (`npm run build:ios`) leaves it unset and disables the service worker.

## Cloudflare Pages (native Git) setup

This repo has no Pages Functions and no `wrangler.toml`. Do not add one: in a git-connected Pages project the Wrangler file locks dashboard build fields.

GitHub Pages stays the live deploy until the Cloudflare site is confirmed live. That is a team default, and Andreas can override it.

In the Cloudflare dashboard:

1. Pages → Create → Connect to Git → `anoff/tensaiasobi`.
2. Project name: `tensaiasobi`.
3. Production branch: `master`.
4. Framework preset: Vite.
5. Build command: `npm run build`.
6. Output directory: `dist`.
7. Environment variables (Production and Preview): `NODE_VERSION=22`. Vite 8 needs `^20.19.0 || >=22.12.0`. GitHub Actions web builds use Node 20; the iOS workflow uses 22. The current Pages v3 build image already defaults to Node 22, but set it so an older image still builds. Do not set `VITE_BASE_PATH` (the default `./` base is root-safe). Do not add `CLOUDFLARE_*` secrets; this setup does not use wrangler-action.
8. Custom domain: `tensai.anoff.app`, with a DNS CNAME for `tensai` pointing at `tensaiasobi.pages.dev`.

The PWA manifest `scope` and `start_url` follow Vite `base` (not a hardcoded host), so a root build is root-safe and PR previews keep working under `/pr-preview/pr-N/`.

GitHub Pages keeps using `asobi.anoff.io` (`cname: asobi.anoff.io` in `.github/workflows/deploy.yml`). PR preview comments stay on that host, because that is where `/pr-preview/pr-N/` is published. Do not point the GitHub Pages CNAME at `tensai.anoff.app`.

## 📱 iOS App
The same app ships as a native iPhone/iPad app via Capacitor (`ios/`). With a Mac and a free Apple ID:
```bash
npm run ios:doctor   # check Xcode, find your signing team
npm run ios:device   # build, sign and install on your iPhone
```
See [AppStore.md](AppStore.md) for setup, keeping the 7-day free signing fresh automatically, sideloading the CI build, and the App Store path.

## Browser Back and swipe-back

The app plants a history guard under the hash router so browser Back and Android swipe-back stay inside the app instead of leaving the site. In-app navigation is unchanged: game links (`#/maze`), the Parents' guide (`#/guide`), the in-game and guide Back buttons, menus, the parent gate, and the PWA update bar. `overscroll-behavior: none` on `html` and `body` reduces pull-to-refresh and overscroll; vertical scrolling on the home screen and the Parents' guide still works. iOS edge-swipe is an OS gesture, so the history guard is the backstop if the swipe still goes through.

## 🤝 Contributing
Feel free to fork this project and add your own mini-games using React components. Just keep the dependencies light and the UI chunky!
