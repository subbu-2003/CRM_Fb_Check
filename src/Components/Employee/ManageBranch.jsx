import { useState, useEffect, useMemo } from "react";
import { Button, Dropdown } from "antd";
import { MoreOutlined } from "@ant-design/icons";
import instance from "../../Axios";
import Main from "../../layout/Main";
import { getColumnFilterProps } from "../../utils/tableFilters";

function ManageBranch() {
  const [data, setData] = useState([]);
  const [Loading, Setloading] = useState(false);

  // ✅ Fetch API Data
  const fetchData = async () => {
    try {
      Setloading(true);

      const res = await instance.get(
        "/v1/EmployeeCount/by-industry" // ✅ no full URL
      );

      const formattedData = res.data.map((item, index) => ({
        key: item.industryId || index,
        locationName: item.industryName,
        radius: "-",
        employees: item.employeeCount,
        createdOn: new Date(item.createdDate).toLocaleDateString("en-GB"),
      }));

      setData(formattedData);
    } catch (error) {
      console.error("API Error:", error);
    } finally {
      Setloading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // ── Row Actions ───────────────────────
  const getRowMenuItems = (record) => [
    {
      key: "edit",
      label: "Edit",
      onClick: () => console.log("Edit", record),
    },
    {
      key: "delete",
      label: "Delete",
      danger: true,
      onClick: () =>
        setData((prev) => prev.filter((d) => d.key !== record.key)),
    },
  ];

  // ── Columns (with filters) ────────────
  const columns = useMemo(
    () => [
      {
        title: "Location Name",
        dataIndex: "locationName",
        ...getColumnFilterProps(data, "locationName"),
      },
      {
        title: "Assigned Employees",
        dataIndex: "employees",
        ...getColumnFilterProps(data, "employees"),
        render: (val) => (
          <span style={{ fontWeight: 500, color: "#1677ff" }}>
            {val}
          </span>
        ),
      },
      {
        title: "...",
        key: "actions",
        width: 80,
        render: (_, record) => (
          <Dropdown
            menu={{ items: getRowMenuItems(record) }}
            trigger={["click"]}
            placement="bottomRight"
          >
            <Button
              type="text"
              icon={<MoreOutlined />}
              style={{ display: "flex", alignItems: "center" }}
            />
          </Dropdown>
        ),
      },
    ],
    [data]
  );

  // ✅ Note UI
  const extraActions = (
    <span
      style={{
        fontSize: 15,
        color: "#6b7280",
        background: "#f9fafb",
        padding: "6px 10px",
        borderRadius: 6,
      }}
    >
      <b style={{ color: "#111827" }}>Note:</b> To create a new branch contact Payroll Support Team
    </span>
  );

  return (
    <Main
      title="Manage Branch"
      columns={columns}
      dataSource={data}
      loading = {Loading}
      rowKey="key"
      extraActions={extraActions}
      pagination={false}
      showSearch={false}
    />
  );
}

export default ManageBranch;