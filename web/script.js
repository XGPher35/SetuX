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
document.querySelectorAll('.stage,.token-card,.tech-item').forEach(el => obs.observe(el));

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
    // Step 1: Transfer blocked
    const step1 = document.getElementById('kyc-step-1');
    step1.classList.add('active');
    document.querySelectorAll('[data-reveal="1"]').forEach(el => {
      el.classList.remove('hidden');
      el.classList.add('reveal');
    });
    arrow1.classList.add('blocked');
    arrow1.textContent = '✗';
    arrow2.classList.add('blocked');
    arrow2.textContent = '✗';
    hookNode.style.boxShadow = '0 0 20px rgba(239,68,68,.3)';
    btn.textContent = '▶ Step 2: Add to Whitelist';
  }

  else if (kycStep === 2) {
    // Step 2: Whitelist
    document.getElementById('kyc-step-1').classList.remove('active');
    document.getElementById('kyc-step-1').classList.add('done');
    const step2 = document.getElementById('kyc-step-2');
    step2.classList.remove('locked');
    step2.classList.add('active');
    document.querySelectorAll('[data-reveal="2"]').forEach(el => {
      el.classList.remove('hidden');
      el.classList.add('reveal');
    });
    hookNode.classList.add('pass');
    hookNode.style.boxShadow = '0 0 20px rgba(16,185,129,.3)';
    arrow1.classList.remove('blocked');
    arrow1.classList.add('allowed');
    arrow1.textContent = '→';
    btn.textContent = '▶ Step 3: Retry Transfer';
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
  btn.textContent = '▶ Step 1: Attempt Transfer';
  btn.classList.remove('hidden');
  resetBtn.classList.add('hidden');

  document.querySelectorAll('.kyc-step').forEach((el, i) => {
    el.classList.remove('active', 'done');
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
