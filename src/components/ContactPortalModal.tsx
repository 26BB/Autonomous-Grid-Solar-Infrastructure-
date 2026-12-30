import React, { useState, useEffect, useCallback } from 'react';
import { sanitizeInput } from '../utils/security';
import { useEmailInput } from '../utils/useEmailInput';
import { useModalFocusTrap } from '../utils/useModalFocusTrap';

interface ContactPortalModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Memoized to prevent re-renders when modal is closed or unrelated App state changes
export const ContactPortalModal: React.FC<ContactPortalModalProps> = React.memo(({ isOpen, onClose }) => {
  const [submitted, setSubmitted] = useState(false);
  const { email, error, setError, handleEmailChange, validateAndSanitize, resetEmail } = useEmailInput();
  const modalRef = useModalFocusTrap<HTMLDivElement>(isOpen);
  const [formData, setFormData] = useState({
    name: '',
    utility: '',
    role: '',
    message: ''
  });

  const handleClose = useCallback(() => {
    setSubmitted(false);
    setFormData({ name: '', utility: '', role: '', message: '' });
    resetEmail();
    onClose();
  }, [onClose, resetEmail]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const stripControlChars = (value: string, maxLength: number) =>
    value
      .trim()
      .slice(0, maxLength)
      .replace(/\r\n/g, '\n')
      .replace(/\r/g, '')
      .replace(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g, '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F\u0080-\u009F\u200B-\u200D\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g, '')
      .trim();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const { isValid } = validateAndSanitize('Please provide a valid email address.');
    if (!isValid) return;

    // Validate with sanitizeInput for control/BIDI/empty checks, while keeping
    // unescaped text in React state because JSX escapes text nodes automatically
    // (avoiding literal "&#x27;" / "&amp;" rendering and double-escaping on resubmit).
    if (!sanitizeInput(formData.name, 100)) {
      setError('Please provide your name.');
      return;
    }
    if (!sanitizeInput(formData.utility, 100)) {
      setError('Please provide your utility or cooperative name.');
      return;
    }

    setFormData({
      name: stripControlChars(formData.name, 100),
      utility: stripControlChars(formData.utility, 100),
      role: stripControlChars(formData.role, 100),
      message: stripControlChars(formData.message, 1000),
    });
    setSubmitted(true);
  };

  return (
    <div ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="contact-portal-title" className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-[#161F30] border border-[#2A374F] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-[#2A374F] flex items-center justify-between bg-[#0B0F19]">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[#00E5FF] text-[24px]" aria-hidden="true">
              support_agent
            </span>
            <div>
              <h3 id="contact-portal-title" className="font-headline font-bold text-base sm:text-lg text-white">
                Co-op &amp; Utility Portal Access
              </h3>
              <p className="text-xs font-mono text-slate-400">
                Direct Line to AeroDock Mission Support &amp; Grant Engineers
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg bg-[#161F30] border border-[#2A374F] hover:border-red-400 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-6 font-mono text-xs">
          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="contact-name" className="text-slate-300 uppercase text-[10px]">Your Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    maxLength={100}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Sarah Jenkins"
                    className="w-full bg-[#0B0F19] border border-[#2A374F] rounded px-3 py-2 text-white text-xs font-mono focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="contact-utility" className="text-slate-300 uppercase text-[10px]">Utility / Co-op</label>
                  <input
                    id="contact-utility"
                    type="text"
                    required
                    maxLength={100}
                    value={formData.utility}
                    onChange={(e) => setFormData({ ...formData, utility: e.target.value })}
                    placeholder="e.g. Ozark Electric"
                    className="w-full bg-[#0B0F19] border border-[#2A374F] rounded px-3 py-2 text-white text-xs font-mono focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="contact-email" className="text-slate-300 uppercase text-[10px]">Official Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={254}
                    value={email}
                    onChange={handleEmailChange}
                    placeholder="sjenkins@ozarkelectric.coop"
                    className="w-full bg-[#0B0F19] border border-[#2A374F] rounded px-3 py-2 text-white text-xs font-mono focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="contact-role" className="text-slate-300 uppercase text-[10px]">Title / Role</label>
                  <input
                    id="contact-role"
                    type="text"
                    maxLength={100}
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                    placeholder="VP Operations / GM"
                    className="w-full bg-[#0B0F19] border border-[#2A374F] rounded px-3 py-2 text-white text-xs font-mono focus:border-[#00E5FF] focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="contact-message" className="text-slate-300 uppercase text-[10px]">Specific Infrastructure Needs</label>
                <textarea
                  id="contact-message"
                  rows={3}
                  maxLength={1000}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Need flight feasibility study for 1,200 miles of 69kV transmission line and Section 40101(d) grant matching..."
                  className="w-full bg-[#0B0F19] border border-[#2A374F] rounded px-3 py-2 text-white text-xs font-mono focus:border-[#00E5FF] focus:outline-none"
                />
              </div>

              {error && (
                <div className="p-2.5 rounded bg-red-950/80 border border-red-500/50 text-red-300 text-[11px] font-mono flex items-center gap-2">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">error</span>
                  <span>{error}</span>
                </div>
              )}

              <div className="p-3 rounded bg-[#0B0F19] border border-[#2A374F] text-[11px] text-slate-400 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                <span>Direct response within 2 hours from our Operations Desk.</span>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded bg-[#00E5FF] text-[#0B0F19] font-headline font-bold text-xs hover:bg-white transition-all cursor-pointer shadow-md"
              >
                Connect with Utility Integration Team
              </button>
            </form>
          ) : (
            <div className="p-6 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 border border-emerald-500 text-emerald-400 mx-auto flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">check</span>
              </div>
              <div>
                <h4 className="font-headline font-bold text-base text-white">
                  Consultation Request Received
                </h4>
                <p className="text-slate-300 text-xs mt-1">
                  Thank you, {formData.name}. An AeroDock solutions architect will review {formData.utility}'s service footprint and contact you at <strong>{email}</strong>.
                </p>
              </div>
              <button
                onClick={handleClose}
                className="w-full py-2 rounded bg-[#161F30] border border-[#2A374F] text-slate-300 hover:text-white font-mono text-xs cursor-pointer"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});

ContactPortalModal.displayName = 'ContactPortalModal';
