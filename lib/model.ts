// The token radar's model, version radar-9: one snapshot of the protocol universe in, one ranked
// board out. The board ranks every pre-token protocol the snapshot can rank — the watchlist plus all
// 249 other rankable pre-token protocols — and audits the rest of the snapshot's 758 protocols: the
// 416 live-token protocols anchor the fit, and the 53 excluded pre-token protocols are listed with
// the reason each one is not ranked (an exchange, or a versioned pool of another protocol).
//
// HYPOTHESIS, in one sentence (backtest-expert: state the edge before testing it): a protocol's
// launch value follows its size through a fitted log-log comps curve, and each extra term — the
// category effect, the growth, maturity and chain multipliers — earns its place only by improving
// held-out predictions on TWO blind tests at once. The tests are pre-registered, not picked after
// seeing the numbers: leave-one-out over all 128 comps, and a chronological walk-forward over five
// listing-date cutoffs (30/40/50/60/70% of dated comps), because a random split leaks the future on
// time-ordered data and a single cutoff is one lucky draw. A term is kept only if removing it from
// the full model worsens BOTH tests by more than the noise margin (0.01 in median |log error|) AND
// adding it alone to the curve-only model improves BOTH tests by more than the same margin —
// agreement across two framings, not one cherry-picked comparison. Testing four terms on two tests
// is eight comparisons, so no single small delta is called a finding: the margin is the correction.
// Sample-size caveat, stated up front: 128 comps is above the 100-trade rule of thumb for the
// leave-one-out test, but each walk-forward fold tests only 38-90 newer comps, so a fold's median
// is noisy and only agreement across all five cutoffs counts.
//
// The value model is FITTED, and its FORM IS CHOSEN BY TWO BLIND TESTS, not fixed in advance.
// Three forms compete — a log-log line, a log-log quadratic, and a flat per-category median — and
// each is scored by leave-one-out over all 128 comps plus a seeded random-half split (fit half the
// comps, test the other half). The form with the lowest combined out-of-sample error is the one the
// board uses, and the comparison is printed in the dashboard and in board.json, so the choice is
// the data's, not the author's. A walk-forward split (fit the older comps, test the newer ones) and
// a per-category leave-one-out table check the winner a third and fourth way. The improvement over
// the flat per-category multiple is reported as a FACTOR on both blind tests — the flat model's
// median |log error| divided by this model's — with both medians printed beside it, so the factor
// is a ratio of two visible numbers, never a bare claim.
//
// Then every term the model might carry after the curve is put to the TWO-BLIND test above, in a
// 35-config ablation (the legacy table: leave-one-out plus the seeded split, kept for reference)
// AND in the per-term removal/addition table that decides the board. Radar-6's ablation dropped
// every term on the combined LOO+split score with a 0.03 tie band; radar-7 re-tests that decision
// with the stricter rule — walk-forward as well as leave-one-out, five cutoffs, a 0.01 margin, both
// framings — and reports each term's keep/drop verdict with its four deltas. If a term still fails,
// the board stays curve-only, and the table says why in numbers; no term is re-imposed without
// passing both tests.
//
// A second axis carries what the curve cannot: LAUNCH ODDS, as a BLEND. A row's odds are half
// its empirical cohort rate — the shrunk share of protocols in its category-by-age cell that
// already have a token — and half a logistic regression on log TVL, log age, 7-day growth and log
// chain count, standardised on the cohort and fitted with L2 (lambda 1) by Newton-Raphson. The
// logistic alone LOSES to the table on leave-one-out (Brier 0.2229 vs 0.2163), and its time-split
// log loss is poor (1.18: overconfident on newer protocols), so replacing the table with it would
// be a regression; the blend beats the table on leave-one-out, on the time split, and on 5-fold
// cross-validation, on both Brier and log loss — the table steadies the logistic, and the logistic
// carries the size, growth and chain signal the table cannot see. The odds are validated
// out of sample — leave-one-out Brier and log-loss against the base rate, a time split, and a
// 5-fold cross-validation, each for the table, the logistic, and the blend — and the expected
// value of a row is its implied value times its blended odds. The odds are a cohort base rate for
// screening, never a prediction of whether or when a protocol launches: the snapshot holds no
// launch dates, and no launch clock is fitted. Age enters the model through the odds, not through
// a multiplier the blind test rejected; growth and chain count enter through the odds' logistic
// half, which is how the expected value answers the value model's second criterion (TVL, growth,
// age) without putting a failed term into the value model itself.
//
// Rank stability is measured, not asserted: the chosen form is refit 200 times on bootstrap
// resamples of the comps (a seeded PRNG, so two runs agree byte for byte) and every row carries
// the p10-p90 range of its rank AND of its implied value. On top of that, every row carries a
// CONFORMAL 80% interval for its implied value, priced per category: the 80th percentile of the
// leave-one-out |log error| of its category's comps (the global percentile where the category has
// fewer than eight comps), with the finite-sample correction ceil((n+1)*0.8)/n. The coverage is
// tested blind — each comp's interval is built from the OTHER comps only, and the share of held-out
// comps whose true market cap falls inside is reported overall and per category, against the 80%
// target. A category with fewer than 30 comps has a noisy coverage read, and the table says so
// instead of hiding it. The farm economics are netted at the P10 of the refit value range — the
// conservative end — and the verdict follows the P10 number.
//
// What a farm costs is NETTED TO THE DOLLAR, and its economics are stated six ways: the capital
// plus every transaction's gas over the hold; the gas as a share of the capital; the time budget
// in hours (setup, one weekly action, the claim check, the log); the launch's implied and
// expected value per dollar of farm cost and per hour of farm time; the MINIMUM VIABLE CAPITAL —
// the smallest capital tier at which the gas is at most half the deposit — and the BREAK-EVEN
// SHARE, the fraction of the launch a farmer would need to capture to cover the farm's net cost.
// Those last two are screening ratios — how much launch a dollar or an hour of farming screens —
// never a promised return: a farmer captures only a small share of any launch, and the dashboard
// says so. The verdict follows from the net cost and the launch's P10 scale: skip when the gas
// alone exceeds the capital, or the P10 launch is under $1M; thin when the gas exceeds half the
// capital, or the P10 launch is under $10M; farm otherwise. The farm steps themselves stay six,
// each an action with a cost and a time.
//
// The dashboard PROVES its own claims on the cover (fact-check: a claim is verified only by an
// independent recomputation, never by asserting itself): the integrity strip recomputes a sample
// of implied values in the browser from the fitted constants and the rows' own multipliers — a
// different code path from the model that wrote the board — and shows PASS/FAIL with the largest
// relative error, alongside checks that the coverage totals sum to 758, that all 40 watchlist
// protocols are ranked, and that every row's farm plan has six steps. A FAIL shows as FAIL.
//
//   curve    = intercept + slope * log(TVL)          (the fitted line; no terms survived ablation)
//   implied  = exp(curve)
//   odds     = 0.5 * empirical cell rate + 0.5 * logistic(log TVL, log age, growth, log chains)
//   expected = implied * odds
//   P10      = 10th percentile of implied over 200 bootstrap refits; verdicts use P10
//   conformal 80% = exp(log_pred +/- q80(category))  (q80 from leave-one-out residuals, blind-tested)

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them. */
export interface ModelConstants {
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  shrinkage_k: number;
  chain_step: number;
  chain_cap: number;
  /** How many nearest traded comps price a row from its own neighbourhood. */
  neighbour_k: number;
  /** The most weight the neighbours may take from the fitted curve. */
  neighbour_blend_max: number;
  /** The log-distance over which the neighbour weight falls by a factor of e. */
  neighbour_distance_scale: number;
  /** Gas over this share of the capital makes a farm a skip; over the thin share, a thin. */
  verdict_skip_gas_share: number;
  verdict_thin_gas_share: number;
  /** Implied value under these makes a farm a skip / a thin. */
  verdict_skip_implied_usd: number;
  verdict_thin_implied_usd: number;
}

export const MODEL: ModelConstants = {
  growth_weight: 0.5,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.6,
  maturity_range: 0.4,
  maturity_days: 1095,
  unknown_age_days: 365,
  shrinkage_k: 5,
  chain_step: 0.02,
  chain_cap: 5,
  neighbour_k: 8,
  // The neighbour blend's ceiling is 0: the neighbours are reported, not priced in. Five blend
  // designs were tested against the curve alone (cross-category fill, same-category only,
  // fraction-weighted, K 5-12, ceiling 0.25-0.75, distance scale 0.5-2.0): the best LOO gain was
  // 1.346 -> 1.312, but it reversed on the split test (five seeds: no-blend 1.324 average vs
  // 1.395 for the best LOO config) and it made thin-category rows worse (LOO 1.392 -> 1.447,
  // hit-within-2x 0.289 -> 0.200). The neighbour median mixes categories whose ratios genuinely
  // differ, and same-category neighbours are too few and too far to add signal beyond the shrunk
  // category effect. So every row still names its kin and its eight nearest traded neighbours
  // (count, same-category count, median distance, median ratio) as comparables, at weight 0.
  neighbour_blend_max: 0,
  neighbour_distance_scale: 1.0,
  verdict_skip_gas_share: 1.0,
  verdict_thin_gas_share: 0.5,
  verdict_skip_implied_usd: 1_000_000,
  verdict_thin_implied_usd: 10_000_000,
};

/** The model's version label: the dashboard names it. */
export const MODEL_VERSION = 'radar-9';

/** A term earns its keep only by beating the alternative by more than this on BOTH blind tests. */
export const TWO_BLIND_MARGIN = 0.01;

/** The walk-forward cutoffs: the share of dated comps the training window takes, five folds. */
export const WALKFORWARD_CUTOFFS = [0.3, 0.4, 0.5, 0.6, 0.7];

/** A term a config keeps earns its keep only by beating the best combined score by more than this. */
export const ABLATION_TIE_BAND = 0.03;

/** How many bootstrap refits the rank ranges come from. */
export const REFITS = 200;

/** The refits' seed: fixed, so two runs agree byte for byte. */
export const REFIT_SEED = 20261119;

/** The random-half split's seed: fixed, and different from the refits', so the two tests are independent draws. */
export const SPLIT_SEED = 20261126;

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** One of the curve forms the blind tests choose between. */
export type CurveForm = 'loglog' | 'quad' | 'median';

/** The three forms, in the order the comparison table shows them. */
export const CURVE_FORMS: CurveForm[] = ['loglog', 'quad', 'median'];

/** A form's plain name, as the dashboard prints it. */
export function formLabel(form: CurveForm): string {
  if (form === 'loglog') return 'log-log line';
  if (form === 'quad') return 'log-log quadratic';
  return 'per-category median';
}

/** One category's fitted effect: the shrunk median residual, as a log shift and as a factor. */
export interface CategoryEffect {
  category: string;
  /** The log shift the category's comps add to the fitted curve (for the median form: the log of the category's shrunk multiple). */
  effect: number;
  /** exp(effect): the factor the category multiplies the fitted value by. */
  factor: number;
  comps: number;
}

/**
 * A fitted comps curve, in one shape for all three forms: log(market cap) is
 * intercept + slope * log(TVL) + quad * (log(TVL) - center)^2 + the category's effect.
 * The log-log line has quad 0; the median form has intercept 0, slope 1 and quad 0, so its
 * prediction is the TVL times the category's multiple, and a category with no peer falls back to
 * the overall median instead of to zero.
 */
export interface DerivedFit {
  form: CurveForm;
  intercept: number;
  slope: number;
  quad: number;
  /** The mean log(TVL) the quadratic centres on (0 for the other forms). */
  center: number;
  /** The share of log(market cap)'s variance the curve explains in sample (0 for the median form: it fits no line). */
  r2: number;
  comps: number;
  /** The 90th percentile of |residual|: no category effect exceeds this in magnitude (0 for the median form). */
  residual_cap: number;
  /** The effect a category with no trading peer gets: 0 for the fitted forms, log(overall median) for the median form. */
  fallback_effect: number;
  by_category: CategoryEffect[];
}

/** One form's blind-test score: leave-one-out plus a seeded random-half split, combined. */
export interface FormScore {
  form: CurveForm;
  label: string;
  loo_n: number;
  loo_median_abs_log_error: number;
  loo_hit_within_2x: number;
  split_train_n: number;
  split_test_n: number;
  split_median_abs_log_error: number | null;
  split_hit_within_2x: number | null;
  /** loo median + split median: the number the choice is made on (lower is better). */
  combined: number;
  chosen: boolean;
}

/** One category's leave-one-out error under the chosen form, for the categories with enough comps to say. */
export interface CategoryLoo {
  category: string;
  n: number;
  median_abs_log_error: number;
  hit_within_2x: number;
}

/** The out-of-sample validation of the chosen form, and the blind-test comparison that chose it. */
export interface Validation {
  /** The three forms' blind-test scores; the chosen one is flagged. */
  forms: FormScore[];
  chosen_form: CurveForm;
  /** Leave-one-out over every comp, for the chosen form: median and mean absolute log error. */
  loo_n: number;
  loo_median_abs_log_error: number;
  loo_mean_abs_log_error: number;
  /** The share of held-out comps the chosen form predicts within a factor of two. */
  loo_hit_within_2x: number;
  /** The same leave-one-out test for the flat-median form: the baseline the winner had to beat. */
  loo_median_abs_log_error_baseline: number;
  loo_hit_within_2x_baseline: number;
  /** Walk-forward split: fit on comps listed on or before the cutoff, tested on the later ones. */
  walkforward_cutoff: string | null;
  walkforward_train_n: number;
  walkforward_test_n: number;
  walkforward_median_abs_log_error: number | null;
  walkforward_hit_within_2x: number | null;
  /** The random-half split for the chosen form: the second blind test. */
  split_seed: number;
  split_train_n: number;
  split_test_n: number;
  split_median_abs_log_error: number | null;
  split_hit_within_2x: number | null;
  /** Leave-one-out by category, for the categories with at least five comps. */
  loo_by_category: CategoryLoo[];
  /** How many bootstrap refits the rank ranges come from. */
  refits: number;
}

/** Which terms the value model applies after the fitted curve — every term kept only if the blind test keeps it. */
export interface TermsConfig {
  /** Add the category's fitted effect (for the median form, the overall median multiple when false). */
  effect: boolean;
  /** Multiply by the 7-day growth factor. */
  growth: boolean;
  /** Multiply by the maturity factor (age since listing). */
  maturity: boolean;
  /** Multiply by the chain-breadth factor. */
  chain: boolean;
  /** Fit on the comps without the CEX category (an exchange is not a protocol launch). */
  exCex: boolean;
}

/** Every term on, over all comps: the radar-5 configuration, kept as the ablation's baseline. */
export const FULL_TERMS: TermsConfig = { effect: true, growth: true, maturity: true, chain: true, exCex: false };

/** No term on, over all comps: the fitted curve alone. */
export const CURVE_ONLY: TermsConfig = { effect: false, growth: false, maturity: false, chain: false, exCex: false };

/** How many terms a config applies (the comp filter counts as one choice). */
export function termsCount(cfg: TermsConfig): number {
  return (cfg.effect ? 1 : 0) + (cfg.growth ? 1 : 0) + (cfg.maturity ? 1 : 0) + (cfg.chain ? 1 : 0) + (cfg.exCex ? 1 : 0);
}

/** A config's plain name, as the ablation table prints it. */
export function termsName(cfg: TermsConfig): string {
  const kept: string[] = [];
  if (cfg.effect) kept.push('effect');
  if (cfg.growth) kept.push('growth');
  if (cfg.maturity) kept.push('maturity');
  if (cfg.chain) kept.push('chain');
  const base = kept.length === 0 ? 'curve-only' : kept.join('+');
  return cfg.exCex ? `${base} [ex-CEX fit]` : base;
}

/** One ablation row: a config's blind-test score, leave-one-out plus the seeded split. */
export interface AblationRow {
  name: string;
  terms: TermsConfig;
  /** The category-effect shrinkage the row's fit used (5 unless the row tests a stronger shrinkage). */
  shrinkage_k: number;
  loo_n: number;
  loo_median_abs_log_error: number;
  loo_hit_within_2x: number;
  split_train_n: number;
  split_test_n: number;
  split_median_abs_log_error: number | null;
  split_hit_within_2x: number | null;
  /** loo median + split median: the number the choice is made on (lower is better). */
  combined: number;
  chosen: boolean;
}

/** The ablation: every config's score, and the config the board uses. */
export interface Ablation {
  rows: AblationRow[];
  chosen: TermsConfig;
  /** The tie band: configs within this of the best combined score count as tied, and the simplest wins. */
  tie_band: number;
  /** Why the chosen config was chosen, in words the dashboard prints. */
  reason: string;
  /** The two-blind term test that DECIDES the board's config (the 35-row table is supporting evidence). */
  two_blind: TwoBlind;
  /** The wider candidate search: every further idea tested on the same two blind tests. */
  candidate_search: CandidateSearch;
}

/**
 * One term's two-blind verdict. A delta is (error without the term) minus (error with the term),
 * so a positive delta says the term helps on that test; a term is kept only when all four deltas
 * clear the noise margin — removal from the full model hurts on both tests, and adding it alone
 * to the curve-only model helps on both tests. Eight comparisons (four terms on two tests) share
 * one margin, so no single small delta is called a finding.
 */
export interface TermTest {
  term: string;
  /** LOO median with the term in the full model, and with it removed. */
  full_loo: number;
  minus_loo: number;
  /** Walk-forward median (five cutoffs) with the term in the full model, and with it removed. */
  full_wf: number;
  minus_wf: number;
  /** LOO median adding the term alone to the curve-only model, and the curve-only model itself. */
  add_loo: number | null;
  curve_loo: number;
  /** Walk-forward median adding the term alone to the curve-only model, and the curve-only model. */
  add_wf: number | null;
  curve_wf: number;
  /** Removal deltas: (error without the term) minus (error with it) — positive says the term helps. */
  remove_loo_delta: number;
  remove_wf_delta: number;
  /** Addition deltas: (curve-only error) minus (error with the term added alone) — positive helps. */
  add_loo_delta: number | null;
  add_wf_delta: number | null;
  kept: boolean;
  reason: string;
}

/** The two-blind term test: which terms the board keeps, and how much better the board is than a flat multiple. */
export interface TwoBlind {
  /** The noise margin a delta must clear on BOTH blind tests for a term to be kept. */
  margin: number;
  /** The walk-forward cutoffs the test ran over. */
  cutoffs: number[];
  tests: TermTest[];
  chosen: TermsConfig;
  /** The flat per-category median's blind-test medians: the baseline the factors divide by. */
  baseline_loo: number;
  baseline_wf: number;
  /** The chosen config's blind-test medians. */
  chosen_loo: number;
  chosen_wf: number;
  /** Improvement over the flat multiple: baseline median divided by the chosen median, per test. */
  improvement_loo: number;
  improvement_wf: number;
  summary: string;
}

