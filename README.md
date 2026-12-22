# Media metrics calculator

A static webapp with two views: campaign metrics, and an A/B significance test.
There is no build step and nothing to install.

## Run it

    python3 -m http.server 8000 --bind 127.0.0.1

Then open http://localhost:8000. Refresh the page after a change.
Opening index.html directly from disk does not work, because browsers block modules there.

## Test it

    node --test

This needs Node.js 22 or later. The app itself does not need Node.js.
