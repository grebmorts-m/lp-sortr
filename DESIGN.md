---
name: LP Sortr
description: Rank the albums you've heard. Shortlist the ones you haven't.
colors:
  ink: "#050212"
  sleeve-navy: "#0f1d2e"
  shelf-navy: "#16283d"
  hairline: "rgb(255 255 255 / 0.08)"
  phosphor-lime: "#e6f9af"
  phosphor-wash: "rgb(230 249 175 / 0.15)"
  paper-white: "#eef0f7"
  dust-grey: "#9aa3b5"
  shadow-grey: "#8691a8"
  warning-red: "#ff6467"
  warning-red-deep: "#e7000b"
typography:
  display:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 1
  headline:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  body-small:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  rank-numeral:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.55
    fontFeature: "tnum"
  label:
    fontFamily: "ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
    letterSpacing: "0.025em"
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  2xl: "24px"
components:
  button-primary:
    backgroundColor: "{colors.phosphor-lime}"
    textColor: "{colors.ink}"
    typography: "{typography.body-small}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  button-primary-hover:
    backgroundColor: "rgb(230 249 175 / 0.85)"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.dust-grey}"
    typography: "{typography.body-small}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  button-ghost-hover:
    backgroundColor: "{colors.shelf-navy}"
    textColor: "{colors.paper-white}"
  button-danger:
    backgroundColor: "{colors.warning-red}"
    textColor: "{colors.ink}"
    typography: "{typography.body-small}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  input:
    backgroundColor: "{colors.sleeve-navy}"
    textColor: "{colors.paper-white}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  nav-tab:
    backgroundColor: "transparent"
    textColor: "{colors.dust-grey}"
    typography: "{typography.body-small}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  nav-tab-active:
    backgroundColor: "{colors.phosphor-lime}"
    textColor: "{colors.ink}"
  album-row:
    backgroundColor: "{colors.sleeve-navy}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.lg}"
    padding: "8px 12px 8px 8px"
  album-card:
    backgroundColor: "{colors.sleeve-navy}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.lg}"
    padding: "12px"
  chip-genre:
    backgroundColor: "{colors.phosphor-wash}"
    textColor: "{colors.phosphor-lime}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 10px"
  dialog:
    backgroundColor: "{colors.sleeve-navy}"
    textColor: "{colors.paper-white}"
    rounded: "{rounded.xl}"
    padding: "20px"
---

# Design System: LP Sortr

## Overview

**Creative North Star: "The Lit Record Shelf"**

LP Sortr is a shelf of sleeves in a dark room, each lit from within. The page is near-black ink, the albums sit in rows on navy shelves, and the only strong colour comes from the cover art. One pale phosphor-lime light marks the thing that matters at that moment: the active list, the primary action, your top three, and the slot a new album is about to drop into. Everything else stays dim so the order of the shelf and the covers on it can be read at a glance.

The mood is calm and nocturnal. Chrome is low-contrast and compact, type is plain except for the Fraunces serif on the wordmark and page titles, and numbers are tabular so a ranked column lines up like a catalogue. Density is moderate: rows are tight enough to scan a long ranking, but every cover keeps room to be seen.

The system is dark-only (`color-scheme: dark`). There is no light theme, and one shouldn't be implied.

**Key Characteristics:**
- Near-black violet ink page, two navy tonal steps for surfaces, hairline white rings for edges.
- One accent, Phosphor Lime, kept for the current, primary or top-ranked thing.
- Fraunces serif for identity (wordmark, page and album titles); system sans for everything you operate.
- Album covers are the only saturated colour on screen.
- Flat at rest; shadows appear only on things that float or move.

## Colors

A dark, cool, almost monochrome navy palette with one pale lime light. The colour comes from the album art.

### Primary
- **Phosphor Lime** (`phosphor-lime`): the single accent, like the glow of a VU meter. It fills the primary button and the active nav tab (with Ink text on top), colours rank numerals #1–3, draws focus rings and the focused-input border, outlines the placement row in the rank dialog, colours inline links, and is the `::selection` background.
- **Phosphor Wash** (`phosphor-wash`, lime at 15%): the quiet form of the accent. It sits behind genre chips, the placement row and a just-landed row as it fades. Over Ink it reads as a dim olive-grey, not as green.

