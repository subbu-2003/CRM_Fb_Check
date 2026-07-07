import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Modal,
  Input,
  Radio,
  Button,
  Space,
  Row,
  Col,
  Typography,
  Divider,
} from "antd";
import {
  CloseCircleFilled,
  CheckCircleFilled,
  LoadingOutlined,
} from "@ant-design/icons";
import instance from "../../Axios";

const { Text } = Typography;

// ✅ Fixed: fn stored in a ref so the debounced wrapper stays stable across renders.
const useDebounce = (fn, delay = 800) => {
  const timer = useRef(null);
  const fnRef = useRef(fn);
  useEffect(() => { fnRef.current = fn; }, [fn]);

  return useCallback((...args) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => fnRef.current(...args), delay);
  }, [delay]);
};

const StatusLine = ({ checking, checkStatus, checkMessage }) => {
  if (checking) {
    return (
      <div style={styles.statusLine}>
        <LoadingOutlined style={{ color: "#8c8c8c", fontSize: 12 }} />
        <span style={{ color: "#8c8c8c" }}>Checking availability…</span>
      </div>
    );
  }
  if (checkStatus === "duplicate") {
    return (
      <div style={styles.statusLine}>
        <CloseCircleFilled style={{ color: "#ff4d4f", fontSize: 12 }} />
        <span style={{ color: "#ff4d4f", flex: 1 }}>{checkMessage}</span>
      </div>
    );
  }
  if (checkStatus === "available") {
    return (
      <div style={styles.statusLine}>
        <CheckCircleFilled style={{ color: "#52c41a", fontSize: 12 }} />
        <span style={{ color: "#52c41a" }}>{checkMessage}</span>
      </div>
    );
  }
  return null;
};

const styles = {
  statusLine: {
    display: "flex",
    alignItems: "center",
    gap: 6,
    marginTop: 5,
    fontSize: 12,
    minHeight: 18,
  },
};

