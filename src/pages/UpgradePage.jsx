import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Divider, Button } from 'antd';

const MODULES = [
  { id: 'crm',       name: 'CRM',       desc: 'Leads & contacts',    emoji: '🤝', disabled: true },
  { id: 'sales',     name: 'Sales',     desc: 'Pipeline & deals',    emoji: '📈' },
  { id: 'projects',  name: 'Projects',  desc: 'Tasks & timelines',   emoji: '📋' },
  { id: 'hrms',      name: 'HRMS',      desc: 'HR & payroll',        emoji: '👥' },
  { id: 'dos',       name: 'DOS',       desc: 'Docs & office',       emoji: '📄' },
  { id: 'inventory', name: 'Inventory', desc: 'Stock & warehouse',   emoji: '📦' },
  { id: 'erp',       name: 'ERP',       desc: 'Finance & ops',       emoji: '⚙️' },
];

const MODULE_PRICE  = 199;
const USER_BASE     = 5;
const USER_PRICE    = 4;
const STORAGE_BASE  = 10;
const STORAGE_STEP  = 5;
const STORAGE_PRICE = 2;
const NAV_HEIGHT    = 64;

const fmt = (n) => Math.round(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const calcMpe = (b) => b === 'yearly' ? Math.round(MODULE_PRICE * 12 * 0.8) : MODULE_PRICE;
const calcCosts = (sel, b, users, storage) => {
  const mpe = calcMpe(b);
  const eu  = Math.max(0, users - USER_BASE);
  const uc  = b === 'yearly' ? Math.round(eu * USER_PRICE * 12 * 0.8) : eu * USER_PRICE;
  const es  = Math.max(0, storage - STORAGE_BASE);
  const sc  = b === 'yearly'
    ? Math.round((es / STORAGE_STEP) * STORAGE_PRICE * 12 * 0.8)
    : Math.round((es / STORAGE_STEP) * STORAGE_PRICE);
  return { mpe, uc, sc, total: sel.size * mpe + uc + sc, eu, es };
};

const useIsMobile = () => {
  const [isMobile, setIsMobile] = React.useState(window.innerWidth < 768);
  React.useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);
  return isMobile;
};

const StepBtn = ({ onClick, children }) => (
  <button
    onClick={onClick}
    style={S.stepBtn}
    onMouseEnter={e => (e.currentTarget.style.background = '#f1f5f9')}
    onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
  >
    {children}
  </button>
);

