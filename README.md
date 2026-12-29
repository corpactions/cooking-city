# Cooking City

A free, family-friendly cooking-shop game that runs in the browser. It teaches a little
business along the way: buying food, setting prices, rent, taxes and saving.

**Play:** https://corpactions.github.io/cooking-city/

On a tablet, open the link and choose *Add to Home Screen*. It then works offline.

## What is in it

| Game | Players | Folder |
|---|---|---|
| Story mode: run a shop over 30 levels, with trips to a beach stall and a night market | 1 | `index.html`, `js/` |
| Never Closing Time: run a night market together | 2 (or 1 with the helper) | `market/` |
| Shop Wars: two stalls on the beach compete | 2 (or 1 with the helper) | `wars/` |

No ads, purchases, accounts, analytics or outside requests. Progress is saved only on the device.

## Run it on your computer

Plain HTML, CSS and JavaScript. No framework and no install step for the game itself.

```
python -m http.server 8000
```

Then open http://localhost:8000. Add `?test` to the address to reach the test hooks.

## Working on it

Read [docs/DEVELOPING.md](docs/DEVELOPING.md): how the code fits together, how the art is made,
how to test and how to publish.
