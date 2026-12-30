import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { InfrastructureProfile, ThreatVector } from '../types';
import { useEmailInput } from '../utils/useEmailInput';
import {
  getRequiredDocks,
  calculatePaybackMonths,
  formatPaybackLabel,
} from '../utils/modelCalculations';

interface ModelerScreenProps {
  initialProfile?: InfrastructureProfile;
  onOpenBoardBriefModal: (data: {
    profile: string;
    milesOrCapacity: number;
    annualSpend: number;
    savings: number;
    paybackMonths: string;
    grantOffset: number;
    docks: number;
    email: string;
  }) => void;
  onOpenGrantChecklistModal: () => void;
  onOpenProposalPackageModal: (data: {
    profile: string;
    miles: number;
    savings: number;
    docks: number;
    grantOffset: number;
    effectiveCapex: number;
  }) => void;
}

// Memoized to isolate modeler calculations and slider interactions from external App state updates
// Helper to derive profile default values on initial state creation
const getInitialDefaults = (p: InfrastructureProfile = 'coop') => {
  if (p === 'solar') return { miles: 45, spend: 160000 };
  if (p === 'iou') return { miles: 3600, spend: 480000 };
  return { miles: 1850, spend: 240000 };
};

// Performance optimization: Memoized component isolates email input keystrokes from top-level ModelerScreen state to prevent full-screen re-renders on every keystroke
interface BoardBriefFormProps {
  onSubmit: (cleanEmail: string) => void;
}

const BoardBriefForm: React.FC<BoardBriefFormProps> = React.memo(({ onSubmit }) => {
  const {
    email: emailInput,
    error: emailError,
    handleEmailChange,
    validateAndSanitize,
  } = useEmailInput();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { isValid, cleanEmail } = validateAndSanitize('Please enter a valid utility or co-op email address.');
    if (!isValid) return;
    onSubmit(cleanEmail);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="w-full lg:w-auto flex flex-col items-stretch gap-2 shrink-0"
    >
      <div className="flex flex-col sm:flex-row items-stretch gap-3">
        <input
          type="email"
          value={emailInput}
          onChange={handleEmailChange}
          placeholder="enter utility / co-op email"
          aria-label="Utility or co-op email"
          required
          className="bg-[#0B0F19] border border-[#2A374F] rounded-lg px-4 py-3 text-sm text-white font-mono focus:border-[#00E5FF] focus:outline-none min-w-[280px]"
        />
        <button
          type="submit"
          className="px-6 py-3 rounded-lg bg-[#00E5FF] text-[#0B0F19] font-headline font-bold text-sm hover:bg-white transition-all shadow-[0_0_15px_rgba(0,229,255,0.4)] whitespace-nowrap cursor-pointer"
        >
          Download PDF Brief
        </button>
      </div>
      {emailError && (
        <div className="p-2 rounded bg-red-950/80 border border-red-500/50 text-red-300 text-xs font-mono flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">error</span>
          <span>{emailError}</span>
        </div>
      )}
    </form>
  );
});

BoardBriefForm.displayName = 'BoardBriefForm';

// Performance optimization: Memoized component isolates static grant qualification checklist from high-frequency range slider ticks (60–120Hz) in ModelerScreen
interface GrantQualificationMatrixProps {
  onOpenGrantChecklistModal: () => void;
}