const Upgrade = () => {
  const [billing, setBilling]         = useState('yearly');
  const [selected, setSelected]       = useState(new Set());
  const [users, setUsers]             = useState(USER_BASE);
  const [storage, setStorage]         = useState(STORAGE_BASE);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const isMobile = useIsMobile();
  const navigate = useNavigate();

  const toggle = (id) => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const flipBilling = () => setBilling(b => b === 'monthly' ? 'yearly' : 'monthly');

  const c      = calcCosts(selected, billing, users, storage);
  const period = billing === 'yearly' ? '/yr' : '/mo';

  const handleUpgrade = () =>
    navigate('/checkout', {
      state: { selectedModules: [...selected], users, storage, billing, total: c.total },
    });

  /* ── SUMMARY PANEL ── */
  const SummaryPanel = () => (
    <div style={S.summaryCard}>
      <div style={S.sumHeader}>
        <div style={{ fontSize: 14, fontWeight: 700, color: '#fff' }}>Upgrade Summary</div>
        <div style={{ fontSize: 11, color: '#93c5fd', marginTop: 2 }}>
          Billed {billing === 'yearly' ? 'yearly' : 'monthly'}
        </div>
      </div>
      <div style={S.sumBody}>

        {/* Current plan */}
        <div style={S.sumSectionLabel}>Current Plan</div>
        <div style={S.sumLine}>
          <span style={S.sumLineName}>🤝 CRM</span>
          <span style={S.activeBadge}>✓ Active</span>
        </div>

        <Divider style={{ margin: '8px 0' }} />

        {/* New additions */}
        <div style={S.sumSectionLabel}>New Additions</div>
        {selected.size === 0 && c.eu === 0 && c.es === 0 ? (
          <div style={S.emptyMsg}>No modules selected yet</div>
        ) : (
          <>
            {MODULES.filter(m => selected.has(m.id)).map(m => (
              <div key={m.id} style={S.sumLine}>
                <span style={S.sumLineName}>{m.emoji} {m.name}</span>
                <span style={S.sumLineAmt}>₹{fmt(c.mpe)}</span>
              </div>
            ))}
            {c.eu > 0 && (
              <div style={S.sumLine}>
                <span style={S.sumLineName}>Extra users ({c.eu})</span>
                <span style={S.sumLineAmt}>₹{fmt(c.uc)}</span>
              </div>
            )}
            {c.es > 0 && (
              <div style={S.sumLine}>
                <span style={S.sumLineName}>Storage +{c.es} GB</span>
                <span style={S.sumLineAmt}>₹{fmt(c.sc)}</span>
              </div>
            )}
          </>
        )}

        <Divider style={{ margin: '8px 0' }} />

        {/* Total */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 2 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#0f172a' }}>Upgrade total</div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>{billing === 'yearly' ? '/year' : '/month'}</div>
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#0f172a' }}>₹{fmt(c.total)}</div>
        </div>

        {billing === 'yearly' && c.total > 0 && (
          <>
            <div style={{ fontSize: 11, color: '#16a34a', fontWeight: 600, marginBottom: 6 }}>
              ≈ ₹{fmt(Math.round(c.total / 12))}/mo
            </div>
            <div style={S.savingsBox}>
              You save ₹{fmt(Math.round(c.total / 0.8 - c.total))} vs monthly
            </div>
          </>
        )}

        <Button
          type="primary"
          block
          disabled={selected.size === 0}
          onClick={handleUpgrade}
          style={{
            marginTop: 8,
            height: 40,
            borderRadius: 10,
            fontSize: 13,
            fontWeight: 700,
            border: 'none',
            background: selected.size === 0
              ? '#e2e8f0'
              : 'linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)',
            color: selected.size === 0 ? '#94a3b8' : '#fff',
            boxShadow: 'none',
          }}
        >
          {selected.size > 0 ? 'Upgrade Now →' : 'Select a module to upgrade'}
        </Button>

        <div style={{ fontSize: 10, color: '#94a3b8', textAlign: 'center', marginTop: 8 }}>
          Free support · Cancel anytime · Secure billing
        </div>
      </div>
    </div>
  );

  /* ── LEFT CONTENT ── */
  const LeftContent = () => (
    <>
      {/* Modules */}
      <div>
        <div style={S.secLabel}>Add Modules — ₹{MODULE_PRICE}/module/month</div>
        <div style={{ ...S.modsGrid, gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)' }}>
          {MODULES.map(m => {
            /* Disabled (current plan) */
            if (m.disabled) {
              return (
                <div key={m.id} title="Already in your plan" style={S.modDisabled}>
                  <div style={{ ...S.checkDot, background: '#11498d' }}>
                    <svg width="7" height="5" viewBox="0 0 7 5" fill="none">
                      <path d="M1 2.5l1.5 1.5L6 1" stroke="#fff" strokeWidth="1.5"
                        strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <span style={{ fontSize: 18, display: 'block', marginBottom: 3 }}>{m.emoji}</span>
                  <span style={S.modName}>{m.name}</span>
                  <span style={S.modDesc}>{m.desc}</span>
                  <span style={S.currentBadge}>Current plan</span>
                </div>
              );
            }

            /* Selectable */
            const sel = selected.has(m.id);
            return (
              <div
                key={m.id}
                onClick={() => toggle(m.id)}
                style={{ ...S.mod, ...(sel ? S.modSel : {}) }}
              >
                <div style={{ ...S.checkDot, ...(sel ? S.checkDotSel : S.checkDotEmpty) }}>
                  {sel && (
                    <svg width="7" height="5" viewBox="0 0 7 5" fill="none">
                      <path d="M1 2.5l1.5 1.5L6 1" stroke="#fff" strokeWidth="1.5"
                        strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </div>
                <span style={{ fontSize: 18, display: 'block', marginBottom: 3 }}>{m.emoji}</span>
                <span style={S.modName}>{m.name}</span>
                <span style={S.modDesc}>{m.desc}</span>
                <span style={{ ...S.modPrice, ...(sel ? S.modPriceSel : {}) }}>
                  ₹{fmt(c.mpe)}{period}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scale */}
      <div>
        <div style={S.secLabel}>Scale</div>
        <div style={{ ...S.scaleGrid, gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr' }}>
          {[
            {
              label: 'Users', sub: `First ${USER_BASE} free`,
              display: users,
              onDec: () => setUsers(u => Math.max(USER_BASE, u - 1)),
              onInc: () => setUsers(u => Math.min(500, u + 1)),
            },
            {
              label: 'Storage', sub: `First ${STORAGE_BASE} GB free`,
              display: `${storage} GB`,
              onDec: () => setStorage(s => Math.max(STORAGE_BASE, s - STORAGE_STEP)),
              onInc: () => setStorage(s => Math.min(500, s + STORAGE_STEP)),
            },
          ].map(item => (
            <div key={item.label} style={S.scaleCard}>
              <div>
                <div style={S.scaleCardLabel}>{item.label}</div>
                <div style={S.scaleCardSub}>{item.sub}</div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <StepBtn onClick={item.onDec}>−</StepBtn>
                <span style={S.stepVal}>{item.display}</span>
                <StepBtn onClick={item.onInc}>+</StepBtn>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );

  /* ══ MOBILE LAYOUT ══ */
  if (isMobile) {
    return (
      <div style={{
        ...S.page,
        padding: '12px 12px 100px',
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #dff3ff 0%, #f8fbff 60%, #ffffff 100%)',
      }}>

        {/* Toggle */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
          <div style={S.toggleWrap}>
            <span style={{ ...S.toggleLabel, ...(billing === 'monthly' ? S.toggleOn : {}) }}>Monthly</span>
            <div onClick={flipBilling} style={{ ...S.track, ...(billing === 'yearly' ? S.trackOn : {}) }}>
              <div style={{ ...S.thumb, ...(billing === 'yearly' ? S.thumbOn : {}) }} />
            </div>
            <span style={{ ...S.toggleLabel, ...(billing === 'yearly' ? S.toggleOn : {}) }}>Yearly</span>
            {billing === 'yearly' && <span style={S.saveBadge}>Save 20%</span>}
          </div>
        </div>

        {/* Modules + Scale card */}
        <div style={{
          background: '#fff', borderRadius: 14,
          border: '0.5px solid #2f80d1', padding: 12,
          display: 'flex', flexDirection: 'column', gap: 14,
        }}>
          <LeftContent />
        </div>

        {/* Sticky bottom bar */}
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          background: '#fff', borderTop: '0.5px solid #e2e8f0',
          padding: '10px 16px', zIndex: 100,
          boxShadow: '0 -4px 20px rgba(0,0,0,0.08)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 11, color: '#94a3b8' }}>
                {selected.size > 0
                  ? `${selected.size} module${selected.size > 1 ? 's' : ''} selected`
                  : 'No modules selected'}
              </div>
              <div style={{ fontSize: 20, fontWeight: 700, color: '#0f172a' }}>
                ₹{fmt(c.total)}
                <span style={{ fontSize: 11, color: '#94a3b8', fontWeight: 400 }}>{period}</span>
              </div>
            </div>
            <button
              onClick={() => setSummaryOpen(true)}
              style={{
                fontSize: 11, fontWeight: 600, color: '#11498d',
                background: '#eff6ff', border: '0.5px solid #bfdbfe',
                borderRadius: 8, padding: '5px 12px', cursor: 'pointer',
              }}
            >
              View summary
            </button>
          </div>
          <Button
            type="primary"
            block
            disabled={selected.size === 0}
            onClick={handleUpgrade}
            style={{
              height: 42, borderRadius: 10, fontSize: 13, fontWeight: 700,
              border: 'none',
              background: selected.size === 0
                ? '#e2e8f0'
                : 'linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)',
              color: selected.size === 0 ? '#94a3b8' : '#fff',
              boxShadow: 'none',
            }}
          >
            {selected.size > 0 ? 'Upgrade Now →' : 'Select a module to upgrade'}
          </Button>
        </div>

        {/* Summary drawer */}
        {summaryOpen && (
          <div
            onClick={() => setSummaryOpen(false)}
            style={{
              position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)',
              zIndex: 200, display: 'flex', alignItems: 'flex-end',
            }}
          >
            <div
              onClick={e => e.stopPropagation()}
              style={{
                width: '100%', background: '#fff',
                borderRadius: '16px 16px 0 0', padding: 16,
                maxHeight: '80vh', overflowY: 'auto',
              }}
            >
              <div style={{ width: 36, height: 4, background: '#e2e8f0', borderRadius: 2, margin: '0 auto 14px' }} />
              <SummaryPanel />
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ══ DESKTOP LAYOUT ══ */
  return (
    <div style={{ ...S.page }}>
      <div style={S.card}>

        {/* HEADER */}
        <div style={S.header}>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <div style={S.toggleWrap}>
              <span style={{ ...S.toggleLabel, ...(billing === 'monthly' ? S.toggleOn : {}) }}>Monthly</span>
              <div onClick={flipBilling} style={{ ...S.track, ...(billing === 'yearly' ? S.trackOn : {}) }}>
                <div style={{ ...S.thumb, ...(billing === 'yearly' ? S.thumbOn : {}) }} />
              </div>
              <span style={{ ...S.toggleLabel, ...(billing === 'yearly' ? S.toggleOn : {}) }}>Yearly</span>
              {billing === 'yearly' && <span style={S.saveBadge}>Save 20%</span>}
            </div>
          </div>
        </div>

        {/* BODY */}
        <div style={S.body}>
          <div style={S.left}>
            <LeftContent />
          </div>
          <div style={S.right}>
            <SummaryPanel />
          </div>
        </div>

      </div>
    </div>
  );
};

const S = {
  page: {
    padding: '12px 20px 20px',
    marginTop: NAV_HEIGHT,
    minHeight: `calc(100vh - ${NAV_HEIGHT}px)`,
    fontFamily: "'Inter', 'Poppins', sans-serif",
    boxSizing: 'border-box',
  },
  card: {
    height: `calc(100vh - ${NAV_HEIGHT + 44}px)`,
    border: '0.5px solid #e2e8f0',
    background: 'linear-gradient(180deg, #dff3ff 0%, #f8fbff 60%, #ffffff 100%)',
    borderRadius: 14,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
    marginTop: 25,
  },
  header: {
    padding: '12px 16px',
    borderBottom: '0.5px solid #e2e8f0',
    display: 'grid',
    gridTemplateColumns: '1fr auto 1fr',
    alignItems: 'center',
  },
  toggleWrap:  { display: 'flex', alignItems: 'center', gap: 7 },
  toggleLabel: { fontSize: 12, fontWeight: 500, color: '#94a3b8', cursor: 'pointer', transition: 'color .15s' },
  toggleOn:    { color: '#0f172a', fontWeight: 700 },
  track: {
    width: 40, height: 22, borderRadius: 11,
    border: '0.5px solid #e2e8f0', background: '#f1f5f9',
    cursor: 'pointer', position: 'relative', transition: 'background .2s', flexShrink: 0,
  },
  trackOn: {
    background: 'linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)',
    border: '0.5px solid #0b1d3a',
  },
  thumb: {
    position: 'absolute', top: 3, left: 3,
    width: 14, height: 14, borderRadius: '50%',
    background: '#fff', transition: 'left .2s', boxShadow: '0 1px 3px rgba(0,0,0,.2)',
  },
  thumbOn: { left: 21 },
  saveBadge: {
    fontSize: 10, fontWeight: 700, padding: '3px 10px', borderRadius: 20,
    background: 'linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)',
    color: '#fff',
  },
  body: {
    display: 'grid',
    gridTemplateColumns: '70% 30%',
    flex: 1,
    overflow: 'hidden',
  },
  left: {
    padding: '12px 14px',
    borderRight: '0.5px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    gap: 12,
    overflowY: 'auto',
  },
  right: {
    padding: '12px 14px',
    overflowY: 'auto',
    alignSelf: 'start',
    height: '100%',
    width: '100%',
  },
  secLabel: {
    fontSize: 10, fontWeight: 700, letterSpacing: '0.07em',
    textTransform: 'uppercase', color: '#94a3b8', marginBottom: 7,
  },
  modsGrid: { display: 'grid', gap: 6 },
  mod: {
    border: '0.5px solid #d0d3d6', borderRadius: 9, padding: '8px 6px 6px',
    cursor: 'pointer', textAlign: 'center', transition: 'all .15s',
    userSelect: 'none', position: 'relative',
  },
  modSel: { background: '#f0fdf4', border: '0.5px solid #16a34a' },
  modDisabled: {
    border: '0.5px solid #d0d3d6', borderRadius: 9, padding: '8px 6px 6px',
    textAlign: 'center', userSelect: 'none', position: 'relative',
    background: '#f8fafc', opacity: 0.82, cursor: 'not-allowed',
  },
  checkDot: {
    position: 'absolute', top: 4, right: 4, width: 12, height: 12,
    borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  checkDotSel:   { background: '#16a34a' },
  checkDotEmpty: { background: '#fff', border: '1.5px solid #cbd5e1' },
  modName:     { fontSize: 11, fontWeight: 700, color: '#0f172a', display: 'block' },
  modDesc:     { fontSize: 10, color: '#94a3b8', display: 'block', marginTop: 1 },
  modPrice:    { fontSize: 10, fontWeight: 700, color: '#94a3b8', display: 'block', marginTop: 3 },
  modPriceSel: { color: '#15803d' },
  currentBadge: {
    display: 'inline-block', marginTop: 4,
    background: '#dbeafe', color: '#1e40af',
    fontSize: 9, fontWeight: 700,
    padding: '2px 7px', borderRadius: 20,
  },
  scaleGrid: { display: 'grid', gap: 8 },
  scaleCard: {
    border: '0.5px solid #e2e8f0', borderRadius: 9, padding: '9px 12px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  scaleCardLabel: { fontSize: 12, fontWeight: 600, color: '#0f172a' },
  scaleCardSub:   { fontSize: 10, color: '#94a3b8', marginTop: 1 },
  stepBtn: {
    width: 26, height: 26, borderRadius: 7, border: '0.5px solid #e2e8f0',
    background: '#fff', cursor: 'pointer', fontSize: 15, fontWeight: 700,
    color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'inherit', transition: 'background .12s', flexShrink: 0,
  },
  stepVal: { fontSize: 13, fontWeight: 700, color: '#0f172a', minWidth: 42, textAlign: 'center' },
  summaryCard: {
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    overflow: 'hidden',
    background: '#fff',
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
  },
  sumHeader: {
    background: 'linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)',
    padding: '14px 16px',
    borderRadius: '14px 14px 0 0',
  },
  sumBody:  { padding: '10px 12px' },
  sumSectionLabel: {
    fontSize: 10, fontWeight: 700, color: '#94a3b8',
    letterSpacing: '0.07em', textTransform: 'uppercase', marginBottom: 5,
  },
  emptyMsg: { fontSize: 12, color: '#94a3b8', textAlign: 'center', padding: '10px 0' },
  sumLine: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '4px 0', borderBottom: '0.5px solid #f1f5f9',
    fontSize: 12, color: '#64748b', gap: 8,
  },
  sumLineName: {
    flex: 1, whiteSpace: 'nowrap', overflow: 'hidden',
    textOverflow: 'ellipsis', color: '#475569', fontSize: 12,
  },
  sumLineAmt: { fontWeight: 700, color: '#0f172a', fontSize: 12, flexShrink: 0 },
  activeBadge: {
    background: '#f0fdf4', border: '1px solid #bbf7d0',
    color: '#15803d', fontSize: 9, fontWeight: 700,
    padding: '2px 8px', borderRadius: 20,
  },
  savingsBox: {
    marginBottom: 4,
    background: '#f0fdf4', border: '1px solid #bbf7d0',
    borderRadius: 8, padding: '6px 10px',
    fontSize: 10, color: '#15803d', fontWeight: 600, textAlign: 'center',
  },
};

export default Upgrade;