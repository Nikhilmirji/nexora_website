# Nexora design system

Nexora is the Vibe Coding Club of NMIT. The site should feel like watching code being written at night: dark, precise, and alive under the cursor. This file is the reference for anyone changing how it looks.

## Principles

1. **Things react, they do not perform.** Backgrounds and cards answer to the visitor. Text people are reading never moves on its own.
2. **Photos are shown exactly as cropped.** The site never crops, stretches or zooms a photo again after the admin has cropped it.
3. **Cyan means "live".** It marks things you can act on and things that are on. Yellow marks people and prizes. Violet only appears in gradients.
4. **Every screen works with one thumb.** Phone layouts are their own layouts, not squeezed desktop ones.
5. **Empty is a designed state.** Missing photos, missing events and missing sponsors all have a proper look.

## Fixed parts

These stay as they are unless the club decides otherwise: the Nexora brain logo and wordmark, the dark navy, cyan and yellow theme, the Mori typeface, and Google's map in the contact section.

## Colour

All colours are variables in [index.css](index.css).

| Variable | Value | Use |
| --- | --- | --- |
| `--color-bg-dark` | `#050510` | Page background |
| `--color-surface` | `#0a0b1d` | Cards |
| `--color-surface-2` | `#11132b` | Things inside cards, photo placeholders |
| `--color-primary` | `#00f0ff` | Links, buttons, active states, the moving code |
| `--color-yellow` | `#facc15` | Leadership, prizes, winners, the X in Nexora |
| `--color-accent` | `#7c3aed` | End colour of gradients only |
| `--color-text-primary` | `#ffffff` | Headings and main text |
| `--color-text-secondary` | `#a0aec0` | Supporting text |
| `--color-text-dim` | `#8390a6` | The quietest text allowed on the page background |
| `--color-danger` | `#ff6b81` | Errors, deleting, "Live now" |
| `--color-ok` | `#4ade80` | Saved |

Cards are solid, not see-through, because the moving background would make text hard to read. This includes the faculty cards. Use `.glass` only for large, short text such as About.

### Event colours

An event page replaces `--color-primary` and `--color-yellow` with the two colours chosen in the admin panel. Always use the variables, never the hex values, so new components follow the event. Text on top of the main colour uses `--ink`, which switches between navy and white by brightness.

## Type

| Role | Typeface | Notes |
| --- | --- | --- |
| Everything | Mori | One weight file. Size and colour carry the hierarchy, not many weights |
| Things a developer would type | JetBrains Mono | Hero prompt, times in a timeline, colour codes, 404 |

- Section headings go from `text-3xl` on phones to `text-5xl` on laptops, with the last word in cyan and a short gradient line under them. Use the `Heading` component.
- Body text is 16 px or more, line height 1.6, and at most about 65 characters wide.
- Nothing is smaller than 12 px. The only exceptions are the phone tab labels in the admin panel, the two letters in the tree menu, the "No photo yet" note, and a very long single name in the team tree.
- Write in sentence case. Say what a button does: "Open event site", not "Learn more".

## Space and shape

- Page width and side padding come from `.shell`.
- Sections use `py-16`. Heading to content is 40 px or more.
- Corner radius: 8 to 12 px for controls, 16 px for cards, 24 to 32 px for spotlight panels, full for chips and navigation.
- Anything you can tap is at least 40 px tall, and 44 px for main actions. The strip of the tree menu has 36 px buttons, because it only appears where there is a mouse.

## Interactive background

| Piece | File | What it does |
| --- | --- | --- |
| Living circuit | `src/components/LivingCircuit.jsx` | A circuit board like the one in the logo. Between its lines sit the logos of AI and developer tools as chips, things every developer knows (terminal, branch, bug, coffee), and symbols from code. Signals run along the lines and now and then a wave of light crosses the board. The cursor is a lamp that lights up what is near, and a click or tap sends out a wave |
| Tool logos | `src/components/FloatingTools.jsx` | Logos such as Antigravity, Claude Code and Cursor float in the hero. They drift away from the cursor and can be dragged and thrown |

Rules:

