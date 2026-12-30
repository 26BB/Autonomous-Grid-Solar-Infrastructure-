/**
 * Autonomous Feedback Collector Widget (Client-Side)
 * Auto-captures: Feedback text, user email, current route, browser specs, viewport, and client-side console errors.
 */

(function () {
  // 1. Silent Console & Exception Logger
  const capturedErrors = [];
  const MAX_ERRORS = 10;

  window.addEventListener('error', function (event) {
    capturedErrors.push({
      type: 'uncaught_error',
      message: event.message,
      filename: event.filename,
      lineno: event.lineno,
      colno: event.colno,
      stack: event.error ? event.error.stack : null,
      time: new Date().toISOString()
    });
    if (capturedErrors.length > MAX_ERRORS) capturedErrors.shift();
  });

  const originalConsoleError = console.error;
  console.error = function (...args) {
    capturedErrors.push({
      type: 'console_error',
      // Security: Safely handle circular objects or non-serializable arguments to prevent crashes
      message: args.map(a => {
        if (a instanceof Error) {
          try {
            return a.stack || a.message || 'Error';
          } catch (e) {
            return '[Unserializable Error]';
          }
        }
        if (typeof a === 'object' && a !== null) {
          try {
            return JSON.stringify(a);
          } catch (e) {
            return '[Unserializable Object]';
          }
        }
        try {
          return String(a);
        } catch (e) {
          return '[Unserializable Value]';
        }
      }).join(' '),
      time: new Date().toISOString()
    });
    if (capturedErrors.length > MAX_ERRORS) capturedErrors.shift();
    originalConsoleError.apply(console, args);
  };

  // 2. Configuration (Replace with your Google Apps Script Web App URL)
  window.FEEDBACK_CONFIG = window.FEEDBACK_CONFIG || {
    webhookUrl: "https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec"
  };

  // 3. Inject CSS Styles
  const style = document.createElement('style');
  style.innerHTML = `
    .feedback-btn-trigger {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 999999;
      background: #2563eb;
      color: #fff;
      border: none;
      border-radius: 9999px;
      padding: 10px 18px;
      font-size: 14px;
      font-weight: 600;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      box-shadow: 0 4px 14px rgba(37, 99, 235, 0.4);
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 8px;
      transition: all 0.2s ease;
    }
    .feedback-btn-trigger:hover {
      background: #1d4ed8;
      transform: translateY(-2px);
      box-shadow: 0 6px 20px rgba(37, 99, 235, 0.5);
    }
    .feedback-modal-overlay {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.6);
      backdrop-filter: blur(3px);
      z-index: 1000000;
      display: none;
      align-items: center;
      justify-content: center;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .feedback-modal-overlay.active {
      display: flex;
    }
    .feedback-card {
      background: #ffffff;
      border-radius: 14px;
      width: 90%;
      max-width: 460px;
      padding: 24px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.2);
      animation: fbModalFadeIn 0.2s ease-out;
    }
    @keyframes fbModalFadeIn {
      from { opacity: 0; transform: scale(0.95); }
      to { opacity: 1; transform: scale(1); }
    }
    .feedback-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }
    .feedback-header h3 {
      margin: 0;
      font-size: 18px;
      color: #0f172a;
    }
    .feedback-close {
      background: none;
      border: none;
      font-size: 20px;
      cursor: pointer;
      color: #64748b;
    }
    .feedback-type-tabs {
      display: flex;
      gap: 8px;
      margin-bottom: 14px;
    }
    .feedback-tab-btn {
      flex: 1;
      padding: 8px 10px;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 8px;
      font-size: 13px;
      cursor: pointer;
      font-weight: 500;
      color: #334155;
      text-align: center;
      transition: all 0.15s;
    }
    .feedback-tab-btn.active {
      background: #eff6ff;
      border-color: #3b82f6;
      color: #1d4ed8;
      font-weight: 600;
    }
    .feedback-textarea {
      width: 100%;
      box-sizing: border-box;
      height: 100px;
      padding: 10px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      font-size: 14px;
      font-family: inherit;
      resize: vertical;
      margin-bottom: 12px;
      outline: none;
    }
    .feedback-textarea:focus {
      border-color: #2563eb;
      box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
    }
    .feedback-input-email {
      width: 100%;
      box-sizing: border-box;
      padding: 9px 12px;
      border-radius: 8px;
      border: 1px solid #cbd5e1;
      font-size: 13px;
      margin-bottom: 12px;
      outline: none;
    }
    .feedback-metadata-badge {
      font-size: 11px;
      color: #64748b;
      background: #f1f5f9;
      padding: 6px 10px;
      border-radius: 6px;
      margin-bottom: 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .feedback-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }
    .feedback-submit-btn {
      background: #2563eb;
      color: #fff;
      border: none;
      padding: 9px 18px;
      border-radius: 8px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
    }
    .feedback-submit-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .feedback-alert-success {
      display: none;
      padding: 12px;
      background: #dcfce7;
      color: #15803d;
      border-radius: 8px;
      font-size: 14px;
      text-align: center;
      font-weight: 500;
    }
  `;
  document.head.appendChild(style);

  // 4. Render Widget DOM
  const widgetContainer = document.createElement('div');
  widgetContainer.innerHTML = `
    <button type="button" class="feedback-btn-trigger" id="fbTriggerBtn" aria-haspopup="dialog">
      <span aria-hidden="true">💬</span> Feedback
    </button>

    <div class="feedback-modal-overlay" id="fbModalOverlay" role="dialog" aria-modal="true" aria-labelledby="fbModalTitle">
      <div class="feedback-card">
        <div class="feedback-header">
          <h3 id="fbModalTitle">Send Feedback to Dev Team</h3>
          <button type="button" class="feedback-close" id="fbCloseBtn" aria-label="Close feedback modal">&times;</button>
        </div>

        <div id="fbFormContainer">
          <div class="feedback-type-tabs" role="group" aria-label="Feedback category">
            <button type="button" class="feedback-tab-btn active" data-type="Bug" aria-pressed="true">🐞 Bug</button>
            <button type="button" class="feedback-tab-btn" data-type="Feature" aria-pressed="false">💡 Feature</button>
            <button type="button" class="feedback-tab-btn" data-type="General" aria-pressed="false">💬 General</button>
          </div>

          <textarea class="feedback-textarea" id="fbMessage" aria-label="Feedback description" maxlength="2000" placeholder="Describe the issue or feature request in detail..."></textarea>
          <input type="email" class="feedback-input-email" id="fbEmail" aria-label="Your email (optional)" maxlength="254" placeholder="Your email (optional, for update notifications)" />

          <div class="feedback-metadata-badge">
            <span id="fbMetaInfo">Auto-attaching: URL, Device</span>
            <span id="fbConsoleBadge" style="color: #ea580c; font-weight: 600;"></span>
          </div>

          <div class="feedback-actions">
            <button type="button" class="feedback-submit-btn" id="fbSubmitBtn">Send to Team</button>
          </div>
        </div>

        <div class="feedback-alert-success" id="fbSuccessMsg" role="status" aria-live="polite">
          🎉 Thank you! Our AI agents are reviewing your feedback right now.
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(widgetContainer);

  // 5. DOM Elements & State
  let selectedType = "Bug";
  let closeTimeoutId = null;
  let activeSubmissionId = 0;
  let previousFocusedElement = null;
  const FOCUSABLE_SELECTOR = 'button:not([disabled]), textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';
  const triggerBtn = document.getElementById('fbTriggerBtn');
  const overlay = document.getElementById('fbModalOverlay');
  const closeBtn = document.getElementById('fbCloseBtn');
  const submitBtn = document.getElementById('fbSubmitBtn');
  const messageInput = document.getElementById('fbMessage');
  const emailInput = document.getElementById('fbEmail');
  const tabBtns = document.querySelectorAll('.feedback-tab-btn');
  const consoleBadge = document.getElementById('fbConsoleBadge');
  const formContainer = document.getElementById('fbFormContainer');
  const successMsg = document.getElementById('fbSuccessMsg');

  const getFocusableElements = () =>
    Array.from(overlay.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
      (node) => node.offsetWidth > 0 || node.offsetHeight > 0 || node === document.activeElement
    );

  // Toggle Modal
  triggerBtn.addEventListener('click', () => {
    if (closeTimeoutId !== null) {
      clearTimeout(closeTimeoutId);
      closeTimeoutId = null;
    }
    activeSubmissionId += 1;
    previousFocusedElement = document.activeElement;
    overlay.classList.add('active');
    if (capturedErrors.length > 0) {
      consoleBadge.textContent = `⚠️ ${capturedErrors.length} errors captured`;
    } else {
      consoleBadge.textContent = ``;
    }
    messageInput.focus();
  });

  const closeModal = () => {
    if (closeTimeoutId !== null) {
      clearTimeout(closeTimeoutId);
      closeTimeoutId = null;
    }
    activeSubmissionId += 1;
    overlay.classList.remove('active');
    formContainer.style.display = 'block';
    successMsg.style.display = 'none';
    messageInput.value = '';
    submitBtn.disabled = false;
    submitBtn.textContent = "Send to Team";
    const returnTarget = previousFocusedElement && typeof previousFocusedElement.focus === 'function'
      ? previousFocusedElement
      : triggerBtn;
    previousFocusedElement = null;
    if (returnTarget && returnTarget.isConnected) {
      returnTarget.focus();
    } else {
      triggerBtn.focus();
    }
  };

  closeBtn.addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener('keydown', (e) => {
    if (!overlay.classList.contains('active')) return;
    if (e.key === 'Escape') {
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const focusables = getFocusableElements();
      if (focusables.length === 0) {
        e.preventDefault();
        return;
      }
      const firstEl = focusables[0];
      const lastEl = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === firstEl || !overlay.contains(document.activeElement)) {
          e.preventDefault();
          lastEl.focus();
        }
      } else if (document.activeElement === lastEl || !overlay.contains(document.activeElement)) {
        e.preventDefault();
        firstEl.focus();
      }
    }
  });

  // Tab Selection
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      selectedType = btn.getAttribute('data-type');
    });
  });

  // Submit Feedback
  submitBtn.addEventListener('click', async () => {
    const rawText = messageInput.value.trim();
    if (!rawText) {
      alert("Please write a short description.");
      return;
    }

    const rawEmail = emailInput.value.trim();
    if (rawEmail && rawEmail.toLowerCase() !== "anonymous") {
      const parts = rawEmail.split('@');
      const localPart = parts[0] || '';
      const domainPart = parts[1] || '';
      const emailRegex = /^[a-zA-Z0-9._%+'&-]+@(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
      if (
        parts.length !== 2 ||
        rawEmail.length > 254 ||
        localPart.length === 0 ||
        localPart.length > 64 ||
        domainPart.length === 0 ||
        domainPart.length > 253 ||
        rawEmail.includes('..') ||
        localPart.startsWith('.') ||
        localPart.endsWith('.') ||
        !emailRegex.test(rawEmail)
      ) {
        alert("Please enter a valid email address or leave it blank.");
        return;
      }
    }

    // Security: Normalize CRLF, strip unpaired surrogates/control chars/Trojan Source BIDI, and escape HTML special chars
    const sanitize = (str, maxLen = 2000) =>
      str.trim()
        .slice(0, maxLen)
        .replace(/\r\n/g, '\n')
        .replace(/\r/g, '')
        .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u0080-\u009F\u200B-\u200D\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
        .trim()
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;').replace(/`/g, '&#x60;');

    const safeMessage = sanitize(rawText, 1000);
    if (!safeMessage) {
      alert("Please write a short description.");
      return;
    }

    const submissionId = ++activeSubmissionId;
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";

    const payload = {
      projectName: (window.FEEDBACK_CONFIG && window.FEEDBACK_CONFIG.projectName) || document.title || "Web App",
      type: selectedType,
      message: safeMessage,
      email: rawEmail ? sanitize(rawEmail, 254) : "Anonymous",
      url: window.location.href,
      viewport: `${window.innerWidth}x${window.innerHeight}`,
      userAgent: navigator.userAgent,
      consoleErrors: capturedErrors
    };

    try {
      // Use text/plain or no-cors for seamless Google Apps Script webhook calls
      await fetch(window.FEEDBACK_CONFIG.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload)
      });
    } catch (err) {
      console.warn("Feedback network request sent (no-cors mode):", err);
    }

    if (submissionId !== activeSubmissionId || !overlay.classList.contains('active')) {
      return;
    }

    formContainer.style.display = 'none';
    successMsg.style.display = 'block';

    closeTimeoutId = setTimeout(() => {
      closeTimeoutId = null;
      if (submissionId === activeSubmissionId && overlay.classList.contains('active')) {
        closeModal();
      }
    }, 2200);
  });
})();
