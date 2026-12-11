# Glass & Spring — a UI/UX guide for agents

> **What this is.** A design and motion system you can apply to any HTML site. It is taken from the **Finalists Atlas** project: its tokens, glass panels, rim light, spring physics, stroke icons and right-to-left handling. Everything here is brand-neutral.
>
> **Scripts.** English (and any Latin script) uses **IBM Plex Sans**. Arabic, Sorani Kurdish, Persian and Urdu use **IBM Plex Sans Arabic**. Labels, code and data use **IBM Plex Mono**. All three are free on **Google Fonts** under the SIL Open Font License.
>
> **For an agent.** Read sections 1–3 before writing any markup. Copy the five files in section 10 as they are and build on them. Before you call the page done, tick every box in section 11.

---

## 0. Quick start (60 seconds)

1. Create the five files from **section 10**: `tokens.css`, `components.css`, `icons.js`, `motion.js` and `index.html`.
2. Open `index.html`. You get the glass top bar, the sliding segment switch, the sun/moon theme toggle with its circular reveal, cards lit by the pointer, scroll reveal, a toast, a bottom dock, and an English ⇄ Arabic switch that mirrors the whole layout.
3. Change the accent colours in `tokens.css` (§2.1). Don't add colour literals anywhere else.

The scripts are classic scripts, not ES modules, so the page also works from `file://` with no server.

---

## 1. Principles (the rules behind every decision)

1. **Dark first, light as an equal.** The default theme is dark. A sun/moon button switches it, the choice is remembered, and it is applied *before first paint* so the page never flashes.
2. **One token file.** Every literal colour lives in `tokens.css` and is written once with `light-dark(light, dark)`. Components only use `var(--…)`. `light-dark()` takes colours only: build gradients and shadows *from* colour tokens.
3. **Glass is only for floating controls.** Use glass for the top bar, dock, popovers, menus and sheets. Put content (cards, tables, text) on solid or near-solid surfaces, because text on blur is hard to read.
4. **Depth comes from hairlines and light, not heavy shadow.** Use a 1 px rim, a soft ambient shadow, and a light that follows the pointer.
5. **Motion follows the person.** Things move because someone touched, scrolled or chose something. Nothing moves for decoration on a loop. Every animation can be interrupted mid-flight, and all of it stops under `prefers-reduced-motion`.
6. **Physics over keyframes for anything you can drag.** Draggable things (sheets, maps, thumbs) use real springs with velocity, rubber-banding past their limits, and momentum after a flick. Fire-and-forget appearances (toasts, menus, chips) use one short CSS curve.
7. **One curve.** Every CSS transition uses `--ease: cubic-bezier(.16, 1, .3, 1)` (a fast start and a long, soft settle). Durations come from a small set: **.2 s** (press, hover), **.3 s** (menus, toasts), **.42 s** (panels, switch thumb), **.6 s** (layout, bars, icon morphs), **.9 s** (scroll reveal).
8. **Big and tight, small and wide.** Headlines are large with negative tracking and tight leading. Labels are tiny, uppercase, mono and widely tracked. This applies to **Latin only**: Arabic script never gets letter-spacing or uppercase (§3.3).
9. **Two-tone headlines.** The first phrase is full ink and the rest is dimmed: *"Three shapes.* One order." At most one gradient-text phrase per view.
10. **English and Arabic are equals.** Use logical CSS properties (`inset-inline-start`, `margin-inline-end`, `padding-inline`) everywhere. Directional icons mirror in RTL. User-generated text gets `dir="auto"`.
11. **Accessible by default.** Meet WCAG 2.1 AA contrast. Show a visible `:focus-visible` ring. Add a skip link. Touch targets are at least 44 px on touch screens. Pair every status colour with a word or an icon. Give every canvas a text alternative. Respect `prefers-reduced-transparency`, `prefers-contrast: more` and `forced-colors`.
12. **Numbers line up.** Use `font-variant-numeric: tabular-nums` on every count, table column and stat.
13. **Content never hides without JS.** Scroll-reveal classes are *added by script*, so a page with JS off still shows everything.
14. **Text is text.** Insert user or data strings with `textContent` / `append(string)`, never `innerHTML`.
15. **Opening a panel never makes the picture jump.** Centre maps and canvases on the free area; panels slide over the content and don't reflow it.

---

## 2. Design tokens

### 2.1 Colour

| Token | Role |
|---|---|
| `--bg`, `--bg2` | Page background; inputs and wells |
| `--card`, `--cA`→`--cB` | Flat card; card top-to-bottom gradient |
| `--well` | A tile nested inside a card |
| `--ink`, `--ink2`, `--ink3` | Titles and numbers; body text; labels and metadata |
| `--rim`, `--sep` | 1 px card edge; dividers |
| `--accent`, `--on-accent` | Filled buttons and selected states; text on them (white, ≥ 5:1) |
| `--focus` | Links and the focus ring |
| `--c1` `--c2` `--c3` | Three signal/series colours (blue, orange, mint by default). Each has a text-safe tone in light mode. |
| `--glass*` | Frosted surfaces, their specular edge, and the light under the pointer |
| `--shine`, `--shineT`, `--glow` | Rim light core, rim light tint, and surface glow on cards |

Rules:
- White text goes only on `--accent`. Never put white text on mint or yellow.
- The three signal colours always appear in the same order: 1 → 2 → 3.
- Swap the hex values freely, but keep the `light-dark()` pairs and re-check contrast (AA: 4.5:1 for body text, 3:1 for large text and UI).

### 2.2 Shape, space and layout

| Token | Value | Use |
|---|---|---|
| `--r` | 22px | Cards |
| `--r-sm` | 14px | Nested tiles, inputs, menu items |
| `--r-lg` | 28px | Sheets, dialogs, panes |
| pill | 999px | Buttons, chips, switches, toasts, the dock |
| `--gap` | 12px | Gap between floating panels and the viewport edge |
| `--max` | 1180px | Content width |
| base unit | 4px | All spacing is a multiple of it |

### 2.3 Type scale (Latin)

| Use | Size / weight | Tracking | Leading |
|---|---|---|---|
| Display | `clamp(2.6rem, 6vw, 5rem)` / 600 | −0.03em | 0.95 |
| H1 | `clamp(2rem, 4vw, 3.2rem)` / 600 | −0.025em | 1.05 |
| H2 | 1.6rem / 600 | −0.02em | 1.15 |
| H3 / card title | 1.1rem / 600 | −0.01em | 1.3 |
| Body | 15–16px / 400 | 0 | 1.5 |
| Small / note | 12.5px / 400 | 0 | 1.45 |
| Section label (`.sh`) | 11.5px / 700 sans, uppercase | 0.06em | 1.3 |
| Eyebrow (`.eyebrow`) | 11.5px / 600 **mono**, uppercase | 0.16em | 1.4 |
| Big stat | 34–40px / 700, tabular | −0.02em | 1 |

---

## 3. Fonts: IBM Plex from Google Fonts

### 3.1 Load them (put this in `<head>`, before your CSS)

```html
<!-- IBM Plex: Sans for Latin, Sans Arabic for Arabic/Kurdish/Persian, Mono for labels and code. Free, SIL OFL. -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap">
```

- Get or preview them at **https://fonts.google.com/specimen/IBM+Plex+Sans**, **https://fonts.google.com/specimen/IBM+Plex+Sans+Arabic** and **https://fonts.google.com/specimen/IBM+Plex+Mono**.
- `display=swap` shows text at once in a fallback font, then swaps to Plex.
- Google serves each family in `unicode-range` subsets, so an English-only page never downloads the Arabic glyphs.
- **Offline or privacy-sensitive sites:** download the families from Google Fonts (the "Get font" → "Download all" button) or from https://github.com/IBM/plex. Then self-host the `.woff2` files with your own `@font-face` rules that keep the same `unicode-range` split, and ship the OFL licence text alongside them.

### 3.2 Font stacks (already in `tokens.css`)

```css
:root{
  --font-latin:"IBM Plex Sans";
  --font-arabic:"IBM Plex Sans Arabic";
  --font-mono:"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace;
  /* Latin first: Arabic letters inside English text fall through to Plex Arabic */
  --font:var(--font-latin),var(--font-arabic),system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;
}
/* Arabic-script documents: Arabic face first, so shaping, digits and punctuation come from Plex Arabic */
:root:is([lang|=ar],[lang|=ckb],[lang|=fa],[lang|=ur]){
  --font:var(--font-arabic),var(--font-latin),system-ui,sans-serif;
}
```

### 3.3 Arabic-script rules (non-negotiable)

```css
/* Any element in an Arabic-script language */
:lang(ar),:lang(ckb),:lang(fa),:lang(ur){
  letter-spacing:0 !important;   /* tracking breaks the joins between letters */
  text-transform:none !important;/* there is no uppercase */
  font-family:var(--font-arabic),var(--font-latin),sans-serif;
  line-height:1.85;              /* tall ascenders and descenders, dots and marks need room */
}
:is(h1,h2,h3,.display,.h1,.h2,.h3):is(:lang(ar),:lang(ckb),:lang(fa),:lang(ur)){line-height:1.45;font-weight:600}
/* Mono labels have no Arabic glyphs: in RTL they become the sans face, still small, never tracked */
:is(.eyebrow,.sh,code,kbd):is(:lang(ar),:lang(ckb),:lang(fa),:lang(ur)){font-family:var(--font-arabic),sans-serif}
```

