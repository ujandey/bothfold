# bothfold® — Design × Engineering

The Bothfold studio website: one page built with React and Vite. The Services, Philosophy and How we work sections are interactive WebGL scenes (three.js).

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

- `index.html` is the page shell; `src/main.jsx` mounts `src/App.jsx`, which lists the sections in order.
- `src/components/` has one component per section. Section content lives at the top of each file.
- `src/lib/` holds the WebGL scenes: `charms.js` (Services), `philosophy.js` (Philosophy route) and `process.js` (How we work particles). Each takes over its section's DOM once it starts, so those components render once and keep no state.
- `src/style.css` holds the colours, type settings, layout and motion for the whole page.
- `public/marks` has the wordmark and compact mark. Files named velvet, pool and pit use Morello, Verdigris and Ink respectively.
- `public/fonts` has Anybody Variable (WOFF2) with its SIL Open Font Licence.
- `public/images` has the identity photographs.

## Contact

The brief form prepares a text file on the visitor's device. Nothing is sent or stored. To show an "Email bothfold" link, copy `.env.example` to `.env`, set `PUBLIC_STUDIO_EMAIL` to the studio's public address and rebuild.

## Motion and fallbacks

With reduced motion turned on, or without WebGL, the Services, Philosophy and How we work sections show the same content as plain lists.
