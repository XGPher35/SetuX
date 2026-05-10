/**
 * Quick debug script — runs OCR only and prints extracted text
 */
import { runOCR } from "./qvac/ocr.js";

const log = console.log;

const result = await runOCR({
  invoice: "./test-docs/doc1.jpeg",
  po: "./test-docs/doc2.jpeg",
  bol: "./test-docs/document3.png",
}, log);

console.log("\n\n═══ INVOICE OCR TEXT ═══");
console.log(result.invoice);
console.log("\n═══ PURCHASE ORDER OCR TEXT ═══");
console.log(result.po);
console.log("\n═══ BILL OF LADING OCR TEXT ═══");
console.log(result.bol);
