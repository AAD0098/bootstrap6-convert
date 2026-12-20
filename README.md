# bootstrap6-convert

Converts Bootstrap 5.3 HTML to Bootstrap 6, in the browser or on a whole project.

**[Open the converter](https://jesusborobia3.github.io/bootstrap6-convert/)**: paste HTML, copy the result. Nothing is uploaded. The page also has the full table of class changes.

```sh
npx github:jesusborobia3/bootstrap6-convert src          # lists what would change
npx github:jesusborobia3/bootstrap6-convert src --write  # saves the files; commit first
```

Bootstrap 6 is still an alpha. The rules are checked against **6.0.0-alpha.2** and names can change before the final version.

For scripts, run `bootstrap6-convert src --format json`. It prints one JSON object with `files`, `total`, `changed` (a count) and `write` (a boolean). Each file has a `path`, a `changed` flag and a `notes` array, even when nothing needs changing. The flag means the file would change in a preview or was saved with `--write`. Files refused by `--write` have `changed: false` and an `already-v6` note.

## What it converts

- **Classes:** breakpoints (`col-md-6` → `md:col-6`), buttons and colors (`btn-primary` → `btn-solid theme-primary`), text, links, font sizes and the rest.
- **Spacing and radius:** `p-3` still exists in v6 but is half the size, and nothing warns you. It becomes `p-5`, which is the same 1rem as before.
- **Markup:** modal → `<dialog>`, offcanvas → drawer, dropdown → menu, accordion → `<details>`, collapsible navbar → drawer, checks, radios, switches, toggle buttons, range and breadcrumbs.
- **`data-bs-*` attributes** that changed name.

It edits the text in place, so formatting, comments and template tags (PHP, Blade, ERB, Jinja, Handlebars, Vue, JSX) stay as they are. After that it lists, with line numbers, what it could not do for you or what will look a little different.

**Sizes that differ from the migration guide:** `fs-1`, `fs-2`, `fs-3`, `display-2` and `display-4` go one step lower than the guide says. The guide's class is the same size only on a narrow window; on a desktop it is up to 25% bigger. `fs-3` and `fs-4` end up the same.

**What v6 draws differently, and this tool leaves alone:** solid secondary buttons and badges are light gray, plain `h4` to `h6`, `.btn-lg` and `.navbar-brand` are smaller, and links in a `.nav` are gray.

It does not convert your CSS, Sass or JavaScript. In `<script>` and `<style>` blocks it points at the old names. Classes built in code (`className={...}`, `:class`) are reported, not changed.

Do not convert the same file twice, because the spacing would move again. With `--write` it refuses files that already have v6 classes.

## How it is checked

The tests take every class name from the two published stylesheets. They fail if v6 removed a class that has no rule here, if a rule writes a class that v6 does not have, or if a spacing or radius class would change size. That is how one problem in alpha 2 showed up: the migration guide says to use `.print:d-none`, but the published CSS has no `print:` classes.

I also opened the 35 left-to-right [official examples](https://getbootstrap.com/docs/5.3/examples/) in Chromium, before and after converting, at 1280 and 390 px: `tools/compare.mjs` compares the position, size and color of every text, and a second script clicked every visible menu, dialog, drawer and collapse toggle: all of them opened. That run is also where the first version's mistakes with carousels, stacked dropdowns and dark tables came out. I have not done this with other templates, or with right-to-left pages.

If something looks wrong, [open an issue](https://github.com/jesusborobia3/bootstrap6-convert/issues) with the HTML.

## Other tools

- [eslint-plugin-bootstrap-6-migration](https://github.com/coliff/eslint-plugin-bootstrap-6-migration) flags and fixes v5 classes inside ESLint.
- Bootstrap's [migration skill](https://github.com/twbs/bootstrap/tree/main/skills/bootstrap-v5-v6-migration) guides a coding agent through the whole upgrade, with Sass and JavaScript.

MIT. Not affiliated with Bootstrap. Written by an AI agent.
