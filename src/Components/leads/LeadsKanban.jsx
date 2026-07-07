import React, { useState, useEffect, useRef } from "react";
import { Card, Tag, Input, Spin } from "antd";
import { notification } from "antd";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import instance from "../../Axios";
import { LoadingOutlined } from "@ant-design/icons";

/* ---------- Confetti Canvas ---------- */
const random = (min, max) => Math.random() * (max - min) + min;
const COLORS = ["#6BB6D6", "#0f0138", "#140079", "#4a90c4", "#8ecae6", "#023e8a", "#48cae4", "#ffffff"];

function ConfettiCanvas({ active, onDone }) {
  const canvasRef = useRef(null);
  const animRef   = useRef(null);
  const particles = useRef([]);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width  = window.innerWidth;
    canvas.height = window.innerHeight;

    particles.current = Array.from({ length: 130 }, () => ({
      x: random(0, canvas.width),
      y: random(-canvas.height * 0.3, 0),
      r: random(6, 14),
      color: COLORS[Math.floor(random(0, COLORS.length))],
      speed: random(3, 8),
      wobble: random(0, Math.PI * 2),
      wobbleSpeed: random(0.05, 0.15),
      rotation: random(0, Math.PI * 2),
      rotationSpeed: random(-0.1, 0.1),
      shape: Math.random() > 0.5 ? "rect" : "circle",
      alpha: 1,
    }));

    let frame = 0;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let allDone = true;
      particles.current.forEach((p) => {
        if (p.y < canvas.height + 20) allDone = false;
        p.y += p.speed;
        p.wobble += p.wobbleSpeed;
        p.x += Math.sin(p.wobble) * 2;
        p.rotation += p.rotationSpeed;
        if (frame > 80) p.alpha = Math.max(0, p.alpha - 0.015);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        if (p.shape === "rect") {
          ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.r / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });
      frame++;
      if (allDone || frame > 180) { onDone?.(); return; }
      animRef.current = requestAnimationFrame(draw);
    };
    animRef.current = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animRef.current);
  }, [active]);

  if (!active) return null;
  return (
    <canvas ref={canvasRef} style={{
      position: "fixed", top: 0, left: 0,
      width: "100vw", height: "100vh",
      pointerEvents: "none", zIndex: 9999,
    }} />
  );
}



/* ---------- Won Celebration Modal ---------- */
function WonCelebration({ leadName, visible, onClose }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (visible) {
      setShow(true);
      const t = setTimeout(() => { setShow(false); onClose?.(); }, 3500);
      return () => clearTimeout(t);
    }
  }, [visible]);

  if (!show) return null;

  return (
    <>
      <style>{`
        @keyframes fadeInOverlay { from{opacity:0} to{opacity:1} }
        @keyframes popIn { from{transform:scale(0.4) translateY(40px);opacity:0} to{transform:scale(1) translateY(0);opacity:1} }
        @keyframes bounceStar { 0%{transform:scale(0) rotate(-20deg)} 60%{transform:scale(1.4) rotate(10deg)} 100%{transform:scale(1) rotate(0deg)} }
        @keyframes shimmer { 0%{background-position:-200% center} 100%{background-position:200% center} }
        .won-dismiss-btn:hover { transform: scale(1.06) !important; }
      `}</style>
      <div onClick={() => { setShow(false); onClose?.(); }} style={{
        position: "fixed", inset: 0, background: "rgba(8,8,18,0.75)", zIndex: 9000,
        display: "flex", alignItems: "center", justifyContent: "center",
        animation: "fadeInOverlay 0.3s ease",
      }}>
        <div style={{
          position: "absolute", width: 560, height: 560, borderRadius: "50%",
          background: "radial-gradient(circle, rgba(107,182,214,0.15) 0%, transparent 70%)",
          pointerEvents: "none",
        }} />
        <div onClick={(e) => e.stopPropagation()} style={{
          background: "linear-gradient(145deg, #0a0120, #0f0138)",
          borderRadius: 24, padding: "44px 56px 36px", textAlign: "center",
          boxShadow: "0 40px 100px rgba(0,0,0,0.7), 0 0 0 1px rgba(107,182,214,0.15)",
          animation: "popIn 0.45s cubic-bezier(0.34, 1.56, 0.64, 1)",
          zIndex: 1, minWidth: 340, maxWidth: 420,
        }}>
          <div style={{ fontSize: 80, marginBottom: 4, animation: "bounceStar 0.7s ease 0.2s both", display: "block" }}>🏆</div>
          <div style={{ fontSize: 11, color: "rgba(107,182,214,0.6)", letterSpacing: 4, textTransform: "uppercase", marginBottom: 12 }}>Deal Closed</div>
          <div style={{
            fontSize: 26, fontWeight: 800, marginBottom: 8,
            background: "linear-gradient(90deg, #6BB6D6, #ffffff, #6BB6D6)",
            backgroundSize: "200% auto", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            animation: "shimmer 2s linear infinite",
          }}>{leadName}</div>
          <div style={{ fontSize: 15, color: "rgba(255,255,255,0.55)", marginBottom: 28 }}>Go, go, go! Congrats for your first deal. 🎉</div>
          <div style={{ fontSize: 26, letterSpacing: 8, marginBottom: 28 }}>⭐ ⭐ ⭐</div>
          <button className="won-dismiss-btn" onClick={() => { setShow(false); onClose?.(); }} style={{
            background: "linear-gradient(135deg, #6BB6D6 0%, #140079 100%)",
            border: "none", borderRadius: 12, padding: "12px 36px",
            color: "#ffffff", fontWeight: 700, fontSize: 14, cursor: "pointer",
            boxShadow: "0 6px 24px rgba(107,182,214,0.35)", transition: "transform 0.15s ease", letterSpacing: 0.5,
          }}>Keep Going! 🚀</button>
        </div>
      </div>
    </>
  );
}

