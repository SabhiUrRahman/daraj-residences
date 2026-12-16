# Daraj by Ufuq

A one-page website for **Daraj**, a 62-level residential tower on the Al Jaddaf waterfront in Dubai. It comes with a small **admin portal** where the sales team reads viewing requests and updates prices, availability and amenities. Every change appears on the live site without a reload.

**Live site:** https://sabhiurrahman.github.io/daraj-residences/
**Admin portal:** https://sabhiurrahman.github.io/daraj-residences/admin/ (team accounts only)

> Concept project. Daraj, Ufuq Developments, the prices and the dates are fictional. The photographs show real places in Dubai for illustration.

---

## What it does

**Public site**

- **Hero.** The camera flies in from the street, through the glass, into Residence 3402.
- **Night scan.** A night scan of the tower lights each floor and shows the residence type, area, view and price for that level.
- **Location.** A drawn map with drive times, and an architectural section drawing that draws itself as you scroll.
- **Residence 3402 and amenities.** A day/night view of Residence 3402 with hotspots, an amenities list with photos, a day at Daraj as a card stack, and the ownership facts with the payment plan.
- **Requests.** A viewing request form and a brochure request form. Both store the request in the database.
- **Live updates.** Prices, availability ("Few left", "Sold out"), handover date, the photo badge and the amenity captions come from the database. They update live.

**Admin portal (`/admin/`)**

- Email and password sign-in. Only accounts listed as admins see any data.
- **Leads.** New requests appear the moment they are sent. Filter by new, viewing or brochure, and mark each one contacted.
- **Residences.** Change the levels, area, price and availability of each type.
- **Site details.** Hero price, starting price, payment plan, handover date and the photo badge.
- **Amenities.** Names, levels and captions.

## Stack

