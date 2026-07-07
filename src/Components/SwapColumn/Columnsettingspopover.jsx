import React, { useState, useEffect } from "react";
import { Popover, Switch, Button, Tooltip, Input } from "antd";
import {
  SettingOutlined,
  HolderOutlined,
  UpOutlined,
  DownOutlined,
  VerticalAlignTopOutlined,
  VerticalAlignBottomOutlined,
} from "@ant-design/icons";

/**
 * ColumnSettingsPopover
 *
 * Props
 * ─────
 * draggableItems        [{ key, label, isDynamic, layoutId }]
 * staticColumns         [{ key, label, alwaysVisible }]
 * visibleColumns        { [staticKey]: bool }
 * dynamicVisibleColumns { [fieldCode]: bool }
 * onVisibilityApiCall   async (key, isVisible: bool, isDynamic: bool) => void
 * onVisibilityChange    (key, checked: bool, isDynamic: bool) => void
 * dragItem              useRef
 * dragOver              useRef
 * onMoveColumn          async (fromKey, toKey) => void
 */
const ColumnSettingsPopover = ({
  draggableItems = [],
  staticColumns = [],
  visibleColumns = {},
  dynamicVisibleColumns = {},
  onVisibilityApiCall,
  onVisibilityChange,
  dragItem,
  dragOver,
  onMoveColumn,
  onResetLayout
}) => {
  const [open, setOpen]             = useState(false);
  const [localOrder, setLocalOrder] = useState([]);
  const [search, setSearch]         = useState("");
  const [movingKey, setMovingKey]   = useState(null);

  useEffect(() => {
    setLocalOrder(draggableItems);
  }, [draggableItems]);

  const isVisible = (item) =>
    item.isDynamic
      ? dynamicVisibleColumns[item.key] !== false
      : visibleColumns[item.key] !== false;

  // ── Visibility toggle ────────────────────────────────────────────
  const handleVisibilityToggle = async (item, checked) => {
    onVisibilityChange(item.key, checked, item.isDynamic);
    if (onVisibilityApiCall) await onVisibilityApiCall(item.key, checked, item.isDynamic);
  };

  // ── Core move helper (works on full localOrder, not filtered) ────
  // direction: "up" | "down" | "top" | "bottom"
  const doMove = async (item, direction) => {
    const arr     = [...localOrder];
    const fromIdx = arr.findIndex((i) => i.key === item.key);
    if (fromIdx === -1) return;

    let toIdx;
    if (direction === "up")     toIdx = fromIdx - 1;
    else if (direction === "down")   toIdx = fromIdx + 1;
    else if (direction === "top")    toIdx = 0;
    else if (direction === "bottom") toIdx = arr.length - 1;
    else return;

    if (toIdx < 0 || toIdx >= arr.length || toIdx === fromIdx) return;

    const toItem = arr[toIdx]; // neighbour / target position item

    // Optimistic local reorder
    const [moved] = arr.splice(fromIdx, 1);
    arr.splice(toIdx, 0, moved);
    setLocalOrder(arr);

    // API: for "top"/"bottom" we need to call move repeatedly until settled.
    // Easier: move directly to the edge item's key so the hook finds the
    // correct targetOrder from the current columnOrder.
    if (onMoveColumn) await onMoveColumn(item.key, toItem.key);
  };

  // ── Drag handlers ────────────────────────────────────────────────
  const handleDragStart = (e, key) => {
    dragItem.current = key;
    e.dataTransfer.effectAllowed = "move";
  };
  const handleDragEnter = (e, key) => { dragOver.current = key; e.preventDefault(); };
  const handleDragOver  = (e) => { e.preventDefault(); e.dataTransfer.dropEffect = "move"; };

  const handleDrop = async (e, toKey) => {
    e.preventDefault();
    const fromKey = dragItem.current;
    dragItem.current = null;
    dragOver.current = null;
    if (!fromKey || fromKey === toKey) return;

    setLocalOrder((prev) => {
      const arr     = [...prev];
      const fromIdx = arr.findIndex((i) => i.key === fromKey);
      const toIdx   = arr.findIndex((i) => i.key === toKey);
      if (fromIdx === -1 || toIdx === -1) return arr;
      const [moved] = arr.splice(fromIdx, 1);
      arr.splice(toIdx, 0, moved);
      return arr;
    });

    if (onMoveColumn) await onMoveColumn(fromKey, toKey);
  };

  const handleDragEnd = () => { dragItem.current = null; dragOver.current = null; };

  // ── Filtered list ────────────────────────────────────────────────
  const filteredItems = search.trim()
    ? localOrder.filter((item) =>
        item.label?.toLowerCase().includes(search.toLowerCase())
      )
    : localOrder;

  // ── Arrow/jump button handler ────────────────────────────────────
  const handleMoveBtn = (item, direction) => {
    setMovingKey(item.key);
    doMove(item, direction).finally(() => setMovingKey(null));
  };

  // ── Popover content ──────────────────────────────────────────────
  const content = (
    <div style={{ width: 310 }}>
      {/* Search */}
      <Input
        // prefix={<span style={{ color: "#bfbfbf", fontSize: 13 }}>🔍</span>}
        placeholder="Search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        allowClear
        style={{
          marginBottom: 10,
          borderRadius: 8,
          border: "1px solid #e8e8e8",
          background: "#fafafa",
        }}
      />

      <div style={{ maxHeight: 400, overflowY: "auto", paddingRight: 2 }}>
        {filteredItems.length === 0 && (
          <div style={{ color: "#bbb", textAlign: "center", padding: "20px 0", fontSize: 13 }}>
            No columns found
          </div>
        )}

        {filteredItems.map((item, idx) => {
          const visible  = isVisible(item);
          const fullIdx  = localOrder.findIndex((i) => i.key === item.key);
          const isFirst  = fullIdx === 0;
          const isLast   = fullIdx === localOrder.length - 1;
          const isActive = movingKey === item.key;
          const searching = !!search.trim();

          return (
            <div
              key={item.key}
              draggable={!searching}
              onDragStart={(e) => handleDragStart(e, item.key)}
              onDragEnter={(e) => handleDragEnter(e, item.key)}
              onDragOver={handleDragOver}
              onDrop={(e) => handleDrop(e, item.key)}
              onDragEnd={handleDragEnd}
              style={{
                display:        "flex",
                alignItems:     "center",
                gap:            5,
                padding:        "5px 6px",
                marginBottom:   3,
                borderRadius:   6,
                background:     isActive ? "#e6f4ff" : "#fafafa",
                border:         `1px solid ${isActive ? "#91caff" : "#f0f0f0"}`,
                cursor:         searching ? "default" : "grab",
                userSelect:     "none",
                transition:     "background 0.15s",
              }}
            >
              {/* Drag handle */}
              <HolderOutlined
                style={{
                  color:      searching ? "#e0e0e0" : "#bfbfbf",
                  flexShrink: 0,
                  fontSize:   13,
                  cursor:     searching ? "not-allowed" : "grab",
                }}
              />

              {/* Label */}
              <span
                style={{
                  flex:         1,
                  fontSize:     13,
                  color:        visible ? "#222" : "#aaa",
                  overflow:     "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace:   "nowrap",
                }}
                title={item.label}
              >
                {item.label}
              </span>

              {/* Move controls — hidden while searching */}
              {!searching && (
                <div style={{ display: "flex", alignItems: "center", gap: 2, flexShrink: 0 }}>
                  {/* Jump to top */}
                  <Tooltip title="Move to top" mouseEnterDelay={0.5}>
                    <Button
                      type="text" size="small"
                      icon={<VerticalAlignTopOutlined style={{ fontSize: 10 }} />}
                      disabled={isFirst}
                      onClick={() => handleMoveBtn(item, "top")}
                      style={{ padding: "0 3px", height: 20, minWidth: 20 }}
                    />
                  </Tooltip>

                  {/* Step up / down */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>
                    <Tooltip title="Move up" mouseEnterDelay={0.5}>
                      <Button
                        type="text" size="small"
                        icon={<UpOutlined style={{ fontSize: 9 }} />}
                        disabled={isFirst}
                        onClick={() => handleMoveBtn(item, "up")}
                        style={{ padding: "0 3px", height: 14, minWidth: 18, lineHeight: 1 }}
                      />
                    </Tooltip>
                    <Tooltip title="Move down" mouseEnterDelay={0.5}>
                      <Button
                        type="text" size="small"
                        icon={<DownOutlined style={{ fontSize: 9 }} />}
                        disabled={isLast}
                        onClick={() => handleMoveBtn(item, "down")}
                        style={{ padding: "0 3px", height: 14, minWidth: 18, lineHeight: 1 }}
                      />
                    </Tooltip>
                  </div>

                  {/* Jump to bottom */}
                  <Tooltip title="Move to bottom" mouseEnterDelay={0.5}>
                    <Button
                      type="text" size="small"
                      icon={<VerticalAlignBottomOutlined style={{ fontSize: 10 }} />}
                      disabled={isLast}
                      onClick={() => handleMoveBtn(item, "bottom")}
                      style={{ padding: "0 3px", height: 20, minWidth: 20 }}
                    />
                  </Tooltip>
                </div>
              )}

              {/* Visibility toggle */}
              <Switch
                size="small"
                checked={visible}
                onChange={(checked) => handleVisibilityToggle(item, checked)}
                style={{ flexShrink: 0 }}
              />
            </div>
          );
        })}
      </div>

       {onResetLayout && (
      <div
        style={{
          borderTop: "1px solid #f0f0f0",
          marginTop: 10,
          paddingTop: 10,
          display: "flex",
          justifyContent: "flex-start",   // left-aligned like image 3
        }}
      >
        <Button
          size="small"
          onClick={onResetLayout}
          style={{
            borderRadius: 6,
            border: "1px solid #d9d9d9",
            color: "#595959",
          }}
        >
          Reset To Default
        </Button>
      </div>
    )}
    </div>
  );

  return (
    <Popover
      content={content}
      title={
        <span style={{ fontWeight: 600, fontSize: 14 }}>
          {/* <SettingOutlined style={{ marginRight: 6 }} /> */}
          Column Settings
        </span>
      }
      trigger="click"
      open={open}
      onOpenChange={(v) => { setOpen(v); if (!v) setSearch(""); }}
      placement="bottomRight"
    >
      <Tooltip title="Column Settings">
        <Button
          icon={<SettingOutlined />}
          style={{ borderRadius: 8, background: "#fff", border: "1px solid #d9d9d9" }}
        >
          
        </Button>
      </Tooltip>

      

      
    </Popover>
  );
};

export default ColumnSettingsPopover;