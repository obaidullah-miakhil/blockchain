Implements Milestone 2 (PKR invoice formatting).

- `formatPKR(amount)` in `src/currency.js`: South Asian digit grouping, e.g. `Rs 1,23,456.00`
- `convertUSDToPKR(usd, rate)`: converts at the given rate with 2-decimal rounding
- `test/currency.test.js`: zero, negative and > 1 crore values, plus rounding and input validation
- README documents both functions

`npm test` passes.
