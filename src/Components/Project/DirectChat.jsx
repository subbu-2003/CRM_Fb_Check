import React, { useState, useEffect, useRef, useCallback } from "react";
import { Avatar, Button, Spin, Empty, Tooltip, Upload, Modal, Input } from "antd";
import {
  SendOutlined,
  MessageOutlined,
  PaperClipOutlined,
  CloseOutlined,
  FileOutlined,
  FileImageOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FileZipOutlined,
  BoldOutlined,
  ItalicOutlined,
  UnderlineOutlined,
  StrikethroughOutlined,
  LinkOutlined,
} from "@ant-design/icons";
import * as signalR from "@microsoft/signalr";
import instance from "../../Axios";
import { BASE_URL } from "../../Axios";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import timezone from "dayjs/plugin/timezone";
import { showErrorToast } from "../../utils/toastutils";
import UpgradeModal from "../FeatureBasedAccess/UpgradeModal";
import { useResourceLimits } from "../../utils/Useresourcelimits";

dayjs.extend(utc);
dayjs.extend(timezone);

const IST = "Asia/Kolkata";
const DM_HUB_URL = `${BASE_URL}/directMessageHub`;
const TYPING_MS = 1500;
const MAX_FILE_MB = 20;
// ReceiveDirectMessage is now live and is the primary delivery path. This
// poll stays on as a low-frequency backstop only — it exists because
// DirectMessageSignalRDto (MessageId, ConversationId, SenderEmployeeId,
// MessageText, CreatedAt) carries no `attachments`, so a DM sent WITH files
// arrives over the socket looking like a text-only message; the next poll
// tick is what actually fills in the attachment list. Safe to shorten/remove
// once the backend includes attachments in the push payload.
const POLL_MS = 15000;

const SCROLL_STORAGE_KEY = (employeeId, conversationId) =>
  `chat_scroll_dm_${employeeId}_${conversationId}`;

