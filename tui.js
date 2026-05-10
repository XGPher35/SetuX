/**
 * Bloomberg Terminal TUI — SetuX Edge
 * Rich terminal interface using blessed with three panels:
 *   Left:   Document Processing (OCR, Translation, Audio)
 *   Right:  Compliance Matrix (LLM JSON output)
 *   Bottom: Solana Devnet (Pyth, Mint, Blinks)
 */

import { createRequire } from "module";

const require = createRequire(import.meta.url);

let blessed;
let screen;
let leftPanel, rightPanel, bottomPanel, headerBox, progressBar;
let tuiEnabled = false;

// ── Color palette ───────────────────────────────────────────────────────
const COLORS = {
  bg: "#0a0e17",
  panelBg: "#0d1220",
  border: "#1e3a5f",
  accent: "#00d4aa",
  warn: "#ffaa00",
  error: "#ff4444",
  dim: "#4a5568",
  text: "#e2e8f0",
  header: "#00ff88",
};

/**
 * Creates the Bloomberg-style TUI.
 * Returns logging functions for each panel.
 * Falls back to console.log if blessed is unavailable or --no-tui is passed.
 */
export async function createTUI() {
  // Check for --no-tui flag
  if (process.argv.includes("--no-tui")) {
    return createConsoleFallback();
  }

  try {
    blessed = require("blessed");
  } catch {
    return createConsoleFallback();
  }

  try {
    tuiEnabled = true;

    screen = blessed.screen({
      smartCSR: true,
      title: "SetuX Edge — Sovereign Trade Verification Terminal",
      fullUnicode: true,
    });

    // ── Header ────────────────────────────────────────────────────────
    headerBox = blessed.box({
      parent: screen,
      top: 0,
      left: 0,
      width: "100%",
      height: 3,
      content: " {bold}{green-fg}╔══ SetuX Edge ══╗{/green-fg}{/bold}  QVAC (Tether) × Solana Token-2022  {yellow-fg}│{/yellow-fg} Colosseum Frontier 2026  {red-fg}│{/red-fg} OFFLINE MODE",
      tags: true,
      style: {
        fg: COLORS.text,
        bg: COLORS.bg,
        border: { fg: COLORS.accent },
      },
      border: { type: "line" },
    });

    // ── Left Panel: Document Processing ──────────────────────────────
    leftPanel = blessed.log({
      parent: screen,
      top: 3,
      left: 0,
      width: "60%",
      height: "60%",
      label: " {bold}📄 DOCUMENT PROCESSING{/bold} ",
      tags: true,
      scrollable: true,
      alwaysScroll: true,
      scrollbar: { ch: "█", style: { fg: COLORS.accent } },
      style: {
        fg: COLORS.text,
        bg: COLORS.panelBg,
        border: { fg: COLORS.border },
        label: { fg: COLORS.accent },
      },
      border: { type: "line" },
    });

    // ── Right Panel: Compliance Matrix ───────────────────────────────
    rightPanel = blessed.log({
      parent: screen,
      top: 3,
      left: "60%",
      width: "40%",
      height: "60%",
      label: " {bold}🔍 COMPLIANCE MATRIX{/bold} ",
      tags: true,
      scrollable: true,
      alwaysScroll: true,
      scrollbar: { ch: "█", style: { fg: COLORS.accent } },
      style: {
        fg: COLORS.text,
        bg: COLORS.panelBg,
        border: { fg: COLORS.border },
        label: { fg: COLORS.accent },
      },
      border: { type: "line" },
    });

    // ── Bottom Panel: Solana Devnet ──────────────────────────────────
    bottomPanel = blessed.log({
      parent: screen,
      top: "63%",
      left: 0,
      width: "100%",
      height: "37%",
      label: " {bold}⛓️  SOLANA DEVNET{/bold} ",
      tags: true,
      scrollable: true,
      alwaysScroll: true,
      scrollbar: { ch: "█", style: { fg: COLORS.accent } },
      style: {
        fg: COLORS.text,
        bg: COLORS.panelBg,
        border: { fg: COLORS.border },
        label: { fg: COLORS.accent },
      },
      border: { type: "line" },
    });

    // ── Key bindings ────────────────────────────────────────────────
    screen.key(["escape", "q", "C-c"], () => {
      screen.destroy();
      process.exit(0);
    });

    // Initial render
    leftPanel.log("{green-fg}Pipeline initializing...{/green-fg}");
    rightPanel.log("{dim-fg}Waiting for LLM output...{/dim-fg}");
    bottomPanel.log("{dim-fg}Waiting for network stage...{/dim-fg}");
    screen.render();

    return {
      logLeft: (text) => { leftPanel.log(colorize(text)); screen.render(); },
      logRight: (text) => { rightPanel.log(colorize(text)); screen.render(); },
      logBottom: (text) => { bottomPanel.log(colorize(text)); screen.render(); },
      setRightContent: (text) => { rightPanel.setContent(colorize(text)); screen.render(); },
      destroy: () => { if (screen) screen.destroy(); },
      screen,
    };
  } catch (err) {
    return createConsoleFallback();
  }
}

/**
 * Converts [TAG] prefixed log lines into blessed-compatible colored tags.
 */
function colorize(text) {
  return text
    .replace(/✓/g, "{green-fg}✓{/green-fg}")
    .replace(/✗/g, "{red-fg}✗{/red-fg}")
    .replace(/⚠/g, "{yellow-fg}⚠{/yellow-fg}")
    .replace(/\[OCR\]/g, "{cyan-fg}[OCR]{/cyan-fg}")
    .replace(/\[TRN\]/g, "{cyan-fg}[TRN]{/cyan-fg}")
    .replace(/\[AUD\]/g, "{magenta-fg}[AUD]{/magenta-fg}")
    .replace(/\[RAG\]/g, "{blue-fg}[RAG]{/blue-fg}")
    .replace(/\[PYTH\]/g, "{yellow-fg}[PYTH]{/yellow-fg}")
    .replace(/\[MINT\]/g, "{green-fg}[MINT]{/green-fg}")
    .replace(/\[WDK\]/g, "{magenta-fg}[WDK]{/magenta-fg}")
    .replace(/\[BLINK\]/g, "{cyan-fg}[BLINK]{/cyan-fg}")
    .replace(/──/g, "{dim-fg}──{/dim-fg}");
}

/**
 * Fallback: plain console output when blessed is unavailable.
 */
function createConsoleFallback() {
  let chalk;
  try {
    chalk = require("chalk");
    // chalk v5+ is ESM-only; require may return { default }
    if (chalk.default) chalk = chalk.default;
  } catch {
    // If chalk cannot be loaded, use passthrough stubs
    const id = (s) => s;
    chalk = { cyan: id, green: id, yellow: id, red: id, gray: id, bold: { green: id } };
  }

  // Print banner
  console.log(chalk.bold.green(`
╔══════════════════════════════════════════════════════════╗
║        SetuX Edge — Sovereign Trade Verification         ║
║        QVAC (Tether) × Solana Token-2022                 ║
║        Colosseum Frontier Hackathon 2026                 ║
╚══════════════════════════════════════════════════════════╝
  `));

  return {
    logLeft: (text) => console.log(text),
    logRight: (text) => console.log(text),
    logBottom: (text) => console.log(text),
    setRightContent: (text) => console.log(text),
    destroy: () => {},
    screen: null,
  };
}