const GrantQualificationMatrix: React.FC<GrantQualificationMatrixProps> = React.memo(({
  onOpenGrantChecklistModal,
}) => {
  return (
    <div id="grants-matrix" className="bg-[#161F30] border border-[#2A374F] rounded-xl p-6 lg:p-8 flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#2A374F] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#F59E0B]" aria-hidden="true">
              verified
            </span>
            <h2 className="text-2xl font-headline font-bold text-white">
              USDA RUS &amp; BIL Section 40101(d) Qualification Matrix
            </h2>
          </div>
          <p className="text-xs md:text-sm text-slate-400 mt-1 font-mono">
            Pre-cleared regulatory documentation and non-dilutive federal capital qualification checklist for AeroDock deployments.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenGrantChecklistModal}
            className="px-4 py-2 rounded bg-[#0B0F19] border border-[#00E5FF]/40 text-[#00E5FF] text-xs font-mono font-semibold hover:bg-[#161F30] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              file_download
            </span>
            <span>Download Grant Checklist (PDF)</span>
          </button>
        </div>
      </div>

      {/* Checklist Items */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Check 1 */}
        <div className="p-4 bg-[#0B0F19] border border-[#2A374F] rounded-lg flex items-start gap-3">
          <span className="material-symbols-outlined text-emerald-400 text-[22px] shrink-0 mt-0.5" aria-hidden="true">
            check_circle
          </span>
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-headline font-bold text-white">
                BIL Sec. 40101(d) Formula Match
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                75% COST-SHARE
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono leading-relaxed">
              Covers 75% of capital outlays for small utility entities (&lt;4M MWh/yr) deploying advanced sensors, remote edge intelligence, and wildfire mitigation equipment.
            </p>
          </div>
        </div>

        {/* Check 2 */}
        <div className="p-4 bg-[#0B0F19] border border-[#2A374F] rounded-lg flex items-start gap-3">
          <span className="material-symbols-outlined text-emerald-400 text-[22px] shrink-0 mt-0.5" aria-hidden="true">
            check_circle
          </span>
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-headline font-bold text-white">
                DOE GRIP (Grid Resilience &amp; Innovation)
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-[#00E5FF]/20 text-[#00E5FF] border border-[#00E5FF]/40">
                TOOLKIT INCLUDED
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono leading-relaxed">
              Topic Area 1 eligible: High-risk extreme weather hardening, automated conductor damage triage, and autonomous restoration telemetry.
            </p>
          </div>
        </div>

        {/* Check 3 */}
        <div className="p-4 bg-[#0B0F19] border border-[#2A374F] rounded-lg flex items-start gap-3">
          <span className="material-symbols-outlined text-emerald-400 text-[22px] shrink-0 mt-0.5" aria-hidden="true">
            check_circle
          </span>
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-headline font-bold text-white">
                USDA RUS Electric Infrastructure Loans
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-emerald-950 text-emerald-300 border border-emerald-800">
                0% INTEREST TIER
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono leading-relaxed">
              Approved smart grid asset class. Amortize the non-grant hardware CapEx over 10 years with zero-interest or municipal index rate options.
            </p>
          </div>
        </div>

        {/* Check 4 */}
        <div className="p-4 bg-[#0B0F19] border border-[#2A374F] rounded-lg flex items-start gap-3">
          <span className="material-symbols-outlined text-emerald-400 text-[22px] shrink-0 mt-0.5" aria-hidden="true">
            check_circle
          </span>
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-headline font-bold text-white">
                NDAA Sec. 884 &amp; Blue UAS Framework
              </span>
              <span className="px-2 py-0.5 text-[10px] font-mono rounded bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/40">
                100% CERTIFIED
              </span>
            </div>
            <p className="text-xs text-slate-400 font-mono leading-relaxed">
              Zero covered foreign silicon, avionics, or transmission chips. Federal grant rules strictly prohibit DJI / Da-Jiang Innovations hardware from federal funds.
            </p>
          </div>
        </div>
      </div>

      {/* Action Footer for Grants */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
        <span className="text-xs font-mono text-slate-400">
          Need grant application assistance? AeroDock provides complete turnkey Section 40101(d) filing templates.
        </span>
        <button
          type="button"
          onClick={onOpenGrantChecklistModal}
          className="text-xs font-mono text-[#00E5FF] hover:underline flex items-center gap-1 font-bold shrink-0 cursor-pointer"
        >
          <span>Request Co-op Grant Template Kit &rarr;</span>
        </button>
      </div>
    </div>
  );
});

GrantQualificationMatrix.displayName = 'GrantQualificationMatrix';

// Performance optimization: Memoized static header component prevents top headline and badge re-renders when sliders update
const ModelerHeader: React.FC = React.memo(() => {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#161F30] border border-[#F59E0B]/60 text-[#F59E0B] font-mono text-xs font-semibold">
          <span className="w-1.5 h-1.5 rounded-full bg-[#F59E0B] animate-ping" />
          BIL SEC. 40101(D) &amp; USDA RUS FUNDING ACCELERATOR
        </span>
        <span className="px-3 py-1 rounded-full bg-[#161F30] border border-[#2A374F] text-slate-400 font-mono text-xs">
          MODEL V4.8.2 // 2024-2025 ALLOCATIONS ACTIVE
        </span>
      </div>
      <h1 className="text-3xl lg:text-4xl font-headline font-bold text-white tracking-tight">
        Autonomous Infrastructure ROI &amp; Federal Grant Modeler
      </h1>
      <p className="text-slate-400 text-sm md:text-base max-w-3xl font-mono leading-relaxed">
        Parametrically project your 3-year net operational savings, wildfire &amp; outage mitigation yield, and capital reimbursement under Bipartisan Infrastructure Law Section 40101(d) and USDA Rural Utility Service programs.
      </p>
    </div>
  );
});

ModelerHeader.displayName = 'ModelerHeader';

// Performance optimization: Memoized component isolates Infrastructure Profile tab controls from 60–120Hz range slider ticks
interface InfrastructureProfileTabsProps {
  profile: InfrastructureProfile;
  onSelectProfile: (profile: InfrastructureProfile) => void;
}

const InfrastructureProfileTabs: React.FC<InfrastructureProfileTabsProps> = React.memo(({
  profile,
  onSelectProfile,
}) => {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-xs font-mono uppercase text-slate-300">
        Infrastructure Profile
      </label>
      <div className="grid grid-cols-3 gap-2 p-1 bg-[#0B0F19] border border-[#2A374F] rounded-lg">
        <button
          type="button"
          onClick={() => onSelectProfile('coop')}
          className={`py-2 px-3 text-xs font-mono rounded text-center transition-all cursor-pointer ${
            profile === 'coop'
              ? 'bg-[#161F30] text-[#00E5FF] font-bold border border-[#00E5FF]/40 shadow-sm'
              : 'text-slate-400 hover:text-white border border-transparent'
          }`}
        >
          Rural Electric Co-op
        </button>
        <button
          type="button"
          onClick={() => onSelectProfile('solar')}
          className={`py-2 px-3 text-xs font-mono rounded text-center transition-all cursor-pointer ${
            profile === 'solar'
              ? 'bg-[#161F30] text-[#00E5FF] font-bold border border-[#00E5FF]/40 shadow-sm'
              : 'text-slate-400 hover:text-white border border-transparent'
          }`}
        >
          Community Solar
        </button>
        <button
          type="button"
          onClick={() => onSelectProfile('iou')}
          className={`py-2 px-3 text-xs font-mono rounded text-center transition-all cursor-pointer ${
            profile === 'iou'
              ? 'bg-[#161F30] text-[#00E5FF] font-bold border border-[#00E5FF]/40 shadow-sm'
              : 'text-slate-400 hover:text-white border border-transparent'
          }`}
        >
          IOU / G&amp;T Net
        </button>
      </div>
    </div>
  );
});

InfrastructureProfileTabs.displayName = 'InfrastructureProfileTabs';

