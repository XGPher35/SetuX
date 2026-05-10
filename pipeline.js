/**
 * SetuX Edge — Sovereign Trade Document Verification Engine (God Mode)
 *
 * Hackathon: Colosseum Frontier (colosseum.com/frontier) — Deadline: May 11, 2026
 * Side Track: Tether QVAC $10k Prize (superteam.fun/earn/hackathon/frontier)
 *
 * Pipeline:
 *   QVAC OCR → QVAC Translate → QVAC Whisper Audio → QVAC RAG Compliance
 *   → SHA-256 Attestation → Pyth Oracle → Solana Token-2022 (4 Extensions)
 *   → Solana Blink Generation
 *
 * Privacy guarantee: all AI inference runs completely offline.
 * Zero data leaves the device until the final Solana mint.
 *
 * Token-2022 Extensions:
 *   • MetadataPointer — attestation hash + trade metadata on-chain
 *   • InterestBearing — 12% APY native yield as invoice matures
 *   • PermanentDelegate — Resolution DAO seizure/burn on default
 *   • TransferHook — on-chain KYC whitelist enforcement
 *
 * QVAC Models Used:
 *   • @qvac/ocr-onnx — document OCR
 *   • @qvac/translation-nmtcpp — Nepali → English
 *   • @qvac/transcription-whispercpp — audio attestation
 *   • @qvac/embed-llamacpp — RAG vector embeddings
 *   • @qvac/llm-llamacpp (Llama 3.2 1B) — compliance + verification
 */

import crypto from "crypto";
import { createTUI } from "./tui.js";
import runOCR from "./qvac/ocr.js";
import runTranslation from "./qvac/translate.js";
import runAudioAttestation from "./qvac/audio.js";
import runRAGCompliance from "./qvac/rag.js";
import mintToken from "./solana/mint.js";
import { fetchNPRPrice } from "./solana/pyth.js";
import { generateBlink } from "./solana/blinks.js";
import { initWallet } from "./wdk.js";

// ═══════════════════════════════════════════════════════════════════════════
// INITIALIZE TUI
// ═══════════════════════════════════════════════════════════════════════════

const tui = await createTUI();
const logL = tui.logLeft;
const logR = tui.logRight;
const logB = tui.logBottom;

