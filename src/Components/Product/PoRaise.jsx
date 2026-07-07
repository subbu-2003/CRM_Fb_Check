import React, { useState, useEffect, useRef } from 'react';
import {
  Card, Table, Button, Select, InputNumber, Typography,
  Popconfirm, Divider, Row, Col, Input, Spin,
} from 'antd';
import { PlusCircleOutlined, DeleteOutlined, SearchOutlined } from '@ant-design/icons';
import instance from '../../Axios';
import { showErrorToast, showSuccessToast } from '../../utils/toastutils';

const { Text } = Typography;
const { Option } = Select;

const newRow = () => ({
  id:          Date.now(),
  productId:   null,
  quantity:    null,
  contactId:   null,
  contactName: null,
  resolving:   false,
});

const PoRaise = () => {
  const [products, setProducts]     = useState([]);
  const [rows, setRows]             = useState([newRow()]);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch]         = useState('');

  const qtyRefs    = useRef({});
  const INDUSTRY_ID = Number(localStorage.getItem('industryId'));
  const userId      = localStorage.getItem('employeeId') || 'admin';

  // ── Fetch purchase-stock products ─────────────────────────────────────────
  useEffect(() => {
    const getProducts = async () => {
      try {
        // Changed from /Product/by-industry to /Purchase/purchase-stock
        const response = await instance.get(`/Purchase/purchase-stock/${INDUSTRY_ID}`);
        const data = Array.isArray(response.data)
          ? response.data
          : response.data?.data || [];
        setProducts(data);
      } catch (error) {
        console.error('Error fetching purchase stock:', error);
        showErrorToast('Failed to load products');
      }
    };
    getProducts();
  }, []);

  const updateRow = (id, field, value) =>
    setRows(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));

  const deleteRow = (id) =>
    setRows(prev => {
      const filtered = prev.filter(r => r.id !== id);
      return filtered.length === 0 ? [newRow()] : filtered;
    });

  const handleQtyKeyDown = (e, rowId) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const added = newRow();
      setRows(prev => [...prev, added]);
      setTimeout(() => {
        const sel = document.querySelector(`[data-rowid="${added.id}"] .ant-select-selector input`);
        sel?.focus();
      }, 100);
    }
  };

  // ── On product select — resolve supplier via create-purchase-by-product ───
  const handleProductSelect = async (rowId, productId) => {
    setRows(prev => prev.map(r =>
      r.id === rowId
        ? { ...r, productId, contactId: null, contactName: null, resolving: true }
        : r
    ));

    setTimeout(() => { qtyRefs.current[rowId]?.focus(); }, 100);

    try {
      const res = await instance.post('/Purchase/create-purchase-by-product', {
        industryId: INDUSTRY_ID,
        productId:  [productId],
      });

      const data  = Array.isArray(res.data) ? res.data : [res.data];
      const match = data.find(d =>
        d.purchaseDetails?.some(pd => Number(pd.productId) === Number(productId))
      );

      const contactId   = match?.contactId   ?? null;
      const contactName = match?.contactName ?? (contactId ? `Supplier #${contactId}` : 'Unknown Supplier');

      setRows(prev => prev.map(r =>
        r.id === rowId
          ? { ...r, contactId, contactName, resolving: false }
          : r
      ));
    } catch (err) {
      console.error(`[PoRaise] Failed to resolve supplier for product ${productId}:`, err);
      setRows(prev => prev.map(r =>
        r.id === rowId
          ? { ...r, contactId: null, contactName: 'Unknown Supplier', resolving: false }
          : r
      ));
    }
  };

  const savedRows     = rows.filter(r => r.productId && r.quantity > 0);
  const totalItems    = savedRows.length;
  const totalQuantity = savedRows.reduce((s, r) => s + Number(r.quantity || 0), 0);

  // ── Submit — group savedRows by contactId and POST directly ──────────────
  const handleSubmit = async () => {
    if (savedRows.length === 0) {
      showErrorToast('Please add at least one item with quantity.');
      return;
    }

    const stillResolving = savedRows.some(r => r.resolving);
    if (stillResolving) {
      showErrorToast('Still loading supplier info, please wait a moment.');
      return;
    }

    setSubmitting(true);
    try {
      // Enrich product names from local list
      const enriched = savedRows.map(row => {
        const product = products.find(p => p.productId === row.productId);
        return {
          ...row,
          productName: product?.productName ?? product?.name ?? `Product ${row.productId}`,
        };
      });

      // Group by contactId so each supplier gets its own PO
      const groupMap = {};
      enriched.forEach(row => {
        const key = row.contactId ?? 0;
        if (!groupMap[key]) {
          groupMap[key] = {
            contactId:   row.contactId,
            contactName: row.contactName ?? 'Unknown Supplier',
            items:       [],
          };
        }
        groupMap[key].items.push(row);
      });

      const groups = Object.values(groupMap);

      const raisePromises = groups.map(group => {
        const payload = {
          purchaseRaiseId: 0,
          contactId:       Number(group.contactId) || 0,
          industryId:      INDUSTRY_ID,
          status:          'Pending',
          createdBy:       String(userId),
          details: group.items.map(r => ({
            purchaseRaiseDetailId: 0,
            productId:             Number(r.productId),
            industryId:            INDUSTRY_ID,
            quantity:              Number(r.quantity),
            createdBy:             String(userId),
          })),
        };

        console.log('[PoRaise] Submitting payload:', JSON.stringify(payload, null, 2));
        return instance.post('/Purchase/purchaseraise-create', payload);
      });

      const responses = await Promise.all(raisePromises);
      console.log('[PoRaise] Responses:', responses.map(r => r.data));

      showSuccessToast('Purchase Raise created successfully!');
      setRows([newRow()]);
    } catch (err) {
      const data = err?.response?.data;
      console.error('[PoRaise] Backend error:', data);

      let errorMsg = 'Failed to create purchase. Please try again.';
      if (typeof data === 'string' && data.length < 300) {
        errorMsg = data;
      } else if (data?.message) {
        errorMsg = data.message;
      } else if (data?.title) {
        errorMsg = data.errors
          ? `${data.title} — ${Object.entries(data.errors)
              .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(', ') : v}`)
              .join(' | ')}`
          : data.title;
      }

      showErrorToast(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Table columns ─────────────────────────────────────────────────────────
  const columns = [
    {
      title:  'S.No',
      width:  60,
      align:  'center',
      render: (_, __, index) => index + 1,
    },
    {
      title:     'Product Name',
      dataIndex: 'productId',
      render: (_, record) => (
        <div data-rowid={record.id}>
          <Select
  showSearch
  placeholder="Select Item"
  style={{ width: '100%' }}
  value={record.productId}
  onChange={val => handleProductSelect(record.id, val)}
  filterOption={(input, option) =>
    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
  }
>
  {products.map(p => {
    const label = `${p.brandName ? p.brandName + ' - ' : ''}${p.productName || p.name || `Product ${p.productId}`}`;
    return (
      <Option key={p.productId} value={p.productId} label={label}>
        <>
          {p.brandName && (
            <span style={{ color: '#1677ff', marginRight: 4 }}>
              {p.brandName} -
            </span>
          )}
          {p.productName || p.name || `Product ${p.productId}`}
        </>
      </Option>
    );
  })}
</Select>
        </div>
      ),
    },
    {
      title:  'Supplier',
      width:  180,
      render: (_, record) => {
        if (!record.productId) return <span style={{ color: '#bbb' }}>—</span>;
        if (record.resolving)  return <Spin size="small" />;
        return (
          <span style={{ fontSize: 12, color: record.contactId ? '#389e0d' : '#cf1322' }}>
            {record.contactName || 'Unknown Supplier'}
          </span>
        );
      },
    },
    {
      title:     'Quantity',
      dataIndex: 'quantity',
      width:     140,
      render: (_, record) => (
        <InputNumber
          ref={el => { if (el) qtyRefs.current[record.id] = el; }}
          min={1}
          placeholder="0"
          style={{ width: '100%' }}
          value={record.quantity}
          onChange={val => updateRow(record.id, 'quantity', val)}
          onKeyDown={e => handleQtyKeyDown(e, record.id)}
        />
      ),
    },
    {
      title:  'Actions',
      width:  100,
      align:  'center',
      render: (_, record) => (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Popconfirm
            title="Delete this item?"
            onConfirm={() => deleteRow(record.id)}
            okText="Yes"
            cancelText="No"
          >
            <Button danger size="small" icon={<DeleteOutlined />} />
          </Popconfirm>
          <Button
            type="primary"
            size="small"
            icon={<PlusCircleOutlined />}
            onClick={() => setRows(prev => [...prev, newRow()])}
            style={{ backgroundColor: '#001f54' }}
          />
        </div>
      ),
    },
  ];

  const filteredRows = rows.filter(r => {
    if (!search) return true;
    const name = products.find(p => p.productId === r.productId)?.productName || '';
    return name.toLowerCase().includes(search.toLowerCase());
  });

  // ── JSX ───────────────────────────────────────────────────────────────────
  return (
    <div style={{ padding: 10 }}>
      <Card bodyStyle={{ padding: 24 }}>

        <Row justify="space-between" align="middle" style={{ marginBottom: 16 }}>
          <Col>
            <Text style={{ fontSize: 22, fontWeight: 700, color: '#0b1d3a' }}>
              Purchase Raise
            </Text>
          </Col>
          <Col>
            <Input
              placeholder="Search"
              prefix={<SearchOutlined style={{ color: '#bbb' }} />}
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ width: 220 }}
              allowClear
            />
          </Col>
        </Row>

        <Table
          bordered
          dataSource={filteredRows}
          columns={columns}
          rowKey="id"
          pagination={false}
          className="custom-table"
          locale={{ emptyText: 'No items added' }}
        />

        <Divider style={{ margin: '16px 0' }} />

        <Row justify="space-between" align="middle" style={{ flexWrap: 'wrap', gap: 12 }}>
          <Col>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
              TOTAL ITEMS:{' '}
              <span style={{ fontSize: 15, fontWeight: 600, color: '#0b1d3a' }}>{totalItems}</span>
            </Text>
            <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>
              TOTAL QUANTITY:{' '}
              <span style={{ fontSize: 15, fontWeight: 600, color: '#0b1d3a' }}>{totalQuantity}</span>
            </Text>
          </Col>
          <Col>
            <Button
              type="primary"
              loading={submitting}
              onClick={handleSubmit}
              className="custom-btn"
            >
              Confirm & Submit
            </Button>
          </Col>
        </Row>

      </Card>
    </div>
  );
};

export default PoRaise;