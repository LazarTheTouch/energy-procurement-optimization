# Energy Procurement Optimization Task

## Approach

This solution treats the problem as a large-scale interval optimization problem with:
- hourly spot prices,
- hourly demand,
- overlapping discounted packages,
- fixed per-package fees,
- per-package total energy limits.

An exact global optimization approach does not scale well for the maximum input sizes in plain Node.js, so this submission implements a scalable heuristic designed for backend use.

### Main idea
1. Compute the baseline cost assuming all demand is bought on the spot market.
2. Generate package-start candidates.
3. Use an optimistic upper bound to prune weak candidates early.
4. Sort candidates by estimated net savings.
5. For each candidate, perform exact allocation against residual demand inside the package window:
   - allocate package energy to the most expensive remaining hours first,
   - compute real savings,
   - purchase the package only if savings remain positive after fee.

This gives a fast, memory-efficient, high-quality solution.

## Complexity
- CSV parsing: O(N)
- Candidate generation: depends on number of package types and durations
- Per-candidate evaluation: O(L log L) inside package window

The implementation is optimized for practical performance on large datasets.

## Run
```bash
npm install
npm run build
npm start -- data/prices.csv data/demand.csv data/packages.json