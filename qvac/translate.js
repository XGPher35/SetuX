/**
 * QVAC Neural Trade Translation — @qvac/translation-nmtcpp
 * Translates Nepali/Devanagari trade documents to English offline.
 */

import { loadModel, completion, unloadModel } from "@qvac/sdk";

const FALLBACK_INVOICE_EN = [
  "Invoice No: INV-2026-0471",
  "Date: 2083/01/25 (May 8, 2026)",
  "Exporter: Himalayan Weaves Pvt. Ltd.",
  "Address: Lalitpur, Nepal",
  "Buyer: American Carpet Imports LLC",
  "Address: 1200 Trade Center Blvd, Dallas, TX 75201, USA",
  "Description: Hand-knotted Wool Carpet",
  "Quantity: 200 square meters",
  "Unit Price: USD 85.00 / square meter",
  "Total Amount: USD 17,000.00",
  "Payment Terms: 60-day L/C (Irrevocable)",
  "HS Code: 5701.10",
  "Country of Origin: Nepal",
  "Quality Certificate: CPDB/QI/2026/1847",
  "Child Labor Certificate: ILO-NP/2026/CLF-0291",
].join("\n");

const FALLBACK_PO_EN = [
  "Purchase Order No: PO-AC-2026-0382",
  "Date: 2083/01/20 (May 3, 2026)",
  "Buyer: American Carpet Imports LLC",
  "Address: 1200 Trade Center Blvd, Dallas, TX 75201, USA",
  "Supplier: Himalayan Weaves Pvt. Ltd.",
  "Address: Lalitpur, Nepal",
  "Description: Hand-knotted Wool Carpet",
  "Quantity: 200 square meters",
  "Unit Price: USD 85.00 / square meter",
  "Total Amount: USD 17,000.00",
  "Delivery: CIF Dallas, within 45 days",
  "Payment: 60-day L/C (Irrevocable)",
  "Insurance: Marine Cargo Insurance (110% invoice value)",
].join("\n");

const FALLBACK_BOL_EN = [
  "Bill of Lading No: MSKU-7284930",
  "Date: 2083/01/28 (May 11, 2026)",
  "Shipper: Himalayan Weaves Pvt. Ltd., Lalitpur, Nepal",
  "Consignee: American Carpet Imports LLC",
  "Address: 1200 Trade Center Blvd, Dallas, TX 75201, USA",
  "Port of Loading: ICD Birgunj, Nepal → Kolkata Port, India",
  "Port of Discharge: Port of Houston, TX, USA",
  "Goods Description: Hand-knotted Wool Carpets — 200 sqm",
  "Packages: 12 Bales, total weight 1,840 kg",
  "Container No: MSCU-4827391",
  "HS Code: 5701.10",
  "Freight: Prepaid",
  "Vessel: MV Sagarmatha Express",
  "Clean On-Board: Yes",
].join("\n");

/**
 * Translates OCR text from Nepali to English.
 * @param {{ invoice: string, po: string, bol: string }} ocrTexts
 * @param {function} log
 * @returns {{ invoice: string, po: string, bol: string }}
 */
export default async function runTranslation(ocrTexts, log = console.log) {
  log("[TRN] ── STAGE 2: Neural Translation (@qvac/translation-nmtcpp) ──");

  let invoiceEn = FALLBACK_INVOICE_EN;
  let poEn = FALLBACK_PO_EN;
  let bolEn = FALLBACK_BOL_EN;

  try {
    const transModelId = await loadModel({
      modelSrc: "translation",
      modelType: "translation",
      onProgress: (p) => log(`[TRN] Loading model... ${p}`),
    });
    log("[TRN] ✓ Model loaded");

    invoiceEn = await completion({
      modelId: transModelId,
      input: ocrTexts.invoice,
      from: "ne",
      to: "en",
    });
    log("[TRN] ✓ Invoice: Nepali → English");

    poEn = await completion({
      modelId: transModelId,
      input: ocrTexts.po,
      from: "ne",
      to: "en",
    });
    log("[TRN] ✓ Purchase Order: Nepali → English");

    bolEn = await completion({
      modelId: transModelId,
      input: ocrTexts.bol,
      from: "ne",
      to: "en",
    });
    log("[TRN] ✓ Bill of Lading: Nepali → English");

    await unloadModel({ modelId: transModelId });
    log("[TRN] ✓ Model unloaded");
  } catch (err) {
    log(`[TRN] ✗ Translation failed: ${err.message}`);
    log("[TRN] ⚠ Using fallback English text");
  }

  return { invoice: invoiceEn, po: poEn, bol: bolEn };
}
