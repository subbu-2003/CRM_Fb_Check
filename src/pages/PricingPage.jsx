import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Divider, Button, Spin, Modal } from 'antd';
import instance from '../Axios';
import IndustryCreate from '../pages/IndustryCreate';

const USER_BASE     = 5;
const USER_PRICE    = 4;
const STORAGE_BASE  = 10;
const STORAGE_STEP  = 5;
const STORAGE_PRICE = 2;
const NAV_HEIGHT    = 64;

// Emoji map keyed by featureCode
const EMOJI_MAP = {
  CRM:       { emoji: '🤝', desc: 'Leads & contacts' },
  SALES:     { emoji: '📈', desc: 'Pipeline & deals' },
  PROJECTS:  { emoji: '📋', desc: 'Tasks & timelines' },
  HRMS:      { emoji: '👥', desc: 'HR & payroll' },
  DOS:       { emoji: '📄', desc: 'Docs & office' },
  INVENTORY: { emoji: '📦', desc: 'Stock & warehouse' },
  ERP:       { emoji: '⚙️', desc: 'Finance & ops' },
};

const fmt = (n) => Math.round(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });

const calcMpe = (m, b) =>
    b === 'yearly' ? (m.yearlyPrice ?? 0) : (m.monthlyPrice ?? 0);


