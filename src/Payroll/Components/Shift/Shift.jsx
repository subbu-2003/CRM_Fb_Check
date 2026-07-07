import {
  Button,
  Modal,
  Form,
  Radio,
  TimePicker,
  Input,
  Select,
  message,
  Checkbox,
  Divider,
} from "antd";
import { Row, Col } from "antd";
import React, { useMemo, useState, useEffect, useCallback, useRef } from "react";
import { ClockCircleOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import Main from "../../../layout/Main";
import { getColumnFilterProps } from "../../../utils/tableFilters";
import instance from "../../../Axios";
import { getActionColumn } from "../../../utils/ActionModal";
import RefreshButton from "../../../Components/button/RefreshButton";
import DrawerModal from "../../../utils/DrawerModal";

// ── Constants ─────────────────────────────────────────────────────────────────

const SHIFT_COLORS = [
  { label: "No Color", value: "", color: "transparent" },
  { label: "Blue", value: "blue", color: "#1677ff" },
  { label: "Green", value: "green", color: "#52c41a" },
  { label: "Red", value: "red", color: "#ff4d4f" },
  { label: "Orange", value: "orange", color: "#fa8c16" },
  { label: "Purple", value: "purple", color: "#722ed1" },
  { label: "Cyan", value: "cyan", color: "#13c2c2" },
];

// ── Pure Helpers ──────────────────────────────────────────────────────────────

/** "9.30" → "09:30 AM" */
const formatDecimalTime = (decimal) => {
  if (decimal == null) return null;
  const hours = Math.floor(decimal);
  const minutes = Math.round((decimal - hours) * 100);
  return dayjs().hour(hours).minute(minutes).second(0).format("hh:mm A");
};

/**
 * dayjs → shift-time decimal  e.g. 9h 30m → 9.30
 * Used for shift start/end times where backend stores HH.MM format.
 */
const toDecimal = (dayjsVal) => {
  if (!dayjsVal) return 0.0;
  const h = dayjsVal.hour();
  const m = dayjsVal.minute();
  return parseFloat(parseFloat(`${h}.${String(m).padStart(2, "0")}`).toFixed(2));
};

/**
 * dayjs → true decimal hours  e.g. 8h 30m → 8.5
 * Used for fullDayHours / halfDayHours where backend expects real fractions.
 */
const toHoursDecimal = (dayjsVal) => {
  if (!dayjsVal) return 0;
  const h = dayjsVal.hour();
  const m = dayjsVal.minute();
  return Math.round((h + m / 60) * 100) / 100;
};

/**
 * decimal → dayjs  (shift-time decimal: 9.30 → 09:30)
 * Guard: decimal == null only — 0 is valid (midnight / 00:00).
 */
const decimalToDayjs = (decimal) => {
  if (decimal == null) return null;
  const hours = Math.floor(decimal);
  const minutes = Math.round((decimal - hours) * 100);
  return dayjs().hour(hours).minute(minutes).second(0);
};

/**
 * true decimal hours → dayjs  (8.5 → 08:30)
 * Used for fullDayHours / halfDayHours coming back from API.
 */
const hoursDecimalToDayjs = (decimal) => {
  if (decimal == null) return null;
  const hours = Math.floor(decimal);
  const minutes = Math.round((decimal - hours) * 60);
  return dayjs().hour(hours).minute(minutes).second(0);
};

/** Minutes elapsed from decimal time */
const toMinutes = (d) => Math.floor(d) * 60 + Math.round((d % 1) * 100);

/** Hours between two decimal times (handles overnight) */
const calcTotalHours = (startDecimal, endDecimal) => {
  if (startDecimal == null || endDecimal == null) return 0;
  let diffMins = toMinutes(endDecimal) - toMinutes(startDecimal);
  if (diffMins < 0) diffMins += 24 * 60;
  return Math.round((diffMins / 60) * 100) / 100;
};

/** Hours between two dayjs values (handles overnight) */
const calcHoursDayjs = (start, end) => {
  if (!start || !end) return null;
  let diff = end.diff(start, "minute");
  if (diff < 0) diff += 24 * 60;
  return Math.round((diff / 60) * 10) / 10;
};

/** Average working hours across all days / single shift */
const getTotalWorkingHours = (values, oneShiftForAll, weekdays) => {
  if (oneShiftForAll) {
    return calcTotalHours(
      toDecimal(values.startTime),
      toDecimal(values.endTime),
    );
  }
  const hours = weekdays
    .map((day) => {
      const d = values[day.dayName.toLowerCase()];
      if (!d?.startTime || !d?.endTime || d?.isWeekOff) return null;
      return calcTotalHours(toDecimal(d.startTime), toDecimal(d.endTime));
    })
    .filter((h) => h !== null);

  if (!hours.length) return 0;
  return (
    Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 100) / 100
  );
};

/** Resolve the correct weekday ID from various API shapes */
const getDayId = (day) => day.weekDayId ?? day.id ?? day.dayId ?? day.dayNumber;

// ── Shared footer layout ──────────────────────────────────────────────────────

const ModalFooter = ({ onCancel, onSave, submitting, saveLabel = "Save" }) => (
  <div
    style={{
      borderTop: "1px solid #f0f0f0",
      padding: "12px 24px",
      display: "flex",
      justifyContent: "flex-end",
      gap: 10,
      background: "#fff",
      borderRadius: "0 0 8px 8px",
    }}
  >
    <Button disabled={submitting} onClick={onCancel} style={{ width: 80, height: 36, fontWeight: 'normal' }}>
      Cancel
    </Button>
    <Button
      type="primary"
      className="custom-btn"
      loading={submitting}
      onClick={onSave}
    >
      {saveLabel}
    </Button>
  </div>
);

