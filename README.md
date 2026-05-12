# SetuX — Sovereign Trade Document Verification Engine

> **Hackathon:** Colosseum Frontier ([colosseum.com/frontier](https://colosseum.com/frontier)) — Deadline: May 11, 2026
> **Side Track:** Tether QVAC $10k Prize ([superteam.fun/earn/hackathon/frontier](https://superteam.fun/earn/hackathon/frontier))

---

## What is SetuX

SetuX is a sovereign trade document verification engine built for emerging market exporters. It uses **four** Tether QVAC AI models — OCR, neural machine translation, vector embeddings, and local LLM inference — running entirely on the exporter's machine with **zero data leaving the device**. When verification passes, the cryptographic proof is minted as a **Token-2022** asset on Solana with four advanced extensions: MetadataPointer, InterestBearing (15% APY (1500 bps)), PermanentDelegate, and TransferHook (on-chain KYC). SetuX generates a Solana Blink — a shareable link that turns into a fund button directly inside Twitter. For this demo, we're showing the full institutional dashboard instead, where judges can see the complete investor marketplace, KYC status, and execute a real devnet transaction right here. Trade secrets never touch a centralized cloud API.

---

## The Problem

Nepali exporters of hand-knotted carpets, pashminas, and handicrafts ship goods to buyers in the US and UK, then wait 60–90 days to get paid under standard letter-of-credit terms. Existing Solana PayFi protocols like Huma and Credix can finance these invoices — but cannot verify the underlying trade documents without requiring exporters to upload sensitive business data to centralized cloud APIs. This creates a trust gap: the exporter must expose their entire buyer list, margins, and supply chain just to prove an invoice is legitimate. **SetuX is the missing verification layer.**

---

## Pipeline

```text
[Invoice scan  ]
[PO scan       ] → QVAC OCR → QVAC Translate → QVAC RAG → SHA-256 → Pyth Oracle → Token-2022 → Dashboard
[Bill of Lading]      ↑             ↑               ↑            ↑
                  (offline)     (offline)        (offline)    (offline)
                          Zero data leaves the device until mint
```

| Stage | Model / Service | Purpose |
|-------|----------------|---------|
| 1 — OCR | `@qvac/ocr-onnx` | Extract text from 3 scanned trade documents |
| 2 — Translate | `@qvac/translation-nmtcpp` | Translate Nepali/Devanagari to English offline |
| 3 — RAG | `@qvac/embed-llamacpp` + `@qvac/llm-llamacpp` | Embed compliance docs, retrieve relevant law, verify invoice |
| 4 — Hash | Node.js `crypto` | SHA-256 attestation of full verification payload |
| 5 — Oracle | Pyth Network (Hermes) | Real-time NPR/USD exchange rate |
| 6 — Wallet | Tether WDK / keypair.json | Secure key management |
| 7 — Mint | Token-2022 (4 extensions) | On-chain token with full trade metadata |
| 8 — Dashboard | Next.js | Institutional marketplace for real devnet execution |

## 🛡️ Trust Assumptions & The Oracle Problem (V1 vs V2)

SetuX V1 solves the **Privacy Problem** — trade documents verified locally via QVAC, zero data leaves the device. However, client-side AI introduces the **Oracle Problem**: what stops a malicious exporter from feeding the AI a photoshopped invoice?

**V1 Mitigation (On-Chain Recourse)**
We leverage the PermanentDelegate Token-2022 extension. If an invoice is proven fraudulent off-chain, the SetuX Resolution DAO can unilaterally seize, freeze, or burn the token — mirroring real-world legal repo actions. The TransferHook ensures assets only flow to KYC'd institutional LPs capable of off-chain legal enforcement. This is the same compliance architecture BlackRock uses for their BUIDL fund.

**V2 Roadmap (Cryptographic Authenticity)**
- zk-TLS via Reclaim Protocol — proves documents came directly from Nepal Customs ASYCUDA government portal
- Hardware TEE attestation — proves QVAC inference was not tampered with
- Switchboard custom oracle — NPR/USD feed on-chain
- Licensed PSP offramp — direct USDC → NPR bank transfer

---

## QVAC Models Used (4 of 7 QVAC Capabilities)

- **`@qvac/ocr-onnx`** — Extracts text from scanned invoices, purchase orders, and bills of lading. ONNX Runtime, fully offline.
- **`@qvac/translation-nmtcpp`** — Neural machine translation (Nepali → English) for customs documents. CTranslate2, fully offline.
- **`@qvac/embed-llamacpp`** — Creates vector embeddings of chunked Nepal trade law documents for RAG retrieval. llama.cpp, fully offline.
- **`@qvac/llm-llamacpp` (Llama 3.2 1B Q4_0)** — Runs RAG compliance check against Nepal export regulations AND cross-references invoice vs PO vs Bill of Lading. Fully offline.

---

## Token-2022 Extensions (4 of 4)

| Extension | Purpose |
|-----------|---------|
| **MetadataPointer** | Stores attestation hash, trade metadata, compliance status on-chain |
| **InterestBearing** | 15% APY encoded at protocol level — token value ticks up as 90-day invoice matures |
| **PermanentDelegate** | Resolution DAO can seize/burn token if off-chain buyer defaults |
| **TransferHook** | On-chain KYC — every transfer checked against whitelist of verified PayFi lenders |

## 💰 Business Model

| | |
|---|---|
| Invoice value | $17,000 USD |
| Exporter receives | $14,450 (85% advance, instant) |
| SetuX protocol spread | $2,550 (15%) |
| LP earns | 15% APY over 90-day term |
| Nepal bank alternative | 9–14% annual, requires collateral, 2-3 weeks |

SetuX charges a premium over bank rates because:
- Zero collateral required
- Instant disbursement (90 seconds vs 3 weeks)
- Serves exporters banks already rejected

At $1M financed invoice volume: ~$150,000 protocol revenue.
Nepal export market: $3.6B — 1% market share = $36M annual invoice volume.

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

SetuX generates a Solana Blink — a shareable link that turns into a fund button directly inside Twitter. For this demo, we're showing the full institutional dashboard instead, where judges can see the complete investor marketplace, KYC status, and execute a real devnet transaction right here.

---

## Institutional Dashboard

The pipeline runs alongside a rich Dual-Sided Web Interface built with Next.js & Tailwind:

- **Exporter Panel**: Originate tokenized trade receivables through a secure AI compliance pipeline
- **Investor Panel**: Browse liquidity marketplace, pass KYC checks, and fund invoices directly on Devnet

---

## Project Structure

```text
setux/
├── web-app/                 ← Next.js Dual-Sided Institutional Dashboard
├── web/                     ← Static Marketing Landing Page
├── qvac/
│   ├── ocr.js               ← Multi-document OCR (3 documents)
│   ├── translate.js          ← Nepali → English translation
│   └── rag.js                ← RAG compliance (embed + retrieve + LLM)
├── solana/
│   ├── mint.js               ← Token-2022 with ALL 4 extensions
│   └── pyth.js               ← Pyth Hermes NPR/USD oracle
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

# Run the web dashboard
cd web-app
npm run dev
```

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Runtime | Node.js >= v22.17 (ES modules) |
| UI Dashboard | Next.js, Tailwind CSS, React |
| AI (4 models) | Tether QVAC SDK (`@qvac/sdk`) |
| Wallet | Tether WDK (`@tetherto/wdk`) |
| Blockchain | Solana devnet (Token-2022, 4 extensions) |
| Oracle | Pyth Network (Hermes API) |
| Distribution | Solana Actions / Blinks (dial.to) |
| KYC Enforcement | Anchor Transfer Hook program |

---

## Colosseum Frontier Submission

- **Submitted to:** Colosseum Frontier Hackathon ([colosseum.com/frontier](https://colosseum.com/frontier))
- **Tether QVAC side track:** [superteam.fun/earn/hackathon/frontier](https://superteam.fun/earn/hackathon/frontier)
- **QVAC integration:** 4 of 7 QVAC capabilities — OCR + Translation + Embeddings + LLM — all offline
- **Solana integration:** Token-2022 (4 extensions) + Transfer Hook (Anchor) + Blinks + Pyth Oracle
- **Tether WDK:** Secure non-custodial wallet at the edge

---

## ❓ Why Not a Hundi?

SetuX is the opposite of informal hawala/hundi networks:

- Hundi: no record, hidden, illegal, zero compliance
- SetuX: every transaction on public Solana Explorer, Foreign Exchange Regulation Act 2019 checked on every invoice, NRB repatriation deadline enforced (180 days), KYC required for every wallet

IRD or NRB audit? Hand them the Explorer link. Everything is on-chain and publicly verifiable.

---

## License

Built for the Colosseum Frontier Hackathon 2026.