// Performance optimization: Memoized Line Miles Slider isolates line mileage range slider ticks from unrelated state changes
interface LineMilesSliderProps {
  label: string;
  badge: string;
  miles: number;
  minMiles: number;
  maxMiles: number;
  stepMiles: number;
  profile: InfrastructureProfile;
  onChangeMiles: (miles: number) => void;
}

const LineMilesSlider: React.FC<LineMilesSliderProps> = React.memo(({
  label,
  badge,
  miles,
  minMiles,
  maxMiles,
  stepMiles,
  profile,
  onChangeMiles,
}) => {
  return (
    <div className="flex flex-col gap-2 pt-2">
      <div className="flex justify-between items-center">
        <label htmlFor="modeler-line-miles" className="text-xs font-mono uppercase text-slate-300">
          {label}
        </label>
        <span className="text-lg font-headline font-bold text-[#00E5FF]">
          {badge}
        </span>
      </div>
      <input
        id="modeler-line-miles"
        type="range"
        min={minMiles}
        max={maxMiles}
        step={stepMiles}
        value={miles}
        onChange={(e) => onChangeMiles(parseInt(e.target.value, 10) || minMiles)}
        className="w-full"
      />
      <div className="flex justify-between text-[11px] font-mono text-slate-500">
        <span>
          {profile === 'solar'
            ? '10 MW'
            : profile === 'iou'
            ? '1,000 mi (Regional G&T)'
            : '500 mi (Compact Substation)'}
        </span>
        <span>
          {profile === 'solar' ? '150 MW' : profile === 'iou' ? '5,500 mi' : '2,500 mi'}
        </span>
        <span>
          {profile === 'solar'
            ? '300 MW'
            : profile === 'iou'
            ? '10,000 mi (Multi-State G&T)'
            : '5,000 mi (Multi-County G&T)'}
        </span>
      </div>
    </div>
  );
});

LineMilesSlider.displayName = 'LineMilesSlider';

// Performance optimization: Memoized Inspection Spend Slider isolates annual inspection spend slider ticks from unrelated state changes
interface InspectionSpendSliderProps {
  spend: number;
  onChangeSpend: (spend: number) => void;
}

const InspectionSpendSlider: React.FC<InspectionSpendSliderProps> = React.memo(({
  spend,
  onChangeSpend,
}) => {
  return (
    <div className="flex flex-col gap-2 pt-2">
      <div className="flex justify-between items-center">
        <div>
          <label htmlFor="modeler-annual-spend" className="text-xs font-mono uppercase text-slate-300">
            Current Annual Inspection Spend
          </label>
          <span className="block text-[11px] text-slate-400 font-mono">
            Helicopters, foot patrols, bucket trucks &amp; manual UAV
          </span>
        </div>
        <span className="text-lg font-headline font-bold text-[#00E5FF]">
          ${spend.toLocaleString()} / yr
        </span>
      </div>
      <input
        id="modeler-annual-spend"
        type="range"
        min={50000}
        max={600000}
        step={10000}
        value={spend}
        onChange={(e) => onChangeSpend(parseInt(e.target.value, 10) || 50000)}
        className="w-full"
      />
      <div className="flex justify-between text-[11px] font-mono text-slate-500">
        <span>$50,000 / yr</span>
        <span>$300,000 / yr</span>
        <span>$600,000 / yr</span>
      </div>
    </div>
  );
});

InspectionSpendSlider.displayName = 'InspectionSpendSlider';

// Performance optimization: Memoized component isolates Threat Vector select control from 60–120Hz range slider ticks
interface ThreatVectorSelectProps {
  threat: ThreatVector;
  onSelectThreat: (threat: ThreatVector) => void;
}

const ThreatVectorSelect: React.FC<ThreatVectorSelectProps> = React.memo(({
  threat,
  onSelectThreat,
}) => {
  return (
    <div className="flex flex-col gap-2 pt-2">
      <label htmlFor="modeler-threat-vector" className="text-xs font-mono uppercase text-slate-300">
        Primary Operational Threat Vector
      </label>
      <div className="relative">
        <select
          id="modeler-threat-vector"
          value={threat}
          onChange={(e) => onSelectThreat(e.target.value as ThreatVector)}
          className="w-full bg-[#0B0F19] border border-[#2A374F] rounded-lg p-3 text-sm text-slate-200 font-mono focus:border-[#00E5FF] focus:outline-none appearance-none cursor-pointer pr-10"
        >
          <option value="wildfire">
            Wildfire Hardening &amp; Red-Flag Rapid Patrols (High Priority)
          </option>
          <option value="vegetation">
            Vegetation Encroachment &amp; Right-of-Way Ingress
          </option>
          <option value="storm">
            Severe Storm Rapid Post-Event Re-dispatch
          </option>
          <option value="thermography">
            Substation &amp; Transformer Radiometric Thermography
          </option>
        </select>
        <span className="material-symbols-outlined text-slate-400 absolute right-3 top-3 pointer-events-none text-[20px]" aria-hidden="true">
          expand_more
        </span>
      </div>
    </div>
  );
});

ThreatVectorSelect.displayName = 'ThreatVectorSelect';

// Performance optimization: Memoized component isolates static grant qualification text and toggles from 60–120Hz range slider movements
interface GrantMatchingCardProps {
  grantActive: boolean;
  onToggleGrant: (active: boolean) => void;
}