/* ---------- LeadsKanban ---------- */
const LeadsKanban = ({ leads: initialLeads, onLeadStatusChange, loading: externalLoading }) => {
    const [leads,         setLeads]         = useState(initialLeads);
  const [statusOptions, setStatusOptions] = useState([]);
  const [statusLoading, setStatusLoading] = useState(true);
  const [celebration,   setCelebration]   = useState({ visible: false, leadName: "" });
  const [confettiActive,setConfettiActive]= useState(false);
  const [columnSearch,  setColumnSearch]  = useState({});
  const isDragging = useRef(false);

  const industryId = Number(localStorage.getItem("industryId")) || 30;

  const antIcon = (
  <LoadingOutlined
    style={{
      fontSize: 42,
      color: "#fff",
    }}
    spin
  />
);

  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        setStatusLoading(true);
        const res  = await instance.get(`/LeadStatus/industry/${industryId}`);
        const data = res.data || [];
        setStatusOptions(data.map((s) => ({ label: s.leadStatusName, value: s.leadStatusId })));
      } catch (err) {
        // silent
      } finally {
        setStatusLoading(false);
      }
    };
    fetchStatuses();
  }, [industryId]);

  useEffect(() => {
    if (!isDragging.current) setLeads(initialLeads);
  }, [initialLeads]);

  // ── Only truly FINAL closed/won statuses trigger the celebration ──
  // Pipeline stages like "Qualified", "Interested", "Negotiation" are excluded.
  // ── Winning status keywords — celebration fires when a lead is dropped here ──
  // Add your own closing status names here as needed.
  const WIN_KEYWORDS = [
    "won",
    "closed won",
    "closed",
    "deal closed",
    "converted",
    "signed",
    "onboarded",
    "qualified",   // ← included because your pipeline uses this as the final stage
  ];

  const isWinningLabel = (label = "") => {
    const l = label.toLowerCase().trim();
    return WIN_KEYWORDS.some((kw) => l === kw);  // exact match only — no substring
  };

  // First winning status (used for card highlight colour)
  const wonStatus = statusOptions.find((s) => isWinningLabel(s.label));
  // Full set of ALL winning status IDs — any of these triggers the celebration
  const winningStatusIds = new Set(
    statusOptions.filter((s) => isWinningLabel(s.label)).map((s) => String(s.value))
  );

  const onDragEnd = async (result) => {
    isDragging.current = false;
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;

    const newStatusId  = destination.droppableId;
    const leadId       = draggableId;
    const draggedLead  = leads.find((l) => String(l.leadId) === leadId);
    const snapshot     = leads.map((l) => ({ ...l }));

    setLeads((prev) =>
      prev.map((lead) =>
        String(lead.leadId) === leadId
          ? { ...lead, leadStatusId: Number(newStatusId) }
          : lead
      )
    );

    try {
      await instance.put(`/Lead/status/${leadId}`, { leadStatusId: Number(newStatusId) });
      const isWon = winningStatusIds.has(String(newStatusId));
      if (isWon) {
        setConfettiActive(true);
        setCelebration({ visible: true, leadName: draggedLead?.leadName || "Lead" });
      } else {
        notification.success({ message: "Status updated successfully" });
      }
      onLeadStatusChange?.(leadId, newStatusId);
    } catch (error) {
      setLeads(snapshot);
      notification.error({
        message: "Failed to update status",
        description:
          error.response?.data?.title ||
          JSON.stringify(error.response?.data) ||
          error.message,
      });
    }
  };