- Set `lang` and `dir` on `<html>` (`<html lang="ar" dir="rtl">`, or `lang="ckb"` for Sorani). For a mixed block inside a page, set both on that block.
- Don't use `font-style: italic` or synthetic bold for Arabic. Use real weights 400/500/600/700.
- Arabic body text often needs about 1px more `font-size` than Latin to look the same size.
- Write each language properly. Never shrink one language into a footnote under the other.

---

## 4. Motion system

### 4.1 CSS motion

| Thing | Duration | What moves |
|---|---|---|
| Button press | .2s | `transform: scale(.97)` on `:active` |
| Hover background | .2s | Background only |
| Primary button hover | .3s | `translateY(-1px)` + wider coloured glow |
| Chip / tag appears | .34s | `@keyframes grow`: scale .82 → 1, fade in |
| Menu / popover / toast | .22–.3s | `@keyframes form`: 6px down + scale .985 → rest |
| Side panel opens | .42s | `@keyframes slide`: 24px from the inline-end edge |
| Segment thumb | .42s | `transform` + `width` follow the pressed button |
| Card hover | .5s | `translateY(-3px)`, rim brightens |
| Bars / data change | .6s | `width` / `flex` grow (never jump) |
| Theme icon morph | .6s | Moon shadow slides over the sun, rays fold in |
| Theme switch | .52s | View Transition: a circle grows from the button |
| Scroll reveal | .9s | 22px up + scale .985 + 6px blur → crisp; staggered 70ms |

```css
@keyframes grow {from{opacity:0;transform:scale(.82)}}
@keyframes form {from{opacity:0;transform:translateY(-6px) scale(.985)}}
@keyframes slide{from{opacity:0;transform:translateX(24px)}}
[dir=rtl] .pane.on{animation-name:slide-rtl}
@keyframes slide-rtl{from{opacity:0;transform:translateX(-24px)}}
```

### 4.2 Spring physics (JS)

Use semi-implicit Euler integration with **fixed 8 ms sub-steps**, so one slow frame never makes a spring explode. Clamp `dt` to 50 ms, so a tab that comes back from the background doesn't jump.

| Preset | `[stiffness, damping]` | Use |
|---|---|---|
| `gentle` | `[120, 20]` | Camera moves and large layout moves; slow and calm |
| `snappy` | `[260, 26]` | Bottom sheets, snapping, toggles; quick, little overshoot |
| `dots` | `[70, 13.5]` | Many small things settling (points in a chart); slightly bouncy |

Gesture constants (tuned by hand, keep them):

| Constant | Value | Meaning |
|---|---|---|
| Drag threshold | 4px mouse / 8px touch | Below this a press is a tap, not a drag |
| Long press | 480ms | On touch, opens the context menu |
| Double tap | 330ms | The window for the second tap |
| Rubber band | 0.22 | Past a limit, the element moves 22% of the finger's distance |
| Velocity smoothing | `v = 0.6·v + 0.4·sample` | So the last jittery frame doesn't decide a flick |
| Stale flick | 90ms | If the finger stopped this long before lifting, velocity counts as 0 |
| Projection | `aim = pos + v·0.18` | Where a flick *would* land; snap to the nearest stop to that point |
| Fling friction | `v *= e^(−4.2·dt)` | Momentum glide after a pan |
| Zoom | Sprung on **log scale** | Zooming in and zooming out feel the same speed |
| Settle epsilon | 0.0005 | Under this the spring snaps to target and stops its frame loop |

### 4.3 Light

- **Card rim light:** a 1.5px masked ring and a wide faint radial glow follow the pointer (`--mx`, `--my`).
- **Tilt:** cards narrower than 520px tilt up to ±2.5° toward the pointer (fine pointers only).
- **Glass proximity:** glass panels within 130px of the pointer light up under it (`--gx`, `--gy`, `--lit` from 0 to 1).
- **Touch:** touch has no hover, so the light flashes where the finger lands and fades after 650ms.
- **Always off** under reduced motion, `prefers-contrast: more` and `forced-colors`.

---

## 5. Icons

