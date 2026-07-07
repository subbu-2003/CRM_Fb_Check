import { useState, useRef, useCallback } from "react";
import instance from "../../Axios";

/**
 * useColumnOrder
 *
 * Manages column ordering & visibility for any module.
 *
 * GET  /LeadFieldLayout/universal_Get?industryId=X&moduleName=lead   (leads)
 * GET  /<ModuleBase>?industryId=X                                    (others)
 * PUT  <moveEndpoint>?layoutId=X&targetOrder=Y
 * PUT  <visibilityEndpoint>?layoutId=X&isVisible=0|1
 *
 * Both return: [{ layoutId, fieldName, isVisible }]
 */
const useColumnOrder = ({
  industryId,
  moduleName,
  fieldNameToColumnKey,   // { "ApiFieldName": "columnKey" }
  staticMiddleKeys,       // ["colKey1", "colKey2", …]
  allColumnsMap,          // { colKey: antdColumnDef }
  dynamicColumnsMap = {}, // { fieldCode: antdColumnDef }
  dynamicFields = [],     // formFields.dynamicFields
  visibleColumns,
  dynamicVisibleColumns,
  setVisibleColumns,
  setDynamicVisibleColumns,
  visibilityEndpoint,
  moveEndpoint,
}) => {
  const [columnOrder, setColumnOrder] = useState([]);

  const dragItem = useRef(null);
  const dragOver = useRef(null);

  // ─── GET endpoint ────────────────────────────────────────────────────────
 const resolveGetEndpoint = useCallback(() => {
  return `/LeadFieldLayout/universal_Get?industryId=${industryId}&moduleName=${moduleName}`;
}, [industryId, moduleName]);

  // ─── fetchColumnOrder ────────────────────────────────────────────────────
  const fetchColumnOrder = useCallback(async () => {
    try {
      const res  = await instance.get(resolveGetEndpoint());
      const rows = Array.isArray(res.data) ? res.data : [];

      const newVisible    = {};
      const newDynVisible = {};

      rows.forEach((row) => {
        if (!row.fieldName) return;
        const colKey = fieldNameToColumnKey[row.fieldName];
        if (colKey) {
          newVisible[colKey] = row.isVisible === 1;
        } else {
          newDynVisible[row.fieldName] = row.isVisible === 1;
        }
      });

      setVisibleColumns((prev)    => ({ ...prev, ...newVisible }));
      setDynamicVisibleColumns((prev) => ({ ...prev, ...newDynVisible }));
      setColumnOrder(rows);
    } catch (err) {
      console.error("[useColumnOrder] fetchColumnOrder:", err);
    }
  }, [resolveGetEndpoint, fieldNameToColumnKey, setVisibleColumns, setDynamicVisibleColumns]);

  // ─── updateVisibility ────────────────────────────────────────────────────
  const updateVisibility = useCallback(
    async (key, isVisible, isDynamic = false) => {
      let row;
      if (!isDynamic) {
        const apiFieldName = Object.entries(fieldNameToColumnKey).find(
          ([, colKey]) => colKey === key
        )?.[0];
        row = columnOrder.find((r) => r.fieldName === apiFieldName);
      } else {
        row = columnOrder.find((r) => r.fieldName === key);
      }

      if (!row?.layoutId) {
        console.warn("[useColumnOrder] updateVisibility: layoutId not found for key:", key);
        return;
      }

      try {
        await instance.put(
          `${visibilityEndpoint}?layoutId=${row.layoutId}&isVisible=${isVisible ? 1 : 0}`
        );
        setColumnOrder((prev) =>
          prev.map((r) =>
            r.layoutId === row.layoutId ? { ...r, isVisible: isVisible ? 1 : 0 } : r
          )
        );
      } catch (err) {
        console.error("[useColumnOrder] updateVisibility:", err);
      }
    },
    [columnOrder, fieldNameToColumnKey, visibilityEndpoint]
  );

  // ─── moveColumn ──────────────────────────────────────────────────────────
  const moveColumn = useCallback(
    async (fromKey, toKey) => {
      if (!fromKey || !toKey || fromKey === toKey) return;

      const findRow = (key) => {
        const apiFieldName = Object.entries(fieldNameToColumnKey).find(
          ([, colKey]) => colKey === key
        )?.[0];
        if (apiFieldName) return columnOrder.find((r) => r.fieldName === apiFieldName);
        return columnOrder.find((r) => r.fieldName === key);
      };

      const fromRow = findRow(fromKey);
      const toRow   = findRow(toKey);

      if (!fromRow?.layoutId || !toRow?.layoutId || fromRow.layoutId === toRow.layoutId) {
        console.warn("[useColumnOrder] moveColumn: layoutId not found", { fromKey, toKey });
        return;
      }

      // Capture targetOrder BEFORE optimistic update
      const toIdx       = columnOrder.findIndex((r) => r.layoutId === toRow.layoutId);
      const targetOrder = toIdx + 1;

      // Optimistic reorder
      setColumnOrder((prev) => {
        const arr     = [...prev];
        const fromIdx = arr.findIndex((r) => r.layoutId === fromRow.layoutId);
        const destIdx = arr.findIndex((r) => r.layoutId === toRow.layoutId);
        if (fromIdx === -1 || destIdx === -1) return arr;
        const [moved] = arr.splice(fromIdx, 1);
        arr.splice(destIdx, 0, moved);
        return arr;
      });

      try {
        await instance.put(
          `${moveEndpoint}?layoutId=${fromRow.layoutId}&targetOrder=${targetOrder}`
        );
      } catch (err) {
        console.error("[useColumnOrder] moveColumn:", err);
        fetchColumnOrder();
      }
    },
    [columnOrder, fieldNameToColumnKey, moveEndpoint, fetchColumnOrder]
  );

  // ─── buildOrderedColumns ─────────────────────────────────────────────────
 const buildOrderedColumns = useCallback(() => {
  const result = [];

  if (allColumnsMap["sno"]) result.push(allColumnsMap["sno"]);

  if (columnOrder.length === 0) {
    staticMiddleKeys.forEach((key) => {
      if (visibleColumns[key] !== false && allColumnsMap[key]) result.push(allColumnsMap[key]);
    });
    dynamicFields.forEach((f) => {
      if (dynamicVisibleColumns[f.fieldCode] !== false && dynamicColumnsMap[f.fieldCode])
        result.push(dynamicColumnsMap[f.fieldCode]);
    });
  } else {
    // Build a set of keys already added from API columnOrder
    const addedKeys = new Set();

    columnOrder.forEach((row) => {
      if (!row.fieldName) return;

      const colKey = fieldNameToColumnKey[row.fieldName];
      if (colKey) {
        if (visibleColumns[colKey] !== false && allColumnsMap[colKey]) {
          result.push(allColumnsMap[colKey]);
          addedKeys.add(colKey);
        }
        return;
      }

      // Dynamic field
      if (dynamicVisibleColumns[row.fieldName] !== false && dynamicColumnsMap[row.fieldName]) {
        result.push(dynamicColumnsMap[row.fieldName]);
        addedKeys.add(row.fieldName);
        return;
      }

      const dynField = dynamicFields.find(
        (f) => f.fieldCode === row.fieldName || f.fieldName === row.fieldName
      );
      if (
        dynField &&
        dynamicVisibleColumns[dynField.fieldCode] !== false &&
        dynamicColumnsMap[dynField.fieldCode]
      ) {
        result.push(dynamicColumnsMap[dynField.fieldCode]);
        addedKeys.add(dynField.fieldCode);
      }
    });

    // ── Append any staticMiddleKeys NOT returned by the API ──────────
    // These are columns like customerName, balanceAmount, paymentStatusName, qtyUnit
    // that may not exist in the backend layout but should still show.
    staticMiddleKeys.forEach((key) => {
      if (!addedKeys.has(key) && visibleColumns[key] !== false && allColumnsMap[key]) {
        result.push(allColumnsMap[key]);
      }
    });
  }

  if (allColumnsMap["actions"]) result.push(allColumnsMap["actions"]);

  return result;
}, [
  columnOrder, allColumnsMap, dynamicColumnsMap, staticMiddleKeys,
  dynamicFields, visibleColumns, dynamicVisibleColumns, fieldNameToColumnKey,
]);

  // ─── buildDraggableItems ─────────────────────────────────────────────────
  // Returns the ordered list shown in ColumnSettingsPopover.
  // Labels come from:
  //   1. staticColumns (for known static fields)     → humanised title from allColumnsMap
  //   2. dynamicFields (for custom dynamic fields)   → field.fieldName
  //   3. allColumnsMap (final fallback label)        → column.title string
  const buildDraggableItems = useCallback(
  (staticColumns) => {
    const getStaticLabel = (colKey) => {
      const sc = staticColumns.find((c) => c.key === colKey);
      if (sc?.label) return sc.label;
      const col = allColumnsMap[colKey];
      if (col?.title && typeof col.title === "string") return col.title;
      return colKey;
    };

    if (columnOrder.length === 0) {
      const items = staticColumns
        .filter((c) => !c.alwaysVisible && staticMiddleKeys.includes(c.key))
        .map((c) => ({ key: c.key, label: getStaticLabel(c.key), isDynamic: false }));
      dynamicFields.forEach((f) => {
        items.push({ key: f.fieldCode, label: f.fieldName || f.fieldCode, isDynamic: true });
      });
      return items;
    }

    const items = [];
    const addedKeys = new Set();

    columnOrder.forEach((row) => {
      if (!row.fieldName) return;

      const colKey    = fieldNameToColumnKey[row.fieldName];
      const staticCol = staticColumns.find((c) => c.key === colKey);
      if (staticCol && !staticCol.alwaysVisible) {
        items.push({
          key:      colKey,
          label:    getStaticLabel(colKey),
          isDynamic: false,
          layoutId: row.layoutId,
        });
        addedKeys.add(colKey);
        return;
      }

      const dynField = dynamicFields.find(
        (f) => f.fieldCode === row.fieldName || f.fieldName === row.fieldName
      );
      if (dynField) {
        items.push({
          key:      dynField.fieldCode,
          label:    dynField.fieldName || dynField.fieldCode,
          isDynamic: true,
          layoutId: row.layoutId,
        });
        addedKeys.add(dynField.fieldCode);
        return;
      }
    });

    // ── Append staticMiddleKeys missing from the API layout ──────────
    staticColumns.forEach((sc) => {
      if (sc.alwaysVisible) return;
      if (!staticMiddleKeys.includes(sc.key)) return;
      if (addedKeys.has(sc.key)) return;
      items.push({
        key:      sc.key,
        label:    getStaticLabel(sc.key),
        isDynamic: false,
      });
    });

    return items;
  },
  [columnOrder, staticMiddleKeys, dynamicFields, fieldNameToColumnKey, allColumnsMap]
);

  return {
    columnOrder,
    fetchColumnOrder,
    moveColumn,
    updateVisibility,
    dragItem,
    dragOver,
    buildOrderedColumns,
    buildDraggableItems,
  };
};

export default useColumnOrder;