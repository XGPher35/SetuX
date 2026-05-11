// Smooth scroll for anchor links
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    e.preventDefault();
    document.querySelector(a.getAttribute('href'))?.scrollIntoView({ behavior:'smooth' });
  });
});

// Intersection Observer — fade-in on scroll
const obs = new IntersectionObserver(entries => {
  entries.forEach(e => { if(e.isIntersecting) e.target.classList.add('visible'); });
}, { threshold:0.1 });
document.querySelectorAll('.stage,.token-card,.tech-item,.compliance-card,.doc-viewer').forEach(el => obs.observe(el));

// ── Document Viewer ───────────────────────────────────────────────────
const docData = {
  invoice: {
    img: 'docs/doc1.jpeg',
    ocr: `हिमालयन वीभ्स प्रा. लि.
काठमाडौं, नेपाल
───────────────────────
बीजक सं.: INV-2024-0847
मिति: २०८१/०३/१५

खरिदकर्ता: American Carpet Imports LLC
          New York, NY 10001

विवरण: हातले बुनेको ऊनी गलैंचा
HS Code: 5701.10
परिमाण: 200 वर्ग मिटर
एकाइ मूल्य: $85.00/sqm
जम्मा: $17,000.00 USD

भुक्तानी: L/C Net 90 Days
बैंक: Nepal Rastra Bank
Swift: NRBINPKA`
  },
  po: {
    img: 'docs/doc2.jpeg',
    ocr: `PURCHASE ORDER
American Carpet Imports LLC
───────────────────────
PO Number: PO-2024-1192
Date: June 28, 2024

Vendor: Himalayan Weaves Pvt. Ltd.
        Kathmandu, Nepal

Item: Hand-knotted wool carpet
HS Code: 5701.10
Qty: 200 sqm
Unit Price: $85.00/sqm
Total: $17,000.00 USD

Payment: Irrevocable L/C, Net 90
Ship Via: Sea Freight (Kolkata → NYC)
Incoterms: FOB Kolkata`
  },
  bol: {
    img: 'docs/document3.png',
    ocr: `BILL OF LADING
───────────────────────
B/L No: KOLK-NYC-2024-08471
Vessel: MV Sagarmatha Express
Port of Loading: Kolkata, India
Port of Discharge: New York, USA

Shipper: Himalayan Weaves Pvt. Ltd.
         Kathmandu, Nepal
Consignee: American Carpet Imports LLC
           New York, NY 10001

Description: Hand-knotted wool carpets
             HS 5701.10
Packages: 40 bales
Gross Weight: 1,200 kg
Measurement: 8.5 CBM

Freight: PREPAID
Date of Issue: July 15, 2024
Place of Issue: Kolkata, India`
  }
};

function switchDoc(type) {
  document.querySelectorAll('.doc-tab').forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  document.getElementById('doc-img').src = docData[type].img;
  document.getElementById('doc-ocr').textContent = docData[type].ocr;
}

// ── KYC Enforcement Demo ──────────────────────────────────────────────
let kycStep = 0;

function advanceKYC() {
  kycStep++;
  const btn = document.getElementById('kyc-btn');
  const resetBtn = document.getElementById('kyc-reset');
  const hookNode = document.getElementById('hook-node');
  const arrow1 = document.getElementById('arrow-1');
  const arrow2 = document.getElementById('arrow-2');

  if (kycStep === 1) {
    // Step 1: Transfer blocked — shake effect
    const step1 = document.getElementById('kyc-step-1');
    step1.classList.add('active');
    step1.style.animation = 'shake .4s ease';
    setTimeout(() => step1.style.animation = '', 400);
    document.querySelectorAll('[data-reveal="1"]').forEach(el => {
      el.classList.remove('hidden');
      el.classList.add('reveal');
    });
    arrow1.classList.add('blocked');
    arrow1.textContent = '✗';
    arrow2.classList.add('blocked');
    arrow2.textContent = '✗';
    hookNode.style.boxShadow = '0 0 20px rgba(239,68,68,.3)';
    btn.textContent = '▶ Step 2: Complete KYC Verification';
  }

  else if (kycStep === 2) {
    // Step 2: Whitelist with scanning animation
    document.getElementById('kyc-step-1').classList.remove('active');
    document.getElementById('kyc-step-1').classList.add('done');
    const step2 = document.getElementById('kyc-step-2');
    step2.classList.remove('locked');
    step2.classList.add('active');
    btn.textContent = '⏳ Scanning KYC...';
    btn.disabled = true;
    btn.style.opacity = '.6';
    setTimeout(() => {
      document.querySelectorAll('[data-reveal="2"]').forEach(el => {
        el.classList.remove('hidden');
        el.classList.add('reveal');
      });
      hookNode.classList.add('pass');
      hookNode.style.boxShadow = '0 0 20px rgba(16,185,129,.3)';
      arrow1.classList.remove('blocked');
      arrow1.classList.add('allowed');
      arrow1.textContent = '→';
      btn.textContent = '▶ Step 3: Retry Purchase';
      btn.disabled = false;
      btn.style.opacity = '1';
    }, 1500);
  }

  else if (kycStep === 3) {
    // Step 3: Transfer succeeds
    document.getElementById('kyc-step-2').classList.remove('active');
    document.getElementById('kyc-step-2').classList.add('done');
    const step3 = document.getElementById('kyc-step-3');
    step3.classList.remove('locked');
    step3.classList.add('active', 'done');
    document.querySelectorAll('[data-reveal="3"]').forEach(el => {
      el.classList.remove('hidden');
      el.classList.add('reveal');
    });
    arrow2.classList.remove('blocked');
    arrow2.classList.add('allowed');
    arrow2.textContent = '✓';
    btn.classList.add('hidden');
    resetBtn.classList.remove('hidden');
  }
}

function resetKYC() {
  kycStep = 0;
  const btn = document.getElementById('kyc-btn');
  const resetBtn = document.getElementById('kyc-reset');
  btn.textContent = '▶ Step 1: Attempt Unauthorized Purchase';
  btn.classList.remove('hidden');
  resetBtn.classList.add('hidden');

  document.querySelectorAll('.kyc-step').forEach((el, i) => {
    el.classList.remove('active', 'done');
    el.style.animation = '';
    if (i > 0) el.classList.add('locked');
  });
  document.querySelectorAll('[data-reveal]').forEach(el => {
    el.classList.add('hidden');
    el.classList.remove('reveal');
  });

  const hookNode = document.getElementById('hook-node');
  hookNode.classList.remove('pass');
  hookNode.style.boxShadow = '';
  document.getElementById('arrow-1').className = 'flow-arrow';
  document.getElementById('arrow-1').textContent = '→';
  document.getElementById('arrow-2').className = 'flow-arrow';
  document.getElementById('arrow-2').textContent = '→';
}
