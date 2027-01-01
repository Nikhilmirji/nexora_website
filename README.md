# Nexora website

The website of Nexora, the Vibe Coding Club of NMIT, with an admin panel for everything that changes: team, gallery, events, blog, sponsors and site text.

## Run it on your computer

You need Node.js 22.12 or newer.

```bash
npm install
```

Copy `.env.example` to `.env` and fill it in, then:

```bash
npm run dev
```

The site opens at http://localhost:5173 and the admin panel is at the same address as on the live site.

## Connect the database

Text, teams, events, links and the admin login are saved in **Firestore**, in the project named by `FIREBASE_PROJECT_ID`.

1. In the Firebase console, open **Project settings > Service accounts**.
2. Choose **Generate new private key**. A file ending in `.json` is downloaded.
3. Move that file into the `data` folder. Keep its name.
4. Restart the site. The first time, everything already on the site is copied into Firestore.

**Settings** in the admin panel shows whether it is connected. Without a key the site still works and saves to `data/content.json` instead.

The key gives full access to the database, so treat it like a password. Git ignores it, and the live site works without it. What everyone else may do is decided by [firestore.rules](firestore.rules).

## Admin panel

There is no link to it on the site. The first password comes from `ADMIN_INITIAL_PASSWORD` in `.env` and is only used once. After that, change it under **Settings**.

| Tab | What it controls |
| --- | --- |
| Team | Years, members, club mentors, domains and positions. A year stays private until you publish it |
| Gallery | Albums and photos. Starred photos appear in the moving strip on the home page |
| Events | Each event's own page (such as `/vibathon-2.0`), its timeline with dates and symbols, prizes and other sections, a timer that counts to any moment, colours, winners, or the link to a website of its own, the links for signing up and for the final round, and what shows on the home page (timer, cover, timeline, prizes, domains). **Arrange home page** puts those parts in order and moves the events section up or down |
| Blog | Posts with text, links, photos and videos. The Blog tab appears on the site once a post is published |
| Sponsors | Categories, sponsors, PDF brochures behind a cover that opens, and the people and email behind "Become a sponsor" |
| Site | Home page text, the title and description on Google, social links, faculty, founding member, FAQs |
| Settings | Password, database status, storage, backups |

What visitors may see is decided in one place, [src/lib/visible.js](src/lib/visible.js). The site, the preview, the text for Google and the sitemap all follow it, so something that is switched off is gone everywhere at once, its documents included. Sections and rows without content are left out too.

**Forgot the password?** On the live site: Firebase console, **Authentication > Users**, reset or delete the user there. On your computer: stop the server, delete the document `private/auth` in Firestore (or `data/auth.json` when Firestore is not connected), set `ADMIN_INITIAL_PASSWORD` in `.env`, and start again. Content is not affected.

## Where things are kept

| What | Where |
| --- | --- |
| Photos | Cloudinary, in the `nexora` folder |
| Text, teams, events, links | Firestore. A spare copy is kept in `data/content.json`, and the last 30 versions in `data/backups` |
| PDFs and slides | `data/files` on your computer, and `shipped` for the live site |
| Admin login on your computer (scrambled, never readable) | Firestore, `private/auth` |
| Admin login of the live site | Firebase Authentication |
| Firebase private key | `data/`, the file you downloaded |

`data/` and `.env` are never committed to Git. **When you move to another computer, copy the `data` folder too**, because the PDFs and the key are in it. If Firestore cannot be reached, visitors see the spare copy and the admin panel says that nothing was saved.

## Put it online

The live site runs on **Vercel**, and every push to `main` is meant to go online there. It needs no settings on Vercel, because the code contains no secrets:

- **Visitors** see a copy of what is published, which is the only thing in the database that can be read without signing in. It is saved together with every change in the admin panel, so a change shows within seconds and needs no push.
- **Admins** sign in through **Firebase Authentication**. [firestore.rules](firestore.rules) lets only them read drafts and save. The Cloudinary keys are in the database too, where only an admin can read them.
- **PDFs** travel with the code in the `shipped` folder, because Vercel cannot keep uploaded files. Add or replace one in the admin panel on your computer, run `npm run ship`, then commit and push.

Set up once, in the Firebase console:

1. Under **Authentication > Sign-in method**, turn on **Email/Password**.
2. Under **Authentication > Users**, add the user `nexora@nmit.ac.in` with a strong password. That is the password of the live admin panel.
3. In **Firestore**, the collection `admins` has one document per admin. Its name is the **User UID** from the list of users.

The live admin panel and the one on your computer have separate passwords, but both change the same content.

`npm run build` followed by `npm start` serves the site from a computer or server of your own instead, with the keys from `.env` and `data`. Use one with a permanent disk, copy the `data` folder to it, and set `SITE_URL`. Behind a proxy other than one on the same machine, set `TRUST_PROXY=1`.

## Being found on Google

Every page has its own title, description, share picture and facts for search engines ([server/seo.js](server/seo.js), [src/lib/seo.js](src/lib/seo.js)). They are written from what is in the admin panel, and so are `/sitemap.xml` and `/robots.txt`. Nothing has to be updated by hand.

A shared link to an event shows its banner, or a picture drawn from its name and date. All other links show the club logo. WhatsApp remembers a preview for a while, so a new banner can take some time to appear for a link that was shared before.

Once the site is online:

1. Open [Google Search Console](https://search.google.com/search-console) and add the address of the site.
2. Choose **HTML tag**, copy the tag, paste it in the admin panel under **Site > Google search**, save, and press **Verify**.
3. Under **Sitemaps**, submit `sitemap.xml`.
4. Ask NMIT to link to the site from its own website, and put the address in the Instagram, LinkedIn and X profiles.

## Code map

| Folder | What is inside |
| --- | --- |
| `src/pages` | One file per public page. `HomeSections.jsx` is everything on the home page below About: it downloads when a visitor starts to scroll, and each section is built just before they reach it |
| `src/components` | Shared pieces, with `team/` for the tree, `events/` for event pages, `blog/` for posts and `brochure/` for brochures |
| `src/admin` | The admin panel, downloaded only when opened |
| `src/lib` | Content loading, dates, images, icons |
| `server` | API, login, database and content checks. `vercel.js` and `vercel-build.js` are for the live site |
| `shipped` | The published PDFs and a spare copy of the published text, written by `npm run ship` |
| `current-images` | The club's original photos, sorted into folders |

Design rules are in [DESIGN.md](DESIGN.md).