const GrantMatchingCard: React.FC<GrantMatchingCardProps> = React.memo(({
  grantActive,
  onToggleGrant,
}) => {
  return (
    <div className="flex flex-col gap-3 p-4 rounded-lg bg-[#0B0F19] border border-[#2A374F] mt-2">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-col">
          <span className="text-sm font-headline font-semibold text-white">
            BIL Section 40101(d) / DOE GRIP 75% Match
          </span>
          <span className="text-xs text-slate-400 font-mono">
            Apply non-dilutive formula grant offset for electric cooperatives
          </span>
        </div>
        <label className="relative inline-flex items-center cursor-pointer">
          <input
            type="checkbox"
            aria-label="Apply BIL Section 40101(d) / DOE GRIP 75% Match"
            checked={grantActive}
            onChange={(e) => onToggleGrant(e.target.checked)}
            className="sr-only peer"
          />
          <div className="w-11 h-6 bg-[#161F30] peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#00E5FF]"></div>
        </label>
      </div>

      <div className="border-t border-[#2A374F]/60 pt-3 flex items-center justify-between gap-4">
        <div className="flex flex-col">
          <span className="text-xs font-mono text-slate-300">
            USDA RUS Electric Infrastructure Loan Qualification
          </span>
          <span className="text-[11px] text-slate-500 font-mono">
            Enables zero-interest 10-year repayment structure on remaining CapEx
          </span>
        </div>
        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-950 text-emerald-400 border border-emerald-700/50">
          PRE-APPROVED
        </span>
      </div>
    </div>
  );
});

GrantMatchingCard.displayName = 'GrantMatchingCard';

// Performance optimization: Memoized Helicopter Cost Card skips re-rendering during miles slider adjustments when annual spend remains unchanged
interface HelicopterCostCardProps {
  helicopter3Yr: number;
}

const HelicopterCostCard: React.FC<HelicopterCostCardProps> = React.memo(({ helicopter3Yr }) => {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className="bg-[#0B0F19] border border-[#2A374F] rounded-xl p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-mono text-red-400 uppercase font-bold">
            Legacy Helicopter Crew
          </span>
          <span className="material-symbols-outlined text-red-400 text-[20px]" aria-hidden="true">
            flight
          </span>
        </div>
        <div className="text-2xl font-headline font-bold text-white">
          ${helicopter3Yr.toLocaleString()}
        </div>
        <div className="text-xs font-mono text-slate-400 mb-4">
          ${Math.round(helicopter3Yr / 3).toLocaleString()} / year contracted
        </div>

        <div className="w-full bg-[#161F30] h-3 rounded-full overflow-hidden mb-4 border border-[#2A374F]">
          <div className="bg-red-500/80 h-full w-full"></div>
        </div>

        <ul className="space-y-2 text-xs text-slate-400 border-t border-[#2A374F] pt-3 font-mono">
          <li className="flex items-center gap-1.5">
            <span className="text-red-400">✕</span> 1x annual inspection cadence
          </li>
          <li className="flex items-center gap-1.5">
            <span className="text-red-400">✕</span> 4–6 week dispatch scheduling lag
          </li>
          <li className="flex items-center gap-1.5">
            <span className="text-red-400">✕</span> Significant crew aviation hazard
          </li>
          <li className="flex items-center gap-1.5">
            <span className="text-red-400">✕</span> Zero real-time post-storm data
          </li>
        </ul>
      </div>
      <div className="mt-4 pt-3 border-t border-[#2A374F] text-[11px] font-mono text-slate-500">
        Carbon index: 480 kg CO₂ / inspection
      </div>
    </motion.div>
  );
});

HelicopterCostCard.displayName = 'HelicopterCostCard';

// Performance optimization: Memoized Manual UAV Cost Card skips re-rendering during miles slider adjustments when annual spend remains unchanged
interface ManualUavCostCardProps {
  manualUav3Yr: number;
  manualUavBarPct: number;
}

const ManualUavCostCard: React.FC<ManualUavCostCardProps> = React.memo(({ manualUav3Yr, manualUavBarPct }) => {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className="bg-[#0B0F19] border border-[#2A374F] rounded-xl p-5 flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-mono text-amber-400 uppercase font-bold">
            Manual Drone Contractors
          </span>
          <span className="material-symbols-outlined text-amber-400 text-[20px]" aria-hidden="true">
            person_pin_circle
          </span>
        </div>
        <div className="text-2xl font-headline font-bold text-white">
          ${manualUav3Yr.toLocaleString()}
        </div>
        <div className="text-xs font-mono text-slate-400 mb-4">
          ${Math.round(manualUav3Yr / 3).toLocaleString()} / year pilot triage
        </div>

        <div className="w-full bg-[#161F30] h-3 rounded-full overflow-hidden mb-4 border border-[#2A374F]">
          {/* Performance optimization: transition-[width] isolates CSS transition strictly to width property, preventing layout thrashing during range slider dragging */}
          <div
            className="bg-amber-500/80 h-full transition-[width] duration-300"
            style={{ width: `${manualUavBarPct}%` }}
          ></div>
        </div>

        <ul className="space-y-2 text-xs text-slate-400 border-t border-[#2A374F] pt-3 font-mono">
          <li className="flex items-center gap-1.5">
            <span className="text-amber-400">△</span> Quarterly line patrol cadence
          </li>
          <li className="flex items-center gap-1.5">
            <span className="text-red-400">✕</span> Truck roll &amp; travel per diem
          </li>
          <li className="flex items-center gap-1.5">
            <span className="text-red-400">✕</span> Pilot availability bottleneck
          </li>
          <li className="flex items-center gap-1.5">
            <span className="text-emerald-400">✓</span> High-res optical imagery
          </li>
        </ul>
      </div>
      <div className="mt-4 pt-3 border-t border-[#2A374F] text-[11px] font-mono text-slate-500">
        Labor volatility: High turnover risk
      </div>
    </motion.div>
  );
});

ManualUavCostCard.displayName = 'ManualUavCostCard';

// Performance optimization: Memoized AeroDock Cost Card skips re-rendering during single-slider adjustments when AeroDock-specific TCO inputs remain unchanged
interface AeroDockCostCardProps {
  aeroDock3YrTotal: number;
  effectiveCapex: number;
  docks: number;
  aeroDockBarPct: number;
  grantActive: boolean;
}

