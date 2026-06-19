export async function renderQrCode(container, text) {
  if (!container || !text) return;
  container.innerHTML = '';

  if (typeof QRCode !== 'undefined') {
    try {
      new QRCode(container, {
        text,
        width: 180,
        height: 180,
        colorDark: '#1e1b4b',
        colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M,
      });
      return;
    } catch { /* fallback below */ }
  }

  container.innerHTML = `
    <div class="qr-fallback">
      <code class="qr-fallback__code">${text}</code>
      <button type="button" class="btn btn--secondary btn--sm" data-copy-ticket>Copy ID</button>
    </div>
  `;
  const btn = container.querySelector('[data-copy-ticket]');
  btn?.addEventListener('click', () => {
    navigator.clipboard?.writeText(text);
  });
}

export function loadQrLibrary() {
  if (typeof QRCode !== 'undefined') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}