- All of it sits behind content and never blocks a click, except the logos themselves.
- It pauses when the tab is hidden, and on touch screens also while the page scrolls. It uses fewer parts on phones, and draws a still picture for people who ask their device for less motion.
- The admin can turn it off under Site, and each event can choose the circuit board or plain. An event gives the lines its own two colours.
- The board is dimmer behind the middle of the screen, where the words are, and dimmer still on phones.
- At the top of the home page the whole board is darker, its own logos most of all, so the floating logos stand out. The light comes back bit by bit while the visitor scrolls past the first screen (`uTop`).
- The floating logos sit on solid tiles and keep clear of the menu, the title and the buttons at every screen size.
- No light rays, smoke, fog or clouds of colour. The circuit is the only background, and the light belongs to the lines, the chips and the symbols.
- The board is drawn once by `drawBoard` in `src/lib/drawBoard.js`, and how it lights up is in the `fragment` shader of `LivingCircuit.jsx`. What sits between the lines is in `src/lib/boardArt.js`. Live Run uses the same board as its floor.
- To add a floating logo, add it to `src/lib/toolIcons.js`. The first group is the AI tools, which are always shown first.

## Team tree

The tree is the signature piece of the site. Data comes from the admin panel, and the layout is worked out in `src/lib/team.js` and `src/components/team/TeamTree.jsx`.

- **Leadership** is a yellow triangle: the President (or Club Lead) on top, and everyone else in leadership side by side below, highest first. Never a single-file column. On phones the row below holds two cards and wraps.
- **Club mentors** sit in one yellow-edged panel on the trunk, between leadership and the domains. It grows with any number of mentors and is not drawn when there are none. Last year's whole core team stands here: former leadership as "Mentor", former domain leads as "Tech Mentor", "Design Mentor" and so on. The rows are kept about equally long (eight make four and four).
- **Domains** branch off in cyan. Each has its lead first, then co-leads, mentors and members.
- **Titles are uniform:** the domain and then the position, as in "Tech Lead", "Tech Co-Lead" and "Design Co-Lead". They are put together from the member's domain and position, so leave the custom title empty unless it really differs.
- **Every card in the tree is the same size**, from the President to a new member. This is a club decision. The tree sets one width for all cards and gives every card the height of the tallest text, so a long name or an extra link never makes one card bigger.
- **Domains stand side by side** as columns. When they do not all fit, an even number goes on each line and the trunk runs down the gap in the middle. Phones show two.
- **The lines are the strongest thing behind the cards:** 3 px, full colour, with a dark edge, and 4.5 px when lit. Behind the whole tree the circuit background is faded to a hint (`.quiet-circuit` on the section), so nobody mistakes one for the other. The fade spans the full page width and comes in on a slow curve from every side. It must never show an edge.
- Lines are drawn from the real positions of the cards, so any number of people or domains works.
- Hovering a branch lights it from the top to that person. The card itself leans towards the cursor (see Interactive cards).
- **Tree menu** (`TeamMenu.jsx`): leads to one part of the tree. "Overall" is the full tree from its top, "Main" is leadership and club mentors, then every domain of that year. The chosen part stays bright, everything else drops to 15%, and the page glides there. The full tree comes back by itself after five minutes, and with another year.
  - With a mouse: a strip of two-letter buttons on the left edge, only beside the tree. Hovering opens the full names, and it closes after a choice so it never covers the branch. The letters are made from the names (`shortNames`), and no two are the same.
  - On touch screens: one button at the bottom left while the tree is on screen. It shows the chosen part.
- **Years:** they run like a timeline, older to the left and newer to the right, and the latest is shown first. The left arrow goes to the previous year, the right arrow to the next. The new tree slides in from that side.
- Founding members and faculty are never part of the tree.

## Interactive cards

When a team, faculty or founding member card wakes up, small cyan and white dots light up across its background (`Pixels.jsx`).

Faculty and founding member cards only pop up: a small lift, a little larger, and the two lights of the team cards travelling round the border (`.live-ring.runs`). They never tilt or follow the cursor (`.pop` and `.pop-card` in `index.css`). On a touch screen a long press does it.

Team cards use `LiveCard` in `src/components/LiveCard.jsx`.

- The card leans towards the cursor, its photo, name and links rise off the surface, and a cyan and a yellow light travel round the border.
- The name turns from code characters into itself each time a card wakes up. The layout does not move while it does.
- On a touch screen a long press starts the same effect at full strength, and the card then leans under the finger. Scrolling past a card or tapping it never does. All cards take this from `useHeld` in `src/lib/touch.js`.
- Keyboard users wake a card by moving to one of its links.
- Give any part that should rise the class `rise`, and its height with `--z`. A resting card has no 3D layers, which keeps its text sharp.
- With "reduce motion" on, only the light remains.