### Neutral
- **Ink** (`ink`): the page background, a near-black with a violet cast. It's also the text colour on lime fills, the `theme-color`, and (at 50–85%) the scrim behind dialogs and the frosted sticky header.
- **Sleeve Navy** (`sleeve-navy`): the first raised surface. Album rows, search and shortlist cards, inputs, dialogs, drawers, the login card and the segmented control all use it.
- **Shelf Navy** (`shelf-navy`): the second step. It's used for hover fills on ghost buttons and tabs, popover menus, the scroll well inside the rank dialog, cover placeholders and skeleton blocks.
- **Hairline** (`hairline`, white at 8%): every border, divider and 1px ring. Cards are edged with it rather than shadowed.
- **Paper White** (`paper-white`): primary text.
- **Dust Grey** (`dust-grey`): secondary text such as artist and year lines, helper copy, counts, inactive tabs and icons.
- **Shadow Grey** (`shadow-grey`, raised from #6b7489 to clear 4.5:1 on Sleeve Navy): the faintest text. It's used for placeholders and dimmed non-matches when finding in a list. Rank numerals from #4 down use Dust Grey.

### Status
- **Warning Red** (`warning-red`, Tailwind red-400) and **Warning Red Deep** (`warning-red-deep`, red-600): destructive actions only (delete a ranking, unshare a link) and validation errors. Removing an album isn't red: it's instant and the toast offers Undo. Error text uses red-300, and confirmation panels use a red-950 fill with a red-900 border. These are Tailwind defaults, not custom tokens.

### Named Rules
**The One Lamp Rule.** Phosphor Lime marks only what is current, primary or top-ranked. If two lime things on one screen compete for attention, one of them is wrong.

**The Covers Carry Colour Rule.** No surface, illustration or gradient brings in a saturated hue. The cover art is the only colour that's allowed to be loud.

## Typography

**Display Font:** Fraunces (with Georgia, serif), loaded from Google Fonts with weights 500–700 and the optical-size axis.
**Body Font:** the system UI sans (ui-sans-serif, system-ui, -apple-system, Segoe UI).

**Character:** an old-style serif with soft, wedge-like terminals for the name and the titles, like a label on a sleeve spine, paired with the neutral native sans for every control and list line, so operating the app feels like using the device.

### Hierarchy
- **Display** (Fraunces 600, 3rem, line-height 1): the LP Sortr wordmark on the login screen only.
- **Headline** (Fraunces 600, 1.875rem): page titles (the ranking name, "Shortlist", a shared ranking's title). In the header the wordmark uses Fraunces at 1.5rem, line-height 1.
- **Title** (Fraunces 600, 1.5rem, tight leading): the album title in the info drawer.
- **Body** (sans 400, 1rem/1.5): inputs and main reading text. Album titles in rows and cards use it at weight 500, truncated to one line.
- **Body small** (sans 400, 0.875rem): artist/year lines, helper text, buttons and tabs (weight 500).
- **Rank numeral** (sans 600, tabular figures, right-aligned): the position in a ranking. #1–3 are 1.5rem lime; #4 down are 1.125rem Dust Grey.
- **Label** (sans 500–600, 0.75rem, uppercase, 0.025em tracking, Dust Grey): section headings inside drawers, dialogs and menus. The 10px "EP" badge is the smallest case.

### Named Rules
**The Serif Is a Signature Rule.** Fraunces is only for the wordmark and for titles that name something: a list, a page or an album. Never use it for buttons, body copy or data.

**The Tabular Rule.** Every number that can line up (ranks, counts, track numbers and durations) uses tabular figures.

## Layout

The app shell is one centred column, at most 64rem wide (`max-w-5xl`), with 16px side padding, 24px above the content and 64px below. The public shared ranking narrows to 48rem and the login card to 24rem. The header is sticky, frosted (Ink at 85% with a backdrop blur) and ruled with a hairline. The guest-mode banner runs full-width just under it but outside it, so it scrolls away; it can be hidden for the session, after which a small Paper White dot on the guest avatar keeps the reminder.

Lists come in two forms:
- **Ranked rows:** a single vertical stack with 8px gaps. Each row has a drag handle, the rank numeral, a 56px cover, then title and meta, with actions pushed to the right.
- **Cover grids** (search results, shortlist): 2 columns on mobile, 3 from 640px, 4 from 1024px, with 16px gaps. Covers are square and fill the card's width.

Spacing follows Tailwind's 4px step. Inside rows and cards it's 8–12px, dialog bodies get 16–20px, and footers with actions are separated by a hairline rule. Below 640px, toolbars stack vertically (search above the segmented filter), the header wordmark is hidden, and the info drawer becomes a bottom sheet with its cover beside the text instead of above it.

## Elevation & Depth

Depth is tonal. The page is Ink, the shelf is Sleeve Navy, and anything inset or hovered is Shelf Navy. Every raised surface is edged with a Hairline ring rather than a shadow. No resting card carries a shadow.

### Shadow Vocabulary
- **Float** (`box-shadow: 0 12px 40px rgb(0 0 0 / 0.6)`): popover menus (ranking switcher, account menu), together with a lime-tinted ring at 30%.
- **Modal** (Tailwind `shadow-2xl`): dialogs and the bottom-sheet drawer, over an Ink scrim at 50%.
- **Lifted** (Tailwind `shadow-lg`): a ranking row while it is being dragged. Its ring turns lime as it lifts.
- **Toast** (Tailwind `shadow-2xl`): the one transient message, bottom centre, Shelf Navy with a Hairline ring.

### Named Rules
**The Lift Is for Motion Rule.** Surfaces are flat at rest. A shadow means "this is above the page right now": a dialog, a menu, or a row in your hand. Never add one for decoration.

## Shapes

Corners are softly rounded and get larger with the size of the object. Square album covers get 6px, buttons and inputs 8px, cards, rows and popovers 12px, and dialogs, the drawer's top edge and the login card 16px. Pills (avatar, genre chips, the search spinner) are fully round. Edges are 1px Hairline rings rather than borders, and nothing uses a heavy stroke.

The one illustrative shape is the **disc placeholder**: when a cover is missing or still loading, a Shelf Navy square shows a navy circle with a lime centre dot, like a record label seen from above. In grids the dot is dimmed to a lime wash, so a page of missing covers doesn't light up; in rows it stays lit.

## Components

Quiet and exact: small, compact controls that stay out of the covers' way, with lime kept for the one action that matters.

### Buttons
- **Shape:** gently rounded (8px), compact padding (6px 12px), text 0.875rem at weight 500, icon and label 6px apart.
- **Primary:** Phosphor Lime fill with Ink text. Use it once per context: "Rank as #n", "Save", "Log in", an empty state's next step. Disabled, it drops to Shelf Navy with Dust Grey text rather than a dim lime.
- **Quiet** (`btn-quiet`): Paper White text on a Hairline ring that fills lime on hover. For actions repeated across a grid or list ("Rank it", More / Less in Compare), so a page of covers isn't a page of lime.
- **Ghost:** no fill, Dust Grey text. Hover fills with Shelf Navy and brightens the text to Paper White. Add a Hairline ring when it needs to read as a button and not a bare icon (Cancel, Info, Shortlist).
- **Danger** (`btn-danger`): Warning Red fill with Ink text, for confirming a delete or unshare. The confirmation states exactly what goes (counts of ranked, shortlisted and shared). Menu items that lead to it are red text with a deep-red hover, never a red fill.
- **Focus:** a 2px lime outline with a 2px offset. **Disabled:** 50% opacity with a not-allowed cursor.

### Chips
- **Genre chips** in the info drawer: Phosphor Wash fill with lime text, 0.75rem at weight 500, fully round.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** Sleeve Navy with a Hairline ring.
- **Shadow Strategy:** none at rest (see Elevation & Depth).
- **Internal Padding:** 8px for ranked rows (12px on the right), 12px for grid cards.
- **Whole-card target:** the cover and meta together are one button that opens the info drawer. There's no separate Info control.
- **Card footer:** "Rank it" (quiet) plus Shortlist, side by side at every width (Shortlist becomes a bookmark icon under 420px). A ranked album shows one quiet "✓ Ranked #n" button that opens Move. Removing from a card is the trash icon, same as in the drawer. A card or row that just landed gets the fading lime ring.

### Inputs / Fields
- **Style:** Sleeve Navy fill, Hairline border, 8px radius, 1rem text, Shadow Grey placeholder. The main search input goes up to 1.125rem.
- **Focus:** the border turns lime with a 2px lime ring at 25%.
- **Error:** the border turns red at 60%, with the message in red-400 or red-300 below.
- **Select:** a styled input with a custom chevron. Number fields hide the native spinners and use small lime-hover arrows.

### Navigation
- **Header tabs:** Search, Ranking and Shortlist, each a compact pill tab in Dust Grey with a small 60%-opacity count. The list switcher lives on the page title (the ranking name, or "for {name}" on Shortlist), not in the header. The account avatar is neutral Shelf Navy, with the initial for members and a person icon for guests. `/` jumps to search and ⌘Z / Ctrl+Z undoes the last change; both are listed in the account menu. Menus portal to the body, so they're always sans, and follow the menu keyboard pattern (↑/↓, Home/End, Esc, Tab closes). The active tab is filled lime with Ink text. Hover fills with Shelf Navy.
- **Segmented control:** a Sleeve Navy track with a Hairline ring and 4px inset. The selected segment is a Shelf Navy pill with a Hairline ring. On the login card the track is Ink (`inset`).
- **Menus:** popovers in Shelf Navy, with the Float shadow and a lime ring at 30%. Menu items fill lime with Ink text on hover. The active item is lime text with a check mark.

### Ranked Row (signature)
This is the heart of the shelf. Each row has a 44px drag handle, the rank numeral (a button that opens Move), a cover-and-meta button that opens the drawer, and up/down arrows from 640px. **The Top Shelf Rule:** #1–3 get a larger lime numeral, a 72px cover and a larger title, with extra space after #3; everything below is 56px and quiet. Lists over 8 albums get a find bar. A row that has just landed or moved scrolls into view with a lime ring that fades over 2.4s. Drag works with pointer, touch and keyboard. While dragging, the row lifts (`shadow-lg`) and its ring turns lime.

### Placement Row (rank dialog)
Ranking has two modes, remembered between visits. **Compare** (the default from 4 albums) asks "Do you like X more than Y?" with both covers side by side, the new one ringed lime, and finds the slot by binary insertion in about log₂ n answers; ↑/← and ↓/→ answer from anywhere in the dialog, Take back undoes one. Answers survive closing the dialog, and once you've answered, a tap outside no longer closes it. When it lands, focus goes to the confirm button (never the number field on touch, which would raise the keyboard). **Pick a spot** leads with one instruction ("Tap where it goes") and shows the list with covers, the album as a lime-outlined Phosphor Wash row, and a final "Put it last" target. The number and find fields share one compact row; the drag grip is hidden on touch, where tap and the arrows do the job. Over 8 albums a find field jumps to a match. The same dialog moves an album that's already ranked. Its header names the list ("Rank in All-time"). It's anchored near the top of the viewport so it doesn't jump between steps. It's the clearest case of the One Lamp Rule.

### Dialogs and Drawer
These are native `<dialog>` elements in Sleeve Navy with a 16px radius and an Ink scrim at 50%, at most 32rem wide (24rem for small confirmations). Actions sit right-aligned in a footer separated by a hairline rule, with the primary one last. The album info drawer is also a native modal `<dialog>`: a bottom sheet below 640px (top corners 16px, up to 85% of the viewport height), a right-hand panel above, sliding in over 200ms. Its footer says where the album is ("Ranked #n of m") with Move and Remove, or offers Rank it / Shortlist. On shared pages it's read-only.

### Toast
One at a time, bottom centre, for 6 seconds (paused on hover or focus). It confirms every change to a list in words ("Illmatic ranked #4 of 12") and offers View and Undo as lime text buttons. Undo is why removing needs no confirmation step. With more than one list, it names the list ("ranked #4 of 12 in All-time"). A toast that follows a key press stays until dismissed (Esc), and Undo is also ⌘Z / Ctrl+Z until the next change. Announced politely to screen readers; slides in over 240ms, still with reduced motion.

## Do's and Don'ts

### Do:
- **Do** keep Phosphor Lime for the one current, primary or top-ranked thing on screen (The One Lamp Rule).
- **Do** let covers lead. Show them square, at 6px radius, with the disc placeholder while they load and a 300ms fade-in.
- **Do** build depth from Ink → Sleeve Navy → Shelf Navy plus Hairline rings. Use shadows only for menus, dialogs and dragged rows.
- **Do** use tabular figures for every rank, count and duration.
- **Do** keep controls compact (0.875rem, 6px 12px) and put the Fraunces serif only on names and titles.

### Don't:
- **Don't** add another accent hue, a gradient or a saturated surface. The covers are the colour.
- **Don't** give resting cards visible shadows, or add glow effects.
- **Don't** use Fraunces for buttons, labels, body copy or numbers.
- **Don't** add a light theme or light-mode leftovers. The system is dark-only.
- **Don't** use Warning Red for anything except destructive actions and validation errors.
