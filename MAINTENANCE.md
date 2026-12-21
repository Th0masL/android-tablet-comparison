# Catalog maintenance session

Start from the repository root with Node.js 20 or newer and access to public web sources. The site has no background updater. A researcher checks the evidence and edits `tablets.json`. The tools only read local data.

## Start a session

A full review can begin with this prompt.

> Read AGENTS.md, README.md and MAINTENANCE.md. Research new international and China-market releases, review due entries and report changes and unresolved gaps. Leave Git and publication to me.

For a narrower pass, try this prompt.

> Check manufacturer support and LineageOS for records undated or last checked at least 90 days ago. Start with conflicts and existing builds. Verify sources for the exact model and report what remains.

Run the baseline checks and choose the matching queue.

```sh
node tests/validate.cjs
node tools/review.cjs
node tools/review.cjs manufacturerSupport lineageOS --days 90 --list
mkdir -p tmp
node tools/coverage.cjs > tmp/tablet-coverage-before.csv
```

The summary counts category checks. A tablet can appear several times. Use `--list` for tab-separated IDs and names. Existing ROM links and conflicting policies come first, followed within each group by undated and oldest checks. The default scope starts in 2022. Add `--legacy` to include older references and undated supplier listings. Review China releases separately from their international counterparts. Use `--as-of 2027-03-01` for a repeatable UTC date. The age threshold is inclusive.

## Prioritize missing information

Run `node tools/gaps.cjs > tmp/gaps.tsv` for current evidence gaps, even on recently reviewed rows. Use `--version 7` for Geekbench 7 or `--legacy` to include older references. Add repeatable `--priority` flags for tablets that buyers ask about frequently, for example `node tools/gaps.cjs --priority pipa --priority tangorpro`. Only devices with gaps appear. No traffic or sales data is collected.

Selected devices come first. The tool assigns six points for conflicting policies, five for no term, three for an estimated date and two for a term without a date. Each unresolved OS variant adds four. Missing or inconclusive unlock evidence adds four for a device build and one otherwise. A missing installation guide for a build adds three. Missing and estimated Geekbench scores add three and two respectively. Each missing model number, refresh rate, weight, battery capacity or charging power adds one. More cataloged runs break ties. These are research priorities, separate from buyer rankings. Run `node tests/gaps.cjs` after changing the calculation.

## Review dates

Each tablet can have a sparse `verified` object. For example, after checking two categories on different days, the object might look like this.

```json
{
  "verified": {
    "manufacturerSupport": "2026-12-01",
    "lineageOS": "2026-12-20"
  }
}
```

| Category | Suggested interval | What to check |
| --- | --- | --- |
| `lineageOS` | 30 days | Official support, builds, community releases and discussions |
| `manufacturerSupport` | 90 days | Security dates, terms, region, Android Enterprise records and conflicts |
| `bootloader` | 90 days | Eligibility, restrictions, prerequisites and required firmware |
| `alternativeOS` | 90 days | Listed projects, ports and status |
| `links` | 90 days | All stored URLs for the device and their relevance |
| `specifications` | Once, then on correction | Model, release, recorded hardware, launch software, launch price and benchmark evidence |

These intervals are planning defaults in `catalog.js`. Override them with `--days N`, including for specifications. A missing date means the last review is undocumented. Alternative OS checks include every device in scope. Recheck negative findings for new ports and releases.

Record the UTC day a category was actually reviewed, including when evidence confirms the existing entry. A completed search with no matching project can use `No known support` with its category date. Keep incomplete searches Unknown. A confirmed conflict can remain a conflict. Document those searches in the session report. Leave the date unchanged for partial checks, blocked sources or skipped work. Remove a stale category date if a model correction invalidates its evidence. Never copy a publication date, build date or catalog date into a review field. Set top-level `updated` to the latest catalog edit date, including review edits.

## Research procedure

