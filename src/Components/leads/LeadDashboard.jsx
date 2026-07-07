import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import instance from "../../Axios";
import { Spin } from "antd";
import { LoadingOutlined } from "@ant-design/icons";
import RefreshButton from "../button/RefreshButton";

const STATUS_STYLES = {
  New: { bg: "#E6F1FB", color: "#0C447C" },
  Interested: { bg: "#EAF3DE", color: "#27500A" },
  Negotiation: { bg: "#FAEEDA", color: "#633806" },
  Qualified: { bg: "#E1F5EE", color: "#085041" },
  "Follow Up": { bg: "#FBEAF0", color: "#72243E" },
  Contacted: { bg: "#EEEDFE", color: "#26215C" },
};

const AVATAR_COLORS = [
  { bg: "#B5D4F4", fg: "#0C447C" },
  { bg: "#9FE1CB", fg: "#085041" },
  { bg: "#CEC9F6", fg: "#3C3489" },
  { bg: "#F4C0D1", fg: "#72243E" },
  { bg: "#C0DD97", fg: "#27500A" },
  { bg: "#FAC775", fg: "#633806" },
];

const antIcon = (
  <LoadingOutlined
    style={{
      fontSize: 40,
      color: "#fff", // change spinner color here
    }}
    spin
  />
);

function initials(name = "") {
  return name
    .trim()
    .split(" ")
    .map((w) => w[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();
}

function avatarColor(name = "") {
  return AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];
}

function Avatar({ name, size = 28 }) {
  const { bg, fg } = avatarColor(name);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: bg,
        color: fg,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: size * 0.34,
        fontWeight: 600,
        flexShrink: 0,
      }}
    >
      {initials(name)}
    </div>
  );
}

function StatusPill({ status }) {
  const s = STATUS_STYLES[status] || { bg: "#eee", color: "#333" };
  return (
    <span
      style={{
        padding: "2px 8px",
        borderRadius: 20,
        fontSize: 11,
        fontWeight: 600,
        background: s.bg,
        color: s.color,
        whiteSpace: "nowrap",
        flexShrink: 0,
      }}
    >
      {status}
    </span>
  );
}

function SectionTitle({ emoji, children }) {
  return (
    <div
      style={{
        fontWeight: 700,
        fontSize: 15,
        color: "#ffffff",
        marginBottom: 12,
        marginTop: 4,
      }}
    >
      {emoji} {children}
    </div>
  );
}

function GlassCard({ children, style = {} }) {
  return (
    <div
      style={{
        background: "#fff",
        borderRadius: 14,
        padding: "18px 20px",
        boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function CardTitle({ badge, badgeStyle, children }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 8,
        marginBottom: 14,
      }}
    >
      <span
        style={{
          fontSize: 12,
          fontWeight: 600,
          color: "#999",
          textTransform: "uppercase",
          letterSpacing: "0.05em",
        }}
      >
        {children}
      </span>
      {badge !== undefined && (
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            padding: "2px 8px",
            borderRadius: 8,
            marginLeft: "auto",
            ...badgeStyle,
          }}
        >
          {badge}
        </span>
      )}
    </div>
  );
}

function StatCard({ title, value, icon, color, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        background: "#fff",
        borderRadius: 14,
        padding: "18px 20px",
        boxShadow: "0 2px 10px rgba(0,0,0,0.06)",
        display: "flex",
        flexDirection: "column",
        gap: 10,
        cursor: onClick ? "pointer" : "default",
        transition: "transform 0.15s, box-shadow 0.15s",
      }}
      onMouseEnter={e => { if (onClick) { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.boxShadow = "0 6px 20px rgba(0,0,0,0.12)"; } }}
      onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.06)"; }}
    >
      <div
        style={{
          width: 44,
          height: 44,
          borderRadius: "50%",
          background: `${color}18`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 20,
          color,
        }}
      >
        {icon}
      </div>
      <div style={{ color: "#888", fontSize: 13, fontWeight: 500 }}>{title}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: "#1a1a2e", lineHeight: 1 }}>
        {value}
      </div>
    </div>
  );
}