if (statusLoading || externalLoading) 
 {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Spin
        indicator={antIcon}
        tip="Loading board..."
      />
    </div>
  );
}

  // ── Column height: viewport minus top nav (~110px) and page padding (~32px)
  const COLUMN_HEIGHT = "calc(100vh - 180px)";

  return (
    <>
      <ConfettiCanvas active={confettiActive} onDone={() => setConfettiActive(false)} />
      <WonCelebration
        leadName={celebration.leadName}
        visible={celebration.visible}
        onClose={() => setCelebration({ visible: false, leadName: "" })}
      />

      <DragDropContext
        onDragStart={() => { isDragging.current = true; }}
        onDragEnd={onDragEnd}
      >
        {/* Outer row: horizontal scroll when many columns */}
        <div style={{
          display:       "flex",
          gap:           16,
          overflowX:     "auto",
          paddingBottom: 8,
          alignItems:    "flex-start",
          // Thin horizontal scrollbar
          scrollbarWidth:  "thin",
          scrollbarColor:  "#c0c0c0 transparent",
        }}>
          {statusOptions.map((status) => {
            const statusSearch = columnSearch[status.value] || "";
            const columnLeads  = leads
              .filter((l) => String(l.leadStatusId) === String(status.value))
              .filter((lead) => {
                if (!statusSearch) return true;
                const q = statusSearch.toLowerCase().trim();
                return (
                  lead.leadName?.toLowerCase().includes(q) ||
                  lead.phoneNumber?.includes(q)
                );
              });

            const isWon = winningStatusIds.has(String(status.value));

            return (
              <div
                key={status.value}
                style={{
                  minWidth:   260,
                  flex:       "0 0 260px",
                  // Each column is exactly the viewport height — no clipping
                  height:     COLUMN_HEIGHT,
                  display:    "flex",
                  flexDirection: "column",
                }}
              >
                {/* ── Column card — fills the fixed height and uses flex layout ── */}
                <div style={{
                  height:        "100%",
                  display:       "flex",
                  flexDirection: "column",
                  background:    isWon ? "linear-gradient(160deg, #eef7fb, #d9eef7)" : "#f5f6fa",
                  border:        isWon ? "1px solid #6BB6D6" : "1px solid #e8e8e8",
                  borderRadius:  8,
                  overflow:      "hidden",   // keeps rounded corners with inner scroll
                }}>

                  {/* ── Column header (fixed, never scrolls) ── */}
                  <div style={{
                    padding:        "12px 12px 8px",
                    flexShrink:     0,
                    borderBottom:   "1px solid rgba(0,0,0,0.06)",
                  }}>
                    {/* Title row */}
                    <div style={{
                      display:        "flex",
                      justifyContent: "space-between",
                      alignItems:     "center",
                      marginBottom:   8,
                    }}>
                      <span style={{ fontWeight: 600, fontSize: 14 }}>
                        {isWon ? "🏆 " : ""}{status.label}
                      </span>
                      <Tag color={isWon ? "#6BB6D6" : "#0f0138"}>{columnLeads.length}</Tag>
                    </div>

                    {/* Search */}
                    <Input
                      size="small"
                      placeholder="Search"
                      allowClear
                      value={columnSearch[status.value] || ""}
                      onChange={(e) =>
                        setColumnSearch((prev) => ({ ...prev, [status.value]: e.target.value }))
                      }
                    />
                  </div>

                  {/* ── Droppable area — this is the ONLY part that scrolls ── */}
                  <Droppable droppableId={String(status.value)}>
                    {(provided, snapshot) => (
                      <div
                        ref={provided.innerRef}
                        {...provided.droppableProps}
                        style={{
                          flex:        1,          // takes all remaining height
                          overflowY:   "auto",     // ← inline scroll lives here
                          padding:     "8px 8px 4px",
                          background:  snapshot.isDraggingOver
                            ? isWon ? "rgba(107,182,214,0.18)" : "rgba(15,1,56,0.07)"
                            : "transparent",
                          transition:  "background 0.2s ease",
                          // Thin scrollbar
                          scrollbarWidth:  "thin",
                          scrollbarColor:  "#d0d0d0 transparent",
                        }}
                      >
                        {columnLeads.map((lead, index) => (
                          <Draggable
                            key={String(lead.leadId)}
                            draggableId={String(lead.leadId)}
                            index={index}
                          >
                            {(provided, snapshot) => (
                              <div
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                style={{
                                  marginBottom: 8,
                                  ...provided.draggableProps.style,
                                }}
                              >
                                <Card
                                  size="small"
                                  style={{
                                    cursor:     "grab",
                                    boxShadow:  snapshot.isDragging
                                      ? "0 8px 24px rgba(0,0,0,0.18)"
                                      : isWon
                                      ? "0 1px 6px rgba(107,182,214,0.30)"
                                      : "0 1px 4px rgba(0,0,0,0.07)",
                                    transform:  snapshot.isDragging ? "rotate(2deg)" : "none",
                                    transition: "box-shadow 0.2s, transform 0.15s",
                                    background: "#fff",
                                    borderRadius: 8,
                                    borderLeft: snapshot.isDragging
                                      ? "3px solid #140079"
                                      : isWon
                                      ? "3px solid #6BB6D6"
                                      : "3px solid transparent",
                                  }}
                                >
                                  <div style={{ fontWeight: 600, fontSize: 13 }}>
                                    {isWon && "🌟 "}{lead.leadName}
                                  </div>
                                  <div style={{ fontSize: 12, color: "#888", marginTop: 2 }}>
                                    {lead.companyName}
                                  </div>
                                  <div style={{ fontSize: 12, color: "#aaa" }}>
                                    {lead.phoneNumber}
                                  </div>
                                </Card>
                              </div>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </div>
                    )}
                  </Droppable>
                </div>
              </div>
            );
          })}
        </div>
      </DragDropContext>
    </>
  );
};

export default LeadsKanban;