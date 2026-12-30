# Huli Ka!

A motorcycle chase game that runs in the browser and installs as a PWA. No build step, no `npm install`.

## Run it (Windows, 4GB RAM)

1. Unzip the folder, then open it in VS Code (File > Open Folder).
2. Install the **Live Server** extension by Ritwick Dey (VS Code will suggest it).
3. Right-click `index.html` and choose **Open with Live Server**. Every save reloads the game.

Opening `index.html` by double-clicking will not work, because browsers block JavaScript modules on `file://`.

Keep memory low: one VS Code window, one Chrome window, no Docker, no Android emulator. Test on your real phone instead: with both on the same Wi-Fi, open `http://YOUR-PC-IP:5500`. (Installing as an app needs https, so do that part after you deploy.)

## Put your name on it

Open `src/data.js` and change `AUTHOR` (now `GENARD DEV`). It shows on the loading screen and in Settings.

## Controls

Swipe or arrow keys/WASD. Up jumps, down ducks. Double tap or `H` wears a spare helmet. `P` pauses.

In a race: tap (or press up) the moment the light turns green, `X` or Shift is Boost, `C` or `E` uses the banana peel or tsinelas you picked up.

## Characters

`CHARS` in `src/data.js` holds every name, price, note and line. The first two are free. Each character needs these files with the same id:

- `src/people/<id>.js` and `tx/people-<id>.webp`: the body and picture on the bike
- `src/people/<id>-stand.js` and `tx/people-<id>-stand.webp`: the sharper standing body for the Rider page and the arrest
- `img/char-<id>.jpg`: the portrait

You can repaint the `.webp` files yourself, same size.

Juan Tamad, Maria Clara, the White Lady, the Kapre and the Tikbalang are old folk tales or a public-domain novel. The others are made up.

Two riders nod to content creators. **Kerwin** is Kerwin Noja by first name, and **Balagbag** is the Tagalog word for crosswise, which is also what fans call EJ Linag of Galawang Osas Bata. Their head shapes were fitted to points measured on the photos the owner supplied (eyes, nose, mouth, jaw, brows); skin, hair and clothes were then made by hand. Kerwin's jersey copies the layout in his photo, except the number and the back, which the photo does not show. No photo, voice or team logo is in the project, and their lines were written for this game. These are recognisable real people. The owner confirmed on 30 December 2026 that both approved it in writing; keep those approvals on file. Ask again before using them for something new, such as ads, merchandise or saying they endorse the game. To remove one, delete its line in `CHARS` and its name in `WHO` in `sw.js`.

`hat` also takes care of a bigger head. The Kapre is about 2.5 m tall; every bike seat adjusts to him by itself.

## Race pots

`POTS` in `src/data.js` is the entry each rider pays; the winner takes four times that. `FREE_POT` is what a free race pays. It is play money. Do not connect it to real money: that would make it gambling, which needs a licence in the Philippines.

## Where things are

| File | What to change there |
| --- | --- |
| `src/data.js` | Bikes and their names, prices, fines, missions, places. **Start here.** |
| `src/i18n.js` | Every screen text, as `[English, Tagalog]` |
| `src/maps.js` | Buildings and landmarks of each place, and the order you pass them |
| `src/roads.js` | The real road shapes (GPS points) of Sipocot, Lubak Way and Bangui |
| `tx/` | Finished pictures: skies, roads, ground, building fronts, plants, people. Open any of them in an image editor and save over it, same size |
| `src/tx.js` | Loads those pictures, half size on weak phones |
| `src/people.js`, `src/people/` | How bodies sit on each bike, and one file per character |
| `src/finish.js` | Decides who won an online race, once, for everyone |
| `src/race.js` | Boost, drafting, the start, banana peels, tsinelas, banter |
| `img/` | Preview pictures of each place. Replace any with your own 560x350 `.jpg` |
| `src/paint.js` | Signs (painted in code), and which picture goes on which wall, plant or road |
| `src/models.js` | How bikes, riders, police and vehicles look |
| `src/track.js` | Traffic patterns, potholes, coins |
| `src/game.js` | Riding, collisions, police heat, race rules |
| `src/scenes.js` | The arrest: ticket and impound |
| `src/garage.js` | The garage and bike shop rooms |
| `src/ui.js`, `index.html`, `style.css` | Screens and buttons |
| `src/net.js`, `src/online-config.js` | Leaderboard and online races |
| `src/audio.js`, `src/save.js` | Sound, and progress saved on the device |

## Go online with your own Supabase account

Until you do this, the leaderboard is only on your device and "Online" fills with computer riders, and a room code only works between two tabs of the same browser.

1. Make an account and a new project at supabase.com.
2. SQL Editor > New query > paste `server/supabase.sql` > Run. If you ran an older copy before, run this one again: it adds race wins and races played, and keeps every score.
3. Copy the Project URL and the publishable (anon) key into `src/online-config.js`.
4. In Realtime settings, make sure public channel access is allowed.

