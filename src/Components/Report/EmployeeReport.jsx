import React, { useState, useEffect } from "react";
import { Table, Tag, Typography } from "antd";
import instance from "../../Axios";

const { Title } = Typography;

export const employeeColumns = [
  { title: "#",             dataIndex: "employeeId",   key: "employeeId"   },
  { title: "Employee Name", dataIndex: "employeeName", key: "employeeName" },
  { title: "Email",         dataIndex: "email",        key: "email"        },
  { title: "Phone",         dataIndex: "phoneNumber",  key: "phoneNumber"  },
  { title: "Role",          dataIndex: "roleName",     key: "roleName"     },
  {
    title: "Joined Date",
    dataIndex: "createdDate",
    key: "createdDate",
    render: (val) => val ? new Date(val).toLocaleDateString("en-IN") : "-",
  },
  {
    title: "Status",
    dataIndex: "isActive",
    key: "isActive",
    render: (val) =>
      val ? <Tag color="green">Active</Tag> : <Tag color="red">Inactive</Tag>,
  },
];

// ── Standalone page component ──────────────────────────────────
const EmployeeReport = () => {
  const industryId = localStorage.getItem("industryId");
  const [data,    setData]    = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!industryId) return;
    setLoading(true);
    instance
      .get(`/employee-report`, { params: { IndustryId: industryId } })
      .then((res) => setData(res.data?.employees || []))
      .catch(() => setData([]))
      .finally(() => setLoading(false));
  }, [industryId]);

  return (
    <div style={{ padding: 24 }}>
      <Title level={4}>Employee Report</Title>
      <Table
        columns={employeeColumns}
        dataSource={data}
        rowKey="employeeId"
        loading={loading}
        pagination={{ pageSize: 10 }}
        bordered
      />
    </div>
  );
};

export default EmployeeReport;

// ── Used by Reports.jsx modal ──────────────────────────────────
// Query params: IndustryId, RoleId, Period, ActiveFilter
export const getEmployeeReport = (
  industryId,
  roleId,
  period,
  activeFilter,
  setModalData,
  setLoading,
  setShowActions,
  setTotalCount,
  setEmployeeSummary
) => {
  setLoading(true);
  setShowActions(false);

  const params = { IndustryId: industryId };
  if (roleId)       params.RoleId       = roleId;
  if (period)       params.Period       = period;       // "day" | "month" | "year"
  if (activeFilter) params.ActiveFilter = activeFilter; // "Active" | "Inactive"

  instance
    .get(`/employee-report`, { params })
    .then((res) => {
      const payload = res.data || {};
      const rows    = payload.employees || [];
      const summary = payload.summary   || {};

      setModalData(rows);
      setTotalCount(payload.employeeCount ?? rows.length);

      if (setEmployeeSummary) {
        setEmployeeSummary({
          Today:        summary.today     ?? 0,
          "This Week":  summary.thisWeek  ?? 0,
          "This Month": summary.thisMonth ?? 0,
          "This Year":  summary.thisYear  ?? 0,
        });
      }
      setShowActions(true);
    })
    .catch(() => {
      setModalData([]);
      setTotalCount(0);
      setShowActions(true);
    })
    .finally(() => setLoading(false));
};