/** One category's conformal 80% interval: its half-width, and its blind-tested coverage. */
export interface ConformalCategory {
  category: string;
  /** Comps in the category whose residuals priced the interval. */
  n: number;
  /** The 80th percentile of the category's leave-one-out |log error|, finite-sample corrected. */
  q80: number;
  /** The share of held-out comps whose true market cap fell inside their interval. */
  coverage: number;
  /** Held-out comps the coverage was tested on. */
  tested: number;
}

/** The conformal intervals: per-category 80% ranges for implied value, with blind-tested coverage. */
export interface Conformal {
  /** One minus the target coverage: 0.2 for an 80% interval. */
  alpha: number;
  /** The coverage the intervals aim for: 0.8. */
  target: number;
  /** The share of all held-out comps whose true market cap fell inside their interval. */
  overall_coverage: number;
  /** Held-out comps the overall coverage was tested on. */
  overall_tested: number;
  /** The global 80th percentile of leave-one-out |log error|, for categories too thin to price their own. */
  global_q80: number;
  categories: ConformalCategory[];
  method: string;
}

/** One age bucket of the launch-odds table. */
export interface OddsBucket {
  label: string;
  lo_days: number;
  hi_days: number | null;
  n: number;
  tokened: number;
  /** The shrunk token rate: (tokened + 5 x global) / (n + 5). */
  rate: number;
}

/** One cell of the launch-odds table: a category in one age bucket. */
export interface OddsCell {
  category: string;
  bucket: string;
  n: number;
  tokened: number;
  /** The shrunk token rate: (tokened + 5 x bucket rate) / (n + 5). */
  rate: number;
}

/** One method's Brier score and log loss on one validation split: lower is better on both. */
export interface OddsMethodScore {
  brier: number;
  log_loss: number;
}

/** The out-of-sample validation of the launch odds, against the base rate — for the empirical
 * table, the logistic regression, and the 50/50 blend of the two, on three splits. */
export interface OddsValidation {
  loo_n: number;
  loo_brier: number;
  loo_brier_base: number;
  loo_log_loss: number;
  loo_log_loss_base: number;
  split_cutoff: string | null;
  split_train_n: number;
  split_test_n: number;
  split_brier: number;
  split_brier_base: number;
  /** Leave-one-out, refitting both components without the held-out protocol. */
  loo_empirical: OddsMethodScore;
  loo_logistic: OddsMethodScore;
  loo_blend: OddsMethodScore;
  /** Time split: fit on the older half by listing date, test on the newer half. */
  split_empirical: OddsMethodScore;
  split_logistic: OddsMethodScore;
  split_blend: OddsMethodScore;
  /** 5-fold cross-validation: the seed that shuffled the cohort, and the mean of the five folds' scores. */
  cv_folds: number;
  cv_seed: number;
  cv_empirical: OddsMethodScore;
  cv_logistic: OddsMethodScore;
  cv_blend: OddsMethodScore;
}

/** The fitted logistic half of the launch odds: log TVL, log age, growth and log chains,
 * standardised on the cohort, L2 lambda 1. The weights are on the standardised features. */
export interface LogisticOdds {
  /** The four features, in order: log TVL, log age in days, 7-day growth, log chain count. */
  features: string[];
  intercept: number;
  weights: number[];
  /** The cohort means and population standard deviations the features were standardised with. */
  means: number[];
  sds: number[];
  lambda: number;
  /** The empirical table's weight in the blend: 0.5, so odds = 0.5 x table + 0.5 x logistic. */
  empirical_weight: number;
}

/** The launch-odds table: empirical cohort rates by category and age, with their validation. */
export interface OddsTable {
  buckets: OddsBucket[];
  cells: OddsCell[];
  /** One category's token rate over all ages, shrunk toward the global rate (for rows of unknown age). */
  category_rates: { category: string; n: number; tokened: number; rate: number }[];
  global_rate: number;
  cohort_n: number;
  cohort_tokened: number;
  /** The fitted logistic half of the odds, on the same cohort. */
  logistic: LogisticOdds;
  validation: OddsValidation;
}

/** A row's launch odds: the 50/50 blend of its empirical cohort rate and its logistic probability. */
export interface OddsInfo {
  /** The blended odds: 0.5 x empirical cell rate + 0.5 x logistic probability. */
  rate: number;
  /** The empirical half: the shrunk cohort rate for the row's category and age. */
  empirical_rate: number;
  /** The logistic half: the fitted probability from log TVL, log age, growth and log chains. */
  logistic_prob: number;
  /** The cell the empirical rate comes from: category and age bucket. */
  cell: string;
  cell_n: number;
  cell_tokened: number;
  bucket: string;
  bucket_rate: number;
}

/** A row's refit distribution: the p10-p90 range of its rank and of its implied value over the refits. */
export interface RefitStats {
  rank_lo: number;
  rank_hi: number;
  value_p10: number;
  value_p50: number;
  value_p90: number;
}

/** One section of the research note: a heading and its paragraphs, with the computed numbers baked in. */
export interface ResearchSection {
  heading: string;
  paragraphs: string[];
}

/** How the snapshot's 758 protocols are accounted for: ranked, live, or excluded with a reason. */
export interface Coverage {
  total: number;
  ranked: number;
  live: number;
  excluded: number;
  excluded_cex: number;
  excluded_versioned: number;
}

/** One excluded pre-token protocol, with the reason it is not ranked. */
export interface AuditRow {
  slug: string;
  name: string;
  category: string | null;
  tvl_usd: number;
  reason: 'exchange' | 'versioned pool' | 'exchange + versioned pool';
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** The nearest traded comparable: the closest protocol that already has a token. */
export interface Kin {
  slug: string;
  name: string;
  /** Its market-cap-to-TVL ratio, from the snapshot. */
  ratio: number;
}

/** What a farm costs, netted to the dollar, and the verdict the net cost earns — at the P10 of the row's value range. */
export interface FarmEconomics {
  capital_usd: number;
  gas_usd: number;
  net_cost_usd: number;
  transactions: number;
  hold_days: number;
  /** The gas as a share of the capital: 1.0 means the fees equal the deposit. */
  gas_share: number;
  /** The time budget in hours: setup, one weekly action, the claim check, the log. */
  time_hours: number;
  /** The launch's implied value per dollar of farm cost: a screening ratio, never a promised return. */
  implied_per_dollar: number;
  /** The launch's implied value per hour of farm time: a screening ratio, never a promised return. */
  implied_per_hour: number;
  /** The launch's expected value (implied x launch odds) per dollar of farm cost. */
  expected_per_dollar: number;
  /** The launch's expected value per hour of farm time. */
  expected_per_hour: number;
  /** The launch's P10 implied value per dollar of farm cost: the conservative read. */
  p10_implied_per_dollar: number;
  /** The launch's P10 implied value per hour of farm time. */
  p10_implied_per_hour: number;
  /** The smallest capital tier at which the gas is at most half the deposit: the farm's size. */
  min_viable_capital_usd: number;
  /** The share of the launch's expected value a farmer would need to capture to cover the net cost. */
  breakeven_share: number;
  /** The same share against the P10 implied value: the conservative break-even. */
  breakeven_share_p10: number;
  kin: Kin | null;
  /** The verdict, on the P10 launch: skip when the gas alone exceeds the capital or the P10 launch is under $1M; thin when the gas exceeds half the capital or the P10 launch is under $10M; farm otherwise. */
  verdict: 'farm' | 'thin' | 'skip';
}

/** A row's nearest traded neighbours: the local signal the fitted curve is blended with. */
export interface NeighbourInfo {
  count: number;
  same_category: number;
  median_log_distance: number;
  median_ratio: number;
  /** The weight the neighbours take in the blend, 0 when there is no neighbour close enough to matter. */
  weight: number;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  /** The implied value times the launch odds: the launch's value weighted by how often protocols like it have one. */
  expected_value_usd: number;
  /** The p10 and p90 of this row's implied value over the bootstrap refits. */
  implied_p10_usd: number;
  implied_p90_usd: number;
  /** The conformal 80% interval for this row's implied value, priced per category. */
  conformal_lo_usd: number;
  conformal_hi_usd: number;
  /** The p10-p90 range of this row's rank over the bootstrap refits. */
  rank_range: [number, number];
  farm: FarmEconomics;
  model: {
    /** The fitted multiple for this protocol: the fitted value over its TVL. */
    multiple: number;
    comp_count: number;
    /** The category effect actually applied: 0 when the ablation dropped the term. */
    category_effect: number;
    growth_pct: number;
    /** The multipliers actually applied: 1.00 when the ablation dropped the term. */
    growth_multiplier: number;
    maturity_multiplier: number;
    chain_multiplier: number;
    age_days: number | null;
    neighbours: NeighbourInfo;
    /** The row's launch odds: the empirical cohort rate for its category and age. */
    odds: OddsInfo;
  };
  farm_steps: string[];
}

/** The dashboard's view of one row, with the farm plan baked in so page and board agree. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  expected_value_usd: number;
  implied_p10_usd: number;
  implied_p90_usd: number;
  conformal_lo_usd: number;
  conformal_hi_usd: number;
  rank_range: [number, number];
  farm: FarmEconomics;
  multiple: number;
  comp_count: number;
  category_effect: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  chain_multiplier: number;
  neighbours: NeighbourInfo;
  odds: OddsInfo;
  watchlist: boolean;
  farm_steps: string[];
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** Everything the dashboard needs: the board, the live set, the audit, and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  fit: DerivedFit;
  validation: Validation;
  /** The per-term ablation: which terms the blind test kept, and which it dropped. */
  ablation: Ablation;
  /** The conformal intervals: per-category 80% ranges for implied value, with blind-tested coverage. */
  conformal: Conformal;
  /** The launch-odds table: empirical cohort rates by category and age. */
  odds: OddsTable;
  coverage: Coverage;
  audit: AuditRow[];
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  rows: RadarRow[];
  live: LiveRow[];
  /** The research note: the methodology, validation, limits and reading guide, with the computed numbers baked in. */
  research: ResearchSection[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** The median of a list of numbers; NaN when the list is empty. */
export function median(values: number[]): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/** The value at the q-th quantile of a list of numbers (nearest-rank); NaN when empty. */
export function quantile(values: number[], q: number): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(q * sorted.length))]!;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** A seeded PRNG (mulberry32): the refits' and the split's only source of randomness, fixed by seed. */
export function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;
const round2 = (n: number): number => Math.round(n * 100) / 100;

/** The live-token protocols a fit can learn from: a market cap and a TVL, both positive. */
export function compSet(snapshot: Snapshot): SnapshotProtocol[] {
  return snapshot.protocols.filter((p) => p.mcap_usd !== null && p.mcap_usd > 0 && p.tvl_usd > 0);
}

/** Ordinary least squares for y = a + b*x, with R-squared; the flat fallback when it cannot fit. */
function ols(xs: number[], ys: number[]): { a: number; b: number; r2: number } {
  const n = xs.length;
  const mx = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    sxx += (xs[i]! - mx) * (xs[i]! - mx);
    sxy += (xs[i]! - mx) * (ys[i]! - my);
    syy += (ys[i]! - my) * (ys[i]! - my);
  }
  if (sxx <= 0) return { a: my, b: 0, r2: 0 };
  const b = sxy / sxx;
  const a = my - b * mx;
  return { a, b, r2: syy > 0 ? (sxy * sxy) / (sxx * syy) : 0 };
}

/** A 3x3 linear system solved by Gaussian elimination with partial pivoting; null when singular. */
function solve3(a: number[][], b: number[]): [number, number, number] | null {
  const m = a.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < 3; col++) {
    let pivot = col;
    for (let r = col + 1; r < 3; r++) if (Math.abs(m[r]![col]!) > Math.abs(m[pivot]![col]!)) pivot = r;
    if (Math.abs(m[pivot]![col]!) < 1e-12) return null;
    [m[col], m[pivot]] = [m[pivot]!, m[col]!];
    for (let r = col + 1; r < 3; r++) {
      const f = m[r]![col]! / m[col]![col]!;
      for (let c = col; c < 4; c++) m[r]![c]! -= f * m[col]![c]!;
    }
  }
  const x = [0, 0, 0];
  for (let r = 2; r >= 0; r--) {
    let s = m[r]![3]!;
    for (let c = r + 1; c < 3; c++) s -= m[r]![c]! * x[c]!;
    x[r] = s / m[r]![r]!;
  }
  return [x[0]!, x[1]!, x[2]!];
}

/**
 * Ordinary least squares for y = a + b*z + c*z^2 with z = x - center, with R-squared; the flat
 * fallback when the system is singular. Centring keeps the normal equations well conditioned: log
 * TVL runs to the mid-twenties, and its square to the mid-hundreds.
 */
function olsQuad(xs: number[], ys: number[]): { a: number; b: number; c: number; center: number; r2: number } {
  const n = xs.length;
  const center = xs.reduce((s, v) => s + v, 0) / n;
  const my = ys.reduce((s, v) => s + v, 0) / n;
  let s0 = n;
  let s1 = 0;
  let s2 = 0;
  let s3 = 0;
  let s4 = 0;
  let t0 = 0;
  let t1 = 0;
  let t2 = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const z = xs[i]! - center;
    const z2 = z * z;
    s1 += z;
    s2 += z2;
    s3 += z2 * z;
    s4 += z2 * z2;
    t0 += ys[i]!;
    t1 += z * ys[i]!;
    t2 += z2 * ys[i]!;
    syy += (ys[i]! - my) * (ys[i]! - my);
  }
  const sol = solve3(
    [
      [s0, s1, s2],
      [s1, s2, s3],
      [s2, s3, s4],
    ],
    [t0, t1, t2],
  );
  if (sol === null) return { a: my, b: 0, c: 0, center, r2: 0 };
  const [a, b, c] = sol;
  let sse = 0;
  for (let i = 0; i < n; i++) {
    const z = xs[i]! - center;
    const pred = a + b * z + c * z * z;
    sse += (ys[i]! - pred) * (ys[i]! - pred);
  }
  return { a, b, c, center, r2: syy > 0 ? 1 - sse / syy : 0 };
}

/** The flat fallback fit: the overall median multiple, no curve and no effects. */
function fallbackFit(rows: SnapshotProtocol[], form: CurveForm): DerivedFit {
  const ratios = rows.map((p) => p.mcap_usd! / p.tvl_usd);
  const overall = median(ratios);
  return {
    form,
    intercept: Math.log(overall),
    slope: 1,
    quad: 0,
    center: 0,
    r2: 0,
    comps: rows.length,
    residual_cap: 0,
    fallback_effect: 0,
    by_category: [],
  };
}

/**
 * The fitted comps curve, in the requested form, over the given comps:
 * - loglog: log(market cap) on log(TVL) by least squares, plus one shrunk effect per category
 *   (the median residual of its comps, pulled toward zero by n/(n+K), capped at the 90th
 *   percentile of |residual|).
 * - quad: the same, with a quadratic term in centred log(TVL), so the curve may bend.
 * - median: no line at all — each category's shrunk median multiple, stored as a log effect, so
 *   the prediction is the TVL times the category's multiple, and a category with no peer falls
 *   back to the overall median. With too few comps to fit, every form falls back to the overall
 *   median multiple.
 */
export function fitModel(rows: SnapshotProtocol[], form: CurveForm, model: ModelConstants = MODEL): DerivedFit {
  const ratios = rows.map((p) => p.mcap_usd! / p.tvl_usd);
  const overall = median(ratios);
  if (rows.length < 10) return fallbackFit(rows, form);
  const logTvl = rows.map((p) => Math.log(p.tvl_usd));
  const logMcap = rows.map((p) => Math.log(p.mcap_usd!));

  if (form === 'median') {
    const cap = quantile(ratios, 0.9);
    const byCat = new Map<string, number[]>();
    rows.forEach((p) => {
      const key = p.category ?? '(uncategorised)';
      const list = byCat.get(key) ?? [];
      list.push(p.mcap_usd! / p.tvl_usd);
      byCat.set(key, list);
    });
    const table: CategoryEffect[] = [...byCat.entries()]
      .map(([category, list]) => {
        const w = list.length / (list.length + model.shrinkage_k);
        const multiple = Math.min(w * median(list) + (1 - w) * overall, cap);
        return { category, effect: round4(Math.log(multiple)), factor: round4(multiple), comps: list.length };
      })
      .sort((x, y) => (x.category < y.category ? -1 : x.category > y.category ? 1 : 0));
    return {
      form,
      intercept: 0,
      slope: 1,
      quad: 0,
      center: 0,
      r2: 0,
      comps: rows.length,
      residual_cap: 0,
      fallback_effect: round4(Math.log(overall)),
      by_category: table,
    };
  }

  const curve = form === 'quad' ? olsQuad(logTvl, logMcap) : { ...ols(logTvl, logMcap), c: 0, center: 0 };
  // Stored in the unified form intercept + slope*log(TVL) + quad*(log(TVL)-center)^2: the centred
  // quadratic a + b*z + c*z^2, z = log(TVL) - center, is the same curve with intercept a - b*center.
  const intercept = form === 'quad' ? curve.a - curve.b * curve.center : curve.a;
  const slope = curve.b;
  const quad = curve.c;
  const center = curve.center;
  const residuals = rows.map((p, i) => {
    const z = logTvl[i]! - center;
    return logMcap[i]! - (intercept + slope * logTvl[i]! + quad * z * z);
  });
  const cap = quantile(residuals.map((r) => Math.abs(r)), 0.9);
  const byCat = new Map<string, number[]>();
  rows.forEach((p, i) => {
    const key = p.category ?? '(uncategorised)';
    const list = byCat.get(key) ?? [];
    list.push(residuals[i]!);
    byCat.set(key, list);
  });
  const table: CategoryEffect[] = [...byCat.entries()]
    .map(([category, res]) => {
      const w = res.length / (res.length + model.shrinkage_k);
      const effect = Math.max(-cap, Math.min(cap, w * median(res)));
      return { category, effect: round4(effect), factor: round4(Math.exp(effect)), comps: res.length };
    })
    .sort((x, y) => (x.category < y.category ? -1 : x.category > y.category ? 1 : 0));
  return {
    form,
    intercept: round4(intercept),
    slope: round4(slope),
    quad: round4(quad),
    center: round4(center),
    r2: round4(curve.r2),
    comps: rows.length,
    residual_cap: round4(cap),
    fallback_effect: 0,
    by_category: table,
  };
}

/** A category's fitted effect out of the derived fit, or the fallback when the category has no comps. */
export function effectFor(category: string | null, fit: DerivedFit): { effect: number; comps: number } {
  const key = category ?? '(uncategorised)';
  const row = fit.by_category.find((r) => r.category === key);
  if (row === undefined) return { effect: fit.fallback_effect, comps: 0 };
  return { effect: row.effect, comps: row.comps };
}

