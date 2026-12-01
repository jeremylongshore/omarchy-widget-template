# Omarchy Widget Template

<!-- intent-select-partner:start -->
<p><a href="https://intentsolutions.io/"><img src="https://raw.githubusercontent.com/intent-solutions-io/.github/b82af5d3e7951d85e39ea9e65cc24ee8278722a7/assets/brand/claude-select-partner.svg" alt="Intent Solutions: Claude Partner Network Select Services Partner" width="300" height="95" /></a></p>

Intent Solutions is a Claude Partner Network Select Services Partner.
<!-- intent-select-partner:end -->

A batteries-included skeleton for an Omarchy bar widget. It carries the
architecture and security patterns two shipped entries (Pit Wall, Crew Chief)
earned the hard way, so a new widget starts from a state that already passes
the pre-submit gates.

[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/U5S225PTME)

## What you get

| File | Role |
| --- | --- |
| `BarWidget.qml` | Bar host. Owns the slot and pill button. Shape contract for shell summon/hide/toggle routing. Edit only `moduleName`. |
| `Panel.qml` | Data lifecycle and popup UI. Fetch via `Process` + `StdioCollector`, parse in `Model.js`, fixed omakase constants, IPC handler, `KeyboardPanel` popup scaffold. |
| `Model.js` | Pure data layer. Loads in Quickshell AND node, so the whole parse path unit-tests without a shell. `clean()` sanitizer included. |
| `tests/` | Coverage, mutation, race stability, traceability, personas, journeys, and fail-closed gate regression harness. |
| `manifest.json` | Placeholder manifest with a commented settings schema. |
| `assets/banner.svg` | Deliberately obvious blueprint banner. Replace it with a theme-specific SVG that names and visually explains the generated plugin. |
| `.github/workflows/test.yml` | CI: the node test suite on every push. |

## Instantiate

```bash
gh repo create YOURNAME/omarchy-your-widget-entry --template jeremylongshore/omarchy-widget-template --public --clone
cd omarchy-your-widget-entry
grep -rl 'YOURNAME\|widget-name\|WIDGET NAME' . | xargs sed -i 's/io.github.YOURNAME.widget-name/io.github.YOURNAME.your-widget/g'
```

Then replace the example fetch in `Panel.qml`, the parse functions in
`Model.js`, and the placeholder fields in `manifest.json`.

## The rules the template encodes

These are not style preferences. Each one maps to a defect that shipped in a
real entry and had to be swept after the fact.

1. **Every network body parses in `Model.js`.** Pure functions, node-testable,
   malformed input returns the empty shape so the panel keeps last-good state.
2. **Every API string passes through `Model.clean()`** before a QML `Text`
   sees it. Strips angle brackets (AutoText promotion) and control chars,
   caps length.
3. **Every `Text` that renders API data declares `textFormat:
   Text.PlainText`.** AutoText sniffs strings for HTML; a hostile payload can
   trigger outbound image fetches.
4. **Every curl argv carries `--max-time` and `--max-filesize`.** An
   unbounded body freezes the shell's UI thread on `JSON.parse`.
5. **The pill never silently vanishes.** An unreachable API reads as
   loading, not widget-gone. Return `""` from `label` only when the widget is
   legitimately quiet.
6. **Omakase constants over settings knobs.** Add a manifest settings schema
   only for choices a user genuinely owns.
7. **No em dashes, no private names, no stray tildes in anything shipped.**
8. **Mutable local state needs object-identity proof.** A pathname can be
   swapped by another process between validation and use. A plugin that stores
   state must use a descriptor-bound lifecycle and red-proof final-file,
   temporary-file, parent-swap, FIFO, and oversized-input cases. `mktemp + mv`
   and a pathname `stat` are not sufficient evidence.

## Pre-submit checklist

On the dev box:

```bash
npm test                         # offline unit and gate-runner regression suite
npm run test:race                # three concurrent clean repetitions
npm run test:mutation            # mutation score must remain at least 90
npm run audit                    # hash protection + deep audit + scan
scripts/run-plugin-gates.sh .    # vendored, manifest-verified lane must PASS
```

The marketplace description is intentionally 500 characters because that is
the current catalog allowance. Generated plugins must replace it with concrete
product copy of the same length. Before writing it, replace
`contracts/marketplace.md` with a claim-by-claim ledger linking each visible
behavior, data/cadence statement, and trust boundary to shipped source and an
executable test. Gate C43 also refuses a missing or placeholder banner and, at
submission time, requires a focused 16:9 live preview whose
bytes, run ID, raw shell-log hash, and clean source package match the committed
render receipt. C43 remains blocked until the exact preview also carries the
three-item, hash-bound visual inspection approval.

On an Omarchy rig (the validator and qmllint live there):

```bash
scripts/rig-verify.sh             # validator + qmllint, receipt bound to source
scripts/rig-render.sh . preview.png # real shell render + screenshot receipt
scripts/approve-preview.sh          # inspect at marketplace scale + bind approval
```

Only then draft the marketplace submission issue, and have a human approve
the body before posting.

## Maintainers wanted

These plugins are growing, and we are looking for dependable Omarchy users who
want to review issues, test releases, and keep a plugin healthy over time. Start
with a small pull request or [open a maintainer interest issue](https://github.com/jeremylongshore/omarchy-widget-template/issues/new?template=maintainer_interest.md&title=Maintainer%20interest%3A%20)
titled **Maintainer interest**. Tell us which plugin you use and how you want to
help. Consistent contributors can earn maintainer responsibility.

## License

MIT.

## Dependency security preparation

The prepared dependency-security workflow consumes exactly audit-harness2.0.0
and its checksum-pinned OSV2.5.1 installer. It runs on PRs, main-branch and tag pushes, manual dispatch and a weekly schedule on GitHub-hosted runners. Tag
execution is a security preflight; this template does not publish releases or
make an external publisher wait for this job automatically.

`scripts/check-dependencies.sh . OUTPUT_JSON` delegates scanner decisions to
the released `scan --fail-closed` contract and requires an OSV evidence row.
It uses the release's default HIGH production/unknown-exposure threshold;
the template adds no severity override or scanner-profile suppression.
Superseded PR validation is canceled; main, tag, scheduled and manual runs remain
independent. Missing/crashed scanners and invalid output fail. Repositories with no
dependency inputs receive an explicit NOT_APPLICABLE row. Empty or disabled
scans cannot look successful. Evidence is retained for14days even on failure
when the scan produced a file; installer failures remain failed jobs.

Offline tests use the real released CLI with synthetic scanner responses;
they prove failure/evidence handling, not live vulnerability database coverage.
Existing coverage, race, mutation and Omarchy content gates remain unchanged.
The private npm dependency upgrade and workflow are local preparation pending
the wcze.7 version-supersession decision; no estate rollout is implied.
