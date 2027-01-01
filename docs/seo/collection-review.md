# Prestige Luxor search review

## Decision

Approved for local preview by the senior reviewer. Public release remains with the owner. The six pages cover three fleet choices and three trip decisions. All compare actual listings. Do not make separate pages for individual colors, keyword variants or every model and city combination.

| Page | Decision | Review after launch |
| --- | --- | --- |
| /maybach | S580 sedan vs GLS seating layouts | Compare against S580 and GLS detail pages |
| /g-wagon | G63 vs G800 price and access | Watch G63 search clicks and date requests |
| /mclaren | 570S, 720S Spider or 750S | Check searches with and without a model number |
| /guides/luxury-suv-rentals-for-groups | Third row, riders and baggage | Track clicks into the SUV listings |
| /guides/convertible-rentals-for-two | Packing and roof choice | Check overlap with San Diego trip advice |
| /guides/exotic-car-rental-mileage | One-day mileage cost | Compare calculator visits with the general cost guide |

Google Keyword Planner reported 100–1,000 average monthly searches each for Maybach rental and G Wagon rental and 10–100 for McLaren rental across the four areas combined, December 2025 through November 2026. These are demand estimates. The guides address observed booking questions and have no separate verified volume forecast.

## Review procedure

1. Build with `node scripts/build-static.mjs`. Run `node scripts/review-seo.mjs`. Start the compiled preview with `PORT=8772 node scripts/preview-production.mjs`.
2. From a second terminal run `node scripts/check-search-readiness.mjs` and `node scripts/check-rental-guides.mjs`. Set AUDIT_BASE_URL to the preview origin for other ports. Inspect the current images in output/seo/collection-review. The guide test uses installed Chrome and downloads public vehicle photos.
3. Ask senior-seo to compare the current diff, fleet, screenshots and rendered HTML. Require a written decision and corrections before launch. Rebuild after changing inventory because the collections, guides and calculator use the build snapshot.
4. After authorization and deployment, verify the live URLs and sitemap in Search Console. Inspect index status after 7 days. Compare the first 28 complete days with the previous 28 after data has settled. Compare query groups across all competing URLs and check actual qualified requests where attribution exists. No ranking or lead changes have been measured yet.

## Policy checks

Confirm any refund treatment for failed insurance approval with the owner before adding it. Keep mileage and deposits vehicle-specific. The calculator omits cars without a numeric daily allowance. Do not include refundable holds in rental revenue or estimates.
