'use strict';

/**
 * Calculates the L and C values for a Chebyshev bandpass filter with unequal source and load impedances.
 *
 * @param {number} R Passband ripple in dB.
 * @param {number} F Center frequency in Hz.
 * @param {number} B Passband bandwidth in Hz.
 * @param {number} Zs Source impedance in ohms.
 * @param {number} Zl Load impedance in ohms.
 * @param {number} N Order of the filter.
 * @returns {Array<Object>} An array of objects, each representing a filter stage.
 * Each object has 'type' ('series' or 'parallel'), 'L' (inductance in H), and 'C' (capacitance in F).
 */
function chebyshevBandpassLC(R, F, B, Zs, Zl, N) {

  // --- 1. Low-Pass Prototype Calculation ---

  // This function calculates the G-values for a normalized 1-ohm prototype filter.
  // The normalized source and load impedances are implicitly 1.
  function calculatePrototypeValues(n, ripple_dB) {
    const g = new Array(n + 2);
    g[0] = 1; // Normalized source impedance

    const beta = Math.log(coth(ripple_dB / 17.37));

    for (let k = 1; k <= n; k++) {
      const a_k = Math.sin((2 * k - 1) * Math.PI / (2 * n));
      const b_k = Math.pow(Math.sinh(beta / (2 * n)), 2) + Math.pow(Math.sin(k * Math.PI / n), 2);
      if (k == 1) {
        g[k] = (2 * a_k) / Math.sinh(beta / (2 * n));
      }
      else{
        g[k] = (4 * a_k * Math.sin((2 * (k-1) - 1) * Math.PI / (2 * n))) / (g[k - 1] * b_k);
      }
    }

    g[n + 1] = (n % 2 === 0) ? 1 : Math.pow(coth(beta / 4), 2); // Normalized load impedance

    return g;
  }

  const g = calculatePrototypeValues(N, R);

  // --- 2. Frequency Transformation ---

  const Qe = F / B;
  const w0 = 2 * Math.PI * F;

  // --- 3. Denormalization and Component Calculation with Impedance Transformation ---

  const lcValues = [];
  const geometricMeanZ = Math.sqrt(Zs * Zl);

  for (let k = 1; k <= N; k++) {
    // Select the appropriate impedance for the stage.
    // Use the source impedance for the first element,
    // the load impedance for the last element,
    // and the geometric mean for intermediate elements (approximation).
    const Z_stage = (k === 1) ? Zs : ((k === N) ? Zl : geometricMeanZ);

    if (k % 2 !== 0) { // Series (Odd stages, typically)
      const Lk_series = (g[k] * Z_stage) / (w0 / Qe);
      const Ck_series = 1 / (w0 * Z_stage * Qe * g[k]);
      lcValues.push({ type: "series", L: Lk_series, C: Ck_series });
    } else { // Parallel (Even stages, typically)
      const Ck_parallel = g[k] / (Z_stage * w0 / Qe);
      const Lk_parallel = Z_stage / (w0 * Qe * g[k]);
      lcValues.push({ type: "parallel", C: Ck_parallel, L: Lk_parallel });
    }
  }

  // --- 4. Return the results ---
  return lcValues;
}


// --- Example Usage with Unequal Impedances ---
const Fpass = 13.5e6;
const Fstop = 22e6;
const ripple = 0.1; // dB
const centerFrequency = (Fpass + Fstop) / 2; // Center of the passband
const bandwidth = Fstop - Fpass; // Bandwidth
const sourceImpedance = 50; // ohms
const loadImpedance = 200; // ohms
const order = 5;

const filterComponents = chebyshevBandpassLC(ripple, centerFrequency, bandwidth, sourceImpedance, loadImpedance, order);

// Print the results in a more readable format
console.log("Chebyshev Bandpass Filter Components for 50Ω to 200Ω:");
filterComponents.forEach((stage, index) => {
  console.log(`Stage ${index + 1}:`);
  console.log(`  Type: ${stage.type}`);
  console.log(`  L: ${(stage.L * 1e6).toPrecision(5)} uH`);
  console.log(`  C: ${(stage.C * 1e12).toPrecision(5)} pF`);
});


function coth(x) {
  return (Math.exp(x) + Math.exp(-x)) / (Math.exp(x) - Math.exp(-x));
}