const calcCosts = (sel, modules, b, users, storage) => {
  const eu = Math.max(0, users - USER_BASE);
  const uc = b === 'yearly' ? Math.round(eu * USER_PRICE * 12 * 0.8) : eu * USER_PRICE;
  const es = Math.max(0, storage - STORAGE_BASE);
  const sc = b === 'yearly'
    ? Math.round((es / STORAGE_STEP) * STORAGE_PRICE * 12 * 0.8)
    : Math.round((es / STORAGE_STEP) * STORAGE_PRICE);

  const modulesTotal = modules
    .filter(m => sel.has(m.id))
    .reduce((sum, m) => {
      const base   = calcMpe(m, b);
      const gstAmt = parseFloat(((base * (m.gstPercent ?? 0)) / 100).toFixed(2));
      return sum + base + gstAmt;
    }, 0);

  return { uc, sc, total: modulesTotal + uc + sc, eu, es };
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

const Pricing = () => {
  const [billing, setBilling]     = useState('monthly');
  const [selected, setSelected]   = useState(new Set());
  const [users, setUsers]         = useState(USER_BASE);
  const [storage, setStorage]     = useState(STORAGE_BASE);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [modules, setModules]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);
  const [createIndustryModal, setCreateIndustryModal] = useState(false);
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();

  // ── Fetch modules (features) from API ──────────────────────────────────────────────
  useEffect(() => {
    const fetchModules = async () => {
      try {
        setLoading(true);

        const res = await instance.get("/Feature/GetAll");
        const data = res.data;

        // Normalize API response into our internal shape
        const normalized = data.map(item => {
          const meta = EMOJI_MAP[item.featureCode] || {
            emoji: "🔧",
            desc: item.featureName
          };

         return {
          id:           item.featureId,
          name:         item.featureName,
          code:         item.featureCode,
          gstPercent:   item.gst ?? 0,          // ← ADD THIS
          monthlyPrice: item.monthlyPrice ?? 0,
          yearlyPrice:  item.yearlyPrice  ?? 0,
          emoji:        meta.emoji,
          desc:         meta.desc,
        };
        });

        setModules(normalized);

      } catch (err) {
        console.error("Failed to fetch modules:", err);
        setError("Failed to load modules. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    fetchModules();
  }, []);

  // Check if modal should open from location state
  useEffect(() => {
    if (location.state?.openCreateIndustryModal) {
      setCreateIndustryModal(true);
    }
  }, [location.state]);

  const toggle = (id) => setSelected(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });

  const flipBilling = () => setBilling(b => b === 'monthly' ? 'yearly' : 'monthly');

  const c      = calcCosts(selected, modules, billing, users, storage);
  const period = billing === 'yearly' ? '/yr' : '/mo';

  const handleGetStarted = () => {
    // Convert selected Set of IDs to array
    const selectedArray = Array.from(selected);
    
    // Store pricing state with feature IDs, not codes
    const selectedModules = modules.filter(m => selected.has(m.id));
    const isTrial = selectedArray.length === 1 &&
    selectedModules[0]?.monthlyPrice === 0 &&
    selectedModules[0]?.yearlyPrice  === 0;

    // const trialEndDate = isTrial
    // ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    // : null;


    // In handleGetStarted, add:
      sessionStorage.setItem('pricingState', JSON.stringify({
        selectedModules: selectedArray,
        selectedModuleNames: selectedModules.map(m => m.name), // ← ADD THIS
        selectedModuleGst:   selectedModules.map(m => ({   // ← ADD
    id:         m.id,
    gstPercent: m.gstPercent ?? 0,
    basePrice:  calcMpe(m, billing),
  })),
        users,
        storage,
        billing,
        total: c.total,
        isTrial,
        // trialEndDate
      }));
    
    console.log("📊 Stored pricingState:", {
      selectedModules: selectedArray,
      users,
      storage,
      billing,
      total: c.total,
       isTrial,
    });
    
    setCreateIndustryModal(true);
  };

  const handleCloseModal = () => {
    setCreateIndustryModal(false);
  };

  /* ── SUMMARY PANEL ──────────────────────────────────────────────────── */
const SummaryPanel = () => {
  // Calculate per-module base totals and combined GST once
  const selectedModules = modules.filter(m => selected.has(m.id));
  
  const moduleLines = selectedModules.map(m => {
    const base   = calcMpe(m, billing);
    const gstAmt = parseFloat(((base * (m.gstPercent ?? 0)) / 100).toFixed(2));
    return { ...m, base, gstAmt };
  });

  const totalBase = moduleLines.reduce((sum, m) => sum + m.base, 0);
  const totalGst  = moduleLines.reduce((sum, m) => sum + m.gstAmt, 0);
  const userStorageExtra = c.uc + c.sc;
  const grandTotal = totalBase + totalGst + userStorageExtra;

  // Dominant GST % label (e.g. "18%" if all same, or "mixed" if different)
  const gstPercents = [...new Set(moduleLines.filter(m => m.gstAmt > 0).map(m => m.gstPercent))];
  const gstLabel = gstPercents.length === 1 ? `${gstPercents[0]}%` : 'applicable';

  return (
    <div style={S.summaryCard}>
      <div style={S.sumHeader}>
        <div style={{ fontSize: 16, fontWeight: 700, color: '#fff' }}>Your Plan Summary</div>
        <div style={{ fontSize: 13, color: '#93c5fd', marginTop: 2 }}>
          Billed {billing === 'yearly' ? 'yearly' : 'monthly'}
        </div>
      </div>
      <div style={S.sumBody}>
        {selected.size === 0 && c.eu === 0 && c.es === 0 ? (
          <div style={S.emptyMsg}>No modules selected yet</div>
        ) : (
          <>
            {/* One line per module — base price only */}
            {moduleLines.map(m => (
              <div key={m.id} style={S.sumLine}>
                <span style={S.sumLineName}>{m.emoji} {m.name}</span>
                <span style={S.sumLineAmt}>₹{fmt(m.base)}</span>
              </div>
            ))}

            {/* Extra users */}
            {c.eu > 0 && (
              <div style={S.sumLine}>
                <span style={S.sumLineName}>Extra users ({c.eu})</span>
                <span style={S.sumLineAmt}>₹{fmt(c.uc)}</span>
              </div>
            )}

            {/* Extra storage */}
            {c.es > 0 && (
              <div style={S.sumLine}>
                <span style={S.sumLineName}>Storage +{c.es} GB</span>
                <span style={S.sumLineAmt}>₹{fmt(c.sc)}</span>
              </div>
            )}

            {/* Subtotal before GST */}
            <div style={{ ...S.sumLine, marginTop: 4 }}>
              <span style={{ ...S.sumLineName, color: '#94a3b8', fontSize: 12 }}>Subtotal</span>
              <span style={{ ...S.sumLineAmt, color: '#94a3b8', fontSize: 12 }}>
                ₹{fmt(totalBase + userStorageExtra)}
              </span>
            </div>

            {/* Single combined GST line */}
           {totalGst > 0 && (() => {
  const cgst = parseFloat((totalGst / 2).toFixed(2));
  const sgst = parseFloat((totalGst / 2).toFixed(2));
  const halfPct = gstPercents.length === 1 ? `${gstPercents[0] / 2}%` : 'applicable';

  return (
    <>
      <div style={{ ...S.sumLine }}>
        <span style={{ ...S.sumLineName, fontSize: 13 }}>
          CGST ({halfPct})
        </span>
        <span style={{ ...S.sumLineAmt, fontSize: 13, color: '#94a3b8' }}>
          +₹{cgst.toFixed(2)}
        </span>
      </div>
      <div style={{ ...S.sumLine, borderBottom: 'none' }}>
        <span style={{ ...S.sumLineName, fontSize: 13 }}>
          SGST ({halfPct})
        </span>
        <span style={{ ...S.sumLineAmt, fontSize: 13, color: '#94a3b8' }}>
          +₹{sgst.toFixed(2)}
        </span>
      </div>
    </>
  );
})()}
          </>
        )}

        <Divider style={{ margin: '12px 0' }} />

        {/* Total */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 2 }}>
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#0f172a' }}>Total</div>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>
              {billing === 'yearly' ? '/year (incl. GST)' : '/month (incl. GST)'}
            </div>
          </div>
          <div style={{ fontSize: 30, fontWeight: 700, color: '#0f172a' }}>
            ₹{grandTotal.toFixed(2)}
          </div>
        </div>

        {billing === 'yearly' && grandTotal > 0 && (
          <div style={{ fontSize: 12, color: '#16a34a', fontWeight: 600, marginBottom: 8 }}>
            ≈ ₹{fmt(Math.round(grandTotal / 12))}/mo · saves ₹{fmt(Math.round(grandTotal / 0.8 - grandTotal))}
          </div>
        )}

        <Button
          type="primary"
          block
          disabled={selected.size === 0}
          onClick={handleGetStarted}
          style={{
            marginTop: 8,
            height: 44,
            borderRadius: 10,
            fontSize: 15,
            fontWeight: 700,
            border: 'none',
            background: selected.size === 0
              ? '#e2e8f0'
              : 'linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)',
            color: selected.size === 0 ? '#94a3b8' : '#fff',
            boxShadow: 'none',
          }}
        >
          {selected.size > 0 ? 'Get started →' : 'Select a module to continue'}
        </Button>

        <div style={{ fontSize: 12, color: '#94a3b8', textAlign: 'center', marginTop: 10 }}>
          Free support · Cancel anytime · Secure billing
        </div>
      </div>
    </div>
  );
};

  /* ── LEFT CONTENT ───────────────────────────────────────────────────── */
  const LeftContent = () => {
    if (loading) {
      return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 160 }}>
          <Spin size="large" />
        </div>
      );
    }

    if (error) {
      return (
        <div style={{ textAlign: 'center', color: '#ef4444', fontSize: 14, padding: '20px 0' }}>
          {error}
        </div>
      );
    }

    return (
      <>
        {/* Modules */}
        <div>
          <div style={S.secLabel}>Modules — per module/month</div>
          <div style={{ ...S.modsGrid, gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)' }}>
            {modules.map(m => {
              const sel = selected.has(m.id);
              const mpe = calcMpe(m, billing);
              return (
                <div
                  key={m.id}
                  onClick={() => toggle(m.id)}
                  style={{ ...S.mod, ...(sel ? S.modSel : {}) }}
                >
                  {sel && (
                    <div style={S.checkDot}>
                      <svg width="7" height="5" viewBox="0 0 7 5" fill="none">
                        <path d="M1 2.5l1.5 1.5L6 1" stroke="#fff" strokeWidth="1.5"
                          strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                  )}
                  <span style={{ fontSize: 22, display: 'block', marginBottom: 4 }}>{m.emoji}</span>
                  <span style={S.modName}>{m.name}</span>
                  <span style={S.modDesc}>{m.desc}</span>
                  <span style={{ ...S.modPrice, ...(sel ? S.modPriceSel : {}) }}>
                      {(m.monthlyPrice === 0 && m.yearlyPrice === 0) ? 'Free' : `₹${fmt(mpe)}${period}`}
                    </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Scale */}
        {/* <div>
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
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <StepBtn onClick={item.onDec}>−</StepBtn>
                  <span style={S.stepVal}>{item.display}</span>
                  <StepBtn onClick={item.onInc}>+</StepBtn>
                </div>
              </div>
            ))}
          </div>
        </div> */}
      </>
    );
  };

  /* ══ MOBILE LAYOUT ══════════════════════════════════════════════════════ */
  if (isMobile) {
    return (
      <div style={{
        ...S.page,
        padding: '12px 12px 110px',
        minHeight: '100vh',
        background: 'linear-gradient(180deg, #dff3ff 0%, #f8fbff 60%, #ffffff 100%)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
          <div style={S.toggleWrap}>
            <span style={{ ...S.toggleLabel, ...(billing === 'monthly' ? S.toggleOn : {}) }}>Monthly</span>
            <div onClick={flipBilling} style={{ ...S.track, ...(billing === 'yearly' ? S.trackOn : {}) }}>
              <div style={{ ...S.thumb, ...(billing === 'yearly' ? S.thumbOn : {}) }} />
            </div>
            <span style={{ ...S.toggleLabel, ...(billing === 'yearly' ? S.toggleOn : {}) }}>Yearly</span>
            {billing === 'yearly' && <span style={S.saveBadge}>Save 20%</span>}
          </div>
        </div>

        <div style={{
          background: '#fff', borderRadius: 14,
          border: '0.5px solid #2f80d1', padding: 14,
          display: 'flex', flexDirection: 'column', gap: 16,
        }}>
          <LeftContent />
        </div>

        {/* Mobile sticky bottom */}
        <div style={{
          position: 'fixed', bottom: 0, left: 0, right: 0,
          background: '#fff', borderTop: '0.5px solid #e2e8f0',
          padding: '12px 16px', zIndex: 100,
          boxShadow: '0 -4px 20px rgba(0,0,0,0.08)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
            <div>
              <div style={{ fontSize: 13, color: '#94a3b8' }}>
                {selected.size > 0 ? `${selected.size} module${selected.size > 1 ? 's' : ''} selected` : 'No modules selected'}
              </div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#0f172a' }}>
                ₹{fmt(c.total)}<span style={{ fontSize: 13, color: '#94a3b8', fontWeight: 400 }}>{period}</span>
              </div>
            </div>
            <button
              onClick={() => setSummaryOpen(true)}
              style={{
                fontSize: 13, fontWeight: 600, color: '#11498d',
                background: '#eff6ff', border: '0.5px solid #bfdbfe',
                borderRadius: 8, padding: '6px 14px', cursor: 'pointer',
              }}
            >
              View summary
            </button>
          </div>
          <Button
            type="primary"
            block
            disabled={selected.size === 0}
            onClick={handleGetStarted}
            style={{
              height: 44, borderRadius: 10, fontSize: 15, fontWeight: 700,
              border: 'none',
              background: selected.size === 0
                ? '#e2e8f0'
                : 'linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)',
              color: selected.size === 0 ? '#94a3b8' : '#fff',
              boxShadow: 'none',
            }}
          >
            {selected.size > 0 ? 'Get started →' : 'Select a module to continue'}
          </Button>
        </div>

        {/* Mobile summary drawer */}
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

        {/* Create Industry Modal */}
        <Modal
          title={null}
          open={createIndustryModal}
          onCancel={handleCloseModal}
          footer={null}
          width={isMobile ? '100%' : 680}
          bodyStyle={{ padding: 0 }}
          style={isMobile ? { top: 0 } : {}}
          closable={true}
        >
       // Mobile modal
<IndustryCreate 
  onClose={handleCloseModal} 
  isTrial={
    selected.size === 1 &&
    modules.find(m => selected.has(m.id))?.monthlyPrice === 0 &&
    modules.find(m => selected.has(m.id))?.yearlyPrice  === 0
  }
/>
          
        </Modal>
      </div>
    );
  }

  /* ══ DESKTOP LAYOUT ═════════════════════════════════════════════════════ */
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

          {/* LEFT */}
          <div style={S.left}>
            <LeftContent />
          </div>

          {/* RIGHT */}
          <div style={S.right}>
            <SummaryPanel />
          </div>

        </div>
      </div>

      {/* Create Industry Modal */}
      <Modal
        title={null}
        open={createIndustryModal}
        onCancel={handleCloseModal}
        footer={null}
        width={680}
        bodyStyle={{ padding: 0 }}
        closable={true}
      >
         <IndustryCreate onClose={handleCloseModal} isTrial={
  selected.size === 1 &&
  modules.find(m => selected.has(m.id))?.monthlyPrice === 0 &&
  modules.find(m => selected.has(m.id))?.yearlyPrice  === 0
} />
      </Modal>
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
    padding: '14px 16px',
    borderBottom: '0.5px solid #e2e8f0',
    display: 'grid',
    gridTemplateColumns: '1fr auto 1fr',
    alignItems: 'center',
  },
  toggleWrap:  { display: 'flex', alignItems: 'center', gap: 8 },
  toggleLabel: { fontSize: 15, fontWeight: 500, color: '#94a3b8', cursor: 'pointer', transition: 'color .15s' },
  toggleOn:    { color: '#0f172a', fontWeight: 700 },
  track: {
    width: 42, height: 24, borderRadius: 12,
    border: '0.5px solid #e2e8f0', background: '#f1f5f9',
    cursor: 'pointer', position: 'relative', transition: 'background .2s', flexShrink: 0,
  },
  trackOn: {
    background: 'linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)',
    border: '0.5px solid #0b1d3a',
  },
  thumb: {
    position: 'absolute', top: 3, left: 3,
    width: 16, height: 16, borderRadius: '50%',
    background: '#fff', transition: 'left .2s', boxShadow: '0 1px 3px rgba(0,0,0,.2)',
  },
  thumbOn: { left: 22 },
  saveBadge: {
    fontSize: 12, fontWeight: 700, padding: '4px 12px', borderRadius: 20,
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
    padding: '14px 16px',
    borderRight: '0.5px solid #e2e8f0',
    display: 'flex',
    flexDirection: 'column',
    gap: 14,
    overflowY: 'auto',
  },
  right: {
    padding: '14px 16px',
    overflowY: 'auto',
    alignSelf: 'start',
    height: '100%',
    width: '100%',
  },
  secLabel: {
    fontSize: 12, fontWeight: 700, letterSpacing: '0.07em',
    textTransform: 'uppercase', color: '#94a3b8', marginBottom: 8,
  },
  modsGrid: { display: 'grid', gap: 8 },
  mod: {
    border: '0.5px solid #d0d3d6', borderRadius: 10, padding: '10px 8px 8px',
    cursor: 'pointer', textAlign: 'center', transition: 'all .15s',
    userSelect: 'none', position: 'relative',
  },
  modSel: { background: '#f0fdf4', border: '0.5px solid #16a34a' },
  checkDot: {
    position: 'absolute', top: 5, right: 5, width: 14, height: 14,
    borderRadius: '50%', background: '#16a34a',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  modName:     { fontSize: 14, fontWeight: 700, color: '#0f172a', display: 'block' },
  modDesc:     { fontSize: 12, color: '#94a3b8', display: 'block', marginTop: 2 },
  modPrice:    { fontSize: 12, fontWeight: 700, color: '#94a3b8', display: 'block', marginTop: 4 },
  modPriceSel: { color: '#15803d' },
  scaleGrid:   { display: 'grid', gap: 10 },
  scaleCard: {
    border: '0.5px solid #e2e8f0', borderRadius: 10, padding: '12px 14px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  scaleCardLabel: { fontSize: 15, fontWeight: 600, color: '#0f172a' },
  scaleCardSub:   { fontSize: 12, color: '#94a3b8', marginTop: 2 },
  stepBtn: {
    width: 30, height: 30, borderRadius: 8, border: '0.5px solid #e2e8f0',
    background: '#fff', cursor: 'pointer', fontSize: 17, fontWeight: 700,
    color: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center',
    fontFamily: 'inherit', transition: 'background .12s', flexShrink: 0,
  },
  stepVal: { fontSize: 15, fontWeight: 700, color: '#0f172a', minWidth: 48, textAlign: 'center' },
  summaryCard: {
    border: '1px solid #e2e8f0',
    borderRadius: 14,
    overflow: 'hidden',
    background: '#fff',
    boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
  },
  sumHeader: {
    background: 'linear-gradient(135deg, #0b1d3a 0%, #11498d 100%)',
    padding: '16px 18px',
    borderRadius: '14px 14px 0 0',
  },
  sumBody:  { padding: '12px 14px' },
  emptyMsg: { fontSize: 14, color: '#94a3b8', textAlign: 'center', padding: '12px 0' },
  sumLine: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
    padding: '5px 0', borderBottom: '0.5px solid #f1f5f9',
    fontSize: 14, color: '#64748b', gap: 8,
  },
  sumLineName: {
    flex: 1, whiteSpace: 'nowrap', overflow: 'hidden',
    textOverflow: 'ellipsis', color: '#475569', fontSize: 14,
  },
  sumLineAmt: { fontWeight: 700, color: '#0f172a', fontSize: 14, flexShrink: 0 },
};

export default Pricing;