# V48.0 — Browser audit

## Executed locally
- Python Playwright available; Chromium 144.0.7559.96 launched successfully.
- Real Chromium mobile context 390×844: exact laboratory CSP tested in a minimal HTML document. Fetch to example.invalid rejected and securitypolicyviolation reported connect-src. PASS.
- Full laboratory not loaded locally: DNS for raw.githubusercontent.com failed. This is not a full application browser test.

## Installed in GitHub
- tests/ravemap-v480.spec.mjs: 3 viewport sizes × 3 themes, navigation and nine spaces, portrait, festivals, screenshots, horizontal overflow, page errors, network guard.
- .github/workflows/ravemap-v480.yml: design/v45-5 only, read-only repository permission, local Leaflet assets, no deployment, artifact report.
- Workflow result not accessible through the available commit-run endpoint (returned empty; endpoint limited to PR runs). No scenario claimed passed.
- Demo link navigation and PWA install disabled to avoid leaving isolation.

## Release blockers
Actual workflow results, screenshots and browser errors must be reviewed. Chromium mobile emulation is not physical Safari. Base map tiles blocked in CI; visual map background not validated. No production or Supabase changes.