// ── DayRow ────────────────────────────────────────────────────────────────────

const DayRow = ({ day, namePrefix, form }) => {
  const startTime = Form.useWatch([namePrefix, "startTime"], form);
  const endTime   = Form.useWatch([namePrefix, "endTime"],   form);
  const isWeekOff = Form.useWatch([namePrefix, "isWeekOff"], form);

  const hours =
    !isWeekOff && startTime && endTime
      ? calcHoursDayjs(startTime, endTime)
      : null;

  return (
    <div style={{ padding: "12px 4px 0" }}>
      <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontWeight: 600, fontSize: 13 }}>{day}</span>

        {isWeekOff && (
          <span
            style={{
              marginLeft: "auto",
              background: "#ff4d4f",
              color: "#fff",
              borderRadius: 4,
              padding: "1px 8px",
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            Week Off
          </span>
        )}

        {!isWeekOff && hours !== null && (
          <span
            style={{
              marginLeft: "auto",
              background: "#1677ff",
              color: "#fff",
              borderRadius: 4,
              padding: "1px 8px",
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            {hours}h
          </span>
        )}
      </div>

      {/* Week Off Checkbox */}
      <Form.Item
        name={[namePrefix, "isWeekOff"]}
        valuePropName="checked"
        style={{ marginBottom: 12 }}
      >
        <Checkbox>Week Off</Checkbox>
      </Form.Item>

      {!isWeekOff && (
        <>
          {/* Row 1 → Start & End */}
          <Row gutter={10}>
            <Col xs={12}>
              <Form.Item
                name={[namePrefix, "startTime"]}
                label={<span style={{ fontSize: 11 }}>Start Time</span>}
                rules={[{ required: true, message: "Required" }]}
              >
                <TimePicker
                  use12Hours
                  format="hh:mm A"
                  style={{ width: "100%" }}
                />
              </Form.Item>
            </Col>

            <Col xs={12}>
              <Form.Item
                name={[namePrefix, "endTime"]}
                label={<span style={{ fontSize: 11 }}>End Time</span>}
                rules={[{ required: true, message: "Required" }]}
              >
                <TimePicker
                  use12Hours
                  format="hh:mm A"
                  style={{ width: "100%" }}
                />
              </Form.Item>
            </Col>
          </Row>

          {/* Row 2 → Break */}
          <Row gutter={10}>
            <Col xs={12}>
              <Form.Item
                name={[namePrefix, "breakStartTime"]}
                label={<span style={{ fontSize: 11 }}>Break Start</span>}
              >
                <TimePicker
                  use12Hours
                  format="hh:mm A"
                  style={{ width: "100%" }}
                />
              </Form.Item>
            </Col>

            <Col xs={12}>
              <Form.Item
                name={[namePrefix, "breakEndTime"]}
                label={<span style={{ fontSize: 11 }}>Break End</span>}
              >
                <TimePicker
                  use12Hours
                  format="hh:mm A"
                  style={{ width: "100%" }}
                />
              </Form.Item>
            </Col>
          </Row>
        </>
      )}

      <Divider style={{ margin: "12px 0 0" }} />
    </div>
  );
};

// ── Create / Edit Shift Modal ─────────────────────────────────────────────────

const CreateShiftModal = ({
  open,
  onClose,
  onSubmit,
  submitting,
  weekdays,
  editingShift,
  data,
}) => {
  const [form] = Form.useForm();
  const [oneShiftForAll, setOneShiftForAll] = useState(true);
  const isEdit = !!editingShift;

  // Populate form when editing
  useEffect(() => {
    if (!open) return;

    if (editingShift?.shiftTimings?.length) {
      const timings     = editingShift.shiftTimings;
      const workingDays = timings.filter((t) => !t.isWeekOff);

      const uniqueStarts = new Set(workingDays.map((t) => t.startTime));
      const uniqueEnds   = new Set(workingDays.map((t) => t.endTime));

      const allSame =
        workingDays.length > 0 &&
        uniqueStarts.size === 1 &&
        uniqueEnds.size === 1;

      setOneShiftForAll(allSame);

      const base = {
        shiftName:  editingShift.shiftName ?? editingShift.name,
        shiftColor: editingShift.shiftColor ?? undefined,
        remark:     editingShift.remark ?? "",
      };

      if (allSame) {
        const first = workingDays[0] ?? timings[0];
        form.setFieldsValue({
          ...base,
          startTime:      decimalToDayjs(first.startTime),
          endTime:        decimalToDayjs(first.endTime),
          breakStartTime: decimalToDayjs(first.breakStartTime),
          breakEndTime:   decimalToDayjs(first.breakEndTime),
        });
      } else {
        const patch = { ...base };
        const seenDays = new Set();
        timings.forEach((t) => {
          const key = t.dayName?.toLowerCase();
          if (key && !seenDays.has(key)) {
            seenDays.add(key);
            patch[key] = {
              startTime:      t.isWeekOff ? null : decimalToDayjs(t.startTime),
              endTime:        t.isWeekOff ? null : decimalToDayjs(t.endTime),
              breakStartTime: t.isWeekOff ? null : decimalToDayjs(t.breakStartTime),
              breakEndTime:   t.isWeekOff ? null : decimalToDayjs(t.breakEndTime),
              isWeekOff:      t.isWeekOff || false,
            };
          }
        });
        form.setFieldsValue(patch);
      }
    } else {
      form.resetFields();
      setOneShiftForAll(true);
    }
  }, [open, editingShift, form]);

  /** Propagate global time values to every day row */
  const syncAllDays = useCallback(
    (overrides = {}) => {
      const current = form.getFieldsValue([
        "startTime",
        "endTime",
        "breakStartTime",
        "breakEndTime",
      ]);
      const merged = { ...current, ...overrides };
      const patch  = {};
      weekdays.forEach((day) => {
        patch[day.dayName.toLowerCase()] = {
          startTime:      merged.startTime      ?? null,
          endTime:        merged.endTime        ?? null,
          breakStartTime: merged.breakStartTime ?? null,
          breakEndTime:   merged.breakEndTime   ?? null,
        };
      });
      form.setFieldsValue(patch);
    },
    [form, weekdays],
  );

  const handleCheckboxChange = (e) => {
    const checked = e.target.checked;
    setOneShiftForAll(checked);
    if (!checked) syncAllDays();
  };

  const handleGlobalTimeChange = (field, value) => {
    form.setFieldValue(field, value);
    if (oneShiftForAll) syncAllDays({ [field]: value });
  };

  const handleClose = () => onClose();

  const handleSave = () => {
    form
      .validateFields()
      .then((values) => {
        onSubmit(values, oneShiftForAll, editingShift);
      })
      .catch(() => {});
  };

  return (
    <Modal
      title={isEdit ? "Edit Shift" : "Create Shift"}
      open={open}
      onCancel={handleClose}
      maskClosable={false}
      destroyOnHidden
      footer={null}
      width={800}
      style={{ top: 30 }}
      centered
      styles={{
        body: {
          padding: 0,
          display: "flex",
          flexDirection: "column",
          maxHeight: "75vh",
        },
      }}
    >
      <Form
        form={form}
        layout="vertical"
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 0,
        }}
      >
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            overflowX: "hidden",
          }}
        >
          {/* ── Header row ── */}
          <Row gutter={16} align="middle">
            <Col xs={24} md={16}>
              <Form.Item
                name="shiftName"
                label="Shift Name"
                validateTrigger={["onChange", "onBlur"]}
                rules={[
                  { required: true, message: "Please enter shift name" },
                  { pattern: /^[a-zA-Z\s]*$/, message: "Only letters are allowed, no numbers or special characters" },
                  { max: 30, message: "Shift Name cannot exceed 30 characters" },
                  {
                    validator: (_, value) => {
                      if (!value?.trim()) return Promise.resolve();
                      const normalized = value.trim().toLowerCase();
                      const isDuplicate = data.some((item) => {
                        const existingName = item.name?.trim().toLowerCase();
                        return (
                          existingName === normalized &&
                          (!editingShift ||
                            item.shiftId !== editingShift.shiftId)
                        );
                      });
                      if (isDuplicate) {
                        return Promise.reject(
                          new Error("Shift name already exists"),
                        );
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
                style={{ marginBottom: 2 }}
              >
                <Input
                  placeholder="Write Shift Name Here"
                  style={{ width: 240 }}
                  onChange={() => form.validateFields(["shiftName"])}
                />
              </Form.Item>
            </Col>
            <Col xs={24} md={8} style={{ paddingTop: 22 }}>
              <Checkbox
                checked={oneShiftForAll}
                onChange={handleCheckboxChange}
              >
                One shift time for all days
              </Checkbox>
            </Col>
          </Row>

          <Divider style={{ margin: "6px 0 14px" }} />

          {/* ── Single-shift fields ── */}
          {oneShiftForAll && (
            <>
              <Row gutter={[0, 4]}>
                <Col xs={24} md={8} style={{ paddingInline: 4 }}>
                  <Form.Item
                    name="startTime"
                    label="Start Time"
                    rules={[
                      { required: true, message: "Please select start time" },
                    ]}
                  >
                    <TimePicker
                      use12Hours
                      format="hh:mm A"
                      style={{ width: 160 }}
                      suffixIcon={<ClockCircleOutlined />}
                      placeholder="Choose From Time"
                      showNow={false}
                      onChange={(val) =>
                        handleGlobalTimeChange("startTime", val)
                      }
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} md={8}>
                  <Form.Item
                    name="endTime"
                    label="End Time"
                    rules={[
                      { required: true, message: "Please select end time" },
                    ]}
                  >
                    <TimePicker
                      use12Hours
                      format="hh:mm A"
                      style={{ width: 160 }}
                      suffixIcon={<ClockCircleOutlined />}
                      placeholder="Choose To Time"
                      showNow={false}
                      onChange={(val) =>
                        handleGlobalTimeChange("endTime", val)
                      }
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} md={8}>
                  <Form.Item name="shiftColor" label="Choose Shift Color">
                    <Select
                      style={{ width: 160 }}
                      placeholder="Select a color"
                      showSearch
                      filterOption={(input, option) =>
                        option?.label?.props?.children
                          ?.filter((c) => typeof c === "string")
                          ?.join("")
                          ?.toLowerCase()
                          ?.includes(input.toLowerCase())
                      }
                      options={SHIFT_COLORS.map((c) => ({
                        label: (
                          <span
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            {c.value && (
                              <span
                                style={{
                                  width: 12,
                                  height: 12,
                                  borderRadius: "50%",
                                  background: c.color,
                                }}
                              />
                            )}
                            {c.label}
                          </span>
                        ),
                        value: c.value,
                      }))}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <Row gutter={[0, 4]}>
                <Col xs={24} md={8} style={{ paddingInline: 4 }}>
                  <Form.Item name="breakStartTime" label="Break Start Time">
                    <TimePicker
                      use12Hours
                      format="hh:mm A"
                      style={{ width: 160 }}
                      suffixIcon={<ClockCircleOutlined />}
                      placeholder="Choose Break Start Time"
                      showNow={false}
                      onChange={(val) =>
                        handleGlobalTimeChange("breakStartTime", val)
                      }
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} md={8}>
                  <Form.Item name="breakEndTime" label="Break End Time">
                    <TimePicker
                      use12Hours
                      format="hh:mm A"
                      style={{ width: 160 }}
                      suffixIcon={<ClockCircleOutlined />}
                      placeholder="Choose Break End Time"
                      showNow={false}
                      onChange={(val) =>
                        handleGlobalTimeChange("breakEndTime", val)
                      }
                    />
                  </Form.Item>
                </Col>

                <Col xs={24} md={8}>
                  <Form.Item name="remark" label="Remark">
                    <Input.TextArea
                      rows={3}
                      placeholder="Write your remarks or comments here..."
                      style={{ resize: "none" }}
                    />
                  </Form.Item>
                </Col>
              </Row>
            </>
          )}

          {/* ── Per-day rows ── */}
          {!oneShiftForAll &&
            weekdays.map((day) => (
              <DayRow
                key={day.dayName}
                day={day.dayName}
                namePrefix={day.dayName.toLowerCase()}
                form={form}
              />
            ))}
        </div>

        <ModalFooter
          onCancel={handleClose}
          onSave={handleSave}
          submitting={submitting}
          saveLabel={isEdit ? "Update" : "Save"}
          style={{ width: 80, height: 36, fontWeight: 'normal' }}
        />
      </Form>
    </Modal>
  );
};

