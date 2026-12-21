# Working on the Android tablet comparator

Keep the site static, English-language and usable on GitHub Pages. Cover Android and Fire OS tablets released since 2022, including China-only models. Label China releases and verify regional firmware and support independently. Preserve older reference devices. Exclude local seller listings.

## Buying advice

For tablet recommendations, follow [RECOMMENDATIONS.md](RECOMMENDATIONS.md). Use the catalog read-only and separate confirmed matches from candidates with unresolved requirements. The editing and maintenance checks below apply to repository changes.

## Before editing

- Read README.md for the schema and MAINTENANCE.md for research steps, review intervals and reporting.
- Run `node tests/validate.cjs` and `node tools/review.cjs`. Respect the requested scope. The queue helps prioritize research and cannot verify external facts.
- Keep routine catalog changes in `tablets.json`. Preserve stable IDs, user edits and source links. Keep private information, temporary files, generated previews and research in the ignored `tmp/` directory. Serve only public files with `node tools/serve.cjs`.

## Evidence and quality

- Check primary sources for the exact variant, market and claim. Use direct HTTPS evidence. Distinguish published dates, estimates, durations and conflicting policies.
- Keep unsupported claims unknown. Verify official and unofficial LineageOS status separately. Include a release link and a relevant forum thread if available.
- Update only the review dates for completed checks. Do not mark untouched rows as reviewed. Document blocked checks and missing evidence.
- Keep validation shared by the browser and command line. Update documentation and tests with any schema change. Preserve offline preview generation and small-screen usability.

## Before finishing

Run the checks in MAINTENANCE.md and summarize the evidence, changes and gaps. Get approval for each Git or GitHub write unless the user explicitly requested that action. Do not publish as part of routine maintenance.
