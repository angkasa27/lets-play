# Let's play!

[![Let's play! beside a pink play button](public/og.png)](https://play.asaa.dev)

Small games for a spare minute, in your browser. No sign-up, no install. Play them at **[play.asaa.dev](https://play.asaa.dev)**.

## Games

- **[Color Recall](https://play.asaa.dev/recall/)**: look at a color, then find it again on the color wheel from memory. Play 10 colors, or as many as you can in 60 seconds.
- **[Spot the Difference](https://play.asaa.dev/spot/)**: one tile is a slightly different color. Find as many as you can in 30 seconds.
- **[Color Order](https://play.asaa.dev/order/)**: swap shuffled tiles back into a smooth gradient. There is no timer, but fewer swaps score higher.

Each game has three levels: Easy, Medium and Hard. Scores are saved only in your browser.

The first three games are all about color. Other kinds are planned.

## Run it locally

You need [Node.js](https://nodejs.org) 22.23.4 or newer and [pnpm](https://pnpm.io).

```sh
git clone https://github.com/angkasa27/lets-play.git
cd lets-play
pnpm install
pnpm dev
```

Then open http://localhost:5173.

| Command | What it does |
| --- | --- |
| `pnpm dev` | Starts the dev server |
| `pnpm build` | Checks the types and builds the site into `dist/` |
| `pnpm preview` | Serves the built site |

## How it's built

[Astro](https://astro.build) and TypeScript, with plain CSS and no UI framework. Colors are compared in [OKLab](https://bottosson.github.io/posts/oklab/), which follows how people see color differences more closely than RGB does.

```
src/pages/       one page per game, plus the game list
src/recall/      Color Recall
src/spot/        Spot the Difference
src/order/       Color Order
src/home/        the game list and its moving pictures
src/scores/      saving and reading scores
src/ui/          shared styles, icons and color math
src/components/  shared pieces of the game screens
```

While the dev server runs, `/styleguide/` shows the shared buttons, colors and type.

## Contributing

Found a bug or have an idea for a game? [Open an issue](https://github.com/angkasa27/lets-play/issues). For a larger change, please open an issue before you start. Run `pnpm build` before you send a pull request.

To add a game:

1. Put its code in `src/<game>/` and its page in `src/pages/<game>.astro`.
2. Give it its own colors with a `.look-<game>` class in `src/ui/style.css`, and add that name to `look` in `src/layouts/Layout.astro`.
3. Draw its moving picture in `src/home/art.ts`, start it in `src/home/main.ts`, and add the game to the list in `src/pages/index.astro`.
4. To save scores, add its record type to `src/scores/store.ts` and its key to `src/scores/local.ts`.

## License

[MIT](LICENSE)
