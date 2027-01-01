# Sports Data Science Sandbox
Ten independent tools using original synthetic numbers, local page state, no network fetch, no predictions of real teams or people, no prizes, odds or wagers. Base b09f5681. Prior comparison: Analytics Workshop charts manually entered series, not binning/uncertainty/model diagnosis; Data Detective covers axes, denominators, missing values, Simpson reversals and schedule strength; Discovery Lab graph routes find connections, not degree centrality; Physics lab illustrates motion/geometry. The sandbox instead exposes mathematical experiments and their limitations. These are mathematical definitions (no current statistics or rule claims).

All routes start `sports-data-science.html?view=`. 
- sample: Sample Size Experiment — repeated reproducible draws with replacement from supplied fictional population; empirical sample-mean spread, percentiles and mean. Adjust two sample sizes/trial count/seed; compare variation.
- histogram: Histogram Bin Explorer — equal-width count-conserving bins including the maximum; edit scores and number of bins.
- correlation: Scatterplot Correlation — paired observations and Pearson's r (undefined when either variable constant). Edit paired lists then inspect plot and exact data.
- bias: Sampling Bias Experiment — independently set group mixture target and sample shares; compare weighted means.
- quantile: Percentile Explorer — linear interpolation at (n-1)*p, sorted observations, median and index. 
- bayes: Bayesian Updating Lab — fictional equipment label and checker, conditional fraction positive outcomes with label / all positive outcomes, undefined if denominator zero; not sports forecasting.
- rolling: Rolling Average Smoother — trailing equal-weight window, blank until complete; raw and smooth overlay.
- outlier: Outlier Sensitivity Lab — compare arithmetic mean, median and floor(n*trim) per-tail trimmed mean before and after adding one observation.
- network: Fixture Network Centrality — input up to 28 fictional pairs, collapse duplicates, 12 max nodes, normalized degree = distinct neighbors / (n-1); no team quality claims.
- count: Lineup Arrangement Counter — distinct abstract participants, ordered arrangements and unordered combinations calculated with BigInt, exact role choices and empty selection.

Each route is directly injectable through a feature card; forms are labeled and bounded; Reset sample restores original example. Tests run with Node and Playwright using isolated fixture files, no production changes or external requests.
