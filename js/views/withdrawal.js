import { navigate } from '../router.js';
import { getCurrentUser, getDeviceId, setCurrentUser } from '../auth.js';
import { showToast, showAlert } from '../modal.js';
import { money } from '../format.js';
import { WITHDRAWAL_CLOSE_DATE, withdrawalWindowState } from '../withdrawal-window.js';

let countdownInterval;

export function renderWithdrawal() {
  const user = getCurrentUser();
  const el = document.getElementById('viewContainer');
  const windowState = withdrawalWindowState();
  const isOpen = windowState === 'open';
  clearInterval(countdownInterval);

  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
      <h2 style="font-size:22px;font-weight:bold;">Withdraw Funds</h2>
      <button id="closeWd" class="wb-close" type="button" aria-label="Close withdrawal page"><i class="fas fa-close" aria-hidden="true"></i></button>
    </div>

    <div class="wb-card" style="background:linear-gradient(135deg,#3ba072,#154c00);color:white;text-align:center;margin-bottom:16px;">
      <p style="font-size:13px;opacity:0.9;">Available Balance</p>
      <p style="font-size:32px;font-weight:bold;">${money(user?.balance || 0)}</p>
    </div>

    <div id="withdrawalWindowNotice" class="wb-card withdrawal-closed-notice" style="background:#fef3c7;color:#92400e;margin-bottom:16px;">
      ${isOpen ? `
        <p style="font-weight:600;"><i class="fas fa-clock" aria-hidden="true"></i> Withdrawal time remaining</p>
        <p id="withdrawalCountdown" style="font-size:22px;font-weight:700;margin-top:8px;font-variant-numeric:tabular-nums;" aria-label="Withdrawal time remaining"></p>
        <p style="font-size:12px;margin-top:4px;">Withdrawals close on December 11, 2026 at 12:48:42 AM Nigeria time.</p>
      ` : `
        <p style="font-weight:600;"><i class="fas fa-lock" aria-hidden="true"></i> Withdrawals are closed</p>
        <p style="font-size:13px;margin-top:6px;">${windowState === 'not-open' ? 'Opens on December 1, 2026' : 'The withdrawal window has ended.'}</p>
      `}
    </div>

    <div class="wb-card">
      <p style="font-weight:600;margin-bottom:12px;">Bank Details</p>
      <input id="wdAccNum" class="wb-input" aria-label="Account number" placeholder="Account Number" inputmode="numeric" style="margin-bottom:10px;" ${!isOpen ? 'disabled' : ''}>
      <input id="wdBank" class="wb-input" aria-label="Bank name" placeholder="Bank Name" style="margin-bottom:10px;" ${!isOpen ? 'disabled' : ''}>
      <input id="wdAccName" class="wb-input" aria-label="Account name" placeholder="Account Name" style="margin-bottom:10px;" ${!isOpen ? 'disabled' : ''}>
      <input id="wdAmount" class="wb-input" type="number" aria-label="Amount, minimum NGN 1,500" placeholder="Amount (min NGN 1,500)" style="margin-bottom:12px;" ${!isOpen ? 'disabled' : ''}>
      <button id="wdSubmit" class="wb-btn-primary" ${!isOpen ? 'disabled style="opacity:0.5;pointer-events:none;"' : ''}>Submit Withdrawal Request</button>
    </div>
  `;

  document.getElementById('closeWd').onclick = () => navigate('/settings');

  if (isOpen) {
    const countdown = document.getElementById('withdrawalCountdown');
    const updateCountdown = () => {
      if (!countdown.isConnected) {
        clearInterval(countdownInterval);
        return;
      }
      const remaining = Math.max(0, Math.ceil((WITHDRAWAL_CLOSE_DATE.getTime() - Date.now()) / 1000));
      const days = Math.floor(remaining / 86400);
      const hours = Math.floor((remaining % 86400) / 3600);
      const minutes = Math.floor((remaining % 3600) / 60);
      const seconds = remaining % 60;
      countdown.textContent = `${days}D ${String(hours).padStart(2, '0')}H ${String(minutes).padStart(2, '0')}M ${String(seconds).padStart(2, '0')}S`;
      if (remaining === 0) {
        clearInterval(countdownInterval);
        const notice = document.getElementById('withdrawalWindowNotice');
        notice.setAttribute('role', 'status');
        notice.textContent = 'Withdrawals are closed. The withdrawal window has ended.';
        ['wdAccNum', 'wdBank', 'wdAccName', 'wdAmount', 'wdSubmit'].forEach(id => {
          document.getElementById(id).disabled = true;
        });
      }
    };
    updateCountdown();
    if (withdrawalWindowState() === 'open') countdownInterval = setInterval(updateCountdown, 1000);
  }

  document.getElementById('wdSubmit')?.addEventListener('click', async () => {
    const payload = {
      deviceId: getDeviceId(),
      amount: Number(document.getElementById('wdAmount').value),
      accountNumber: document.getElementById('wdAccNum').value.trim(),
      bankName: document.getElementById('wdBank').value.trim(),
      accountName: document.getElementById('wdAccName').value.trim()
    };
    if (!payload.amount || !payload.accountNumber || !payload.bankName || !payload.accountName) {
      return showAlert('Please fill all fields');
    }
    const r = await fetch('/api/payments?action=withdrawal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const d = await r.json();
    if (!r.ok) return showAlert(d.error, 'Error');
    setCurrentUser(d.user);
    showToast('Withdrawal request submitted');
    navigate('/settings');
  });
}
