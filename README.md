# SetuX Edge — Sovereign Trade Document Verification Engine (God Mode)

> **Hackathon:** Colosseum Frontier ([colosseum.com/frontier](https://colosseum.com/frontier)) — Deadline: May 11, 2026
> **Side Track:** Tether QVAC $10k Prize ([superteam.fun/earn/hackathon/frontier](https://superteam.fun/earn/hackathon/frontier))

---

## What is SetuX Edge

SetuX Edge is a sovereign trade document verification engine built for emerging market exporters. It uses **five** Tether QVAC AI models — OCR, neural machine translation, Whisper audio transcription, vector embeddings, and local LLM inference — running entirely on the exporter's machine with **zero data leaving the device**. When verification passes, the cryptographic proof is minted as a **Token-2022** asset on Solana with four advanced extensions: MetadataPointer, InterestBearing (12% APY), PermanentDelegate, and TransferHook (on-chain KYC). A **Solana Blink** is generated instantly for Twitter-native invoice funding. Trade secrets never touch a centralized cloud API.

---

## The Problem

Nepali exporters of hand-knotted carpets, pashminas, and handicrafts ship goods to buyers in the US and UK, then wait 60–90 days to get paid under standard letter-of-credit terms. Existing Solana PayFi protocols like Huma and Credix can finance these invoices — but cannot verify the underlying trade documents without requiring exporters to upload sensitive business data to centralized cloud APIs. This creates a trust gap: the exporter must expose their entire buyer list, margins, and supply chain just to prove an invoice is legitimate. **SetuX Edge is the missing verification layer.**

---

## Pipeline

```
[Invoice scan  ]
[PO scan       ] → QVAC OCR → QVAC Translate → QVAC Whisper → QVAC RAG → SHA-256 → Pyth Oracle → Token-2022 → Blink
[Bill of Lading]      ↑             ↑               ↑            ↑
                  (offline)     (offline)        (offline)    (offline)
                          Zero data leaves the device until mint
```

| Stage | Model / Service | Purpose |
|-------|----------------|---------|
| 1 — OCR | `@qvac/ocr-onnx` | Extract text from 3 scanned trade documents |
| 2 — Translate | `@qvac/translation-nmtcpp` | Translate Nepali/Devanagari to English offline |
| 3 — Audio | `@qvac/transcription-whispercpp` | Transcribe exporter's voice attestation |
| 3b — Diarize | `@qvac/transcription-parakeet` | Verify speaker identity |
| 4 — RAG | `@qvac/embed-llamacpp` + `@qvac/llm-llamacpp` | Embed compliance docs, retrieve relevant law, verify invoice |
| 5 — Hash | Node.js `crypto` | SHA-256 attestation of full verification payload |
| 6 — Oracle | Pyth Network (Hermes) | Real-time NPR/USD exchange rate |
| 7 — Wallet | Tether WDK / keypair.json | Secure key management |
| 8 — Mint | Token-2022 (4 extensions) | On-chain token with full trade metadata |
| 9 — Blink | Solana Actions | dial.to URL for Twitter-native invoice funding |

---

## QVAC Models Used (5 of 7 QVAC Capabilities)

- **`@qvac/ocr-onnx`** — Extracts text from scanned invoices, purchase orders, and bills of lading. ONNX Runtime, fully offline.
- **`@qvac/translation-nmtcpp`** — Neural machine translation (Nepali → English) for customs documents. CTranslate2, fully offline.
- **`@qvac/transcription-whispercpp`** — Whisper-based audio transcription of the exporter's verbal authorization. Fully offline.
- **`@qvac/embed-llamacpp`** — Creates vector embeddings of chunked Nepal trade law documents for RAG retrieval. llama.cpp, fully offline.
- **`@qvac/llm-llamacpp` (Llama 3.2 1B Q4_0)** — Runs RAG compliance check against Nepal export regulations AND cross-references invoice vs PO vs Bill of Lading. Fully offline.

---

## Token-2022 Extensions (4 of 4)

| Extension | Purpose |
|-----------|---------|
| **MetadataPointer** | Stores attestation hash, trade metadata, compliance status, audio transcript on-chain |
| **InterestBearing** | 12% APY encoded at protocol level — token value ticks up as 90-day invoice matures |
| **PermanentDelegate** | Resolution DAO can seize/burn token if off-chain buyer defaults |
| **TransferHook** | On-chain KYC — every transfer checked against whitelist of verified PayFi lenders |

---

## Transfer Hook Program (Anchor)

The `programs/transfer-hook/` directory contains a Solana program that enforces KYC whitelist compliance on every token transfer:

- `initialize_whitelist` — Creates a whitelist PDA for a mint
- `add_to_whitelist` / `remove_from_whitelist` — Manage approved wallets
- `transfer_hook` — Called by Token-2022 on every transfer; reverts if recipient not whitelisted

```bash
cd programs/transfer-hook
anchor build
anchor deploy --provider.cluster devnet
```

---

## Tether WDK Integration

Instead of insecurely reading `keypair.json`, the CLI attempts to use **Tether WDK** (`@tetherto/wdk` + `@tetherto/wdk-wallet-solana`) for secure, non-custodial key management:

- Provisions a local wallet from a BIP-39 seed phrase
- Falls back gracefully to `keypair.json` if WDK is unavailable
- Set `SETUX_SEED_PHRASE` env var to persist the WDK wallet

---

## Pyth Network Oracle

Queries the **Pyth Hermes API** for the real-time NPR/USD exchange rate before minting. If the invoice is denominated in NPR, the correct USD equivalent is computed on-chain.

- Feed: `FX.USD/NPR` (Pyth stable feed)
- Fallback: `0.00745 USD/NPR` (~134.23 NPR per USD)

---

## Solana Blinks

The moment the token is minted, a `dial.to` Blink URL is generated. Paste it into Twitter and any user can instantly fund the invoice with USDC from their feed:

```
https://dial.to/?action=solana-action%3Ahttps%3A%2F%2Fsetux-edge.app%2Fapi%2Factions%2Ffund%3Fmint%3D<MINT_ADDRESS>
```

---

## Bloomberg Terminal TUI

The pipeline runs inside a rich Terminal User Interface built with `blessed`:

- **Left panel**: Real-time OCR extraction, translation, and audio transcription
- **Right panel**: LLM compliance matrix (JSON output streamed live)
- **Bottom panel**: Solana devnet transactions, Pyth oracle, Blink URLs

Run with `--no-tui` flag for plain console output.

---

## Project Structure

```
setux-edge/
├── pipeline.js              ← Main orchestrator (9 stages)
├── tui.js                   ← Bloomberg Terminal TUI (blessed)
├── wdk.js                   ← Tether WDK wallet integration
├── qvac/
│   ├── ocr.js               ← Multi-document OCR (3 documents)
│   ├── translate.js          ← Nepali → English translation
│   ├── audio.js              ← Whisper transcription + Parakeet diarization
│   └── rag.js                ← RAG compliance (embed + retrieve + LLM)
├── solana/
│   ├── mint.js               ← Token-2022 with ALL 4 extensions
│   ├── pyth.js               ← Pyth Hermes NPR/USD oracle
│   └── blinks.js             ← Solana Actions / dial.to Blink generator
├── programs/
│   └── transfer-hook/        ← Anchor program for KYC transfer hook
│       ├── src/lib.rs
│       ├── Cargo.toml
│       └── Anchor.toml
├── compliance/
│   └── nepal-export-law.txt  ← 10-section trade law reference for RAG
├── test-docs/
│   ├── invoice.jpg           ← (place manually)
│   ├── purchase-order.jpg    ← (place manually)
│   └── bill-of-lading.jpg   ← (place manually)
├── test-audio/
│   └── attestation.wav       ← (place manually)
├── keypair.json              ← Solana keypair (or use WDK)
├── package.json
└── README.md
```

---

## Setup

```bash
# Requirements: Node.js >= v22.17
npm install

# Option A: Tether WDK wallet (recommended)
export SETUX_SEED_PHRASE="your 24 word seed phrase here"

# Option B: Solana keypair (fallback)
solana-keygen new --outfile keypair.json
solana airdrop 2 $(solana-keygen pubkey keypair.json) --url devnet

# Place your scanned documents
cp invoice.jpg test-docs/
cp purchase-order.jpg test-docs/
cp bill-of-lading.jpg test-docs/

# Place audio attestation (optional)
cp attestation.wav test-audio/

# Run with Bloomberg TUI
node pipeline.js

# Run with plain console output
node pipeline.js --no-tui
```

---

## Demo Video Script (3 minutes)

| Time | Segment | Content |
|------|---------|---------|
| 0:00–0:30 | **The Problem** | Privacy in RWA. Exporters can't tokenize without exposing trade secrets. |
| 0:30–1:30 | **The Magic** | Terminal TUI running OCR, Audio, RAG offline. "Wi-Fi is OFF." |
| 1:30–2:30 | **The Crypto** | Wi-Fi ON. Token-2022 mints with Interest Bearing + Transfer Hooks. Legal defensibility. |
| 2:30–3:00 | **The Drop** | Copy Blink URL → paste into Twitter → "Fund Invoice" button appears. |

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js >= v22.17 (ES modules) |
| AI (5 models) | Tether QVAC SDK (`@qvac/sdk`) |
| Wallet | Tether WDK (`@tetherto/wdk`) |
| Blockchain | Solana devnet (Token-2022, 4 extensions) |
| Oracle | Pyth Network (Hermes API) |
| Distribution | Solana Actions / Blinks (dial.to) |
| KYC Enforcement | Anchor Transfer Hook program |
| TUI | blessed (Bloomberg Terminal style) |

---

## Colosseum Frontier Submission

- **Submitted to:** Colosseum Frontier Hackathon ([colosseum.com/frontier](https://colosseum.com/frontier))
- **Tether QVAC side track:** [superteam.fun/earn/hackathon/frontier](https://superteam.fun/earn/hackathon/frontier)
- **QVAC integration:** 5 of 7 QVAC capabilities — OCR + Translation + Transcription + Embeddings + LLM — all offline
- **Solana integration:** Token-2022 (4 extensions) + Transfer Hook (Anchor) + Blinks + Pyth Oracle
- **Tether WDK:** Secure non-custodial wallet at the edge

---

## License

Built for the Colosseum Frontier Hackathon 2026.
