# Android tablet comparison

A static, English-language comparison of Android and Fire OS tablets. The default view covers international and China-market releases since 2022. The catalog also includes older reference models and configurable hardware from suppliers.

## Get a personalized shortlist

Give an agent access to the repository and ask it to follow [RECOMMENDATIONS.md](RECOMMENDATIONS.md). Include your country, budget, must-haves and preferences. The guide includes a runnable example and explains how to verify current offers.

> I’m buying in Germany for up to €500. I need an 8 GB tablet no larger than 11 inches, released in 2025 or later, with security updates through 2030. I prefer LineageOS. Compare the best options, cite your sources and flag anything you couldn’t verify.

## GitHub Pages

The deployment target is the project site at `/android-tablet-comparison/`. Select GitHub Actions as the Pages source. The [deployment workflow](.github/workflows/deploy.yml) runs on a published release or manual dispatch. It validates the catalog and assembles the six public files into a Pages artifact. Ordinary pushes do not publish.

Keep local asset paths relative to `index.html` so scripts, styles and the JSON catalog load under the project path. Publish the multi-file site through the workflow. The self-contained preview is for offline use.

## Run locally

From the project directory, run `node tools/serve.cjs` and open [the comparator](http://127.0.0.1:8000/). The site loads [tablets.json](tablets.json) over HTTP and needs no framework, build step or external database.

Opening `index.html` directly offers a local JSON file picker. To create a self-contained offline copy, run `python3 tools/preview.py`. The default output is `tmp/preview.html`. Regenerate that copy after editing the catalog or interface.

## Private and temporary files

Use the ignored `tmp/` directory for private notes, research, exports, screenshots and generated previews. Create it with `mkdir -p tmp` after cloning. The local server and Pages workflow expose only `index.html`, `tokens.css`, `styles.css`, `app.js`, `catalog.js` and `tablets.json`. All six files are public. Keep personal data out of the catalog and source files.

See [Research](RESEARCH.md) for a repeatable evidence review.

## Compare and share

Filters are requirements. Ranking weights express preferences among eligible devices. Open **Check a tablet against your filters** to inspect any model, including one excluded from the table. The panel counts evidence across the filtered rows. If nothing matches, up to three suggestions preserve search and release filters and list missed conditions. Each failed filter group counts once. Ranking score breaks ties.

**Compare** opens a full-screen comparison of two to four selections. Highlighted rows differ in displayed text. **Differences only** hides identical rows, including shared unknowns. **Copy comparison link** opens that view directly and excludes personal offers. A dash means information is unavailable. An estimate is marked ≈. Offline links require the same local file path.

- **Search** requires every word in any order across the searchable fields, including tablet name, brand, model number and chipset. Partial words match. In multi-word searches a standalone number must match a complete sequence of digits. Capitalization and extra spaces are ignored. `pad xiaomi` and `Xiaomi Pad` give the same results.

- **Data updated** shows the last catalog edit date from `tablets.json`. Use **Review dates** to see when individual claims were checked.
- **Released** includes exact years and open-ended ranges from 2022 onwards. For example, 2025 onwards includes 2025 and every later release. The choices grow with the catalog.
- **Security updates** can show tablets with a published deadline beyond the current month or those whose published date has passed. A minimum guarantee expiring does not prove that support ended. Current-month deadlines, estimates and unresolved conflicts are excluded from both groups.
- Menus marked with a checklist accept multiple choices. These include Brand, Released, Security updates, LineageOS, Linux, Bootloader, Processor maker, GPU family, Storage type, Screen size and Panel. Choose Samsung and Lenovo to include either brand, or check **Exclude selected** to hide both. Adding OLED and E Ink then keeps tablets from those brands with either panel type. **Features** still requires every checked feature.
- Choose several exact release years to skip years in between. An open-ended release range replaces individual years and vice versa. **All years** includes older references and undated configurations. To find a 2022 tablet, choose **2022 onwards** or **2022**. A search outside the selected years offers a shortcut to show all years.
- **Market** defaults to all markets. Choose **Exclude China and ODM** for the international catalog. China releases may share a model number with another region. Check the firmware and regional support terms before choosing a build. Undated ODM rows represent hardware options from supplier listings. Specifications may vary by order. Reset restores 2023 onwards. Choosing screen size bands clears custom inch limits and entering a limit clears the bands.
- Option counts apply the other filters and show how many tablets match that choice. Brand counts describe the selected brand even in exclusion mode. Unavailable options are disabled. Remove an active filter with its chip, even when **More filters** is closed.
- **Presets** saves named filter combinations in this browser. Choose a name to apply it, save under the same name to replace it, or use **Delete**. Applying a preset keeps your table layout and comparison selection. Presets omit personal offers and personal price caps.
- **More filters** accepts either or both inclusive screen limits in inches, maximum weight in grams and minimum RAM and storage in GB. Filter by chip maker, GPU family, storage type, Wi-Fi generation and Bluetooth version. Android at launch checks the original Android version. Check the exact regional configuration before buying, since the highest RAM and storage may come from different variants.
- **Require all data** keeps only rows with all selected facts. For example, choose **Published deadline**, **Measured Geekbench** and **Weight** to compare known values. A confirmed absence counts as an answer. To require a capability, use **Features**. Geekbench checks follow the selected version and exclude estimates.
- **LineageOS setup** groups official and unofficial device builds by installation guide and bootloader evidence. Check the guide, firmware and maintainer notes before buying. The setup filter excludes generic images, historical builds and untested ports. **Linux** groups Android VMs and containers separately from native boots and desktops.
- **Security until** shows years and months left for dated policies. The table and an open comparison refresh at the UTC date change. Term-only policies and estimates are labeled separately. The chipset cell identifies the linked specification source. Other hardware fields may have their own sources. Benchmark labels distinguish review measurements, direct runs and estimates.
- **Specifications** can limit results to tablets with a named chip, screen size, resolution, refresh rate, RAM, storage, battery capacity, charging power and weight (Core). Extended also requires panel type, GPU, storage type, Wi-Fi and Bluetooth. Both allow missing prices, support dates and benchmark results. Apply those requirements separately.
- **Min pts / €100** uses the selected Geekbench multi-core score divided by the euro launch price and multiplied by 100, rounded to the nearest point. Personal prices do not affect it. **Minimum lab scores** sets separate cutoffs for lab GB6, AnTuTu v10 and v11, PCMark Work 3.0 and each 3DMark Wild Life test. Each cutoff requires a reported result for that test.

- **Columns** lets you add fields from multiple categories to Overview or hide fields in any view. Each view retains its own layout. Start with **Tablet only** to build a compact table. **Defaults** restores the current view and **Reset** restores all views. Hiding a column leaves filters and CSV data intact.
- **More filters** includes minimum battery capacity (mAh), charging power (W), separate Wi-Fi browsing and active use test times (minutes), EU battery cycles, pixel density, lab brightness and resolution. Resolution checks both dimensions in landscape orientation. Panel families use explicit OLED, LCD, IPS or E Ink labels. Ambiguous panels stay unclassified. Lab brightness excludes advertised values. Missing data fails an active minimum.

- **Geekbench 6 or 7** selects the Android CPU multi-core benchmark. GB6 is the default for existing links. Performance ranks tablets by the selected score. More filters → Measured only excludes estimates and untested tablets. Switching versions clears the main score and points per €100 thresholds because the scales differ. Independent lab cutoffs stay in effect. The table shows the median of direct runs or, when unavailable, independent review measurements (¹). Select a score to inspect its sources. **Include estimates** adds approximate scores (≈) to the table, filters, rankings, comparisons and exports. The app takes the median of at least two tablet models measured in that version with the same chipset, counting each model once. Firmware, cooling and memory can affect actual performance. Estimates are off by default.
- **ROM compatibility** distinguishes published builds, experimental tests, generic system images (GSI) and development projects. Use the bootloader filter independently. A documented method may require a particular firmware or region. Check the linked guide before buying. **Inconclusive** means a completed bootloader search found insufficient evidence to determine eligibility. **Unknown** means no completed bootloader check is recorded.
- **No known support** means a dated search found no matching project in the sources checked. **Unknown** means evidence is incomplete. Neither establishes incompatibility. See Review dates for timing.
- **Linux & other OS** lists project evidence and known limitations. Under **Features**, **Native Linux** includes reported native boots and desktops. **Linux desktop** requires a graphical desktop. The overview links to documented native ports. Set **Released** to **All years** to include older references. A non-booting report applies to the linked project. Android VMs and containers have separate labels. An experimental port may have broken peripherals or require wiping the tablet.
- **Performance** shows GPU and storage technology alongside CPU scores, independent tests and UL medians from user submissions. Use Features to require an available test or sort a benchmark column to bring tested tablets to the top. Each AnTuTu version and 3DMark workload has its own column when data is available. Lab GB6 is a separate measurement and does not change the main GB6 ranking.
- **EU labels** compares endurance per charge, battery cycles, repairability, energy efficiency, drop resistance, battery replacement, IP rating and update years. Select the model identifier to see its EU sheet. Use Features for thresholds. A dash means no verified value for that variant.
- **Hardware** includes the GSMArena Active Use Score, EU label battery cycles and repairability class when available. Use Features to require battery test or repairability data.
- **Display & audio** shows panel type, calculated pixel density, brightness conditions, HDR, speakers and headphone jack. **Connectivity** includes Wi-Fi generation and Bluetooth version. Use Features to require a 3.5 mm jack.
- **No term found** means a dated search found no reliable security term for the model. **Unknown** in the security column means the check is incomplete. Both appear under **No verified term**.
- **Support left** filters by whole calendar months from the current UTC month. The earliest month of a quarter or year is used. Only published deadlines qualify. A minimum date gives a lower bound. Passing a deadline does not confirm the end of updates.
- **Review dates** shows each recorded check and flags categories due for another review using the same intervals as the local review tool.
- **Copy link** captures search text, filters, visible columns, sorting, view and up to four selected devices. Open the link and choose Compare. Links use a URL fragment and exclude entered prices and their local cap. A link to an offline copy needs the same file path on the receiving computer.
- The browser remembers selections, preferences and entered prices in local storage when available. Shared links take precedence over saved filters. Reset clears filters and restores the overview. Clear removes the selection. Use Clear saved prices in My prices to delete offers.
- **Export CSV** downloads the filtered rows in their current order with specifications, sources and review dates. My prices exports include personal offers. Ranking exports include offers when Use my € prices is enabled.

## Personalized ranking

Choose **Ranking** in the table view menu. Pick a preset or expand **Adjust weights**. Each slider sets a relative weight from 0 to 100. Its percentage shows the share after normalization. For example, two equal nonzero weights give 50 points each. With all weights at zero, no score is available. Select a score to see the inputs, credit and points for each category. Overview also offers Score and Evidence in Columns.

The nine profiles are starting preferences. Best overall assigns 25% to CPU performance, 20% each to support and price, 15% to display, 10% to battery and 5% each to portability and open-source support. Productivity also values active pen and wired video output. Best value weights affordability and performance separately. Launch value still provides the direct points-per-price ratio.

These are scoring choices. Fixed scales keep scores independent of the current shortlist. Each metric receives an equal share of its category. Numeric credit is linear between the following endpoints and capped at either end.

| Category | Zero credit | Full credit |
| --- | --- | --- |
| Performance | 0 | GB6 multi 12,000 or GB7 multi 11,000 |
| Security support | 0 months left | 72 months remaining under a published deadline |
| Launch price | €1,200 | €100 |
| Display | 0 ppi and 0 Hz | 300 ppi and 120 Hz |
| Battery | 0 mAh and 0 W | 10,000 mAh and 65 W |
| Portability | 800 g | 300 g |
| LineageOS and Linux | No known build or native port | Official LineageOS and native Linux desktop |
| Pen and video out | Neither | Both |
| GPU | 0 | 8,000 in 3DMark Wild Life Extreme |
| Lab brightness | 0 nits | 1,000 nits |
| Wi-Fi browsing | 0 hours | 24 hours in the Notebookcheck test |
| OLED preference | Identified LCD or E Ink | OLED or AMOLED |
| Bootloader | Restricted | Documented |

**Longevity** gives 50% to remaining published security support, 15% each to LineageOS and native Linux, and 20% to bootloader access. Conditional access earns half credit. Unknown and inconclusive results earn no points and reduce evidence coverage. Earlier saved profiles keep zero weight for bootloader access.

Unofficial LineageOS earns 80% of its half, experimental builds 30% and other non-official statuses zero. A native Linux boot earns 50% of its half. Containers, virtual machines and development projects earn zero. Capacity and charging rate are proxies for battery utility. They do not predict runtime. The CPU score does not measure graphics speed. Ranking uses euro launch prices by default. If you enter offers in euros in My prices, enable **Use my € prices** in Ranking to replace launch prices where available. This choice resets on view change or reload. Shared links exclude offers and their price cap.

Gaming gives 25% each to CPU and GPU. Media consumption assigns 10% each to lab brightness, Wi-Fi browsing and OLED preference. Travel and portability uses 15% Wi-Fi browsing. Best overall keeps the original weights for wider coverage. Saved eight-weight links keep their original scores with all four new weights set to zero.

Evidence is the percentage of active weight backed by known, non-estimated inputs. A documented negative counts as evidence. Missing inputs receive zero points and retain their share of the denominator. Without any usable inputs the score is blank. Optional CPU estimates can add points and are marked separately. The Evidence filter applies only in Ranking. Equal scores favor greater coverage.

Presets, custom weights and evidence thresholds persist in the browser and shared links. CSV exports from Ranking or an Overview with ranking columns include points and maxima per category. Reset restores Best overall.

## Research and maintenance

Start with [AGENTS.md](AGENTS.md) and the [maintenance procedure](MAINTENANCE.md). Run `node tools/review.cjs` for a summary or `node tools/review.cjs lineageOS manufacturerSupport --list` for a research queue. These local commands use review dates only. A researcher checks the sources. No scheduled workflow is required.

## Update the catalog

Edit only `tablets.json` for routine data updates. Set `updated` to the catalog edit date in YYYY-MM-DD format. Keep each entry in the `tablets` array under a unique, stable lowercase `id`. An alternate retail name belongs in `alias`. Separate variants when hardware, official support or ROM compatibility differs. Use `sharedModel` when an ID alone cannot distinguish editions.

| Field | Convention |
| --- | --- |
| `fieldChecked` | Optional per-field review dates keyed by existing data fields. See [Research](RESEARCH.md#record-checks). |
| `verified` | Optional object of completed category checks in YYYY-MM-DD format. See [review dates](MAINTENANCE.md#review-dates). Missing keys mean the review date is unknown. |
| `name`, `launch`, `spec` | Model name, release month or year, HTTPS source. Prefer a manufacturer product page. Only an ODM configuration may use `Unknown` as its release date. |
| `region`, `category`, `searchNames` | Use `China` for mainland releases and `ODM configuration` for configurable supplier listings. Search aliases can include edition years and other common names. |
| `size`, `resolution`, `hz` | Screen diagonal in inches, landscape pixel dimensions such as `1920 × 1200`, maximum refresh rate. |
| `chip`, `ram`, `storage` | Chipset name and slash-separated GB options, such as `4/8`. Use physical RAM. |
| `battery`, `weight`, `watts` | Numeric mAh, grams and maximum wired charging watts. Omit unverified optional measurements. |
| `price`, `priceMarket`, `priceUrl` | Launch list price with currency symbol and decimal point, market and evidence. Use `—` if unknown. Only euro prices feed the euro cap and value ranking. |
| `otherPrice`, `otherPriceMarket`, `otherPriceUrl` | Optional second market's launch price. Preserve the source when adding an eligible euro price. |
| `end`, `supportUrl`, `scope` | Published security deadline such as `Sep 2031`, source and applicable region or variant. Use `Unknown` without a date. Mark estimates with `?`. |
| `duration` | Published term such as `3 years` when no fixed date is available. Keep `end` set to `Unknown`. |
| `policyNote`, `policyUrl` | Additional policy or regional term with its source. Use this to retain EU minimum guarantees alongside published dates. |
| `conflictUrl`, `primary`, `secondary` | Record both source labels and dates when policies disagree. Keep the first URL in `supportUrl` and set `end` to `Unknown`. |
| `enterpriseEnd`, `enterpriseUrl` | Android Enterprise date and model-specific directory URL. Verify the configuration before using this for the main deadline. |
| `model`, `playDevice`, `playListed` | Documented model number, Google Play device ID and whether the device list was verified. |
| `rom`, `url`, `thread`, `linkLabel` | Use `Unknown` until reviewed. Use `No known support` with `verified.lineageOS` after a negative search. Otherwise start with Official, Unofficial, Experimental, GSI, Development, Historical or Discontinued and include a direct URL. Link the matching discussion when found. |
| `unlock`, `unlockStatus`, `unlockUrl` | Use `Unverified` for missing details. Set Documented, Conditional or Restricted only with device-specific evidence in `guide` or `unlockUrl`. Use Inconclusive with `verified.bootloader` for a completed search that cannot establish eligibility. Omit the status when unknown. |
| `linux`, `project`, `projectUrl`, `projectNote`, `linuxVmUrl` | Use Desktop, Boot, Development, Non-booting or Container with a project, URL and limitations. Use VM with a dedicated VM link for Android virtualization. Record No known support only with `verified.alternativeOS`. Omit if unknown. |
| `runs`, `benchmarkModel` | Geekbench 6 Android CPU pairs such as `[["12345678", 3000]]` and tested model number. The app computes the median multi-core score. |
| `reviews` | Optional pairs of a unique HTTPS review URL and a positive integer GB6 Android CPU multi-core score. Direct runs take priority. Estimates are calculated at runtime. |
| `runs7`, `benchmarkModel7`, `reviews7` | Same formats for Geekbench 7 Android CPU tests. Run IDs resolve under /v7/cpu/. Scores and estimates stay separate by version. The lab GB6 column always shows GB6. |
| `labGb6`, `antutu10`, `antutu11`, `pcmarkWork3`, `wildLife`, `wildLifeExtreme`, `testUrl`, `testConfig` | Positive integer benchmark results and their HTTPS source. Add the configuration tested when available. Use `testLinks` keyed by metric for results from a different source. Use GB6 CPU multi-core and 3DMark Wild Life Extreme only for their respective fields. |
| `gpu`, `storageType`, `wifi`, `bluetooth`, `displayKind`, `brightness`, `hdr`, `speakers` | Text. Keep storage capacity qualifiers, Wi-Fi generation, Bluetooth version and brightness conditions in nits. Use `spec` or a field-specific `featureLinks` entry. Calculate ppi from resolution and diagonal. |
| `euModel`, `euUrl` | Exact tested variant and direct EPREL product sheet. Keep different regional identifiers distinct. |
| `euHours`, `energyClass`, `dropClass`, `ipRating`, `replaceable`, `euYears` | Complete sheet alongside cycles and repair class. Use whole hours per charge, A–G efficiency, A–E drop class, IP code, Yes or No for user replacement and minimum update years from end of market placement. |
| `wifiMinutes` | Notebookcheck Wi-Fi web browsing time in minutes. Link the exact review in `featureLinks.wifiMinutes`. Keep separate from mixed use and EU label tests. |
| `activeMinutes`, `cycles`, `repairClass` | GSMArena Active Use Score as minutes, EU label battery cycles and repairability class A–E. Keep EU endurance and Active Use Score separate. |
| `measuredNits`, `speakerLufs` | Measured maximum brightness in nits and speaker loudness in LUFS. Source with `featureLinks` or `spec`. |
| `jack` | Use Yes or No for the 3.5 mm audio jack, or omit if unknown. Uses the feature sources below. |
| `sd`, `usb`, `gps`, `pen`, `videoOut`, `widevine` | Feature descriptions, `No` for confirmed absence, omitted for unknown. Use `featureUrl` for a common reference or `featureLinks` keyed by field for overrides. Otherwise the source is `spec`. |

Use plain text and HTTPS links. Check model-specific support promises independently of Android version upgrades and custom ROM availability. Include supporting references in `refs` when a row combines multiple sources.

## Check and deploy

- Run `node tests/validate.cjs` with a current Node.js installation. This uses the same validator as the site.
- Run `mkdir -p tmp && node tools/coverage.cjs > tmp/coverage.csv` to audit missing specifications, conflicting policies and source links for releases since 2022.
- For browser tests, install Playwright with `npm install --prefix tmp playwright` and run `tmp/node_modules/.bin/playwright install chromium`. Start the suite with `NODE_PATH="$PWD/tmp/node_modules" node tests/catalog.cjs`. The tests start a temporary loopback HTTP server. Pass the path to a generated preview as an argument to test the offline version.
- The [Pages workflow](.github/workflows/deploy.yml) validates data and copies the HTML, styles, scripts and JSON into the site artifact. It runs on a published release or manual dispatch. Every deployment versions the JSON and other assets together.