- A **24×24 grid**, **stroke only**, `stroke-width: 1.9` at the default 17px render size (about 1.5px at 24px). Round caps and round joins. Colour is `currentColor`.
- Every icon is decorative (`aria-hidden="true"`). The button around it carries the label as visible text, `aria-label` or `title`.
- Icons that point a direction (back, next, undo, chevrons) get the class `dirn` and mirror in RTL.
- Need more icons? **Lucide** (https://lucide.dev) uses the same grammar: 24px grid, round stroke, `currentColor`. Set its `stroke-width` to 1.9 to match.

The set below comes from the project (`icons.js` in §10 holds them all):

| Name | Means | | Name | Means |
|---|---|---|---|---|
| `search` | Find | | `table` | Table view |
| `close` | Close / remove | | `map` | Map view |
| `undo` | Undo, back (`dirn`) | | `graph` | Graph / network |
| `plus` `minus` | Zoom, add | | `charts` | Charts |
| `chev` | Expand, collapse | | `ask` | Chat / ask |
| `fit` | Fit to screen | | `care` | Warning (triangle) |
| `area` | Lasso / select area | | `link` | Open in new tab |
| `hide` `show` | Collapse / expand panel | | `down` | Download |
| `group` `team` | People, groups | | `city` | Place pin |
| `skill` | Star / skill | | `similar` | Overlap / similar |
| `lang` | Language switch | | `space` | Scatter / embedding |

```html
<!-- Inline use, no JS -->
<button class="btn" type="button" aria-label="Search">
  <svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4"/></svg>
</button>
<!-- Or with icons.js: <span data-icon="search"></span> is replaced at load time -->
```

The **sun/moon theme icon** is a single drawing: a disc, eight rays, and a masked "shadow" circle. In dark mode the shadow slides over the disc to make a crescent and the rays rotate and fold away. It is built in `motion.js` (`Motion.themeIcon()`).

---

## 6. Components (all in `components.css`)

| Class | What it is |
|---|---|
| `.glass` / `.glass.thick` | A frosted floating surface with a specular edge and pointer light. Falls back to solid when blur is unsupported or reduced transparency is requested. |
| `.card` | The content surface: gradient fill, rim, soft shadow, rim light. Add `.flat` for no shadow. |
| `.btn` `.btn.pri` `.btn.soft` | Pill buttons. Transparent by default; `.pri` is filled with the accent; `.soft` is tinted. |
| `.switch` + `.thumb` + `.swb` | A segmented control whose thumb *slides* (via JS) to the pressed button. |
| `.chip` | A filled tag that pops in with `grow`. |
| `.toast` | A pill message from the bottom, `role="status"`, gone after 4.2s. |
| `.menu` / `.mi` | A context or popover menu, solid glass, `form` animation. |
| `.tip` | A pointer tooltip that flips to stay on screen. |
| `.pane` | A side panel; slides in from the inline-end edge. On phones it becomes a bottom sheet (`Motion.Sheet`). |
| `.dock` | A bottom-centred glass toolbar of icon buttons. |
| `.bars` / `.bar` | Horizontal data bars with tabular numbers and an animated width. |
| `.tablewrap` | A scrolling table with a sticky header, hover rows and tabular numbers. |
| `.eyebrow`, `.sh`, `.dim`, `.grad` | Mono label, section label, dimmed second phrase, gradient text. |
| `.skip` | The skip link, visible on focus. |
| `[data-reveal]` | Reveals on scroll (JS adds `.rv`, then `.in`). |

Layout pattern for app-like pages: a **fixed glass top bar** (made of "islands": brand, switch, search, actions) with `--gap` from the edges, **side panes** below it, a **dock** at the bottom centre, and toasts above the dock. For content pages, use the same top bar over a normal scrolling column of width `--max`.

---

## 7. Bilingual and RTL checklist

- Set `<html lang="…" dir="…">`. Switch both together.
- Use logical properties everywhere: `margin-inline-start`, `padding-inline`, `inset-inline-end`, `border-inline-start`, `text-align: start`. Never use `left`/`right` for layout. (The tooltip and context menu are the exception: they follow the pointer's physical position.)
- Mirror only *directional* icons (`.dirn`). Leave search, close, plus and the like as they are.
- Put numbers and code in `<bdi>` or `dir="ltr"` inside RTL text when their order matters, such as phone numbers and versions.
- Give user and data text `dir="auto"`.
- Never apply `.eyebrow` tracking or uppercase to Arabic. The CSS in §3.3 enforces this.
- Test both directions at 360px, 768px and 1440px widths.

---

## 8. Accessibility and preference media queries

```css
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media (prefers-reduced-transparency:reduce){.glass{background:var(--glass-solid);backdrop-filter:none}}
@media (prefers-contrast:more){.glass{border-color:var(--ink3)}.glass::before,.glass::after,.card::before,.card::after{display:none}}
@media (forced-colors:active){.grad{background:none;color:CanvasText}}
@media (pointer:coarse){.btn,.swb,.mi,.chip{min-height:44px}.btn{min-width:44px}}
```

JS checks `Motion.still()` (reduced motion). When it is true, springs jump straight to their target and force layouts settle off-screen in one go.

---

## 9. Do / Don't

| Do | Don't |
|---|---|
| Use one curve (`--ease`) and the duration set | Mix `ease-in-out`, `linear` and bespoke curves |
| Use springs for things you drag, CSS for things that appear | Run CSS keyframes on something under a finger |
| Use glass for floating controls | Put long text on glass |
| Write colour literals only in `tokens.css` | Hard-code `#fff` in a component |
| Use logical properties | Use `margin-left` / `left:` for layout |
| Keep Arabic at letter-spacing 0 | Use uppercase or tracked Arabic labels |
| Use tabular numbers | Let proportional digits jiggle as counts change |
| Pair status colour with a word or icon | Show red/green meaning by colour alone |
| Animate `transform` / `opacity` | Animate `top`, `left` or `height` (except a sheet's sprung `--sheet` var) |

---

## 10. The code — copy these five files

### 10.1 `tokens.css`

```css
/* tokens.css — every literal colour lives here. One file, two themes.
   light-dark() takes COLOURS only; build gradients and shadows from these tokens. */
:root{
  color-scheme:light dark;

  /* surfaces */
  --bg:    light-dark(#F5F6F8,#070709);
  --bg2:   light-dark(#FFFFFF,#0B0B0E);
  --card:  light-dark(#FFFFFF,#111115);
  --cA:    light-dark(#FFFFFF,#17171C);
  --cB:    light-dark(#FFFFFF,#111115);
  --well:  light-dark(#EEF1F6,#0C0C10);

  /* ink */
  --ink:   light-dark(#111114,#FFFFFF);
  --ink2:  light-dark(#44474F,#C4C6CE);
  --ink3:  light-dark(#5F636D,#9A9CA6);

  /* lines and shadow */
  --rim:   light-dark(rgba(10,26,46,.12),rgba(255,255,255,.09));
  --sep:   light-dark(rgba(10,26,46,.10),rgba(255,255,255,.08));
  --shc:   light-dark(rgba(0,0,0,.05),transparent);
  --shc2:  light-dark(rgba(0,0,0,.07),transparent);
  --sh-lift:light-dark(rgba(0,0,0,.10),rgba(0,0,0,.6));
  --sh-float:rgba(0,0,0,.25);

  /* action */
  --accent:    #1A66DB;                       /* white on it = 5.3:1 */
  --on-accent: #FFFFFF;
  --accent-glow:rgba(26,102,219,.6);
  --focus:     light-dark(#0A5BC4,#6AA8FF);

  /* three signals, always in this order; the light value is text-safe */
  --c1: light-dark(#1A66DB,#3D8BFF);
  --c2: light-dark(#C2410C,#FF7A45);
  --c3: light-dark(#00805A,#2EE6A8);
  --warn: light-dark(#8A5A00,#F7C843);

  /* glass */
  --glass:       light-dark(rgba(255,255,255,.64),rgba(18,18,24,.58));
  --glass-thick: light-dark(rgba(255,255,255,.84),rgba(18,18,24,.80));
  --glass-solid: light-dark(#FBFCFE,#15151B);
  --glass-edge:  light-dark(rgba(10,26,46,.11),rgba(255,255,255,.14));
  --glass-hi:    light-dark(rgba(255,255,255,.95),rgba(255,255,255,.10));
  --glass-spec:  light-dark(rgba(255,255,255,1),rgba(255,255,255,.34));
  --glass-spec2: light-dark(rgba(255,255,255,.6),rgba(255,255,255,.08));
  --glass-shade: light-dark(rgba(0,0,0,.08),rgba(0,0,0,.45));
  --glass-press: light-dark(rgba(26,102,219,.09),rgba(255,255,255,.09));
  --glass-blur:  24px;
  --beam:        light-dark(rgba(26,102,219,.13),rgba(120,180,255,.18));   /* light under the pointer */
  --beam-rim:    light-dark(rgba(26,102,219,.6),rgba(255,255,255,.85));

  /* card light */
  --shine:  light-dark(rgba(26,102,219,.55),rgba(255,255,255,.95));
  --shineT: light-dark(rgba(0,128,90,.35),rgba(61,139,255,.45));
  --glow:   light-dark(rgba(26,102,219,.06),rgba(255,255,255,.07));
  --scrim:  light-dark(rgba(0,0,0,.28),rgba(0,0,0,.6));

  /* motion */
  --ease: cubic-bezier(.16,1,.3,1);

  /* shape and layout */
  --r:22px; --r-sm:14px; --r-lg:28px; --gap:12px; --max:1180px; --bar-h:52px;

  /* type */
  --font-latin:"IBM Plex Sans";
  --font-arabic:"IBM Plex Sans Arabic";
  --font-mono:"IBM Plex Mono",ui-monospace,SFMono-Regular,Menlo,monospace;
  --font:var(--font-latin),var(--font-arabic),system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;

  /* background mesh strength */
  --mesh:16%;
}
:root[data-theme=light]{color-scheme:light;--mesh:9%}
:root[data-theme=dark]{color-scheme:dark}
:root:is([lang|=ar],[lang|=ckb],[lang|=fa],[lang|=ur]){--font:var(--font-arabic),var(--font-latin),system-ui,sans-serif}
```

> `light-dark()` works in Chrome/Edge 123+, Safari 17.5+ and Firefox 120+. For older browsers, duplicate the variables in `:root[data-theme=light]{…}` / `:root[data-theme=dark]{…}` blocks.

### 10.2 `components.css`

```css
/* components.css — Glass & Spring components. Needs tokens.css. */
*,*::before,*::after{box-sizing:border-box}
html{font-family:var(--font);color:var(--ink);background:var(--bg);-webkit-text-size-adjust:100%;scroll-behavior:smooth}
body{margin:0;min-height:100dvh;font-size:15px;line-height:1.5;
  background:
    radial-gradient(60% 50% at 30% 15%,color-mix(in srgb,var(--c1) var(--mesh),transparent),transparent 60%),
    radial-gradient(50% 45% at 85% 30%,color-mix(in srgb,var(--c3) calc(var(--mesh)*.75),transparent),transparent 60%),
    radial-gradient(45% 45% at 60% 90%,color-mix(in srgb,var(--c2) calc(var(--mesh)*.75),transparent),transparent 60%),
    var(--bg);
  background-attachment:fixed}
h1,h2,h3,p{margin:0}
button,input,select,textarea{font:inherit;color:inherit}
code,pre,kbd,samp{font-family:var(--font-mono)}
[hidden]{display:none!important}
::selection{background:color-mix(in srgb,var(--focus) 30%,transparent)}

/* ---------- type ---------- */
.display{font-size:clamp(2.6rem,6vw,5rem);font-weight:600;letter-spacing:-.03em;line-height:.95}
.h1{font-size:clamp(2rem,4vw,3.2rem);font-weight:600;letter-spacing:-.025em;line-height:1.05}
.h2{font-size:1.6rem;font-weight:600;letter-spacing:-.02em;line-height:1.15}
.h3{font-size:1.1rem;font-weight:600;letter-spacing:-.01em;line-height:1.3}
.lead{font-size:1.08rem;color:var(--ink2);max-width:60ch}
.note{font-size:12.5px;line-height:1.45;color:var(--ink3)}
.dim{color:var(--ink3)}
.sh{font-size:11.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--ink3);line-height:1.3}
.eyebrow{font:600 11.5px/1.4 var(--font-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--ink3)}
.grad{background:linear-gradient(100deg,var(--c1) 0%,var(--c2) 52%,var(--c3) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;padding-inline-end:.06em}
.num,.stat b{font-variant-numeric:tabular-nums}
.stat b{display:block;font-size:40px;font-weight:700;letter-spacing:-.02em;line-height:1}

/* Arabic script: no tracking, no uppercase, more leading */
:lang(ar),:lang(ckb),:lang(fa),:lang(ur){letter-spacing:0!important;text-transform:none!important;font-family:var(--font-arabic),var(--font-latin),sans-serif;line-height:1.85}
:is(h1,h2,h3,.display,.h1,.h2,.h3):is(:lang(ar),:lang(ckb),:lang(fa),:lang(ur)){line-height:1.45}
:is(.eyebrow,.sh,code,kbd):is(:lang(ar),:lang(ckb),:lang(fa),:lang(ur)){font-family:var(--font-arabic),sans-serif}

/* ---------- focus and skip ---------- */
:is(a,button,input,select,textarea,summary,[tabindex]):focus-visible{outline:2px solid var(--focus);outline-offset:2px}
a{color:var(--focus)}
.skip{position:fixed;z-index:200;inset-inline-start:12px;top:-80px;padding:10px 16px;border-radius:12px;background:var(--accent);color:var(--on-accent);text-decoration:none;font-weight:600}
.skip:focus{top:12px}

/* ---------- icons ---------- */
.i{width:17px;height:17px;flex:none;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
[dir=rtl] .i.dirn{transform:scaleX(-1)}

/* ---------- glass: floating controls only ---------- */
.glass{--lit:0;position:relative;
  background:radial-gradient(260px circle at var(--gx,50%) var(--gy,0%),color-mix(in srgb,var(--beam) calc(var(--lit)*100%),transparent),transparent 70%),var(--glass);
  -webkit-backdrop-filter:blur(var(--glass-blur)) saturate(180%);backdrop-filter:blur(var(--glass-blur)) saturate(180%);
  border:1px solid var(--glass-edge);
  box-shadow:inset 0 1px 0 var(--glass-hi),0 12px 34px var(--glass-shade),0 1px 3px var(--glass-shade)}
.glass.thick{background:radial-gradient(260px circle at var(--gx,50%) var(--gy,0%),color-mix(in srgb,var(--beam) calc(var(--lit)*100%),transparent),transparent 70%),var(--glass-thick)}
/* specular edge (::before) and pointer-lit edge (::after): 1px rings made with a mask */
.glass::before,.glass::after{content:"";position:absolute;inset:-1px;border-radius:inherit;padding:1px;pointer-events:none;
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.glass::before{background:linear-gradient(155deg,var(--glass-spec) 0%,transparent 30%,transparent 68%,var(--glass-spec2) 100%)}
.glass::after{padding:1.5px;opacity:var(--lit);background:radial-gradient(190px circle at var(--gx,50%) var(--gy,0%),var(--beam-rim),transparent 72%);transition:opacity .35s var(--ease)}
@supports not ((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.glass,.glass.thick{background:var(--glass-solid)}}

/* ---------- card: the content surface, with rim light ---------- */
.card{position:relative;isolation:isolate;padding:20px;border-radius:var(--r);border:1px solid var(--rim);
  background:linear-gradient(180deg,var(--cA),var(--cB));
  box-shadow:0 1px 2px var(--shc),0 10px 30px var(--shc2);
  transition:transform .5s var(--ease),box-shadow .5s var(--ease),border-color .5s var(--ease)}
.card.flat{box-shadow:none}
.card::before,.card::after{content:"";position:absolute;pointer-events:none;border-radius:inherit;opacity:0;transition:opacity .45s var(--ease)}
.card::before{inset:-1px;padding:1.5px;z-index:2;
  background:radial-gradient(300px circle at var(--mx,50%) var(--my,0%),var(--shine),var(--shineT) 35%,transparent 70%);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.card::after{inset:0;z-index:-1;background:radial-gradient(520px circle at var(--mx,50%) var(--my,0%),var(--glow),transparent 55%)}
.card.lit::before,.card.lit::after{opacity:1}
@media (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference){
  .card.lit{box-shadow:0 2px 4px var(--shc),0 22px 50px var(--sh-lift);border-color:color-mix(in srgb,var(--ink) 18%,transparent)}
  .card.tilt.lit{transform:perspective(1100px) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) translateY(-3px)}
}
@media (hover:none){.card.lit{transform:scale(.992);transition:transform .25s var(--ease)}}
.well{padding:12px 14px;border-radius:var(--r-sm);background:var(--well)}

/* ---------- buttons ---------- */
.btn{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:38px;min-width:38px;padding:0 12px;border:0;border-radius:999px;
  background:transparent;color:var(--ink);font-weight:600;font-size:13.5px;cursor:pointer;white-space:nowrap;text-decoration:none;
  transition:background .2s var(--ease),transform .2s var(--ease),box-shadow .3s var(--ease)}
.btn:hover{background:var(--glass-press)}
.btn:active{transform:scale(.97)}
.btn.soft{background:var(--glass-press);border:1px solid var(--glass-edge)}
.btn.pri{background:var(--accent);color:var(--on-accent);padding-inline:18px;box-shadow:0 4px 14px -6px var(--accent-glow)}
.btn.pri:hover:not([disabled]){background:color-mix(in srgb,var(--accent) 88%,#000);box-shadow:0 8px 24px -8px var(--accent-glow);transform:translateY(-1px)}
.btn.pri:active:not([disabled]){transform:scale(.97)}
.btn[disabled]{opacity:.35;cursor:default}
.btn[aria-pressed=true]{background:var(--accent);color:var(--on-accent)}

/* ---------- segmented switch with a sliding thumb ---------- */
.switch{position:relative;display:inline-flex;padding:3px;border-radius:999px;background:var(--glass-press)}
.thumb{position:absolute;left:0;inset-block:3px;width:0;border-radius:999px;background:var(--accent);
  transition:transform .42s var(--ease),width .42s var(--ease)}
.swb{position:relative;display:inline-flex;align-items:center;gap:6px;min-height:32px;padding:0 12px;border:0;border-radius:999px;background:none;
  color:var(--ink2);font-weight:600;font-size:13.5px;cursor:pointer;white-space:nowrap;transition:color .3s var(--ease)}
.swb:hover{color:var(--ink)}
.swb[aria-pressed=true]{color:var(--on-accent)}

/* ---------- chips ---------- */
.chip{display:inline-flex;align-items:center;gap:7px;min-height:32px;padding:0 10px 0 13px;border:0;border-radius:999px;
  background:var(--accent);color:var(--on-accent);font-weight:600;font-size:13px;cursor:pointer;animation:grow .34s var(--ease)}
.chip .i{width:13px;height:13px}
.badge{display:inline-flex;align-items:center;gap:6px;min-height:26px;padding:0 10px;border-radius:999px;font-size:12.5px;font-weight:600;border:1px solid var(--rim);background:var(--card)}
.badge.ok{color:var(--c3)}.badge.warn{color:var(--warn)}.badge.bad{color:var(--c2)}

/* ---------- inputs ---------- */
.field{display:grid;gap:6px;font-size:13px;font-weight:600;color:var(--ink2)}
.input{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid var(--glass-edge);background:var(--bg2);font-size:14.5px;font-weight:500;color:var(--ink);transition:border-color .2s var(--ease)}
.input::placeholder{color:var(--ink3)}
.input:focus{border-color:var(--focus);outline:none;box-shadow:0 0 0 3px color-mix(in srgb,var(--focus) 25%,transparent)}
kbd{font:600 11px var(--font);color:var(--ink3);border:1px solid var(--glass-edge);border-radius:6px;padding:1px 6px}

/* ---------- top bar, islands, dock ---------- */
.topbar{position:fixed;z-index:40;inset:var(--gap) var(--gap) auto;display:flex;gap:10px;pointer-events:none}
.topbar>*{pointer-events:auto}
.isle{display:flex;align-items:center;gap:4px;height:var(--bar-h);padding:0 7px;border-radius:calc(var(--bar-h)/2);flex:none}
.isle.grow{flex:1;min-width:0}
.isle:focus-within{border-color:var(--focus)}
.bare{all:unset;flex:1;min-width:0;min-height:40px;font:500 14.5px var(--font);color:var(--ink)}
.bare::placeholder{color:var(--ink3)}
.brand{display:flex;align-items:center;gap:10px;padding-inline:12px 8px;font-weight:700;letter-spacing:-.01em}
.brand svg{width:26px;height:26px}
.dock{position:fixed;z-index:25;bottom:var(--gap);left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:2px;padding:5px;border-radius:999px}
.gsep{width:1px;align-self:stretch;margin:7px 2px;background:var(--glass-edge)}

/* ---------- panes and sheets ---------- */
.pane{position:fixed;z-index:30;top:calc(var(--bar-h) + 2*var(--gap));inset-inline-end:var(--gap);width:min(384px,calc(100vw - 2*var(--gap)));
  max-height:calc(100dvh - var(--bar-h) - 3*var(--gap));overflow:auto;padding:18px;border-radius:var(--r-lg);visibility:hidden}
.pane.on{visibility:visible;animation:slide .42s var(--ease)}
[dir=rtl] .pane.on{animation-name:slide-rtl}
.grab{display:none}
@media (max-width:680px){
  .pane{top:auto;bottom:0;inset-inline:0;width:auto;max-height:none;height:var(--sheet,0px);border-radius:var(--r-lg) var(--r-lg) 0 0;animation:none!important;padding-top:6px}
  .grab{display:grid;place-items:center;width:100%;height:28px;border:0;background:none;cursor:grab;touch-action:none}
  .grab i{width:38px;height:5px;border-radius:3px;background:var(--ink3);opacity:.5}
}

/* ---------- menus, tooltips, toasts, dialogs ---------- */
.menu{position:fixed;z-index:95;min-width:220px;padding:6px;border-radius:20px;display:grid;background:var(--glass-solid);border:1px solid var(--glass-edge);
  box-shadow:0 12px 34px var(--glass-shade);animation:form .22s var(--ease)}
.mi{display:flex;align-items:center;gap:10px;min-height:38px;padding:0 12px;border:0;border-radius:14px;background:none;font-weight:600;font-size:13.5px;text-align:start;cursor:pointer}
.mi:hover,.mi:focus-visible{background:var(--glass-press)}
.mi[disabled]{opacity:.35;cursor:default}
.menu hr{width:calc(100% - 24px);margin:5px 12px;border:0;border-top:1px solid var(--sep)}
.tip{position:fixed;z-index:90;left:0;top:0;max-width:320px;padding:9px 13px;border-radius:14px;font-size:12.5px;color:var(--ink2);display:grid;gap:1px;pointer-events:none;visibility:hidden;
  background:var(--glass-solid);border:1px solid var(--glass-edge);box-shadow:0 12px 34px var(--glass-shade)}
.tip.on{visibility:visible}.tip b{color:var(--ink);font-size:13.5px}
.toasts{position:fixed;z-index:99;bottom:84px;inset-inline:0;display:grid;justify-items:center;gap:8px;pointer-events:none;padding-inline:16px}
.toast{padding:11px 18px;border-radius:999px;background:var(--accent);color:var(--on-accent);font-size:13.5px;font-weight:600;box-shadow:0 10px 30px var(--sh-float);animation:form .3s var(--ease);text-align:center}
dialog{width:min(640px,calc(100vw - 32px));max-height:86dvh;padding:24px;border:1px solid var(--rim);border-radius:var(--r-lg);background:var(--glass-solid);color:var(--ink)}
dialog[open]{animation:form .3s var(--ease)}
dialog::backdrop{background:var(--scrim)}

/* ---------- data ---------- */
.bars{display:grid;gap:4px}
.bar{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) 40px;gap:10px;align-items:center;min-height:30px;font-size:13.5px}
.bar span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bar i{height:10px;border-radius:5px;background:var(--glass-press)}
.bar u{display:block;height:100%;width:var(--v,0%);border-radius:5px;background:var(--c1);transition:width .6s var(--ease)}
.bar b{text-align:end;font-variant-numeric:tabular-nums}
.tablewrap{overflow:auto;max-height:70dvh;border-radius:var(--r);border:1px solid var(--rim);background:var(--card)}
.tablewrap table{border-collapse:separate;border-spacing:0;width:100%;font-size:13.5px}
.tablewrap :is(th,td){text-align:start;padding:9px 13px;border-bottom:1px solid var(--sep);background:var(--card);white-space:nowrap}
.tablewrap thead th{position:sticky;top:0;z-index:1;font-size:12px;font-weight:600;color:var(--ink3)}
.tablewrap tbody tr:hover td{background:color-mix(in srgb,var(--ink) 6%,var(--card))}
.tablewrap td.num{text-align:end}

/* ---------- scrollbars (fine pointers only) ---------- */
@media (hover:hover) and (pointer:fine) and (forced-colors:none){
  .scroll::-webkit-scrollbar,.tablewrap::-webkit-scrollbar,.pane::-webkit-scrollbar{width:12px;height:12px}
  .scroll::-webkit-scrollbar-thumb,.tablewrap::-webkit-scrollbar-thumb,.pane::-webkit-scrollbar-thumb{border:3px solid transparent;border-radius:999px;background:color-mix(in srgb,var(--ink3) 55%,transparent) padding-box}
  .scroll::-webkit-scrollbar-track,.tablewrap::-webkit-scrollbar-track,.pane::-webkit-scrollbar-track{background:transparent;margin-block:20px}
}

/* ---------- theme icon (sun <-> moon) ---------- */
.sunmoon{width:22px;height:22px;overflow:visible}
.sunmoon .disc{fill:currentColor;transform-origin:12px 12px;transform:scale(.55);transition:transform .6s var(--ease)}
.sunmoon .cut{transform:translate(15px,-13px);transition:transform .6s var(--ease)}
.sunmoon .rays{stroke:currentColor;stroke-width:1.9;stroke-linecap:round;transform-origin:12px 12px;transition:transform .6s var(--ease),opacity .4s var(--ease)}
[data-now=dark] .sunmoon .disc{transform:scale(1)}
[data-now=dark] .sunmoon .cut{transform:translate(4.6px,-3.6px)}
[data-now=dark] .sunmoon .rays{transform:rotate(-70deg) scale(.4);opacity:0}
::view-transition-old(root),::view-transition-new(root){animation:none;mix-blend-mode:normal}
::view-transition-new(root){z-index:1}

/* ---------- reveal on scroll (classes are added by JS only) ---------- */
@media (prefers-reduced-motion:no-preference){
  .rv{opacity:0;transform:translateY(22px) scale(.985);filter:blur(6px);transition:opacity .9s var(--ease),transform .9s var(--ease),filter .9s var(--ease);transition-delay:var(--d,0ms)}
  .rv.in{opacity:1;transform:none;filter:none}
  .card.rv.in{transition:opacity .9s var(--ease) var(--d,0ms),transform .6s var(--ease),filter .9s var(--ease) var(--d,0ms),box-shadow .6s var(--ease),border-color .4s}
}

/* ---------- keyframes ---------- */
@keyframes grow{from{opacity:0;transform:scale(.82)}}
@keyframes form{from{opacity:0;transform:translateY(-6px) scale(.985)}}
@keyframes slide{from{opacity:0;transform:translateX(24px)}}
@keyframes slide-rtl{from{opacity:0;transform:translateX(-24px)}}

/* ---------- preferences ---------- */
@media (pointer:coarse){.btn,.swb,.mi,.chip{min-height:44px}.btn{min-width:44px}}
@media (prefers-reduced-transparency:reduce){.glass,.glass.thick{background:var(--glass-solid);-webkit-backdrop-filter:none;backdrop-filter:none}}
@media (prefers-contrast:more){.glass{border-color:var(--ink3)}.glass::before,.glass::after,.card::before,.card::after{display:none}}
@media (forced-colors:active){.grad{background:none;color:CanvasText}.thumb{background:Highlight}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
@media print{.topbar,.dock,.toasts,.pane{display:none}.card{box-shadow:none;break-inside:avoid}}
```

### 10.3 `icons.js`

```js
/* icons.js — 24×24, stroke-only, round caps, currentColor. Classic script: window.Icons.
   Use: Icons.svg("search") returns an <svg class="i">; <span data-icon="search"></span> is swapped at load. */
(function () {
  const P = {
    search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4",
    close: "M6 6l12 12M18 6L6 18",
    undo: "M8.5 5L4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3",
    plus: "M12 5v14M5 12h14",
    minus: "M5 12h14",
    chev: "M7 10l5 5 5-5",
    next: "M10 7l5 5-5 5",
    hide: "M5 5h14v14H5zM10 5v14M16.5 9.5L14 12l2.5 2.5",
    show: "M5 5h14v14H5zM10 5v14M14 9.5l2.5 2.5-2.5 2.5",
    area: "M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M11 4h2M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 11v2M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M13 20h-2M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M4 13v-2",
    fit: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
    table: "M4 5h16v14H4zM4 10h16M10 10v9",
    map: "M9 4L3.5 6.5v13L9 17l6 2.5 5.5-2.5V4L15 6.5zM9 4v13M15 6.5v13",
    space: "M7 8.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 10.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM6.5 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM14.5 20a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 13.5h.01",
    charts: "M4 5c8 0 8 9 16 9M4 10c8 0 8 9 16 9M4 19c6 0 7-14 16-14",
    graph: "M6 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM8.3 6.8l7.4 2.5M6.3 8.5l1.3 7M9.9 16.4l6.3-4.6",
    ask: "M5 5h14a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 19 16h-7l-4.5 4v-4H5a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 5 5zM8 9.5h8M8 12.5h5",
    care: "M12 4L3 19.5h18zM12 10v4M12 17h.01",
    link: "M10 14l8-8M13 5h6v6M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10",
    down: "M12 4v11M7 10.5l5 5 5-5M5 20h14",
    group: "M12 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM5.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18.5 20a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM11 8l-4.5 7M13 8l4.5 7M8 17.5h8",
    city: "M12 21s6.5-5.8 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.2 12 21 12 21zM12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
    skill: "M12 4l2.5 5.2 5.7.8-4.1 4 1 5.7-5.1-2.7-5.1 2.7 1-5.7-4.1-4 5.7-.8z",
    team: "M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 19.5c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5M15.5 4.8a3.5 3.5 0 0 1 0 6.4M17.5 14.5c2.1.7 3.5 2.6 3.5 5",
    similar: "M9 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM15 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z",
    lang: "M4 6h9M8.5 4v2M11 6c-.8 3.5-3 6.2-6.5 8M6 9c1 2 2.8 3.8 5 5M12 20l4-10 4 10M13.5 17h5",
  };
  const DIRECTIONAL = new Set(["undo", "next", "link"]);   // mirrored in RTL
  const NS = "http://www.w3.org/2000/svg";
  function svg(name) {
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("class", DIRECTIONAL.has(name) ? "i dirn" : "i");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("aria-hidden", "true");
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", P[name] || "");
    s.append(p);
    return s;
  }
  function hydrate(root = document) { root.querySelectorAll("[data-icon]").forEach((n) => n.replaceWith(svg(n.dataset.icon))); }
  window.Icons = { svg, hydrate, paths: P };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => hydrate()); else hydrate();
})();
```

### 10.4 `motion.js`

```js
/* motion.js — light and physics. Classic script: window.Motion.
   Motion follows what the person does, can always be interrupted, and stops when they ask for less motion. */
(function () {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  const still = () => media.matches;

  /* ---------- springs: semi-implicit Euler in fixed 8 ms steps, so a slow frame never explodes ---------- */
  const SPRING = { gentle: [120, 20], snappy: [260, 26], dots: [70, 13.5] };   // [stiffness, damping]
  /** Advance springs on object o. keys: [[posKey, velKey, targetKey], ...]. Returns true while anything still moves. */
  function springStep(o, keys, [k, c], dt) {
    let moving = false;
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (const [p, v, t] of keys) {
      for (let i = 0; i < n; i++) { o[v] += (k * (o[t] - o[p]) - c * o[v]) * h; o[p] += o[v] * h; }
      if (Math.abs(o[v]) < 0.0005 && Math.abs(o[t] - o[p]) < 0.0005) { o[p] = o[t]; o[v] = 0; } else moving = true;
    }
    return moving;
  }

  /** One sprung number. apply(value) is called every frame, e.g. (v) => el.style.setProperty("--x", v + "px"). */
  class SpringValue {
    constructor(value, apply, preset = SPRING.snappy) { this.s = { p: value, v: 0, t: value }; this.apply = apply; this.preset = preset; this.frame = 0; apply(value); }
    get value() { return this.s.p; }
    get target() { return this.s.t; }
    /** Retarget at any time, even mid-flight: velocity is kept, so motion stays continuous. */
    to(t, { velocity, now = false } = {}) {
      this.s.t = t;
      if (velocity != null) this.s.v = velocity;
      if (now || still()) return this.set(t);
      this.run();
    }
    set(v) { this.stop(); this.s.p = this.s.t = v; this.s.v = 0; this.apply(v); }
    stop() { cancelAnimationFrame(this.frame); this.frame = 0; }
    run() {
      if (this.frame) return;
      let last = performance.now();
      const tick = (t) => {
        const dt = Math.min(0.05, (t - last) / 1000); last = t;     // clamp: a background tab never makes it jump
        const on = springStep(this.s, [["p", "v", "t"]], this.preset, dt);
        this.apply(this.s.p);
        this.frame = on ? requestAnimationFrame(tick) : 0;
      };
      this.frame = requestAnimationFrame(tick);
    }
  }

  /* ---------- gesture maths ---------- */
  /** Past a limit, things move only 22% of the finger's distance. */
  const rubber = (x, min, max, k = 0.22) => (x > max ? max + (x - max) * k : x < min ? min - (min - x) * k : x);
  /** Where a flick would come to rest. */
  const project = (pos, velocity, t = 0.18) => pos + velocity * t;
  /** Index of the stop nearest to aim. */
  const nearest = (stops, aim) => stops.reduce((b, s, i) => (Math.abs(s - aim) < Math.abs(stops[b] - aim) ? i : b), 0);

  /* ---------- a phone bottom sheet that follows the finger and springs to the nearest height ---------- */
  class Sheet {
    /** box: the .pane element. stops(): heights in px, smallest first. close(): called when pulled below the first stop. */
    constructor(box, stops, { close = null, onChange = () => {} } = {}) {
      Object.assign(this, { box, stops, close, onChange, at: 0, drag: null, skip: false });
      this.h = new SpringValue(0, (v) => box.style.setProperty("--sheet", `${Math.max(0, v)}px`), SPRING.snappy);
      const grab = box.querySelector(".grab");
      box.addEventListener("pointerdown", (e) => {
        if (e.button || !e.target.closest(".grab")) return;
        this.h.stop(); this.skip = false;
        this.drag = { id: e.pointerId, y: e.clientY, h: this.h.value, on: false, last: [e.clientY, performance.now()], v: 0 };
        try { grab.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
      });
      addEventListener("pointermove", (e) => {
        const d = this.drag;
        if (!d || d.id !== e.pointerId) return;
        if (!d.on && Math.abs(e.clientY - d.y) < 6) return;
        d.on = this.skip = true;
        const now = performance.now(), hs = this.heights();
        d.v = 0.6 * d.v + 0.4 * ((d.last[0] - e.clientY) / Math.max(1, now - d.last[1])) * 1000; d.last = [e.clientY, now];
        this.h.set(rubber(d.h + d.y - e.clientY, this.close ? 0 : hs[0], hs.at(-1)));
      });
      const end = (e) => {
        const d = this.drag;
        if (!d || d.id !== e.pointerId) return;
        this.drag = null;
        if (!d.on) return;
        const v = performance.now() - d.last[1] > 90 ? 0 : d.v, aim = project(this.h.value, v), hs = this.heights();
        if (this.close && aim < hs[0] * 0.6) return this.close();
        this.go(nearest(hs, aim), { velocity: v });
      };
      addEventListener("pointerup", end); addEventListener("pointercancel", end);
      grab?.addEventListener("click", () => { if (this.skip) { this.skip = false; return; } this.go(this.at > 0 ? 0 : 1); });
      grab?.addEventListener("keydown", (e) => { const k = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); this.go(Math.max(0, Math.min(this.stops().length - 1, this.at + k))); } });
    }
    heights() { return this.stops().map((h) => Math.round(Math.min(h, innerHeight - 96))); }
    go(i, { velocity, now = false } = {}) {
      const was = this.at; this.at = i;
      this.box.classList.toggle("up", i > 0);
      this.box.querySelector(".grab")?.setAttribute("aria-expanded", String(i > 0));
      this.h.to(this.heights()[i], { velocity, now });
      if (was !== i) this.onChange(i);
    }
  }

  /* ---------- light: rim light and tilt on cards, glass lights up near the pointer ---------- */
  function startLight({ cards = ".card", glass = ".glass", tiltMax = 520 } = {}) {
    if (still()) return;
    let lit = null, frame = 0, ev = null;
    const off = (c) => { if (c) { c.classList.remove("lit", "tilt"); c.style.removeProperty("--rx"); c.style.removeProperty("--ry"); } };
    const paint = () => {
      frame = 0;
      const { clientX: x, clientY: y, target } = ev, c = target.closest?.(cards);
      if (c !== lit) { off(lit); lit = c; if (c) { c.classList.toggle("tilt", c.offsetWidth < tiltMax); c.classList.add("lit"); } }
      if (c) {
        const r = c.getBoundingClientRect(), px = x - r.left, py = y - r.top;
        c.style.setProperty("--mx", `${px}px`); c.style.setProperty("--my", `${py}px`);
        if (c.classList.contains("tilt")) {
          c.style.setProperty("--ry", `${((px / r.width - 0.5) * 5).toFixed(2)}deg`);
          c.style.setProperty("--rx", `${(-(py / r.height - 0.5) * 5).toFixed(2)}deg`);
        }
      }
      for (const g of document.querySelectorAll(glass)) {
        const r = g.getBoundingClientRect(), dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
        const near = Math.max(0, 1 - Math.hypot(dx, dy) / 130);
        if (near || +g.style.getPropertyValue("--lit") > 0) { g.style.setProperty("--gx", `${x - r.left}px`); g.style.setProperty("--gy", `${y - r.top}px`); g.style.setProperty("--lit", near.toFixed(2)); }
      }
    };
    addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; ev = e; frame ||= requestAnimationFrame(paint); }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => { off(lit); lit = null; document.querySelectorAll(glass).forEach((g) => g.style.setProperty("--lit", 0)); });
    addEventListener("scroll", () => { if (lit && !lit.matches(":hover")) { off(lit); lit = null; } }, { passive: true, capture: true });
    addEventListener("pointerdown", (e) => {          // touch has no hover: light where the finger lands, then fade
      if (e.pointerType === "mouse") return;
      const c = e.target.closest?.(`${cards},${glass}`);
      if (!c) return;
      const r = c.getBoundingClientRect(), x = `${e.clientX - r.left}px`, y = `${e.clientY - r.top}px`;
      for (const [k, v] of [["--mx", x], ["--my", y], ["--gx", x], ["--gy", y], ["--lit", 1]]) c.style.setProperty(k, v);
      c.classList.add("lit");
      setTimeout(() => { c.classList.remove("lit"); c.style.setProperty("--lit", 0); }, 650);
    }, { passive: true });
  }

  /* ---------- theme: one drawing that is a sun or a moon, and a circular reveal ---------- */
  let maskN = 0;
  function themeIcon() {
    const NS = "http://www.w3.org/2000/svg", id = `moon-cut-${++maskN}`;
    const ns = (tag, a) => { const n = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) n.setAttribute(k, v); return n; };
    const svg = ns("svg", { viewBox: "0 0 24 24", class: "sunmoon", "aria-hidden": "true" });
    const mask = ns("mask", { id });
    mask.append(ns("rect", { x: 0, y: 0, width: 24, height: 24, fill: "#fff" }), ns("circle", { class: "cut", cx: 12, cy: 12, r: 6.3, fill: "#000" }));
    const rays = ns("g", { class: "rays" });
    for (let i = 0; i < 8; i++) rays.append(ns("line", { x1: 12, y1: 1.9, x2: 12, y2: i % 2 ? 3.6 : 4.2, transform: `rotate(${i * 45} 12 12)` }));
    svg.append(mask, ns("circle", { class: "disc", cx: 12, cy: 12, r: 8.4, mask: `url(#${id})` }), rays);
    return svg;
  }
  /** Run change(); where the browser allows it, the new theme spreads out from the button in a circle. */
  function spreadTheme(button, change) {
    if (still() || !document.startViewTransition || document.querySelector("dialog[open]")) return change();
    const r = button.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.startViewTransition(change).ready.then(() => document.documentElement.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] },
      { duration: 520, easing: "cubic-bezier(.2,.8,.2,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
  }
  /** Wire a <button> as the theme toggle. The pre-paint script in <head> has already set data-theme. */
  function themeButton(button, key = "theme") {
    const root = document.documentElement, now = () => (root.dataset.theme === "light" ? "light" : "dark");
    const sync = () => { button.dataset.now = now(); button.setAttribute("aria-label", now() === "dark" ? "Switch to light theme" : "Switch to dark theme"); };
    button.prepend(themeIcon()); sync();
    button.addEventListener("click", () => spreadTheme(button, () => {
      root.dataset.theme = now() === "dark" ? "light" : "dark";
      try { localStorage.setItem(key, root.dataset.theme); } catch { /* private window */ }
      sync();
    }));
  }

  /* ---------- segmented switch: the thumb slides to the pressed button ---------- */
  function segmented(sw, onPick = () => {}) {
    const thumb = sw.querySelector(".thumb"), btns = [...sw.querySelectorAll(".swb")];
    const place = () => { const on = sw.querySelector(".swb[aria-pressed=true]"); if (on) { thumb.style.width = `${on.offsetWidth}px`; thumb.style.transform = `translateX(${on.offsetLeft}px)`; } };
    btns.forEach((b) => b.addEventListener("click", () => { btns.forEach((x) => x.setAttribute("aria-pressed", String(x === b))); place(); onPick(b.dataset.v, b); }));
    sw.addEventListener("keydown", (e) => {                   // arrow keys move along the group, mirrored in RTL
      const rtl = getComputedStyle(sw).direction === "rtl", k = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
      if (!k) return; const i = btns.indexOf(document.activeElement); if (i < 0) return;
      e.preventDefault(); const n = btns[(i + k + btns.length) % btns.length]; n.focus(); n.click();
    });
    new ResizeObserver(place).observe(sw);
    document.fonts?.ready.then(place);
    thumb.style.transition = "none"; place(); thumb.offsetWidth; thumb.style.transition = "";   // first placement is instant
    return place;
  }

  /* ---------- reveal on scroll, staggered; content is visible without JS ---------- */
  function reveal(selector = "[data-reveal]") {
    const els = [...document.querySelectorAll(selector)];
    if (still() || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    els.forEach((el) => { const i = [...el.parentElement.children].filter((c) => c.matches(selector)).indexOf(el); el.style.setProperty("--d", `${(i % 6) * 70}ms`); el.classList.add("rv"); io.observe(el); });
  }

  /* ---------- small UI helpers (text is always inserted as text, never as HTML) ---------- */
  function toast(text, ms = 4200) {
    let box = document.getElementById("toasts");
    if (!box) { box = document.createElement("div"); box.id = "toasts"; box.className = "toasts"; box.setAttribute("role", "status"); box.setAttribute("aria-live", "polite"); document.body.append(box); }
    const t = document.createElement("div"); t.className = "toast"; t.dir = "auto"; t.textContent = text; box.append(t);
    setTimeout(() => t.remove(), ms);
  }
  /** Show a tooltip near (x, y) that flips to stay on screen. */
  function tip(node, x, y, title, lines = []) {
    node.replaceChildren(Object.assign(document.createElement("b"), { textContent: title }), ...lines.map((l) => Object.assign(document.createElement("span"), { textContent: l, dir: "auto" })));
    node.classList.add("on");
    const w = node.offsetWidth, h = node.offsetHeight;
    node.style.left = `${Math.max(8, x + 16 + w > innerWidth - 8 ? x - w - 14 : x + 16)}px`;
    node.style.top = `${Math.max(8, y + 16 + h > innerHeight - 8 ? y - h - 14 : y + 16)}px`;
  }

  /* ---------- advanced: a canvas camera with sprung, log-scale zoom and flick momentum ---------- */
  class Camera {
    constructor(redraw) { Object.assign(this, { x: 0, y: 0, z: 1, vx: 0, vy: 0, vz: 0, tx: 0, ty: 0, tz: 0, l: 0, frame: 0, redraw, glide: null, min: 0.02, max: 40 }); }
    to(x, y, z, now = still()) {
      z = Math.max(this.min, Math.min(this.max, z)); this.glide = null;
      Object.assign(this, { tx: x, ty: y, tz: Math.log(z), l: Math.log(this.z) });
      if (now) { Object.assign(this, { x, y, z, l: this.tz, vx: 0, vy: 0, vz: 0 }); this.redraw(); } else this.run();
    }
    hold() { cancelAnimationFrame(this.frame); this.frame = 0; this.glide = null; this.vx = this.vy = this.vz = 0; }
    fling(vx, vy) { if (still() || Math.hypot(vx, vy) * this.z < 60) return; this.glide = { vx, vy }; this.run(); }
    run() {
      if (this.frame) return;
      let last = performance.now();
      const tick = (t) => {
        const dt = Math.min(0.05, (t - last) / 1000); last = t; let on;
        if (this.glide) {
          const f = Math.exp(-4.2 * dt);
          this.x += this.glide.vx * dt; this.y += this.glide.vy * dt; this.glide.vx *= f; this.glide.vy *= f;
          on = Math.hypot(this.glide.vx, this.glide.vy) * this.z > 6; if (!on) this.glide = null;
        } else {
          const s = this.z;   // springs run in screen pixels, so they settle at the same speed at any zoom
          const o = { x: this.x * s, y: this.y * s, tx: this.tx * s, ty: this.ty * s, vx: this.vx, vy: this.vy, l: this.l * 400, tl: this.tz * 400, vz: this.vz };
          on = springStep(o, [["x", "vx", "tx"], ["y", "vy", "ty"], ["l", "vz", "tl"]], SPRING.gentle, dt);
          Object.assign(this, { x: o.x / s, y: o.y / s, vx: o.vx, vy: o.vy, vz: o.vz, l: o.l / 400 });
          this.z = Math.exp(this.l);
          if (!on) { this.x = this.tx; this.y = this.ty; this.z = Math.exp(this.tz); }
        }
        this.redraw();
        this.frame = on ? requestAnimationFrame(tick) : 0;
      };
      this.frame = requestAnimationFrame(tick);
    }
  }

  window.Motion = { still, SPRING, springStep, SpringValue, rubber, project, nearest, Sheet, startLight, themeIcon, spreadTheme, themeButton, segmented, reveal, toast, tip, Camera };
})();
```

### 10.5 `index.html` — the starter page

```html
<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>Glass &amp; Spring starter</title>
<!-- 1. Theme before first paint: dark by default, remembered choice wins. -->
<script>try{document.documentElement.dataset.theme=localStorage.getItem("theme")||"dark"}catch(e){document.documentElement.dataset.theme="dark"}</script>
<!-- 2. IBM Plex from Google Fonts -->
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;600&display=swap">
<!-- 3. The system -->
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="components.css">
<style>
  main{max-width:var(--max);margin-inline:auto;padding:calc(var(--bar-h) + 56px) 20px 140px;display:grid;gap:56px}
  .hero{display:grid;gap:16px;padding-block:40px 8px}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}
  .row{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
  .card .h3{margin-block:6px 8px}
  @media (max-width:680px){.topbar .hide-sm{display:none}}
</style>
</head>
<body>
<a class="skip" href="#main" data-en="Skip to content" data-ar="انتقل إلى المحتوى">Skip to content</a>

<header class="topbar">
  <div class="isle glass thick brand">
    <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2" fill="var(--c1)"/><rect x="13" y="3" width="8" height="8" rx="4" fill="var(--c3)"/><rect x="3" y="13" width="18" height="8" rx="2" fill="var(--c2)"/></svg>
    <span data-en="Studio" data-ar="ستوديو">Studio</span>
  </div>
  <div class="isle glass thick hide-sm">
    <div class="switch" role="group" aria-label="View">
      <i class="thumb" aria-hidden="true"></i>
      <button class="swb" type="button" data-v="cards" aria-pressed="true"><span data-icon="table"></span><span data-en="Cards" data-ar="بطاقات">Cards</span></button>
      <button class="swb" type="button" data-v="map" aria-pressed="false"><span data-icon="map"></span><span data-en="Map" data-ar="خريطة">Map</span></button>
      <button class="swb" type="button" data-v="graph" aria-pressed="false"><span data-icon="graph"></span><span data-en="Graph" data-ar="شبكة">Graph</span></button>
    </div>
  </div>
  <div class="isle glass thick grow" style="padding-inline:14px">
    <span data-icon="search"></span>
    <input class="bare" type="search" aria-label="Search" placeholder="Search" data-ph-en="Search" data-ph-ar="ابحث">
    <kbd class="hide-sm">/</kbd>
  </div>
  <div class="isle glass thick">
    <button class="btn" type="button" id="langBtn" aria-label="العربية"><span data-icon="lang"></span><span id="langLabel">ع</span></button>
    <button class="btn" type="button" id="themeBtn"></button>
  </div>
</header>

<main id="main" tabindex="-1">
  <section class="hero">
    <p class="eyebrow" data-en="01 // Design system" data-ar="٠١ — نظام التصميم">01 // Design system</p>
    <h1 class="display"><span data-en="Calm surfaces." data-ar="أسطح هادئة.">Calm surfaces.</span> <span class="dim" data-en="Motion that follows you." data-ar="وحركة تتبعك.">Motion that follows you.</span></h1>
    <p class="lead" data-en="Glass for controls, solid cards for content, springs for anything you can drag, and IBM Plex for English and Arabic alike." data-ar="زجاج لأدوات التحكم، وبطاقات صلبة للمحتوى، ونوابض لكل ما يمكن سحبه، وخط IBM Plex للعربية والإنجليزية على حد سواء.">Glass for controls, solid cards for content, springs for anything you can drag, and IBM Plex for English and Arabic alike.</p>
    <div class="row">
      <button class="btn pri" type="button" id="toastBtn"><span data-en="Show a toast" data-ar="أظهر إشعارًا">Show a toast</span> <span data-icon="next"></span></button>
      <button class="btn soft" type="button" id="paneBtn"><span data-icon="show"></span><span data-en="Open details" data-ar="افتح التفاصيل">Open details</span></button>
      <span class="badge ok">✓ <span data-en="Saved" data-ar="محفوظ">Saved</span></span>
      <span class="badge warn">! <span data-en="Due soon" data-ar="قريبًا">Due soon</span></span>
    </div>
  </section>

  <section class="grid" aria-label="Cards">
    <article class="card" data-reveal>
      <p class="sh" data-en="Light" data-ar="الضوء">Light</p>
      <h2 class="h3" data-en="The rim follows your pointer" data-ar="الحافة تتبع المؤشر">The rim follows your pointer</h2>
      <p class="note" data-en="Small cards tilt up to 2.5°. On touch, the light blooms where you tap." data-ar="البطاقات الصغيرة تميل حتى ٢٫٥°. وعند اللمس يتوهج الضوء حيث تنقر.">Small cards tilt up to 2.5°. On touch, the light blooms where you tap.</p>
    </article>
    <article class="card stat" data-reveal>
      <p class="sh" data-en="Numbers" data-ar="الأرقام">Numbers</p>
      <b class="num">1,248</b>
      <p class="note" data-en="Tabular digits keep columns still." data-ar="الأرقام الجدولية تبقي الأعمدة ثابتة.">Tabular digits keep columns still.</p>
    </article>
    <article class="card" data-reveal>
      <p class="sh" data-en="Data" data-ar="البيانات">Data</p>
      <div class="bars" style="margin-top:10px">
        <div class="bar"><span data-en="Erbil" data-ar="أربيل">Erbil</span><i><u style="--v:80%"></u></i><b>40</b></div>
        <div class="bar"><span data-en="Baghdad" data-ar="بغداد">Baghdad</span><i><u style="--v:56%"></u></i><b>28</b></div>
        <div class="bar"><span data-en="Basra" data-ar="البصرة">Basra</span><i><u style="--v:36%"></u></i><b>18</b></div>
      </div>
    </article>
    <article class="card" lang="ckb" dir="rtl" data-reveal>
      <p class="sh">کوردی</p>
      <h2 class="h3">هەموو شتێک لە شوێنی خۆیدایە</h2>
      <p class="note">پیتی IBM Plex Sans Arabic بۆ کوردی و عەرەبی، بێ بۆشایی نێوان پیتەکان.</p>
    </article>
  </section>

  <section class="tablewrap" aria-label="Table" data-reveal>
    <table>
      <thead><tr><th data-en="Name" data-ar="الاسم">Name</th><th data-en="City" data-ar="المدينة">City</th><th class="num" data-en="Score" data-ar="النتيجة">Score</th></tr></thead>
      <tbody>
        <tr><td dir="auto">Alex Example</td><td data-en="Erbil" data-ar="أربيل">Erbil</td><td class="num">92.4</td></tr>
        <tr><td dir="auto">سارا نموونە</td><td data-en="Duhok" data-ar="دهوك">Duhok</td><td class="num">88.0</td></tr>
        <tr><td dir="auto">Bilal Sample</td><td data-en="Basra" data-ar="البصرة">Basra</td><td class="num">79.15</td></tr>
      </tbody>
    </table>
  </section>
</main>

<aside class="pane glass thick" id="pane" aria-label="Details">
  <button class="grab" type="button" aria-label="Resize details" aria-expanded="false"><i></i></button>
  <div class="row" style="justify-content:space-between">
    <h2 class="h3" data-en="Details" data-ar="التفاصيل">Details</h2>
    <button class="btn" type="button" id="paneClose" aria-label="Close"><span data-icon="close"></span></button>
  </div>
  <p class="note" style="margin-top:8px" data-en="On a phone this is a bottom sheet: drag the handle, flick it, or use the arrow keys." data-ar="على الهاتف تصبح هذه لوحة سفلية: اسحب المقبض أو اقذفه أو استخدم مفاتيح الأسهم.">On a phone this is a bottom sheet: drag the handle, flick it, or use the arrow keys.</p>
  <div class="well" style="margin-top:14px"><p class="eyebrow">Spring // snappy [260, 26]</p></div>
</aside>

<nav class="dock glass thick" aria-label="Tools">
  <button class="btn" type="button" aria-label="Zoom in"><span data-icon="plus"></span></button>
  <button class="btn" type="button" aria-label="Zoom out"><span data-icon="minus"></span></button>
  <span class="gsep"></span>
  <button class="btn" type="button" aria-label="Fit"><span data-icon="fit"></span></button>
  <button class="btn" type="button" aria-label="Download"><span data-icon="down"></span></button>
</nav>

<div class="toasts" id="toasts" role="status" aria-live="polite"></div>

<script src="icons.js"></script>
<script src="motion.js"></script>
<script>
  const $ = (s) => document.querySelector(s);
  Motion.themeButton($("#themeBtn"));
  Motion.segmented($(".switch"), (v) => Motion.toast(document.documentElement.lang === "ar" ? `العرض: ${v}` : `View: ${v}`));
  Motion.reveal();
  Motion.startLight();

  // Side pane on wide screens, bottom sheet on phones
  const pane = $("#pane"), phone = () => innerWidth <= 680;
  const sheet = new Motion.Sheet(pane, () => [140, Math.round(innerHeight * 0.6)], { close: () => closePane() });
  function openPane() { pane.classList.add("on"); if (phone()) { sheet.h.set(0); sheet.go(1); } }
  function closePane() { if (phone()) { sheet.h.to(0); setTimeout(() => pane.classList.remove("on"), 350); } else pane.classList.remove("on"); }
  $("#paneBtn").onclick = openPane; $("#paneClose").onclick = closePane;
  addEventListener("keydown", (e) => { if (e.key === "Escape") closePane(); if (e.key === "/" && document.activeElement.tagName !== "INPUT") { e.preventDefault(); $("input[type=search]").focus(); } });

  $("#toastBtn").onclick = () => Motion.toast(document.documentElement.lang === "ar" ? "تم الحفظ — كل شيء في مكانه." : "Saved — everything is in its place.");

  // English <-> Arabic: swap text and flip the whole layout with lang + dir
  $("#langBtn").onclick = () => {
    const root = document.documentElement, ar = root.lang !== "ar";
    root.lang = ar ? "ar" : "en"; root.dir = ar ? "rtl" : "ltr";
    document.querySelectorAll("[data-en]").forEach((n) => { n.textContent = ar ? n.dataset.ar : n.dataset.en; });
    document.querySelectorAll("[data-ph-en]").forEach((n) => { n.placeholder = ar ? n.dataset.phAr : n.dataset.phEn; });
    $("#langLabel").textContent = ar ? "EN" : "ع";
    $("#langBtn").setAttribute("aria-label", ar ? "English" : "العربية");
    dispatchEvent(new Event("resize"));     // the switch thumb re-measures
  };
</script>
</body>
</html>
```

---

## 11. Agent checklist — tick every box before calling it done

- [ ] The IBM Plex Sans, Sans Arabic and Mono `<link>` tags from Google Fonts are in `<head>` (or the fonts are self-hosted with their OFL licence).
- [ ] The pre-paint theme script comes before any stylesheet; dark is the default; the choice persists.
- [ ] No colour literals outside `tokens.css`; every colour is a `light-dark()` pair.
- [ ] Glass is used only on floating controls; content sits on `.card` / solid surfaces.
- [ ] Every transition uses `var(--ease)` and a duration from the set (.2 / .3 / .42 / .6 / .9 s).
- [ ] Draggable things use `Motion.SpringValue` / `Motion.Sheet` (springs, rubber band, flick projection), not CSS keyframes.
- [ ] `prefers-reduced-motion` turns off all animation (CSS) and makes springs jump (`Motion.still()`).
- [ ] Icons: 24 grid, stroke 1.9, round caps, `currentColor`, `aria-hidden`; directional ones have `.dirn`.
- [ ] Every icon-only button has an `aria-label`.
- [ ] `<html lang dir>` is set; layout uses only logical properties; the page looks right at `dir="rtl"`.
- [ ] Arabic and Kurdish text has letter-spacing 0, no uppercase, line-height ≥ 1.45 for headings and 1.85 for body.
- [ ] Contrast is AA in **both** themes; there is a visible focus ring; a skip link; 44px targets on touch.
- [ ] Numbers use `tabular-nums`.
- [ ] User and data strings are inserted as text (`textContent`), with `dir="auto"`.
- [ ] Scroll-reveal content is visible with JS disabled.
- [ ] Tested at 360px, 768px and 1440px widths, in light and dark, LTR and RTL.

---

*IBM Plex is © IBM Corp., licensed under the SIL Open Font License 1.1, and served free by Google Fonts. The patterns in this guide come from the Finalists Atlas project. Don't reuse any third-party logo or brand colours with them: bring your own identity through `tokens.css`.*
