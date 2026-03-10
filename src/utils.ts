export function validateInputs(
  priceTs: string[],
  demandTs: string[],
  prices: Float64Array,
  demands: Float64Array
): void {
  if (priceTs.length !== demandTs.length) {
    throw new Error("prices.csv and demand.csv must have the same number of rows");
  }

  for (let i = 0; i < priceTs.length; i++) {
    if (priceTs[i] !== demandTs[i]) {
      throw new Error(`Timestamp mismatch at row ${i}`);
    }
    if (prices[i] < 0 || demands[i] < 0) {
      throw new Error(`Negative value at row ${i}`);
    }
  }
}

export function prefixSum(arr: Float64Array): Float64Array {
  const pref = new Float64Array(arr.length + 1);
  for (let i = 0; i < arr.length; i++) {
    pref[i + 1] = pref[i] + arr[i];
  }
  return pref;
}

export function windowSum(pref: Float64Array, start: number, endExclusive: number): number {
  return pref[endExclusive] - pref[start];
}

export function computeWindowMax(prices: Float64Array, duration: number): Float64Array {
  const n = prices.length;
  const result = new Float64Array(Math.max(0, n - duration + 1));
  const deque: number[] = [];

  for (let i = 0; i < n; i++) {
    while (deque.length && deque[0] <= i - duration) {
      deque.shift();
    }

    while (deque.length && prices[deque[deque.length - 1]] <= prices[i]) {
      deque.pop();
    }

    deque.push(i);

    if (i >= duration - 1) {
      result[i - duration + 1] = prices[deque[0]];
    }
  }

  return result;
}