logL("SetuX Edge v2.0 — God Mode Pipeline");
logL("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
logL("📄 Invoice:        ./test-docs/invoice.jpg");
logL("📄 Purchase Order: ./test-docs/purchase-order.jpg");
logL("📄 Bill of Lading: ./test-docs/bill-of-lading.jpg");
logL("🎤 Audio:          ./test-audio/attestation.wav");
logL("🌐 Network:        OFFLINE — zero data leaves this machine");
logL("");

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 1: OCR — Extract text from all trade documents
// ═══════════════════════════════════════════════════════════════════════════

const ocrResults = await runOCR(
  {
    invoice: "./test-docs/invoice.jpg",
    po: "./test-docs/purchase-order.jpg",
    bol: "./test-docs/bill-of-lading.jpg",
  },
  logL
);

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 2: TRANSLATION — Nepali to English
// ═══════════════════════════════════════════════════════════════════════════

const translated = await runTranslation(ocrResults, logL);

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 3: AUDIO ATTESTATION — Whisper transcription + speaker diarization
// ═══════════════════════════════════════════════════════════════════════════

const audioResult = await runAudioAttestation("./test-audio/attestation.wav", logL);

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 4: RAG COMPLIANCE + LLM VERIFICATION
// ═══════════════════════════════════════════════════════════════════════════

const { verification, compliance } = await runRAGCompliance(translated, logR);

// ── Display compliance matrix in right panel ────────────────────────────
logR("");
logR("━━━━ VERIFICATION RESULT ━━━━");
logR(JSON.stringify(verification, null, 2));
logR("");
logR("━━━━ COMPLIANCE RESULT ━━━━");
logR(JSON.stringify(compliance, null, 2));

// ── Gate check: abort if verification failed ────────────────────────────
if (!verification.match) {
  logR("✗ VERIFICATION FAILED — discrepancies found");
  logR(`  ${verification.discrepancies?.join("\n  ")}`);
  logB("Pipeline aborted — verification failed");
  tui.destroy();
  process.exit(1);
}

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 5: ATTESTATION HASH
// ═══════════════════════════════════════════════════════════════════════════

logB("── STAGE 5: Attestation Hash ──");

const attestation = {
  timestamp: new Date().toISOString(),
  pipeline_version: "setux-edge-v2.0-godmode",
  ocr_hash: crypto
    .createHash("sha256")
    .update(ocrResults.invoice + ocrResults.po + ocrResults.bol)
    .digest("hex"),
  audio_hash: crypto
    .createHash("sha256")
    .update(audioResult.text)
    .digest("hex"),
  verification_result: verification,
  compliance_result: compliance,
  audio_attestation: {
    transcript: audioResult.text,
    speaker: audioResult.speaker,
    confidence: audioResult.confidence,
  },
  qvac_models_used: [
    "ocr-onnx",
    "translation-nmtcpp",
    "transcription-whispercpp",
    "embed-llamacpp",
    "llm-llamacpp-llama-3.2-1b-q4",
  ],
};

const attestationHash = crypto
  .createHash("sha256")
  .update(JSON.stringify(attestation))
  .digest("hex");

logB(`✓ Attestation hash: ${attestationHash}`);
logB("Reconnecting to network — entering online phase...");
logB("");

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 6: PYTH ORACLE — NPR/USD exchange rate
// ═══════════════════════════════════════════════════════════════════════════

logB("── STAGE 6: Pyth Network Oracle ──");
const pythPrice = await fetchNPRPrice(logB);

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 7: WALLET INITIALIZATION (WDK or keypair.json)
// ═══════════════════════════════════════════════════════════════════════════

logB("");
let wallet;
try {
  wallet = await initWallet(logB);
} catch (walletErr) {
  logB(`✗ Wallet init failed: ${walletErr.message}`);
  logB("Cannot proceed without a wallet.");
  tui.destroy();
  process.exit(1);
}

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 8: SOLANA TOKEN-2022 MINT (All Extensions)
// ═══════════════════════════════════════════════════════════════════════════

logB("");
let mintResult;
try {
  mintResult = await mintToken(
    verification,
    compliance,
    audioResult,
    attestationHash,
    attestation.timestamp,
    wallet,
    pythPrice,
    logB
  );
} catch (mintErr) {
  logB(`✗ Minting failed: ${mintErr.message}`);
  logB(`⚠ Attestation hash preserved: ${attestationHash}`);
  logB("You can retry minting manually.");
  tui.destroy();
  process.exit(1);
}

// ═══════════════════════════════════════════════════════════════════════════
// STAGE 9: BLINK GENERATION — Solana Actions for Twitter
// ═══════════════════════════════════════════════════════════════════════════

logB("");
logB("── STAGE 9: Solana Blink Generation ──");

const blink = generateBlink(mintResult.mintAddress, verification);

logB(`[BLINK] ✓ Blink URL: ${blink.blinkUrl}`);
logB(`[BLINK] ✓ Explorer: ${blink.explorerUrl}`);
logB("");
logB("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
logB("  📋 TWEET (copy & paste):");
logB("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
for (const line of blink.twitterText.split("\n")) {
  logB(`  ${line}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// FINAL SUMMARY
// ═══════════════════════════════════════════════════════════════════════════

logB("");
logB("╔══════════════════════════════════════════════════════════╗");
logB("║                   PIPELINE COMPLETE ✓                    ║");
logB("╠══════════════════════════════════════════════════════════╣");
logB(`║  Exporter:    ${(verification.exporter_name || "").padEnd(40)}║`);
logB(`║  Buyer:       ${(verification.buyer_name || "").padEnd(40)}║`);
logB(`║  Amount:      $${(verification.invoice_amount_usd?.toLocaleString() || "17,000").padEnd(39)}║`);
logB(`║  Mint:        ${mintResult.mintAddress.padEnd(40)}║`);
logB(`║  Hash:        ${attestationHash.slice(0, 40)}║`);
logB(`║  Wallet:      ${(wallet.source).padEnd(40)}║`);
logB(`║  Pyth NPR/USD:${(String(pythPrice.rate)).padEnd(40)}║`);
logB("║  Extensions:  Meta │ Interest │ Delegate │ Hook         ║");
logB("║  QVAC Models: OCR │ Trans │ Whisper │ Embed │ LLM       ║");
logB("╚══════════════════════════════════════════════════════════╝");

// Keep TUI alive for review (press q or Ctrl+C to exit)
if (tui.screen) {
  logB("");
  logB("Press {bold}q{/bold} or {bold}Ctrl+C{/bold} to exit");
} else {
  // Console mode — exit cleanly
  process.exit(0);
}
