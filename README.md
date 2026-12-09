# [Eclipse Atlas](https://coolcode.ca/eclipseatlas/)

By Jeffrey Dyer. Explore 1,193 solar eclipses worldwide from 1601 through 2100.

<!-- coolcode:guide -->
Start in Montréal on April 8, 2024. Jump to the start of totality, then switch to Halifax and compare how much Sun remains. Replay the moving shadow, pick a city or enter coordinates. The local list finds previous and future total eclipses around a date you choose. Times are approximate Universal Time. For city selections and examples in 1900–2050 the browser also estimates local civil time. Open that instant in Clock Changes to compare clocks. Follow NASA’s eye safety guidance for observing a real eclipse.
<!-- /coolcode:guide -->

An incoming `#year=1979` link opens the largest locally visible obscuration in that year, or the first global event if none is visible locally. The share link then records the exact event. Browser time zone editions can differ from the pinned Clock Changes release. Arbitrary map points have no inferred civil zone.

## Evidence

Eclipse Predictions by Fred Espenak (NASA's GSFC). The [Five Millennium Canon elements](https://eclipse.gsfc.nasa.gov/eclipse_besselian_from_mysqldump2.csv) drive the calculations in web/model.mjs. This independent adaptation evaluates Besselian polynomials, projects a sea-level observer onto the fundamental plane, searches for contacts and clips to the geometric solar centre above the horizon. The overlapping discs give area obscuration. The coarse purple grid is illustrative. The centre line marks the axis, without path widths. Terrain, lunar limb detail, weather, refraction and uncertainty in Earth rotation can change actual visibility and timings. Especially short or split horizon intervals may be missed.

Place shortcuts adapt [GeoNames cities500](https://download.geonames.org/export/dump/cities500.zip) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Land outlines adapt public-domain [Natural Earth 1:110m land](https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_land.geojson). Calculations and searches run locally. Shared fragments include coordinates. CoolCode supplies common navigation and a page counter.

## Expand or customize

This is a reviewed reference edition. Download the three inputs linked above in order and run `python scripts/catalogue.py elements.csv cities500.zip land.geojson`. Inspect the hashes in web/edition.json, verify sample contacts and edit web/app.mjs for new examples. Check date conventions and uncertainty before extending the year range.

Run `node --test tests/*.test.mjs`, `python -m unittest discover -s tests -v` and `python scripts/build.py`. Preview with `python -m http.server -d dist`. Install tests/browser-requirements.txt and Playwright Chromium and run `python tests/browser_smoke.py`. Push to main for GitHub Actions to test and publish Pages. Repeat the browser check with CHECK_URL=https://coolcode.ca/eclipseatlas/.