| Layer | Choice |
|---|---|
| Build | [Vite 7](https://vite.dev): two HTML entry points (site, admin), plain ES modules |
| Motion | [GSAP 3](https://gsap.com) (ScrollTrigger, SplitText, CustomEase) and [Lenis](https://lenis.darkroom.engineering) for smooth scroll |
| Data | [Supabase](https://supabase.com): Postgres, Auth, Realtime |
| Hosting | GitHub Pages, built and deployed by GitHub Actions on every push to `main` |

There is no UI framework. The site is semantic HTML with progressive enhancement: the content is in the markup, and the database only replaces values. If the database cannot be reached, the page still shows everything.

## How it works

```
Browser (site)                 Supabase                     Browser (admin)
──────────────                 ────────                     ───────────────
read residences, site,  ───►   Postgres + row level   ◄───  sign in (Auth)
amenities                      security                     read / update leads
listen for changes      ◄───   Realtime               ───►  edit residences, site,
send a request (insert) ───►   leads table                  amenities
```

- `src/sections/live-content.js` loads the values once, writes them into the page and subscribes to changes. The Supabase client is loaded on demand, so it never delays the first screen.
- `src/admin/admin.js` renders the portal with DOM APIs only. Anything a visitor typed is set as text, never as HTML.

## Security model

The browser holds only the public (publishable) key. What that key may do is decided in the database (`supabase/schema.sql`):

| Who | Can | Cannot |
|---|---|---|
| Visitor | read residences, site details and amenities; send a request (only kind, name, phone, email, residence) | read any request, change any content, set a request's status |
| Signed-in user who is not an admin | the same as a visitor | see requests or change the site |
| Admin (row in `admins`) | read requests and mark them contacted; update residences, site details and amenities | change ids, add or delete rows |

The database checks this on its own, whatever the browser sends:

- **Row level security** is on for every table.
- **Column-level grants** limit what each role may write.
- **Check constraints** validate lengths, the price format, the payment plan format and email addresses.
- **A trigger** caps the site at 20 requests a minute.

The forms also carry a hidden field that only bots fill in.

## Project structure

```
index.html                  the site (all sections, real content in the markup)
admin/index.html            the admin portal
public/                     favicon, share image, 404 page
src/
  main.js                   wires the page: motion, sections, live content, footer
  lib/
    motion.js               Lenis, ScrollTrigger reveals, split headings, counters, forms
    nav.js                  dropdown panels and the full-screen mobile menu
    interact.js             button micro-interactions, in-page navigation with focus
    map.js                  the drawn location map
    supabase-config.js      project URL and publishable key
  sections/
    story.js                idea, architecture drawing, night scan, Residence 3402, amenities, ownership
    scenes.js               hero fly-in, Creek dive, card stack, crown booking card
    live-content.js         database values into the page, live updates, request sending
  admin/                    admin portal script and styles
  styles/                   base tokens and type, section styles, page layout
  img/  fonts/              WebP photographs, self-hosted fonts
supabase/schema.sql         tables, grants, row level security, triggers, starting data
.github/workflows/          build and deploy to GitHub Pages
```

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the build
```

## Set up your own database

1. Create a Supabase project. Turn on "Enable RLS on new tables" and turn off "Grant API access to new tables automatically".
2. Run `supabase/schema.sql` in the SQL editor. It creates the tables, rules and starting content.
3. Copy the project URL and the **publishable** key into `src/lib/supabase-config.js`. Never use the secret key in the browser.
4. Create the admin user under Authentication › Users, then make them an admin:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'team@example.com';
   ```

## Accessibility and performance

- **Keyboard and screen readers.**
  - The focus ring is navy on light surfaces and ice on dark ones.
  - In-page links move focus and update the address, so Back works.
  - The skip link, the mobile menu (a focus-trapped dialog) and the dropdowns all work by keyboard.
  - Toggles expose `aria-pressed`, and the current residence type exposes `aria-current`.
- **Reduced motion.** With reduced motion on, smooth scroll stops and every scene is shown in its final state.
- **Text size.** Labels are at least 12 px on screen at every width, including the labels in the drawn map and the section drawing.
- **Loading.**
  - The hero photo is preloaded.
  - The room photos load after the first screen.
  - The hero's soft focus is a pre-blurred image that fades in; there is no animated blur filter.
  - All other images are lazy WebP.

## Credits

All photographs are free-licence images from Unsplash and Pexels.

| Part of the page | Source |
|---|---|
| Hero (Jumeirah Lake Towers) | [Unsplash UzMFQiYfktI](https://unsplash.com/photos/UzMFQiYfktI) |
| The idea | [Unsplash 5xz22XBRfgQ](https://unsplash.com/photos/5xz22XBRfgQ) |
| Architecture, Fig. 01 | [Unsplash QbIK_mS1h8E](https://unsplash.com/photos/QbIK_mS1h8E) |
| Creek dive | [Unsplash VC5PeGW--7c](https://unsplash.com/photos/VC5PeGW--7c) |
| Night scan and crown tower | [Unsplash xGY83YQ_NgE](https://unsplash.com/photos/xGY83YQ_NgE) |
| Living room (hero) | [Unsplash MME_XnKUTIg](https://unsplash.com/photos/MME_XnKUTIg) |
| Dining room (hero) | Unsplash, from the same Dubai apartment series |
| Residence 3402 | [Unsplash Jvy0fB41xtQ](https://unsplash.com/photos/Jvy0fB41xtQ), Coralt Zou |
| Residence types | Point3D Commercial Imaging ([0BTn_jX0roU](https://unsplash.com/photos/0BTn_jX0roU)), Gerda ([iVRT7QVLb_Y](https://unsplash.com/photos/iVRT7QVLb_Y)), Javier Vinals ([-PlfpOk6VKs](https://unsplash.com/photos/-PlfpOk6VKs)), Valton Myrtaj ([mmAo_lkAOiY](https://unsplash.com/photos/mmAo_lkAOiY)), Franco Debartolo ([l1ONpGNOZeE](https://unsplash.com/photos/l1ONpGNOZeE)) |
| Amenities | [cDqFV2aNpT4](https://unsplash.com/photos/cDqFV2aNpT4), Pexels [8484853](https://www.pexels.com/photo/8484853/), [kgrokorD4d0](https://unsplash.com/photos/kgrokorD4d0), [P4i878dvd1M](https://unsplash.com/photos/P4i878dvd1M), Pexels [9131040](https://www.pexels.com/photo/9131040/), [Te6bstTYl88](https://unsplash.com/photos/Te6bstTYl88) |
| A day at Daraj | [KTKW6LRaoQM](https://unsplash.com/photos/KTKW6LRaoQM), [7mRq4hHioz0](https://unsplash.com/photos/7mRq4hHioz0), [XnWwYYFvGrE](https://unsplash.com/photos/XnWwYYFvGrE), Pexels [30554297](https://www.pexels.com/photo/30554297/), [6yoR1j9cXq4](https://unsplash.com/photos/6yoR1j9cXq4), [SDnacsXz8Ws](https://unsplash.com/photos/SDnacsXz8Ws), [yFKBh1sC1ng](https://unsplash.com/photos/yFKBh1sC1ng) |
| Ownership | [Unsplash tClLefDFGfM](https://unsplash.com/photos/tClLefDFGfM) |

Fonts:
- Zodiak and Switzer by the Indian Type Foundry, under the ITF Free Font License (`src/fonts/ITF-FFL-license.txt`).
- Cormorant Garamond, Instrument Serif, IBM Plex Mono and Amiri via Fontsource, under the SIL Open Font License.

## License

The code is released under the [MIT License](LICENSE). The photographs and fonts keep their own licences, listed above.

Built by Syed Sabhi Ur Rahman.
