import { Q, flow, steps, table, vs, layers } from '../kit.js';

export default [
  Q('min-width-zero', 'A long word pushes a flex box out of the page, although it should shrink. Why?',
    'A flex item does not get smaller than its content, because its `min-width` is `auto`. Set `min-width: 0`, and it can shrink.',
    ['The same happens in grid. `1fr` means `minmax(auto, 1fr)`, so a wide table makes the column wider. Write `minmax(0, 1fr)`.',
      'This is also why `text-overflow: ellipsis` seems not to work in a flex row. The text has no reason to be cut, because its box simply grows.',
      'You find the guilty one quickly: give all elements an outline in the developer tools, and look for the one that is wider than the page. For long words and links, also add `overflow-wrap: anywhere`. `overflow-x: hidden` on the body only hides the problem.'],
    vs(['min-width: auto', 'As wide as the longest word', 'Pushes its neighbours out', 'Page scrolls sideways'], ['min-width: 0', 'May shrink', 'Text wraps or gets …', 'Page fits']),
    ['A table in a 1fr column makes the page too wide. Which column fixes it?', 'minmax(0, 1fr)', 'minmax(auto, 1fr)', 'minmax(1fr, 0)', 'Then the column may be smaller than its content, and the table can scroll inside.'],
    `.row { display: flex; gap: 1rem; }
.row .name {
  flex: 1;
  min-width: 0;              /* the important line */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.page { display: grid; grid-template-columns: 16rem minmax(0, 1fr); }`),
  Q('sticky-broken', 'position: sticky does nothing. What do you check?',
    'Three things: is `top` set, does a parent have `overflow`, and is the parent taller than the element?',
    ['Without `top` (or another side), the browser does not know where to stick.',
      'It sticks to the nearest parent that scrolls. If any parent has `overflow: hidden`, `auto` or `scroll`, that one counts, even if it never moves. `overflow: clip` cuts off in the same way, but does not become a scroll box.',
      'It never leaves its parent. If the parent is only as high as the element, there is no way to go. This happens often in flex and grid rows, because the items are stretched. `align-self: start` helps there. A sticky header can also hide the target of a link. `scroll-padding-top` on the page fixes that.'],
    flow([['top set?', 'if not, add it'], ['overflow on a parent?', 'use clip or remove it'], ['Parent high enough?', 'align-self: start'], ['It sticks', '']]),
    ['A parent has overflow: hidden to cut off a shadow, and sticky stops working. What is the smallest fix?', 'Use overflow: clip', 'Use z-index: 9999', 'Use position: fixed', 'clip cuts off as well, but does not create a scroll box.'],
    `html { scroll-padding-top: 5rem; }      /* links do not land under the header */
.layout { display: grid; grid-template-columns: 1fr 16rem; }
.sidebar {
  position: sticky;
  top: 1rem;
  align-self: start;                    /* otherwise as high as the row */
}`),
  Q('dark-mode', 'How do you add a dark mode to an existing site without writing every colour twice?',
    'Name colours by their job, such as `--surface` and `--text`, and set them once with `light-dark()`. The rest of the CSS stays the same.',
    ['`color-scheme: light dark` tells the browser that both exist. Scrollbars, form fields and the empty background then change too.',
      'If people can choose, set `color-scheme` on the root element to `light` or `dark`. `light-dark()` follows it. Set it in a small script in the head. Otherwise the page is white for a moment.',
      'Do not just turn the colours around. Pure white on pure black is hard to read, so use a dark grey. Shadows are hardly visible, so show higher layers with a lighter surface. Strong colours need to be softer. And check the contrast in both modes, because a colour that passes in one can fail in the other.'],
    table(['Name', 'Light', 'Dark'], [['--surface', '#ffffff', '#16181d'], ['--raised', '#f4f5f7', '#22252c'], ['--text', '#1a1c20', '#e8e9ec']]),
    ['Why name a colour --surface and not --white?', 'In dark mode, --white would be dark', 'Short names load faster', 'light-dark() needs names with a role', 'The name should describe the job, because the value changes.'],
    `:root {
  color-scheme: light dark;
  --surface: light-dark(#ffffff, #16181d);
  --raised:  light-dark(#f4f5f7, #22252c);
  --text:    light-dark(#1a1c20, #e8e9ec);
}
:root[data-theme="light"] { color-scheme: light; }
:root[data-theme="dark"]  { color-scheme: dark; }
body { background: var(--surface); color: var(--text); }`),
  Q('subgrid', 'Cards stand next to each other, but their titles, texts and buttons are not on the same lines. How do you fix this?',
    'Let each card use the rows of the outer grid with `grid-template-rows: subgrid`. Then the longest title decides the height for all titles in the row.',
    ['Without it, each card is its own grid and knows nothing about its neighbours. People then set fixed heights, which break with longer texts or another language.',
      'The card must span as many rows as it has parts: `grid-row: span 3`. The space between the rows comes from the outer grid, but you can change it in the card with `row-gap`.',
      'A form is another good use: all labels are then as wide as the longest one. If only the button has to be at the bottom, you do not need subgrid. A flex column with `margin-top: auto` on the button is enough.'],
    table(['Row', 'Card 1', 'Card 2'], [['Title', 'one line', 'two lines: both rows get higher'], ['Text', 'long', 'short'], ['Button', 'same line', 'same line']]),
    ['A card has a picture, a title, a text and a button. How many rows must it span for subgrid?', '4', '1', '2', 'One row for each part that should line up.'],
    `.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
  gap: 1.5rem;
}
.card {
  display: grid;
  grid-row: span 3;                 /* title, text, button */
  grid-template-rows: subgrid;
  row-gap: .5rem;
}`),
  Q('smooth-motion', 'A menu opens in small jumps on cheap phones. How do you make it smooth?',
    'Animate only `transform` and `opacity`. The graphics part of the browser can do these alone. `height`, `top` and `margin` make it calculate the page again for each picture.',
    ['For 60 pictures per second, there are about 16 ms for each one. A new layout of a large page easily takes longer.',
      'You want something to grow or change its place? Set the final layout at once, move it back with `transform`, and then animate that to zero. This trick is called FLIP. The View Transitions API does it for you with a few lines.',
      'Respect `prefers-reduced-motion`: large movements make some people feel sick. Replace them with a short fade. Do not put `will-change` on everything. Each layer needs memory, and cheap phones have little. Keep it short: 150 to 250 ms is enough for menus.'],
    table(['You animate', 'The browser must', 'Cost'], [['height, top, margin', 'layout, paint, composite', 'high'], ['background, color', 'paint, composite', 'medium'], ['transform, opacity', 'composite', 'low']]),
    ['A box should move 100 px to the right. What is the smoothest way?', 'transform: translateX(100px)', 'left: 100px', 'margin-left: 100px', 'It needs no new layout.'],
    `.menu {
  opacity: 0;
  transform: translateY(-.5rem);
  transition: opacity .18s ease-out, transform .18s ease-out;
}
.menu.is-open { opacity: 1; transform: none; }

@media (prefers-reduced-motion: reduce) {
  .menu { transform: none; transition: opacity .1s; }
}`),
];
