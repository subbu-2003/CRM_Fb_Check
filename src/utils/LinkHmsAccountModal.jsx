import { useState } from "react";
import { Modal, Input, Button, Alert, Descriptions, message } from "antd";
import axios from "../../utils/Axios"; // your existing configured Axios instance

// Standalone modal — mount it from inside your existing "Create/Edit Employee"
// screen (e.g. render <LinkHmsAccountModal .../> conditionally), without editing
// the employee CRUD logic itself.
export default function LinkHmsAccountModal({ employeeId, email, visible, onClose, onLinked }) {
  const [checking, setChecking] = useState(false);
  const [linking, setLinking] = useState(false);
  const [hmsAccount, setHmsAccount] = useState(null);
  const [searched, setSearched] = useState(false);

  const checkHmsAccount = async () => {
    setChecking(true);
    setSearched(true);
    try {
      const { data } = await axios.get("/api/employees/check-hms-account", {
        params: { email },
      });
      setHmsAccount(data.found ? data : null);
    } catch {
      message.error("Could not check HMS account.");
    } finally {
      setChecking(false);
    }
  };

  const linkAccount = async () => {
    setLinking(true);
    try {
      await axios.post("/api/employees/link-account", {
        employeeId,
        hmsMemberId: hmsAccount.memberId,
      });
      message.success("Account linked successfully.");
      onLinked?.();
      onClose();
    } catch {
      message.error("Failed to link account.");
    } finally {
      setLinking(false);
    }
  };

  return (
    <Modal title="Link HMS Account" open={visible} onCancel={onClose} footer={null}>
      <Input value={email} disabled style={{ marginBottom: 12 }} />
      <Button onClick={checkHmsAccount} loading={checking} block>
        Check HMS Account
      </Button>

      {searched && !checking && !hmsAccount && (
        <Alert
          style={{ marginTop: 12 }}
          type="warning"
          message="No matching HMS account found for this email."
        />
      )}

      {hmsAccount && (
        <>
          <Descriptions style={{ marginTop: 16 }} bordered size="small" column={1}>
            <Descriptions.Item label="Name">{hmsAccount.name}</Descriptions.Item>
            <Descriptions.Item label="Member ID">{hmsAccount.memberId}</Descriptions.Item>
            <Descriptions.Item label="Email">{hmsAccount.email}</Descriptions.Item>
          </Descriptions>
          <Button
            type="primary"
            block
            style={{ marginTop: 12 }}
            loading={linking}
            onClick={linkAccount}
          >
            Link Account
          </Button>
        </>
      )}
    </Modal>
  );
}