### Event timeline

One line for the whole event. Days are yellow marks on it, never separate timelines or tabs. The visitor chooses between two views (`src/components/events/timeline`):

- **Blueprint**, the default. A signal follows the scrolling and powers up each stop. The clock on a card fills when the signal arrives, and also while the card is hovered or held.
- **Live Run**, in 3D. The visitor follows the signal through a city of chips built on the same circuit as the background. Cards flip up on arrival, the clock runs, and the sky goes from afternoon through the night to sunrise. The cards are ordinary HTML, so their text stays sharp.
- Live Run is only downloaded when it is wanted, is not offered with "reduce motion" on, and falls back to Blueprint on a device without 3D graphics. It lowers its own sharpness when a device is slow.
- The moment the signal reaches the end, Live Run goes back to Blueprint by itself, without a pause or an end card: the view rises until it looks straight down on the line, then fades into the flat timeline, which is already in place under it. Scrolling that is still under way is held back meanwhile, so Blueprint does not move as it appears. The ride has an extra stretch at its end, so a fast scroll does not shoot past it. "Skip below" and the links of the menu go where they say, and Blueprint takes over quietly above.
- Every stop has a symbol on its chip. The words of the title choose it (a lunch gets fork and knife, a talk the microphone), or the admin picks one from the list. The 18 symbols are in `SYMBOLS` in `src/lib/schedule.js`. Add new ones there, from Lucide only, so that they all look alike.
- A day can have a date. Without one of its own, "Day 2" is the day after the event starts.

### Timer

One timer per event (`Countdown.jsx`). It counts to the moment the admin picked, such as the end of registration, or else to the start of the event. It is gone once it is over, so a visitor never sees zeros. It has three sizes:

- **Normal** on the event page and inside the cover card.
- **Large** as a card of its own in the events section of the home page (`TimerCard`). The cover card then leaves its own small one out.
- **One line** on the first screen, under the buttons (`TimerStrip`). The logo and the name move closer together to make room, so the timer is visible without scrolling. Only one fits there: the one that ends first.

### Events on the home page

The admin chooses the parts (timer, cover card, sections of the event page) and puts them in any order. The whole events section can also stand higher or lower on the page. All of it is decided in `src/lib/home.js`. A section that stands there without its cover card or timer gets the name of its event above it. New parts take their usual place, and parts that were switched off come back where they were.

### Prizes

The whole pool in large type, a card for each prize, and a bar that shows how the money is shared (`PrizePool.jsx`). Percentages only appear when at least two prizes are amounts of money.

### Event pages for newcomers

Many people open an event from a shared link and have never seen the rest of the site. So an event page says whose event it is at the top, and ends with a short introduction to the club and a button to the home page (`AboutClub.jsx`). The admin can change the text under Site, or hide it for one event.

### Contact

The email address comes first, in the brightest card, and the social links below it. The map is Google's, with a Nexora pin on top (`NexoraMap.jsx`). The pin marks the middle of the map, so when a visitor starts to move the map it makes room for Google's own pin. "Back to Nexora" brings it back.

### Shared links

- An event shows its banner, whole, with a blurred copy filling the rest of the picture. Without a banner, the server draws one with the name, date and colours of the event (`server/share.js`).
- Every other page shows the club logo with "NEXORA NMIT" (`public/assets/share.jpg`). Both lie within the middle square, because some apps cut the sides off.
- The browser icon is the logo alone, cut out of its background, so that it stays readable at 16 pixels.

### Questions

Every question is a socket. Choosing one plugs a cable into it, and the answer arrives on the screen at the other end (`src/components/FaqPanel.jsx`). The plug can be dragged, and the arrow keys work too. The line above the answer is the question written in ones and zeros. Beside the screen on wide displays, below it on tablets and phones. No accordions.

## Sponsors

- A brochure lies behind a dark cover with the club logo, as on the club's first website (`src/components/brochure`). The cover swings open under the cursor, or with a tap or a key. Inside, the left page has only the club logo and name, and the right page the text, **View** and **Download**. The inside is kept plain: no wiring, no running lights, because the circuit board behind it is busy enough. There is no preview of the file. **View** opens it over the whole screen to scroll through.
- **Become a sponsor**, and the last sentence of the introduction, open a small window with the people to call and the club's email (`SponsorContacts.jsx`). They do not send people to the contact section.

