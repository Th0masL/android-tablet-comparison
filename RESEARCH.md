# Researching the tablet catalog

Use this checklist for a focused research pass. [Maintenance](MAINTENANCE.md) defines review intervals and evidence standards. [README](README.md) defines the schema. For a buying decision, use [Recommendations](RECOMMENDATIONS.md).

## Choose a batch

1. Record the date, countries, model families and release years being searched in an ignored file under `tmp/`. Check the working tree and save baseline counts using the [maintenance commands](MAINTENANCE.md#start-a-session).
2. Use `node tools/review.cjs --list` for overdue checks and `node tools/gaps.cjs` for unresolved evidence. A recent search can still leave a gap. Use both lists.
3. For discovery, compare manufacturer launch archives and regional product pages with existing names, hardware codes and aliases. Include Android and Fire OS models from 2022 onward, including China-only releases. Verify availability in the stated market and label mainland releases with `region: China`. Retain older reference rows and configurable ODM hardware with their stable IDs. Check Chinese firmware and international firmware separately, even for the same model number. Use the actual release year for year filters and put conflicting edition years in the name or search aliases.
4. Work by exact SKU. Record Wi-Fi, cellular, regional and hardware revisions separately where evidence differs. A shared chipset, family name or codename alone cannot establish compatibility.

## Decide what the evidence supports

| Question | Strong evidence | Leave open when |
| --- | --- | --- |
| How long are security updates promised? | Regional OEM lifecycle table, security bulletin or product sheet identifying the variant | Only an Android version promise, warranty or launch date is available |
| Can it run LineageOS? | Official device and build listing, or a maintainer release for this model with a linked discussion where available | Only a device tree, sibling port or untested claim exists |
| Can it boot Linux? | Model-specific project page or boot report describing working hardware | Evidence only shows a kernel tree, container or virtual machine |
| Can the bootloader be unlocked? | OEM policy or reproducible device guide covering the firmware and region | Only generic commands or a different SKU appear |
| Is the benchmark measured? | Android CPU run or named review showing the device, Geekbench generation and multicore value | The SoC differs, a score belongs to a peer or the benchmark version is unclear |

Retain partial evidence under its specific category. A boot report can establish boot without establishing a usable desktop. Keep GSIs separate from device releases. An EU update duration measured from end of sales cannot establish a calendar deadline without that starting date. Preserve conflicting policy links and scopes.

## Record checks

Use direct HTTPS sources in the relevant fields. For a partial check, record only the verified keys, for example `"fieldChecked": {"chip": "2026-12-21"}`. Keep dates on or before the snapshot date. Remove a stale field date when replacing or removing a value. A field date records the evidence review day.

Advance a `verified` category only after completing its checks. Leave ambiguous variants open. Log inaccessible pages, rejected matches and conflicting evidence under `tmp/`. On HTTP 429 stop requests to that provider and continue with other sources.

## Verify the change

Run `node tests/validate.cjs` and `node tests/gaps.cjs`. Validation catches reused benchmark IDs within a generation, invalid field dates, support years preceding release and differing EU terms attributed to the same sheet. Human review still determines whether sources support each claim.

Compare the before and after coverage files. Inspect the changed rows in the browser, including their links, filters and ranking evidence. Follow the [finish checklist](MAINTENANCE.md#finish-the-pass). Report the discovery cutoff separately from the edit date and identify the remaining queue.