1. **Find missing releases.** On a full pass, inspect global and regional product catalogs, launch announcements and [GSMArena](https://www.gsmarena.com/). Search since the previous discovery pass with overlap for delayed availability. If that cutoff is unknown, scan from 2022. Confirm shipping or release evidence in an eligible market. Cross-check IDs, aliases, connectivity and generation against existing entries. Record unconfirmed candidates separately.

   For a reproducible [GSMArena Device Finder](https://www.gsmarena.com/results.php3?mode=tablet&nYearMin=2022&idOS=2) check, search Android tablets one year at a time. If results hit a limit, split that year into overlapping display size ranges until every group fits. Deduplicate by the numeric GSMArena ID. Save the query, announcement year, result URL and matching catalog IDs under `tmp/`. Check actual release dates separately. One result can cover multiple variants, and a reused name can hide a new chipset. Compare model codes, connectivity, display size and chipset before accepting an alias. Include Chinese releases and check Fire OS, ODM and manufacturer listings separately.
2. **Check security commitments.** Start with the exact SKU and region on the manufacturer's support site. Useful starting points include [Lenovo](https://support.lenovo.com/us/en/solutions/ht501098), [Xiaomi](https://trust.mi.com/misrc/updates/phone?tab=policy), [OnePlus](https://www.oneplus.com/uk/psti) and the [Android Enterprise directory](https://androidenterprisepartners.withgoogle.com/devices/?device_type=Tablet). Compare the wording and effective dates. Separate OS upgrades, firmware, component coverage and security patches. When a completed security search finds no reliable term, leave `end` as `Unknown`, omit `duration` and record `verified.manufacturerSupport`. This displays **No term found**. Keep durations without a known start as durations. EU product sheet terms run from the end of market placement. Preserve minimums, regional differences and both sources for unresolved conflicts. Keep a past published deadline for historical reference.
3. **Check LineageOS.** Search the [device wiki](https://wiki.lineageos.org/devices/) and [downloads](https://download.lineageos.org/) by codename and supported model. Check maintenance status, build date and install guide separately. For unofficial releases search the model and codename with LineageOS on XDA, maintainer repositories and community forums. Verify a device-specific release and link the relevant discussion when found. A generic system image or device tree alone is insufficient. Preserve historical evidence when current support ends. A missing download alone cannot establish discontinuation.
4. **Check installation and other systems.** Read current OEM unlock rules and device-specific instructions. Distinguish variants, carrier restrictions, account eligibility and required stock firmware. Confirm other ports against project device pages and record limitations. Never infer unlockability from a ROM's existence.
5. **Fill gaps and audit sources.** Use the coverage CSV to prioritize missing fields. Prefer manufacturer specifications, independent measurements and exact-model Geekbench 6 and 7 Android CPU runs. Exclude mislabeled devices. Keep physical RAM and launch list prices separate from virtual RAM and discounts. Open links, including nested feature references, and verify that the destination still supports the claim. Try a browser for dynamic pages. Preserve evidence and flag access failures when a replacement cannot be verified.

### Geekbench 6 and 7 coverage

Investigate both Missing and Estimate rows in the coverage CSV. Search Geekbench Browser by model number and codename. Match the model ID, chipset and Android CPU multi-core result. Check the version on each result page. Record each run ID once per version. Use `runs`, `benchmarkModel` and `reviews` for GB6 and `runs7`, `benchmarkModel7` and `reviews7` for GB7. Never convert scores or share samples across versions.

If direct runs are unavailable, check independent reviews for a measured score on that tablet. Record `reviews` as `[["https://example.org/review", 3000]]`. Exclude other benchmark versions, GPU scores and generic chipset averages. Never store estimates in the catalog. Check the reference tablets in the CSV after changing a chipset or score.

### Bootloader evidence

Check the model number, regional firmware, carrier and security patch against installation guides and first-hand reports. Record the UTC date in `verified.bootloader` after a completed search. Keep a direct link in `unlockUrl` or use the existing device-specific `guide`.

- **Documented** requires a model-specific procedure. A guide cannot guarantee eligibility for every retail unit.
- **Conditional** covers a demonstrated or reported unlock subject to firmware, regional approval, a serial-specific file or a limited community method. Describe the conditions in `unlock`.
- **Restricted** requires evidence of a concrete limitation. Specify the affected version or variant.
- **Inconclusive** covers a completed search with no reliable match or conflicting findings. Retain relevant evidence and notes when available. Omit the status and leave the date unchanged for incomplete checks.

A carrier-unlocked listing, a factory lock, an OEM unlock toggle or a ROM that needs a previously unlocked device is insufficient to establish eligibility. A single failed attempt is insufficient to establish a restriction.

### Linux evidence

During each alternative OS review, check the exact model and codename against upstream device documentation, release notes and reported tests. Record the highest demonstrated native milestone and limitations including Wi-Fi, touch and suspend. A kernel build alone qualifies only for Development. Treat Android virtual machines separately. Check the [LineageOS directory](https://lineageos.github.io/lineage_wiki/devices/), [Nura device list](https://wiki.nura.eco/wiki/Devices), [Ubuntu Touch](https://devices.ubuntu-touch.io/), [Droidian](https://devices.droidian.org/) and [Mobian](https://wiki.debian.org/Mobian/Devices). Search public repositories, forums and releases using the retail name, model, aliases and available codenames. Log queries and conflicting evidence. A failed request alone cannot establish a negative result.

Keep generic images (GSI), experimental builds, development trees and published device releases distinct. Reserve Discontinued for a documented end of maintenance. Use Historical for older evidence of unclear current status. Check bootloader restrictions independently and record the precise firmware scope.

### Additional benchmark scores and hardware

On UL Benchmarks, check the individual tablet page, chipset and variant. Use the submitted score median for PCMark for Android Work 3.0, 3DMark Wild Life and Wild Life Extreme in separate fields. Exclude Unlimited, stress and battery tests. Preserve existing independent measurements. Medians can change as new results arrive. Recheck them when reviewing specifications.

On GSMArena, check the exact model and the Our tests section. Allow at least ten seconds between page requests and back off on HTTP 429. Keep each AnTuTu version and 3DMark workload separate. Collect the lab GB6 score once and avoid counting it again in direct runs. Record the primary test page in `testUrl` and any other sources by metric in `testLinks`. Verify whether a Geekbench result is multi-core before using it. A missing test row gives no score.

Match EPREL product sheets by exact variant. Record the label model and source with energy efficiency, hours per charge, user replacement, cycles, drop class, IP rating, minimum update years and repairability. Preserve partial cycle and repair data when a full sheet is unavailable. Never convert an EU term to a launch-based deadline. Store the GSMArena Active Use Score in minutes. For Notebookcheck, use the reviewed model’s Wi-Fi web browsing row in minutes and the display grid maximum in cd/m². Exclude comparison devices, advertised peaks and HDR highlights. Check cellular and panel variants. Link each measurement separately. Preserve prior market prices in the otherPrice fields when adding euro launch prices. Avoid currency conversions and temporary discounts. EU label endurance is a different test.

During the same visit, check the panel, brightness modes, HDR, speakers, audio jack, Bluetooth, Wi-Fi, GPU and storage technology. Prefer the manufacturer for regional and capacity differences. Link supplemental sources by field in `featureLinks`. Distinguish advertised brightness from lab measurements. Leave gaps when evidence is ambiguous.

## Finish the pass

Follow README.md for field formats. Preserve stable IDs and unrelated edits. Run the validation, queue and coverage commands again, writing the new CSV to `tmp/tablet-coverage-after.csv`. Compare counts and changed records. Run the browser checks in README.md and inspect relevant filters, sources and a sample comparison. Regenerate any requested offline copy from the final data.

Report the research date, markets covered, additions, corrected claims with source links, unchanged checks, conflicts, inaccessible sources, tests run and remaining queue. For partial work include the remaining categories and IDs or a saved queue. Record the discovery cutoff separately from the catalog edit date. Do not claim exhaustive coverage.
