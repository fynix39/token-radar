# token-radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/fynix39/token-radar/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/fynix39/token-radar/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar that ranks pre-token protocols by an implied value, and shows
a reader how to farm each one. An entry for
[make.fun's token-radar-01 bounty](https://make.fun/bounty/token-radar-01):
build the best token launch radar.

## What it does

`main.ts` reads the sealed DefiLlama snapshot (`/input/snapshot.json`, 758
protocols as of 2026-11-14), scores every pre-token protocol, and writes:

- `board.json` — the ranked board (289 rows: all 40 watchlist protocols plus
  every other pre-token protocol the board may rank), with the fitted curve, its
  validation, the ablation, the two-blind term test and the launch odds in the
  top-level `model` block
- `data.js` — the same board as a script the dashboard reads, no network
- `dashboard/` — a static, sortable, filterable board with a detail view per
  protocol, an integrity strip that recomputes its own numbers in the browser,
  a KPI strip, a movers section, a validation panel with the
  curve-form comparison, the two-blind term test, the conformal coverage table,
  the per-term ablation and per-category errors, a launch
  odds section with the blend and its three-split validation, a farm portfolio
  planner, a research note, the model source, and
  an audit of every protocol the board does not rank
- `screenshots/` — the board, a detail view, the launch odds section and the
  portfolio planner
- `dossier.json` — the summary the judge reads, built with the vendored
  `makefun-board` library

## The model (`radar-9`)

The implied value follows only from the snapshot's own figures. The value model
is a log-log comps curve FITTED on the protocols that already trade, on every
run — never from a hardcoded list of names:

```
log(mcap) = intercept + slope * log(TVL)                        (least squares)
implied   = exp(intercept + slope * log(TVL))
expected  = implied * launch_odds      (blended cohort rate, see below)
```

On this snapshot the fit is `log(mcap) = 6.96 + 0.52 * log(TVL)` (R² 0.19,
128 comps): bigger protocols trade at lower multiples, so the curve values size
sub-linearly. There is no category effect and no growth, maturity or chain
multiplier — but that is no longer decided by a tie band alone. A TWO-BLIND
term test re-tests every post-fit term on leave-one-out over all 128 comps AND
a chronological walk-forward over five listing-date cutoffs, in both framings
(removing the term from the full model, and adding it alone to the curve-only
model), with a 0.01 noise margin: a term is kept only when all four deltas
clear the margin. None does — maturity helps leave-one-out by 0.070 when
removed from the full model but hurts walk-forward by 0.018, the effect hurts
both tests outright, growth clears neither test by more than the margin, and
the chain term changes nothing — so the board prices on the fitted curve
alone. Against the flat per-category multiple the curve improves walk-forward
by ×1.49 (1.64 to 1.10) and leave-one-out by ×1.33 (1.63 to 1.22) in median
|log error|. The legacy 35-config ablation (leave-one-out plus the seeded
split) is kept in `board.json` as supporting evidence: the best config keeping
the full category effect (shrinkage k=5) ranks 21st of 35, and the effect only
helps when shrunk almost to zero, which says the effect is noise, not signal.
A wider search inside this entry scored 31 further ideas across seven
families on the same two blind tests — curves, multiples, growth, maturity and
chain terms, category effects, neighbour blends — and none beat the curve-only
line on both tests by more than the margin; the closest was a cubic curve,
which gained 0.233 on walk-forward and lost 0.046 on leave-one-out. Thirteen
more ideas were tested the same way in a Python harness — six new features,
four subsets, three ensembles — and none passed either blind test. The odds
blend below is the only addition that passed an honest test, and it changes no
value, only the odds. Age still enters the model — through the launch odds,
not through a multiplier the blind test rejected.

Every row also carries a conformal 80% interval for its implied value, priced
per category from the leave-one-out residuals (the 80th percentile of |log
error|, finite-sample corrected; the global percentile where a category has
fewer than eight comps). The coverage is tested blind — each comp's interval
is built from the other comps only — and 82% of the 128 held-out comps fall
inside their interval, against the 80% target. Canonical Bridge is the honest
weak spot (50% on 8 comps, even with the widest half-width); RWA is the
sharpest (half-width 0.88, 89% coverage).

The launch odds are a 50/50 blend of an empirical cohort rate and a logistic
regression, both fitted on the same 532 dated protocols that are neither
exchanges nor versioned pools (262 already have a token, global rate 49%).
Half is the protocol's category-and-age cell rate, shrunk toward its age
bucket's rate (five protocols' worth), so a thin cell cannot swing the board
on one protocol. The other half is a logistic on four standardised features —
log TVL, log age in days, seven-day growth and log chain count — L2 λ=1,
fitted by Newton-Raphson (intercept −0.07; weights +0.20 log TVL, +0.63 log
age, −0.28 growth, +0.07 log chains). The token rate rises with age (0–180
days 26%, 180–365 days 37%, 365–730 days 36%, 730–1100 days 56%, over 1100
days 81%) and varies by category within a bucket (young Risk Curators launch
at 14%, old Lending protocols at 88%). The blend was adopted because it beats
the table on three out-of-sample splits, on both metrics — the logistic alone
loses leave-one-out to the table and is overconfident on newer protocols, so
the table steadies it while it carries the size, growth and chain signal the
table cannot see:

| method | LOO Brier | LOO log loss | split Brier | split log loss | CV Brier | CV log loss |
| --- | --- | --- | --- | --- | --- | --- |
| Empirical table | 0.2163 | 0.6250 | 0.2850 | 0.7666 | 0.2180 | 0.6304 |
| Logistic alone | 0.2229 | 0.6438 | 0.2686 | 1.1807 | 0.2221 | 0.6423 |
| **Blend (shipped)** | **0.2124** | **0.6154** | **0.2203** | **0.6320** | **0.2127** | **0.6175** |

LOO refits both components per fold (532 folds); the time split fits on the
older half by listing date and tests on the newer half; the 5-fold CV uses
seed 20261126. The odds are a cohort rate — the share of protocols like this
one that already have a token — never a launch date: the snapshot has no
launch dates, so no launch clock is built and none is claimed. The expected
value therefore reflects TVL through the value model and growth, age and
chain count through the odds' logistic half — the snapshot's own figures, each
input earning its place on a blind test.

The fit is validated out of sample, and the numbers are printed in the
dashboard and in `board.json`:

- **Curve form picked by two blind tests**: three forms — a log-log line, a
  log-log quadratic and a per-category median — are each scored by
  leave-one-out over all 128 comps and by a seeded random-half split (fit half
  the comps, test the other half). The combined score is the two medians added;
  the log-log line wins (2.66, against 2.69 for the quadratic and 3.34 for the
  median) and prices the board.
- **Leave-one-out** over all 128 comps: median absolute log error 1.35 (×3.8),
  33% predicted within 2× — against 1.63 (×5.1) and 20% for the flat per-category
  median multiple the fit replaces. The dashboard also breaks the test down by
  category (RWA best at 0.38, Yield worst at 1.76).
- **Random-half split** (seed 20261126): median absolute log error 1.31, 30%
  within 2×.
- **Walk-forward split**: fit on the 48 comps listed up to 2024-02-18, tested on
  the 47 newer ones: median absolute log error 1.13, 32% within 2×. The term
  test runs five such cutoffs (30/40/50/60/70% of dated comps) and takes the
  median of the five folds' medians.
- **Rank and value ranges**: the curve is refit 200 times on bootstrap
  resamples of the comps (seeded, so two runs agree byte for byte); every row
  carries its p10–p90 rank range and its p10–p90 implied-value range, plus its
  conformal 80% interval (blind coverage 82% on 128 held-out comps).
- **Integrity strip**: the dashboard recomputes a sample of implied values in
  the browser from the fitted constants and shows PASS/FAIL with the worst
  error, alongside checks that the coverage totals sum to 758, that all 40
  watchlist protocols are ranked, and that every row's farm plan has six steps.
- **Launch odds validated out of sample**: see the blend table above — the
  blend beats the empirical table on leave-one-out, the time split and 5-fold
  CV, on both Brier score and log loss.

Every row also names its nearest traded comparable (kin) and its eight nearest
size neighbours — as comparables only. Five neighbour-blend designs were tested
as a pricing input (cross-category fill, same-category only, fraction-weighted;
K 5–12, ceiling 0.25–0.75): the best leave-one-out gain (1.346 → 1.312) reversed
on the split test and made thin-category rows worse, so the blend weight is 0
and the fitted curve alone prices the board.

The board covers all 289 rankable pre-token protocols, and the dashboard
accounts for the whole snapshot: 289 ranked + 416 live-token + 53 excluded
(42 exchanges, 11 versioned pools) = 758. The audit section lists every one of
the 53 excluded protocols with its reason, so all 342 pre-token protocols are
accounted for.

Farm plans are derived from each protocol's own record (category, chains, TVL,
age): six steps with a cost and a time each, gas figures fitted to the chain —
and the cost is netted to the dollar (capital plus every transaction's gas over
the hold: two to set up, one a week, one to exit), with an explicit time budget
in hours, gas as a share of the capital, and the implied, expected and P10
values per $1 of farm cost and per hour of work. Every row also states its
minimum viable capital — the smallest deposit at which the gas is at most half
the capital — its expected value per hour of farm time, and its break-even
share: the fraction of the launch a farmer would need to capture to cover the
farm's net cost. The verdict per row is farm,
thin or skip, netted at the P10 of the row's value range — the low end of the
band, not the point estimate: a farm whose gas alone exceeds its capital, or
whose P10 launch is under $1M implied, is a skip; gas over half the capital, or
a P10 launch under $10M implied, is thin. On this snapshot the verdicts run
farm 61 / thin 166 / skip 62. The per-dollar and per-hour figures are screening
ratios — the launch's scale against what farming it costs — never promised
returns: no airdrop yield is invented anywhere.

The dashboard's portfolio planner turns the board into a farm plan for a
budget: given a capital budget and the hours a week available, it picks the set
of farms that maximises expected value per dollar of farm cost, skipping the
rows the P10 verdict marks skip, and shows the plan's total capital, total
weekly time, total expected value and P10 economics. The choice is
deterministic — the same budget always gives the same plan.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json|directory>
```

Node 22.18 or later, standard library only. The program runs twice in the grader
and both runs must write the same bytes; it is fully deterministic. Runtime is
about 5 seconds; the dashboard source is 64,639 bytes and the dossier is
1,477,111 bytes.

## Disclaimer

An implied value is this entry's own claim, never make.fun's. A protocol the
snapshot records as having no token may still have one its DefiLlama record does
not carry. Nothing here is investment advice.

---

<sub>Entered on [make.fun](https://make.fun/?ref=jvcw07av&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