Updates never overwrite `src/online-config.js`. Never put the `service_role` or secret key in this project, because players can read everything here.

## Publish

The code lives in a **private** GitHub repository. Cloudflare Pages watches it and puts every push online by itself.

1. GitHub: put this folder in a private repository named `huli-ka`.
2. Cloudflare dashboard > Workers & Pages > Create > Pages > import the repository. Framework preset: None. Build command: empty. Output directory: `/`.
3. Every later change: raise the number in `hulika-19` at the top of `sw.js`, then push. The site updates in about a minute.

`_headers` and `_redirects` are read by Cloudflare. The second one keeps these notes and the SQL off the public site. On another host, do not upload `README.md`, `AGENTS.md` and `server/`.

Kerwin and Balagbag show on the public site while `CREATORS_OK` in `src/data.js` is `true`. Set it to `false` to hide both at once.

### What the free plans allow (checked December 2026)

A first visit downloads about 15 MB; later visits mostly use the saved copy. Supabase Free allows 100 online messages a second and 2 million in total, and pauses a project after a week with no use (press Restore in its dashboard). Every message counts once for the sender and once for each receiver, so do not send positions more often than `src/main.js` does now. If Supabase is paused or full, races fill with computer riders and the rest of the game keeps working.

## Pictures in `tx/`

- `fronts.webp` is a sheet of 28 walls, four across, in the order of `F` in `src/paint.js`. The slightly see-through parts are bare plaster, which the game paints in different house colours. Keep that transparency if you edit it.
- `lights.webp` is the same sheet with only the lamps on. Night maps use it.
- `plants.webp` has twelve plants and, in the bottom row, eight people.
- `sky-<place>.webp` is the sky and the horizon of one place. `road-<kind>.webp` repeats every 20 metres.

## Known limits

- Scores come from the player's browser, so a skilled cheater can fake one within the limits in the SQL.
- An online race has one referee phone. It drives the computer riders and announces one finishing order, so there is one winner. If the connection drops before the result arrives, the race does not count and the entry comes back.
- Race wins and pots are saved on each player's own device, so a cheater could still edit their own numbers.
- Racers share the same road layout, but each phone runs its own traffic and riders do not bump each other.
- Progress is stored on the device. Clearing browser data erases it.

## Two lanes in the centro

South Centro to North Centro is a two-lane street; the rest of Sipocot has four lanes. Change where it starts and ends with `N0` and `N1` in `src/maps.js`.

## Barangays on the highway

Their order is the list `SIPW` in `src/maps.js`, and the names shown on screen are in `STOPS` just below it. The order and the side of the road come from OpenStreetMap, checked in December 2026, which puts South Villazar before North Villazar. To swap them, swap the words `nvillazar` and `villazar` in `SIPW` and the two names in `STOPS`.

Between the municipal hall and the Impig overpass, each building is one entry in a list: `['SIGN', width, floors, front, stripe colour]`, south to north, left side (`-1`) and right side (`1`). Look for `named(p, -1, [...])` in the pieces `centroA`, `centroB`, `church`, `crossing`, `botika`, `station`, `northIn` and `terminal`. Banks, pawnshops, drugstores, stores, petrol stations, the church, market street and station follow OpenStreetMap. The plain shops between them are filler. To correct one, move or rename its entry; a new sign also needs a line in `SIGNS` in `src/paint.js`.

Mapillary and KartaView were checked for street photos too. KartaView returned none at eight points along the road. Mapillary did not load without an account, so it was not read. Photos from either site are CC BY-SA, which asks for credit.

## If it feels slow

Settings > Graphics > Light. It turns off sun shadows and reflections, uses smaller textures and draws a shorter road. Auto lowers the resolution first, then drops the shadows, if the frame rate falls.

## Names and places

Bike and fast-food names are sound-alikes, with no real logos. Sound-alikes can still draw a trademark complaint, mostly once a game earns money, so check with a lawyer before selling anything. Bike names are in `src/data.js`; restaurant signs are in the `SIGNS` list in `src/paint.js` and `food` in `src/maps.js` (change both).

The Sipocot, Lubak Way and Bangui roads follow real GPS road data, squeezed to fit the game. In Sipocot the town (Tara to Impig) is squeezed less than the barangays after it (Alteza to North Villazar). Road data (c) OpenStreetMap contributors, ODbL. Keep the credit in the place picker. From Wikimedia Commons photos: the municipal hall and park (May 2024), the centro road (2009 and 2025), the botika row, the CBSUA cultural hall, the river and the tower of lights. The church follows a written description. Other buildings are drawn from imagination, but the landmarks follow their real order along the road. Ilocos landmarks are gathered onto one road.
