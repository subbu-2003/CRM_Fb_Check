import React, { useState, useEffect } from 'react';
import {
  Table, Button, Modal, Form, Input,
  Row, Col, Switch, Popconfirm, Select,
  Tag,
} from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, PlusCircleFilled, PlusCircleOutlined } from '@ant-design/icons';
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import instance from '../../Axios';
import { showSuccessToast, showErrorToast } from '../../utils/toastutils';

const { Option } = Select;

const DEFAULT_TERMS_TYPE_ID = 1;

// ── Quill toolbar config ──────────────────────────────────────────────────────
const QUILL_MODULES = {
  toolbar: [
    [{ header: [1, 2, 3, false] }],
    ['bold', 'italic', 'underline', 'strike'],
    [{ list: 'ordered' }, { list: 'bullet' }],
    [{ indent: '-1' }, { indent: '+1' }],
    [{ align: [] }],
    ['clean'],
  ],
};

const QUILL_FORMATS = [
  'header',
  'bold', 'italic', 'underline', 'strike',
  'list', 'bullet',
  'indent',
  'align',
];

// ── Strip HTML to plain text for display in table ────────────────────────────
const stripHtml = (html = '') => {
  const div = document.createElement('div');
  div.innerHTML = html;
  return div.textContent || div.innerText || '';
};