const AeroDockCostCard: React.FC<AeroDockCostCardProps> = React.memo(({
  aeroDock3YrTotal,
  effectiveCapex,
  docks,
  aeroDockBarPct,
  grantActive,
}) => {
  return (
    <motion.div
      whileHover={{ y: -4, boxShadow: '0 0 35px rgba(0,229,255,0.25)' }}
      transition={{ type: 'spring', stiffness: 300, damping: 20 }}
      className="bg-[#0B0F19] border-2 border-[#00E5FF] rounded-xl p-5 flex flex-col justify-between shadow-[0_0_25px_rgba(0,229,255,0.15)] relative"
    >
      <div className="absolute -top-3 right-4 px-2.5 py-0.5 rounded-full bg-[#00E5FF] text-[#0B0F19] font-mono text-[10px] font-bold uppercase tracking-wider">
        Best TCO // 64% Lower
      </div>
      <div>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-mono text-[#00E5FF] uppercase font-bold">
            AeroDock Autonomous DiaB
          </span>
          <span className="material-symbols-outlined text-[#00E5FF] text-[20px]" aria-hidden="true">
            smart_toy
          </span>
        </div>
        <div className="text-2xl font-headline font-bold text-[#00E5FF]">
          ${Math.round(aeroDock3YrTotal).toLocaleString()}
        </div>
        <div className="text-xs font-mono text-slate-400 mb-4">
          ${Math.round(effectiveCapex).toLocaleString()} CapEx + $
          {(docks * 8000).toLocaleString()}/yr SaaS ({docks}{' '}
          {docks === 1 ? 'Dock' : 'Docks'})
        </div>

        <div className="w-full bg-[#161F30] h-3 rounded-full overflow-hidden mb-4 border border-[#2A374F]">
          {/* Performance optimization: transition-[width] isolates CSS transition strictly to width property, preventing layout thrashing during range slider dragging */}
          <div
            className="bg-[#00E5FF] h-full transition-[width] duration-300"
            style={{ width: `${aeroDockBarPct}%` }}
          ></div>
        </div>

        <ul className="space-y-2 text-xs text-slate-300 border-t border-[#2A374F] pt-3 font-mono">
          <li className="flex items-center gap-1.5">
            <span className="text-emerald-400">✓</span> Daily autonomous patrols on schedule
          </li>
          <li className="flex items-center gap-1.5">
            <span className="text-emerald-400">✓</span> 20-second automated storm re-dispatch
          </li>
          <li className="flex items-center gap-1.5">
            <span className="text-emerald-400">✓</span> Zero human field hazard
          </li>
          <li className="flex items-center gap-1.5">
            <span className="text-emerald-400">✓</span> 100% NDAA &amp; Blue UAS Compliant
          </li>
        </ul>
      </div>
      <div className="mt-4 pt-3 border-t border-[#2A374F] flex items-center justify-between text-[11px] font-mono">
        <span className="text-slate-400">Federal Cost Share:</span>
        <span className="text-[#00E5FF] font-bold">
          {grantActive ? '75% Grant Offset Applied' : 'Standard Financing'}
        </span>
      </div>
    </motion.div>
  );
});

AeroDockCostCard.displayName = 'AeroDockCostCard';

// Performance optimization: Memoized Yield Metrics Card prevents unnecessary VDOM diffing on the right column when slider adjustments produce unchanged primitive yield values
interface YieldMetricsCardProps {
  netSavings: number;
  savingsPct: number;
  paybackMonths: string;
  grantOffset: number;
  docks: number;
  riskReduction: string;
  effectiveCapex: number;
  grantActive: boolean;
  onOpenProposalPackage: () => void;
}

const YieldMetricsCard: React.FC<YieldMetricsCardProps> = React.memo(({
  netSavings,
  savingsPct,
  paybackMonths,
  grantOffset,
  docks,
  riskReduction,
  effectiveCapex,
  grantActive,
  onOpenProposalPackage,
}) => {
  return (
    <div className="bg-[#161F30] border border-[#00E5FF]/40 rounded-xl p-6 lg:p-7 shadow-[0_0_30px_rgba(0,229,255,0.08)] flex flex-col gap-5">
      <div className="flex items-center justify-between border-b border-[#2A374F] pb-3">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-[#00E5FF]" aria-hidden="true">
            monitoring
          </span>
          <span className="text-xs font-mono tracking-wider text-slate-300 uppercase">
            3-Year Projected Yield
          </span>
        </div>
        <span className="text-xs font-mono text-emerald-400 font-semibold flex items-center gap-1">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
          Verified ROI
        </span>
      </div>

      <div>
        <div className="text-xs font-mono uppercase text-slate-400">
          Net 3-Year Operational Savings
        </div>
        {/* Performance optimization: Render numeric text directly without AnimatePresence key-swapping to eliminate DOM node destruction/re-creation on slider drag */}
        <div className="text-4xl lg:text-5xl font-headline font-bold text-[#00E5FF] mt-1 tracking-tight">
          ${netSavings.toLocaleString()}
        </div>
        <div className="text-xs text-slate-400 mt-1 flex items-center gap-1.5 font-mono">
          <span className="text-emerald-400 font-bold">
            {savingsPct}% cost reduction
          </span>{' '}
          vs. legacy manned patrols
        </div>
      </div>

      {/* Secondary Grid of 4 Metrics */}
      <div className="grid grid-cols-2 gap-3 pt-2">
        <div className="p-3 bg-[#0B0F19] border border-[#2A374F] rounded-lg">
          <div className="text-[11px] font-mono text-slate-400 uppercase">
            Payback Timeline
          </div>
          <div className="text-xl font-headline font-bold text-white mt-1">
            {formatPaybackLabel(paybackMonths)}
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
            {paybackMonths === 'N/A' ? 'SaaS meets or exceeds current spend' : 'Rapid capital recovery'}
          </div>
        </div>

        <div className="p-3 bg-[#0B0F19] border border-[#2A374F] rounded-lg">
          <div className="text-[11px] font-mono text-slate-400 uppercase">
            Grant Offset
          </div>
          <div className="text-xl font-headline font-bold text-[#F59E0B] mt-1">
            ${Math.round(grantOffset).toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
            {grantActive ? '75% Non-dilutive match' : 'Grant match disabled'}
          </div>
        </div>

        <div className="p-3 bg-[#0B0F19] border border-[#2A374F] rounded-lg">
          <div className="text-[11px] font-mono text-slate-400 uppercase">
            Required Docks
          </div>
          <div className="text-xl font-headline font-bold text-white mt-1">
            {docks} {docks === 1 ? 'Unit' : 'Units'}
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
            Automated coverage
          </div>
        </div>

        <div className="p-3 bg-[#0B0F19] border border-[#2A374F] rounded-lg">
          <div className="text-[11px] font-mono text-slate-400 uppercase">
            Risk Reduction
          </div>
          <div className="text-xl font-headline font-bold text-emerald-400 mt-1">
            {riskReduction}
          </div>
          <div className="text-[10px] text-slate-500 font-mono mt-0.5">
            Outage &amp; ignition safety
          </div>
        </div>
      </div>

      {/* Federal Grant Net CapEx Pill */}
      <div className="p-3.5 bg-[#161F30] border border-[#2A374F] rounded-lg flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-[11px] font-mono text-slate-300 uppercase">
            Effective Hardware CapEx / Base
          </span>
          <span className="text-xs text-slate-400 font-mono">
            Regular: $35,000
          </span>
        </div>
        <div className="text-right">
          <span className="text-lg font-headline font-bold text-emerald-400">
            ${Math.round(effectiveCapex / docks).toLocaleString()}
          </span>
          <span className="block text-[10px] font-mono text-slate-400">
            {grantActive ? 'w/ 75% Sec. 40101(d) Grant' : 'Standard CapEx Rate'}
          </span>
        </div>
      </div>

      <button
        type="button"
        onClick={onOpenProposalPackage}
        className="w-full py-3 rounded-lg bg-[#00E5FF] text-[#0B0F19] font-headline font-bold text-sm hover:bg-white transition-all shadow-[0_0_20px_rgba(0,229,255,0.3)] flex items-center justify-center gap-2 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
          download_done
        </span>
        <span>Lock In Grant Proposal Package</span>
      </button>
    </div>
  );
});

YieldMetricsCard.displayName = 'YieldMetricsCard';

// Performance optimization: Memoized Executive Board Brief section isolates static deliverable copy from range slider state changes
interface ExecutiveBoardBriefSectionProps {
  onSubmit: (cleanEmail: string) => void;
}

const ExecutiveBoardBriefSection: React.FC<ExecutiveBoardBriefSectionProps> = React.memo(({ onSubmit }) => {
  return (
    <div
      id="exec-summary-box"
      className="bg-gradient-to-r from-[#161F30] to-[#0E1626] border-2 border-[#00E5FF]/40 rounded-xl p-6 sm:p-8 shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-6"
    >
      <div className="max-w-2xl">
        <span className="text-xs font-mono text-[#00E5FF] font-bold uppercase tracking-wider">
          Board-Ready Deliverable
        </span>
        <h3 className="text-2xl font-headline font-bold text-white mt-1">
          Generate Your Cooperative Board Economic Brief
        </h3>
        <p className="text-sm text-slate-300 mt-2 font-mono leading-relaxed">
          Receive a customized 4-page PDF complete with your specific line mileage ROI breakdown, regulatory Part 108 readiness timeline, and pre-filled Section 40101(d) grant application worksheets.
        </p>
      </div>

      <BoardBriefForm onSubmit={onSubmit} />
    </div>
  );
});

ExecutiveBoardBriefSection.displayName = 'ExecutiveBoardBriefSection';

// Performance optimization: Memoized component isolates 3-year cumulative cost benchmark card tree from high-frequency range slider ticks (60–120Hz) in ModelerScreen
interface CostBenchmarkSectionProps {
  helicopter3Yr: number;
  manualUav3Yr: number;
  aeroDock3YrTotal: number;
  effectiveCapex: number;
  docks: number;
  aeroDockBarPct: number;
  manualUavBarPct: number;
  grantActive: boolean;
}

const CostBenchmarkSection: React.FC<CostBenchmarkSectionProps> = React.memo(({
  helicopter3Yr,
  manualUav3Yr,
  aeroDock3YrTotal,
  effectiveCapex,
  docks,
  aeroDockBarPct,
  manualUavBarPct,
  grantActive,
}) => {
  return (
    <div id="benchmark-section" className="bg-[#161F30] border border-[#2A374F] rounded-xl p-6 lg:p-8 flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#2A374F] pb-4">
        <div>
          <span className="text-xs font-mono text-[#00E5FF] uppercase tracking-wider">
            Financial Modeling // 36-Month Horizon
          </span>
          <h2 className="text-2xl font-headline font-bold text-white mt-1">
            3-Year Cumulative Cost Benchmark
          </h2>
          <p className="text-xs md:text-sm text-slate-400 mt-1 font-mono">
            Directly comparing contracted helicopter crews, manual pilot dispatches, and AeroDock autonomous infrastructure.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-red-400/80 rounded" />
            Contracted Rotor
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-amber-400/80 rounded" />
            Manual UAV
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 bg-[#00E5FF] rounded" />
            AeroDock DiaB
          </span>
        </div>
      </div>

      {/* Comparative Visual Bars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
        {/* Card 1: Contracted Helicopter Crews */}
        <HelicopterCostCard helicopter3Yr={helicopter3Yr} />

        {/* Card 2: Manual Pilot Dispatches */}
        <ManualUavCostCard manualUav3Yr={manualUav3Yr} manualUavBarPct={manualUavBarPct} />

        {/* Card 3: AeroDock Autonomous DiaB */}
        <AeroDockCostCard
          aeroDock3YrTotal={aeroDock3YrTotal}
          effectiveCapex={effectiveCapex}
          docks={docks}
          aeroDockBarPct={aeroDockBarPct}
          grantActive={grantActive}
        />
      </div>
    </div>
  );
});

CostBenchmarkSection.displayName = 'CostBenchmarkSection';

// Memoized to isolate modeler calculations and slider interactions from external App state updates
export const ModelerScreen: React.FC<ModelerScreenProps> = React.memo(({
  initialProfile,
  onOpenBoardBriefModal,
  onOpenGrantChecklistModal,
  onOpenProposalPackageModal,
}) => {
  // Performance optimization: Lazily initialize state to match initialProfile prop, eliminating redundant initial mount re-renders
  const [profile, setProfile] = useState<InfrastructureProfile>(initialProfile || 'coop');
  const [miles, setMiles] = useState<number>(() => getInitialDefaults(initialProfile).miles);
  const [spend, setSpend] = useState<number>(() => getInitialDefaults(initialProfile).spend);
  const [threat, setThreat] = useState<ThreatVector>('vegetation');
  const [grantActive, setGrantActive] = useState<boolean>(true);

  const handleToggleGrant = React.useCallback((active: boolean) => {
    setGrantActive(active);
  }, []);

  const handleProfileSelect = React.useCallback((p: InfrastructureProfile) => {
    setProfile(p);
    if (p === 'coop') {
      setMiles(1850);
      setSpend(240000);
    } else if (p === 'solar') {
      setMiles(45);
      setSpend(160000);
    } else if (p === 'iou') {
      setMiles(3600);
      setSpend(480000);
    }
  }, []);

  const handleThreatSelect = React.useCallback((t: ThreatVector) => {
    setThreat(t);
  }, []);

  const handleMilesChange = React.useCallback((m: number) => {
    setMiles(m);
  }, []);

  const handleSpendChange = React.useCallback((s: number) => {
    setSpend(s);
  }, []);

  // Performance optimization: Only execute handleProfileSelect when initialProfile changes post-mount
  const prevInitialProfileRef = React.useRef(initialProfile);
  React.useEffect(() => {
    if (initialProfile && initialProfile !== prevInitialProfileRef.current) {
      prevInitialProfileRef.current = initialProfile;
      handleProfileSelect(initialProfile);
    }
  }, [initialProfile]);

  // Dynamic calculations matching exact formulas
  const calculations = useMemo(() => {
    // Docks required: approx 1 dock per 900-950 miles, or per 25-30 MW solar
    const docks = getRequiredDocks(profile, miles);

    const threeYearBaseline = spend * 3;

    // AeroDock CapEx: $35,000 per base station
    const baseCapex = docks * 35000;
    const grantMatchRate = grantActive ? 0.75 : 0.0;
    const grantOffset = baseCapex * grantMatchRate;
    const effectiveCapex = baseCapex - grantOffset;

    // SaaS: $8,000 per dock / year = $24,000 per dock for 3 years
    const recurringSaaSAnnual = docks * 8000;
    const recurringSaaS3Yr = recurringSaaSAnnual * 3;
    const aeroDock3YrTotal = effectiveCapex + recurringSaaS3Yr;

    const netSavings = Math.max(0, threeYearBaseline - aeroDock3YrTotal);
    const savingsPct = threeYearBaseline > 0 ? Math.min(84, Math.round((netSavings / threeYearBaseline) * 100)) : 0;

    // Payback in months ('N/A' when recurring SaaS meets or exceeds annual spend)
    const paybackMonths = calculatePaybackMonths(effectiveCapex, spend, recurringSaaSAnnual);

    // Threat risk reduction
    let riskReduction = '94.2%';
    if (threat === 'wildfire') riskReduction = '96.4%';
    else if (threat === 'vegetation') riskReduction = '94.2%';
    else if (threat === 'storm') riskReduction = '91.8%';
    else if (threat === 'thermography') riskReduction = '98.1%';

    // Comparative benchmarks
    const helicopter3Yr = Math.round(spend * 2.25);
    const manualUav3Yr = Math.round(spend * 1.2);

    const aeroDockBarPct = Math.min(
      65,
      Math.max(14, helicopter3Yr > 0 ? Math.round((aeroDock3YrTotal / helicopter3Yr) * 100) : 14)
    );

    // Performance optimization: Pre-compute manual UAV bar percentage inside useMemo to eliminate inline division during 60-120Hz slider movement
    const manualUavBarPct = helicopter3Yr > 0 ? Math.round((manualUav3Yr / helicopter3Yr) * 100) : 0;

    return {
      docks,
      baseCapex,
      grantOffset,
      effectiveCapex,
      recurringSaaSAnnual,
      recurringSaaS3Yr,
      aeroDock3YrTotal,
      threeYearBaseline,
      netSavings,
      savingsPct,
      paybackMonths,
      riskReduction,
      helicopter3Yr,
      manualUav3Yr,
      aeroDockBarPct,
      manualUavBarPct,
    };
  }, [profile, miles, spend, threat, grantActive]);

  const milesLabel =
    profile === 'coop'
      ? 'Distribution Line Footprint'
      : profile === 'solar'
      ? 'Solar Array Capacity (MW dc)'
      : 'Transmission & Substation Miles';

  const milesBadge =
    profile === 'solar'
      ? `${miles.toLocaleString()} MW`
      : `${miles.toLocaleString()} mi`;

  const minMiles = profile === 'coop' ? 500 : profile === 'solar' ? 10 : 1000;
  const maxMiles = profile === 'coop' ? 5000 : profile === 'solar' ? 300 : 10000;
  const stepMiles = profile === 'solar' ? 5 : 50;

  // Performance optimization: Ref to hold latest model state for stable callback references to prevent child component re-renders during high-frequency range slider dragging
  const modelDataRef = React.useRef({
    profile,
    miles,
    spend,
    calculations,
    onOpenBoardBriefModal,
    onOpenProposalPackageModal,
  });
  modelDataRef.current = {
    profile,
    miles,
    spend,
    calculations,
    onOpenBoardBriefModal,
    onOpenProposalPackageModal,
  };

  const handleDownloadBriefSubmit = React.useCallback((cleanEmail: string) => {
    const {
      profile: currentProfile,
      miles: currentMiles,
      spend: currentSpend,
      calculations: currentCalcs,
      onOpenBoardBriefModal: openModal,
    } = modelDataRef.current;

    openModal({
      profile:
        currentProfile === 'coop'
          ? 'Rural Electric Cooperative'
          : currentProfile === 'solar'
          ? 'Community Solar Portfolio'
          : 'Investor-Owned / G&T Utility',
      milesOrCapacity: currentMiles,
      annualSpend: currentSpend,
      savings: currentCalcs.netSavings,
      paybackMonths: currentCalcs.paybackMonths,
      grantOffset: currentCalcs.grantOffset,
      docks: currentCalcs.docks,
      email: cleanEmail,
    });
  }, []);

  const handleOpenProposalPackage = React.useCallback(() => {
    const {
      profile: currentProfile,
      miles: currentMiles,
      calculations: currentCalcs,
      onOpenProposalPackageModal: openProposalModal,
    } = modelDataRef.current;

    openProposalModal({
      profile:
        currentProfile === 'coop'
          ? 'Electric Cooperative'
          : currentProfile === 'solar'
          ? 'Community Solar'
          : 'IOU / G&T Net',
      miles: currentMiles,
      savings: currentCalcs.netSavings,
      docks: currentCalcs.docks,
      grantOffset: currentCalcs.grantOffset,
      effectiveCapex: currentCalcs.effectiveCapex,
    });
  }, []);

  return (
    <div className="w-full flex flex-col gap-10">
      {/* Top Headline & Context */}
      <ModelerHeader />

      {/* Two-Column Interactive Modeler Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: Parametric Sliders & Input Controls (7 cols) */}
        <div className="lg:col-span-7 flex flex-col gap-6 bg-[#161F30] border border-[#2A374F] p-6 lg:p-8 rounded-xl shadow-2xl">
          <div className="flex items-center justify-between border-b border-[#2A374F] pb-4">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[#00E5FF] text-[22px]" aria-hidden="true">
                tune
              </span>
              <h2 className="text-lg font-headline font-semibold text-white">
                System Parametric Inputs
              </h2>
            </div>
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">
              Live Dynamic Sync
            </span>
          </div>

          {/* Infrastructure Profile Tabs */}
          <InfrastructureProfileTabs
            profile={profile}
            onSelectProfile={handleProfileSelect}
          />

          {/* Slider 1: Line Miles / Assets */}
          <LineMilesSlider
            label={milesLabel}
            badge={milesBadge}
            miles={miles}
            minMiles={minMiles}
            maxMiles={maxMiles}
            stepMiles={stepMiles}
            profile={profile}
            onChangeMiles={handleMilesChange}
          />

          {/* Slider 2: Current Annual Inspection Spend */}
          <InspectionSpendSlider
            spend={spend}
            onChangeSpend={handleSpendChange}
          />

          {/* Threat Vector Select */}
          <ThreatVectorSelect
            threat={threat}
            onSelectThreat={handleThreatSelect}
          />

          {/* Grant Matching Toggles */}
          <GrantMatchingCard
            grantActive={grantActive}
            onToggleGrant={handleToggleGrant}
          />
        </div>

        {/* RIGHT: Calculated Financial Model & Yield Cards (5 cols) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <YieldMetricsCard
            netSavings={calculations.netSavings}
            savingsPct={calculations.savingsPct}
            paybackMonths={calculations.paybackMonths}
            grantOffset={calculations.grantOffset}
            docks={calculations.docks}
            riskReduction={calculations.riskReduction}
            effectiveCapex={calculations.effectiveCapex}
            grantActive={grantActive}
            onOpenProposalPackage={handleOpenProposalPackage}
          />
        </div>
      </div>

      {/* 3-Year Cumulative Cost Benchmark Section */}
      <CostBenchmarkSection
        helicopter3Yr={calculations.helicopter3Yr}
        manualUav3Yr={calculations.manualUav3Yr}
        aeroDock3YrTotal={calculations.aeroDock3YrTotal}
        effectiveCapex={calculations.effectiveCapex}
        docks={calculations.docks}
        aeroDockBarPct={calculations.aeroDockBarPct}
        manualUavBarPct={calculations.manualUavBarPct}
        grantActive={grantActive}
      />

      {/* Federal Funding & Grant Qualification Checklist */}
      <GrantQualificationMatrix onOpenGrantChecklistModal={onOpenGrantChecklistModal} />

      {/* Executive Summary & Board Deck Generator CTA */}
      <ExecutiveBoardBriefSection onSubmit={handleDownloadBriefSubmit} />
    </div>
  );
});

ModelerScreen.displayName = 'ModelerScreen';