const QuotationNumberConfigModal = ({
  visible,
  onCancel,
  industryId,
  currentPrefix = "QP-",
  currentNumber = "00001",
  onSave,
}) => {
  const [mode, setMode] = useState("auto");
  const [prefix, setPrefix] = useState("");
  const [nextNumber, setNextNumber] = useState("");
  const [manualNumber, setManualNumber] = useState("");

  const [loadingNumber, setLoadingNumber] = useState(false);
  const [checking, setChecking] = useState(false);
  const [checkStatus, setCheckStatus] = useState(null);
  const [checkMessage, setCheckMessage] = useState("");
  const [saveLoading, setSaveLoading] = useState(false);

  const clearStatus = () => { setCheckStatus(null); setCheckMessage(""); };

  useEffect(() => {
    if (visible) {
      setMode("auto");
      setManualNumber("");
      clearStatus();
      generateNextNumber();
    }
  }, [visible]);

  const generateNextNumber = async () => {
    try {
      setLoadingNumber(true);
      const user = JSON.parse(localStorage.getItem("user"));
      const industryCode = user?.industryCode;

      const res = await instance.get(`/quotation/GetLatestRecord/${industryId}`);
      const response = res.data;

      const quotation = response?.quotationNumber
        ? response
        : response?.data?.quotationNumber
        ? response.data
        : Array.isArray(response)
        ? response[0]
        : null;

      if (quotation?.quotationNumber) {
        const lastNumber = quotation.quotationNumber;
        const parts = lastNumber.split("-");
        const numberPart = parts[parts.length - 1];
        const next = (parseInt(numberPart, 10) + 1)
          .toString()
          .padStart(numberPart.length, "0");
        setPrefix(parts.slice(0, -1).join("-") + "-");
        setNextNumber(next);
      } else {
        setPrefix(`QP-${industryCode}-`);
        setNextNumber("1001");
      }
    } catch {
      const user = JSON.parse(localStorage.getItem("user"));
      const industryCode = user?.industryCode;
      setPrefix(`QP-${industryCode}-`);
      setNextNumber("1001");
    } finally {
      setLoadingNumber(false);
    }
  };

  const checkDuplicate = async (numberToCheck) => {
    if (!numberToCheck?.trim()) return;
    setChecking(true);
    clearStatus();
    try {
      const res = await instance.get(`/Quotation/check-duplicate`, {
        params: { quotationNumber: numberToCheck, industryId },
      });
      const isDuplicate = res.data?.isDuplicate || false;
      if (isDuplicate) {
        setCheckStatus("duplicate");
        setCheckMessage(`"${numberToCheck}" already exists.`);
      } else {
        setCheckStatus("available");
        setCheckMessage(`"${numberToCheck}" is available.`);
      }
    } catch {
      setCheckStatus(null);
    } finally {
      setChecking(false);
    }
  };

  const debouncedCheck = useDebounce(checkDuplicate, 800);

  const handleSave = async () => {
    const numberToCheck =
      mode === "manual" ? manualNumber : `${prefix}${nextNumber}`;

    if (!numberToCheck?.trim()) {
      setCheckStatus("duplicate");
      setCheckMessage("Please enter a quotation number.");
      return;
    }

    setSaveLoading(true);
    try {
      let isDuplicate = false;
      try {
        const res = await instance.get(`/Quotation/check-duplicate`, {
          params: { quotationNumber: numberToCheck, industryId },
        });
        isDuplicate = res.data?.isDuplicate || false;
      } catch {
        // If check endpoint unavailable, proceed with save
      }

      if (isDuplicate) {
        setCheckStatus("duplicate");
        setCheckMessage(`"${numberToCheck}" already exists. Please use a different number.`);
        return;
      }

      await onSave?.({ prefix, nextNumber, isManual: mode === "manual", manualNumber });
      onCancel();
    } finally {
      setSaveLoading(false);
    }
  };

  const inputSuffix = loadingNumber ? <LoadingOutlined spin /> : null;

  return (
    <Modal
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={520}
      title="Configure Quotation Number Preferences"
    >
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>

        <Text type="secondary">
          Your quotation numbers are set on auto-generate mode to save your time.
          Are you sure about changing this setting?
        </Text>

        <Radio.Group
          value={mode}
          onChange={(e) => {
            setMode(e.target.value);
            clearStatus();
          }}
        >
          <Space direction="vertical" style={{ width: "100%" }}>

            <Radio value="auto">Continue auto-generating Quotation numbers</Radio>

            {mode === "auto" && (
              <>
                <Row gutter={12}>
                  <Col span={12}>
                    <Input
                      placeholder="Prefix"
                      value={prefix}
                      disabled={loadingNumber}
                      onChange={(e) => {
                        const val = e.target.value;
                        setPrefix(val);
                        clearStatus();
                        debouncedCheck(`${val}${nextNumber}`);
                      }}
                    />
                  </Col>
                  <Col span={12}>
                    <Input
                      placeholder="Next Number"
                      value={nextNumber}
                      disabled={loadingNumber}
                      suffix={inputSuffix}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNextNumber(val);
                        clearStatus();
                        debouncedCheck(`${prefix}${val}`);
                      }}
                    />
                  </Col>
                </Row>
                <StatusLine
                  checking={checking}
                  checkStatus={checkStatus}
                  checkMessage={checkMessage}
                />
              </>
            )}

            <Radio value="manual">Enter quotation numbers manually</Radio>

            {mode === "manual" && (
              <>
                <Input
                  placeholder="Quotation Number"
                  value={manualNumber}
                  onChange={(e) => {
                    const val = e.target.value;
                    setManualNumber(val);
                    clearStatus();
                    debouncedCheck(val);
                  }}
                />
                <StatusLine
                  checking={checking}
                  checkStatus={checkStatus}
                  checkMessage={checkMessage}
                />
              </>
            )}

          </Space>
        </Radio.Group>

        <Divider style={{ margin: "8px 0" }} />

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <Space>
            <Button
              type="primary"
              onClick={handleSave}
              loading={saveLoading}
              disabled={checkStatus === "duplicate" || loadingNumber || checking}
              className="custom-btn"
            >
              Save
            </Button>
            <Button onClick={onCancel}>Cancel</Button>
          </Space>
        </div>

      </Space>
    </Modal>
  );
};

export default QuotationNumberConfigModal;