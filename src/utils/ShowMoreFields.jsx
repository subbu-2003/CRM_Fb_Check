import { useState } from "react";
import { Checkbox } from "antd";

const DYNAMIC_FIELDS_VISIBLE_LIMIT = 15;

export const useShowMoreFields = (allDynamicFields = [], basicFieldCount = 0) => {
  const [showAllDynamicFields, setShowAllDynamicFields] = useState(false);

  const dynamicVisibleInCollapsed = Math.max(0, DYNAMIC_FIELDS_VISIBLE_LIMIT - basicFieldCount);
  const dynamicFieldsDefault = allDynamicFields.slice(0, dynamicVisibleInCollapsed);
  const dynamicFieldsExtra   = allDynamicFields.slice(dynamicVisibleInCollapsed);
  const hasMoreFields        = allDynamicFields.length > dynamicVisibleInCollapsed;
  const hiddenFieldsCount    = dynamicFieldsExtra.length;

  const reset = () => setShowAllDynamicFields(false);

  return {
    showAllDynamicFields,
    setShowAllDynamicFields,
    dynamicFieldsDefault,
    dynamicFieldsExtra,
    hasMoreFields,
    hiddenFieldsCount,
    reset,
  };
};

const ShowMoreFields = ({ hasMoreFields, hiddenFieldsCount, checked, onChange }) => {
  if (!hasMoreFields) return null;

  return (
    <div style={{ paddingTop: 10, borderTop: "1px dashed #e8e8e8", marginTop: 4, marginBottom: 8 }}>
      <Checkbox checked={checked} onChange={(e) => onChange(e.target.checked)}>
        <span style={{ fontSize: 13, color: "#1677ff" }}>
          {checked
            ? "Show Less"
            : `Show More Field${hiddenFieldsCount > 1 ? "s" : ""}`}
        </span>
      </Checkbox>
    </div>
  );
};

export default ShowMoreFields;