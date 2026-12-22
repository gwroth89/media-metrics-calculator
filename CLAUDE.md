# Media metrics calculator

Static webapp in plain HTML, CSS and JavaScript modules. No framework, build step or dependencies.

- Run: `python3 -m http.server 8000 --bind 127.0.0.1`, then open http://localhost:8000
- Test: `node --test`
- `src/metrics.js`: number parsing, input fields, metric definitions and formulas
- `src/significance.js`: z-test, p-value and confidence intervals
- `src/app.js`: page wiring only; keep math out of it
- To add a metric, add a row to `GROUPS` in `src/metrics.js` and a worked example in `test/`

Choices to keep unless the owner changes them:
- Conversion rate is conversions divided by clicks.
- The significance test is two-sided with a pooled standard error. The score interval must always agree with it.
- Blank, zero or invalid inputs show a reason, never NaN or Infinity.