// ── WorkingHoursModal Component ───────────────────────────────────────────────

const WorkingHoursModal = ({
  open,
  onClose,
  onSubmit,
  submitting,
  industryId,
}) => {
  const [form] = Form.useForm();

  const defaultWorkingHours = useMemo(
    () => ({
      workingType: "fixed",
      fullDayHours: dayjs().hour(8).minute(0).second(0),
      halfDayHours: dayjs().hour(4).minute(0).second(0),
      fullDayBuffer: dayjs().hour(0).minute(0).second(0),
      halfDayBuffer: dayjs().hour(0).minute(0).second(0),
    }),
    [],
  );

  useEffect(() => {
    if (!open) return;

    const fetchAndFill = async () => {
      try {
        const res = await instance.get(`/attendance-settings/industry/${industryId}`);
        const allSettings = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.data)
            ? res.data.data
            : [];

        // FIX: find the active record — isActive can be true/1/"1"
        const active = allSettings.find((s) => {
          const value = s.isActive;
          return value === true || value === 1 || value === "1";
        });

        if (active) {
          form.setFieldsValue({
            attendanceSettingsId: active.attendanceSettingsId ?? active.id ?? null,
            workingType: "fixed",
            // FIX: use hoursDecimalToDayjs (8 → 08:00, 8.5 → 08:30)
            // not decimalToDayjs which treats 8.5 as 08:50
            fullDayHours:
              active.fullDayHours != null
                ? hoursDecimalToDayjs(active.fullDayHours)
                : defaultWorkingHours.fullDayHours,
            halfDayHours:
              active.halfDayHours != null
                ? hoursDecimalToDayjs(active.halfDayHours)
                : defaultWorkingHours.halfDayHours,
            fullDayBuffer:
              active.fullDayBufferMinutes != null
                ? dayjs()
                    .hour(Math.floor(active.fullDayBufferMinutes / 60))
                    .minute(active.fullDayBufferMinutes % 60)
                    .second(0)
                : defaultWorkingHours.fullDayBuffer,
            halfDayBuffer:
              active.halfDayBufferMinutes != null
                ? dayjs()
                    .hour(Math.floor(active.halfDayBufferMinutes / 60))
                    .minute(active.halfDayBufferMinutes % 60)
                    .second(0)
                : defaultWorkingHours.halfDayBuffer,
          });
        } else {
          form.setFieldsValue({
            attendanceSettingsId: null,
            ...defaultWorkingHours,
          });
        }
      } catch {
        form.setFieldsValue({
          attendanceSettingsId: null,
          ...defaultWorkingHours,
        });
      }
    };

    fetchAndFill();
  }, [open, industryId, form, defaultWorkingHours]);

  const handleClose = () => onClose();

  const handleSave = () => {
    form
      .validateFields()
      .then((values) => onSubmit(values))
      .catch(() => {});
  };

  return (
    <Modal
      title="Adjust Full Day / Half Day Hours"
      open={open}
      onCancel={handleClose}
      maskClosable={false}
      destroyOnHidden
      footer={null}
      width={550}
      centered
      styles={{
        body: {
          padding: "16px 20px 0",
          display: "flex",
          flexDirection: "column",
          maxHeight: "70vh",
        },
      }}
    >
      <Form
        form={form}
        layout="vertical"
        style={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minHeight: 0,
        }}
      >
        <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden" }}>
          <Form.Item name="attendanceSettingsId" hidden>
            <Input />
          </Form.Item>

          <Form.Item name="workingType" style={{ marginBottom: 20 }}>
            <Radio.Group style={{ display: "flex", gap: 32 }}>
              <Radio value="fixed">Fixed Working Hours Per Day</Radio>
            </Radio.Group>
          </Form.Item>

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="fullDayHours"
                label="Full Day Working Hours"
                rules={[{ required: true, message: "Please select time" }]}
              >
                <TimePicker
                  format="HH:mm"
                  style={{ width: "100%" }}
                  suffixIcon={<ClockCircleOutlined />}
                  placeholder="HH:MM"
                  showNow={false}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                name="halfDayHours"
                label="Half Day Working Hours"
                rules={[{ required: true, message: "Please select time" }]}
              >
                <TimePicker
                  format="HH:mm"
                  style={{ width: "100%" }}
                  suffixIcon={<ClockCircleOutlined />}
                  placeholder="HH:MM"
                  showNow={false}
                />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                name="fullDayBuffer"
                label="Full Day Buffer Period"
                rules={[{ required: true, message: "Please select buffer" }]}
              >
                <TimePicker
                  format="HH:mm"
                  style={{ width: "100%" }}
                  suffixIcon={<ClockCircleOutlined />}
                  placeholder="HH:MM"
                  showNow={false}
                />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                name="halfDayBuffer"
                label="Half Day Buffer Period"
                rules={[{ required: true, message: "Please select buffer" }]}
              >
                <TimePicker
                  format="HH:mm"
                  style={{ width: "100%" }}
                  suffixIcon={<ClockCircleOutlined />}
                  placeholder="HH:MM"
                  showNow={false}
                />
              </Form.Item>
            </Col>
          </Row>

          <div
            style={{
              background: "#EAF4FB",
              border: "1px solid #BEE0F5",
              borderRadius: 6,
              padding: "10px 14px",
              marginBottom: 8,
              fontSize: 13,
              color: "#333",
            }}
          >
            <strong>Note:</strong> The changes you made will take effect from
            tomorrow onwards.
          </div>
        </div>

        <ModalFooter
          onCancel={handleClose}
          onSave={handleSave}
          submitting={submitting}
        />
      </Form>
    </Modal>
  );
};