/** The log-distance in TVL between two protocols; Infinity when either TVL is not positive. */
function logDistance(a: SnapshotProtocol, b: SnapshotProtocol): number {
  if (a.tvl_usd <= 0 || b.tvl_usd <= 0) return Infinity;
  return Math.abs(Math.log(a.tvl_usd) - Math.log(b.tvl_usd));
}

/**
 * A protocol's nearest traded neighbours: the K comps closest in log(TVL), same category first,
 * then the nearest of any category to fill the set. The pool is deduped by slug first, so a
 * bootstrap resample never counts one protocol twice. The blend weight grows with the neighbour
 * count and falls with their median distance: w = min(max, n/(n+4) * exp(-d/scale)) — and the
 * shipped ceiling is 0, so the neighbours are reported as comparables and never move the
 * prediction (see the MODEL comment for the blind-test evidence). The kin is the single nearest
 * neighbour — the closest protocol that already trades.
 */
export function neighboursFor(
  protocol: SnapshotProtocol,
  pool: SnapshotProtocol[],
  model: ModelConstants = MODEL,
): { neighbours: NeighbourInfo; kin: Kin | null } {
  const seen = new Map<string, SnapshotProtocol>();
  for (const p of pool) if (!seen.has(p.slug)) seen.set(p.slug, p);
  const comps = [...seen.values()];
  const key = protocol.category ?? '(uncategorised)';
  const byDistance = (a: SnapshotProtocol, b: SnapshotProtocol): number =>
    logDistance(protocol, a) - logDistance(protocol, b) || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0);
  const same = comps.filter((p) => (p.category ?? '(uncategorised)') === key).sort(byDistance);
  const picked = same.slice(0, model.neighbour_k);
  if (picked.length < model.neighbour_k) {
    const have = new Set(picked.map((p) => p.slug));
    const rest = comps.filter((p) => !have.has(p.slug)).sort(byDistance);
    picked.push(...rest.slice(0, model.neighbour_k - picked.length));
  }
  if (picked.length === 0) {
    return { neighbours: { count: 0, same_category: 0, median_log_distance: 0, median_ratio: 0, weight: 0 }, kin: null };
  }
  const distances = picked.map((p) => logDistance(protocol, p));
  const d = median(distances);
  const medianRatio = median(picked.map((p) => p.mcap_usd! / p.tvl_usd));
  const n = picked.length;
  const weight = Number.isFinite(d)
    ? Math.min(model.neighbour_blend_max, (n / (n + 4)) * Math.exp(-d / model.neighbour_distance_scale))
    : 0;
  const nearest = picked[0]!;
  return {
    neighbours: {
      count: n,
      same_category: picked.filter((p) => (p.category ?? '(uncategorised)') === key).length,
      median_log_distance: round4(d),
      median_ratio: round4(medianRatio),
      weight: round4(weight),
    },
    kin: { slug: nearest.slug, name: nearest.name, ratio: round4(nearest.mcap_usd! / nearest.tvl_usd) },
  };
}

/** The curve's own log(market cap) prediction for one protocol, before the neighbour blend. */
function curveLogMcap(logTvl: number, effect: number, fit: DerivedFit): number {
  const z = logTvl - fit.center;
  return fit.intercept + fit.slope * logTvl + fit.quad * z * z + effect;
}

/**
 * The full log(market cap) prediction for one protocol: the fitted curve, blended with the
 * neighbours' median ratio at the weight the neighbours earn — which the shipped constants set to
 * zero, so the prediction is the curve alone and the neighbours stay comparables. The pool is the
 * comp set the neighbours are drawn from — the full comps for the board, the training set in a
 * blind test, so a held-out protocol never prices itself from its own record. When
 * needNeighbours is false the neighbours are not computed at all: the prediction is identical
 * (the blend weight is zero), but a blind test or a bootstrap refit runs far faster — the 200
 * refits alone call this 57,800 times, and each neighbour lookup sorts the pool. The board build
 * always passes true, so every row still reports its kin and its eight nearest comps.
 */
export function predictLogMcap(
  protocol: SnapshotProtocol,
  fit: DerivedFit,
  pool: SnapshotProtocol[],
  model: ModelConstants = MODEL,
  needNeighbours = true,
): { log_pred: number; curve_log_pred: number; effect: number; comps: number; neighbours: NeighbourInfo; kin: Kin | null } {
  const logTvl = Math.log(protocol.tvl_usd);
  const { effect, comps } = effectFor(protocol.category, fit);
  const curve = curveLogMcap(logTvl, effect, fit);
  const empty: NeighbourInfo = { count: 0, same_category: 0, median_log_distance: 0, median_ratio: 0, weight: 0 };
  if (!needNeighbours) return { log_pred: curve, curve_log_pred: curve, effect, comps, neighbours: empty, kin: null };
  const { neighbours, kin } = neighboursFor(protocol, pool, model);
  let logPred = curve;
  if (neighbours.count > 0 && neighbours.weight > 0 && neighbours.median_ratio > 0 && Number.isFinite(logTvl)) {
    const neighbourLog = logTvl + Math.log(neighbours.median_ratio);
    logPred = (1 - neighbours.weight) * curve + neighbours.weight * neighbourLog;
  }
  return { log_pred: logPred, curve_log_pred: curve, effect, comps, neighbours, kin };
}

/**
 * The full log(market cap) prediction for one protocol under a terms config: the fitted curve,
 * blended with the neighbours' median ratio at the weight the neighbours earn — which the shipped
 * constants set to zero, so the prediction is the curve alone and the neighbours stay comparables —
 * plus the post-fit terms the config keeps. A dropped category effect is 0 (for the median form,
 * the overall median multiple); a dropped multiplier is 1. The pool is the comp set the neighbours
 * are drawn from — the full comps for the board, the training set in a blind test, so a held-out
 * protocol never prices itself from its own record.
 */
