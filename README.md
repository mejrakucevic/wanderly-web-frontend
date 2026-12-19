# Wanderly web (frontend)

The website for Wanderly: plan trips, split costs with friends and keep a travel diary. It looks like the Wanderly mobile app: the same purple colors (always the app's dark theme), cards and screens. It talks to the **Wanderly web backend** (`wanderly-backend`, Node + MongoDB).

React 19, Vite and TypeScript, with no UI library.

## Start

You need the backend running on `http://localhost:3001` (see its README).

```bash
npm install
npm run dev        # http://localhost:5173
```

In development, Vite forwards every `/api` request to `http://localhost:3001`, so the browser sees one origin.

| Script | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Type check and production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | Type check only |
| `npm run lint` | ESLint, including the React hooks rules |
| `npm test` | Unit tests (Vitest) for the logic in `src/lib` |

### Production

Copy `.env.example` to `.env` and set `VITE_API_URL` to the backend's address, e.g. `https://api.wanderly.example`. Add the site's address to the backend's `CORS_ORIGINS`.

The site is a single-page app, so the host must serve `index.html` for every path (`/trips/...`, `/invite/...`, `/share/...`).

## Light and dark

The site follows the computer's setting by default. **Profile → Appearance** switches between **Dark**, **Light** and **System**; the choice is saved in this browser (`localStorage` `wanderly.theme`). A small script in `index.html` applies it before the first paint, so there is no flash. Colors are CSS variables in `src/styles.css`: `:root` holds the dark palette and `html[data-theme="light"]` the light one; the story and the passport book stay dark in both. The maps re-read their colors when the theme changes.

## Page look

The whole site uses few boxes. `<Card>` is a **panel**: a section on the page with a thin line above it, no box; `<Card boxed>` keeps the rounded surface where one helps (a hint, the passport map). Trips are pictures with the text below, diary entries and people are rows, feed posts and capsules are separated by lines, and the profile's numbers stand on their own.

The trip page also uses few boxes: dates and budget are one line with icons, the budget is a thin bar, **Relive this trip** and **Plan with AI** are plain rows, the tabs are underlined with a sliding line, and plan items are rows without cards (empty sections just offer "+ Add …"). Motion is calm: the cover photo settles in, the budget bar fills, items fade in one after another, rows highlight on hover; all of it is off with "reduce motion". In the light theme the street map is shown in its own colors.

## Navigation

The main sections are **Map · Passport · Explore · Trips · Friends**, the same as in the app. On phones they are in a floating bar at the bottom; on wide screens they are in the top bar. A highlight slides to the selected one. The round avatar at the top left opens a small menu: your name and email, **Profile** and **Sign out**.

Motion is calm and short: panels fade up in about 220 ms, and list cards appear one after another (60 ms apart). With the system setting "reduce motion", nothing moves.

## Pages

| Path | Page |
| --- | --- |
| `/sign-in` | Log in or create an account |
| `/map` | Home after signing in: a world map of my countries with a legend ("N visited · N want to go"). Click a country, or search for it, to open its panel (below) |
| `/passport` | My travel passport (below): data page, world map, totals, stamps, my countries and continents, and Share |
| `/explore` | Explore: country search, a numbered carousel of 8 featured destinations, theme filters (Nature, Adventure, Beach, Culture, City break) that show a 2-column grid, your wishlist countries, and "Coming up in your wishlist" holidays |
| `/explore/countries/:code` | A country: large photo with the title, fact tiles (Capital, Population, Languages, Currency), weather with local time, Want to go / Show on map, About with "Read more on Wikipedia", public holidays, "Plan a trip to …" |
| `/explore/places/:title?country=JP` | A featured place: photo, weather, text, "Plan a trip", "Explore {country}" |
| `/trips` | My trips: search, Upcoming / Past / All, plan a new trip. The second segment, `/trips?view=diary`, is the diary |
| `/friends` | **Feed**: diary entries other travelers posted, newest first, with photos ("Show older posts" loads more). **People** (`?view=people`): find people who have posted, by name or @username |
| `/people/:id` | Someone's public profile: photo, name, @username, bio and their posts |
| `/trips/:id` | A trip: cover photo (the owner can add or change it), dates, budget bar, and five tabs (below) |
| `/trips/:id/ai` | AI assistant for a trip: **Plan my trip** (owner and editors) and **Ask** (`?mode=ask`, everyone in the trip) |
| `/trips/:id/capsules` | A trip's time capsules: seal a message for later, add yours, break the seal on the day |
| `/trips/:id/story` | "Relive this trip": the trip as full-screen pages, ending with a picture to share or download |
| `/diary/:id` | One diary entry: photo gallery, text, and its place on a map (`/diary` opens the Diary segment of Trips) |
| `/profile` | Account, profile photo, stats, change password, download my data, delete account |
| `/invite/:token` | Join a trip from an invite link |
| `/share/:token` | Public, read-only trip page (no sign-in) |

The trip tabs:

- **Plan:**
  - Stays, transport, activities, food and other. Each section has the same icons as the app.
  - Each item can have a place, found with a search-as-you-type field.
  - Items with a place are shown on a map above the plan. Clicking a pin shows what it is and highlights its row.
- **Spent:**
  - Spending in any currency, converted into the trip currency with the day's rate. You can also type your own rate.
  - Who paid, and how the cost is split: equally, by amounts or by percent.
  - Balances, the suggested paybacks, and "Mark as paid".
- **Lists:** packing and to-do lists.
  - Start from templates (Essentials, Beach, City break, Winter and ski, Hiking and camping, Business trip, Before you go), which can be combined.
  - Tick items off, add items, hide ticked items, or untick everything to pack for the way home.
  - A shared list is for the whole trip. Click an item to change it or assign it to someone; a viewer can tick off items assigned to them.
  - A personal list ("Only me") is visible only to you.
- **Diary:** your entries for the trip, and entries other members shared with the trip.
- **People:**
  - Everyone can see the members, and members can leave.
  - The owner can also:
    - change roles (can edit / can view);
    - create invite links (one person, or a group link);
    - create public links that show the plan and/or diary entries marked "Public".

What you see depends on your role. Viewers get read-only forms, and only the owner can edit or delete the trip.

## How it works

- **Sign-in:**
  - The backend returns a JWT, which is kept in `localStorage`.
  - A `401` from the API signs you out.
  - Sign out also revokes the token on the server.
  - Changing your password returns a new token and signs out your other devices.
- **Code:**

  | Folder | Contents |
  | --- | --- |
  | `src/lib/` | API client (`api.ts`), auth context, the `useApi` hook, types, and date/money helpers (the same rules as the app) |
  | `src/components/` | UI parts: Screen, Card, buttons, chips, segmented control, form sheet, trip cover, and the forms |
  | `src/pages/` | One file per page; the trip tabs are in `pages/trip/` |
- **Styles:** `src/styles.css` uses the app's palette as CSS variables, with light and dark mode following the system setting.
- **Map:**
  - The map uses [Leaflet](https://leafletjs.com) with OpenStreetMap tiles.
  - The public OSM tile servers are meant for light use, so a public site should use a tile provider. Set it with `VITE_MAP_TILES` and `VITE_MAP_ATTRIBUTION` (see `.env.example`).
  - Place search goes through the backend (`/api/places/search`), which caches results.
  - **Enter** searches right away. When the live search (Photon) is down, the field says "Press Enter to search", and Enter uses the backend's backup search (Nominatim), which may not be used while typing. The city search in the country panel works the same way.
- **Icons** are [Material Symbols Rounded](https://fonts.google.com/icons), the same names the app uses on the web. Only the icons the site needs are loaded: when you use a new icon, add its name to the sorted `icon_names` list in `index.html`.

### Profile photo

On the profile page you can add, change or remove a photo (JPEG, PNG or WebP, at most 5 MB). The browser crops it to a centred square (at most 512 px, as JPEG, which also drops the photo's EXIF data) and uploads it to your private folder (`POST /api/storage/avatars`). Then it is set with `PATCH /api/profile`, and the server deletes the old file. The photo appears in the top-left avatar and on the passport data page. The API sends it as a short-lived signed link, `avatar_url`.

### Smaller changes from the app (`fc5f4e1`, `e39311f`)

- **Plan items:** the name is optional. Left empty, it becomes the chosen icon ("Train"), else the place, else the section ("Transport"); the icon is optional too (click it again to clear it).
- **Lists tab:** "Add an item" first, with the Essentials checklist right below it. The list is saved on the first tick or added item (shared for the owner and editors, private for viewers). Items are grouped Documents, Clothes, Toiletries, Health, Electronics, Gear, Other, To do; each list shows "X of Y packed" with a progress bar and "All packed. Have a great trip! ✈️". The ⋯ menu has "Add ready-made items…", "Untick everything", "Start a private list" and "Delete list"; ✎ on an item changes or removes it.
- **People tab:** one **Invite friends** button (a group link for 7 days: "They can plan with me" / "They can only look", then Web Share or copy). The owner clicks a person to change their role or remove them. Open invite links and public links are under **More sharing options**.
- **Feed:** Friends → Feed starts with "Share a moment from your travels" and a **Post** button (also ✎ in the top bar), which opens the diary form as a post and returns to the feed. The diary form's **Who can see it** lists Wanderly feed / My trip / Share links / Only me, each explained. Your own entries have **Post to the Wanderly feed**.
- **Diary photos:** if photos fail after the entry was saved, the form closes and a message says so (saving again could make a second entry).
- **Trip covers:** no "Photo: Wikipedia" caption.
- **Calm animations:** buttons and cards press in slightly, segmented controls slide, trip tabs fade, list items fade in and out. All are off with "reduce motion".

### Trip story ("Relive this trip")

Ported from the app (`69a1cfb`), using only data the site already has. Once a trip has started, its page shows **Relive this trip** (when it is over) or **Your story so far**.

- **Pages:** cover (the trip photo or default cover, "THE STORY OF", title, place and dates) → **route** (only with 2+ places: the places of plan items and diary entries in date and time order, the same place within 50 m counted once, drawn as an SVG line over time, with the straight-line km "from X to Y") → **the trip in numbers** (days, places, plans done, memories, counting up) → up to **5 diary entries** (those with photos first, then by date; the photo as background) → the **passport stamp** of the country most places are in → a **share card**.
- **Only what has happened:** plans and entries after today are left out.
- **Moving through:** click or tap (the left 28% goes back), swipe, or the arrow keys; Escape or ✕ closes. Progress bars at the top.
- **Share card:** cover, route, title, place, dates and two numbers plus km; never diary text, costs or other people's names. **Download picture** saves it as a 1080 × 1728 PNG drawn on a canvas; **Share picture** (Web Share) appears where the browser can share files.
- The logic is in `src/lib/story.ts`, tested in `story.test.ts` (ported from the app's tests). Motion is off with "reduce motion".

### Time capsules

Ported from the app (`69a1cfb`). The trip's Diary tab has a **Time capsules** card ("Seal a message for your future selves", "2 sealed, waiting for their day" or "1 open and ready to read"), which opens `/trips/:id/capsules`.

- **Sealed** capsules show a lock, the countdown and date ("Opens in 12 months · Dec 12, 2027"), who added something, and **Add my message** if you haven't yet. Nobody can read them before the day, not even the author: the API never sends sealed messages or photos.
- **Open** capsules show a glowing seal and **Break the seal**, which reveals the messages one after another.
- **The form** has the message ("What made you laugh today? What do you hope is different by then?"), a photo, an optional name (default "To our future selves") and the opening day: In 6 months / In a year / Trip anniversary (only while still ahead) / In 5 years, or any day from tomorrow up to 10 years.
- **⋯ menu:** "Take my message out" (while sealed) and "Delete capsule" (whoever started it, or the trip owner).
- Animations are off with "reduce motion".

### AI trip planner and assistant

Ported from the app (`97f64f3`). The Plan tab ends with **Plan with AI** (viewers: **Ask the AI**), which opens `/trips/:id/ai`.

- **Plan my trip:** optional wishes ("Museums, cheap food, a day trip to the coast…"), then **Suggest a plan**. Every suggestion starts selected; click to (un)select, then **Add N to plan**, which saves them through the normal plan endpoint. Editors and the owner land here.
- **Ask:** a chat about the trip with starter questions. Editors and the owner also get proposals, added one at a time. The conversation stays in this browser tab (`sessionStorage`, the last 20 messages); the server stores nothing. **New chat** clears it.
- **Waiting:** the site waits up to 90 seconds and shows "Planning your trip… 12 s" (after 15 s: "This can take up to a minute.").
- The page always shows: "Uses Google Gemini. Your trip details (destination, dates, budget, plan) are sent to Google, never your email or friends’ names. AI can be wrong: check prices and opening hours."
- Needs `GEMINI_API_KEY` on the backend; without it the page shows the backend's message.

### Friends and private profiles

- **Add friend** is next to everyone in a trip's People tab (and on profiles): it sends a request, which the other person accepts or declines. The button shows **Requested** (click to cancel), **Accept / Decline**, or **Friends** (click to unfriend).
- Clicking a person in the People tab opens their profile (`/people/:id`): photo, name, friend button, and, unless the profile is private and you aren't friends, their bio, countries visited (flags), completed trips and posts. A private profile shows "This profile is private. Add … as a friend to see their trips, passport and posts."
- **Friends → Friends** (`/friends?view=friends`) lists requests you got (Accept / Decline), your friends, and requests you sent. The segment shows how many requests are waiting.
- **Private profile** is a switch in **About you** on the Profile page (public by default).

### Feed and people (website only for now)

- **Posting:** in the diary entry form, when "Who can read it" is **Public**, tick **Post to the Wanderly feed**. Entries that were already Public (for share links) are not posted by themselves. Untick it, or make the entry less than Public, to take it off. The entry page shows "In the Wanderly feed".
- **What others see:** title, text (long text is cut with "Read more"), date, place and photos, plus your name, profile photo and bio. Never your email or trip.
- **About you** on the Profile page sets the name, @username and bio shown there ("Wanderly traveler" without a name), with a link to your public profile.
- **People** can be found only once they have posted.

### Trip destination

The **Destination** field of the trip form is a search: countries (from the built-in list, accents ignored, those starting with the text first) and cities and towns (`GET /api/places/search`, Enter searches at once with the backup search). The trip can only be saved with a destination picked from the list, e.g. "Lisbon, Portugal" or "Japan"; free text is refused with "Choose a city or country from the list." An existing trip's destination, or one suggested from the map, counts as picked.

### Trip cover and diary photos

Photos are JPEG, PNG or WebP, at most 10 MB. Before uploading, the browser sizes them down (longer side at most 2048 px, as JPEG, which also drops EXIF data). They go into your own folder of the trip: `POST /api/storage/trip-photos?trip_id=…`.

- **Default cover:** until the owner adds a cover, the trip page and trip cards show a photo of the destination from Wikipedia: the city (e.g. Lisbon for "Lisbon, Portugal"), else the capital of its country (Tokyo for "Japan"), never a flag. It comes from `GET /api/explore/cover`, is fetched once per destination per visit. When nothing is found, the colored cover stays.
- **Cover:** only the trip owner sees **Add cover photo / Change cover** on the trip page. The photo is uploaded, then set with `PATCH /api/trips/:id { cover_image_path }`; the server deletes the old cover. The trip page and the trip cards show it under a dark shade so the text stays readable. Trips without a cover keep their colored cover, and so does a cover whose link fails to load.
- **Diary photos:** the entry form has a **Photos · N of 10** row with thumbnails (each with a remove button) and **Add photos**. New photos are uploaded only when you save, and photos you took out are deleted then (`DELETE /api/diary-entries/:id/photos/:photoId`, which also deletes the file). If a photo fails, the entry is still saved and **Save** tries the rest again.
- **Gallery:** the entry page shows the photos one at a time; swipe or scroll sideways, or use the arrows, and click a photo to open it full size. The author sees **Add photos** on an entry without photos. Smooth scrolling is turned off with "reduce motion".
- Links to photos are short-lived signed links from the API (`cover_url`, a photo's `url`); nothing is public.

### World map and Passport

- **Passport:**
  - **Opening:** each time it opens, a purple cover (gold frame, crest, "PASSPORT") swings open around its left edge like a book (900 ms after 250 ms). Then the sections slide up one by one and the progress bars fill.
  - **Data page:** a purple band with "WANDERLY · PASSPORT" and a short ID, your photo or initial in a gold frame, name, email, "Traveller since" (read from the account ID), the counts, and two machine-readable lines.
  - **Stamps:** one per visited country, three per row. Each has an ink color per continent, and a tilt (−8°…8°) and round/square shape that come from a hash of the country code, so they never change. Stamps are pressed on one by one, and clicking one opens the country on the map (`/map?country=JP`).
  - **Share:** shares "I've been to X of 195 countries (Y% of the world) 🌍 Tracked with Wanderly.", or copies it where sharing is not available.
  - **Reduce motion:** no cover and no animations.

- **Country panel** (same order as the app): flag, name and continent; a big orange **Visited** button whose ⋯ offers "Move to Want to go" and "Remove from my countries"; **Want to go** (tap again to remove); "Explore {country}"; **Cities** (below); your trips there; and "Plan a trip to {country}", which opens the new-trip form with the destination filled in.
- **Cities:**
  - The panel lists your cities in that country: orange check for visited, pink heart for "Want to go". Each has a menu to move it to the other list or remove it.
  - "Add a city in {country}" opens a search for cities and towns in that country (`GET /api/places/search`, ranked near the capital). It has a "Been there | Want to go" switch and credits "Places © OpenStreetMap contributors".
  - Adding a visited city also marks its country as visited.
  - Your cities appear as small dots on the map, and the passport counts the visited ones.
- **Place pins on plan items** use the any-place search, `GET /api/places/lookup`.

- **Country shapes** come from [Natural Earth](https://www.naturalearthdata.com) through the `world-atlas` package (public domain), drawn with Leaflet without map tiles. They load only when a map is opened.
- **Counting:** the countries counted towards "of 195", and their continents, are the same lists the mobile app uses (`src/lib/countries.ts`). Territories such as Greenland can be marked too, but they are not counted.
- **Flag emojis:** Windows shows them as two letters, so on Windows a small flag font loads from `public/fonts/TwemojiCountryFlags.woff2` (Twemoji, CC-BY 4.0, via `country-flag-emoji-polyfill`).
