# bothfold® — Design × Engineering

The Bothfold studio website: two pages, home (`/`) and services (`/services/`), built with React and Vite. The Philosophy section and the Services page are interactive WebGL scenes (three.js).

## Development

Use Node 20 or later.

```sh
npm install
npm run dev       # local development server
npm run build     # production build into dist/
npm run preview   # serve the production build
```

Deploy the contents of `dist/` to any static host, served from the domain root.

## Files

- `index.html` and `services/index.html` are the page shells; `src/main.jsx` mounts `src/App.jsx` (home) and `src/services.jsx` mounts `src/ServicesPage.jsx`.
- `src/components/` has one component per section. Section content lives at the top of each file; the services, used on both pages, are in `src/lib/services.js`.
- `src/lib/` also holds the WebGL scenes: `philosophy.js` (Philosophy route) and `charms.js` (Services page). Each takes over its section's DOM once it starts, so those components render once and keep no state. `ribbons.js` draws the background of "Start a project" on a 2D canvas.
- `src/style.css` holds the colours, type settings, layout and motion for both pages.
- `public/marks` has the wordmark and compact mark. Files named velvet, pool and pit use Morello, Verdigris and Ink respectively.
- `public/fonts` has Bothfold Shear, the custom display face (capitals, figures and basic punctuation only), and Anybody Variable with its SIL Open Font Licence. Headlines use the `.shear` class and `Typeset.jsx`, which hand-kerns a few pairs; names, links and the form use `.support` in Anybody.
- `public/images` has the identity photographs.

## Contact

Picking a service on the home page fills in the first line of the brief. The brief form prepares a text file on the visitor's device. Nothing is sent or stored. To show email links in the brief and the footer, copy `.env.example` to `.env`, set `PUBLIC_STUDIO_EMAIL` to the studio's public address and rebuild.

## Motion and fallbacks

With reduced motion turned on, or without WebGL, the Philosophy section shows the same content as a plain list. The ribbons behind "Start a project" stand still with reduced motion. Without WebGL, the Services page shows a plain list.
