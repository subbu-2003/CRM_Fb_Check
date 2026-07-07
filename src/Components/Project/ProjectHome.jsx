import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Card, Row, Col, Select, Spin, Typography, Tag, Divider, Button,
} from "antd";
import {
  ProjectOutlined,
  UserOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import instance from "../../Axios";
import RefreshButton from "../button/RefreshButton";

const { Title, Text } = Typography;
const { Option } = Select;

// ── session helpers ────────────────────────────────────────────────────────
const getSession = () => {
  try {
    const raw =
      localStorage.getItem("userSession") ||
      localStorage.getItem("session") ||
      localStorage.getItem("user");
    if (raw) return JSON.parse(raw);
  } catch {}
  return {
    roleName:     localStorage.getItem("roleName"),
    employeeId:   localStorage.getItem("employeeId"),
    employeeName: localStorage.getItem("employeeName"),
    industryId:   localStorage.getItem("industryId"),
  };
};

const isAdmin = (role) =>
  typeof role === "string" && role.trim().toLowerCase() === "admin";

// ── stat card ──────────────────────────────────────────────────────────────
const StatCard = ({ label, value, color = "#1890ff", onClick }) => (
  <Card
    hoverable
    onClick={onClick}
    style={{
      borderRadius: 10,
      textAlign: "center",
      border: `1px solid ${color}22`,
      background: `linear-gradient(135deg, ${color}18 0%, ${color}08 100%)`,
      cursor: onClick ? "pointer" : "default",
    }}
  >
    <div style={{ fontSize: 32, fontWeight: 700, color }}>{value ?? 0}</div>
    <div style={{ color: "#8c8c8c", marginTop: 6, fontSize: 13 }}>{label}</div>
  </Card>
);

const SummarySection = ({ title, data, colorMap, onCardClick }) => (
  <>
    <Divider orientation="left">
      <Text strong style={{ fontSize: 14 }}>{title}</Text>
    </Divider>
    <Row gutter={[14, 14]}>
      {Object.entries(data).map(([key, val]) => {
        const label = key
          .replace(/([A-Z])/g, " $1")
          .replace(/^./, (s) => s.toUpperCase());
        return (
          <Col key={key} xs={12} sm={8} md={6}>
            <StatCard label={label} value={val} color={colorMap[key] || "#1890ff"} onClick={onCardClick} />
          </Col>
        );
      })}
    </Row>
  </>
);

const projectColors = {
  totalProjects:     "#1890ff",
  completedProjects: "#52c41a",
  pendingProjects:   "#faad14",
  upcomingProjects:  "#722ed1",
};

const taskColors = {
  totalTasks:      "#1890ff",
  assignedTasks:   "#13c2c2",
  inProgressTasks: "#faad14",
  completedTasks:  "#52c41a",
  onHoldTasks:     "#ff7a45",
  pendingTasks:    "#f5222d",
};

// ── main component ─────────────────────────────────────────────────────────
const ProjectHome = () => {
  const navigate = useNavigate();
  const session             = getSession();
  const roleName            = session?.roleName     || "";
  const sessionEmployeeId   = session?.employeeId;
  const sessionEmployeeName = session?.employeeName || "";
  const industryId          = session?.industryId;
  const admin               = isAdmin(roleName);

  const [loading,       setLoading]       = useState(false);
  const [empLoading,    setEmpLoading]    = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [employees,     setEmployees]     = useState([]);
  const [selectedEmpId, setSelectedEmpId] = useState(null);

  // ── fetch employees for admin filter ──────────────────────────────────────
  useEffect(() => {
    if (!admin || !industryId) return;
    const fetchEmployees = async () => {
      setEmpLoading(true);
      try {
        const res  = await instance.get(`/Employee/industry/${industryId}`);
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        setEmployees(list);
      } catch (err) {
        console.error("Employee fetch error:", err);
      } finally {
        setEmpLoading(false);
      }
    };
    fetchEmployees();
  }, [admin, industryId]);

  // ── fetch dashboard ───────────────────────────────────────────────────────
  const fetchDashboard = async (empId) => {
    setLoading(true);
    try {
      const url = empId
        ? `/projecttaskdashboard/counts-by-employee?employeeId=${empId}&industryId=${industryId}`
        : `/projecttaskdashboard/${industryId}`;
      const res = await instance.get(url);
      console.log(res);
      setDashboardData(res.data);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!industryId) return;
    if (admin) {
      fetchDashboard(null);
    } else {
      fetchDashboard(sessionEmployeeId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEmpChange = (val) => {
    setSelectedEmpId(val ?? null);
    fetchDashboard(val ?? null);
  };

  const handleRefresh = () =>
    fetchDashboard(admin ? selectedEmpId || null : sessionEmployeeId);

  const selectedEmp = employees.find((e) => e.employeeId === selectedEmpId);

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <Card
      style={{
        marginBottom: 24,
        borderRadius: 12,
        border: "none",
        boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
      }}
      title={
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Title level={4} style={{ margin: 0 }}>
            {admin ? "Dashboard" : "My Dashboard"}
          </Title>
        </div>
      }
      extra={
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          {admin && (
            <Select
              allowClear
              showSearch
              loading={empLoading}
              placeholder={
                <span>
                  <UserOutlined style={{ marginRight: 6 }} />
                  Filter by Employee
                </span>
              }
              style={{ width: 230 }}
              value={selectedEmpId}
              onChange={handleEmpChange}
              optionFilterProp="children"
              filterOption={(input, option) =>
                option?.children?.toLowerCase().includes(input.toLowerCase())
              }
            >
              {employees.map((emp) => (
                <Option key={emp.employeeId} value={emp.employeeId}>
                  {emp.employeeName}
                </Option>
              ))}
            </Select>
          )}
          <RefreshButton onRefresh={handleRefresh} />
        </div>
      }
    >
      {loading ? (
        <div style={{ textAlign: "center", padding: "48px 0" }}>
          <Spin size="large" />
        </div>
      ) : dashboardData ? (
        <>
          {dashboardData.projectSummary && (
            <SummarySection
              title="Project Summary"
              data={dashboardData.projectSummary}
              colorMap={projectColors}
              onCardClick={() => navigate("/app/projects/projects")}
            />
          )}
          {dashboardData.taskSummary && (
            <SummarySection
              title="Task Summary"
              data={dashboardData.taskSummary}
              colorMap={taskColors}
              onCardClick={() => navigate("/app/projects/projecttasks")}
            />
          )}
        </>
      ) : (
        <div style={{ textAlign: "center", padding: "48px 0", color: "#8c8c8c" }}>
          <div>No dashboard data available.</div>
        </div>
      )}
    </Card>
  );
};

export default ProjectHome;