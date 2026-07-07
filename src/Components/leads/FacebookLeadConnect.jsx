import React, { useEffect, useState } from "react";
import { Modal, Button, Select, Divider, Typography, Spin, Empty, Tag } from "antd";
import { FacebookFilled, ReloadOutlined } from "@ant-design/icons";
import instance from "../../Axios";
import { showSuccessToast, showErrorToast, showInfoToast } from "../../utils/toastutils";

const { Text, Title } = Typography;

// Public — this is fine to expose in the frontend, it's not a secret.
const FACEBOOK_APP_ID = "1724204818998259";
const GRAPH_VERSION = "v19.0";

/**
 * Modal: connect a Facebook Page → pick a Lead Form → import leads
 * into this industry's Leads list.
 *
 * NOTE: This version talks to the Facebook Graph API directly from the
 * browser using the tokens returned by FB.login / /me/accounts.
 * Nothing is persisted on our backend — all state lives only in this
 * component for the current session. The backend calls are left in
 * place (commented out) in case persistence is added back later.
 *
 * Usage: <FacebookLeadConnect open={open} onClose={() => setOpen(false)}
 *                              onLeadsImported={() => fetchLeads(...)} />
 */
export default function FacebookLeadConnect({ open, onClose, onLeadsImported }) {
  const industryId = Number(localStorage.getItem("industryId")) || 1;
  const employeeId = Number(localStorage.getItem("employeeId")) || null;
  const employeeName = localStorage.getItem("employeeName") || "";

  const [sdkLoaded, setSdkLoaded] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [pages, setPages] = useState([]);
  const [selectedPageId, setSelectedPageId] = useState("");
  const [connected, setConnected] = useState(null); // { pageId, pageName, pageAccessToken, leadFormId, leadFormName }
  const [forms, setForms] = useState([]);
  const [selectedFormId, setSelectedFormId] = useState("");
  const [busy, setBusy] = useState(false);

  // ── load FB SDK once ──────────────────────────────────────────
  useEffect(() => {
    if (!open) return;

    if (document.getElementById("facebook-jssdk")) {
      setSdkLoaded(true);
    } else {
      const script = document.createElement("script");
      script.id = "facebook-jssdk";
      script.src = "https://connect.facebook.net/en_US/sdk.js";
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);

      window.fbAsyncInit = () => {
        window.FB.init({ appId: FACEBOOK_APP_ID, cookie: true, xfbml: false, version: GRAPH_VERSION });
        setSdkLoaded(true);
      };
    }

    // ── BACKEND API (disabled) ──────────────────────────────────
    // Previously checked if this industry already had a saved connection.
    // Since we're no longer persisting to our backend, there is nothing
    // to restore — every session starts fresh with Facebook login.
    //
    // instance
    //   .get(`/FacebookIntegration/connection/${industryId}`)
    //   .then((res) => {
    //     setConnected(res.data);
    //     if (res.data?.leadFormId) setSelectedFormId(res.data.leadFormId);
    //   })
    //   .catch(() => setConnected(null));
  }, [open, industryId]);

  // ── FB login → list pages the user manages ────────────────────
 const handleFacebookLogin = () => {

  if (!sdkLoaded) {
    showErrorToast("Facebook SDK not loaded yet.");
    return;
  }

  if (
    window.location.protocol !== "https:" &&
    window.location.hostname !== "localhost"
  ) {
    showErrorToast("Facebook Login requires HTTPS.");
    return;
  }

  setLoggingIn(true);

  window.FB.login(

    (response) => {
      
      setLoggingIn(false);

      console.log("Facebook Login:", response);

      if (!response.authResponse) {

        showInfoToast("Facebook login cancelled.");

        return;
      }

      const accessToken = response.authResponse.accessToken;

      console.log("User Access Token:", accessToken);

      localStorage.setItem(
        "facebook_access_token",
        accessToken
      );

      fetchPages(accessToken);

    },

    {
      scope:
        "public_profile,pages_show_list,pages_read_engagement,leads_retrieval",
      return_scopes: true
    }

  );

};

  // ── list pages the logged-in user manages (direct Graph API call) ──
  const fetchPages = async (userAccessToken) => {
    try {
      setBusy(true);
      const res = await fetch(
        `https://graph.facebook.com/${GRAPH_VERSION}/me/accounts?fields=id,name,access_token&limit=100&access_token=${userAccessToken}`
      );
      const data = await res.json();
      if (data.error) {
        showErrorToast(data.error.message);
        return;
      }
      setPages(data.data || []);
      if (!data.data?.length) showInfoToast("No Facebook Pages found for this account.");
    } catch (err) {
      showErrorToast("Failed to load Facebook Pages.");
    } finally {
      setBusy(false);
    }
  };

  // ── "connect" the chosen page — kept entirely client-side, no backend call ──
  const handleConnectPage = async () => {
    const page = pages.find((p) => p.id === selectedPageId);
    if (!page) return;

    try {
      setBusy(true);

      // ── BACKEND API (disabled) ──────────────────────────────
      // Previously saved the page + long-lived token exchange to our backend:
      //
      // await instance.post("/FacebookIntegration/connect-page", {
      //   industryId,
      //   pageId: page.id,
      //   pageName: page.name,
      //   pageAccessToken: page.access_token,
      //   createdBy: employeeName,
      // });

      showSuccessToast(`Connected to Page "${page.name}"`);
      setConnected({
        pageId: page.id,
        pageName: page.name,
        pageAccessToken: page.access_token,
        leadFormId: null,
        leadFormName: null,
      });
      loadForms(page.id, page.access_token);
    } catch (err) {
      showErrorToast("Failed to connect page.");
    } finally {
      setBusy(false);
    }
  };

  // ── list the Lead Ad forms on the connected page (direct Graph API call) ──
  const loadForms = async (pageId, pageAccessToken) => {
    const id = pageId || connected?.pageId;
    const token = pageAccessToken || connected?.pageAccessToken;
    if (!id || !token) return;

    try {
      setBusy(true);

      // ── BACKEND API (disabled) ──────────────────────────────
      // Previously fetched the form list via our backend, which used the
      // stored page token server-side:
      //
      // const res = await instance.get(`/FacebookIntegration/lead-forms/${industryId}`);
      // setForms(res.data || []);

      const res = await fetch(
        `https://graph.facebook.com/${GRAPH_VERSION}/${id}/leadgen_forms?fields=id,name,status&limit=100&access_token=${token}`
      );
      const data = await res.json();
      if (data.error) {
        showErrorToast(data.error.message);
        return;
      }
      setForms(data.data || []);
      if (!data.data?.length) showInfoToast("No Lead Ad forms found on this Page.");
    } catch (err) {
      showErrorToast("Failed to load Lead Forms.");
    } finally {
      setBusy(false);
    }
  };

  // ── pick a form — kept entirely client-side, no backend call ──
  const handleSelectForm = (formId) => {
    const form = forms.find((f) => f.id === formId);
    setSelectedFormId(formId);
    setConnected((prev) => ({ ...prev, leadFormId: formId, leadFormName: form?.name || "" }));

    // ── BACKEND API (disabled) ──────────────────────────────────
    // Previously persisted the selected form:
    //
    // instance
    //   .post("/FacebookIntegration/link-form", {
    //     industryId,
    //     leadFormId: formId,
    //     leadFormName: form?.name || "",
    //   })
    //   .catch(() => showErrorToast("Failed to save selected Lead Form."));
  };

  // ── pull leads directly from the Graph API ─────────────────────
  const handleSyncLeads = async () => {
    if (!connected?.pageAccessToken || !selectedFormId) return;

    try {
      setBusy(true);

      // ── BACKEND API (disabled) ──────────────────────────────
      // Previously the backend pulled leads from FB and created them as
      // CRM leads, skipping duplicates, in one call:
      //
      // const res = await instance.post(
      //   `/FacebookIntegration/sync-leads/${industryId}`,
      //   null,
      //   { params: { assignedToEmployeeId: employeeId, createdBy: employeeName } }
      // );
      // const r = res.data.result;
      // showSuccessToast(
      //   `Imported ${r.imported} new lead(s). ${r.skippedAlreadyImported} already existed.`
      // );

      const res = await fetch(
        `https://graph.facebook.com/${GRAPH_VERSION}/${selectedFormId}/leads?fields=id,created_time,field_data&limit=100&access_token=${connected.pageAccessToken}`
      );
      const data = await res.json();
      if (data.error) {
        showErrorToast(data.error.message);
        return;
      }

      const leads = data.data || [];
      console.log("Leads",leads);
      showSuccessToast(`Fetched ${leads.length} lead(s) from Facebook.`);
      // `leads` now holds the raw Graph API records ({ id, created_time, field_data }).
      // Hook up whatever local handling you need (e.g. pass to onLeadsImported).
      onLeadsImported?.(leads);
    } catch (err) {
      showErrorToast("Sync failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      title={
        <span>
          <FacebookFilled style={{ color: "#1877F2", marginRight: 8 }} />
          Facebook Lead Ads
        </span>
      }
      open={open}
      onCancel={onClose}
      footer={null}
      destroyOnClose
    >
      {!connected?.pageId && pages.length === 0 && (
        <Button
          type="primary"
          icon={<FacebookFilled />}
          loading={loggingIn}
          onClick={handleFacebookLogin}
          style={{ background: "#1877F2", borderColor: "#1877F2" }}
        >
          Continue with Facebook
        </Button>
      )}

      {!connected?.pageId && pages.length > 0 && (
        <>
          <Text strong>Select a Page</Text>
          <Select
            style={{ width: "100%", marginTop: 8 }}
            placeholder="Choose the Page that runs your Lead Ads"
            value={selectedPageId || undefined}
            onChange={setSelectedPageId}
            options={pages.map((p) => ({ value: p.id, label: p.name }))}
          />
          <Button
            type="primary"
            style={{ marginTop: 12 }}
            disabled={!selectedPageId}
            loading={busy}
            onClick={handleConnectPage}
          >
            Connect Page
          </Button>
        </>
      )}

      {connected?.pageId && (
        <>
          <Tag color="blue">Connected: {connected.pageName}</Tag>
          <Divider />
          <Text strong>Lead Form</Text>
          {forms.length === 0 ? (
            <div style={{ marginTop: 8 }}>
              <Button onClick={() => loadForms()} loading={busy}>
                Load Lead Forms
              </Button>
            </div>
          ) : (
            <Select
              style={{ width: "100%", marginTop: 8 }}
              placeholder="Choose the Lead Ad form to sync"
              value={selectedFormId || undefined}
              onChange={handleSelectForm}
              options={forms.map((f) => ({ value: f.id, label: f.name }))}
            />
          )}

          <Divider />
          <Button
            type="primary"
            icon={<ReloadOutlined />}
            disabled={!selectedFormId}
            loading={busy}
            onClick={handleSyncLeads}
          >
            Import Leads Now
          </Button>
          <Text type="secondary" style={{ display: "block", marginTop: 8 }}>
            Fetches directly from Facebook each time — nothing is deduplicated
            on a backend, so re-running may return leads you've already seen.
          </Text>
        </>
      )}

      {busy && pages.length === 0 && !connected?.pageId && (
        <div style={{ textAlign: "center", marginTop: 16 }}>
          <Spin />
        </div>
      )}
    </Modal>
  );
}