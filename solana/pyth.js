/**
 * Pyth Network Real-Time FX Oracle
 * Fetches NPR/USD price from Pyth Hermes API for accurate invoice denomination.
 */

import { HermesClient } from "@pythnetwork/hermes-client";

// Pyth NPR/USD price feed ID (stable)
const NPR_USD_FEED_ID = "0x08bf694dc44a7a2ef947e3a3f53abb5324e723e3a5d23c057fa5d0595994bf2f";

// Fallback rate if Pyth is unavailable
const FALLBACK_NPR_USD = 0.00745; // ~134.23 NPR per USD

/**
 * Fetches the current NPR/USD exchange rate from Pyth Hermes.
 * @param {function} log
 * @returns {{ rate: number, confidence: number, source: string, publishTime: string }}
 */
export async function fetchNPRPrice(log = console.log) {
  log("[PYTH] Fetching NPR/USD from Pyth Network...");

  try {
    const hermes = new HermesClient("https://hermes.pyth.network/", {});

    const priceUpdates = await hermes.getLatestPriceUpdates([NPR_USD_FEED_ID]);

    if (
      priceUpdates &&
      priceUpdates.parsed &&
      priceUpdates.parsed.length > 0
    ) {
      const feed = priceUpdates.parsed[0];
      const price = Number(feed.price.price) * Math.pow(10, Number(feed.price.expo));
      const conf = Number(feed.price.conf) * Math.pow(10, Number(feed.price.expo));
      const publishTime = new Date(Number(feed.price.publish_time) * 1000).toISOString();

      log(`[PYTH] ✓ NPR/USD: ${price.toFixed(6)} (±${conf.toFixed(6)})`);
      log(`[PYTH] ✓ Published: ${publishTime}`);

      return {
        rate: price,
        confidence: conf,
        source: "pyth-hermes",
        publishTime,
      };
    }

    log("[PYTH] ⚠ No price data in response — using fallback");
    return { rate: FALLBACK_NPR_USD, confidence: 0, source: "fallback", publishTime: new Date().toISOString() };
  } catch (err) {
    log(`[PYTH] ✗ Pyth fetch failed: ${err.message}`);
    log(`[PYTH] ⚠ Using fallback rate: ${FALLBACK_NPR_USD} USD/NPR`);
    return { rate: FALLBACK_NPR_USD, confidence: 0, source: "fallback", publishTime: new Date().toISOString() };
  }
}

/**
 * Converts NPR amount to USD using Pyth rate.
 * @param {number} nprAmount
 * @param {number} rate - NPR/USD rate
 * @returns {number} USD equivalent
 */
export function convertNPRtoUSD(nprAmount, rate) {
  return nprAmount * rate;
}