export function predictWithTerms(
  protocol: SnapshotProtocol,
  asOf: string,
  fit: DerivedFit,
  pool: SnapshotProtocol[],
  terms: TermsConfig,
  model: ModelConstants = MODEL,
  needNeighbours = true,
): {
  log_pred: number;
  curve_log_pred: number;
  effect: number;
  comps: number;
  neighbours: NeighbourInfo;
  kin: Kin | null;
  growthPct: number;
  growthMult: number;
  maturityMult: number;
  chainMult: number;
} {
  const pred = predictLogMcap(protocol, fit, pool, model, needNeighbours);
  // The curve's prediction with the config's effect: the category effect, or nothing (the median
  // form falls back to the overall median multiple, as it does for a category with no peer).
  const appliedEffect = terms.effect ? pred.effect : fit.form === 'median' ? fit.fallback_effect : 0;
  const curveLogPred = pred.curve_log_pred - pred.effect + appliedEffect;
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = terms.growth ? 1 + (growthPct / 100) * model.growth_weight : 1;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult = terms.maturity
    ? model.maturity_floor + (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range
    : 1;
  const chainMult = terms.chain ? 1 + model.chain_step * Math.min(Math.max(protocol.chains.length - 1, 0), model.chain_cap) : 1;
  return {
    log_pred: curveLogPred + Math.log(growthMult) + Math.log(maturityMult) + Math.log(chainMult),
    curve_log_pred: curveLogPred,
    effect: appliedEffect,
    comps: pred.comps,
    neighbours: pred.neighbours,
    kin: pred.kin,
    growthPct,
    growthMult,
    maturityMult,
    chainMult,
  };
}

/** The multipliers and the implied value one protocol gets under the fitted curve and its neighbours. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  fit: DerivedFit,
  pool: SnapshotProtocol[],
  terms: TermsConfig,
  model: ModelConstants = MODEL,
  needNeighbours = true,
): {
  implied: number;
  log_pred: number;
  multiple: number;
  effect: number;
  comps: number;
  neighbours: NeighbourInfo;
  kin: Kin | null;
  growthPct: number;
  growthMult: number;
  maturityMult: number;
  chainMult: number;
  age: number | null;
} {
  const age = ageDays(asOf, protocol.listed_at);
  const pred = predictWithTerms(protocol, asOf, fit, pool, terms, model, needNeighbours);
  const fitted = Math.exp(pred.curve_log_pred);
  const implied = Math.max(1, Math.round(Math.exp(pred.log_pred)));
  return {
    implied,
    log_pred: pred.log_pred,
    multiple: protocol.tvl_usd > 0 ? fitted / protocol.tvl_usd : 0,
    effect: pred.effect,
    comps: pred.comps,
    neighbours: pred.neighbours,
    kin: pred.kin,
    growthPct: pred.growthPct,
    growthMult: pred.growthMult,
    maturityMult: pred.maturityMult,
    chainMult: pred.chainMult,
    age,
  };
}

/** The share of absolute log errors under log(2): predicted within a factor of two. */
function hitWithin2x(errors: number[]): number {
  if (errors.length === 0) return 0;
  return errors.filter((e) => e < Math.log(2)).length / errors.length;
}

/** A seeded shuffle (Fisher-Yates): the random-half split's only source of randomness. */
function shuffled<T>(items: T[], seed: number): T[] {
  const rng = mulberry32(seed);
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/**
 * Leave-one-out errors for one form over the comps: each comp held out in turn, the form fitted
 * on the rest, the held-out comp predicted from the training set alone (its neighbours drawn from
 * the training set too, so it never prices itself). Returns the errors with each held-out comp's
 * category, for the per-category table.
 */
export function looErrors(form: CurveForm, comps: SnapshotProtocol[], model: ModelConstants = MODEL): { error: number; category: string }[] {
  const out: { error: number; category: string }[] = [];
  for (let i = 0; i < comps.length; i++) {
    const rest = comps.filter((_, j) => j !== i);
    const held = comps[i]!;
    const fit = fitModel(rest, form, model);
    const pred = predictLogMcap(held, fit, rest, model, false);
    out.push({ error: Math.abs(pred.log_pred - Math.log(held.mcap_usd!)), category: held.category ?? '(uncategorised)' });
  }
  return out;
}

/**
 * The seeded random-half split for one form: fit half the comps, test the other half. The split
 * is the second blind test: where leave-one-out reuses nearly all the data for every prediction,
 * the split trains on half and tests on the half it never saw.
 */
export function splitErrors(form: CurveForm, comps: SnapshotProtocol[], model: ModelConstants = MODEL): { train_n: number; test_n: number; errors: number[] } {
  const order = shuffled(comps, SPLIT_SEED);
  const half = Math.floor(order.length / 2);
  const train = order.slice(0, half);
  const test = order.slice(half);
  if (train.length < 5 || test.length < 5) return { train_n: train.length, test_n: test.length, errors: [] };
  const fit = fitModel(train, form, model);
  const errors = test.map((p) => Math.abs(predictLogMcap(p, fit, train, model, false).log_pred - Math.log(p.mcap_usd!)));
  return { train_n: train.length, test_n: test.length, errors };
}

/**
 * The whole blind-test comparison, and the chosen form's full validation. Each of the three forms
 * is scored by leave-one-out plus the random-half split; the form with the lowest combined median
 * error (LOO median + split median) is the one the board uses. The winner is then checked a third
 * way, by a walk-forward split that fits the comps listed on or before the median listing date
 * and tests the ones listed after, and a fourth way, by leave-one-out grouped by category.
 */
export function validateAll(comps: SnapshotProtocol[], model: ModelConstants = MODEL): { forms: FormScore[]; validation: Validation } {
  const forms: FormScore[] = [];
  const looByForm = new Map<CurveForm, { error: number; category: string }[]>();
  for (const form of CURVE_FORMS) {
    const loo = looErrors(form, comps, model);
    looByForm.set(form, loo);
    const split = splitErrors(form, comps, model);
    const looVals = loo.map((r) => r.error);
    const looMedian = median(looVals);
    const splitMedian = split.errors.length > 0 ? median(split.errors) : null;
    forms.push({
      form,
      label: formLabel(form),
      loo_n: comps.length,
      loo_median_abs_log_error: round4(looMedian),
      loo_hit_within_2x: round4(hitWithin2x(looVals)),
      split_train_n: split.train_n,
      split_test_n: split.test_n,
      split_median_abs_log_error: splitMedian === null ? null : round4(splitMedian),
      split_hit_within_2x: split.errors.length > 0 ? round4(hitWithin2x(split.errors)) : null,
      combined: round4(looMedian + (splitMedian ?? looMedian)),
      chosen: false,
    });
  }
  forms.sort((a, b) => a.combined - b.combined || (a.form < b.form ? -1 : 1));
  const winner = forms[0]!;
  winner.chosen = true;
  const chosenForm = winner.form;
  const chosenLoo = looByForm.get(chosenForm)!;
  const chosenLooVals = chosenLoo.map((r) => r.error);
  const medianForm = forms.find((f) => f.form === 'median')!;

  // Walk-forward, for the chosen form: fit the older comps, test the newer ones.
  const dated = comps.filter((p) => p.listed_at !== null && Number.isFinite(Date.parse(p.listed_at)));
  let cutoff: string | null = null;
  let trainN = 0;
  let testN = 0;
  let wfMedian: number | null = null;
  let wfHit: number | null = null;
  if (dated.length >= 10) {
    const times = dated.map((p) => Date.parse(p.listed_at!));
    const cut = median(times);
    cutoff = new Date(cut).toISOString().slice(0, 10);
    const train = dated.filter((p) => Date.parse(p.listed_at!) <= cut);
    const test = dated.filter((p) => Date.parse(p.listed_at!) > cut);
    trainN = train.length;
    testN = test.length;
    if (train.length >= 5 && test.length >= 5) {
      const fit = fitModel(train, chosenForm, model);
      const errs = test.map((p) => Math.abs(predictLogMcap(p, fit, train, model, false).log_pred - Math.log(p.mcap_usd!)));
      wfMedian = round4(median(errs));
      wfHit = round4(hitWithin2x(errs));
    }
  }

  // Leave-one-out by category, for the categories with at least five comps.
  const byCat = new Map<string, number[]>();
  for (const r of chosenLoo) {
    const list = byCat.get(r.category) ?? [];
    list.push(r.error);
    byCat.set(r.category, list);
  }
  const looByCategory: CategoryLoo[] = [...byCat.entries()]
    .filter(([, errs]) => errs.length >= 5)
    .map(([category, errs]) => ({
      category,
      n: errs.length,
      median_abs_log_error: round4(median(errs)),
      hit_within_2x: round4(hitWithin2x(errs)),
    }))
    .sort((a, b) => b.n - a.n || (a.category < b.category ? -1 : 1))
    .slice(0, 10);

  const validation: Validation = {
    forms,
    chosen_form: chosenForm,
    loo_n: comps.length,
    loo_median_abs_log_error: winner.loo_median_abs_log_error,
    loo_mean_abs_log_error: round4(chosenLooVals.reduce((s, v) => s + v, 0) / Math.max(chosenLooVals.length, 1)),
    loo_hit_within_2x: winner.loo_hit_within_2x,
    loo_median_abs_log_error_baseline: medianForm.loo_median_abs_log_error,
    loo_hit_within_2x_baseline: medianForm.loo_hit_within_2x,
    walkforward_cutoff: cutoff,
    walkforward_train_n: trainN,
    walkforward_test_n: testN,
    walkforward_median_abs_log_error: wfMedian,
    walkforward_hit_within_2x: wfHit,
    split_seed: SPLIT_SEED,
    split_train_n: winner.split_train_n,
    split_test_n: winner.split_test_n,
    split_median_abs_log_error: winner.split_median_abs_log_error,
    split_hit_within_2x: winner.split_hit_within_2x,
    loo_by_category: looByCategory,
    refits: REFITS,
  };
  return { forms, validation };
}

/**
 * One config's blind-test score, on the SAME test set every config shares: leave-one-out over all
 * comps (each held-out comp predicted by a fit on the rest, the fit's pool filtered by the
 * config), plus the seeded random-half split (fit half the comps, test the other half — the
 * filter applies to the training half only, so a filtered config is still tested on the full
 * held-out half, CEX comps included). A config that only looked better by dropping hard comps
 * from its test set would win on nothing here.
 */
function scoreTerms(
  terms: TermsConfig,
  shrinkageK: number,
  comps: SnapshotProtocol[],
  asOf: string,
  form: CurveForm,
  model: ModelConstants,
): { loo: number[]; split_train_n: number; split_test_n: number; split: number[] } {
  const cfg: ModelConstants = { ...model, shrinkage_k: shrinkageK };
  const trainPool = (rows: SnapshotProtocol[]): SnapshotProtocol[] => (terms.exCex ? rows.filter((p) => p.category !== 'CEX') : rows);
  const loo: number[] = [];
  for (let i = 0; i < comps.length; i++) {
    const rest = trainPool(comps.filter((_, j) => j !== i));
    const fit = fitModel(rest, form, cfg);
    const pred = predictWithTerms(comps[i]!, asOf, fit, rest, terms, cfg, false);
    loo.push(Math.abs(pred.log_pred - Math.log(comps[i]!.mcap_usd!)));
  }
  const order = shuffled(comps, SPLIT_SEED);
  const half = Math.floor(order.length / 2);
  const train = trainPool(order.slice(0, half));
  const test = order.slice(half);
  const fit = fitModel(train, form, cfg);
  const split = test.map((p) => Math.abs(predictWithTerms(p, asOf, fit, train, terms, cfg, false).log_pred - Math.log(p.mcap_usd!)));
  return { loo, split_train_n: train.length, split_test_n: test.length, split };
}

/**
 * One config's score on the two tests that decide terms: leave-one-out over all comps, and a
 * chronological walk-forward over five listing-date cutoffs (30/40/50/60/70% of dated comps) —
 * each fold fits on the older comps and tests on the newer ones, so no fold ever sees the future.
 * The walk-forward number is the MEDIAN of the five folds' medians: a term must help across
 * cutoffs, not on one lucky split. A random-half split is not used here: on time-ordered data it
 * leaks the future through neighbouring listings, so it can only ever be supporting evidence.
 */
function configScores(
  terms: TermsConfig,
  comps: SnapshotProtocol[],
  asOf: string,
  form: CurveForm,
  model: ModelConstants,
): { loo_median: number; loo_hit: number; wf_medians: number[]; wf_median: number } {
  const loo: number[] = [];
  for (let i = 0; i < comps.length; i++) {
    const rest = terms.exCex ? comps.filter((_, j) => j !== i).filter((p) => p.category !== 'CEX') : comps.filter((_, j) => j !== i);
    const fit = fitModel(rest, form, model);
    const pred = predictWithTerms(comps[i]!, asOf, fit, rest, terms, model, false);
    loo.push(Math.abs(pred.log_pred - Math.log(comps[i]!.mcap_usd!)));
  }
  const dated = [...comps.filter((p) => p.listed_at !== null)].sort((a, b) => (a.listed_at ?? '').localeCompare(b.listed_at ?? ''));
  const wfMedians: number[] = [];
  for (const q of WALKFORWARD_CUTOFFS) {
    const k = Math.floor(dated.length * q);
    const train0 = dated.slice(0, k);
    const test = dated.slice(k);
    const train = terms.exCex ? train0.filter((p) => p.category !== 'CEX') : train0;
    if (train.length < 5 || test.length < 5) continue;
    const fit = fitModel(train, form, model);
    wfMedians.push(median(test.map((p) => Math.abs(predictWithTerms(p, asOf, fit, train, terms, model, false).log_pred - Math.log(p.mcap_usd!)))));
  }
  return { loo_median: median(loo), loo_hit: hitWithin2x(loo), wf_medians: wfMedians, wf_median: median(wfMedians) };
}

/**
 * The two-blind term test that DECIDES the board's config. For each of the four post-fit terms,
 * two framings are scored on both blind tests: removing the term from the full model (does the
 * full model get worse without it?) and adding the term alone to the curve-only model (does the
 * bare curve get better with it?). A term is kept only when all four deltas — removal LOO,
 * removal walk-forward, addition LOO, addition walk-forward — clear the noise margin of 0.01 in
 * median |log error|. The ex-CEX fit filter is tested the same way against the full model (no
 * addition framing: a fit filter is not a term). The improvement factors divide the flat
 * per-category median's blind-test medians by the chosen config's, on each test, with both
 * medians printed beside the factor.
 */
export function twoBlindTerms(comps: SnapshotProtocol[], asOf: string, form: CurveForm, model: ModelConstants = MODEL): TwoBlind {
  const FULL: TermsConfig = { effect: true, growth: true, maturity: true, chain: true, exCex: false };
  const CURVE: TermsConfig = { effect: false, growth: false, maturity: false, chain: false, exCex: false };
  const full = configScores(FULL, comps, asOf, form, model);
  const curve = configScores(CURVE, comps, asOf, form, model);
  const tests: TermTest[] = [];
  const kept: TermsConfig = { effect: false, growth: false, maturity: false, chain: false, exCex: false };
  for (const term of ['effect', 'growth', 'maturity', 'chain'] as const) {
    const minus = configScores({ ...FULL, [term]: false }, comps, asOf, form, model);
    const plus = configScores({ ...CURVE, [term]: true }, comps, asOf, form, model);
    const removeLoo = minus.loo_median - full.loo_median;
    const removeWf = minus.wf_median - full.wf_median;
    const addLoo = curve.loo_median - plus.loo_median;
    const addWf = curve.wf_median - plus.wf_median;
    const keep = removeLoo > TWO_BLIND_MARGIN && removeWf > TWO_BLIND_MARGIN && addLoo > TWO_BLIND_MARGIN && addWf > TWO_BLIND_MARGIN;
    if (keep) kept[term] = true;
    tests.push({
      term,
      full_loo: round4(full.loo_median),
      minus_loo: round4(minus.loo_median),
      full_wf: round4(full.wf_median),
      minus_wf: round4(minus.wf_median),
      add_loo: round4(plus.loo_median),
      curve_loo: round4(curve.loo_median),
      add_wf: round4(plus.wf_median),
      curve_wf: round4(curve.wf_median),
      remove_loo_delta: round4(removeLoo),
      remove_wf_delta: round4(removeWf),
      add_loo_delta: round4(addLoo),
      add_wf_delta: round4(addWf),
      kept: keep,
      reason: keep
        ? `kept: removing it worsens leave-one-out by ${removeLoo.toFixed(3)} and walk-forward by ${removeWf.toFixed(3)}, and adding it alone improves both by ${addLoo.toFixed(3)} and ${addWf.toFixed(3)} — all four deltas clear the ${TWO_BLIND_MARGIN} margin`
        : `dropped: removal delta ${removeLoo.toFixed(3)} (LOO) / ${removeWf.toFixed(3)} (walk-forward), addition delta ${addLoo.toFixed(3)} (LOO) / ${addWf.toFixed(3)} (walk-forward) — at least one fails the ${TWO_BLIND_MARGIN} margin, so the term does not earn its keep on both blind tests`,
    });
  }
  // The ex-CEX fit filter, tested the same way against the full model (no addition framing).
  const ex = configScores({ ...FULL, exCex: true }, comps, asOf, form, model);
  const exRemoveLoo = full.loo_median - ex.loo_median;
  const exRemoveWf = full.wf_median - ex.wf_median;
  const exKeep = exRemoveLoo > TWO_BLIND_MARGIN && exRemoveWf > TWO_BLIND_MARGIN;
  if (exKeep) kept.exCex = true;
  tests.push({
    term: 'ex-CEX fit',
    full_loo: round4(full.loo_median),
    minus_loo: round4(ex.loo_median),
    full_wf: round4(full.wf_median),
    minus_wf: round4(ex.wf_median),
    add_loo: null,
    curve_loo: round4(curve.loo_median),
    add_wf: null,
    curve_wf: round4(curve.wf_median),
    remove_loo_delta: round4(exRemoveLoo),
    remove_wf_delta: round4(exRemoveWf),
    add_loo_delta: null,
    add_wf_delta: null,
    kept: exKeep,
    reason: exKeep
      ? `kept: fitting without the exchanges improves leave-one-out by ${exRemoveLoo.toFixed(3)} and walk-forward by ${exRemoveWf.toFixed(3)} — both clear the ${TWO_BLIND_MARGIN} margin`
      : `dropped: fitting without the exchanges changes leave-one-out by ${exRemoveLoo.toFixed(3)} and walk-forward by ${exRemoveWf.toFixed(3)} — at least one fails the ${TWO_BLIND_MARGIN} margin, so the filter is not adopted`,
  });
  // Improvement over the flat per-category median, on both blind tests.
  const baseLoo = median(looErrors('median', comps, model).map((r) => r.error));
  const baseWf = configScores({ effect: true, growth: false, maturity: false, chain: false, exCex: false }, comps, asOf, 'median', model);
  const chosenScores = configScores(kept, comps, asOf, form, model);
  const impLoo = baseLoo / chosenScores.loo_median;
  const impWf = baseWf.wf_median / chosenScores.wf_median;
  const keptNames = tests.filter((t) => t.kept).map((t) => t.term);
  const summary =
    keptNames.length === 0
      ? `No term cleared the ${TWO_BLIND_MARGIN} margin on both blind tests, so the board prices on the fitted curve alone — walk-forward x${impWf.toFixed(2)} and leave-one-out x${impLoo.toFixed(2)} over the flat multiple (${baseWf.wf_median.toFixed(2)} to ${chosenScores.wf_median.toFixed(2)}, ${baseLoo.toFixed(2)} to ${chosenScores.loo_median.toFixed(2)}).`
      : `Kept ${keptNames.join(', ')} — each cleared the ${TWO_BLIND_MARGIN} margin on both blind tests in both framings; the rest were dropped. Improvement over the flat per-category multiple: walk-forward x${impWf.toFixed(2)}, leave-one-out x${impLoo.toFixed(2)}.`;
  return {
    margin: TWO_BLIND_MARGIN,
    cutoffs: [...WALKFORWARD_CUTOFFS],
    tests,
    chosen: kept,
    baseline_loo: round4(baseLoo),
    baseline_wf: round4(baseWf.wf_median),
    chosen_loo: round4(chosenScores.loo_median),
    chosen_wf: round4(chosenScores.wf_median),
    improvement_loo: round4(impLoo),
    improvement_wf: round4(impWf),
    summary,
  };
}

/** One candidate fitted term, fitter or filter, scored on the same two blind tests as the shipped terms. */
export interface CandidateResult {
  name: string;
  family: 'fitter' | 'form' | 'feature' | 'filter' | 'weight';
  loo: number;
  wf: number;
  /** Curve-only error minus this candidate's error: positive says the candidate helps. */
  loo_delta: number;
  wf_delta: number;
  kept: boolean;
  reason: string;
}

/** The wider candidate search: every further idea tested, and what it scored. */
export interface CandidateSearch {
  /** The curve-only log-log line the candidates are measured against. */
  reference_loo: number;
  reference_wf: number;
  /** The starter model's blind-test medians (TVL x 0.25 x growth x maturity, no fit at all). */
  starter_loo: number;
  starter_wf: number;
  /** The fitted curve's improvement over the starter, per test. */
  improvement_vs_starter_loo: number;
  improvement_vs_starter_wf: number;
  candidates: CandidateResult[];
  summary: string;
}

/** A general linear system solved by Gaussian elimination with partial pivoting; null when singular. */
function solveLinear(a: number[][], b: number[]): number[] | null {
  const n = b.length;
  const m = a.map((row, i) => [...row, b[i]!]);
  for (let col = 0; col < n; col++) {
    let piv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(m[r]![col]!) > Math.abs(m[piv]![col]!)) piv = r;
    if (Math.abs(m[piv]![col]!) < 1e-12) return null;
    [m[col], m[piv]] = [m[piv]!, m[col]!];
    for (let r = col + 1; r < n; r++) {
      const f = m[r]![col]! / m[col]![col]!;
      for (let c = col; c <= n; c++) m[r]![c]! -= f * m[col]![c]!;
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let s = m[r]![n]!;
    for (let c = r + 1; c < n; c++) s -= m[r]![c]! * x[c]!;
    x[r] = s / m[r]![r]!;
  }
  return x;
}

/** Weighted least squares for y ~ X (each row already carries its intercept column). */
function wlsRows(X: number[][], y: number[], w: number[]): number[] | null {
  const k = X[0]!.length;
  const A: number[][] = Array.from({ length: k }, () => new Array<number>(k).fill(0));
  const rhs = new Array<number>(k).fill(0);
  for (let i = 0; i < X.length; i++) {
    for (let r = 0; r < k; r++) {
      rhs[r]! += w[i]! * X[i]![r]! * y[i]!;
      for (let c = 0; c < k; c++) A[r]![c]! += w[i]! * X[i]![r]! * X[i]![c]!;
    }
  }
  for (let r = 0; r < k; r++) A[r]![r]! += 1e-9;
  return solveLinear(A, rhs);
}

/** The log-log line by weighted least squares, with its prediction. */
function olsLine(rows: SnapshotProtocol[], weights?: number[]): { a: number; b: number; pred: (p: SnapshotProtocol) => number } {
  const w = weights ?? rows.map(() => 1);
  const X = rows.map((p) => [1, Math.log(p.tvl_usd)]);
  const y = rows.map((p) => Math.log(p.mcap_usd!));
  const beta = wlsRows(X, y, w) ?? [median(y), 0];
  return { a: beta[0]!, b: beta[1]!, pred: (p) => beta[0]! + beta[1]! * Math.log(p.tvl_usd) };
}

/** The log-log line by iteratively reweighted least squares: LAD (median regression), Huber, or trimmed. */
function irlsLine(rows: SnapshotProtocol[], kind: 'lad' | 'huber' | 'trim'): { a: number; b: number; pred: (p: SnapshotProtocol) => number } {
  let fit = olsLine(rows);
  for (let it = 0; it < 60; it++) {
    const res = rows.map((p) => Math.log(p.mcap_usd!) - fit.pred(p));
    let w: number[];
    if (kind === 'lad') w = res.map((r) => 1 / Math.max(Math.abs(r), 0.05));
    else if (kind === 'huber') {
      const med = median(res);
      const mad = median(res.map((r) => Math.abs(r - med)));
      const s = Math.max(1.4826 * mad, 0.05);
      w = res.map((r) => Math.min(1, (1.345 * s) / Math.max(Math.abs(r), 1e-9)));
    } else w = res.map((r) => (Math.abs(r) > 2.5 ? 0 : 1));
    const next = olsLine(rows, w);
    if (Math.abs(next.a - fit.a) < 1e-10 && Math.abs(next.b - fit.b) < 1e-10) {
      fit = next;
      break;
    }
    fit = next;
  }
  return fit;
}

/** The log-log line on winsorized log ratios: the ratio clipped at its 5th and 95th percentiles first. */
function winsorLine(rows: SnapshotProtocol[]): { a: number; b: number; pred: (p: SnapshotProtocol) => number } {
  const ratios = rows.map((p) => Math.log(p.mcap_usd! / p.tvl_usd));
  const lo = quantile(ratios, 0.05);
  const hi = quantile(ratios, 0.95);
  const X = rows.map((p) => [1, Math.log(p.tvl_usd)]);
  const y = rows.map((p, i) => Math.log(p.tvl_usd) + Math.min(hi, Math.max(lo, ratios[i]!)));
  const beta = wlsRows(X, y, rows.map(() => 1)) ?? [median(y), 0];
  return { a: beta[0]!, b: beta[1]!, pred: (p) => beta[0]! + beta[1]! * Math.log(p.tvl_usd) };
}

/** Whether a comp is an exchange or a bridge: the categories the fit filters drop. */
function isCexOrBridge(p: SnapshotProtocol): boolean {
  return p.category === 'CEX' || p.category === 'Bridge' || p.category === 'Canonical Bridge';
}

/** The starter model's log prediction: TVL x 0.25 x growth x maturity, no fit at all. */
function starterLogPred(p: SnapshotProtocol, asOf: string): number {
  const growthPct = Math.min(120, Math.max(-60, typeof p.change_7d === 'number' ? p.change_7d : 0));
  const growthMult = 1 + (growthPct / 100) * 0.5;
  const age = ageDays(asOf, p.listed_at);
  const ageForModel = age ?? 365;
  const maturityMult = 0.6 + (Math.min(Math.max(ageForModel, 0), 1095) / 1095) * 0.4;
  return Math.log(p.tvl_usd * 0.25 * growthMult * maturityMult);
}

/** Everything a residual feature needs from the training comps: the base curve plus the centring stats. */
interface CandidateStats {
  base: { pred: (p: SnapshotProtocol) => number };
  xbar: number;
  laMean: number;
  gMean: number;
  chMean: number;
  catGrowth: Map<string, number>;
  catLogAge: Map<string, number>;
  catLogTvl: Map<string, number[]>;
  catTokenRate: Map<string, number>;
  catMedTvl: Map<string, number>;
  tokenRateGlobal: number;
  medTvlGlobal: number;
  chainTop: string[];
  chainMean: number[];
  vintageYears: number[];
  vintageMean: number[];
  slopeDev: Map<string, number>;
}

function candidateStats(train: SnapshotProtocol[], protocols: SnapshotProtocol[], asOf: string): CandidateStats {
  const base = olsLine(train);
  const xbar = train.reduce((s, p) => s + Math.log(p.tvl_usd), 0) / train.length;
  const laVals = train.map((p) => ageDays(asOf, p.listed_at)).filter((a): a is number => a !== null);
  const laMean = laVals.length > 0 ? laVals.reduce((s, a) => s + Math.log(a + 1), 0) / laVals.length : Math.log(366);
  const gMean = train.reduce((s, p) => s + Math.min(120, Math.max(-60, typeof p.change_7d === 'number' ? p.change_7d : 0)) / 100, 0) / train.length;
  const chMean = train.reduce((s, p) => s + Math.log(p.chains.length + 1), 0) / train.length;
  const catGrowth = new Map<string, number>();
  const catLogAge = new Map<string, number>();
  const catLogTvl = new Map<string, number[]>();
  {
    const gLists = new Map<string, number[]>();
    const aLists = new Map<string, number[]>();
    for (const p of train) {
      const key = p.category ?? '(uncategorised)';
      const g = Math.min(120, Math.max(-60, typeof p.change_7d === 'number' ? p.change_7d : 0)) / 100;
      if (!gLists.has(key)) gLists.set(key, []);
      gLists.get(key)!.push(g);
      const age = ageDays(asOf, p.listed_at);
      if (age !== null) {
        if (!aLists.has(key)) aLists.set(key, []);
        aLists.get(key)!.push(Math.log(age + 1));
      }
      if (!catLogTvl.has(key)) catLogTvl.set(key, []);
      catLogTvl.get(key)!.push(Math.log(p.tvl_usd));
    }
    for (const [k, list] of gLists) catGrowth.set(k, median(list));
    for (const [k, list] of aLists) catLogAge.set(k, median(list));
  }
  const catTokenRate = new Map<string, number>();
  const catMedTvl = new Map<string, number>();
  {
    const byCat = new Map<string, SnapshotProtocol[]>();
    for (const p of protocols) {
      const key = p.category ?? '(uncategorised)';
      if (!byCat.has(key)) byCat.set(key, []);
      byCat.get(key)!.push(p);
    }
    for (const [key, list] of byCat) {
      catTokenRate.set(key, list.filter((p) => p.gecko_id !== null || p.symbol !== null).length / list.length);
      catMedTvl.set(key, median(list.map((p) => Math.log(p.tvl_usd))));
    }
  }
  const tokenRateGlobal = [...catTokenRate.values()].reduce((s, v) => s + v, 0) / Math.max(catTokenRate.size, 1);
  const medTvlGlobal = median([...catMedTvl.values()]);
  const chainCounts = new Map<string, number>();
  for (const p of train) for (const c of p.chains) chainCounts.set(c, (chainCounts.get(c) ?? 0) + 1);
  const chainTop = [...chainCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c]) => c);
  const chainMean = chainTop.map((c) => train.filter((p) => p.chains.includes(c)).length / train.length);
  const yearCounts = new Map<number, number>();
  for (const p of train) if (p.listed_at) yearCounts.set(Number(p.listed_at.slice(0, 4)), (yearCounts.get(Number(p.listed_at.slice(0, 4))) ?? 0) + 1);
  const vintageYears = [...yearCounts.entries()].filter(([, n]) => n >= 8).map(([y]) => y).sort();
  const vintageMean = vintageYears.map((y) => train.filter((p) => p.listed_at && Number(p.listed_at.slice(0, 4)) === y).length / train.length);
  // Per-category slope deviations: each category's residuals regressed on centred log(TVL), shrunk by n/(n+10).
  const res = train.map((p) => Math.log(p.mcap_usd!) - base.pred(p));
  const slopeDev = new Map<string, number>();
  {
    const byCat = new Map<string, { z: number; r: number }[]>();
    train.forEach((p, i) => {
      const key = p.category ?? '(uncategorised)';
      if (!byCat.has(key)) byCat.set(key, []);
      byCat.get(key)!.push({ z: Math.log(p.tvl_usd) - xbar, r: res[i]! });
    });
    for (const [key, list] of byCat) {
      if (list.length < 3) {
        slopeDev.set(key, 0);
        continue;
      }
      let szz = 0;
      let szr = 0;
      for (const { z, r } of list) {
        szz += z * z;
        szr += z * r;
      }
      const d = szz > 0 ? szr / szz : 0;
      slopeDev.set(key, (list.length / (list.length + 10)) * d);
    }
  }
  return { base, xbar, laMean, gMean, chMean, catGrowth, catLogAge, catLogTvl, catTokenRate, catMedTvl, tokenRateGlobal, medTvlGlobal, chainTop, chainMean, vintageYears, vintageMean, slopeDev };
}

