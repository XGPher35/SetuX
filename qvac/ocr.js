/**
 * QVAC Multi-Document OCR — @qvac/ocr-onnx
 * Extracts text from scanned Invoices, Purchase Orders, and Bills of Lading.
 * Falls back to hardcoded Nepali trade document text on failure.
 */

import {
  loadModel,
  ocr,
  unloadModel,
  OCR_CRAFT_DETECTOR,
  OCR_DEVANAGARI_RECOGNIZER,
} from "@qvac/sdk";
import { readFileSync, existsSync } from "fs";

const FALLBACK_INVOICE = [
  "बीजक नं: INV-2026-0471",
  "मिति: २०८३/०१/२५ (May 8, 2026)",
  "निर्यातकर्ता: हिमालयन वीव्स प्रा. लि.",
  "ठेगाना: ललितपुर, नेपाल",
  "खरीदकर्ता: American Carpet Imports LLC",
  "ठेगाना: 1200 Trade Center Blvd, Dallas, TX 75201, USA",
  "विवरण: हातेबुनेको ऊनी गलैंचा (Hand-knotted Wool Carpet)",
  "परिमाण: 200 वर्ग मिटर",
  "एकाइ मूल्य: USD 85.00 / वर्ग मिटर",
  "कुल रकम: रू 2,261,000 NPR",
  "भुक्तानी सर्त: 60 दिन L/C (Irrevocable)",
  "HS कोड: 5701.10",
  "उत्पत्ति देश: नेपाल",
  "गुणस्तर प्रमाणपत्र: CPDB/QI/2026/1847",
  "बाल श्रम प्रमाणपत्र: ILO-NP/2026/CLF-0291",
].join("\n");

const FALLBACK_PO = [
  "खरिद आदेश नं: PO-AC-2026-0382",
  "मिति: २०८३/०१/२० (May 3, 2026)",
  "खरीदकर्ता: American Carpet Imports LLC",
  "ठेगाना: 1200 Trade Center Blvd, Dallas, TX 75201, USA",
  "आपूर्तिकर्ता: हिमालयन वीव्स प्रा. लि.",
  "ठेगाना: ललितपुर, नेपाल",
  "विवरण: हातेबुनेको ऊनी गलैंचा",
  "परिमाण: 200 वर्ग मिटर",
  "एकाइ मूल्य: USD 85.00 / वर्ग मिटर",
  "कुल रकम: USD 17,000.00",
  "डेलिभरी: CIF Dallas, 45 दिन भित्र",
  "भुक्तानी: 60 दिन L/C (Irrevocable)",
  "बीमा: Marine Cargo Insurance (110% invoice value)",
].join("\n");

const FALLBACK_BOL = [
  "बिल अफ लेडिङ नं: MSKU-7284930",
  "मिति: २०८३/०१/२८ (May 11, 2026)",
  "प्रेषक (Shipper): हिमालयन वीव्स प्रा. लि., ललितपुर, नेपाल",
  "प्राप्तकर्ता (Consignee): American Carpet Imports LLC",
  "ठेगाना: 1200 Trade Center Blvd, Dallas, TX 75201, USA",
  "लोडिंग पोर्ट: ICD Birgunj, Nepal → Kolkata Port, India",
  "डिस्चार्ज पोर्ट: Port of Houston, TX, USA",
  "सामान विवरण: Hand-knotted Wool Carpets — 200 sqm",
  "प्याकेज: 12 बेल (Bales), कुल तौल 1,840 kg",
  "कन्टेनर नं: MSCU-4827391",
  "HS कोड: 5701.10",
  "फ्रेट: Prepaid",
  "जहाज: MV Sagarmatha Express",
  "Clean On-Board: हो (Yes)",
].join("\n");

/**
 * Runs OCR on all available trade documents.
 * @param {object} paths - { invoice, po, bol } file paths
 * @param {function} log - callback for TUI logging
 * @returns {{ invoice: string, po: string, bol: string }}
 */
export default async function runOCR(paths, log = console.log) {
  log("[OCR] ── STAGE 1: Multi-Document OCR (@qvac/ocr-onnx) ──");

  let invoiceText = FALLBACK_INVOICE;
  let poText = FALLBACK_PO;
  let bolText = FALLBACK_BOL;

  try {
    // Load detector + Devanagari recognizer using proper model descriptors
    let lastDetPct = -1;
    const detectorModelId = await loadModel({
      modelSrc: OCR_CRAFT_DETECTOR,
      onProgress: (p) => {
        const pct = typeof p === "object" ? Math.round((p.progress || 0) * 100) : 0;
        if (pct > lastDetPct + 9 || pct === 100) { lastDetPct = pct; log(`[OCR] Loading detector... ${pct}%`); }
      },
    });
    let lastRecPct = -1;
    const recognizerModelId = await loadModel({
      modelSrc: OCR_DEVANAGARI_RECOGNIZER,
      onProgress: (p) => {
        const pct = typeof p === "object" ? Math.round((p.progress || 0) * 100) : 0;
        if (pct > lastRecPct + 9 || pct === 100) { lastRecPct = pct; log(`[OCR] Loading recognizer... ${pct}%`); }
      },
    });
    log("[OCR] ✓ OCR models loaded (detector + Devanagari recognizer)");

    // Invoice
    if (existsSync(paths.invoice)) {
      const { blocks } = ocr({
        modelId: recognizerModelId,
        image: paths.invoice,
      });
      const blks = await blocks;
      invoiceText = blks.map((b) => b.text).join("\n");
      log(`[OCR] ✓ Invoice extracted (${invoiceText.length} chars)`);
    } else {
      log("[OCR] ⚠ invoice not found — using fallback");
    }

    // Purchase Order
    if (existsSync(paths.po)) {
      const { blocks } = ocr({
        modelId: recognizerModelId,
        image: paths.po,
      });
      const blks = await blocks;
      poText = blks.map((b) => b.text).join("\n");
      log(`[OCR] ✓ Purchase order extracted (${poText.length} chars)`);
    } else {
      log("[OCR] ⚠ purchase-order not found — using fallback");
    }

    // Bill of Lading
    if (existsSync(paths.bol)) {
      const { blocks } = ocr({
        modelId: recognizerModelId,
        image: paths.bol,
      });
      const blks = await blocks;
      bolText = blks.map((b) => b.text).join("\n");
      log(`[OCR] ✓ Bill of lading extracted (${bolText.length} chars)`);
    } else {
      log("[OCR] ⚠ bill-of-lading not found — using fallback");
    }

    await unloadModel({ modelId: detectorModelId });
    await unloadModel({ modelId: recognizerModelId });
    log("[OCR] ✓ Models unloaded");
  } catch (err) {
    log(`[OCR] ✗ OCR failed: ${err.message}`);
    log("[OCR] ⚠ Using fallback Nepali text for all documents");
  }

  return { invoice: invoiceText, po: poText, bol: bolText };
}
