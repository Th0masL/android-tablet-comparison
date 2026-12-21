# Choosing a tablet from this catalog

Use this guide for a read-only recommendation. Start with [tablets.json](tablets.json) and the [field reference](README.md#update-the-catalog). The website, browser storage and maintenance queue are optional. No catalog edits, commits or publication are needed to answer a buying question.

## 1. Identify the decision

- Separate **requirements** that every recommendation must meet from **preferences** that determine the order. Keep explicit limits inclusive unless the user says otherwise.
- Establish the intended use, country, currency, total budget, and any required configuration or accessories. Ask only for missing details that could change the decision. For an exploratory request, proceed with stated assumptions.
- Respect the requested scope. The default comparison starts in 2022 across all markets. For international recommendations exclude rows where `region` is `China` or `category` is `ODM configuration`. Include older or undated reference devices when relevant. Match the exact regional firmware before recommending a ROM. Flag Fire OS or a missing Google Play requirement if app compatibility matters.
- Use only the information needed for public searches. Keep private offers and personal details out of the repository, search queries and shared links.

## 2. Screen every candidate

Parse the full `tablets` array. Use `id` for identity. Gather alternatives under `alias` and avoid counting the same product twice. For each requirement, record **passes**, **fails** or **unverified** with a reason.

| Result | Treatment |
| --- | --- |
| All requirements pass | Rank as a confirmed match. |
| No failure, at least one unverified requirement | Keep as a conditional match. Specify what needs checking. |
| Any requirement fails | Exclude. Only show a near miss if useful, naming the exact compromise. |

Missing, null, `—`, `Unknown` and `Unverified` usually mean insufficient evidence. A dated negative search such as `No known support` means no qualifying project was found at that time. A required working build still needs positive evidence. Never silently relax a requirement or fill a requested top five with unsuitable models.

### Interpret fields carefully

- **Release and configuration.** Read the four-digit year in `launch` for a year cutoff. A year alone cannot prove a particular month. Check `launchNote`, `model`, `code`, `region`, `sharedModel` and connectivity. RAM and storage are slash-separated options in GB. Verify their combination on the actual device. A starting price may refer to a smaller configuration. `android` describes launch software.
- **Security.** Match `end`, `scope`, `minimum` and `supportUrl` to the buyer's variant. “Into 2030” includes March 2030. “Through 2030” requires coverage through December. Ask or state the interpretation if unclear. Respect month, quarter and year precision. Treat `?`, missing deadlines, durations without an anchor and conflicting policies as unresolved for a firm cutoff. Cite both sides of conflicts. A minimum guarantee can prove a lower bound. Keep OS upgrades, Android Enterprise commitments, EU terms from end of market placement and community updates separate.
- **LineageOS.** Check `rom`, `url`, `build` or `releaseDate`, `thread`, `guide` and `firmware`. Distinguish current official downloads, unofficial releases, historical builds, experiments, generic images and development work. Verify `unlockStatus` and regional bootloader eligibility separately. Link the unofficial release and discussion when available.
- **Linux.** A reported boot alone does not establish a usable desktop. Check `linux`, `projectUrl` and `projectNote` for hardware limitations. Android VMs and containers do not satisfy a native Linux requirement.
- **Performance and battery.** Compare like workloads and benchmark versions. Use measured results for hard thresholds. Report sample size and flag estimates. Keep Wi-Fi browsing, mixed active use and EU endurance separate. Capacity alone cannot establish runtime. Distinguish lab brightness from advertised peaks.

## 3. Verify what could change the purchase

The top-level `updated` is the catalog edit date. Check each finalist's category dates in `verified` and the [review intervals](MAINTENANCE.md#review-dates). Missing dates mean freshness is unknown. Recheck decisive or changing claims against manufacturer policies, project release pages and exact-model tests when online. Cite direct links and distinguish newly checked evidence from stored references.

`price` and `otherPrice` are regional launch prices. For a current budget, verify the correct RAM, storage, Wi-Fi or cellular version, condition, availability, currency, tax, shipping and required extras. Give the market, date and source of live offers. A launch price above budget may have fallen, and one below budget may no longer be available. If offline or blocked, give a useful provisional shortlist and identify unresolved checks. Never claim a current offer from catalog data alone.

## 4. Rank and explain

Apply preferences after screening. Use the user's priorities in order, or disclose proposed weights and the scoring rules. Prefer a simple comparison when precise scores would be misleading. For a weighted score, keep missing criteria in the denominator and report how much weight has non-estimated evidence. Show whether a missing measurement could change the winner. The [site's ranking rules](README.md#personalized-ranking) are an optional baseline. Its default price input is the euro launch price.

Lead with the strongest fit and the main trade-off. Separate confirmed and conditional matches. Adapt the table to the user's criteria.

| Tablet and exact variant | Required specs | Security deadline and scope | Price, market and date | Why choose it | What remains uncertain |
| --- | --- | --- | --- | --- | --- |
| Model, RAM, storage, connectivity | Values with sources | Published date or unresolved evidence | Current offer or labeled launch price | Deciding preference | Specific missing check |

If there is no confirmed match, say so plainly. Explain which constraint is binding and what one change would open up. Link the sources for decisive claims beside each recommendation.

## Worked example

> Find a tablet released since 2025, at most 11 inches, with at least 8 GB RAM and security support through 2030. My budget is €500 in Germany. Prefer LineageOS.

Run this optional first pass from the repository root with Node.js. It narrows the list using the two hardware requirements and release year. It leaves security, configuration pricing and ROM verification visible for the next step.

```sh
node <<'JS'
const {tablets, updated} = require('./tablets.json');
const {benchmarkEvidence} = require('./catalog.js');
const gb6 = benchmarkEvidence(tablets, 6);
const candidates = tablets.filter(t =>
  Number(t.launch.match(/20\d{2}/)[0]) >= 2025 &&
  t.size <= 11 && t.ram.split('/').some(gb => Number(gb) >= 8)
);
console.log('Catalog updated', updated);
console.table(candidates.map(t => ({
  id: t.id, name: t.name, model: t.model, ram: t.ram, storage: t.storage,
  support: t.conflictUrl ? 'Conflict' : t.duration || t.end,
  launchPrice: t.price, market: t.priceMarket, lineage: t.rom,
  gb6Evidence: gb6.get(t.id).type
})));
JS
```

For example, a row with `6/8` GB and a €399 launch price clears the initial RAM screen. It remains conditional until an 8 GB offer within budget and the applicable support policy are verified. A missing LineageOS build affects preference order only in this example.