function BarRow({ name, percentage, color }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
      <span
        style={{
          width: 90,
          color: "#666",
          flexShrink: 0,
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
      >
        {name}
      </span>
      <div
        style={{
          flex: 1,
          height: 7,
          background: "#eeeeec",
          borderRadius: 4,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${percentage}%`,
            height: "100%",
            background: color,
            borderRadius: 4,
          }}
        />
      </div>
      <span style={{ width: 36, textAlign: "right", color: "#aaa", fontSize: 11 }}>
        {percentage.toFixed(1)}%
      </span>
    </div>
  );
}

function RowItem({ children, last }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "9px 0",
        fontSize: 13,
        borderBottom: last ? "none" : "0.5px solid #f0f0f0",
      }}
    >
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────
// ADMIN DASHBOARD
// ─────────────────────────────────────────────
function AdminDashboard({ dashboardData, onRefresh }) {
  const navigate = useNavigate();
  const summary = dashboardData.summary;

  const statusColors = ["#378ADD", "#639922", "#7F77DD", "#1D9E75", "#BA7517", "#D4537E"];
  const sourceColors = ["#378ADD", "#7F77DD", "#1D9E75", "#639922", "#BA7517", "#D4537E"];

  const leadsByStatus = dashboardData.leadsByStatus.map((item, index) => ({
    ...item,
    color: statusColors[index % statusColors.length],
  }));

  const leadsBySource = dashboardData.leadsBySource.map((item, index) => ({
    ...item,
    color: sourceColors[index % sourceColors.length],
  }));

  return (
    <>
      {/* ── Overview ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <SectionTitle emoji="🎯">Lead Dashboard Overview</SectionTitle>
        <RefreshButton onRefresh={onRefresh} style={{
          background: "rgba(255,255,255,0.15)",
          border: "1px solid rgba(255,255,255,0.4)",
          color: "#ffffff",
          backdropFilter: "blur(4px)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
        }} />
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: 16,
          marginBottom: 16,
        }}
      >
        <StatCard title="Total Leads" value={summary.totalLeads} icon="📋" color="#6366f1" onClick={() => navigate("/app/leads/list")} />
        <StatCard title="New Today" value={summary.newLeadsToday} icon="✨" color="#06b6d4" onClick={() => navigate("/app/leads/list")} />
        <StatCard title="This Month" value={summary.newLeadsThisMonth} icon="📅" color="#f59e0b" onClick={() => navigate("/app/leads/list")} />
        <StatCard
          title="Overdue"
          value={dashboardData.followUpAlerts.overdueFollowUps}
          icon="⚠️"
          color="#ef4444"
          onClick={() => navigate("/app/leads/reminder")}
        />
        <StatCard
          title="Due Today"
          value={dashboardData.followUpAlerts.dueTodayFollowUps}
          icon="🔔"
          color="#ff6b35"
          onClick={() => navigate("/app/leads/reminder")}
        />
      </div>

      {/* ── Pipeline Breakdown ── */}
      <SectionTitle emoji="📊">Pipeline Breakdown</SectionTitle>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 300px",
          gap: 16,
          marginBottom: 28,
        }}
      >
        <GlassCard>
          <CardTitle>By Status</CardTitle>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {leadsByStatus.map((s) => (
              <BarRow key={s.leadStatusId} name={s.statusName} percentage={s.percentage} color={s.color} />
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <CardTitle>By Source</CardTitle>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {leadsBySource.map((s) => (
              <BarRow key={s.leadSourceId} name={s.sourceName} percentage={s.percentage} color={s.color} />
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          {/* <div style={{ fontWeight: 700, fontSize: 15, color: "#1a1a2e", marginBottom: 14 }}>
            Status Split
          </div> */}
           <CardTitle>Status Split</CardTitle>
          <div>
            <div style={{ fontSize: 34, fontWeight: 800, color: "#1a1a2e", lineHeight: 1 }}>
              {summary.totalLeads}
            </div>
            <div style={{ fontSize: 13, color: "#aaa", marginTop: 4 }}>Total Leads</div>
          </div>
          <div
            style={{
              display: "flex",
              borderRadius: 6,
              overflow: "hidden",
              height: 7,
              gap: 2,
              marginTop: 14,
              marginBottom: 14,
            }}
          >
            {leadsByStatus.map((s) => (
              <div
                key={s.leadStatusId}
                style={{ flex: s.count || 1, background: s.color, borderRadius: 4 }}
              />
            ))}
          </div>
          {leadsByStatus.map((s) => (
            <div
              key={s.leadStatusId}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color }} />
                <span style={{ fontSize: 13, color: "#555" }}>{s.statusName}</span>
              </div>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: s.color,
                  background: `${s.color}15`,
                  padding: "2px 10px",
                  borderRadius: 20,
                }}
              >
                {s.count}
              </span>
            </div>
          ))}
        </GlassCard>
      </div>

      {/* ── Follow-ups ── */}
      <SectionTitle emoji="📅">Follow-ups & Activity</SectionTitle>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 16,
          marginBottom: 28,
        }}
      >
        <GlassCard>
          <CardTitle
            badge={dashboardData.followUpAlerts.overdueFollowUps}
            badgeStyle={{ background: "#FCEBEB", color: "#A32D2D" }}
          >
            Overdue Follow-ups
          </CardTitle>
          {dashboardData.followUpAlerts.overdueLeads.length === 0 ? (
            <div style={{ color: "#999" }}>No overdue followups</div>
          ) : (
            dashboardData.followUpAlerts.overdueLeads.map((lead, i) => (
              <RowItem key={i} last={i === dashboardData.followUpAlerts.overdueLeads.length - 1}>
                <div onClick={() => navigate("/app/leads/reminder")} style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, cursor: "pointer" }}>
                  <Avatar name={lead.leadName} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: "#1a1a2e" }}>{lead.leadName}</div>
                  </div>
                </div>
              </RowItem>
            ))
          )}
        </GlassCard>

        <GlassCard>
          <CardTitle
            badge={dashboardData.followUpAlerts.dueTodayFollowUps}
            badgeStyle={{ background: "#FAEEDA", color: "#854F0B" }}
          >
            Due Today
          </CardTitle>
          {dashboardData.followUpAlerts.dueTodayLeads.length === 0 ? (
            <div style={{ color: "#999" }}>No leads due today</div>
          ) : (
            dashboardData.followUpAlerts.dueTodayLeads.map((lead, i) => (
              <RowItem key={i} last={i === dashboardData.followUpAlerts.dueTodayLeads.length - 1}>
                <div onClick={() => navigate("/app/leads/reminder")} style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, cursor: "pointer" }}>
                  <Avatar name={lead.leadName} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, color: "#1a1a2e" }}>{lead.leadName}</div>
                  </div>
                  <StatusPill status={lead.statusName} />
                </div>
              </RowItem>
            ))
          )}
        </GlassCard>

        <GlassCard>
          <CardTitle>Recent Leads</CardTitle>
          {dashboardData.recentLeads.map((lead, i) => (
            <RowItem key={lead.leadId} last={i === dashboardData.recentLeads.length - 1}>
              <div onClick={() => navigate("/app/leads/list")} style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, cursor: "pointer" }}>
                <Avatar name={lead.leadName} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: "#1a1a2e", fontSize: 13 }}>{lead.leadName}</div>
                  <div style={{ fontSize: 11, color: "#888" }}>{lead.assignedTo || "Unassigned"}</div>
                </div>
                <span style={{ fontSize: 11, color: "#8b5cf6", fontWeight: 600, whiteSpace: "nowrap" }}>
                  {new Date(lead.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </div>
            </RowItem>
          ))}
        </GlassCard>
      </div>

      {/* ── Team Performance ── */}
      <SectionTitle emoji="👥">Team Performance</SectionTitle>
      <GlassCard>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr",
            fontSize: 11,
            fontWeight: 600,
            color: "#bbb",
            textTransform: "uppercase",
            letterSpacing: "0.05em",
            paddingBottom: 10,
            borderBottom: "1px solid #f0f0f0",
            marginBottom: 2,
          }}
        >
          <span>Name</span>
          <span style={{ textAlign: "center" }}>Assigned</span>
          <span style={{ textAlign: "center" }}>Overdue</span>
          <span style={{ textAlign: "center" }}>Converted</span>
          <span style={{ textAlign: "center" }}>Rate</span>
        </div>
        {dashboardData.employeePerformance.map((emp, i) => (
          <div
            key={emp.employeeId}
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr",
              alignItems: "center",
              padding: "10px 0",
              borderBottom:
                i < dashboardData.employeePerformance.length - 1 ? "1px solid #f0f0f0" : "none",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Avatar name={emp.employeeName} size={30} />
              <span style={{ fontWeight: 600, color: "#1a1a2e", fontSize: 13 }}>{emp.employeeName}</span>
            </div>
            <span style={{ textAlign: "center", fontWeight: 800, color: "#6366f1", fontSize: 16 }}>
              {emp.totalAssigned}
            </span>
            <span
              style={{
                textAlign: "center",
                fontWeight: 800,
                fontSize: 16,
                color: emp.overdue > 0 ? "#ef4444" : "#aaa",
              }}
            >
              {emp.overdue}
            </span>
            <span style={{ textAlign: "center", fontWeight: 800, color: "#10b981", fontSize: 16 }}>
              {emp.converted}
            </span>
            <span style={{ textAlign: "center", fontSize: 13, color: "#bbb" }}>
              {emp.conversionRate}%
            </span>
          </div>
        ))}
      </GlassCard>
    </>
  );
}

// ─────────────────────────────────────────────
// STAFF DASHBOARD
// ─────────────────────────────────────────────
function StaffDashboard({ dashboardData, onRefresh }) {
  const navigate = useNavigate();
  const summary = dashboardData.summary;

  const statusColors = ["#378ADD", "#639922", "#7F77DD", "#1D9E75", "#BA7517", "#D4537E"];
  const sourceColors = ["#378ADD", "#7F77DD", "#1D9E75", "#639922", "#BA7517", "#D4537E"];

  const leadsByStatus = dashboardData.leadsByStatus.map((item, index) => ({
    ...item,
    color: statusColors[index % statusColors.length],
  }));

  const leadsBySource = dashboardData.leadsBySource.map((item, index) => ({
    ...item,
    color: sourceColors[index % sourceColors.length],
  }));

  // Get personal performance from employeePerformance array (single entry for staff)
  const myPerformance = dashboardData.employeePerformance?.[0] || null;

  return (
    <>
      {/* ── My Overview ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <SectionTitle emoji="🎯">My Dashboard Overview</SectionTitle>
        <RefreshButton onRefresh={onRefresh} style={{
          background: "rgba(255,255,255,0.15)",
          border: "1px solid rgba(255,255,255,0.4)",
          color: "#ffffff",
          backdropFilter: "blur(4px)",
          boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
        }} />
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 16,
          marginBottom: 16,
        }}
      >
        <StatCard
          title="My Assigned Leads"
          value={myPerformance ? myPerformance.totalAssigned : summary.totalLeads}
          icon="📋"
          color="#6366f1"
          onClick={() => navigate("/app/leads/list")}
        />
        <StatCard
          title="Overdue Follow-ups"
          value={dashboardData.followUpAlerts.overdueFollowUps}
          icon="⚠️"
          color="#ef4444"
          onClick={() => navigate("/app/leads/reminder")}
        />
        <StatCard
          title="Due Today"
          value={dashboardData.followUpAlerts.dueTodayFollowUps}
          icon="🔔"
          color="#ff6b35"
          onClick={() => navigate("/app/leads/reminder")}
        />
      </div>

      {/* ── My Performance ── */}
      {myPerformance && (
        <>
          <SectionTitle emoji="📈">My Performance</SectionTitle>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: 16,
              marginBottom: 28,
            }}
          >
            <StatCard title="Converted" value={myPerformance.converted} icon="✅" color="#10b981" />
            <StatCard
              title="Conversion Rate"
              value={`${myPerformance.conversionRate}%`}
              icon="📊"
              color="#f59e0b"
            />
            <StatCard
              title="Overdue"
              value={myPerformance.overdue}
              icon="⚠️"
              color={myPerformance.overdue > 0 ? "#ef4444" : "#aaa"}
            />
          </div>
        </>
      )}

      {/* ── Pipeline Breakdown ── */}
      <SectionTitle emoji="📊">Pipeline Breakdown</SectionTitle>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 300px",
          gap: 16,
          marginBottom: 28,
        }}
      >
        <GlassCard>
          <CardTitle>By Status</CardTitle>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {leadsByStatus.map((s) => (
              <BarRow key={s.leadStatusId} name={s.statusName} percentage={s.percentage} color={s.color} />
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <CardTitle>By Source</CardTitle>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {leadsBySource.map((s) => (
              <BarRow key={s.leadSourceId} name={s.sourceName} percentage={s.percentage} color={s.color} />
            ))}
          </div>
        </GlassCard>

        <GlassCard>
          <div style={{ fontWeight: 700, fontSize: 15, color: "#1a1a2e", marginBottom: 14 }}>
            Status Split
          </div>
          <div>
            <div style={{ fontSize: 34, fontWeight: 800, color: "#1a1a2e", lineHeight: 1 }}>
              {summary.totalLeads}
            </div>
            <div style={{ fontSize: 13, color: "#aaa", marginTop: 4 }}>My Total Leads</div>
          </div>
          <div
            style={{
              display: "flex",
              borderRadius: 6,
              overflow: "hidden",
              height: 7,
              gap: 2,
              marginTop: 14,
              marginBottom: 14,
            }}
          >
            {leadsByStatus.map((s) => (
              <div
                key={s.leadStatusId}
                style={{ flex: s.count || 1, background: s.color, borderRadius: 4 }}
              />
            ))}
          </div>
          {leadsByStatus.map((s) => (
            <div
              key={s.leadStatusId}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 10,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: s.color }} />
                <span style={{ fontSize: 13, color: "#555" }}>{s.statusName}</span>
              </div>
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  color: s.color,
                  background: `${s.color}15`,
                  padding: "2px 10px",
                  borderRadius: 20,
                }}
              >
                {s.count}
              </span>
            </div>
          ))}
        </GlassCard>
      </div>

      {/* ── My Follow-ups ── */}
      <SectionTitle emoji="📅">My Follow-ups & Activity</SectionTitle>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 16,
          marginBottom: 28,
        }}
      >
        <GlassCard>
          <CardTitle
            badge={dashboardData.followUpAlerts.overdueFollowUps}
            badgeStyle={{ background: "#FCEBEB", color: "#A32D2D" }}
          >
            Overdue Follow-ups
          </CardTitle>
          {dashboardData.followUpAlerts.overdueLeads.length === 0 ? (
            <div style={{ color: "#999" }}>No overdue followups</div>
          ) : (
            dashboardData.followUpAlerts.overdueLeads.map((lead, i) => (
              <RowItem key={i} last={i === dashboardData.followUpAlerts.overdueLeads.length - 1}>
                <Avatar name={lead.leadName} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: "#1a1a2e" }}>{lead.leadName}</div>
                </div>
              </RowItem>
            ))
          )}
        </GlassCard>

        <GlassCard>
          <CardTitle
            badge={dashboardData.followUpAlerts.dueTodayFollowUps}
            badgeStyle={{ background: "#FAEEDA", color: "#854F0B" }}
          >
            Due Today
          </CardTitle>
          {dashboardData.followUpAlerts.dueTodayLeads.length === 0 ? (
            <div style={{ color: "#999" }}>No leads due today</div>
          ) : (
            dashboardData.followUpAlerts.dueTodayLeads.map((lead, i) => (
              <RowItem key={i} last={i === dashboardData.followUpAlerts.dueTodayLeads.length - 1}>
                <Avatar name={lead.leadName} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, color: "#1a1a2e" }}>{lead.leadName}</div>
                </div>
                <StatusPill status={lead.statusName} />
              </RowItem>
            ))
          )}
        </GlassCard>

        <GlassCard>
          <CardTitle>My Recent Leads</CardTitle>
          {dashboardData.recentLeads.length === 0 ? (
            <div style={{ color: "#999" }}>No recent leads</div>
          ) : (
            dashboardData.recentLeads.map((lead, i) => (
              <RowItem key={lead.leadId} last={i === dashboardData.recentLeads.length - 1}>
                <Avatar name={lead.leadName} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, color: "#1a1a2e", fontSize: 13 }}>{lead.leadName}</div>
                  <div style={{ fontSize: 11, color: "#888" }}>{lead.assignedTo || "Unassigned"}</div>
                </div>
                <span style={{ fontSize: 11, color: "#8b5cf6", fontWeight: 600, whiteSpace: "nowrap" }}>
                  {new Date(lead.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                  })}
                </span>
              </RowItem>
            ))
          )}
        </GlassCard>
      </div>
    </>
  );
}

// Add this default data object above your component
const DEFAULT_DASHBOARD_DATA = {
  summary: {
    totalLeads: 0,
    newLeadsToday: 0,
    newLeadsThisMonth: 0,
  },
  leadsByStatus: [],
  leadsBySource: [],
  followUpAlerts: {
    overdueFollowUps: 0,
    dueTodayFollowUps: 0,
    overdueLeads: [],
    dueTodayLeads: [],
  },
  recentLeads: [],
  employeePerformance: [],
};

// ─────────────────────────────────────────────
// MAIN COMPONENT
// ─────────────────────────────────────────────
export default function LeadDashboard() {
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(DEFAULT_DASHBOARD_DATA);


  const industryId = localStorage.getItem("industryId");
  const roleName = localStorage.getItem("roleName");     // "admin" | "staff"
  const employeeId = localStorage.getItem("employeeId"); // e.g. "44" for staff

const isStaff = roleName?.toLowerCase() === "staff";

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);

      let endpoint;

     if (roleName?.toLowerCase() === "admin") {
      // Admin only
        endpoint = `/LeadDashboard/${industryId}`;
      } else {
        // All other roles
        endpoint = `/LeadDashboard/employee/${industryId}/${employeeId}`;
      }

      const response = await instance.get(endpoint);

      if (response.data.success) {
        setDashboardData(response.data.data);
      }
    } catch (error) {
      console.error("Dashboard API Error:", error);
       setDashboardData(DEFAULT_DASHBOARD_DATA);
    } finally {
      setLoading(false);
    }
  };

  const wrapperStyle = {
    padding: 24,
    borderRadius: 20,
    background: "rgba(255, 255, 255, 0.05)",
    backdropFilter: "blur(1px)",
    WebkitBackdropFilter: "blur(1px)",
    border: "1px solid rgba(255, 255, 255, 0.15)",
    boxShadow: "0 8px 32px 0 rgba(31, 38, 135, 0.2)",
    width: "100%",
  };

 if (loading) {
  return (
    <div
      style={{
        ...wrapperStyle,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
      }}
    >
      <Spin indicator={antIcon} />
    </div>
  );
}

  // if (!dashboardData) {
  //   return (
  //     <div style={wrapperStyle}>
  //       <div style={{ color: "#fff", fontSize: 14 }}>No Dashboard Data</div>
  //     </div>
  //   );
  // }

  

  return (
    <div style={wrapperStyle}>
      
      {isStaff ? (
        <StaffDashboard dashboardData={dashboardData} onRefresh={fetchDashboard} />
      ) : (
        <AdminDashboard dashboardData={dashboardData} onRefresh={fetchDashboard} />
      )}
    </div>
  );
}