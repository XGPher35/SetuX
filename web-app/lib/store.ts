// Shared localStorage store for invoice state across Exporter/Investor views

export interface Invoice {
  id: string;
  exporter: string;
  buyer: string;
  amount: number;
  hsCode: string;
  apy: number;
  status: "pending" | "processing" | "verified" | "active" | "funded";
  date: string;
  mint?: string;
  fundTx?: string;
  fundedBy?: string;
}

const STORE_KEY = "setux-invoices";

// Pre-seeded invoices so the marketplace isn't empty
const SEED: Invoice[] = [
  { id: "INV-2024-0847", exporter: "Himalayan Weaves Pvt. Ltd.", buyer: "American Carpet Imports LLC", amount: 17000, hsCode: "5701.10", apy: 15.0, status: "active", date: "2024-07-15", mint: "3is61ysVCAB75tq2cLXnprYfJ8KF8135MrMccxopBzgM" },
  { id: "INV-2024-0722", exporter: "Mustang Wool Ltd.", buyer: "Tokyo Craft Imports Co.", amount: 12500, hsCode: "5101.11", apy: 13.5, status: "funded", date: "2024-06-01", fundTx: "4xKm9vPz...demo", fundedBy: "DemoWallet" },
  { id: "INV-2024-0689", exporter: "Annapurna Leather Pvt.", buyer: "Milan Fashion Group S.p.A.", amount: 9800, hsCode: "4104.41", apy: 14.2, status: "funded", date: "2024-05-20", fundTx: "7bNq2rWx...demo", fundedBy: "DemoWallet" },
];

export function getInvoices(): Invoice[] {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      localStorage.setItem(STORE_KEY, JSON.stringify(SEED));
      return SEED;
    }
    return JSON.parse(raw);
  } catch {
    return SEED;
  }
}

export function addInvoice(inv: Invoice): void {
  const all = getInvoices();
  all.unshift(inv);
  localStorage.setItem(STORE_KEY, JSON.stringify(all));
}

export function updateInvoice(id: string, updates: Partial<Invoice>): void {
  const all = getInvoices();
  const idx = all.findIndex(i => i.id === id);
  if (idx >= 0) {
    all[idx] = { ...all[idx], ...updates };
    localStorage.setItem(STORE_KEY, JSON.stringify(all));
  }
}

export function deleteInvoice(id: string): void {
  const all = getInvoices();
  const filtered = all.filter(i => i.id !== id);
  localStorage.setItem(STORE_KEY, JSON.stringify(filtered));
}

export function nextInvoiceId(): string {
  const all = getInvoices();
  const num = 900 + all.length;
  return `INV-2024-0${num}`;
}