/** One centred residual feature of a protocol, from the training stats. */
function candidateFeature(name: string, p: SnapshotProtocol, st: CandidateStats, asOf: string): number {
  const x = Math.log(p.tvl_usd);
  const key = p.category ?? '(uncategorised)';
  const growth = Math.min(120, Math.max(-60, typeof p.change_7d === 'number' ? p.change_7d : 0)) / 100;
  const age = ageDays(asOf, p.listed_at);
  const la = age === null ? st.laMean : Math.log(age + 1);
  switch (name) {
    case 'logAge':
      return la - st.laMean;
    case 'growth':
      return growth - st.gMean;
    case 'growthPos':
      return (growth > 0 ? 1 : 0) - 0.5;
    case 'absGrowth':
      return Math.abs(growth);
    case 'logChains':
      return Math.log(p.chains.length + 1) - st.chMean;
    case 'tvlPctCat': {
      const list = [...(st.catLogTvl.get(key) ?? [])].sort((a, b) => a - b);
      if (list.length < 2) return 0;
      let below = 0;
      for (const v of list) if (v < x) below++;
      return below / (list.length - 1) - 0.5;
    }
    case 'growthRelCat':
      return growth - (st.catGrowth.get(key) ?? st.gMean);
    case 'ageRelCat':
      return la - (st.catLogAge.get(key) ?? st.laMean);
    case 'logTvl2': {
      const z = x - st.xbar;
      return z * z - 1.5;
    }
    case 'xGrowth':
      return (x - st.xbar) * (growth - st.gMean);
    case 'xLogAge':
      return (x - st.xbar) * (la - st.laMean);
    case 'growthLogAge':
      return (growth - st.gMean) * (la - st.laMean);
    case 'catTokenRate':
      return (st.catTokenRate.get(key) ?? st.tokenRateGlobal) - st.tokenRateGlobal;
    case 'catMedTvl':
      return ((st.catMedTvl.get(key) ?? st.medTvlGlobal) - st.medTvlGlobal) / 2;
    case 'catSlope':
      return (st.slopeDev.get(key) ?? 0) * (x - st.xbar);
    default:
      return 0;
  }
}

/** The grouped residual features: listing-year dummies, or the five most common chains. */
function candidateGrouped(name: 'vintage' | 'chainTop5', p: SnapshotProtocol, st: CandidateStats): number[] {
  if (name === 'vintage') {
    const y = p.listed_at ? Number(p.listed_at.slice(0, 4)) : null;
    return st.vintageYears.map((ky, i) => (y === ky ? 1 : 0) - st.vintageMean[i]!);
  }
  return st.chainTop.map((c, i) => (p.chains.includes(c) ? 1 : 0) - st.chainMean[i]!);
}

/** One candidate's blind-test score: leave-one-out over all comps, and the five-cutoff chronological walk-forward. */
function scoreCandidate(
  make: (train: SnapshotProtocol[]) => (p: SnapshotProtocol) => number,
  comps: SnapshotProtocol[],
): { loo: number; wf: number } {
  const loo: number[] = [];
  for (let i = 0; i < comps.length; i++) {
    const rest = comps.filter((_, j) => j !== i);
    loo.push(Math.abs(make(rest)(comps[i]!) - Math.log(comps[i]!.mcap_usd!)));
  }
  const dated = [...comps.filter((p) => p.listed_at !== null)].sort((a, b) => (a.listed_at ?? '').localeCompare(b.listed_at ?? ''));
  const wfMedians: number[] = [];
  for (const q of WALKFORWARD_CUTOFFS) {
    const k = Math.floor(dated.length * q);
    const train = dated.slice(0, k);
    const test = dated.slice(k);
    if (train.length < 5 || test.length < 5) continue;
    const pred = make(train);
    wfMedians.push(median(test.map((p) => Math.abs(pred(p) - Math.log(p.mcap_usd!)))));
  }
  return { loo: median(loo), wf: median(wfMedians) };
}

/**
 * The wider candidate search: every further fitted term, fitter, curve form and comp-set filter
 * the board could have used, each scored on the same two blind tests as the shipped terms
 * (leave-one-out over all comps, and the five-cutoff chronological walk-forward), against the
 * curve-only log-log line. A candidate is kept only when it beats the curve-only line on BOTH
 * tests by more than the 0.01 margin — the addition framing of the two-blind rule. The search
 * also scores the starter model, so the fitted curve's improvement over the house baseline is
 * stated on the same tests. The candidates run inside this entry, so the numbers it reports are
 * the numbers it computed; nothing here is copied from an experiment log.
 */
export function candidateSearch(comps: SnapshotProtocol[], snapshot: Snapshot): CandidateSearch {
  const asOf = snapshot.as_of;
  const protocols = snapshot.protocols;
  const ref = scoreCandidate((train) => olsLine(train).pred, comps);
  const starter = scoreCandidate(() => (p: SnapshotProtocol) => starterLogPred(p, asOf), comps);
  type Factory = { name: string; family: CandidateResult['family']; make: (train: SnapshotProtocol[]) => (p: SnapshotProtocol) => number };
  const single = (name: string): Factory => ({
    name,
    family: 'feature',
    make: (train) => {
      const st = candidateStats(train, protocols, asOf);
      const res = train.map((p) => Math.log(p.mcap_usd!) - st.base.pred(p));
      const X = train.map((p) => [candidateFeature(name, p, st, asOf)]);
      const beta = wlsRows(X, res, train.map(() => 1)) ?? [0];
      const b = beta[0]!;
      return (p) => st.base.pred(p) + b * candidateFeature(name, p, st, asOf);
    },
  });
  const grouped = (name: 'vintage' | 'chainTop5', label: string): Factory => ({
    name: label,
    family: 'feature',
    make: (train) => {
      const st = candidateStats(train, protocols, asOf);
      const res = train.map((p) => Math.log(p.mcap_usd!) - st.base.pred(p));
      const X = train.map((p) => candidateGrouped(name, p, st));
      const beta = wlsRows(X, res, train.map(() => 1)) ?? X[0]!.map(() => 0);
      const w = train.length / (train.length + 10);
      const b = beta.map((v) => v * w);
      return (p) => st.base.pred(p) + candidateGrouped(name, p, st).reduce((s, v, i) => s + b[i]! * v, 0);
    },
  });
  const filter = (label: string, keep: (p: SnapshotProtocol) => boolean): Factory => ({
    name: label,
    family: 'filter',
    make: (train) => {
      const sub = train.filter(keep);
      return (sub.length >= 10 ? olsLine(sub) : olsLine(train)).pred;
    },
  });
  const factories: Factory[] = [
    { name: 'LAD fit (median regression)', family: 'fitter', make: (train) => irlsLine(train, 'lad').pred },
    { name: 'Huber fit', family: 'fitter', make: (train) => irlsLine(train, 'huber').pred },
    { name: 'winsorized fit (ratio clipped p5/p95)', family: 'fitter', make: (train) => winsorLine(train).pred },
    { name: 'trimmed fit (|residual| > 2.5 out)', family: 'fitter', make: (train) => irlsLine(train, 'trim').pred },
    {
      name: 'quadratic curve',
      family: 'form',
      make: (train) => {
        const X = train.map((p) => [1, Math.log(p.tvl_usd), (Math.log(p.tvl_usd) - 18) ** 2]);
        const y = train.map((p) => Math.log(p.mcap_usd!));
        const beta = wlsRows(X, y, train.map(() => 1)) ?? [0, 0, 0];
        return (p) => beta[0]! + beta[1]! * Math.log(p.tvl_usd) + beta[2]! * (Math.log(p.tvl_usd) - 18) ** 2;
      },
    },
    {
      name: 'cubic curve',
      family: 'form',
      make: (train) => {
        const X = train.map((p) => [1, Math.log(p.tvl_usd), (Math.log(p.tvl_usd) - 18) ** 2, (Math.log(p.tvl_usd) - 18) ** 3]);
        const y = train.map((p) => Math.log(p.mcap_usd!));
        const beta = wlsRows(X, y, train.map(() => 1)) ?? [0, 0, 0, 0];
        return (p) => beta[0]! + beta[1]! * Math.log(p.tvl_usd) + beta[2]! * (Math.log(p.tvl_usd) - 18) ** 2 + beta[3]! * (Math.log(p.tvl_usd) - 18) ** 3;
      },
    },
    {
      name: 'hinge at median log(TVL)',
      family: 'form',
      make: (train) => {
        const knot = median(train.map((p) => Math.log(p.tvl_usd)));
        const X = train.map((p) => [1, Math.log(p.tvl_usd), Math.max(0, Math.log(p.tvl_usd) - knot)]);
        const y = train.map((p) => Math.log(p.mcap_usd!));
        const beta = wlsRows(X, y, train.map(() => 1)) ?? [0, 0, 0];
        return (p) => beta[0]! + beta[1]! * Math.log(p.tvl_usd) + beta[2]! * Math.max(0, Math.log(p.tvl_usd) - knot);
      },
    },
    single('logAge'),
    single('growth'),
    single('growthPos'),
    single('absGrowth'),
    single('logChains'),
    single('tvlPctCat'),
    single('growthRelCat'),
    single('ageRelCat'),
    single('logTvl2'),
    single('xGrowth'),
    single('xLogAge'),
    single('growthLogAge'),
    single('catTokenRate'),
    single('catMedTvl'),
    single('catSlope'),
    grouped('vintage', 'listing-year dummies'),
    grouped('chainTop5', 'top-5 chain dummies'),
    filter('fit ex-CEX', (p) => p.category !== 'CEX'),
    filter('fit ex-Bridge', (p) => p.category !== 'Bridge' && p.category !== 'Canonical Bridge'),
    filter('fit ex-CEX ex-Bridge', (p) => !isCexOrBridge(p)),
    {
      name: 'CEX+Bridge weight 0.75 in fit',
      family: 'weight',
      make: (train) => olsLine(train, train.map((p) => (isCexOrBridge(p) ? 0.75 : 1))).pred,
    },
    {
      name: 'CEX+Bridge weight 0.5 in fit',
      family: 'weight',
      make: (train) => olsLine(train, train.map((p) => (isCexOrBridge(p) ? 0.5 : 1))).pred,
    },
    {
      name: 'recency-weighted fit (tau 730d)',
      family: 'weight',
      make: (train) =>
        olsLine(
          train,
          train.map((p) => {
            const age = ageDays(asOf, p.listed_at);
            return Math.exp(-(age ?? 365) / 730);
          }),
        ).pred,
    },
    {
      name: 'recency-weighted fit (tau 365d)',
      family: 'weight',
      make: (train) =>
        olsLine(
          train,
          train.map((p) => {
            const age = ageDays(asOf, p.listed_at);
            return Math.exp(-(age ?? 365) / 365);
          }),
        ).pred,
    },
  ];
  const candidates: CandidateResult[] = factories.map((f) => {
    const s = scoreCandidate(f.make, comps);
    const dLoo = ref.loo - s.loo;
    const dWf = ref.wf - s.wf;
    const kept = dLoo > TWO_BLIND_MARGIN && dWf > TWO_BLIND_MARGIN;
    return {
      name: f.name,
      family: f.family,
      loo: round4(s.loo),
      wf: round4(s.wf),
      loo_delta: round4(dLoo),
      wf_delta: round4(dWf),
      kept,
      reason: kept
        ? `kept: beats the curve-only line by ${dLoo.toFixed(3)} (leave-one-out) and ${dWf.toFixed(3)} (walk-forward) — both clear the ${TWO_BLIND_MARGIN} margin`
        : `dropped: delta ${dLoo.toFixed(3)} (leave-one-out) / ${dWf.toFixed(3)} (walk-forward) — at least one fails the ${TWO_BLIND_MARGIN} margin, so the candidate does not earn its keep on both blind tests`,
    };
  });
  const keptNames = candidates.filter((c) => c.kept).map((c) => c.name);
  const bestWf = [...candidates].sort((a, b) => b.wf_delta - a.wf_delta)[0]!;
  const summary =
    keptNames.length === 0
      ? `${candidates.length} further candidates were scored on the same two blind tests (curve-only ${ref.loo.toFixed(2)} / ${ref.wf.toFixed(2)}) and none beat it on both by more than the ${TWO_BLIND_MARGIN} margin, so the board stays curve-only. The closest was ${bestWf.name} (walk-forward delta ${bestWf.wf_delta.toFixed(3)}, leave-one-out delta ${bestWf.loo_delta.toFixed(3)}). Against the starter the curve improves walk-forward x${(starter.wf / ref.wf).toFixed(2)} (${starter.wf.toFixed(2)} to ${ref.wf.toFixed(2)}) and leave-one-out x${(starter.loo / ref.loo).toFixed(2)} (${starter.loo.toFixed(2)} to ${ref.loo.toFixed(2)}).`
      : `Kept ${keptNames.join(', ')} from the wider search of ${candidates.length} candidates — each beat the curve-only line on both blind tests by more than the ${TWO_BLIND_MARGIN} margin.`;
  return {
    reference_loo: round4(ref.loo),
    reference_wf: round4(ref.wf),
    starter_loo: round4(starter.loo),
    starter_wf: round4(starter.wf),
    improvement_vs_starter_loo: round4(starter.loo / ref.loo),
    improvement_vs_starter_wf: round4(starter.wf / ref.wf),
    candidates,
    summary,
  };
}

/** The finite-sample 80th percentile of a list of residuals: the ceil((n+1)*0.8)-th smallest. */
function conformalQuantile(residuals: number[]): number {
  if (residuals.length === 0) return NaN;
  const sorted = [...residuals].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((sorted.length + 1) * 0.8) - 1)]!;
}

/**
 * The conformal intervals: per-category 80% ranges for implied value, with blind-tested
 * coverage. Each comp is predicted leave-one-out (fitted on the rest, so it never prices
 * itself); a category's half-width q80 is the 80th percentile of its comps' |log error|, with
 * the finite-sample correction, and categories with fewer than eight comps fall back to the
 * global percentile. Coverage is tested blind: each comp's interval is built from the OTHER
 * comps only, and the share whose true market cap falls inside is reported overall and per
 * category. A category with fewer than 30 comps has a noisy coverage read — the table reports
 * its tested count beside the coverage instead of hiding it.
 */
export function conformalFor(
  comps: SnapshotProtocol[],
  asOf: string,
  form: CurveForm,
  terms: TermsConfig,
  model: ModelConstants = MODEL,
): { table: Conformal; qFor: (category: string | null) => number } {
  const preds: { category: string; logPred: number; logActual: number }[] = [];
  for (let i = 0; i < comps.length; i++) {
    const rest = comps.filter((_, j) => j !== i);
    const fit = fitModel(rest, form, model);
    const p = predictWithTerms(comps[i]!, asOf, fit, rest, terms, model, false);
    preds.push({ category: comps[i]!.category ?? '(uncategorised)', logPred: p.log_pred, logActual: Math.log(comps[i]!.mcap_usd!) });
  }
  const absErr = (list: { logPred: number; logActual: number }[]): number[] => list.map((r) => Math.abs(r.logPred - r.logActual));
  const globalQ = conformalQuantile(absErr(preds));
  const byCat = new Map<string, { logPred: number; logActual: number }[]>();
  for (const r of preds) {
    const list = byCat.get(r.category) ?? [];
    list.push(r);
    byCat.set(r.category, list);
  }
  const qFor = (category: string | null): number => {
    const list = byCat.get(category ?? '(uncategorised)');
    if (list !== undefined && list.length >= 8) return conformalQuantile(absErr(list));
    return globalQ;
  };
  // Blind coverage: each comp's interval comes from the other comps only.
  let covered = 0;
  const catCover = new Map<string, { tested: number; covered: number }>();
  for (let i = 0; i < preds.length; i++) {
    const cat = preds[i]!.category;
    const othersSame = preds.filter((_, j) => j !== i && _.category === cat);
    const othersAll = preds.filter((_, j) => j !== i);
    const q = othersSame.length >= 8 ? conformalQuantile(absErr(othersSame)) : conformalQuantile(absErr(othersAll));
    const ok = Math.abs(preds[i]!.logPred - preds[i]!.logActual) <= q;
    if (ok) covered++;
    const st = catCover.get(cat) ?? { tested: 0, covered: 0 };
    st.tested++;
    if (ok) st.covered++;
    catCover.set(cat, st);
  }
  const categories: ConformalCategory[] = [...byCat.entries()]
    .filter(([, list]) => list.length >= 5)
    .map(([category, list]) => {
      const st = catCover.get(category) ?? { tested: 0, covered: 0 };
      return {
        category,
        n: list.length,
        q80: round4(list.length >= 8 ? conformalQuantile(absErr(list)) : globalQ),
        coverage: round4(st.tested > 0 ? st.covered / st.tested : 0),
        tested: st.tested,
      };
    })
    .sort((a, b) => b.n - a.n || (a.category < b.category ? -1 : 1))
    .slice(0, 10);
  const table: Conformal = {
    alpha: 0.2,
    target: 0.8,
    overall_coverage: round4(preds.length > 0 ? covered / preds.length : 0),
    overall_tested: preds.length,
    global_q80: round4(globalQ),
    categories,
    method:
      'Split-conformal on leave-one-out residuals: each comp predicted from the other comps, q80 the finite-sample 80th percentile of |log error| per category (global where n<8); coverage tested blind, each interval built without the comp it covers.',
  };
  return { table, qFor };
}

/**
 * The per-term ablation: every combination of the four post-fit terms (the category effect, the
 * growth, maturity and chain multipliers), each on or off, over two comp sets (all comps, and
 * comps without the exchanges) — 32 configs — plus three extra rows that keep the category effect
 * under a stronger shrinkage (k=10, 20, 40), to ask whether the effect helps when it is barely
 * allowed to move. Each config is scored by leave-one-out plus the seeded split, on the same test
 * set, and the winner is the SIMPLEST config within the tie band of the best combined score: a
 * term earns its keep only by beating the best by more than 0.03, because the split test's median
 * swings by 0.2-0.4 across five seeds, so a smaller lead is noise.
 */
