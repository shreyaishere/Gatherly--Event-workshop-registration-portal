# CSS Box Model & Layout Architecture — Gatherly

This document explains how the CSS Box Model is applied across the Gatherly Event & Workshop Registration Portal, using `.event-card` in `css/components.css` as the primary reference element.

---

## 1. Global Sizing Strategy: `box-sizing: border-box`

In `css/style.css`:

```css
*,
*::before,
*::after {
  box-sizing: border-box;
}
```

By setting `box-sizing: border-box` globally, an element's declared `width` and `height` include its **content area**, **padding**, and **border** (excluding only external `margin`). This prevents unexpected horizontal overflow inside CSS Grid tracks (`repeat(3, minmax(0, 1fr))`) and responsive mobile containers at `360px` and `390px`.

---

## 2. Anatomy of `.event-card` in the CSS Box Model

From `css/components.css`:

```css
.event-card {
  display: flex;
  flex-direction: column;
  background-color: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 1.25rem; /* 20px all around */
  margin: 0;        /* spacing controlled by CSS Grid gap: 1.75rem (28px) */
}
```

### Layer Breakdown

1. **Content Area**: Holds the event cover image (`.event-card-image-wrap`), metadata line, heading, description, availability facts grid, and action buttons. Inside a 3-column desktop grid inside `.container` (`max-width: 1240px`, `32px` left/right padding, `28px` grid gap), a single card's outer width is approximately `373px`. Under `border-box`, the content width is `373px - (2 × 20px padding) - (2 × 1px border) = 331px`.
2. **Padding**: `1.25rem` (`20px`) on all four sides creates clear internal breathing room between the card text/image and the hairline border.
3. **Border**: `1px solid var(--color-border)` defines a crisp structural boundary without heavy drop-shadow clutter.
4. **Margin**: Set to `0` on `.event-card` itself so CSS Grid `gap: 1.75rem` (`28px`) manages uniform inter-card gutters cleanly; internal child blocks like `.event-card-image-wrap` and `.event-card-facts` use `margin-bottom: 1rem` (`16px`) for vertical rhythm.

### Total Element Dimension Calculation

With `box-sizing: border-box`:

- **Total Rendered Box Width** = Declared/Grid Track Width (`~373px` on 1440px desktop)
- **Content Width** = `Total Width − Padding-Left − Padding-Right − Border-Left − Border-Right` = `373 − 20 − 20 − 1 − 1 = 331px`
- **Space Occupied in Grid** = `Total Box Width + Grid Gap` (`373px + 28px`)

Compare with `content-box` (browser default): if `width: 373px` were applied under `content-box`, the card would expand to `373 + 40 + 2 = 415px`, breaking the 3-column alignment and causing horizontal overflow on narrower viewports.

---

## 3. How to Capture a Genuine Chrome DevTools Box Model Screenshot

Do **not** fabricate or draw a mock Box Model diagram. Follow these steps to capture an authentic browser inspection screenshot:

1. Start the local development server (`npm run dev`) and open `http://localhost:3000/events.html` in Google Chrome.
2. Right-click any rendered `.event-card` element and select **Inspect** (or press `Ctrl+Shift+I` / `Cmd+Option+I`).
3. In the **Elements** panel, ensure `<article class="event-card">` is selected in the DOM tree.
4. Open the **Computed** tab in the right-hand inspector pane (next to *Styles*).
5. At the top of the **Computed** tab, locate the interactive **Box Model** diagram showing exact pixel values for `margin`, `border`, `padding`, and `content`.
6. Expand the viewport or resize the DevTools dock so both the rendered `.event-card` on the page and the **Computed → Box Model** diagram are clearly legible.
7. Capture the screenshot using Chrome DevTools (`Cmd+Shift+P` → `Capture screenshot` or OS screenshot tool) and verify the displayed numbers match `padding: 20`, `border: 1`, and `box-sizing: border-box` under Computed properties.