function loadPersistedScroll(employeeId, conversationId) {
  try {
    const raw = localStorage.getItem(SCROLL_STORAGE_KEY(employeeId, conversationId));
    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}
function savePersistedScroll(employeeId, conversationId, scrollTop) {
  try {
    localStorage.setItem(
      SCROLL_STORAGE_KEY(employeeId, conversationId),
      String(scrollTop),
    );
  } catch {}
}

// ── Avatar helpers ───────────────────────────────────────────────────────────
const AVATAR_COLORS = [
  "#4f46e5",
  "#0891b2",
  "#059669",
  "#d97706",
  "#dc2626",
  "#7c3aed",
  "#db2777",
  "#0284c7",
];
const avatarColor = (id) => AVATAR_COLORS[Math.abs(id) % AVATAR_COLORS.length];
const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");

// ── Time ──────────────────────────────────────────────────────────────────────
function formatTime(dateStr) {
  if (!dateStr) return "";
  const d = dayjs.utc(dateStr).tz(IST);
  const now = dayjs().tz(IST);
  return d.format("YYYY-MM-DD") === now.format("YYYY-MM-DD")
    ? d.format("hh:mm A")
    : d.format("MMM DD, hh:mm A");
}

// ── File helpers ───────────────────────────────────────────────────────────────
function fileIcon(name = "", type = "") {
  const ext = name.split(".").pop()?.toLowerCase();
  if (type.startsWith("image/"))
    return <FileImageOutlined style={{ color: "#0891b2" }} />;
  if (ext === "pdf") return <FilePdfOutlined style={{ color: "#dc2626" }} />;
  if (["doc", "docx"].includes(ext))
    return <FileWordOutlined style={{ color: "#2563eb" }} />;
  if (["xls", "xlsx"].includes(ext))
    return <FileExcelOutlined style={{ color: "#059669" }} />;
  if (["zip", "rar", "7z"].includes(ext))
    return <FileZipOutlined style={{ color: "#d97706" }} />;
  return <FileOutlined style={{ color: "#64748b" }} />;
}

function humanSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Inline markdown renderer (bold/italic/underline/strike/code/link) ──────────
// Same convention as ProjectChat: toolbar-inserted markdown renders formatted
// in the message bubble, not as raw ** / __ characters.
function formatMarkdownString(str, keyPrefix) {
  const pattern =
    /(\*\*(.+?)\*\*|~~(.+?)~~|__(.+?)__|`(.+?)`|\*(.+?)\*|\[([^\]]+?)\]\((.+?)\)|https?:\/\/[^\s]+)/g;

  const out = [];
  let lastIndex = 0;
  let match;
  let i = 0;

  while ((match = pattern.exec(str)) !== null) {
    if (match.index > lastIndex) {
      out.push(
        <span key={`${keyPrefix}-t${i++}`}>
          {str.slice(lastIndex, match.index)}
        </span>,
      );
    }

    if (match[2] !== undefined) {
      out.push(<strong key={`${keyPrefix}-b${i++}`}>{match[2]}</strong>);
    } else if (match[3] !== undefined) {
      out.push(<del key={`${keyPrefix}-s${i++}`}>{match[3]}</del>);
    } else if (match[4] !== undefined) {
      out.push(<u key={`${keyPrefix}-u${i++}`}>{match[4]}</u>);
    } else if (match[5] !== undefined) {
      out.push(
        <code key={`${keyPrefix}-c${i++}`} style={styles.inlineCode}>
          {match[5]}
        </code>,
      );
    } else if (match[6] !== undefined) {
      out.push(<em key={`${keyPrefix}-i${i++}`}>{match[6]}</em>);
    } else if (match[7] !== undefined && match[8] !== undefined) {
      out.push(
        <a
          key={`${keyPrefix}-l${i++}`}
          href={match[8]}
          target="_blank"
          rel="noopener noreferrer"
          style={styles.inlineLink}
        >
          {match[7]}
        </a>,
      );
    } else {
      out.push(
        <a
          key={`${keyPrefix}-au${i++}`}
          href={match[0]}
          target="_blank"
          rel="noopener noreferrer"
          style={styles.inlineLink}
        >
          {match[0]}
        </a>,
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < str.length) {
    out.push(<span key={`${keyPrefix}-t${i++}`}>{str.slice(lastIndex)}</span>);
  }

  return out;
}

function renderInlineMarkdown(text) {
  if (typeof text !== "string") return text;
  return formatMarkdownString(text, "md");
}

// ── Markdown <-> HTML for the live (WYSIWYG) compose box ───────────────────────
function escapeHtml(str = "") {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function markdownToHtml(text = "") {
  if (!text) return "";
  const lines = text.split("\n");
  const htmlLines = lines.map((line) => {
    let escaped = escapeHtml(line);
    escaped = escaped.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
    escaped = escaped.replace(/~~(.+?)~~/g, "<s>$1</s>");
    escaped = escaped.replace(/__(.+?)__/g, "<u>$1</u>");
    escaped = escaped.replace(/`(.+?)`/g, "<code>$1</code>");
    escaped = escaped.replace(/\*(.+?)\*/g, "<i>$1</i>");
    escaped = escaped.replace(
      /\[([^\]]+?)\]\((.+?)\)/g,
      (m, t, u) =>
        `<a href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`,
    );
    return escaped;
  });
  return htmlLines.join("<br>");
}

function htmlToMarkdown(node) {
  let out = "";

  function walk(n) {
    if (n.nodeType === Node.TEXT_NODE) {
      out += n.textContent;
      return;
    }
    if (n.nodeType !== Node.ELEMENT_NODE) return;

    const tag = n.tagName.toLowerCase();

    if (tag === "br") {
      out += "\n";
      return;
    }
    if (tag === "div" || tag === "p") {
      if (out.length > 0 && !out.endsWith("\n")) out += "\n";
      Array.from(n.childNodes).forEach(walk);
      return;
    }

    const wrap = (marker) => {
      const before = out;
      Array.from(n.childNodes).forEach(walk);
      const inner = out.slice(before.length);
      const isEffectivelyEmpty = inner.replace(/\u200b/g, "") === "";
      out = before + (isEffectivelyEmpty ? "" : `${marker}${inner}${marker}`);
    };

    if (tag === "b" || tag === "strong") return wrap("**");
    if (tag === "i" || tag === "em") return wrap("*");
    if (tag === "u") return wrap("__");
    if (tag === "s" || tag === "strike" || tag === "del") return wrap("~~");
    if (tag === "code") return wrap("`");
    if (tag === "a") {
      const href = n.getAttribute("href") || "";
      const before = out;
      Array.from(n.childNodes).forEach(walk);
      const inner = out.slice(before.length);
      out = before + `[${inner}](${href})`;
      return;
    }

    Array.from(n.childNodes).forEach(walk);
  }

  Array.from(node.childNodes).forEach(walk);
  return out.replace(/\u200b/g, "");
}

// ═════════════════════════════════════════════════════════════════════════════
//  DirectChat
// ═════════════════════════════════════════════════════════════════════════════
// Props:
//   conversationId  — existing conversation id, or null/undefined if this is
//                      a brand-new conversation that hasn't been created yet
//   otherEmployeeId / otherEmployeeName — the person on the other end
//   onConversationCreated(conversationId) — called once a new conversation's
//                      id is known (e.g. after sending the first message),
//                      so the parent (ChatHome) can update its URL/state/list
//   isActive — whether this DM is the one currently visible (controls unread
//                      reset, same convention as ProjectChat)
//   onMessageCountChange — bubbles unread count up to ChatHome, same as
//                      ProjectChat's contract
export default function DirectChat({
  conversationId: conversationIdProp,
  otherEmployeeId,
  otherEmployeeName,
  onConversationCreated,
  isActive,
  onMessageCountChange,
  initialUnreadCount = 0,        // ← add
  initialFirstUnreadId = null,   // ← add
}) {
  const employeeId = parseInt(localStorage.getItem("employeeId") || "0", 10);
  const employeeName =
    localStorage.getItem("employeeName") || `Emp ${employeeId}`;

  const [conversationId, setConversationId] = useState(conversationIdProp ?? null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(!!conversationIdProp);
  const [connected, setConnected] = useState(false);
  const [isOtherTyping, setIsOtherTyping] = useState(false);
  const [firstNewMessageId, setFirstNewMessageId] = useState(null);
  const [newMessagesCount, setNewMessagesCount] = useState(0);
  const dividerRef = useRef(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [inputFocused, setInputFocused] = useState(false);

  const [pendingFiles, setPendingFiles] = useState([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);   // ← ADD THIS
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFileName, setUploadingFileName] = useState("");
  const { isStorageFull, storageUsedMB, storageLimitMB, refresh: refreshResourceLimits } = useResourceLimits();
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
  });

  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkText, setLinkText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const savedRangeRef = useRef(null);

  const hubRef = useRef(null);
  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);
  const typingClearTimerRef = useRef(null);
  const isActiveRef = useRef(isActive);
  const editorRef = useRef(null);
  const skipNextSyncRef = useRef(false);
  const pollTimerRef = useRef(null);
  const conversationIdRef = useRef(conversationIdProp ?? null);

  const initialUnreadCountRef = useRef(initialUnreadCount);
const initialFirstUnreadIdRef = useRef(initialFirstUnreadId);

  // ── Keep refs in sync ───────────────────────────────────────────────────────
  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);
  useEffect(() => {
    conversationIdRef.current = conversationId;
  }, [conversationId]);
  useEffect(() => {
    if (isActive) {
      setUnreadCount(0);
      onMessageCountChange?.(0);
    }
  }, [isActive, onMessageCountChange]);
  useEffect(() => {
    onMessageCountChange?.(unreadCount);
  }, [unreadCount]);

  // ── Sync conversationId if parent passes a different one (e.g. switching
  //    between two different open conversations re-uses this component via key) ──
  useEffect(() => {
    setConversationId(conversationIdProp ?? null);
  }, [conversationIdProp]);

  // ── Fetch messages for the active conversation ─────────────────────────────
  const fetchMessages = useCallback(() => {
    if (!conversationId) {
      setMessages([]);
      return;
    }
    return instance
      .get(`/CollaborationDirectMessage/${conversationId}`)
      .then(({ data }) => setMessages(Array.isArray(data) ? data : []))
      .catch(() => { });
  }, [conversationId]);

  useEffect(() => {
  if (!conversationId) {
    setMessages([]);
    setLoadingMsgs(false);
    return;
  }
  setLoadingMsgs(true);
  setMessages([]);
  setFirstNewMessageId(null);
  setNewMessagesCount(0);

  instance
    .get(`/CollaborationDirectMessage/${conversationId}`)
    .then(({ data }) => {
      const msgs = Array.isArray(data) ? data : [];
      setMessages(msgs);

      const pendingUnread = initialUnreadCountRef.current;
      const pendingFirstId = initialFirstUnreadIdRef.current;

      if (msgs.length > 0 && (pendingUnread > 0 || pendingFirstId)) {
        let dividerMsg = null;
        let dividerCount = pendingUnread;

        if (pendingFirstId) {
          const idx = msgs.findIndex(
            (m) => String(m.messageId ?? m.MessageId) === String(pendingFirstId),
          );
          if (idx !== -1) {
            dividerMsg = msgs[idx];
            dividerCount = msgs.length - idx;
          }
        }

        if (!dividerMsg && pendingUnread > 0) {
          const dividerIndex = Math.max(msgs.length - pendingUnread, 0);
          dividerMsg = msgs[dividerIndex];
        }

        if (dividerMsg) {
          const dividerMsgId = dividerMsg.messageId ?? dividerMsg.MessageId;
          setFirstNewMessageId(dividerMsgId);
          setNewMessagesCount(dividerCount);
          isNearBottomRef.current = false;
          requestAnimationFrame(() => {
            dividerRef.current?.scrollIntoView({ behavior: "auto", block: "center" });
          });
        }
        initialUnreadCountRef.current = 0;   // only apply once
        initialFirstUnreadIdRef.current = null;
      }else if (msgs.length > 0) {
        // ← add this whole block
        const savedScroll = loadPersistedScroll(employeeId, conversationId);
        if (savedScroll != null) {
          isNearBottomRef.current = false; // stop the [messages] effect from forcing scroll-to-bottom
          requestAnimationFrame(() => {
            const el = messageListRef.current;
            if (el) {
              el.scrollTop = savedScroll;
              isNearBottomRef.current =
                el.scrollHeight - el.scrollTop - el.clientHeight < 80;
            }
          });
        }
      }
    })
    .catch(() => setMessages([]))
    .finally(() => setLoadingMsgs(false));
}, [conversationId]);

  // ── Poll for new messages while this conversation is open ──────────────────
  // Backstop only — ReceiveDirectMessage (below) is the primary delivery
  // path now. This stays on a slow interval purely to catch attachments,
  // since DirectMessageSignalRDto doesn't carry them (see POLL_MS comment).
  useEffect(() => {
    clearInterval(pollTimerRef.current);
    if (!conversationId) return;
    pollTimerRef.current = setInterval(() => {
      fetchMessages();
    }, POLL_MS);
    return () => clearInterval(pollTimerRef.current);
  }, [conversationId, fetchMessages]);

  // ── Scroll to bottom ─────────────────────────────────────────────────────────
  const messageListRef = useRef(null);
  const isNearBottomRef = useRef(true);
  const prevMessageCountRef = useRef(0);
  const scrollSaveTimerRef = useRef(null);

  function isScrolledToBottom() {
    const el = messageListRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  function handleMessageListScroll(e) {
  const el = e.target;
  const threshold = 80;
  isNearBottomRef.current =
    el.scrollHeight - el.scrollTop - el.clientHeight < threshold;

  if (conversationId) {
    clearTimeout(scrollSaveTimerRef.current);
    scrollSaveTimerRef.current = setTimeout(
      () => savePersistedScroll(employeeId, conversationId, el.scrollTop),
      300,
    );
  }
}

  useEffect(() => {
    if (messages.length > prevMessageCountRef.current && !isNearBottomRef.current) {
      // New message arrived (poll) while scrolled up — bump unread instead of
      // yanking the user's scroll position, unless this DM is the active one.
      if (!isActiveRef.current) {
        // count only messages from the other person
        const newOnes = messages.slice(prevMessageCountRef.current);
        const fromOther = newOnes.filter(
          (m) => Number(m.senderEmployeeId ?? m.SenderEmployeeId) !== employeeId,
        ).length;
        if (fromOther > 0) setUnreadCount((n) => n + fromOther);
      }
    }
    if (isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
    prevMessageCountRef.current = messages.length;
  }, [messages, employeeId]);

  // ── SignalR: join the per-user group once, listen for typing + messages ───
  // Group join/leave for THIS hub is handled by the parent (ChatHome), once
  // per app session — see comment there. DirectChat manages its own
  // connection too for typing + live message delivery; joining/leaving its
  // own group is a no-op duplicate join which SignalR groups tolerate fine.
  useEffect(() => {
    const token =
      localStorage.getItem("token") || localStorage.getItem("authToken");
    const hub = new signalR.HubConnectionBuilder()
      .withUrl(DM_HUB_URL, token ? { accessTokenFactory: () => token } : {})
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    hub.on("ReceiveTyping", (senderEmployeeId, senderName, isTyping) => {
      if (Number(senderEmployeeId) !== Number(otherEmployeeId)) return;
      setIsOtherTyping(!!isTyping);
      clearTimeout(typingClearTimerRef.current);
      if (isTyping) {
        // Safety auto-clear in case a "stopped typing" event is missed.
        typingClearTimerRef.current = setTimeout(
          () => setIsOtherTyping(false),
          TYPING_MS * 3,
        );
      }
    });

    // DirectMessageSignalRDto only carries MessageId, ConversationId,
    // SenderEmployeeId, MessageText, CreatedAt — no sender name, no
    // attachments. We resolve the display name client-side instead of
    // trusting the payload (it's always either "me" or the single other
    // party in this 1:1 view, both already known), and mark the message as
    // having no attachments for now; the poll backstop's next tick replaces
    // it with the full record (including any attachments) once it lands.
    hub.on("ReceiveDirectMessage", (msg) => {
      const msgConvId = msg.conversationId ?? msg.ConversationId;
      if (Number(msgConvId) !== Number(conversationIdRef.current)) return;

      const senderId = Number(msg.senderEmployeeId ?? msg.SenderEmployeeId);
      const senderName =
        senderId === employeeId ? employeeName : otherEmployeeName;

      const shaped = {
        messageId: msg.messageId ?? msg.MessageId,
        conversationId: msgConvId,
        senderEmployeeId: senderId,
        senderEmployeeName: senderName,
        messageText: msg.messageText ?? msg.MessageText ?? "",
        attachments: [], // not present on the socket payload — see note above
        createdAt: msg.createdAt ?? msg.CreatedAt,
      };

      setMessages((prev) => {
        const realId = shaped.messageId;
        if (prev.some((m) => (m.messageId ?? m.MessageId) === realId)) return prev;
        // Drop the optimistic placeholder for our own just-sent message
        // instead of showing both side by side.
        let removedOne = false;
        const withoutOptimistic = prev.filter((m) => {
          if (
            !removedOne &&
            m._optimistic &&
            Number(m.senderEmployeeId) === senderId &&
            m.messageText === shaped.messageText
          ) {
            removedOne = true;
            return false;
          }
          return true;
        });
        return [...withoutOptimistic, shaped];
      });
      
      const atBottom = isScrolledToBottom();
      isNearBottomRef.current = atBottom;

      if (senderId !== employeeId && isActiveRef.current && !atBottom) {
        setFirstNewMessageId((prev) => prev ?? shaped.messageId);
        setNewMessagesCount((n) => n + 1);
      }

      if (senderId !== employeeId && !isActiveRef.current) {
        setUnreadCount((n) => n + 1);
      }
    });

    hub
      .start()
      .then(() => {
        setConnected(true);
        hubRef.current = hub;
        if (employeeId) hub.invoke("JoinUser", employeeId).catch(() => { });
      })
      .catch(() => setConnected(false));
    hub.onreconnected(() => {
      setConnected(true);
      if (employeeId) hub.invoke("JoinUser", employeeId).catch(() => { });
    });
    hub.onclose(() => setConnected(false));

    return () => {
      hub.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [otherEmployeeId, otherEmployeeName]);

  // ── Typing ────────────────────────────────────────────────────────────────
  const sendTyping = useCallback(
    (isTyping) => {
      const hub = hubRef.current;
      if (!hub || hub.state !== signalR.HubConnectionState.Connected) return;
      if (!otherEmployeeId) return;
      hub
        .invoke("SendTyping", otherEmployeeId, employeeId, employeeName, isTyping)
        .catch(() => { });
    },
    [otherEmployeeId, employeeId, employeeName],
  );

  // ── Keep the contenteditable's HTML in sync with `draft` ───────────────────
  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    const el = editorRef.current;
    if (!el) return;
    const currentMarkdown = htmlToMarkdown(el);
    if (currentMarkdown !== draft) {
      el.innerHTML = markdownToHtml(draft) || "";
    }
  }, [draft]);

  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = "";
    setDraft("");
    setFirstNewMessageId(null);
    setNewMessagesCount(0);
  }, [conversationId, otherEmployeeId]);

  function syncDraftFromEditor() {
    const el = editorRef.current;
    if (!el) return "";
    const val = htmlToMarkdown(el);
    skipNextSyncRef.current = true;
    setDraft(val);
    return val;
  }

  function refreshActiveFormats() {
    const el = editorRef.current;
    if (!el) return;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) return;

    setActiveFormats({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      strikeThrough: document.queryCommandState("strikeThrough"),
    });
  }

  useEffect(() => {
    document.addEventListener("selectionchange", refreshActiveFormats);
    return () =>
      document.removeEventListener("selectionchange", refreshActiveFormats);
  }, []);

  function handleDraftInput() {
    syncDraftFromEditor();
    sendTyping(true);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => sendTyping(false), TYPING_MS);
    refreshActiveFormats();
  }

  function handleKeyDown(e) {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && !e.shiftKey && !e.altKey) {
      if (e.key.toLowerCase() === "b") {
        e.preventDefault();
        applyMarkdown("bold");
        return;
      }
      if (e.key.toLowerCase() === "i") {
        e.preventDefault();
        applyMarkdown("italic");
        return;
      }
      if (e.key.toLowerCase() === "u") {
        e.preventDefault();
        applyMarkdown("underline");
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
      return;
    }
  }

  function handleEditorClick(e) {
    const anchor = e.target.closest ? e.target.closest("a") : null;
    if (anchor && editorRef.current && editorRef.current.contains(anchor)) {
      e.preventDefault();
      const href = anchor.getAttribute("href");
      if (href) window.open(href, "_blank", "noopener,noreferrer");
    }
  }

  function applyMarkdown(command) {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, null);
    syncDraftFromEditor();
    refreshActiveFormats();
  }

  function openLinkModal() {
    const el = editorRef.current;
    if (!el) return;
    const sel = window.getSelection();
    const hasSelection =
      sel &&
      sel.rangeCount > 0 &&
      !sel.isCollapsed &&
      el.contains(sel.anchorNode);

    if (hasSelection) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
      setLinkText(sel.toString());
    } else if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
      setLinkText("");
    } else {
      savedRangeRef.current = null;
      setLinkText("");
    }
    setLinkUrl("");
    setLinkModalOpen(true);
  }

  function closeLinkModal() {
    setLinkModalOpen(false);
    setLinkText("");
    setLinkUrl("");
    savedRangeRef.current = null;
  }

  function confirmLinkModal() {
    const text = linkText.trim();
    const url = linkUrl.trim();
    if (!text || !url) return;

    const href = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    const el = editorRef.current;
    if (el) {
      el.focus();
      const sel = window.getSelection();
      sel.removeAllRanges();
      if (savedRangeRef.current) {
        sel.addRange(savedRangeRef.current);
        document.execCommand(
          "insertHTML",
          false,
          `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>&nbsp;`,
        );
      } else {
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        sel.addRange(range);
        document.execCommand(
          "insertHTML",
          false,
          `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(text)}</a>&nbsp;`,
        );
      }
      syncDraftFromEditor();
    }
    closeLinkModal();
  }

  // ── File selection ─────────────────────────────────────────────────────────
  function handleFileSelect(file) {
    if (isStorageFull) {
      setUpgradeOpen(true);
      return false;
    }
    if (file.size > MAX_FILE_MB * 1024 * 1024) return false;
    setPendingFiles((prev) => [...prev, file]);
    return false;
  }

  function removeFile(idx) {
    setPendingFiles((prev) => prev.filter((_, i) => i !== idx));
  }

  // ── Send ──────────────────────────────────────────────────────────────────
  // If conversationId is null (brand-new DM), create-or-get it via
  // POST /CollaborationDirectConversation first, then send. Confirmed
  // against CollaborationDirectConversationController: this endpoint is
  // idempotent (returns the existing conversation if Employee1Id/Employee2Id
  // already have one) and responds with { ConversationId }.
  async function ensureConversationId() {
    if (conversationId) return conversationId;
    const { data } = await instance.post("/CollaborationDirectConversation", {
      employee1Id: employeeId,
      employee2Id: otherEmployeeId,
    });
    const newId = data?.conversationId ?? data?.ConversationId;
    setConversationId(newId);
    onConversationCreated?.(newId);
    return newId;
  }

  async function handleSend() {
    const text = draft.trim();
    const hasContent = text || pendingFiles.length > 0;
    if (!hasContent || sending) return;

    sendTyping(false);
    clearTimeout(typingTimerRef.current);
    setSending(true);
    setDraft("");
    if (editorRef.current) editorRef.current.innerHTML = "";
    const filesToSend = pendingFiles;
    setPendingFiles([]);

    const optimistic = {
      messageId: `temp_${Date.now()}`,
      senderEmployeeId: employeeId,
      senderEmployeeName: employeeName,
      messageText: text,
      attachments: [],
      createdAt: dayjs().utc().format("YYYY-MM-DDTHH:mm:ss"),
      _optimistic: true,
    };
    if (!filesToSend.length) {
      setMessages((prev) => [...prev, optimistic]);
    }

    try {
      const convId = await ensureConversationId();

      const fd = new FormData();
      fd.append("ConversationId", convId);
      fd.append("SenderEmployeeId", employeeId);
      fd.append("MessageText", text);
      filesToSend.forEach((f) => fd.append("Files", f));

      if (filesToSend.length > 0) {
        setUploadingFiles(true);   // ← ADD THIS
        setUploadProgress(0);
        setUploadingFileName(filesToSend.map((f) => f.name).join(", "));

        await instance.post("/CollaborationDirectMessage", fd, {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (progressEvent) => {
            const percent = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total
            );
            setUploadProgress(percent);
          },
        });
      } else {
        await instance.post("/CollaborationDirectMessage", fd, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }
      fetchMessages();
      if (filesToSend.length > 0) refreshResourceLimits();
    } catch (err) {
      setDraft(text);
      setPendingFiles(filesToSend);
      setMessages((prev) =>
        prev.filter((m) => !(m._optimistic && m.messageText === text)),
      );
      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.title ||
        (typeof err?.response?.data === "string" ? err.response.data : null) ||
        "Failed to send message";
      showErrorToast(msg);
    } finally {
      setSending(false);
      setUploadingFiles(false);   // ← ADD THIS
      setUploadProgress(0);
      setUploadingFileName("");
    }
  }

  if (!employeeId) {
    return (
      <div style={styles.centerBox}>
        <Empty description="Employee session not found." />
      </div>
    );
  }

  if (!otherEmployeeId) {
    return (
      <div style={styles.centerBox}>
        <Empty description="No conversation selected." />
      </div>
    );
  }

  return (
    <div style={styles.root}>
      <div style={styles.main}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <Avatar
              size={32}
              style={{
                background: avatarColor(otherEmployeeId),
                flexShrink: 0,
                fontSize: 12,
                fontWeight: 700,
              }}
            >
              {initials(otherEmployeeName)}
            </Avatar>
            <div style={styles.headerInfo}>
              <span style={styles.headerTitle}>
                {otherEmployeeName ?? "Direct Message"}
              </span>
            </div>
          </div>

          <div style={styles.headerRight}>
            <div
              style={{
                ...styles.statusPill,
                ...(connected ? styles.statusOnline : styles.statusOffline),
              }}
            >
              <span
                style={{
                  ...styles.statusDot,
                  background: connected ? "#22c55e" : "#f59e0b",
                }}
              />
              {connected ? "Active" : "Reconnecting"}
            </div>
          </div>
        </div>

        {/* Message list */}
        {/* Message list */}
        <div style={{ position: "relative", flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}>
          {newMessagesCount > 0 && (
            <div style={styles.newMessagesPillWrap}>
              <button
                type="button"
                style={styles.newMessagesPill}
                onClick={() => {
                  dividerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                  setNewMessagesCount(0);
                }}
              >
                <span style={{ marginRight: 6 }}>↓</span>
                {newMessagesCount} new message{newMessagesCount > 1 ? "s" : ""}
                <span
                  role="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setNewMessagesCount(0);
                    setFirstNewMessageId(null);
                  }}
                  style={styles.newMessagesPillClose}
                >
                  <CloseOutlined style={{ fontSize: 10 }} />
                </span>
              </button>
            </div>
          )}
          <div
            style={styles.messageList}
            ref={messageListRef}
            onScroll={handleMessageListScroll}
          >
          {loadingMsgs ? (
            <div style={styles.centerBox}>
              <Spin size="large" />
            </div>
          ) : messages.length === 0 ? (
            <div style={styles.emptyState}>
              <div style={styles.emptyIconWrap}>
                <MessageOutlined style={{ fontSize: 28, color: "#c7d2fe" }} />
              </div>
              <p style={styles.emptyTitle}>Start the conversation</p>
              <p style={styles.emptyDesc}>
                Send {otherEmployeeName ? `${otherEmployeeName} ` : ""}a
                message to get things going.
              </p>
            </div>
          ) : (
            <>
              {messages.map((msg, msgIdx) => {
                const id = msg.messageId ?? msg.MessageId;
                const empId = Number(
                  msg.senderEmployeeId ?? msg.SenderEmployeeId,
                );
                const empName =
                  msg.senderEmployeeName ??
                  msg.SenderEmployeeName ??
                  `Emp ${empId}`;
                const text =
                  msg.messageText ?? msg.MessageText ?? msg.text ?? "";
                const time = msg.createdAt ?? msg.CreatedAt;
                const isMine = empId === employeeId;
                const attachments = msg.attachments ?? msg.Attachments ?? [];

                const prevMsg = messages[msgIdx - 1];
                const prevEmpId = prevMsg
                  ? Number(
                    prevMsg.senderEmployeeId ?? prevMsg.SenderEmployeeId,
                  )
                  : null;
                const isGrouped = prevEmpId === empId && msgIdx > 0;

                return (
                  <React.Fragment key={id}>
                  {id === firstNewMessageId && (
                    <div ref={dividerRef} style={styles.newDivider}>
                      <div style={styles.newDividerLine} />
                      <span style={styles.newDividerLabel}>New</span>
                      <div style={styles.newDividerLine} />
                    </div>
                  )}
                  <div
                    style={{
                      ...styles.msgRow,
                      flexDirection: isMine ? "row-reverse" : "row",
                      marginTop: isGrouped ? 2 : 10,
                    }}
                  >
                    <div style={styles.avatarCol}>
                      {!isGrouped ? (
                        <Avatar
                          size={34}
                          style={{
                            background: avatarColor(empId),
                            flexShrink: 0,
                            fontSize: 12,
                            fontWeight: 700,
                            letterSpacing: "0.02em",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.12)",
                          }}
                        >
                          {initials(empName)}
                        </Avatar>
                      ) : (
                        <div style={styles.avatarPlaceholder} />
                      )}
                    </div>

                    <div
                      style={{
                        maxWidth: "68%",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: isMine ? "flex-end" : "flex-start",
                      }}
                    >
                      {text && text.trim() ? (
                        <div
                          style={{
                            ...styles.bubble,
                            ...(isMine ? styles.bubbleMine : styles.bubbleOther),
                            ...(isGrouped && isMine
                              ? { borderTopRightRadius: 4 }
                              : {}),
                            ...(isGrouped && !isMine
                              ? { borderTopLeftRadius: 4 }
                              : {}),
                          }}
                        >
                          {renderInlineMarkdown(text)}
                        </div>
                      ) : null}

                      {attachments.length > 0 && (
                        <div style={styles.attachmentList}>
                          {attachments.map((a) => {
                            const aId = a.attachmentId ?? a.AttachmentId;
                            const aName = a.fileName ?? a.FileName;
                            const aUrl = a.filePath ?? a.FilePath;
                            const aSize = a.fileSize ?? a.FileSize;
                            const aType = a.contentType ?? a.ContentType ?? "";
                            const isImage = aType.startsWith("image/");
                            return (
                              <div
                                key={aId}
                                style={{
                                  ...styles.attachmentCard,
                                  ...(isMine ? styles.attachmentCardMine : {}),
                                }}
                              >
                                {isImage ? (
                                  <a href={aUrl} target="_blank" rel="noopener noreferrer">
                                    <img
                                      src={aUrl}
                                      alt={aName}
                                      style={styles.imagePreview}
                                    />
                                  </a>
                                ) : (
                                  <a
                                    href={aUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={styles.fileLink}
                                  >
                                    <span style={styles.fileIconWrap}>
                                      {fileIcon(aName, aType)}
                                    </span>
                                    <span style={styles.fileName}>{aName}</span>
                                    <span style={styles.fileSize}>
                                      {humanSize(aSize)}
                                    </span>
                                  </a>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <span
                        style={{
                          ...styles.timestamp,
                          ...(isMine ? { marginRight: 2 } : { marginLeft: 2 }),
                        }}
                      >
                        {formatTime(time)}
                      </span>
                    </div>
                  </div>
                  </React.Fragment>
                );
              })}
              <div ref={bottomRef} />
            </>
          )}
        </div>
        </div>

        {/* Typing */}
        <div style={styles.typingRow}>
          {isOtherTyping && (
            <div style={styles.typingInner}>
              <span className="typing-dots-dm" style={styles.typingDots}>
                <span />
                <span />
                <span />
              </span>
              <span style={styles.typingText}>
                {otherEmployeeName || "They"} {otherEmployeeName ? "is" : "are"} typing…
              </span>
            </div>
          )}
        </div>

        {/* Upload progress indicator */}
        {uploadingFiles && (
          <div style={{ padding: "6px 14px 4px" }}>
            <div style={{
              display: "flex", alignItems: "center", gap: 10,
              background: "linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)",
              borderRadius: 12, padding: "10px 12px",
              boxShadow: "0 2px 8px rgba(79,70,229,0.25)",
            }}>
              <div style={{ position: "relative", width: 36, height: 36, flexShrink: 0 }}>
                <svg width="36" height="36" style={{ transform: "rotate(-90deg)" }}>
                  <circle cx="18" cy="18" r="14" fill="none"
                    stroke="rgba(255,255,255,0.25)" strokeWidth="2.5" />
                  <circle cx="18" cy="18" r="14" fill="none"
                    stroke="#fff" strokeWidth="2.5"
                    strokeDasharray={`${2 * Math.PI * 14}`}
                    strokeDashoffset={`${2 * Math.PI * 14 * (1 - uploadProgress / 100)}`}
                    strokeLinecap="round"
                    style={{ transition: "stroke-dashoffset 0.3s ease" }}
                  />
                </svg>
                <span style={{
                  position: "absolute", inset: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 8, fontWeight: 800, color: "#fff",
                }}>
                  {uploadProgress}%
                </span>
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{
                  fontSize: 12, fontWeight: 600, color: "#fff",
                  overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                }}>
                  {uploadingFileName}
                </div>
                <div style={{ fontSize: 10, color: "rgba(255,255,255,0.7)", marginTop: 2 }}>
                  Uploading…
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Pending file previews */}
        {pendingFiles.length > 0 && !uploadingFiles && (
          <div style={styles.pendingFiles}>
            {pendingFiles.map((f, i) => (
              <div key={i} style={styles.pendingFile}>
                {f.type.startsWith("image/") ? (
                  <img
                    src={URL.createObjectURL(f)}
                    alt={f.name}
                    style={styles.pendingImageThumb}
                  />
                ) : (
                  <div style={styles.pendingFileIcon}>
                    {fileIcon(f.name, f.type)}
                  </div>
                )}
                <span style={styles.pendingFileName} title={f.name}>
                  {f.name.length > 18 ? `${f.name.slice(0, 16)}…` : f.name}
                </span>
                <button
                  style={styles.removeFile}
                  onClick={() => removeFile(i)}
                  title="Remove"
                >
                  <CloseOutlined style={{ fontSize: 9 }} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Composer */}
        <div style={styles.composer}>
          <div
            className={`composer-card-dm${inputFocused ? " composer-focused-dm" : ""}`}
            style={{
              ...styles.composerCard,
              ...(inputFocused ? styles.composerCardFocused : {}),
            }}
          >
            <div style={styles.toolbar}>
              <Tooltip title="Bold (Ctrl+B)">
                <button
                  type="button"
                  style={{
                    ...styles.toolbarBtn,
                    ...(activeFormats.bold ? styles.toolbarBtnActive : {}),
                  }}
                  className="toolbar-icon-btn-dm"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyMarkdown("bold")}
                >
                  <BoldOutlined />
                </button>
              </Tooltip>
              <Tooltip title="Italic (Ctrl+I)">
                <button
                  type="button"
                  style={{
                    ...styles.toolbarBtn,
                    ...(activeFormats.italic ? styles.toolbarBtnActive : {}),
                  }}
                  className="toolbar-icon-btn-dm"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyMarkdown("italic")}
                >
                  <ItalicOutlined />
                </button>
              </Tooltip>
              <Tooltip title="Underline (Ctrl+U)">
                <button
                  type="button"
                  style={{
                    ...styles.toolbarBtn,
                    ...(activeFormats.underline ? styles.toolbarBtnActive : {}),
                  }}
                  className="toolbar-icon-btn-dm"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyMarkdown("underline")}
                >
                  <UnderlineOutlined />
                </button>
              </Tooltip>
              <Tooltip title="Strikethrough">
                <button
                  type="button"
                  style={{
                    ...styles.toolbarBtn,
                    ...(activeFormats.strikeThrough
                      ? styles.toolbarBtnActive
                      : {}),
                  }}
                  className="toolbar-icon-btn-dm"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyMarkdown("strikeThrough")}
                >
                  <StrikethroughOutlined />
                </button>
              </Tooltip>
              <Tooltip title="Link">
                <button
                  type="button"
                  style={styles.toolbarBtn}
                  className="toolbar-icon-btn-dm"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={openLinkModal}
                >
                  <LinkOutlined />
                </button>
              </Tooltip>
            </div>

            <div style={styles.inputBar}>
              <Upload
                multiple
                showUploadList={false}
                beforeUpload={handleFileSelect}
                accept="*/*"
              >
                <Tooltip title="Attach files">
                  <Button icon={<PaperClipOutlined />} style={styles.iconBtn} />
                </Tooltip>
              </Upload>

              <div style={{ flex: 1, position: "relative" }}>
                <div
                  ref={editorRef}
                  className="chat-textarea-dm chat-editor-dm"
                  contentEditable
                  suppressContentEditableWarning
                  onInput={handleDraftInput}
                  onKeyDown={handleKeyDown}
                  onKeyUp={refreshActiveFormats}
                  onMouseUp={refreshActiveFormats}
                  onClick={handleEditorClick}
                  onFocus={() => {
                    setInputFocused(true);
                    refreshActiveFormats();
                  }}
                  onBlur={() => setInputFocused(false)}
                  data-placeholder={`Message ${otherEmployeeName || ""}…`}
                  style={styles.textarea}
                />
              </div>

              <Button
                type="primary"
                className="custom-btn"
                icon={<SendOutlined style={{ fontSize: 13 }} />}
                onClick={handleSend}
                loading={sending}
                disabled={!draft.trim() && !pendingFiles.length}
                style={styles.sendBtn}
              />
            </div>
          </div>
        </div>
      </div>

      {/* "Add link" modal */}
      <Modal
        open={linkModalOpen}
        onCancel={closeLinkModal}
        title="Add Link"
        width={420}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <Button
              className="custom-btn-outline"
              onClick={closeLinkModal}
              style={{ width: 80, height: 36, fontWeight: "normal" }}
            >
              Cancel
            </Button>
            <Button
              type="primary"
              className="custom-btn"
              disabled={!linkText.trim() || !linkUrl.trim()}
              onClick={confirmLinkModal}
              style={{ width: 80, height: 36, fontWeight: "normal" }}
            >
              Save
            </Button>
          </div>
        }
      >
        <div style={styles.linkModalField}>
          <label style={styles.linkModalLabel}>Text</label>
          <Input
            autoFocus
            value={linkText}
            onChange={(e) => setLinkText(e.target.value)}
            style={styles.linkModalInput}
          />
        </div>
        <div style={styles.linkModalField}>
          <label style={styles.linkModalLabel}>Link</label>
          <Input
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            style={styles.linkModalInput}
            onPressEnter={confirmLinkModal}
          />
        </div>
      </Modal>

      <style>{`
        @keyframes typingBounceDm {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-4px); opacity: 1; }
        }
        .typing-dots-dm span {
          display: inline-block;
          width: 5px; height: 5px;
          border-radius: 50%;
          background: #94a3b8;
          margin: 0 1.5px;
          animation: typingBounceDm 1.2s infinite;
        }
        .typing-dots-dm span:nth-child(2) { animation-delay: 0.15s; }
        .typing-dots-dm span:nth-child(3) { animation-delay: 0.3s; }

        .chat-editor-dm:empty::before {
          content: attr(data-placeholder);
          color: #94a3b8;
          pointer-events: none;
        }
        .chat-editor-dm b, .chat-editor-dm strong { font-weight: 700; }
        .chat-editor-dm i, .chat-editor-dm em { font-style: italic; }
        .chat-editor-dm u { text-decoration: underline; }
        .chat-editor-dm s, .chat-editor-dm strike, .chat-editor-dm del { text-decoration: line-through; }
        .chat-editor-dm code {
          background: rgba(0,0,0,0.08);
          padding: 1px 4px;
          border-radius: 4px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 12px;
        }
        .chat-editor-dm a {
          color: #4f46e5;
          text-decoration: underline;
          cursor: pointer;
        }

        .composer-card-dm.composer-focused-dm {
          border-color: #d4d7e6;
        }

        .toolbar-icon-btn-dm {
          transition: background 0.15s ease, color 0.15s ease, transform 0.15s ease;
        }
        .toolbar-icon-btn-dm:hover {
          background: #ede9fe;
          color: #4f46e5;
          transform: translateY(-1px);
        }
        .toolbar-icon-btn-dm:active {
          transform: translateY(0);
        }

        /* Disabled state for send & save buttons — same styling as ProjectChat */
        .custom-btn:disabled,
        .custom-btn[disabled],
        .custom-btn.ant-btn-disabled {
          opacity: 0.45 !important;
          cursor: not-allowed !important;
          pointer-events: none !important;
          box-shadow: none !important;
          border-color: #4f46e5 !important;
          color: #fff !important;
        }
      `}</style>

      <UpgradeModal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        type="storage"
        used={storageUsedMB}
        limit={storageLimitMB}
        unit="MB"
      />
    </div>
  );
}

// ── Styles (mirrors ProjectChat's, sans sidebar/mentions) ─────────────────────
const styles = {
  root: {
    display: "flex",
    flex: 1,
    height: "100%",
    background: "#ffffff",
    borderRadius: 12,
    overflow: "hidden",
    border: "1px solid #e8eaf0",
    boxShadow: "0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(79,70,229,0.04)",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },
  main: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    background: "#fff",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "10px 16px",
    borderBottom: "1px solid #f0f0f6",
    background: "#fff",
    flexShrink: 0,
  },
  headerLeft: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
  },
  headerInfo: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
  },
  headerTitle: {
    fontWeight: 700,
    fontSize: 14,
    color: "#1e293b",
    letterSpacing: "-0.01em",
    lineHeight: "1.2",
  },
  headerRight: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  statusPill: {
    display: "flex",
    alignItems: "center",
    gap: 5,
    padding: "3px 9px",
    borderRadius: 20,
    fontSize: 11,
    fontWeight: 600,
    letterSpacing: "0.01em",
  },
  statusOnline: {
    background: "#f0fdf4",
    color: "#16a34a",
    border: "1px solid #bbf7d0",
  },
  statusOffline: {
    background: "#fffbeb",
    color: "#d97706",
    border: "1px solid #fde68a",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    flexShrink: 0,
  },
  messageList: {
    flex: 1,
    overflowY: "auto",
    padding: "12px 16px 4px",
    display: "flex",
    flexDirection: "column",
  },
  centerBox: {
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyState: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    padding: "40px 20px",
    textAlign: "center",
  },
  emptyIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 16,
    background: "linear-gradient(135deg, #ede9fe 0%, #e0e7ff 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  emptyTitle: {
    margin: "0 0 6px",
    fontSize: 15,
    fontWeight: 700,
    color: "#1e293b",
  },
  emptyDesc: {
    margin: 0,
    fontSize: 13,
    color: "#94a3b8",
    maxWidth: 220,
    lineHeight: "1.5",
  },
  msgRow: {
    display: "flex",
    alignItems: "flex-end",
    gap: 0,
  },
  avatarCol: {
    width: 42,
    flexShrink: 0,
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
  },
  avatarPlaceholder: {
    width: 34,
    height: 34,
  },
  bubble: {
    padding: "8px 12px",
    borderRadius: 14,
    fontSize: 13,
    lineHeight: "1.55",
    wordBreak: "break-word",
    whiteSpace: "pre-wrap",
    maxWidth: "100%",
  },
  bubbleMine: {
    background: "linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)",
    color: "#fff",
    borderBottomRightRadius: 4,
    boxShadow: "0 1px 3px rgba(79,70,229,0.25)",
  },
  bubbleOther: {
    background: "#f4f5f9",
    color: "#1e293b",
    borderBottomLeftRadius: 4,
    border: "1px solid #ebedf5",
  },
  timestamp: {
    fontSize: 10,
    color: "#c0c8d8",
    marginTop: 3,
    letterSpacing: "0.01em",
  },
  inlineCode: {
    background: "rgba(0,0,0,0.08)",
    padding: "1px 4px",
    borderRadius: 4,
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    fontSize: 12,
  },
  inlineLink: {
    color: "inherit",
    textDecoration: "underline",
    textDecorationColor: "currentColor",
  },
  attachmentList: {
    display: "flex",
    flexDirection: "column",
    gap: 6,
    marginTop: 5,
  },
  attachmentCard: {
    background: "#f8fafc",
    border: "1px solid #e8ecf4",
    borderRadius: 10,
    overflow: "hidden",
    maxWidth: 260,
    transition: "border-color 0.15s",
  },
  attachmentCardMine: {
    background: "rgba(255,255,255,0.15)",
    border: "1px solid rgba(255,255,255,0.2)",
  },
  imagePreview: {
    display: "block",
    maxWidth: 240,
    maxHeight: 180,
    objectFit: "cover",
  },
  fileLink: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    padding: "9px 12px",
    textDecoration: "none",
    color: "#1e293b",
  },
  fileIconWrap: {
    fontSize: 16,
    flexShrink: 0,
  },
  fileName: {
    flex: 1,
    fontSize: 12,
    fontWeight: 500,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  fileSize: {
    fontSize: 10,
    color: "#94a3b8",
    flexShrink: 0,
  },
  pendingFiles: {
    display: "flex",
    gap: 6,
    padding: "8px 14px 0",
    flexWrap: "wrap",
    borderTop: "1px solid #f0f0f6",
  },
  pendingFile: {
    position: "relative",
    display: "flex",
    alignItems: "center",
    gap: 6,
    background: "#f4f5f9",
    borderRadius: 8,
    padding: "5px 28px 5px 8px",
    border: "1px solid #e2e8f0",
  },
  pendingImageThumb: {
    width: 28,
    height: 28,
    objectFit: "cover",
    borderRadius: 4,
  },
  pendingFileIcon: { fontSize: 18 },
  pendingFileName: {
    fontSize: 11,
    color: "#475569",
    maxWidth: 100,
  },
  removeFile: {
    position: "absolute",
    top: "50%",
    right: 6,
    transform: "translateY(-50%)",
    background: "#e2e8f0",
    border: "none",
    borderRadius: "50%",
    width: 16,
    height: 16,
    cursor: "pointer",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 0,
  },
  typingRow: {
    minHeight: 20,
    padding: "2px 14px",
    display: "flex",
    alignItems: "center",
  },
  typingInner: {
    display: "flex",
    alignItems: "center",
    gap: 6,
  },
  typingDots: {
    display: "inline-flex",
    alignItems: "center",
  },
  typingText: {
    fontSize: 11,
    color: "#94a3b8",
    fontStyle: "italic",
  },
  composer: {
    borderTop: "1px solid #f0f0f6",
    background: "#fff",
    flexShrink: 0,
    padding: "8px 10px 8px",
  },
  composerCard: {
    border: "1px solid #e8ecf4",
    borderRadius: 14,
    background: "#fbfbfe",
    boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
    transition: "box-shadow 0.2s ease, transform 0.2s ease",
    overflow: "visible",
  },
  composerCardFocused: {
    borderColor: "#d4d7e6",
    boxShadow: "0 2px 6px rgba(15,23,42,0.06)",
  },
  toolbar: {
    display: "flex",
    alignItems: "center",
    gap: 2,
    padding: "7px 10px",
    borderBottom: "1px solid #eef0f8",
  },
  toolbarBtn: {
    width: 26,
    height: 26,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "transparent",
    border: "none",
    borderRadius: 6,
    color: "#64748b",
    fontSize: 13,
    cursor: "pointer",
  },
  toolbarBtnActive: {
    background: "#ede9fe",
    color: "#4f46e5",
  },
  inputBar: {
    display: "flex",
    gap: 8,
    padding: "8px 10px",
    alignItems: "flex-end",
  },
  iconBtn: {
    height: 36,
    width: 36,
    borderRadius: 9,
    flexShrink: 0,
    border: "1px solid #e8ecf4",
    background: "#fff",
    color: "#94a3b8",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  textarea: {
    flex: 1,
    borderRadius: 10,
    width: "100%",
    position: "relative",
    background: "transparent",
    color: "#1e293b",
    caretColor: "#1e293b",
    fontSize: 13,
    lineHeight: "1.5715",
    padding: "8px 12px",
    border: "none",
    outline: "none",
    minHeight: 32,
    maxHeight: 96,
    overflowY: "auto",
    whiteSpace: "pre-wrap",
    wordBreak: "break-word",
    cursor: "text",
  },
  sendBtn: {
    height: 36,
    width: 40,
    borderRadius: 10,
    padding: 0,
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 2px 8px rgba(79,70,229,0.3)",
  },
  linkModalField: {
    marginBottom: 18,
  },
  linkModalLabel: {
    display: "block",
    fontSize: 14,
    fontWeight: 700,
    color: "#1e293b",
    marginBottom: 8,
  },
  linkModalInput: {
    height: 44,
    borderRadius: 10,
    fontSize: 14,
  },
  newMessagesPillWrap: {
    position: "absolute",
    top: 8,
    left: "50%",
    transform: "translateX(-50%)",
    zIndex: 5,
  },
  newMessagesPill: {
    display: "flex",
    alignItems: "center",
    gap: 4,
    background: "#4f46e5",
    color: "#fff",
    border: "none",
    borderRadius: 20,
    padding: "6px 12px",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
    boxShadow: "0 4px 14px rgba(79,70,229,0.35)",
  },
  newMessagesPillClose: {
    marginLeft: 8,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: 16,
    height: 16,
    borderRadius: "50%",
    background: "rgba(255,255,255,0.2)",
    cursor: "pointer",
  },
  newDivider: {
    display: "flex",
    alignItems: "center",
    gap: 8,
    margin: "10px 0",
  },
  newDividerLine: {
    flex: 1,
    height: 1,
    background: "#e11d48",
  },
  newDividerLabel: {
    fontSize: 11,
    fontWeight: 700,
    color: "#e11d48",
    letterSpacing: "0.04em",
    textTransform: "uppercase",
  },
};