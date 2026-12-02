# Happy 22nd Birthday, Raadha! — Midnight Confetti

A single-page, 5-stage interactive birthday celebration built with plain HTML, CSS, and vanilla JavaScript. Designed around the **Midnight Confetti** theme (`#1E1B4B` night sky, `#FFD66B` gold, `#ED93B1` pink, `#5DB8F0` sky blue, `#AFA9EC` lilac, `#FF9F4A` warm orange).

## Project Structure

- `index.html` — Semantic 5-stage layout, SVG sky/bunting/cake artwork, and accessible modals.
- `styles.css` — Responsive Midnight Confetti theme, `100dvh` + safe-area insets, `prefers-reduced-motion` support, and >=44px tap targets.
- `config.js` — **Single configuration file** for all text, names, dates, wishes, photos, puzzle image, password gate, and final letter.
- `app.js` — Stage engine, Web Audio synthesizer, canvas confetti/sparkle trail/fireworks, 3x3 sliding puzzle, treat-catcher game, mic/tap candle blowing, Wish Jar, and Easter eggs.
- `photos/` — 10 lightweight placeholder polaroid SVGs (`photo-01.svg`–`photo-10.svg`) and `puzzle.svg`.

---

## How to Customize (`config.js`)

All editable content lives in `config.js` under `window.BIRTHDAY_CONFIG`:

1. **Name, Age & Date**
   Edit `recipientName`, `age`, `birthdayDate`, and `siteTitle`.

2. **Swap Photos (`/photos`)**
   - Drop 8–12 compressed `.webp` or `.jpg` photos (recommended: max 800px wide, <150 KB each) into the `photos/` folder.
   - Update the `photos` array in `config.js` with each file path, short caption, and descriptive `alt` text.

3. **Swap the Puzzle Image**
   - Replace `photos/puzzle.svg` or point `stages.puzzle.image` in `config.js` to any square photo in `photos/`.
   - Update `stages.puzzle.imageAlt` and `stages.puzzle.unlockedWishIndex` if desired.

4. **Edit Wishes & Final Letter**
   - Update the 12 strings in `wishes`.
   - Edit `stages.letter.body` (array of paragraphs) and `stages.letter.signature`.

5. **Optional Password Gate**
   - Set `passwordGate.enabled: true` in `config.js`, and customize `passcode`, `hint`, `prompt`, and `wrongMessage`.

---

## Local Preview

Run any static server in the project root:

```bash
# Python 3
python -m http.server 8080

# Or Node.js
npx serve .
```

Then open `http://localhost:8080`.

---

## Deployment (Zero Build Step)

Because this site uses plain HTML, CSS, and vanilla JS, you can deploy the folder directly:

- **Netlify**: Drag and drop the folder into Netlify Drop, or connect your Git repo with no build command and publish directory `.`.
- **Vercel**: Run `vercel` in the project directory (or import the Git repo with Framework Preset: *Other*).
- **GitHub Pages**: Push to a repository, open **Settings → Pages**, and deploy from the `main` branch root (`/`).