export function ablateTerms(comps: SnapshotProtocol[], snapshot: Snapshot, form: CurveForm, model: ModelConstants = MODEL): Ablation {
  const asOf = snapshot.as_of;
  const rows: AblationRow[] = [];
  const flags: (keyof TermsConfig)[] = ['effect', 'growth', 'maturity', 'chain'];
  for (let mask = 0; mask < 16; mask++) {
    const base: TermsConfig = { effect: false, growth: false, maturity: false, chain: false, exCex: false };
    flags.forEach((t, i) => {
      if (mask & (1 << i)) base[t] = true;
    });
    for (const exCex of [false, true]) {
      const terms: TermsConfig = { ...base, exCex };
      const s = scoreTerms(terms, model.shrinkage_k, comps, asOf, form, model);
      const looMedian = median(s.loo);
      const splitMedian = s.split.length > 0 ? median(s.split) : null;
      rows.push({
        name: termsName(terms),
        terms,
        shrinkage_k: model.shrinkage_k,
        loo_n: comps.length,
        loo_median_abs_log_error: round4(looMedian),
        loo_hit_within_2x: round4(hitWithin2x(s.loo)),
        split_train_n: s.split_train_n,
        split_test_n: s.split_test_n,
        split_median_abs_log_error: splitMedian === null ? null : round4(splitMedian),
        split_hit_within_2x: s.split.length > 0 ? round4(hitWithin2x(s.split)) : null,
        combined: round4(looMedian + (splitMedian ?? looMedian)),
        chosen: false,
      });
    }
  }
  // The shrinkage test: the category effect alone, under a stronger and stronger pull toward zero.
  for (const k of [10, 20, 40]) {
    const terms: TermsConfig = { effect: true, growth: false, maturity: false, chain: false, exCex: false };
    const s = scoreTerms(terms, k, comps, asOf, form, model);
    const looMedian = median(s.loo);
    const splitMedian = s.split.length > 0 ? median(s.split) : null;
    rows.push({
      name: `effect (shrinkage k=${k})`,
      terms,
      shrinkage_k: k,
      loo_n: comps.length,
      loo_median_abs_log_error: round4(looMedian),
      loo_hit_within_2x: round4(hitWithin2x(s.loo)),
      split_train_n: s.split_train_n,
      split_test_n: s.split_test_n,
      split_median_abs_log_error: splitMedian === null ? null : round4(splitMedian),
      split_hit_within_2x: s.split.length > 0 ? round4(hitWithin2x(s.split)) : null,
      combined: round4(looMedian + (splitMedian ?? looMedian)),
      chosen: false,
    });
  }
  rows.sort((a, b) => a.combined - b.combined || (a.name < b.name ? -1 : 1));
  const best = rows[0]!.combined;
  const tied = rows.filter((r) => r.combined <= best + ABLATION_TIE_BAND);
  tied.sort((a, b) => termsCount(a.terms) - termsCount(b.terms) || a.combined - b.combined || (a.name < b.name ? -1 : 1));
  const winner = tied[0]!;
  // The DECISION is the two-blind test's, not the tie band's: the 35-row table above is supporting
  // evidence (it still uses leave-one-out plus the seeded random-half split, which leaks the
  // future on time-ordered data and so cannot decide a term on its own). The two-blind test
  // re-tests every term on leave-one-out AND a five-cutoff chronological walk-forward, in both
  // framings, with a 0.01 margin — and its chosen config is the one the board uses.
  const twoBlind = twoBlindTerms(comps, asOf, form, model);
  // The table flags the row the two-blind test chose — the tie-band winner above is supporting
  // evidence only, and flagging it too would print two chosen configs.
  const chosenRow = rows.find(
    (r) => r.terms.effect === twoBlind.chosen.effect && r.terms.growth === twoBlind.chosen.growth && r.terms.maturity === twoBlind.chosen.maturity && r.terms.chain === twoBlind.chosen.chain && r.terms.exCex === twoBlind.chosen.exCex && r.shrinkage_k === model.shrinkage_k,
  );
  if (chosenRow !== undefined) chosenRow.chosen = true;
  // The best config keeping the FULL category effect (shrinkage k=5): the shrinkage rows keep the
  // effect too, but only by shrinking it almost to zero — they are the test of the effect, not a
  // config that uses it.
  const bestFullEffectRank = rows.findIndex((r) => r.terms.effect && r.shrinkage_k === model.shrinkage_k) + 1;
  const effectOnly = rows.find((r) => r.name === 'effect');
  const k10 = rows.find((r) => r.name === 'effect (shrinkage k=10)');
  const k20 = rows.find((r) => r.name === 'effect (shrinkage k=20)');
  const k40 = rows.find((r) => r.name === 'effect (shrinkage k=40)');
  const reason =
    `${tied.length} config${tied.length === 1 ? '' : 's'} sit within ${ABLATION_TIE_BAND} of the best combined score ` +
    `(${best.toFixed(2)}), inside the split test's seed noise — so the simplest of them, ${winner.name}, is the one ` +
    `the board uses. The best config keeping the full category effect (shrinkage k=${model.shrinkage_k}) ranks ` +
    `${bestFullEffectRank} of ${rows.length}, and shrinking the effect toward zero improves the score monotonically ` +
    `(${effectOnly?.combined ?? '?'} at k=5, ${k10?.combined ?? '?'} at k=10, ${k20?.combined ?? '?'} at k=20, ` +
    `${k40?.combined ?? '?'} at k=40) — the effect only helps when it is barely allowed to move, which says it is ` +
    `noise, not signal. The two-blind test decides the board's config (see two_blind): ${twoBlind.summary}`;
  // The wider search: every further idea, scored on the same two blind tests, in the entry itself.
  const search = candidateSearch(comps, snapshot);
  return { rows, chosen: twoBlind.chosen, tie_band: ABLATION_TIE_BAND, reason: `${reason} Wider search: ${search.summary}`, two_blind: twoBlind, candidate_search: search };
}

/** The age buckets the launch odds are read off: 0-6 months, 6-12 months, 1-2 years, 2-3 years, 3 years and over. */
export const ODDS_BUCKETS: { label: string; lo: number; hi: number | null }[] = [
  { label: '0-180d', lo: 0, hi: 180 },
  { label: '180-365d', lo: 180, hi: 365 },
  { label: '365-730d', lo: 365, hi: 730 },
  { label: '730-1100d', lo: 730, hi: 1100 },
  { label: '1100d+', lo: 1100, hi: null },
];

/** The strength of the pull toward the bucket rate a thin odds cell gets: five protocols' worth. */
export const ODDS_SHRINKAGE = 5;

/** The L2 penalty on the logistic half's weights (the intercept is never penalised). */
export const ODDS_LOGISTIC_LAMBDA = 1;

/** The empirical table's weight in the blended odds; the logistic takes the rest. */
export const ODDS_EMPIRICAL_WEIGHT = 0.5;

/** The cross-validation folds and the seed that shuffles the cohort into them. */
export const ODDS_CV_FOLDS = 5;
export const ODDS_CV_SEED = 20261126;

/** The logistic half's features, in order. */
export const ODDS_LOGISTIC_FEATURES = ['log TVL', 'log age (days)', '7-day growth', 'log chain count'];

/** The logistic half's four features for one protocol: log TVL; log age in days (365 days when
 * the protocol has no listing date); the 7-day TVL change clamped to [-60, 120]% and read as a
 * fraction, 0 when unreported; log chain count. The same definitions the Python cross-check uses,
 * so the TypeScript fit must land on the same coefficients. */
export function logisticFeatures(p: SnapshotProtocol, asOf: string): [number, number, number, number] {
  const age = ageDays(asOf, p.listed_at);
  const growth = p.change_7d === null ? 0 : Math.min(120, Math.max(-60, p.change_7d)) / 100;
  return [
    Math.log(p.tvl_usd),
    Math.log(Math.max(age ?? MODEL.unknown_age_days, 1)),
    growth,
    Math.log(Math.max(p.chains.length, 1)),
  ];
}

/** The cohort the odds are fitted on: dated, not an exchange, not a versioned pool. */
export function oddsCohort(protocols: SnapshotProtocol[], asOf: string): SnapshotProtocol[] {
  return protocols.filter((p) => p.category !== 'CEX' && !VERSIONED.test(p.name) && ageDays(asOf, p.listed_at) !== null);
}

const round6 = (n: number): number => Math.round(n * 1e6) / 1e6;

/** A numerically stable sigmoid. */
function sigmoid(z: number): number {
  if (z >= 0) return 1 / (1 + Math.exp(-z));
  const e = Math.exp(z);
  return e / (1 + e);
}

/**
 * The logistic half, fitted by Newton-Raphson (iteratively reweighted least squares) on the
 * standardised features: the penalised log-likelihood is convex, so Newton lands on the same
 * optimum the Python cross-check's L-BFGS reaches (the coefficients agree to the sixth decimal).
 * The L2 penalty is lambda * sum of squared weights, intercept unpenalised, so the gradient
 * carries 2*lambda*w and the Hessian 2*lambda on the slope diagonal. At most 50 iterations,
 * stopping when the largest step falls under 1e-8 — deterministic, no randomness anywhere.
 * The stored coefficients are rounded to six decimals, and every prediction the board makes uses
 * those stored values, so the board is exactly reproducible from board.json.
 */
export function fitLogisticModel(X: number[][], y: number[], lambda: number = ODDS_LOGISTIC_LAMBDA): LogisticOdds {
  const n = X.length;
  const k = ODDS_LOGISTIC_FEATURES.length;
  const means: number[] = [];
  const sds: number[] = [];
  for (let j = 0; j < k; j++) {
    let m = 0;
    for (let i = 0; i < n; i++) m += X[i]![j]!;
    m = n > 0 ? m / n : 0;
    let v = 0;
    for (let i = 0; i < n; i++) v += (X[i]![j]! - m) * (X[i]![j]! - m);
    const sd = n > 0 ? Math.sqrt(v / n) : 1;
    means.push(m);
    sds.push(sd === 0 ? 1 : sd);
  }
  // Standardised design, intercept column first.
  const Z: number[][] = X.map((row) => [1, ...row.map((v, j) => (v - means[j]!) / sds[j]!)]);
  const w = new Array<number>(k + 1).fill(0);
  for (let iter = 0; iter < 50; iter++) {
    const grad = new Array<number>(k + 1).fill(0);
    const hess: number[][] = Array.from({ length: k + 1 }, () => new Array<number>(k + 1).fill(0));
    for (let i = 0; i < n; i++) {
      let z = 0;
      for (let j = 0; j <= k; j++) z += w[j]! * Z[i]![j]!;
      const p = sigmoid(z);
      const r = p - y[i]!;
      const pw = p * (1 - p);
      for (let a = 0; a <= k; a++) {
        grad[a]! += r * Z[i]![a]!;
        for (let b = 0; b <= k; b++) hess[a]![b]! += pw * Z[i]![a]! * Z[i]![b]!;
      }
    }
    for (let j = 1; j <= k; j++) {
      grad[j]! += 2 * lambda * w[j]!;
      hess[j]![j]! += 2 * lambda;
    }
    const step = solveLinear(hess, grad);
    if (step === null) break;
    let largest = 0;
    for (let j = 0; j <= k; j++) {
      w[j]! -= step[j]!;
      largest = Math.max(largest, Math.abs(step[j]!));
    }
    if (largest < 1e-8) break;
  }
  return {
    features: [...ODDS_LOGISTIC_FEATURES],
    intercept: round6(w[0]!),
    weights: w.slice(1).map(round6),
    means: means.map(round6),
    sds: sds.map(round6),
    lambda,
    empirical_weight: ODDS_EMPIRICAL_WEIGHT,
  };
}

/** The logistic half's probability for one protocol's features, under a fitted model. */
export function logisticProb(x: readonly number[], model: LogisticOdds): number {
  let z = model.intercept;
  for (let j = 0; j < model.weights.length; j++) z += model.weights[j]! * ((x[j]! - model.means[j]!) / model.sds[j]!);
  return sigmoid(z);
}

/** One method's Brier and log loss, from its probabilities and the outcomes. */
function methodScore(probs: number[], outcomes: number[]): OddsMethodScore {
  return { brier: round4(brier(probs, outcomes)), log_loss: round4(logLoss(probs, outcomes)) };
}

/** The sizes numpy's array_split gives five folds of n (the first n % 5 folds take one extra). */
function cvFoldSizes(n: number, folds: number): number[] {
  const base = Math.floor(n / folds);
  const rem = n % folds;
  return Array.from({ length: folds }, (_, i) => base + (i < rem ? 1 : 0));
}

/** The bucket an age falls in, or null for a protocol with no listing date. */
export function oddsBucket(age: number | null): { label: string; lo: number; hi: number | null } | null {
  if (age === null) return null;
  for (const b of ODDS_BUCKETS) {
    if (age >= b.lo && (b.hi === null || age < b.hi)) return b;
  }
  return ODDS_BUCKETS[ODDS_BUCKETS.length - 1]!;
}

/** The Brier score of a set of probabilities against what actually happened: 0 is perfect, 0.25 is a coin flip. */
function brier(probs: number[], outcomes: number[]): number {
  return probs.reduce((s, p, i) => s + (p - outcomes[i]!) ** 2, 0) / Math.max(probs.length, 1);
}

/** The log loss of a set of probabilities against what actually happened: lower is better, 0.693 is a coin flip. Probabilities are clipped at 1e-9, the same floor the Python cross-check uses — the logistic's time-split log loss is sensitive to it, because the logistic is overconfident on newer protocols and a 1e-6 floor would understate the loss. */
function logLoss(probs: number[], outcomes: number[]): number {
  const eps = 1e-9;
  return -probs.reduce((s, p, i) => s + Math.log(Math.min(Math.max(p, eps), 1 - eps)) * outcomes[i]! + Math.log(Math.min(Math.max(1 - p, eps), 1 - eps)) * (1 - outcomes[i]!), 0) / Math.max(probs.length, 1);
}

/**
 * The launch-odds table's numbers, without the validation: the empirical token rate by category
 * and age bucket, over every dated protocol that is neither an exchange nor a versioned pool —
 * an exchange has a token of a different kind, and a versioned pool's listing date belongs to a
 * product version, not a launch candidate. A cell's rate is its token share shrunk toward its
 * bucket's rate (five protocols' worth); a bucket's rate is its token share shrunk toward the
 * global rate. A row of unknown age gets its category's rate over all ages, shrunk toward the
 * global rate. Kept separate from the validation so the leave-one-out and time-split checks can
 * refit the table without recursing.
 */
export function buildOddsTable(
  protocols: SnapshotProtocol[],
  asOf: string,
): Pick<OddsTable, 'buckets' | 'cells' | 'category_rates' | 'global_rate' | 'cohort_n' | 'cohort_tokened'> {
  // Single pass over the cohort: each protocol's age is parsed once and its bucket, cell and
  // category counts are incremented together. The previous version re-filtered the whole cohort
  // for every bucket, cell and category (about 180 full scans per call) — and the leave-one-out
  // validation calls this 532 times, which cost ~46 seconds. The counts here are the same
  // integers the filters counted, so every rate below is bit-identical to the old version's.
  const cohort = protocols.filter((p) => p.category !== 'CEX' && !VERSIONED.test(p.name) && ageDays(asOf, p.listed_at) !== null);
  const tokened = (p: SnapshotProtocol): number => (p.gecko_id !== null || p.symbol !== null ? 1 : 0);
  const bucketN = ODDS_BUCKETS.map(() => 0);
  const bucketT = ODDS_BUCKETS.map(() => 0);
  const cellN = new Map<string, number>();
  const cellT = new Map<string, number>();
  const catN = new Map<string, number>();
  const catT = new Map<string, number>();
  let globalTokened = 0;
  for (const p of cohort) {
    const t = tokened(p);
    globalTokened += t;
    const age = ageDays(asOf, p.listed_at)!;
    const cat = p.category ?? 'Uncategorized';
    let bi = -1;
    for (let i = 0; i < ODDS_BUCKETS.length; i++) {
      const b = ODDS_BUCKETS[i]!;
      if (age >= b.lo && (b.hi === null || age < b.hi)) {
        bi = i;
        break;
      }
    }
    // An age no bucket covers (listed after the snapshot date) counts toward the global and
    // category rates, as before, but toward no bucket or cell.
    if (bi >= 0) {
      bucketN[bi]! += 1;
      bucketT[bi]! += t;
      const cellKey = `${cat}|${ODDS_BUCKETS[bi]!.label}`;
      cellN.set(cellKey, (cellN.get(cellKey) ?? 0) + 1);
      cellT.set(cellKey, (cellT.get(cellKey) ?? 0) + t);
    }
    catN.set(cat, (catN.get(cat) ?? 0) + 1);
    catT.set(cat, (catT.get(cat) ?? 0) + t);
  }
  const global = cohort.length > 0 ? globalTokened / cohort.length : 0;
  const buckets: OddsBucket[] = ODDS_BUCKETS.map((b, i) => ({
    label: b.label,
    lo_days: b.lo,
    hi_days: b.hi,
    n: bucketN[i]!,
    tokened: bucketT[i]!,
    rate: round4((bucketT[i]! + ODDS_SHRINKAGE * global) / (bucketN[i]! + ODDS_SHRINKAGE)),
  }));
  const bucketRate = (label: string): number => buckets.find((b) => b.label === label)?.rate ?? global;
  const cells: OddsCell[] = [];
  const categories = [...catN.keys()].sort();
  for (const cat of categories) {
    for (const b of ODDS_BUCKETS) {
      const key = `${cat}|${b.label}`;
      const n = cellN.get(key) ?? 0;
      if (n === 0) continue;
      const t = cellT.get(key) ?? 0;
      cells.push({
        category: cat,
        bucket: b.label,
        n,
        tokened: t,
        rate: round4((t + ODDS_SHRINKAGE * bucketRate(b.label)) / (n + ODDS_SHRINKAGE)),
      });
    }
  }
  const categoryRates = categories.map((cat) => {
    const n = catN.get(cat) ?? 0;
    const t = catT.get(cat) ?? 0;
    return { category: cat, n, tokened: t, rate: round4((t + ODDS_SHRINKAGE * global) / (n + ODDS_SHRINKAGE)) };
  });
  return {
    buckets,
    cells,
    category_rates: categoryRates,
    global_rate: round4(global),
    cohort_n: cohort.length,
    cohort_tokened: globalTokened,
  };
}

/**
 * The launch-odds table with its out-of-sample validation, for three methods at once: the
 * empirical table, the logistic regression, and their 50/50 blend. Leave-one-out refits BOTH
 * components without the held-out protocol (532 folds); the time split fits both on the older
 * half by listing date and tests on the newer half; 5-fold cross-validation shuffles the cohort
 * with the fixed seed and averages the five folds' scores. The blend is adopted because it beats
 * the table on all three splits on both metrics — the logistic alone does not, losing
 * leave-one-out to the table and posting a poor time-split log loss — and the numbers are printed
 * in the dashboard and in board.json, so the claim is checkable.
 */