const TermsAndCondition = () => {
  const industryId = Number(localStorage.getItem('industryId'));
  const createdBy  = localStorage.getItem('employeeId') || 'admin';

  // ── Terms List ───────────────────────────────────────────
  const [termsList,    setTermsList]    = useState([]);
  const [termsModal,   setTermsModal]   = useState(false);
  const [termsForm]                     = Form.useForm();
  const [editingTerms, setEditingTerms] = useState(null);

  const [loading,      setLoading]      = useState(false);
  const [modalLoading, setModalLoading] = useState(false);
  const [TermsAndConditionPagination, setTermsAndConditionPagination] = useState({ current: 1, pageSize: 10 });


  // ── Original Content Toggle ──────────────────────────────────
  const [showOriginalMap, setShowOriginalMap] = useState({});

  
  // ── Rich text editor state (outside Form — Quill doesn't bind to antd Form natively) ──
  const [editorContent, setEditorContent] = useState('');
  const [editorError,   setEditorError]   = useState('');

  // ── Terms Type ───────────────────────────────────────────
  const [termsTypes,  setTermsTypes]  = useState([]);
  const [typeModal,   setTypeModal]   = useState(false);
  const [typeForm]                    = Form.useForm();
  const [typeLoading, setTypeLoading] = useState(false);

  // ═══════════════════════════════════════════════════════════
  //  FETCH
  // ═══════════════════════════════════════════════════════════
  const fetchTermsTypes = async () => {
    try {
      const res = await instance.get(`/Termstype`);
      setTermsTypes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTerms = async () => {
    try {
      setLoading(true);
      const res = await instance.get(`/TermsAndCondition/industry/${industryId}`);
      const list = Array.isArray(res.data) ? res.data : [];
      setTermsList(list);

      setShowOriginalMap((prev) => {
        const map = {};
        list.forEach((item) => {
          // keep existing toggle state if it exists, else default to true
          map[item.termsId] = prev[item.termsId] !== undefined ? prev[item.termsId] : true;
        });
        return map;
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (industryId) {
      fetchTerms();
      fetchTermsTypes();
    }
  }, [industryId]);

  // ═══════════════════════════════════════════════════════════
  //  TERMS TYPE — CREATE
  // ═══════════════════════════════════════════════════════════
  const handleOpenTypeModal = () => {
    typeForm.resetFields();
    setTypeModal(true);
  };

  const handleTypeSubmit = async (values) => {
    try {
      setTypeLoading(true);
      await instance.post(`/Termstype`, {
        termstypeName: values.termstypeName,
        industryId,
        createdBy,
      });
      showSuccessToast('Terms type created successfully');
      setTypeModal(false);
      typeForm.resetFields();
      fetchTermsTypes();
    } catch {
      showErrorToast('Failed to create terms type');
    } finally {
      setTypeLoading(false);
    }
  };

  // ═══════════════════════════════════════════════════════════
  //  TERMS CONTENT — OPEN MODAL
  // ═══════════════════════════════════════════════════════════
  const handleOpenTermsModal = (record = null) => {
    setEditingTerms(record);
    setEditorError('');

    if (record) {
      termsForm.setFieldsValue({
        termsTypeId: record.termsTypeId ?? DEFAULT_TERMS_TYPE_ID,
        isDefault: record.isDefault,
      });
      // ← show originalContent in editor, fallback to termsContent
      // REPLACE WITH
      const showOrig = showOriginalMap[record.termsId];
      setEditorContent(showOrig ? (record.originalContent || record.termsContent || '') : (record.termsContent || ''));
      // ← auto turn OFF toggle for this record when editing
      // setShowOriginalMap((prev) => ({ ...prev, [record.termsId]: false }));
    } else {
      termsForm.setFieldsValue({
        termsTypeId: DEFAULT_TERMS_TYPE_ID,
        isDefault: false,
      });
      setEditorContent('');
    }

    setTermsModal(true);
  };

 
  // ═══════════════════════════════════════════════════════════
  //   toggle handler 
  // ═══════════════════════════════════════════════════════════

  // const handleToggleOriginal = async (checked) => {
  //   setShowOriginal(checked);

  //   if (checked) {
  //     // ON → fetch original from API
  //     try {
  //       setOriginalLoading(true);
  //       const res = await instance.get(`/TermsAndCondition/${editingTerms.termsId}/original`);
  //       setOriginalContent(res.data.originalContent || '');
  //     } catch {
  //       showErrorToast('Failed to fetch original terms');
  //       setShowOriginal(false);
  //     } finally {
  //       setOriginalLoading(false);
  //     }
  //   } else {
  //     // OFF → go back to current editable content
  //     setOriginalContent('');
  //   }
  // };

  // ═══════════════════════════════════════════════════════════
  //  TERMS CONTENT — SUBMIT
  // ═══════════════════════════════════════════════════════════
  const handleTermsSubmit = async (values) => {
    // Validate editor manually (Quill is outside Form)
    const plainText = stripHtml(editorContent).trim();
    if (!plainText) {
      setEditorError('Terms content is required');
      return;
    }
    setEditorError('');

    try {
      if (editingTerms) {
        setModalLoading(true);
        await instance.put(`/TermsAndCondition`, {

          termsId: editingTerms.termsId,
          termsTypeId: values.termsTypeId,
          termsContent: editorContent,
          industryId,
          isDefault: values.isDefault ?? editingTerms.isDefault ?? false,
          isActive: true,
          modifiedBy: createdBy,
        });
        showSuccessToast('Terms updated');
        setShowOriginalMap((prev) => ({ ...prev, [editingTerms.termsId]: false }));
      } else {
        await instance.post(`/TermsAndCondition`, {
          industryId,
          termsTypeId:  values.termsTypeId,
          termsContent: editorContent,   // ← send HTML
          isDefault:    values.isDefault ?? true,
          createdBy,
        });
        showSuccessToast('Terms created');
      }
      setTermsModal(false);
      termsForm.resetFields();
      setEditorContent('');
      fetchTerms();
    } catch {
      showErrorToast('Failed to save terms');
    }
    finally{
      setModalLoading(false);
    }
  };

  // ═══════════════════════════════════════════════════════════
  //  TERMS CONTENT — DELETE
  // ═══════════════════════════════════════════════════════════
  const handleDeleteTerms = async (id) => {
    try {
      await instance.delete(`/TermsAndCondition/${id}`);
      showSuccessToast('Terms deleted');
      fetchTerms();
    } catch {
      showErrorToast('Failed to delete terms');
    }
  };

  // ═══════════════════════════════════════════════════════════
  //  COLUMNS
  // ═══════════════════════════════════════════════════════════
  const termsColumns = [
    { title: 'S.No', width: 60, align: 'center', render: (_, __, i) => i + 1 },
    {
      title: 'Module Name',
      dataIndex: 'termstypeName',
      render: (text) => {
        const colorMap = {
          Quotation:       'green',
          'Sales Order':   'purple',
          Invoice:         'orange',
          'Purchase Order':'cyan',
        };
        return <Tag color={colorMap[text] || 'blue'}>{text}</Tag>;
      },
    },
    {
      title: 'Terms Content',
      dataIndex: 'termsContent',
      render: (html, record) => {
        const showOrig = showOriginalMap[record.termsId];
        // toggle ON → original, toggle OFF → current
        const content = showOrig ? (record.originalContent || html) : html;
        return (
          <div
            className="terms-preview"
            style={{ maxWidth: 500 }}
            dangerouslySetInnerHTML={{ __html: content }}
          />
        );
      },
    },
    {
      title: 'Default', dataIndex: 'isDefault', width: 80, align: 'center',
      render: (val, record) => (
        <Switch
          size="small"
          checked={!!showOriginalMap[record.termsId]}
          onChange={(checked) => {
            if (!checked) return;
            setShowOriginalMap((prev) => ({ ...prev, [record.termsId]: checked }));
            if (checked) showSuccessToast('Terms condition set to Default');
          }}
        />
      ),
    },
    {
      title: 'Actions', width: 100, align: 'center',
      render: (_, record) => (
        <Row justify="center" gutter={8}>
          <Col>
            <Button
              size="small"
              icon={<EditOutlined />}
              className="btn-edit"
              onClick={() => handleOpenTermsModal(record)}
            />
          </Col>
          {/* <Col>
            <Popconfirm
              title="Delete this terms?"
              onConfirm={() => handleDeleteTerms(record.termsId)}
              okText="Yes" cancelText="No"
            >
              <Button danger size="small" icon={<DeleteOutlined />} />
            </Popconfirm>
          </Col> */}
        </Row>
      ),
    },
  ];

  // ═══════════════════════════════════════════════════════════
  //  RENDER
  // ═══════════════════════════════════════════════════════════
  return (
    <div style={{ padding: 10 }}>

      {/* Quill preview styles */}
      <style>{`
        .terms-preview p   { margin: 0 0 4px; }
        .terms-preview ul,
        .terms-preview ol  { padding-left: 20px; margin: 0 0 4px; }
        .terms-preview h1,
        .terms-preview h2,
        .terms-preview h3  { margin: 0 0 4px; }

        /* Fix Quill editor height inside Modal */
        .terms-quill .ql-container {
          min-height: 180px;
          max-height: 320px;
          overflow-y: auto;
          font-size: 14px;
          border-bottom-left-radius: 6px;
          border-bottom-right-radius: 6px;
        }
        .terms-quill .ql-toolbar {
          border-top-left-radius: 6px;
          border-top-right-radius: 6px;
          background: #fafafa;
        }
        .terms-quill-error .ql-container,
        .terms-quill-error .ql-toolbar {
          border-color: #ff4d4f !important;
        }
      `}</style>

      {/* ── Top Action Buttons ── */}
      <Row justify="end" gutter={8} style={{ marginBottom: 12 }}>
        <Col>
          {/* <Button
            type="primary"
            icon={<PlusCircleFilled />}
            className="custom-btn"
            onClick={handleOpenTypeModal}
          >
            Terms Type
          </Button> */}
        </Col>
        <Col>
          {/* <Button
            type="primary"
            icon={<PlusCircleFilled />}
            className="custom-btn"
            onClick={() => handleOpenTermsModal()}
          >
            Terms
          </Button> */}
        </Col>
      </Row>

      <Table
        bordered
        rowKey="termsId"
        dataSource={termsList}
        columns={termsColumns}
        loading={loading}
        pagination={{
          current: TermsAndConditionPagination.current,
          pageSize: TermsAndConditionPagination.pageSize,
          total: termsList.length,
          showSizeChanger: true,
          pageSizeOptions: ["10", "20", "50", "100"],
          onChange: (page, pageSize) => setTermsAndConditionPagination({ current: page, pageSize }),
          onShowSizeChange: (current, pageSize) => setTermsAndConditionPagination({ current: 1, pageSize }),
        }}

        className="custom-table"
        locale={{ emptyText: 'No terms found' }}
      />

      {/* ── ADD TERMS TYPE MODAL ── */}
      <Modal
        title="Add Terms Type"
        open={typeModal}
        onCancel={() => { setTypeModal(false); typeForm.resetFields(); }}
        onOk={() => typeForm.submit()}
        okText="Create"
        confirmLoading={typeLoading}
        okButtonProps={{ className: 'custom-btn' }}
        zIndex={1100}
      >
        <Form form={typeForm} layout="vertical" onFinish={handleTypeSubmit}>
          <Form.Item
            name="termstypeName"
            label="Terms Type Name"
            rules={[{ required: true, message: 'Terms type name is required' }]}
          >
            <Input placeholder="e.g. Payment Terms, Quotation Terms..." />
          </Form.Item>
        </Form>
      </Modal>

      {/* ── ADD / EDIT TERMS MODAL ── */}
      <Modal
        title={editingTerms ? 'Edit Terms & Condition' : 'Add Terms & Condition'}
        open={termsModal}
        onCancel={() => {
          setTermsModal(false);
          termsForm.resetFields();
          setEditorContent('');
          setEditorError('');
          // setShowOriginal(false);      // ← ADD
          // setOriginalContent('');  
        }}
        onOk={() => termsForm.submit()}
        okText={editingTerms ? 'Update' : 'Create'}
        okButtonProps={{ className: 'custom-btn' }}
        confirmLoading={modalLoading}
        width={680}
      >
        <Form form={termsForm} layout="vertical" onFinish={handleTermsSubmit}>

          {/* Terms Type select + quick-add button */}
          <Form.Item
            name="termsTypeId"
            label="Terms Type"
            rules={[{ required: true, message: 'Please select a terms type' }]}
          >
            <Input.Group compact style={{ display: 'flex' }}>
              <Form.Item name="termsTypeId" noStyle>
                <Select placeholder="Select terms type" style={{ flex: 1 }}>
                  {termsTypes.map((t) => (
                    <Option key={t.termstypeId} value={t.termstypeId}>
                      {t.termstypeName}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
              <Button
                type="primary"
                icon={<PlusCircleOutlined />}
                onClick={handleOpenTypeModal}
                style={{
                  backgroundColor: '#001f54',
                  borderTopLeftRadius: 0,
                  borderBottomLeftRadius: 0,
                  height: '32px',
                }}
              />
            </Input.Group>
          </Form.Item>

          {/* Rich Text Editor — Terms Content */}
          {/* Rich Text Editor — Terms Content */}

          <Form.Item label="Terms Content">
            <ReactQuill
              theme="snow"
              value={editorContent}
              onChange={(val) => {
                setEditorContent(val);
                if (stripHtml(val).trim()) setEditorError('');
              }}
              modules={QUILL_MODULES}
              formats={QUILL_FORMATS}
              placeholder="Enter terms and conditions... (supports bold, lists, headings)"
              className={`terms-quill${editorError ? ' terms-quill-error' : ''}`}
            />
            {editorError && (
              <div style={{ color: '#ff4d4f', fontSize: 12, marginTop: 4 }}>
                {editorError}
              </div>
            )}
          </Form.Item>

        </Form>
      </Modal>
    </div>
  );
};

export default TermsAndCondition;