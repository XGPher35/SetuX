/**
 * Tether WDK (Wallet Development Kit) Integration
 * Provisions a secure, non-custodial local wallet for the exporter.
 * Falls back to keypair.json if WDK is not available.
 */

import { Keypair } from "@solana/web3.js";
import { readFileSync, existsSync } from "fs";

/**
 * Initializes wallet via Tether WDK or falls back to keypair.json.
 * @param {function} log
 * @returns {{ payer: Keypair, source: string, address: string }}
 */
export async function initWallet(log = console.log) {
  log("[WDK] ── WALLET INITIALIZATION ──");

  // ── Attempt Tether WDK ──────────────────────────────────────────────
  try {
    const WDK = (await import("@tetherto/wdk")).default;
    log("[WDK] ✓ Tether WDK loaded");

    let seedPhrase;

    // Check for existing seed in environment
    if (process.env.SETUX_SEED_PHRASE) {
      seedPhrase = process.env.SETUX_SEED_PHRASE;
      log("[WDK] ✓ Seed phrase loaded from SETUX_SEED_PHRASE env");
    } else {
      // Generate new seed for demo
      seedPhrase = WDK.getRandomSeedPhrase(24);
      log("[WDK] ✓ Generated new 24-word seed phrase");
      log("[WDK] ⚠ Set SETUX_SEED_PHRASE env var to persist this wallet");
    }

    const wdk = new WDK(seedPhrase);

    // Register Solana wallet manager
    try {
      const WalletManagerSolana = (await import("@tetherto/wdk-wallet-solana")).default;
      wdk.registerWallet("solana", WalletManagerSolana, {
        rpcUrl: "https://api.devnet.solana.com",
        commitment: "confirmed",
      });
      log("[WDK] ✓ Solana wallet manager registered");

      const account = await wdk.getAccount("solana", 0);
      const address = await account.getAddress();
      log(`[WDK] ✓ Wallet address: ${address}`);

      // WDK manages signing internally, but for Token-2022 compatibility
      // we need a Keypair. Extract the private key from WDK if possible.
      const privateKey = await account.getPrivateKey?.();
      if (privateKey) {
        const payer = Keypair.fromSecretKey(
          privateKey instanceof Uint8Array ? privateKey : new Uint8Array(privateKey)
        );
        log("[WDK] ✓ Keypair derived from WDK — ready for Token-2022 ops");
        return { payer, source: "wdk", address };
      }

      // If we can't extract private key, WDK signs via its own interface
      log("[WDK] ⚠ WDK does not expose raw private key — falling back to keypair.json");
    } catch (solanaErr) {
      log(`[WDK] ⚠ Solana wallet module error: ${solanaErr.message}`);
    }
  } catch (wdkErr) {
    log(`[WDK] ⚠ WDK not available: ${wdkErr.message}`);
  }

  // ── Fallback: keypair.json ──────────────────────────────────────────
  log("[WDK] Falling back to keypair.json...");

  const keypairPath = "./keypair.json";
  if (!existsSync(keypairPath)) {
    log("[WDK] ✗ keypair.json not found!");
    log("[WDK]   Run: solana-keygen new --outfile keypair.json");
    throw new Error("No wallet available — create keypair.json or set SETUX_SEED_PHRASE");
  }

  const secretKey = Uint8Array.from(
    JSON.parse(readFileSync(keypairPath, "utf-8"))
  );
  const payer = Keypair.fromSecretKey(secretKey);
  const address = payer.publicKey.toBase58();

  log(`[WDK] ✓ Loaded keypair.json`);
  log(`[WDK] ✓ Address: ${address}`);

  return { payer, source: "keypair.json", address };
}