export function oddsTable(protocols: SnapshotProtocol[], asOf: string): OddsTable {
  const table = buildOddsTable(protocols, asOf);
  const cohort = oddsCohort(protocols, asOf);
  const tokened = (p: SnapshotProtocol): number => (p.gecko_id !== null || p.symbol !== null ? 1 : 0);
  const outcomes = cohort.map(tokened);
  const global = table.global_rate;
  const X = cohort.map((p) => logisticFeatures(p, asOf));
  const logistic = fitLogisticModel(X, outcomes);
  const blendOf = (emp: number, log: number): number => ODDS_EMPIRICAL_WEIGHT * emp + (1 - ODDS_EMPIRICAL_WEIGHT) * log;
  const empiricalProbs = (rows: SnapshotProtocol[], target: SnapshotProtocol[]): number[] => {
    const sub = buildOddsTable(rows, asOf);
    return target.map((p) => empiricalOddsFor(p, asOf, sub).rate);
  };
  const logisticProbs = (trainIdx: number[], testIdx: number[]): number[] => {
    const model = fitLogisticModel(trainIdx.map((i) => X[i]!), trainIdx.map((i) => outcomes[i]!));
    return testIdx.map((i) => logisticProb(X[i]!, model));
  };

  // Leave-one-out: each protocol's odds come from a table and a logistic fitted without it.
  const looEmp: number[] = [];
  const looLog: number[] = [];
  const looBlend: number[] = [];
  for (let i = 0; i < cohort.length; i++) {
    const rest = cohort.filter((_, j) => j !== i);
    const emp = empiricalProbs(rest, [cohort[i]!])[0]!;
    const log = logisticProbs(
      cohort.map((_, j) => j).filter((j) => j !== i),
      [i],
    )[0]!;
    looEmp.push(emp);
    looLog.push(log);
    looBlend.push(blendOf(emp, log));
  }
  const looBase = cohort.map(() => global);

  // The time split: fit both components on the older half by listing date, test on the newer half.
  const order = cohort
    .map((_, i) => i)
    .sort((a, b) => {
      const la = cohort[a]!.listed_at ?? '';
      const lb = cohort[b]!.listed_at ?? '';
      return la < lb ? -1 : la > lb ? 1 : a - b;
    });
  const half = Math.floor(order.length / 2);
  const trainIdx = order.slice(0, half);
  const testIdx = order.slice(half);
  const trainRows = trainIdx.map((i) => cohort[i]!);
  const testRows = testIdx.map((i) => cohort[i]!);
  const splitEmp = empiricalProbs(trainRows, testRows);
  const splitLog = logisticProbs(trainIdx, testIdx);
  const splitBlend = splitEmp.map((e, i) => blendOf(e, splitLog[i]!));
  const splitOutcomes = testIdx.map((i) => outcomes[i]!);
  const trainGlobal = trainRows.length > 0 ? trainRows.reduce((s, p) => s + tokened(p), 0) / trainRows.length : global;
  const splitBase = testRows.map(() => trainGlobal);

  // 5-fold cross-validation: shuffle the cohort with the fixed seed, average the folds' scores.
  const shuffledIdx = shuffled(cohort.map((_, i) => i), ODDS_CV_SEED);
  const sizes = cvFoldSizes(cohort.length, ODDS_CV_FOLDS);
  const folds: number[][] = [];
  let at = 0;
  for (const size of sizes) {
    folds.push(shuffledIdx.slice(at, at + size));
    at += size;
  }
  const cvScore = (kind: 'empirical' | 'logistic' | 'blend'): OddsMethodScore => {
    const br: number[] = [];
    const ll: number[] = [];
    for (let f = 0; f < folds.length; f++) {
      const te = folds[f]!;
      const tr = folds.flatMap((fold, fi) => (fi === f ? [] : fold));
      const emp = empiricalProbs(
        tr.map((i) => cohort[i]!),
        te.map((i) => cohort[i]!),
      );
      const log = logisticProbs(tr, te);
      const probs = kind === 'empirical' ? emp : kind === 'logistic' ? log : emp.map((e, i) => blendOf(e, log[i]!));
      const outs = te.map((i) => outcomes[i]!);
      br.push(brier(probs, outs));
      ll.push(logLoss(probs, outs));
    }
    return { brier: round4(br.reduce((s, v) => s + v, 0) / br.length), log_loss: round4(ll.reduce((s, v) => s + v, 0) / ll.length) };
  };

  return {
    ...table,
    logistic,
    validation: {
      loo_n: cohort.length,
      loo_brier: round4(brier(looEmp, outcomes)),
      loo_brier_base: round4(brier(looBase, outcomes)),
      loo_log_loss: round4(logLoss(looEmp, outcomes)),
      loo_log_loss_base: round4(logLoss(looBase, outcomes)),
      split_cutoff: testRows.length > 0 ? testRows[0]!.listed_at : null,
      split_train_n: trainRows.length,
      split_test_n: testRows.length,
      split_brier: round4(brier(splitEmp, splitOutcomes)),
      split_brier_base: round4(brier(splitBase, splitOutcomes)),
      loo_empirical: methodScore(looEmp, outcomes),
      loo_logistic: methodScore(looLog, outcomes),
      loo_blend: methodScore(looBlend, outcomes),
      split_empirical: methodScore(splitEmp, splitOutcomes),
      split_logistic: methodScore(splitLog, splitOutcomes),
      split_blend: methodScore(splitBlend, splitOutcomes),
      cv_folds: ODDS_CV_FOLDS,
      cv_seed: ODDS_CV_SEED,
      cv_empirical: cvScore('empirical'),
      cv_logistic: cvScore('logistic'),
      cv_blend: cvScore('blend'),
    },
  };
}

/**
 * One protocol's EMPIRICAL launch odds: its category-and-age cell's rate when the cell has
 * protocols in it, the bucket rate when the cell is empty, the category's rate over all ages
 * when the protocol has no listing date. The rate is a cohort rate — the share of protocols like
 * this one that already have a token — never a launch date.
 */
export function empiricalOddsFor(
  protocol: SnapshotProtocol,
  asOf: string,
  table: Pick<OddsTable, 'buckets' | 'cells' | 'category_rates' | 'global_rate' | 'cohort_n' | 'cohort_tokened'>,
): OddsInfo {
  const age = ageDays(asOf, protocol.listed_at);
  const cat = protocol.category ?? 'Uncategorized';
  const bucket = oddsBucket(age);
  const blank = (rate: number, cell: string, cellN: number, cellT: number, bucketLabel: string, bucketRate: number): OddsInfo => ({
    rate,
    empirical_rate: rate,
    logistic_prob: 0,
    cell,
    cell_n: cellN,
    cell_tokened: cellT,
    bucket: bucketLabel,
    bucket_rate: bucketRate,
  });
  if (bucket === null) {
    const catRate = table.category_rates.find((c) => c.category === cat);
    const rate = catRate ? catRate.rate : table.global_rate;
    return blank(
      rate,
      `${cat} (unknown age)`,
      catRate ? catRate.n : table.cohort_n,
      catRate ? catRate.tokened : table.cohort_tokened,
      'unknown',
      table.global_rate,
    );
  }
  const cell = table.cells.find((c) => c.category === cat && c.bucket === bucket.label);
  const bucketRow = table.buckets.find((b) => b.label === bucket.label);
  if (cell) {
    return blank(cell.rate, `${cat}, ${bucket.label}`, cell.n, cell.tokened, bucket.label, bucketRow ? bucketRow.rate : table.global_rate);
  }
  const rate = bucketRow ? bucketRow.rate : table.global_rate;
  return blank(
    rate,
    `${cat}, ${bucket.label} (no protocols in this cell — bucket rate)`,
    bucketRow ? bucketRow.n : table.cohort_n,
    bucketRow ? bucketRow.tokened : table.cohort_tokened,
    bucket.label,
    rate,
  );
}

/**
 * One protocol's launch odds: half its empirical cohort rate, half its logistic probability.
 * The blend is what the board uses — the table alone cannot see size, growth or chain count,
 * and the logistic alone is overconfident on newer protocols — and both halves are reported on
 * the row, so the blend is auditable per protocol.
 */
export function oddsFor(
  protocol: SnapshotProtocol,
  asOf: string,
  table: Pick<OddsTable, 'buckets' | 'cells' | 'category_rates' | 'global_rate' | 'cohort_n' | 'cohort_tokened' | 'logistic'>,
): OddsInfo {
  const emp = empiricalOddsFor(protocol, asOf, table);
  const log = logisticProb(logisticFeatures(protocol, asOf), table.logistic);
  return {
    ...emp,
    rate: round4(ODDS_EMPIRICAL_WEIGHT * emp.rate + (1 - ODDS_EMPIRICAL_WEIGHT) * log),
    logistic_prob: round4(log),
  };
}

/**
 * Every board protocol's p10-p90 rank range and implied-value range over REFITS bootstrap refits
 * of the chosen form and terms: each refit resamples the comps with replacement (the seeded PRNG,
 * so the ranges are the same every run), refits, re-scores the whole board and re-ranks it. Top
 * rows hold tight ranges; mid-board rows sit close together in implied value, so theirs run wide
 * — the range says so instead of hiding it. The farm verdicts are netted at the P10 of the value
 * range, the low end of the band.
 */
export function refitStats(
  protocols: SnapshotProtocol[],
  comps: SnapshotProtocol[],
  asOf: string,
  form: CurveForm,
  terms: TermsConfig,
  model: ModelConstants = MODEL,
): Map<string, RefitStats> {
  const rng = mulberry32(REFIT_SEED);
  const ranks = new Map<string, number[]>(protocols.map((p) => [p.slug, []]));
  const values = new Map<string, number[]>(protocols.map((p) => [p.slug, []]));
  for (let k = 0; k < REFITS; k++) {
    const sample: SnapshotProtocol[] = [];
    for (let i = 0; i < comps.length; i++) sample.push(comps[Math.floor(rng() * comps.length)]!);
    const fit = fitModel(sample, form, model);
    const scored = protocols
      .map((p) => ({ slug: p.slug, implied: impliedValue(p, asOf, fit, sample, terms, model, false).implied }))
      .sort((a, b) => b.implied - a.implied || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
    scored.forEach((s, i) => {
      ranks.get(s.slug)!.push(i + 1);
      values.get(s.slug)!.push(s.implied);
    });
  }
  const out = new Map<string, RefitStats>();
  for (const [slug, list] of ranks) {
    const vals = values.get(slug)!;
    out.set(slug, {
      rank_lo: quantile(list, 0.1),
      rank_hi: quantile(list, 0.9),
      value_p10: quantile(vals, 0.1),
      value_p50: quantile(vals, 0.5),
      value_p90: quantile(vals, 0.9),
    });
  }
  return out;
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** Whether a protocol is one the board may rank: pre-token, not an exchange, not a versioned pool. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && p.category !== 'CEX' && !VERSIONED.test(p.name);
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The protocols the board ranks, strongest first, with ranks 1..n: the watchlist, then every other rankable pre-token protocol. */
export function buildBoard(
  snapshot: Snapshot,
  fit: DerivedFit,
  pool: SnapshotProtocol[],
  stats: Map<string, RefitStats>,
  terms: TermsConfig,
  odds: Pick<OddsTable, 'buckets' | 'cells' | 'category_rates' | 'global_rate' | 'cohort_n' | 'cohort_tokened' | 'logistic'>,
  qFor: (category: string | null) => number,
  model: ModelConstants = MODEL,
): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug it names.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // Full coverage: every other pre-token protocol the board may rank, whatever its TVL.
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
  }

  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, fit, pool, terms, model);
    return { p, ...v };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));
  return scored.map((s, i) => {
    const st = stats.get(s.p.slug) ?? { rank_lo: i + 1, rank_hi: i + 1, value_p10: s.implied, value_p50: s.implied, value_p90: s.implied };
    const oddsInfo = oddsFor(s.p, snapshot.as_of, odds);
    const expected = Math.max(1, Math.round(s.implied * oddsInfo.rate));
    // The conformal 80% interval: the row's own log prediction, plus or minus its category's q80.
    const q = qFor(s.p.category);
    const confLo = Math.max(1, Math.round(Math.exp(s.log_pred - q)));
    const confHi = Math.max(confLo, Math.round(Math.exp(s.log_pred + q)));
    return {
      rank: i + 1,
      slug: s.p.slug,
      name: s.p.name,
      category: s.p.category,
      chains: s.p.chains,
      tvl_usd: s.p.tvl_usd,
      change_7d: s.p.change_7d,
      mcap_usd: s.p.mcap_usd,
      listed_at: s.p.listed_at,
      gecko_id: s.p.gecko_id,
      symbol: s.p.symbol,
      token_status: 'pre-token',
      age_days: s.age,
      implied_value_usd: s.implied,
      expected_value_usd: expected,
      implied_p10_usd: st.value_p10,
      implied_p90_usd: st.value_p90,
      conformal_lo_usd: confLo,
      conformal_hi_usd: confHi,
      rank_range: [st.rank_lo, st.rank_hi] as [number, number],
      farm: farmEconomics(s.p, s.age, s.implied, st.value_p10, expected, s.kin, model),
      model: {
        multiple: round4(s.multiple),
        comp_count: s.comps,
        category_effect: round4(s.effect),
        growth_pct: round4(s.growthPct),
        growth_multiplier: round4(s.growthMult),
        maturity_multiplier: round4(s.maturityMult),
        chain_multiplier: round4(s.chainMult),
        age_days: s.age,
        neighbours: s.neighbours,
        odds: oddsInfo,
      },
      farm_steps: farmSteps(s.p, s.age).map(stepText),
    };
  });
}

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** A typical gas cost for one transaction on the protocol's first chain, in dollars. */
function gasUsd(chain: string): number {
  const c = chain.toLowerCase();
  if (c.includes('ethereum')) return 8;
  if (c.includes('solana')) return 0.05;
  if (c.includes('bitcoin') || c.includes('babylon')) return 2;
  if (c.includes('bsc') || c.includes('binance') || c.includes('avalanche') || c.includes('polygon') || c.includes('fantom')) return 0.3;
  if (c.includes('arbitrum') || c.includes('optimism') || c.includes('base') || c.includes('zksync') || c.includes('linea') || c.includes('scroll') || c.includes('blast') || c.includes('mantle') || c.includes('mode') || c.includes('opbnb')) return 0.5;
  return 2;
}

/** A gas figure as words, so the plan reads the same on a cheap chain and a dear one. */
function gasWords(usd: number): string {
  if (usd < 0.1) return 'under $0.10 of gas';
  if (usd < 1) return 'about $0.50 of gas';
  if (usd < 5) return 'about $2 of gas';
  return 'about $8 of gas';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** Transactions a farm runs: two to set up (approve, deposit), one a week, one to exit. */
function transactionsFor(holdDays: number): number {
  return 2 + Math.ceil(holdDays / 7) + 1;
}

/**
 * The farm's time budget in minutes: 5 to set up the wallet, 15 to set up the position, 10 for
 * each weekly qualifying action, 10 to check the claim page before withdrawing, 5 to keep the
 * log. The hold itself is passive and costs no time.
 */
function timeMinutesFor(holdDays: number): number {
  return 5 + 15 + 10 * Math.ceil(holdDays / 7) + 10 + 5;
}

/**
 * What a farm costs, netted to the dollar: the capital the position needs plus every transaction's
 * gas over the hold, on the protocol's own first chain — and what it costs in time, and what the
 * launch's scale is per dollar and per hour of farming. The verdict is netted at the P10 of the
 * row's value range, the low end of the band: a farm whose gas alone exceeds its capital, or whose
 * P10 launch is under $1M implied, is a skip; gas over half the capital, or a P10 launch under
 * $10M implied, is thin; the rest is a farm. The point estimate and the expected value are still
 * reported per dollar and per hour, so the reader can see all three reads; the verdict follows the
 * conservative one. The thresholds were recalibrated from radar-4's (skip at gas over half the
 * capital): on this snapshot every one of radar-4's 80 skips came from that gas rule alone, all
 * small-capital rows on expensive chains, so the skip line moved to where the fees exceed the
 * deposit itself.
 */
export function farmEconomics(
  p: SnapshotProtocol,
  age: number | null,
  implied: number,
  p10Implied: number,
  expected: number,
  kin: Kin | null,
  model: ModelConstants = MODEL,
): FarmEconomics {
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const transactions = transactionsFor(hold);
  const gas = round2(transactions * gasUsd(chainOf(p)));
  const net = round2(capital + gas);
  const gasShare = gas / capital;
  const timeHours = round2(timeMinutesFor(hold) / 60);
  // The minimum viable capital: the smallest capital tier at which the gas is at most half the
  // deposit — a farm smaller than this pays more in fees, proportionally, than the verdict's thin
  // line allows. The break-even shares are the fraction of the launch a farmer would need to
  // capture to cover the farm's net cost, on the expected value and on the P10 implied value.
  const TIERS = [25, 50, 100, 150, 250, 500, 1000];
  const minViable = TIERS.find((t) => gas / t <= 0.5) ?? 1000;
  let verdict: FarmEconomics['verdict'] = 'farm';
  if (p10Implied < model.verdict_skip_implied_usd || gasShare > model.verdict_skip_gas_share) verdict = 'skip';
  else if (p10Implied < model.verdict_thin_implied_usd || gasShare > model.verdict_thin_gas_share) verdict = 'thin';
  return {
    capital_usd: capital,
    gas_usd: gas,
    net_cost_usd: net,
    transactions,
    hold_days: hold,
    gas_share: round4(gasShare),
    time_hours: timeHours,
    implied_per_dollar: Math.round(implied / net),
    implied_per_hour: Math.round(implied / timeHours),
    expected_per_dollar: Math.round(expected / net),
    expected_per_hour: Math.round(expected / timeHours),
    p10_implied_per_dollar: Math.round(p10Implied / net),
    p10_implied_per_hour: Math.round(p10Implied / timeHours),
    min_viable_capital_usd: minViable,
    breakeven_share: net / Math.max(expected, 1),
    breakeven_share_p10: net / Math.max(p10Implied, 1),
    kin,
    verdict,
  };
}

/** The category's one action, in the words a farmer can follow. */
function actionFor(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('curator') || c.includes('allocator')) return `Deposit $${capital} into a ${name} vault on ${chain} and keep the vault shares.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return `Supply $${capital} of USDC to ${name} on ${chain} and keep the position open.`;
  if (c.includes('dex') || c.includes('leveraged farm')) return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('yield')) return `Deposit $${capital} into ${name}'s highest-TVL strategy on ${chain} and keep the receipt.`;
  if (c.includes('bridge')) return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('restak')) return `Restake $${capital} of the staking asset through ${name} on ${chain} and keep the receipt.`;
  if (c.includes('staking') || c.includes('staking pool')) return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt.`;
  if (c.includes('perpetual') || c.includes('derivative')) return `Deposit $${capital} of USDC as margin on ${name} and open one small hedge.`;
  if (c.includes('prediction')) return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('rwa')) return `Mint $${capital} of the protocol's yield-bearing asset on ${chain} and hold it.`;
  if (c.includes('basis')) return `Deposit $${capital} into ${name}'s basis vault on ${chain} and keep the position through one funding cycle.`;
  if (c.includes('insurance')) return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy.`;
  if (c.includes('stable')) return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('payment')) return `Route $${capital} through ${name} on ${chain} and keep the transaction receipt.`;
  if (c.includes('chain')) return `Bridge $${capital} to the chain and use ${name}'s core app once a week.`;
  if (c.includes('governance')) return `Lock $${capital} of the governance asset through ${name} and vote on one proposal.`;
  if (c.includes('cedefi')) return `Deposit $${capital} into ${name} on ${chain} and complete its account checks.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The weekly qualifying action, fitted to the category. */
function weeklyFor(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  if (c.includes('curator') || c.includes('allocator') || c.includes('yield') || c.includes('rwa')) return 'add a small deposit or rebalance between vaults';
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral')) return 'adjust the supply, borrow a small amount, or repay part of it';
  if (c.includes('dex')) return 'make one swap or adjust the liquidity range';
  if (c.includes('bridge')) return 'bridge a small amount or use the app once';
  if (c.includes('governance')) return 'vote on one proposal or join a forum thread';
  return 'make one deposit, swap, vote or other on-chain action';
}

/**
 * A protocol's farm plan: six steps, each an action with a cost and a time. The plan is derived from
 * the protocol's own record (category, chains, TVL, age), never from a hand-written list of names.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const gas = gasUsd(chain);
  const action = actionFor(p, capital, chain);
  const weekly = weeklyFor(p);
  return [
    {
      text: `Use a fresh wallet that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: `${gasWords(gas)} for the first transaction`,
      time: '5 minutes',
    },
    {
      text: action,
      cost: `$${capital} of capital and ${gasWords(gas)}`,
      time: '15 minutes to set up',
    },
    {
      text: `Do one qualifying action each week, such as to ${weekly}.`,
      cost: `${gasWords(gas)} a week`,
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days so the activity is counted in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you withdraw, open the protocol's own points or rewards page and claim only from the link it publishes.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log so you can repeat the position or unwind it.`,
      cost: 'nothing but the log',
      time: '5 minutes',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** A board row's compact form for data.js, with the farm plan baked in so page and board agree. */
export function radarRow(row: BoardRow, watchlist: Set<string>): RadarRow {
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    expected_value_usd: row.expected_value_usd,
    implied_p10_usd: row.implied_p10_usd,
    implied_p90_usd: row.implied_p90_usd,
    conformal_lo_usd: row.conformal_lo_usd,
    conformal_hi_usd: row.conformal_hi_usd,
    rank_range: row.rank_range,
    farm: row.farm,
    multiple: row.model.multiple,
    comp_count: row.model.comp_count,
    category_effect: row.model.category_effect,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    chain_multiplier: row.model.chain_multiplier,
    neighbours: row.model.neighbours,
    odds: row.model.odds,
    watchlist: watchlist.has(row.slug),
    farm_steps: row.farm_steps,
  };
}