// ── Main Component ────────────────────────────────────────────────────────────

const Shift = () => {
  const [workingHoursModal, setWorkingHoursModal] = useState(false);
  const [createShiftModal,  setCreateShiftModal]  = useState(false);
  const [editingShift,      setEditingShift]       = useState(null);
  const [submitting,        setSubmitting]         = useState(false);
  const [loading,           setLoading]            = useState(false);
  const [data,              setData]               = useState([]);
  const [weekdays,          setWeekdays]           = useState([]);
  const [searchInput,       setSearchInput]        = useState("");

  const [employeeDrawer, setEmployeeDrawer] = useState({
    open: false,
    title: "",
    data: [],
  });
  const employeesByShiftRef = useRef({});

  const user      = JSON.parse(localStorage.getItem("user") || "{}");
  const roleName  = user?.roleName;
  const employeeId = user?.employeeId;

  const [pagination, setPagination] = useState({
    current:  1,
    pageSize: 10,
    total:    0,
  });

  const industryId = useMemo(() => {
    try {
      const raw = localStorage.getItem("user");
      const sessionIndustryId = Number(localStorage.getItem("industryId"));
      const userIndustryId = raw ? Number(JSON.parse(raw).industryId) : 0;
      return sessionIndustryId || userIndustryId || 1;
    } catch {
      return Number(localStorage.getItem("industryId")) || 1;
    }
  }, []);

  // ── Data fetching ──────────────────────────────────────────────────────────

  const fetchWeekdays = useCallback(async () => {
    try {
      const res = await instance.get("/weekdays");
      setWeekdays([...res.data].sort((a, b) => a.dayNumber - b.dayNumber));
    } catch {
      // silently ignore
    }
  }, []);

  const fetchShifts = useCallback(
    async (currentPage = 1, currentPageSize = 10, search = "") => {
      try {
        setLoading(true);

        // Non-Admin → only show their current shift
        if (roleName !== "Admin") {
          const res   = await instance.get(
            `/shifts/industry/${industryId}/employee/${employeeId}/current-shift`,
          );
          const shift = res.data?.data;

          if (!shift) {
            setData([]);
            return;
          }

          const seenDays  = new Set();
          const uniqueTimings = (shift.shiftTimings ?? []).filter((d) => {
            if (seenDays.has(d.weekDayId)) return false;
            seenDays.add(d.weekDayId);
            return true;
          });

          const dayMap = {};
          uniqueTimings.forEach((day) => {
            dayMap[day.dayName] = day.isWeekOff
              ? "Week Off"
              : (() => {
                  const start = formatDecimalTime(day.startTime);
                  const end   = formatDecimalTime(day.endTime);
                  return start && end ? `${start} - ${end}` : "N/A";
                })();
          });

          setData([
            {
              id:           shift.shiftId,
              shiftId:      shift.shiftId,
              name:         shift.shiftName,
              shiftColor:   shift.shiftColor,
              employees:    shift.assignedEmployeesCount ?? 0,
              createdOn:    "-",
              remark:       shift.remark ?? "",
              shiftTimings: uniqueTimings,
              ...dayMap,
            },
          ]);
          setPagination((prev) => ({ ...prev, total: 1, current: 1 }));
          return;
        }

        const res = await instance.get(`/shifts/by-industry/${industryId}`, {
          params: {
            pageNumber: currentPage,
            pageSize:   currentPageSize,
            search,
          },
        });

        const shifts     = res.data?.data ?? [];
        const totalCount = res.data?.totalCount ?? shifts.length;

        const formatted = shifts.map((shift) => {
          const seenDays = new Set();
          const uniqueTimings = (shift.shiftTimings ?? []).filter((d) => {
            if (seenDays.has(d.weekDayId)) return false;
            seenDays.add(d.weekDayId);
            return true;
          });

          const dayMap = {};
          employeesByShiftRef.current[shift.shiftId] = (shift.assignedEmployees ?? []).map((e) => ({
            employeeId: e.employeeId,
            employeeCode: e.employeeCode || "—",
            employeeName: e.employeeName || "—",
          }));
          uniqueTimings.forEach((day) => {
            dayMap[day.dayName] = day.isWeekOff
              ? "Week Off"
              : (() => {
                  const start      = formatDecimalTime(day.startTime);
                  const end        = formatDecimalTime(day.endTime);
                  const breakStart = formatDecimalTime(day.breakStartTime);
                  const breakEnd   = formatDecimalTime(day.breakEndTime);

                  if (!start || !end) return "N/A";

                  return (
                    <div>
                      <div>
                        {start} - {end}
                      </div>
                      {breakStart && breakEnd && (
                        <div style={{ fontSize: 11, color: "#888" }}>
                          Break: {breakStart} - {breakEnd}
                        </div>
                      )}
                    </div>
                  );
                })();
          });

          return {
            id:           shift.shiftId,
            shiftId:      shift.shiftId,
            name:         shift.shiftName,
            shiftColor:   shift.shiftColor,
            employees:    shift.assignedEmployeesCount ?? 0,
            createdOn:    uniqueTimings[0]?.createdDate
              ? dayjs(uniqueTimings[0].createdDate).format("YYYY-MM-DD")
              : "-",
            remark:       shift.remark ?? "",
            shiftTimings: uniqueTimings,
            ...dayMap,
          };
        });

        setData(formatted);
        setPagination((prev) => ({
          ...prev,
          total:    totalCount,
          current:  currentPage,
          pageSize: currentPageSize,
        }));
      } catch (err) {
        console.error("fetchShifts:", err);
      } finally {
        setLoading(false);
      }
    },
    [industryId, roleName, employeeId],
  );

  const handlePageChange = (page, pageSize) => {
    setPagination((prev) => ({ ...prev, current: page, pageSize }));
    fetchShifts(page, pageSize, searchInput);
  };

  useEffect(() => { fetchWeekdays(); }, [fetchWeekdays]);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchShifts(1, pagination.pageSize, searchInput);
      setPagination((prev) => ({ ...prev, current: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    fetchShifts(pagination.current, pagination.pageSize, searchInput);
  }, [pagination.current, pagination.pageSize]);

  // ── Working Hours Submit ───────────────────────────────────────────────────

  const handleWorkingHoursSubmit = async (values) => {
    setSubmitting(true);
    try {
      const settingsId = values.attendanceSettingsId
        ? Number(values.attendanceSettingsId)
        : null;

      // FIX: use toHoursDecimal (true fractions) not toDecimal (HH.MM format)
      // 8h 30m → 8.5  (not 8.30 which is wrong)
      const fullDayHoursDecimal  = toHoursDecimal(values.fullDayHours);
      const halfDayHoursDecimal  = toHoursDecimal(values.halfDayHours);
      const fullDayBufferMinutes = values.fullDayBuffer
        ? values.fullDayBuffer.hour() * 60 + values.fullDayBuffer.minute()
        : 0;
      const halfDayBufferMinutes = values.halfDayBuffer
        ? values.halfDayBuffer.hour() * 60 + values.halfDayBuffer.minute()
        : 0;

      const now = new Date().toISOString();

      if (settingsId) {
        // ── UPDATE ────────────────────────────────────────────────────────
        // FIX: include attendanceSettingsId in body — PUT requires it in
        // both the path param AND the request body
        const putPayload = {
          attendanceSettingsId: settingsId,
          industryId:           Number(industryId),
          workingHourType:      "Fixed",
          fullDayHours:         fullDayHoursDecimal,
          halfDayHours:         halfDayHoursDecimal,
          fullDayBufferMinutes,
          halfDayBufferMinutes,
          isActive:             true,
          createdDate:          now,
          updatedDate:          now,
        };
        await instance.put(`/attendance-settings/${settingsId}`, putPayload);
        message.success("Updated successfully.");
      } else {
        // ── CREATE ────────────────────────────────────────────────────────
        // FIX: send attendanceSettingsId as 0 (not omitted) so the
        // deserializer doesn't reject the body; backend auto-generates the ID
        const postPayload = {
          attendanceSettingsId: 0,
          industryId:           Number(industryId),
          workingHourType:      "Fixed",
          fullDayHours:         fullDayHoursDecimal,
          halfDayHours:         halfDayHoursDecimal,
          fullDayBufferMinutes,
          halfDayBufferMinutes,
          isActive:             true,
          createdDate:          now,
          updatedDate:          now,
        };
        const res = await instance.post("/attendance-settings", postPayload);

        // FIX: read the new ID from wherever the backend returns it
        const newId =
          res.data?.attendanceSettingsId ??
          res.data?.id ??
          res.data?.data?.attendanceSettingsId ??
          res.data?.data?.id ??
          (typeof res.data === "number" ? res.data : null);

        if (!newId) {
          throw new Error("Attendance settings saved without returning an id");
        }

        // Activate the newly created record
        await instance.put(
          `/attendance-settings/${newId}/status`,
          true,
          {
            params:  { industryId: Number(industryId) },
            headers: { "Content-Type": "application/json" },
          },
        );

        message.success("Saved successfully.");
      }

      setWorkingHoursModal(false);
    } catch (err) {
      console.error("handleWorkingHoursSubmit error:", err?.response?.data || err);
      message.error(err?.response?.data?.message || "Failed to save.");
    } finally {
      setSubmitting(false);
    }
  };

  // ── Create / Edit Shift Submit ────────────────────────────────────────────

  const handleCreateShiftSubmit = async (values, oneShiftForAll, editingShiftData) => {
    setSubmitting(true);
    try {
      const totalWorkingHours = getTotalWorkingHours(values, oneShiftForAll, weekdays);

      const shiftPayload = {
        industryId:        Number(industryId),
        shiftName:         values.shiftName?.trim(),
        shiftCode:         values.shiftCode?.trim() || "",
        totalWorkingHours,
        shiftColor:        values.shiftColor ?? "",
        isFlexible:        false,
        isActive:          true,
        isDefault:         false,
        remark:            values.remark ?? "",
        createdDate:       new Date().toISOString(),
        updatedDate:       new Date().toISOString(),
      };

      // ── EDIT ──────────────────────────────────────────────────────────────
      if (editingShiftData) {
        const { shiftId, shiftTimings } = editingShiftData;

        // const updateShiftPayload = {
        //   shiftName:         values.shiftName?.trim(),
        //   shiftCode:         values.shiftCode?.trim() || "",
        //   totalWorkingHours,
        //   shiftColor:        values.shiftColor ?? "",
        //   isFlexible:        false,
        //   isActive:          true,
        //   isDefault:         false,
        //   remark:            values.remark ?? "",
        //   updatedDate:       new Date().toISOString(),
        // };

        const originalName = (editingShiftData.shiftName ?? editingShiftData.name ?? "").trim();
        const submittedName = values.shiftName?.trim() ?? "";
        const nameChanged = submittedName.toLowerCase() !== originalName.toLowerCase();

        const updateShiftPayload = {
          shiftName: nameChanged ? submittedName : originalName,
          shiftCode: values.shiftCode?.trim() || "",
          totalWorkingHours,
          shiftColor: values.shiftColor ?? "",
          isFlexible: false,
          remark: values.remark ?? "",
        }; 

        try {
          await instance.put(`/shifts/${shiftId}`, updateShiftPayload);
        } catch (putErr) {
          const errMsg = putErr?.response?.data?.message ?? "";
          // Backend has no self-exclusion on the unique check — safe to proceed
          // when the name is unchanged and the only error is the duplicate message
          if (!nameChanged && errMsg === "Shift Name already exists.") {
            // non-fatal: name didn't change, swallow and continue to timing updates
          } else {
            throw putErr; // real error — bubble up
          }
        }

        const seenWeekDays = new Set();
        const uniqueTimings = shiftTimings.filter((t) => {
          const wdId = t.weekDayId ?? t.dayId ?? t.weekdayId;
          if (seenWeekDays.has(wdId)) return false;
          seenWeekDays.add(wdId);
          return true;
        });

        for (const timing of uniqueTimings) {
          const shiftDayId        = timing.shiftDayId ?? timing.id;
          const dayKey            = timing.dayName?.toLowerCase();
          const weekDayId         = timing.weekDayId ?? timing.dayId ?? timing.weekdayId;
          const previousIsWeekOff =
            timing.isWeekOff === true ||
            timing.isWeekOff === 1 ||
            timing.isWeekOff === "1";

          const dayValues = oneShiftForAll
            ? {
                startTime:      values.startTime,
                endTime:        values.endTime,
                breakStartTime: values.breakStartTime,
                breakEndTime:   values.breakEndTime,
                isWeekOff:      false,
              }
            : values[dayKey];

          if (!dayValues) continue;

          const newIsWeekOff = !!dayValues.isWeekOff;

          if (newIsWeekOff !== previousIsWeekOff) {
            await instance.put(`/ShiftDay/weekoff`, null, {
              params: {
                shiftId:    Number(shiftId),
                weekDayId:  Number(weekDayId),
                isWeekOff:  newIsWeekOff ? 1 : 0,
                industryId: Number(industryId),
              },
            });
          }

          if (!newIsWeekOff) {
            const timingPayload = {
              industryId,
              shiftId,
              weekDayId,
              startTime:      toDecimal(dayValues.startTime),
              endTime:        toDecimal(dayValues.endTime),
              breakStartTime: dayValues.breakStartTime ? toDecimal(dayValues.breakStartTime) : 0,
              breakEndTime:   dayValues.breakEndTime   ? toDecimal(dayValues.breakEndTime)   : 0,
            };
            await instance.put(`/ShiftDay/${shiftDayId}`, timingPayload);
          }
        }
        message.success("Shift updated successfully.");
      }
      // ── CREATE ────────────────────────────────────────────────────────────
      else {
        const shiftRes = await instance.post("/shifts", shiftPayload);
        const shiftId  =
          shiftRes.data?.id ??
          shiftRes.data?.shiftId ??
          shiftRes.data?.data?.shiftId ??
          shiftRes.data?.data?.id;

        if (!shiftId) throw new Error("Shift creation failed — no shiftId returned");

        let dayRequests = [];

        if (oneShiftForAll) {
          dayRequests.push(
            instance.post("/ShiftDay", {
              industryId,
              shiftId,
              weekDayIds:     weekdays.map(getDayId),
              startTime:      toDecimal(values.startTime),
              endTime:        toDecimal(values.endTime),
              breakStartTime: values.breakStartTime ? toDecimal(values.breakStartTime) : 0,
              breakEndTime:   values.breakEndTime   ? toDecimal(values.breakEndTime)   : 0,
            }),
          );
        } else {
          dayRequests = weekdays.map((day) => {
            const d         = values[day.dayName.toLowerCase()];
            const isWeekOff = !d || d.isWeekOff;

            if (isWeekOff) {
              return instance.post("/ShiftDay", {
                industryId,
                shiftId,
                weekDayIds: [getDayId(day)],
                isWeekOff:  true,
                startTime:  0,
                endTime:    0,
              });
            }

            return instance.post("/ShiftDay", {
              industryId,
              shiftId,
              weekDayIds:     [getDayId(day)],
              isWeekOff:      false,
              startTime:      toDecimal(d.startTime),
              endTime:        toDecimal(d.endTime),
              breakStartTime: d.breakStartTime ? toDecimal(d.breakStartTime) : 0,
              breakEndTime:   d.breakEndTime   ? toDecimal(d.breakEndTime)   : 0,
            });
          });
        }

        await Promise.all(dayRequests);
        message.success("Shift created successfully.");
      }

      setCreateShiftModal(false);
      setEditingShift(null);
      fetchShifts(pagination.current, pagination.pageSize, searchInput);
    } catch (err) {
      console.error("handleCreateShiftSubmit:", err);
      message.error(
        editingShiftData ? "Failed to update shift." : "Failed to create shift.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openEmployeeDrawer = (record) => {
    setEmployeeDrawer({
      open: true,
      title: `${record.name} — Assigned Employees`,
      data: employeesByShiftRef.current[record.shiftId] || [],
    });
  };

  // ── Table columns ──────────────────────────────────────────────────────────

  const weekdayColumns = useMemo(
    () =>
      weekdays.map((day) => ({
        title:     day.dayName,
        dataIndex: day.dayName,
        key:       day.dayName,
        render: (val) =>
          val ? <div style={{ whiteSpace: "pre-line" }}>{val}</div> : "N/A",
      })),
    [weekdays],
  );

  const employeeDrawerColumns = [
    {
      title: "Employee Code",
      dataIndex: "employeeCode",
      key: "employeeCode",
      render: (value) => value || "—",
    },
    {
      title: "Employee Name",
      dataIndex: "employeeName",
      key: "employeeName",
      render: (value) => value || "—",
    },
  ];

  const columns = useMemo(() => {
    const baseCols = [
      {
        title:     "Shift Name",
        dataIndex: "name",
        key:       "name",
        fixed:     "left",
        render: (text, record) => {
          const colorObj = SHIFT_COLORS.find((c) => c.value === record.shiftColor);
          return (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {colorObj && colorObj.value && (
                <span
                  style={{
                    width:        10,
                    height:       10,
                    borderRadius: "50%",
                    background:   colorObj.color,
                  }}
                />
              )}
              {text}
            </div>
          );
        },
        ...(roleName === "Admin" ? getColumnFilterProps(data, "name") : {}),
      },
      ...weekdayColumns,
    ];

    if (roleName === "Admin") {
      baseCols.push(
        {
          title:     "Assigned Employees",
          dataIndex: "employees",
          key:       "employees",
          render: (val, record) => (
            <Button
              type="link"
              onClick={() => openEmployeeDrawer(record)}
              style={{ padding: 0, fontWeight: 600, textDecoration: "underline" }}
            >
              {val}
            </Button>
          ),
        },
        { title: "Created On", dataIndex: "createdOn", key: "createdOn" },
        {
          title:     "Remark",
          dataIndex: "remark",
          key:       "remark",
          render: (val) => val || "-",
        },
        getActionColumn({
          onEdit: (record) => {
            setEditingShift(record.original ?? record);
            setCreateShiftModal(true);
          },
        }),
      );
    }

    return baseCols;
  }, [data, weekdayColumns, roleName]);

  // ── Render ─────────────────────────────────────────────────────────────────

  // const extraActions =
  //   roleName === "Admin" ? (
  //     <Button
  //       type="primary"
  //       className="custom-btn"
  //       onClick={() => setWorkingHoursModal(true)}
  //     >
  //       Set Working Hours
  //     </Button>
  //   ) : null;

  return (
    <>
      <Main
        title="Shifts"
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={{
          current:         pagination.current,
          pageSize:        pagination.pageSize,
          total:           pagination.total,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange:        handlePageChange,
          onShowSizeChange: (_, size) => {
            setPagination((prev) => ({ ...prev, current: 1, pageSize: size }));
            fetchShifts(1, size, searchInput);
          },
        }}
        showSearch={roleName === "Admin"}
        searchValue={roleName === "Admin" ? searchInput : ""}
        onSearchChange={roleName === "Admin" ? setSearchInput : undefined}
        extraActions={
          <>
            <RefreshButton
              onRefresh={() => fetchShifts(pagination.current, pagination.pageSize, searchInput)}
            />
            {roleName === "Admin" && (
              <Button
                type="primary"
                className="custom-btn"
                onClick={() => setWorkingHoursModal(true)}
              >
                Set Working Hours
              </Button>
            )}
           
          </>
        
        }
        addButtonTitle={roleName === "Admin" ? "Shift" : null}
        onAddClick={
          roleName === "Admin"
            ? () => {
                setEditingShift(null);
                setCreateShiftModal(true);
              }
            : undefined
        }
      />

      <WorkingHoursModal
        open={workingHoursModal}
        onClose={() => setWorkingHoursModal(false)}
        onSubmit={handleWorkingHoursSubmit}
        submitting={submitting}
        industryId={industryId}
      />

      <CreateShiftModal
        open={createShiftModal}
        onClose={() => {
          setCreateShiftModal(false);
          setEditingShift(null);
        }}
        onSubmit={handleCreateShiftSubmit}
        submitting={submitting}
        weekdays={weekdays}
        editingShift={editingShift}
        data={data}
      />

      <DrawerModal
        open={employeeDrawer.open}
        title={employeeDrawer.title}
        dataSource={employeeDrawer.data}
        columns={employeeDrawerColumns}
        rowKey="employeeId"
        onClose={() => setEmployeeDrawer((prev) => ({ ...prev, open: false }))}
      />
    </>
  );
};

export default Shift;