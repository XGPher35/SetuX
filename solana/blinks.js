/**
 * Solana Actions (Blinks) Generator
 * Generates a dial.to Blink URL so anyone can fund the invoice directly from Twitter.
 */

/**
 * Generates a Solana Blink URL for the minted invoice token.
 * @param {string} mintAddress - base58 mint address
 * @param {object} metadata - invoice metadata for the action
 * @returns {{ blinkUrl: string, actionUrl: string, twitterText: string }}
 */
export function generateBlink(mintAddress, metadata = {}) {
  const exporter = metadata.exporter_name || "Himalayan Weaves Pvt. Ltd.";
  const amount = metadata.invoice_amount_usd || 17000;
  const buyer = metadata.buyer_name || "American Carpet Imports LLC";

  // The Action API endpoint — in production this would be a hosted server.
  // For the hackathon demo, we construct the URL format that dial.to expects.
  const actionPayload = {
    type: "action",
    title: `Fund Invoice — ${exporter}`,
    icon: "https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png",
    description: [
      `🏔️ SetuX Edge — Verified Trade Invoice`,
      `Exporter: ${exporter}`,
      `Buyer: ${buyer}`,
      `Amount: $${amount.toLocaleString()} USD`,
      `Verified by QVAC AI (offline) — attestation on Solana`,
      `Token: ${mintAddress}`,
    ].join("\n"),
    label: `Fund $${amount.toLocaleString()}`,
    links: {
      actions: [
        {
          label: `Fund $${amount.toLocaleString()} USDC`,
          href: `/api/fund?mint=${mintAddress}&amount=${amount}`,
        },
        {
          label: "Fund Custom Amount",
          href: `/api/fund?mint=${mintAddress}&amount={amount}`,
          parameters: [
            {
              name: "amount",
              label: "Enter USDC amount",
              required: true,
            },
          ],
        },
      ],
    },
  };

  // For a real deployment, the action API would be hosted at a URL like:
  // https://setux-edge.vercel.app/api/actions/fund
  // For hackathon demo, we use a placeholder that shows the correct format
  const actionApiUrl = `https://setux-edge.app/api/actions/fund?mint=${mintAddress}`;
  const encodedUrl = encodeURIComponent(actionApiUrl);
  const blinkUrl = `https://dial.to/?action=solana-action%3A${encodedUrl}`;

  // Pre-formatted tweet text
  const twitterText = [
    `🏔️ Invoice verified & tokenized on @solana via SetuX Edge`,
    ``,
    `✅ $${amount.toLocaleString()} USD — ${exporter}`,
    `🔒 QVAC AI verified (fully offline)`,
    `⛓️ Token-2022 with 12% APY`,
    ``,
    `Fund this invoice directly:`,
    blinkUrl,
    ``,
    `#SetuX #Solana #RWA #PayFi #QVAC @Taboratether`,
  ].join("\n");

  return {
    blinkUrl,
    actionUrl: actionApiUrl,
    actionPayload,
    twitterText,
    explorerUrl: `https://explorer.solana.com/address/${mintAddress}?cluster=devnet`,
  };
}