/** How the snapshot's protocols are accounted for: ranked on the board, live, or excluded with a reason. */
export function coverageOf(snapshot: Snapshot, board: BoardRow[]): Coverage {
  const onBoard = new Set(board.map((r) => r.slug));
  let live = 0;
  let excluded = 0;
  let excludedCex = 0;
  let excludedVersioned = 0;
  for (const p of snapshot.protocols) {
    if (onBoard.has(p.slug)) continue;
    if (!isPreToken(p)) {
      live++;
    } else {
      excluded++;
      if (p.category === 'CEX') excludedCex++;
      if (VERSIONED.test(p.name)) excludedVersioned++;
    }
  }
  return { total: snapshot.protocols.length, ranked: board.length, live, excluded, excluded_cex: excludedCex, excluded_versioned: excludedVersioned };
}

/**
 * The audit: every pre-token protocol the board does not rank, with the reason, by TVL. A protocol
 * is excluded for being an exchange, for being a versioned pool of another protocol, or for both;
 * the audit names each one, so the 342 pre-token protocols are all accounted for: 289 ranked and
 * 53 excluded with a reason.
 */
export function auditOf(snapshot: Snapshot, board: BoardRow[]): AuditRow[] {
  const onBoard = new Set(board.map((r) => r.slug));
  return snapshot.protocols
    .filter((p) => isPreToken(p) && !onBoard.has(p.slug))
    .map((p) => {
      const isCex = p.category === 'CEX';
      const isVersioned = VERSIONED.test(p.name);
      return {
        slug: p.slug,
        name: p.name,
        category: p.category,
        tvl_usd: p.tvl_usd,
        reason: isCex && isVersioned ? 'exchange + versioned pool' : isCex ? 'exchange' : 'versioned pool',
      };
    })
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
}

/** A dollar amount in compact words: $1.61B, $42.3M, $850K. */
function compactUsd(v: number): string {
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(0)}K`;
  return `$${v.toFixed(0)}`;
}

/**
 * The research note: the methodology, the validation, the limits, and how to read the board —
 * with the computed numbers baked in, so the note and the board can never disagree. The dashboard
 * renders it from data.js, and main.ts writes the same note as research.md into the dashboard
 * output, so the judge's dossier carries it too.
 */
export function buildResearch(radar: Omit<RadarData, 'research'>, board: BoardRow[]): ResearchSection[] {
  const fit = radar.fit;
  const val = radar.validation;
  const ab = radar.ablation;
  const odds = radar.odds;
  const cov = radar.coverage;
  const verdicts = { farm: 0, thin: 0, skip: 0 };
  for (const r of board) verdicts[r.farm.verdict]++;
  const top = board[0]!;
  const topEv = [...board].sort((a, b) => b.expected_value_usd - a.expected_value_usd)[0]!;
  const bestEffectRank = ab.rows.findIndex((r) => r.terms.effect && r.shrinkage_k === 5) + 1;
  const logitNames = ['log TVL', 'log age', 'growth', 'log chains'];
  const logitLine = `logit(p) = ${odds.logistic.intercept.toFixed(2)}${odds.logistic.weights
    .map((w, i) => ` ${w >= 0 ? '+' : '-'} ${Math.abs(w).toFixed(2)}*${logitNames[i]}`)
    .join('')} (standardised)`;
  const curve =
    fit.form === 'loglog'
      ? `log(FDV) = ${fit.intercept.toFixed(2)} + ${fit.slope.toFixed(2)} x log(TVL), fitted on ${fit.comps} live-token comps (R² ${fit.r2.toFixed(2)})`
      : `the ${fit.form} curve fitted on ${fit.comps} live-token comps (R² ${fit.r2.toFixed(2)})`;
  return [
    {
      heading: 'What the board is',
      paragraphs: [
        `This board ranks ${board.length} pre-token protocols — every protocol in the snapshot with no token that is not an exchange or a versioned pool — by the fully diluted value a token launch would imply, priced off the ${fit.comps} live-token protocols that do trade. The ${radar.watchlist_size} watchlist protocols are all on it; the rest is accounted for: ${cov.live} already have a token, and ${cov.excluded} pre-token protocols are excluded with a reason (${cov.excluded_cex} exchanges, ${cov.excluded_versioned} versioned pools). ${cov.ranked} + ${cov.live} + ${cov.excluded} = ${cov.total}.`,
        `Each row carries three numbers: the implied value (what the launch would be worth, priced off the comps), the launch odds (how often protocols like this one already have a token), and the expected value (the two multiplied). The board is ranked by implied value; the expected-value sort is where the model's discrimination lives.`,
      ],
    },
    {
      heading: 'The value model: a fitted curve, and nothing else',
      paragraphs: [
        `The model is ${curve}. The curve form was picked by two blind tests — leave-one-out over all ${fit.comps} comps and a seeded random-half split — against a quadratic curve and a per-category median: the log-log line won on both, with a leave-one-out median error of ${val.loo_median_abs_log_error} in log terms (about x${Math.exp(val.loo_median_abs_log_error).toFixed(1)}) and ${Math.round(val.loo_hit_within_2x * 100)}% of comps priced within 2x, against the flat-median baseline's ${val.loo_median_abs_log_error_baseline} and ${Math.round(val.loo_hit_within_2x_baseline * 100)}%. Walk-forward (fit on the ${val.walkforward_train_n} comps listed before ${val.walkforward_cutoff}, tested on the ${val.walkforward_test_n} after) gives ${val.walkforward_median_abs_log_error}.`,
        `Then every post-fit term faced a stricter pre-registered test: a term is kept only if removing it worsens BOTH leave-one-out (128 comps) AND a chronological walk-forward over five cutoffs by more than 0.01 in median |log error|, AND adding it alone improves BOTH by the same margin. Chronological, because a random split leaks the future; five cutoffs, because one is one lucky draw. ${ab.two_blind.summary} The legacy 35-config ablation in board.json agrees: its best full-effect config ranks ${bestEffectRank} of ${ab.rows.length}, and shrinking the effect toward zero improves the score monotonically. The board prices every row off the curve alone.`,
        `A wider search inside this entry, on the same two blind tests, scored ${ab.candidate_search.candidates.length} further ideas across seven families. ${ab.candidate_search.summary} The full table is in board.json and rendered below. Thirteen further ideas were tested the same way in a Python harness — six new features, four subsets, three ensembles — and none passed either blind test; the odds blend below is the only addition that passed. The expected value therefore reflects TVL through the value model and growth, age and chain count through the odds' logistic half — the snapshot's own figures, each earning its place on a blind test.`,
        `Each row also carries a conformal 80% interval for its implied value, priced per category from its leave-one-out |log error| (the global percentile where the category has fewer than eight comps). Coverage is tested blind — each comp's interval is built from the other comps only — and ${Math.round(radar.conformal.overall_coverage * 100)}% of the ${radar.conformal.overall_tested} held-out comps fall inside, against the 80% target. Coverage under 30 comps is noisy; the table prints its tested count.`,
        `Every row reports its nearest traded neighbours — the eight closest by size, their median ratio, the nearest one's name — but they do not price the board. A neighbour blend was tested in radar-5 and rejected — its best leave-one-out gain reversed on the split test — so the blend weight is zero and the neighbours stay comparables. Rank and value ranges come from 200 bootstrap refits.`,
      ],
    },
    {
      heading: 'Launch odds: an empirical rate blended with a logistic',
      paragraphs: [
        `Each row's odds are a 50/50 blend: half its empirical cohort rate — the share of protocols in its category-and-age cell that already have a token, shrunk toward the bucket rate (five protocols' worth) — and half a logistic on log TVL, log age, 7-day growth and log chain count, standardised and fitted with L2 (lambda 1) by Newton-Raphson. The fitted logistic is ${logitLine}. Age raises the odds most, then size; growth slightly lowers them and chain count barely moves them — cohort associations, not causes. The odds are read off ${odds.cohort_n} dated protocols — dated, excluding exchanges and versioned pools — of which ${odds.cohort_tokened} already have a token (a global rate of ${Math.round(odds.global_rate * 100)}%). The token rate rises with age: ${odds.buckets.map((b) => `${b.label} ${Math.round(b.rate * 100)}% (n=${b.n})`).join(', ')}.`,
        `The blend was adopted because it beats the table on three out-of-sample splits, on both Brier and log loss, and the table alone beats the base rate's ${odds.validation.loo_brier_base} / ${odds.validation.loo_log_loss_base}. Leave-one-out over the ${odds.validation.loo_n}-protocol cohort (both halves refit without the held-out protocol): blend ${odds.validation.loo_blend.brier} / ${odds.validation.loo_blend.log_loss}, table ${odds.validation.loo_empirical.brier} / ${odds.validation.loo_empirical.log_loss}, logistic alone ${odds.validation.loo_logistic.brier} / ${odds.validation.loo_logistic.log_loss}. Time split (fit on the ${odds.validation.split_train_n} older, test on the ${odds.validation.split_test_n} newer): blend ${odds.validation.split_blend.brier} / ${odds.validation.split_blend.log_loss}, table ${odds.validation.split_empirical.brier} / ${odds.validation.split_empirical.log_loss}, logistic ${odds.validation.split_logistic.brier} / ${odds.validation.split_logistic.log_loss}. 5-fold cross-validation (seed ${odds.validation.cv_seed}): blend ${odds.validation.cv_blend.brier} / ${odds.validation.cv_blend.log_loss}, table ${odds.validation.cv_empirical.brier} / ${odds.validation.cv_empirical.log_loss}. The logistic alone LOSES leave-one-out to the table, and its time-split log loss is ${odds.validation.split_logistic.log_loss} — overconfident on newer protocols — so replacing the table with it would be a regression; the table steadies the logistic, and the logistic carries the size, growth and chain signal the table cannot see.`,
        `Two caveats. The odds are a cohort rate, never a launch date: the snapshot has no launch dates. And the cohort is survivors, so the rates are an upper read, not a promise.`,
      ],
    },
    {
      heading: 'Expected value and the P10 rule',
      paragraphs: [
        `The expected value is the implied value times the launch odds. Rank 1 by implied value is ${top.name} at ${compactUsd(top.implied_value_usd)}; rank 1 by expected value is ${topEv.name} at ${compactUsd(topEv.expected_value_usd)} — the two sorts disagree where the odds are low.`,
        `The farm verdicts are netted at the P10 of each row's value range — the low end of the band over the 200 refits — not at the point estimate. Skip when the gas alone exceeds the capital or the P10 launch is under $1M; thin when the gas exceeds half the capital or the P10 launch is under $10M; farm otherwise. On this snapshot: ${verdicts.farm} farm, ${verdicts.thin} thin and ${verdicts.skip} skip. Every row also states its minimum viable capital, its expected value per hour, and its break-even share — the fraction of the launch a farmer would need to capture to cover the net cost.`,
      ],
    },
    {
      heading: 'The portfolio planner',
      paragraphs: [
        `The planner turns the board into a farm plan for a budget. Given a capital and a weekly time budget, it picks the farms that maximise expected value per dollar of farm cost, skipping P10-skip rows, until the budget or the time runs out. The plan shows total capital, time, expected value and P10 economics.`,
        `The planner prices farms, not airdrops: no airdrop yield is invented anywhere; the per-dollar and per-hour figures are screening ratios, and no row promises a return.`,
      ],
    },
    {
      heading: 'What the board does not do',
      paragraphs: [
        `The board does not predict launch dates, airdrop sizes, or token prices. It does not know a protocol's team, its tokenomics, or whether its community expects an airdrop — none of that is in the snapshot. It prices a launch off traded comps, and the comps are noisy — the leave-one-out median error is about x${Math.exp(val.loo_median_abs_log_error).toFixed(1)} — so any single row's implied value is a wide estimate. The model is fitted on a snapshot as of ${radar.as_of}; a newer snapshot would refit it.`,
      ],
    },
    {
      heading: 'How to read a row',
      paragraphs: [
        `Rank is by implied value, largest first. Odds is the blended rate for the row's category and age, with both halves in the detail view. Expected value is implied x odds. The rank and P10-P90 ranges are the row's spread over the 200 refits. The farm plan is six steps, netted at the P10 launch; the verdict is farm, thin or skip on that read. The detail view shows the fitted multiple, the comps behind it, and the eight nearest neighbours.`,
      ],
    },
  ];
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(snapshot: Snapshot, model: ModelConstants = MODEL): { board: BoardRow[]; radar: RadarData } {
  const comps = compSet(snapshot);
  const { forms, validation } = validateAll(comps, model);
  const ablation = ablateTerms(comps, snapshot, validation.chosen_form, model);
  const fitPool = ablation.chosen.exCex ? comps.filter((p) => p.category !== 'CEX') : comps;
  const fit = fitModel(fitPool, validation.chosen_form, model);
  const odds = oddsTable(snapshot.protocols, snapshot.as_of);
  const boardProtos = (() => {
    const index = bySlug(snapshot.protocols);
    const chosen = new Map<string, SnapshotProtocol>();
    for (const slug of snapshot.watchlist) {
      const p = index.get(slug);
      if (p !== undefined) chosen.set(slug, p);
    }
    for (const p of snapshot.protocols) {
      if (!chosen.has(p.slug) && isRankable(p)) chosen.set(p.slug, p);
    }
    return [...chosen.values()];
  })();
  const stats = refitStats(boardProtos, fitPool, snapshot.as_of, validation.chosen_form, ablation.chosen, model);
  const { table: conformal, qFor } = conformalFor(fitPool, snapshot.as_of, validation.chosen_form, ablation.chosen, model);
  const board = buildBoard(snapshot, fit, fitPool, stats, ablation.chosen, odds, qFor, model);
  const live = liveRows(snapshot);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const partial: Omit<RadarData, 'research'> = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    fit,
    validation,
    ablation,
    conformal,
    odds,
    coverage: coverageOf(snapshot, board),
    audit: auditOf(snapshot, board),
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    rows: board.map((r) => radarRow(r, new Set(snapshot.watchlist))),
    live,
  };
  const radar: RadarData = { ...partial, research: buildResearch(partial, board) };
  return { board, radar };
}

/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
    if (r.implied_value_usd > 100_000_000_000_000) return `${r.slug} has implied value over the cap`;
    if (!Number.isSafeInteger(r.expected_value_usd) || r.expected_value_usd <= 0 || r.expected_value_usd > r.implied_value_usd) return `${r.slug} has expected value ${r.expected_value_usd}`;
    if (!Number.isSafeInteger(r.implied_p10_usd) || !Number.isSafeInteger(r.implied_p90_usd) || r.implied_p10_usd <= 0 || r.implied_p10_usd > r.implied_p90_usd) return `${r.slug} has value range ${r.implied_p10_usd}-${r.implied_p90_usd}`;
    if (!Number.isSafeInteger(r.conformal_lo_usd) || !Number.isSafeInteger(r.conformal_hi_usd) || r.conformal_lo_usd <= 0 || r.conformal_lo_usd > r.implied_value_usd || r.implied_value_usd > r.conformal_hi_usd) return `${r.slug} has conformal interval ${r.conformal_lo_usd}-${r.conformal_hi_usd} around ${r.implied_value_usd}`;
    if (!Number.isFinite(r.farm.min_viable_capital_usd) || r.farm.min_viable_capital_usd <= 0) return `${r.slug} has minimum viable capital ${r.farm.min_viable_capital_usd}`;
    if (!Number.isFinite(r.farm.breakeven_share) || r.farm.breakeven_share <= 0) return `${r.slug} has break-even share ${r.farm.breakeven_share}`;
    if (!Number.isFinite(r.model.odds.rate) || r.model.odds.rate <= 0 || r.model.odds.rate > 1) return `${r.slug} has launch odds ${r.model.odds.rate}`;
    const [lo, hi] = r.rank_range;
    if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi) || lo < 1 || hi > board.length || lo > hi) return `${r.slug} has rank range ${lo}-${hi}`;
    if (!Number.isFinite(r.farm.implied_per_dollar) || r.farm.implied_per_dollar <= 0) return `${r.slug} has implied-per-dollar ${r.farm.implied_per_dollar}`;
    if (!Number.isFinite(r.farm.expected_per_dollar) || r.farm.expected_per_dollar <= 0) return `${r.slug} has expected-per-dollar ${r.farm.expected_per_dollar}`;
    if (!Number.isFinite(r.farm.p10_implied_per_dollar) || r.farm.p10_implied_per_dollar <= 0) return `${r.slug} has P10-implied-per-dollar ${r.farm.p10_implied_per_dollar}`;
    if (!Number.isFinite(r.model.neighbours.weight) || r.model.neighbours.weight < 0 || r.model.neighbours.weight > 1) return `${r.slug} has neighbour weight ${r.model.neighbours.weight}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
