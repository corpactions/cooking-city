# Developing Cooking City

## How the code fits together

The board is a fixed 768 x 1024 (portrait) that is scaled to fit the screen. The two-player games
use a 1024 x 768 (landscape) page holding two of those boards.

| File | What it does |
|---|---|
| `js/config.js` | Every number in the game: prices, timings, levels. Also `version`. |
| `js/text.js` | Every word shown or spoken, and the version log (`notes`). |
| `js/logic.js` | Rules of one shop. No screen or sound, so tests can play it. |
| `js/career.js` | What happens between days, and the save. |
| `js/view.js` | Draws one shop's kitchen and turns taps into moves. |
| `js/main.js` | Story mode screens and the flow from day to day. |
| `js/trips.js` | Beach and night-market trips. |
| `js/menu.js` | Every dish that can be served (the art is drawn from it too). |
| `js/visitors.js` | Rare friends and special days. |
| `js/show.js` | Small animated moments shared by all three games. |
| `js/audio.js` | All sound and music, made with Web Audio. There are no sound files. |
| `css/style.css`, `css/show.css` | Styles. Newer screen designs are at the end of `show.css`. |
| `home.js`, `home.css` | The opening menu. |
| `market/`, `wars/` | The two-player games. Each has its own `view.js`, `game.js` and art, and reuses `../js/`. |
| `js/stage.js`, `js/crowd.js`, `js/trip_art.js` | **Generated.** Do not edit by hand. |
| `sw.js` | **Generated** by `tools/build.py`: the offline file list. |

`market/view.js` and `wars/view.js` started as copies of `js/view.js`. A change to cooking
behaviour may need to be made in all three.

## Saves

Stored in `localStorage`: `cookingcity.save` (story), `cookingcity.market`, `cookingcity.wars`.
Add new fields with a default in `js/career.js`, so old saves keep working. Raising `SEASON`
restarts every player at day 1.

A hidden cheat menu for testing opens by holding the version button in Settings for 3 seconds.

## Art

Pictures are 3D renders made with Blender 5.3 from the scripts in `art/blender/`.
Renders go to `art/out/` (not in git); `tools/build.py` converts them into `assets/`.
The `assets/` folder in git is the finished art, so you only need Blender to change a picture.

```
blender -b -P art/blender/render.py -- <full path to art/out> <name> ...
python tools/build.py
```

Give the output folder as a full path. A fresh clone has no `art/out/`, so render the pictures
you are changing before building. `tools/temper.py` writes `js/crowd.js`, `tools/tripart.py`
writes `js/trip_art.js`, and `tools/scenes.py` paints the truck's backgrounds.

## Testing

Needs Node, Python with Pillow and Playwright (`pip install pillow playwright`, then
`playwright install webkit`).

```
node tests/economy.js                        # one rule test; all tests/*.js are like this
python tests/sweep.py chest.py menus.py      # browser tests, one after another
python tests/modes.py wars rounds            # computer players play the two-player games
python tests/play.py                         # plays story mode through
```

`LIMIT` (seconds) caps each test in a sweep, for example `LIMIT=300`. Logs go to `tests/sweep/`
and screenshots to `tests/shots/`. Look at the screenshots: most visual bugs do not fail a test.

## Releasing

1. Raise `version` in `js/config.js` and add a block to `notes` in `js/text.js`.
   List big changes only, a picture and a few words each.
2. `python tools/build.py`. This rewrites `sw.js`, which is how installed copies learn
   there is an update. Skipping it means players keep the old version.
3. Run the tests and look at the screens.
4. Ask the owner, then merge into `main` and push. GitHub Pages publishes `main`.
5. Check the live site, then on a device use the in-game **Update** button.

## Design rules

- A young player should understand each screen without help: big buttons, few words,
  a picture for each idea, and a lesson card the first time something new appears.
- New things unlock slowly, a level at a time.
- Nothing may clip, overlap or float. Check far away and zoomed in.
- Show a sketch or draft render before building a new look, then build what was approved.
