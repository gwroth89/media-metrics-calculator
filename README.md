# Media metrics calculator

A static webapp with two views: campaign metrics, and an A/B significance test.
There is no build step and nothing to install.

Live site: https://gwroth89.github.io/media-metrics-calculator/

## Run it

    python3 -m http.server 8000 --bind 127.0.0.1

Then open http://localhost:8000. Refresh the page after a change.
Opening index.html directly from disk does not work, because browsers block modules there.

## Test it

    node --test

This needs Node.js 18 or later. The app itself does not need Node.js.

## Edit and deploy

1. Edit the files.
2. Run `node --test`. Fix anything that fails.
3. Commit and push to `main`.

GitHub then runs the tests again and, only if they pass, updates the live site.
That takes about a minute. If the tests fail, the live site stays as it was;
the failed run shows under the repo's Actions tab.

Only `index.html`, `src/` and `fonts/` are published. Tests and docs are not.

One-time setup, after the first push: on GitHub open the repo's
Settings → Pages, and under Source choose **GitHub Actions**.