## Blog

- The home page shows a slider of posts, `/blog` lists them all, and each post has its own page.
- With no published posts, the slider and the Blog tab in the navigation are hidden. Someone who opens `/blog` directly reads that the first post is on its way.
- The same goes for the Gallery tab without a published album, the FAQs tab without questions, and the events section of the home page when no event is chosen for it. A tab never leads to nothing.

## Photos

| Where | Shape |
| --- | --- |
| Core team | 4:5, fixed in the crop window so all cards match |
| Event people | 1:1, fixed |
| Gallery, highlights, banners, projects | Any shape. Portrait stays portrait, landscape stays landscape |

- The crop happens on the admin's device, and only the pixels inside the box are uploaded.
- Use the `Pic` component. It asks Cloudinary for the right size and format, reserves the space so nothing jumps, and fades in.
- Never put `object-cover` on a gallery photo unless its box has the same ratio as the photo.
- No photo means the striped "No photo yet" slot. Never use a stock face or initials.

## Components

| Component | Use it for |
| --- | --- |
| `Heading`, `Reveal` | Section titles, and the one entrance animation |
| `.btn .btn-primary` | The single main action in a view |
| `.btn .btn-ghost` | Every other action |
| `.chip` | Status and short facts on events |
| `.edge` | A light that runs around a card's border on hover, and while it is pressed on a touch screen. Wrap the card in it |
| `EventSpotlight`, `EventCard` | An event as a large panel, or in a grid |
| `EventBlocks` | All 13 kinds of event page section |
| `PhotoWall`, `Lightbox` | Photo grids and the full-screen viewer |
| `LiveCard` | A card that answers to the cursor. Used for the team |
| `.pop`, `.pop-card` | A card that only pops up. Used for faculty and the founding member |
| `.live-ring` | The border light. With `runs` it travels round the card, without it it follows the cursor (`followLight`), as on timeline cards |
| `Timeline` | An event timeline with its two views |
| `Countdown`, `TimerCard`, `TimerStrip` | The timer of an event: on its page, as a large card, and in one line on the first screen |
| `FaqPanel` | Questions and answers as a patch panel |
| `MemberCard` | People in the tree |
| `TeamMenu` | The menu beside the tree, as a strip or a button |
| `Pixels` | The dots that light up inside a card |
| `SponsorButton`, `SponsorIntro` | "Become a sponsor" and the clickable introduction, with their window of contacts |
| `Brochures`, `BrochureReader` | A brochure behind a cover that swings open, and full screen |

## Motion

| Kind | Time | Easing |
| --- | --- | --- |
| Hover, toggles | 150 to 200 ms | ease |
| Windows and messages | 200 to 250 ms | ease-out |
| Sections appearing | 600 ms, once | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Changing team year | 280 ms, sideways | ease-out |
| Tree menu opening | 300 ms | ease-out |
| Rest of the tree fading | 500 ms | ease |
| Gliding to a branch | 1.2 s, or at once with "reduce motion" on | Lenis default |

**Phones scroll first.** While a finger moves the page, nothing else may ask for the phone's strength: the background and the small endless animations wait (`isScrolling` and `[data-moving]`), sections of the home page are built while the page rests (`whenQuiet`), and there is no blurred glass. Nothing starts by itself because it scrolled into view, apart from the one-time entrances.

Only move and fade things (`transform` and `opacity`). With "reduce motion" on, everything appears in place and the background holds still.

## Loading

- The first screen comes first. Everything on the home page below About arrives when a visitor starts to scroll, and a section is built when they are one and a half screens away.
- A new home section goes into `src/pages/HomeSections.jsx`, with its id, its name and a rough height, so its place is kept until it is built.
- Links to a section, the Back button and the keyboard build the whole page at once.

## Admin panel

Same colours, calmer surface: no moving background after sign-in, solid panels, labels above every field, and plain words.

- Small changes save at once and confirm with a short message. Long forms (events, sponsors, site text) wait for Save and warn before you leave.
- Deleting always asks first and says what will be lost.
- Every list can be reordered by dragging or with arrow buttons.

## Accessibility

- Text contrast is at least 4.5:1 against its own surface.
- Everything works from the keyboard, with a visible cyan outline.
- Windows keep focus inside and close with Escape.
- Icons that act as buttons have a spoken label. Decorative ones are hidden from screen readers.
