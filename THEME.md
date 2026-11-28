# Changing Ishara's colors

Edit **`src/app/theme.css`**. The settings at the top are the single source of color values for the storefront and admin interface. Save the file while `npm run dev` is running to see the change. For deployment, rebuild and deploy normally.

| Setting | Controls |
| --- | --- |
| `--theme-primary` | Main buttons, selected filters, links and brand accents |
| `--theme-on-primary` | Text and icons on primary buttons |
| `--theme-accent-text` | Links, prices and text accents (follows primary by default) |
| `--theme-secondary` | Supporting gold/editorial accents |
| `--theme-background` | Page background |
| `--theme-surface` | Cards, forms and panels |
| `--theme-text` / `--theme-muted` | Main and supporting text |
| `--theme-border` / `--theme-input-border` | Dividers and visible form outlines |
| `--theme-inverse` / `--theme-on-inverse` | Footer/dark panels and their text |
| `--theme-success`, `--theme-warning`, `--theme-danger`, `--theme-info` | Status messages and badges |
| `--theme-overlay` | Photo shading and dialog backdrops |
| `--theme-rating` | Rating stars |

Hover colors, pale backgrounds, gradients, shadows and status shades are derived automatically with `color-mix()`. You normally only need to edit the settings above, not the derived shades or Tailwind mappings below them.

For example, to try a forest-green brand, change:

```css
--theme-primary: #285544;
--theme-on-primary: #ffffff;
--theme-secondary: #b39268;
```

For a light primary, use dark text on it:

```css
--theme-primary: #f4bfb8;
--theme-on-primary: #38282b;
--theme-accent-text: #86434b;
```

Keep `--theme-accent-text` dark enough for readable links and prices on light surfaces. Aim for at least 4.5:1 contrast for normal text.

## Adding components

Use semantic Tailwind utilities rather than hex values:

```tsx
<section className="bg-surface text-ink border border-line">
  <p className="text-muted">Supporting information</p>
  <button className="bg-brand text-on-primary hover:bg-brand-hover">
    Continue
  </button>
</section>
```

In ordinary CSS, use `var(--theme-primary)`, `var(--theme-surface)`, etc. Editorial compatibility aliases such as `--studio-red` also reference these settings; they do not define separate colors. `palette.css` binds components to the theme; it contains no independent color values.

Product photography, image logos and actual variant color data are assets/data, so they do not change with a CSS theme. The two decorative preview swatches have their own settings at the top of the theme file.

Run `npm run check:theme` to detect new hardcoded UI colors or missing theme references, and `npm run build` before deploying.
