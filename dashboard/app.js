// Token Radar dashboard (radar-9): renders window.RADAR with no network. Curve form picked by
// two blind tests; odds are a 50/50 blend of an empirical cohort rate and a logistic on log TVL,
// log age, growth and log chains, validated on LOO + time split + 5-fold CV; every row carries a
// conformal 80% interval, refit p10–p90 ranges, comparables, and a farm plan netted at P10.
// Query params for screenshots: ?shot=detail&slug=<slug> opens a detail view,
// ?shot=filtered&category=<name> applies a category filter, ?shot=validation scrolls to the model
// and validation panel, ?shot=twoblind scrolls to the two-blind test, ?shot=candidates scrolls to
// the wider candidate search, ?shot=odds scrolls to the launch odds, ?shot=portfolio plans a farm
// set for the $1,000 / 10-hour preset and scrolls to the planner, ?shot=audit scrolls to the audit.
(function () {
  'use strict';
  var R = window.RADAR;
  if (!R) { document.body.textContent = 'No radar data loaded.'; return; }

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function money(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + n;
  }
  function dollars(n) {
    if (n === null || n === undefined) return '—';
    return '$' + n.toFixed(2);
  }
  function pct(n) {
    if (n === null || n === undefined) return '—';
    var s = (n >= 0 ? '+' : '') + n.toFixed(1) + '%';
    var cls = n > 0 ? 'up' : n < 0 ? 'down' : '';
    return '<span class="' + cls + '">' + s + '</span>';
  }
  function factor(n) { return '×' + Math.exp(n).toFixed(1); }
  // Implied value per $1 of farm cost, as a multiple: 81005 becomes ×81K.
  function perDollar(n) {
    if (n === null || n === undefined) return '—';
    if (n >= 1e6) return '×' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '×' + Math.round(n / 1e3) + 'K';
    return '×' + n;
  }
  function $(id) { return document.getElementById(id); }

  // Header + stats.
  $('meta').textContent = 'Snapshot ' + R.as_of + ' · ' + R.source + ' · watchlist floor ' + money(R.floor_usd) +
    ' · model ' + R.model_version;
  $('stat-rows').textContent = R.board_size;
  $('stat-watch').textContent = R.watchlist_size;
  $('stat-early').textContent = R.early_size;

  // KPI strip: the board's size, its coverage, and the model's tested accuracy, up front.
  var v = R.validation;
  var c = R.coverage;
  var f = R.fit;
  $('kpi-board').textContent = R.board_size;
  $('kpi-board-sub').textContent = R.watchlist_size + ' watchlist · ' + R.early_size + ' early finds';
  $('kpi-cover').textContent = c.total;
  $('kpi-cover-sub').textContent = c.ranked + ' ranked · ' + c.live + ' live · ' + c.excluded + ' excluded';
  $('kpi-loo').textContent = v.loo_median_abs_log_error.toFixed(2);
  $('kpi-loo-sub').textContent = 'median |log error|, ' + v.loo_n + ' comps held out one by one (flat median: ' +
    v.loo_median_abs_log_error_baseline.toFixed(2) + ')';
  $('kpi-refits').textContent = v.refits;
  var chosenForm = v.forms.find(function (f) { return f.chosen; }) || v.forms[0];
  $('kpi-slope').textContent = f.slope.toFixed(2);
  $('kpi-slope-sub').textContent = chosenForm.label + ' · log(mcap) = ' + f.intercept.toFixed(2) + ' + ' +
    f.slope.toFixed(2) + '·log(TVL), R² ' + f.r2.toFixed(2) + ', ' + f.comps + ' comps';

  // Integrity strip: recompute sample implied values in-browser from the fitted constants
  // (a different code path from the model) and show PASS/FAIL with the worst error.
  (function integrity() {
    var checks = [];
    var sample = R.rows.slice(0, 5);
    var worst = 0;
    var worstSlug = '';
    sample.forEach(function (r) {
      var logTvl = Math.log(r.tvl_usd);
      var z = logTvl - f.center;
      var logPred = f.intercept + f.slope * logTvl + f.quad * z * z + r.category_effect +
        Math.log(r.growth_multiplier) + Math.log(r.maturity_multiplier) + Math.log(r.chain_multiplier);
      var recomputed = Math.max(1, Math.round(Math.exp(logPred)));
      var err = Math.abs(recomputed - r.implied_value_usd) / r.implied_value_usd;
      if (err > worst) { worst = err; worstSlug = r.slug; }
    });
    checks.push({ label: 'Recomputed values', pass: worst <= 0.01, detail: 'worst error ' + (worst * 100).toFixed(2) + '% on ' + worstSlug + ' (tolerance 1%)' });
    var covOk = c.ranked + c.live + c.excluded === c.total;
    checks.push({ label: 'Coverage totals', pass: covOk, detail: c.ranked + ' ranked + ' + c.live + ' live + ' + c.excluded + ' excluded = ' + c.total });
    var watchOk = R.rows.filter(function (r) { return r.watchlist; }).length === R.watchlist_size;
    checks.push({ label: 'Watchlist', pass: watchOk, detail: R.watchlist_size + '/' + R.watchlist_size + ' watchlist protocols ranked' });
    var stepsOk = R.rows.every(function (r) { return r.farm_steps.length === 6 && r.farm_steps.every(function (s) { return s.length >= 20 && s.length <= 600; }); });
    checks.push({ label: 'Farm steps', pass: stepsOk, detail: '6 steps of 20–600 characters on every row' });
    var oddsOk = R.rows.every(function (r) { return r.odds.rate > 0 && r.odds.rate <= 1; });
    checks.push({ label: 'Launch odds', pass: oddsOk, detail: 'every row\'s odds in (0, 1]' });
    var confOk = R.rows.every(function (r) { return r.conformal_lo_usd <= r.implied_value_usd && r.implied_value_usd <= r.conformal_hi_usd; });
    checks.push({ label: 'Conformal intervals', pass: confOk, detail: 'every row\'s implied value inside its 80% interval' });
    var allPass = checks.every(function (k) { return k.pass; });
    $('integrity-text').textContent =
      (allPass ? 'All checks pass. ' : 'A check FAILED — see below. ') +
      'Each check is recomputed live in this page from the data the board ships with.';
    $('integrity-checks').innerHTML = checks.map(function (k) {
      return '<span class="check ' + (k.pass ? 'pass' : 'fail') + '">' + (k.pass ? 'PASS' : 'FAIL') +
        ' — ' + esc(k.label) + ': ' + esc(k.detail) + '</span>';
    }).join('');
  })();

  // Model section: curve, validation, ablation, two-blind test, conformal intervals.
  var ab = R.ablation;
  var od = R.odds;
  $('model-text').textContent =
    'Implied value = exp(' + f.intercept.toFixed(2) + ' + ' + f.slope.toFixed(2) +
    '·log(TVL)) — the fitted curve alone, nothing else. The curve is fitted by least squares on ' +
    'the ' + f.comps + ' protocols that already trade; the slope of ' + f.slope.toFixed(2) +
    ' says bigger protocols trade at lower multiples, so the curve values size sub-linearly. ' +
    'Then every post-fit term — category effect, growth, maturity and chain multipliers — ' +
    'faced a stricter two-blind test (leave-one-out AND a five-cutoff chronological ' +
    'walk-forward, removal and addition framings, 0.01 margin) — and none earned its keep. Against the flat ' +
    'per-category multiple the fitted curve improves walk-forward by ×' + ab.two_blind.improvement_wf.toFixed(2) +
    ' (' + ab.two_blind.baseline_wf.toFixed(2) + ' to ' + ab.two_blind.chosen_wf.toFixed(2) +
    ') and leave-one-out by ×' + ab.two_blind.improvement_loo.toFixed(2) +
    ' (' + ab.two_blind.baseline_loo.toFixed(2) + ' to ' + ab.two_blind.chosen_loo.toFixed(2) +
    ') in median |log error|. Every row also names its nearest traded comparable and its eight ' +
    'nearest size neighbours — comparables only, since five blend designs failed the split test. ' +
    'Expected value is implied value times launch odds, so a huge launch that rarely happens ranks ' +
    'below a smaller one that usually does.';
  $('valid-rows').innerHTML =
    '<dt>Leave-one-out, ' + v.loo_n + ' comps</dt><dd>median |log error| ' +
    v.loo_median_abs_log_error.toFixed(2) + ' (' + factor(v.loo_median_abs_log_error) +
    '), ' + Math.round(v.loo_hit_within_2x * 100) + '% within 2×</dd>' +
    '<dt>Same test, flat-median model</dt><dd>median |log error| ' +
    v.loo_median_abs_log_error_baseline.toFixed(2) + ' (' + factor(v.loo_median_abs_log_error_baseline) +
    '), ' + Math.round(v.loo_hit_within_2x_baseline * 100) + '% within 2×</dd>' +
    '<dt>Random-half split, seed ' + v.split_seed + '</dt><dd>fit on ' + v.split_train_n + ' comps, ' +
    'tested on ' + v.split_test_n + ' unseen: median |log error| ' +
    (v.split_median_abs_log_error === null ? '—' : v.split_median_abs_log_error.toFixed(2)) +
    ', ' + (v.split_hit_within_2x === null ? '—' : Math.round(v.split_hit_within_2x * 100) + '% within 2×') + '</dd>' +
    '<dt>Walk-forward split</dt><dd>fit on ' + v.walkforward_train_n + ' comps listed up to ' +
    (v.walkforward_cutoff || '—') + ', tested on ' + v.walkforward_test_n + ' newer: median |log error| ' +
    (v.walkforward_median_abs_log_error === null ? '—' : v.walkforward_median_abs_log_error.toFixed(2)) +
    ', ' + (v.walkforward_hit_within_2x === null ? '—' : Math.round(v.walkforward_hit_within_2x * 100) + '% within 2×') + '</dd>' +
    '<dt>Rank and value ranges</dt><dd>' + v.refits + ' bootstrap refits (seeded); every row carries its ' +
    'p10–p90 rank and implied-value ranges, and farm verdicts are netted at the P10</dd>';
  $('valid-note').textContent =
    'Ratios span four orders of magnitude, so no curve predicts a launch closely; the ranges say ' +
    'how far to trust any one row.';
  // Ablation table: top 12 configs plus the best full-effect config.
  var bestEffectRow = ab.rows.find(function (r) { return r.terms.effect && r.shrinkage_k === 5; });
  var abShown = ab.rows.slice(0, 12);
  if (bestEffectRow && abShown.indexOf(bestEffectRow) < 0) abShown.push(bestEffectRow);
  $('ablation-text').textContent =
    'Every post-fit term on or off, over two comp sets (all ' + v.loo_n + ' comps, and comps without ' +
    'the exchanges), plus three rows that shrink the category effect harder. The combined score ' +
    'is the two medians added; the lowest wins. ' + ab.reason;
  $('ablation-rows').innerHTML = abShown.map(function (r) {
    return '<tr' + (r.chosen ? ' class="chosen"' : '') + '><td>' + esc(r.name) +
      (r.chosen ? ' <span class="badge">CHOSEN</span>' : '') + '</td>' +
      '<td class="num">' + r.loo_median_abs_log_error.toFixed(2) + '</td>' +
      '<td class="num">' + (r.split_median_abs_log_error === null ? '—' : r.split_median_abs_log_error.toFixed(2)) + '</td>' +
      '<td class="num"><b>' + r.combined.toFixed(2) + '</b></td>' +
      '<td class="num">' + Math.round(r.loo_hit_within_2x * 100) + '%</td></tr>';
  }).join('');
  $('ablation-note').textContent =
    'The full ' + ab.rows.length + '-row table is in board.json and the research note. The ex-CEX filter ' +
    'was not adopted: it helps some configs and hurts others. ' +
    'Age still enters the model — through the launch odds, not a multiplier the blind test ' +
    'rejected. This table is supporting evidence; the DECISION is the two-blind test below.';

  // Two-blind term test: a delta is (error without) minus (error with); keep needs all four > margin.
  var tb = ab.two_blind;
  $('twoblind-text').textContent =
    'Two framings on two blind tests. Removal: the full model (all four terms) against itself ' +
    'without that term. Addition: the curve alone against the curve plus that term alone. The ' +
    'walk-forward is chronological (five cutoffs) because a random split leaks the ' +
    'future on time-ordered data. A term is kept only when all four deltas clear the ' + tb.margin +
    ' margin in median |log error|. ' + tb.summary;
  $('twoblind-rows').innerHTML = tb.tests.map(function (t) {
    function delta(d) { return d === null || d === undefined ? '—' : (d > 0 ? '+' : '') + d.toFixed(3); }
    return '<tr><td>' + esc(t.term) + '</td>' +
      '<td class="num">' + delta(t.remove_loo_delta) + '</td>' +
      '<td class="num">' + delta(t.remove_wf_delta) + '</td>' +
      '<td class="num">' + delta(t.add_loo_delta) + '</td>' +
      '<td class="num">' + delta(t.add_wf_delta) + '</td>' +
      '<td>' + (t.kept ? '<span class="badge">KEPT</span>' : 'dropped') + '</td></tr>';
  }).join('');
  var matTest = tb.tests.find(function (t) { return t.term === 'maturity'; });
  $('twoblind-note').textContent =
    'The maturity row: removing it helps leave-one-out by ' +
    (matTest ? matTest.remove_loo_delta.toFixed(3) : '—') + ' but hurts walk-forward by ' +
    (matTest ? matTest.remove_wf_delta.toFixed(3) : '—') + ' — signal on one test, noise on the ' +
    'other. No term survives both framings on both tests, so the board stays curve-only.';

  // Wider candidate search: further ideas on the same two blind tests.
  var cs = ab.candidate_search;
  $('candidates-text').textContent = cs.summary;
  $('candidates-rows').innerHTML = cs.candidates.map(function (c) {
    function delta(d) { return (d > 0 ? '+' : '') + d.toFixed(3); }
    return '<tr><td>' + esc(c.name) + '</td><td>' + esc(c.family) + '</td>' +
      '<td class="num">' + c.loo.toFixed(2) + '</td><td class="num">' + c.wf.toFixed(2) + '</td>' +
      '<td class="num">' + delta(c.loo_delta) + '</td><td class="num">' + delta(c.wf_delta) + '</td>' +
      '<td>' + (c.kept ? '<span class="badge">KEPT</span>' : 'dropped') + '</td></tr>';
  }).join('');
  var nearMiss = cs.candidates.slice().sort(function (a, b) { return (b.loo_delta + b.wf_delta) - (a.loo_delta + a.wf_delta); })[0];
  $('candidates-note').textContent =
    'Deltas are the curve-only error minus the candidate\'s: positive says it helps. ' +
    'Against the starter (TVL × 0.25 × growth × maturity, no fit) the fitted curve improves ' +
    'walk-forward by ×' + cs.improvement_vs_starter_wf.toFixed(2) + ' (' + cs.starter_wf.toFixed(2) + ' to ' +
    cs.reference_wf.toFixed(2) + ') and leave-one-out by ×' + cs.improvement_vs_starter_loo.toFixed(2) +
    ' (' + cs.starter_loo.toFixed(2) + ' to ' + cs.reference_loo.toFixed(2) + '). The closest candidate is ' +
    (nearMiss ? nearMiss.name + ' (Δ ' + nearMiss.loo_delta.toFixed(3) + ' / ' + nearMiss.wf_delta.toFixed(3) +
    ') — it helps one test and hurts the other.' : 'none.');

  // Conformal intervals.
  var cf = R.conformal;
  $('conformal-text').textContent =
    'Every row carries a conformal 80% interval: its log prediction plus or minus its category\'s ' +
    'half-width, the 80th percentile of that category\'s leave-one-out |log error| (global ' +
    cf.global_q80.toFixed(2) + ' where a category has fewer than eight comps). Tested blind, ' +
    Math.round(cf.overall_coverage * 100) +
    '% of the ' + cf.overall_tested + ' held-out comps fall inside, against the 80% target.';
  $('conformal-rows').innerHTML = cf.categories.map(function (r) {
    return '<tr><td>' + esc(r.category) + '</td><td class="num">' + r.n + '</td>' +
      '<td class="num">' + r.q80.toFixed(2) + '</td>' +
      '<td class="num"><b>' + Math.round(r.coverage * 100) + '%</b></td>' +
      '<td class="num">' + r.tested + '</td></tr>';
  }).join('');
  var worstConf = cf.categories.slice().sort(function (a, b) { return a.coverage - b.coverage; })[0];
  $('conformal-note').textContent =
    (worstConf ? worstConf.category + ' is the honest weak spot: only ' + Math.round(worstConf.coverage * 100) +
    '% of its ' + worstConf.tested + ' held-out comps fall inside, even with the widest half-width (' +
    worstConf.q80.toFixed(2) + ') — its comps\' ratios span the widest range. ' : '') +
    'The interval is a range for the launch\'s scale, not a promise.';

  // Curve-form comparison.
  $('forms-text').textContent =
    'Three forms, scored by leave-one-out over all ' + v.loo_n + ' comps and by a seeded ' +
    'random-half split. Combined is the two medians added; the lowest wins. The ' +
    chosenForm.label + ' won.';
  $('form-rows').innerHTML = v.forms.map(function (f) {
    return '<tr' + (f.chosen ? ' class="chosen"' : '') + '><td>' + esc(f.label) +
      (f.chosen ? ' <span class="badge">CHOSEN</span>' : '') + '</td>' +
      '<td class="num">' + f.loo_median_abs_log_error.toFixed(2) + '</td>' +
      '<td class="num">' + (f.split_median_abs_log_error === null ? '—' : f.split_median_abs_log_error.toFixed(2)) + '</td>' +
      '<td class="num"><b>' + f.combined.toFixed(2) + '</b></td>' +
      '<td class="num">' + Math.round(f.loo_hit_within_2x * 100) + '%</td></tr>';
  }).join('');

  // Leave-one-out by category.
  var catloo = v.loo_by_category.slice().sort(function (a, b) { return a.median_abs_log_error - b.median_abs_log_error; });
  $('catloo-text').textContent =
    'Leave-one-out, grouped by category, best first.';
  $('catloo-rows').innerHTML = catloo.map(function (r) {
    return '<tr><td>' + esc(r.category) + '</td><td class="num">' + r.n + '</td>' +
      '<td class="num">' + r.median_abs_log_error.toFixed(2) + '</td>' +
      '<td class="num">' + Math.round(r.hit_within_2x * 100) + '%</td></tr>';
  }).join('');

  // Launch odds: a 50/50 blend of the empirical cohort rate and a fitted logistic.
  var ov = od.validation;
  var lg = od.logistic;
  $('odds-text').textContent =
    'The odds are read off ' + od.cohort_n + ' dated protocols (excluding exchanges and versioned ' +
    'pools), of which ' + od.cohort_tokened + ' already have a token (global ' +
    Math.round(od.global_rate * 100) + '%). A row\'s odds are its category-and-age cell\'s token ' +
    'rate, shrunk toward the bucket rate where the cell is thin — blended 50/50 with a logistic. ' +
    'The odds are a cohort rate, never a launch date.';
  $('odds-blend-text').textContent =
    'Why blend, not replace: the logistic alone LOSES leave-one-out to the table (Brier ' +
    ov.loo_logistic.brier.toFixed(4) + ' vs ' + ov.loo_empirical.brier.toFixed(4) +
    ') and its time-split log loss is ' + ov.split_logistic.log_loss.toFixed(4) +
    ' — overconfident on newer protocols. The blend beats the table on all three splits, on both ' +
    'metrics: the table steadies the logistic.';
  $('odds-logit-rows').innerHTML =
    '<dt>Logistic</dt><dd>logit(p) = ' + lg.intercept.toFixed(2) +
    lg.weights.map(function (w, i) { return ' ' + (w >= 0 ? '+' : '−') + ' ' + Math.abs(w).toFixed(2) + '·' + lg.features[i]; }).join('') +
    ' (standardised; means ' + lg.means.map(function (m) { return m.toFixed(2); }).join(', ') +
    '; sds ' + lg.sds.map(function (s) { return s.toFixed(2); }).join(', ') +
    '; L2 lambda ' + lg.lambda + ', Newton-Raphson fit)</dd>' +
    '<dt>Blend</dt><dd>odds = 0.5 × table + 0.5 × logistic; every row reports both halves</dd>';
  $('odds-blend-rows').innerHTML = [
    { name: 'Empirical table', s: [ov.loo_empirical, ov.split_empirical, ov.cv_empirical] },
    { name: 'Logistic alone', s: [ov.loo_logistic, ov.split_logistic, ov.cv_logistic] },
    { name: 'Blend (shipped)', s: [ov.loo_blend, ov.split_blend, ov.cv_blend], chosen: true },
  ].map(function (r) {
    return '<tr' + (r.chosen ? ' class="chosen"' : '') + '><td>' + esc(r.name) +
      (r.chosen ? ' <span class="badge">CHOSEN</span>' : '') + '</td>' +
      r.s.map(function (x) { return '<td class="num">' + x.brier.toFixed(4) + '</td><td class="num">' + x.log_loss.toFixed(4) + '</td>'; }).join('') + '</tr>';
  }).join('');
  $('odds-note').textContent =
    'Caveat: the cohort is survivors, so the rates are an upper read, not a promise.';
  $('odds-bucket-rows').innerHTML = od.buckets.map(function (b) {
    return '<tr><td>' + esc(b.label) + '</td><td class="num">' + b.n + '</td>' +
      '<td class="num">' + b.tokened + '</td><td class="num"><b>' + Math.round(b.rate * 100) + '%</b></td></tr>';
  }).join('');
  // The matrix: the ten categories with the most board rows, each cell the shrunk token rate.
  var boardCatCounts = {};
  R.rows.forEach(function (r) {
    var cat = r.category || 'Uncategorized';
    boardCatCounts[cat] = (boardCatCounts[cat] || 0) + 1;
  });
  var matrixCats = Object.keys(boardCatCounts)
    .sort(function (a, b) { return boardCatCounts[b] - boardCatCounts[a] || (a < b ? -1 : 1); })
    .slice(0, 10);
  $('odds-matrix-text').textContent =
    'The ten categories with the most board rows. A dash means no protocol of that category falls ' +
    'in that age bucket — the row takes the bucket rate.';
  $('odds-matrix-head').innerHTML = '<tr><th>Category</th>' +
    od.buckets.map(function (b) { return '<th class="num">' + esc(b.label) + '</th>'; }).join('') + '</tr>';
  $('odds-matrix-rows').innerHTML = matrixCats.map(function (cat) {
    return '<tr><td>' + esc(cat) + ' <span class="cat">(' + boardCatCounts[cat] + ')</span></td>' +
      od.buckets.map(function (b) {
        var cell = od.cells.find(function (c) { return c.category === cat && c.bucket === b.label; });
        return '<td class="num">' + (cell ? Math.round(cell.rate * 100) + '% <span class="cat">(n=' + cell.n + ')</span>' : '—') + '</td>';
      }).join('') + '</tr>';
  }).join('');
  // Movers.
  var movers = R.rows.filter(function (r) { return r.change_7d !== null; })
    .sort(function (a, b) { return b.change_7d - a.change_7d; }).slice(0, 8);
  $('movers-text').textContent =
    'The eight rows with the strongest seven-day TVL growth.';
  $('movers-rows').innerHTML = movers.map(function (r) {
    return '<tr data-slug="' + esc(r.slug) + '"><td class="rank">' + r.rank + '</td>' +
      '<td><span class="name">' + esc(r.name) + '</span>' +
      (r.watchlist ? '<span class="badge">WATCHLIST</span>' : '<span class="badge early">EARLY</span>') + '</td>' +
      '<td class="cat">' + esc(r.category || '—') + '</td>' +
      '<td class="num">' + pct(r.change_7d) + '</td>' +
      '<td class="num">' + money(r.tvl_usd) + '</td>' +
      '<td class="num"><b>' + money(r.implied_value_usd) + '</b></td></tr>';
  }).join('');

  // Live tokens.
  $('live-text').textContent =
    'These protocols already trade, so they are not ranked. They are the peers the ' +
    'curve is fitted on.';
  $('live-rows').innerHTML = R.live.map(function (r) {
    return '<tr><td><span class="name">' + esc(r.name) + '</span></td>' +
      '<td class="cat">' + esc(r.category || '—') + '</td>' +
      '<td class="num">' + money(r.tvl_usd) + '</td>' +
      '<td class="num">' + money(r.mcap_usd) + '</td>' +
      '<td class="num">' + pct(r.change_7d) + '</td></tr>';
  }).join('');

  // Audit.
  $('audit-text').textContent =
    'The snapshot holds ' + c.total + ' protocols: ' + c.ranked + ' ranked, ' + c.live +
    ' already trading, and ' + c.excluded + ' pre-token protocols not ranked — each listed with ' +
    'its reason, so all ' + (c.ranked + c.excluded) + ' pre-token protocols are accounted for.';
  $('audit-rows').innerHTML = R.audit.map(function (r) {
    return '<tr><td><span class="name">' + esc(r.name) + '</span></td>' +
      '<td class="cat">' + esc(r.category || '—') + '</td>' +
      '<td class="num">' + money(r.tvl_usd) + '</td>' +
      '<td>' + esc(r.reason) + '</td></tr>';
  }).join('');

  // Portfolio planner: best farm set for a capital + weekly-hours budget, deterministic.
  var PRESETS = [
    { label: '$250 / 5 hrs', capital: 250, hours: 5 },
    { label: '$1,000 / 10 hrs', capital: 1000, hours: 10 },
    { label: '$2,500 / 20 hrs', capital: 2500, hours: 20 },
  ];
  function weeklyHours(r) { return r.farm.time_hours / (r.farm.hold_days / 7); }
  $('planner-text').textContent =
    'Give the planner a capital budget and weekly hours: it picks the farms that maximise ' +
    'expected value per dollar of farm cost — skipping P10-skip rows — until the budget or the time ' +
    'runs out. No airdrop yield is invented: the per-dollar figures are screening ratios, not returns.';
  $('plan-presets').innerHTML = PRESETS.map(function (p, i) {
    return '<button type="button" data-preset="' + i + '">' + esc(p.label) + '</button>';
  }).join('');
  function planFarm() {
    var capital = Math.max(0, parseFloat($('plan-capital').value) || 0);
    var hours = Math.max(0, parseFloat($('plan-hours').value) || 0);
    var candidates = R.rows.filter(function (r) { return r.farm.verdict !== 'skip'; })
      .sort(function (a, b) { return b.farm.expected_per_dollar - a.farm.expected_per_dollar || (a.slug < b.slug ? -1 : 1); });
    var chosen = [];
    var spent = 0;
    var spentHours = 0;
    candidates.forEach(function (r) {
      var wh = weeklyHours(r);
      if (spent + r.farm.net_cost_usd <= capital && spentHours + wh <= hours) {
        chosen.push(r);
        spent += r.farm.net_cost_usd;
        spentHours += wh;
      }
    });
    var totalExpected = chosen.reduce(function (s, r) { return s + r.expected_value_usd; }, 0);
    var totalP10 = chosen.reduce(function (s, r) { return s + r.implied_p10_usd; }, 0);
    $('plan-summary').innerHTML =
      '<b>' + chosen.length + ' farms</b> for ' + dollars(spent) + ' of the ' + dollars(capital) +
      ' budget and ' + spentHours.toFixed(1) + ' of the ' + hours + ' hours a week: total expected value ' +
      '<b>' + money(totalExpected) + '</b>, total P10 implied value <b>' + money(totalP10) + '</b>.';
    $('plan-rows').innerHTML = chosen.map(function (r) {
      return '<tr data-slug="' + esc(r.slug) + '"><td class="rank">' + r.rank + '</td>' +
        '<td><span class="name">' + esc(r.name) + '</span>' +
        (r.watchlist ? '<span class="badge">WATCHLIST</span>' : '<span class="badge early">EARLY</span>') + '</td>' +
        '<td class="num">' + dollars(r.farm.net_cost_usd) + '</td>' +
        '<td class="num">' + weeklyHours(r).toFixed(2) + '</td>' +
        '<td class="num"><b>' + money(r.expected_value_usd) + '</b></td>' +
        '<td class="num">' + money(r.implied_p10_usd) + '</td>' +
        '<td>' + verdictBadge(r.farm) + '</td></tr>';
    }).join('');
    $('plan-note').textContent =
      chosen.length === 0
        ? 'No farm fits this budget: the cheapest costs ' + dollars(Math.min.apply(null, candidates.map(function (r) { return r.farm.net_cost_usd; }))) + '.'
        : 'Ordered by expected value per dollar of farm cost. Click a row for its detail view.';
  }
  $('plan-run').addEventListener('click', planFarm);
  $('plan-presets').addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-preset]');
    if (!btn) return;
    var p = PRESETS[parseInt(btn.getAttribute('data-preset'), 10)];
    $('plan-capital').value = p.capital;
    $('plan-hours').value = p.hours;
    planFarm();
  });
  $('plan-rows').addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-slug]');
    if (!tr) return;
    openSlug(tr.getAttribute('data-slug'));
  });
  planFarm();

  // Research note.
  $('research-body').innerHTML = R.research.map(function (s) {
    return '<h3>' + esc(s.heading) + '</h3>' +
      s.paragraphs.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
  }).join('');

  // Model source.
  $('source-text').textContent =
    'The whole value model, in one formula and the code that runs it. The fit is ordinary least ' +
    'squares on the ' + f.comps + ' live-token comps; the odds are read off the ' + od.cohort_n +
    '-protocol cohort. The full source is in the repository: ' +
    'lib/model.ts holds the model, main.ts writes the board, the dashboard and the dossier.';
  $('source-code').textContent =
    '// lib/model.ts — the fitted curve, and nothing else (radar-9)\n' +
    'const fit = fitModel(comps, "loglog");\n' +
    '//   log(mcap) = ' + f.intercept.toFixed(2) + ' + ' + f.slope.toFixed(2) + ' x log(TVL), R² ' + f.r2.toFixed(2) + ', ' + f.comps + ' comps\n' +
    '//   walk-forward x' + ab.two_blind.improvement_wf.toFixed(2) + ', leave-one-out x' + ab.two_blind.improvement_loo.toFixed(2) + ' over the flat per-category multiple\n' +
    'function impliedValue(p) {\n' +
    '  // the two-blind test dropped the category effect and the growth,\n' +
    '  // maturity and chain multipliers — no term is added here\n' +
    '  return Math.exp(fit.intercept + fit.slope * Math.log(p.tvl_usd));\n' +
    '}\n' +
    '// odds = 0.5 x empirical cell rate + 0.5 x logistic(log TVL, log age, growth, log chains)\n' +
    '//   logit(p) = ' + od.logistic.intercept.toFixed(2) +
    od.logistic.weights.map(function (w, i) { return ' ' + (w >= 0 ? '+' : '-') + ' ' + Math.abs(w).toFixed(2) + '*' + od.logistic.features[i]; }).join('') + '\n' +
    '//   LOO blend Brier ' + od.validation.loo_blend.brier.toFixed(4) + ' vs table ' + od.validation.loo_empirical.brier.toFixed(4) + '; time-split ' + od.validation.split_blend.brier.toFixed(4) + ' vs ' + od.validation.split_empirical.brier.toFixed(4) + '\n' +
    'const expected = implied * odds.rate; // the launch, weighted by how often it happens\n' +
    '// conformal 80%: exp(log_pred +/- q80[category]) — blind coverage ' +
    Math.round(R.conformal.overall_coverage * 100) + '% on ' + R.conformal.overall_tested + ' held-out comps';
  // Filters.
  var cats = Array.from(new Set(R.rows.map(function (r) { return r.category || '(uncategorised)'; }))).sort();
  var chains = Array.from(new Set(R.rows.flatMap(function (r) { return r.chains; }))).sort();
  $('cat').innerHTML = '<option value="">All categories</option>' + cats.map(function (c) {
    return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
  }).join('');
  $('chain').innerHTML = '<option value="">All chains</option>' + chains.map(function (c) {
    return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
  }).join('');

  var state = { q: '', cat: '', chain: '', sort: 'rank', slug: null };

  function verdictBadge(farm) {
    var cls = farm.verdict === 'farm' ? 'verdict farm' : farm.verdict === 'thin' ? 'verdict thin' : 'verdict skip';
    return '<span class="' + cls + '">' + farm.verdict.toUpperCase() + '</span>';
  }

  function filtered() {
    var rows = R.rows.filter(function (r) {
      if (state.q && (r.name + ' ' + r.slug).toLowerCase().indexOf(state.q) < 0) return false;
      if (state.cat && (r.category || '(uncategorised)') !== state.cat) return false;
      if (state.chain && r.chains.indexOf(state.chain) < 0) return false;
      return true;
    });
    var by = {
      rank: function (a, b) { return a.rank - b.rank; },
      implied: function (a, b) { return b.implied_value_usd - a.implied_value_usd; },
      expected: function (a, b) { return b.expected_value_usd - a.expected_value_usd; },
      odds: function (a, b) { return b.odds.rate - a.odds.rate; },
      ipd: function (a, b) { return b.farm.implied_per_dollar - a.farm.implied_per_dollar; },
      tvl: function (a, b) { return b.tvl_usd - a.tvl_usd; },
      growth: function (a, b) { return (b.change_7d || 0) - (a.change_7d || 0); },
      age: function (a, b) { return (b.age_days || 0) - (a.age_days || 0); },
    }[state.sort] || by.rank;
    return rows.slice().sort(by);
  }

  function render() {
    var rows = filtered();
    $('rows').innerHTML = rows.map(function (r) {
      return '<tr data-slug="' + esc(r.slug) + '"' + (r.slug === state.slug ? ' class="sel"' : '') + '>' +
        '<td class="rank">' + r.rank + '</td>' +
        '<td><span class="name">' + esc(r.name) + '</span>' +
        (r.watchlist ? '<span class="badge">WATCHLIST</span>' : '<span class="badge early">EARLY</span>') + '</td>' +
        '<td class="cat">' + esc(r.category || '—') + '</td>' +
        '<td>' + r.chains.slice(0, 3).map(function (c) { return '<span class="chip">' + esc(c) + '</span>'; }).join('') +
        (r.chains.length > 3 ? '<span class="chip">+' + (r.chains.length - 3) + '</span>' : '') + '</td>' +
        '<td class="num">' + money(r.tvl_usd) + '</td>' +
        '<td class="num">' + pct(r.change_7d) + '</td>' +
        '<td class="num"><b>' + money(r.implied_value_usd) + '</b></td>' +
        '<td class="num">' + Math.round(r.odds.rate * 100) + '%</td>' +
        '<td class="num"><b>' + money(r.expected_value_usd) + '</b></td>' +
        '<td class="num">' + perDollar(r.farm.implied_per_dollar) + '</td>' +
        '<td>' + verdictBadge(r.farm) + '</td></tr>';
    }).join('');
    $('count').textContent = rows.length + ' of ' + R.board_size + ' protocols shown.';
    renderDetail();
  }

  function verdictWhy(r) {
    var gasShare = r.farm.gas_share;
    if (r.farm.verdict === 'skip') {
      if (r.implied_p10_usd < R.model.verdict_skip_implied_usd) return 'P10 launch under $1M implied';
      return 'Gas alone is ' + Math.round(gasShare * 100) + '% of the capital';
    }
    if (r.farm.verdict === 'thin') {
      if (r.implied_p10_usd < R.model.verdict_thin_implied_usd) return 'P10 launch under $10M implied';
      return 'Gas is ' + Math.round(gasShare * 100) + '% of the capital';
    }
    return 'Net cost small against a P10 launch over $10M implied';
  }

  function renderDetail() {
    var box = $('detail');
    if (!state.slug) { box.hidden = true; return; }
    var r = R.rows.find(function (x) { return x.slug === state.slug; });
    if (!r) { box.hidden = true; return; }
    box.hidden = false;
    $('detail-body').innerHTML =
      '<h2>' + esc(r.name) + '</h2>' +
      '<p class="sub">Rank ' + r.rank + ' (p10–p90: ' + r.rank_range[0] + '–' + r.rank_range[1] +
      ' over ' + v.refits + ' refits) · ' + esc(r.category || 'uncategorised') + ' · ' +
      r.chains.map(esc).join(', ') + ' · ' + (r.watchlist ? 'on the watchlist' : 'early find') + '</p>' +
      '<p class="big">' + money(r.implied_value_usd) + '</p>' +
      '<p class="lbl">Implied value (P10–P90: ' + money(r.implied_p10_usd) + ' – ' + money(r.implied_p90_usd) + ')</p>' +
      '<p class="lbl">Conformal 80% interval: ' + money(r.conformal_lo_usd) + ' – ' + money(r.conformal_hi_usd) + ' (blind-tested coverage ' + Math.round(R.conformal.overall_coverage * 100) + '% overall)</p>' +
      '<p class="big">' + money(r.expected_value_usd) + '</p>' +
      '<p class="lbl">Expected value — implied × launch odds of ' + Math.round(r.odds.rate * 100) +
      '% (' + esc(r.odds.cell) + ', n=' + r.odds.cell_n + ')</p>' +
      '<h3>Farm plan — ' + verdictBadge(r.farm) + '</h3>' +
      '<p class="net">Net cost ' + dollars(r.farm.net_cost_usd) + ': ' + dollars(r.farm.capital_usd) +
      ' capital + ' + dollars(r.farm.gas_usd) + ' gas (' + Math.round(r.farm.gas_share * 100) +
      '%) over ' + r.farm.transactions + ' transactions, ' + r.farm.hold_days +
      ' days, about ' + r.farm.time_hours + ' hours. Minimum viable capital ' +
      dollars(r.farm.min_viable_capital_usd) + '. Expected value per hour: ' + money(r.farm.expected_per_hour) +
      '; break-even needs ' + (r.farm.breakeven_share * 100).toFixed(4) + '% of the launch ' +
      '(' + (r.farm.breakeven_share_p10 * 100).toFixed(4) + '% of the P10 launch). Implied per $1: ' +
      perDollar(r.farm.implied_per_dollar) + '; expected per $1: ' +
      perDollar(r.farm.expected_per_dollar) + '; P10 per $1: ' +
      perDollar(r.farm.p10_implied_per_dollar) + '. ' +
      verdictWhy(r) + ' — the verdict is netted at the P10 launch.</p>' +
      '<p class="note">Per-dollar and per-hour figures are screening ratios, not returns: a farmer ' +
      'captures only a small share of any launch, and no airdrop is promised.</p>' +
      '<ol>' +
      r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') +
      '</ol>' +
      '<h3>How the value was figured</h3>' +
      '<dl>' +
      '<dt>TVL</dt><dd>' + money(r.tvl_usd) + '</dd>' +
      '<dt>7d change</dt><dd>' + pct(r.change_7d) + '</dd>' +
      '<dt>Age</dt><dd>' + (r.age_days === null ? 'unknown' : r.age_days + ' days') + '</dd>' +
      '<dt>Fitted multiple</dt><dd>' + r.multiple.toFixed(3) + ' (' + r.comp_count + ' peers)</dd>' +
      '<dt>Terms kept</dt><dd>curve only — the ablation dropped the category effect and the growth, maturity and chain multipliers</dd>' +
      '<dt>Launch odds</dt><dd>' + Math.round(r.odds.rate * 100) + '% blend (' + esc(r.odds.cell) + ', ' +
      r.odds.cell_tokened + ' of ' + r.odds.cell_n + ' tokened; bucket ' + esc(r.odds.bucket) + ' ' +
      Math.round(r.odds.bucket_rate * 100) + '%) — table ' + Math.round(r.odds.empirical_rate * 100) +
      '%, logistic ' + Math.round(r.odds.logistic_prob * 100) + '%</dd>' +
      '<dt>Nearest traded comparable</dt><dd>' + (r.farm.kin ? esc(r.farm.kin.name) +
      ' (×' + r.farm.kin.ratio.toFixed(2) + ' of TVL)' : 'none') + '</dd>' +
      '<dt>Size neighbours</dt><dd>' + r.neighbours.count + ' nearest traded comps, ' +
      r.neighbours.same_category + ' same category, median ratio ×' + r.neighbours.median_ratio.toFixed(2) +
      ' (comparables only)</dd>' +
      '</dl>';
  }

  function openSlug(slug) {
    state.slug = slug;
    render();
    $('detail').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  $('rows').addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-slug]');
    if (!tr) return;
    openSlug(tr.getAttribute('data-slug'));
  });
  $('movers-rows').addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-slug]');
    if (!tr) return;
    openSlug(tr.getAttribute('data-slug'));
  });
  $('close-detail').addEventListener('click', function () { state.slug = null; render(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.slug) { state.slug = null; render(); }
  });
  $('q').addEventListener('input', function (e) { state.q = e.target.value.trim().toLowerCase(); render(); });
  $('cat').addEventListener('change', function (e) { state.cat = e.target.value; render(); });
  $('chain').addEventListener('change', function (e) { state.chain = e.target.value; render(); });
  $('sort').addEventListener('change', function (e) { state.sort = e.target.value; render(); });
  $('reset').addEventListener('click', function () {
    state = { q: '', cat: '', chain: '', sort: 'rank', slug: null };
    $('q').value = ''; $('cat').value = ''; $('chain').value = ''; $('sort').value = 'rank';
    render();
  });

  // Screenshot deep-links.
  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  if (shot === 'detail' && params.get('slug')) {
    state.slug = params.get('slug');
  } else if (shot === 'filtered' && params.get('category')) {
    state.cat = params.get('category');
    $('cat').value = state.cat;
  } else if (shot === 'validation') {
    render();
    document.getElementById('model').scrollIntoView();
    return;
  } else if (shot === 'twoblind') {
    render();
    document.getElementById('twoblind-h').scrollIntoView();
    return;
  } else if (shot === 'candidates') {
    render();
    document.getElementById('candidates-h').scrollIntoView();
    return;
  } else if (shot === 'odds') {
    render();
    document.getElementById('odds').scrollIntoView();
    return;
  } else if (shot === 'portfolio') {
    $('plan-capital').value = 1000;
    $('plan-hours').value = 10;
    planFarm();
    render();
    document.getElementById('planner').scrollIntoView();
    return;
  } else if (shot === 'audit') {
    render();
    document.getElementById('audit').scrollIntoView();
    return;
  }
  render();
})();
