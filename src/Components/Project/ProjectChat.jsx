import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Avatar,
  Input,
  Button,
  Spin,
  Empty,
  Tooltip,
  Badge,
  Upload,
  Modal,
} from "antd";
import {
  SendOutlined,
  TeamOutlined,
  MessageOutlined,
  PaperClipOutlined,
  CloseOutlined,
  FileOutlined,
  FileImageOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileExcelOutlined,
  FileZipOutlined,
  WifiOutlined,
  BoldOutlined,
  ItalicOutlined,
  UnderlineOutlined,
  StrikethroughOutlined,
  LinkOutlined,
  CommentOutlined,
  // OrderedListOutlined, UnorderedListOutlined,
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
const HUB_URL = `${BASE_URL}/collaborationHub`;
const TYPING_MS = 1500;
const MAX_FILE_MB = 20;

const SCROLL_STORAGE_KEY = (employeeId, channelId) =>
  `chat_scroll_${employeeId}_${channelId}`;

function loadPersistedScroll(employeeId, channelId) {
  try {
    const raw = localStorage.getItem(SCROLL_STORAGE_KEY(employeeId, channelId));
    return raw ? Number(raw) : null;
  } catch {
    return null;
  }
}
function savePersistedScroll(employeeId, channelId, scrollTop) {
  try {
    localStorage.setItem(
      SCROLL_STORAGE_KEY(employeeId, channelId),
      String(scrollTop),
    );
  } catch {}
}
// ── Avatar helpers ─────────────────────────────────────────────────────────────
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

function formatDateDivider(dateStr) {
  const d = dayjs.utc(dateStr).tz(IST);
  const today = dayjs().tz(IST);
  if (d.isSame(today, "day")) return "Today";
  if (d.isSame(today.subtract(1, "day"), "day")) return "Yesterday";
  return d.format("dddd, MMMM Do");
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

// ── @mention parser (sent messages) ─────────────────────────────────────────────
function renderMentions(text, mentions = [], allMembers = [], isMine = false) {
  const fromMentions = mentions
    .map((m) => m.employeeName ?? m.EmployeeName)
    .filter(Boolean);
  const fromMembers = allMembers
    .map((m) => m.employeeName ?? m.EmployeeName)
    .filter(Boolean);
  const mentionNames = fromMentions.length ? fromMentions : fromMembers;

  if (!mentionNames.length) return text;

  const presentNames = mentionNames
    .filter((name) => text.includes(`@${name}`))
    .sort((a, b) => b.length - a.length);

  if (!presentNames.length) return text;

  let remaining = text;
  presentNames.forEach((name) => {
    remaining = remaining.replaceAll(`@${name}`, `\x00@${name}\x00`);
  });

  const nodes = [];
  remaining.split("\x00").forEach((chunk, i) => {
    if (presentNames.some((n) => chunk === `@${n}`)) {
      nodes.push(
        <mark
          key={i}
          style={
            isMine ? styles.mentionHighlightMine : styles.mentionHighlightOther
          }
        >
          {chunk}
        </mark>,
      );
    } else {
      nodes.push(<span key={i}>{chunk}</span>);
    }
  });
  return nodes;
}

// ── @mention parser (live compose draft) ────────────────────────────────────────
function escapeRegExp(str = "") {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderDraftMentions(text, members = [], selfId) {
  if (!text) return null;

  const names = members
    .filter((m) => Number(m.employeeId ?? m.EmployeeId) !== Number(selfId))
    .map((m) => m.employeeName ?? m.EmployeeName)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  if (!names.length) return text;

  const pattern = new RegExp(
    `@(${names.map(escapeRegExp).join("|")})(?=[\\s,.!?;:]|$)`,
    "g",
  );

  const nodes = [];
  let lastIndex = 0;
  let match;
  let key = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(<span key={key++}>{text.slice(lastIndex, match.index)}</span>);
    }
    nodes.push(
      <mark key={key++} style={styles.draftMentionHighlight}>
        {match[0]}
      </mark>,
    );
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < text.length) {
    nodes.push(<span key={key++}>{text.slice(lastIndex)}</span>);
  }
  return nodes;
}

// ── Inline markdown renderer (bold/italic/underline/strike/code/link) ──────────
// Applied on TOP of renderMentions' output (string or array of <span>/<mark>),
// so toolbar-inserted markdown (**bold**, *italic*, __underline__, ~~strike~~,
// `code`, [text](url)) actually renders formatted in the message bubble —
// same behavior as Slack/WhatsApp/Word-style composers.
function formatMarkdownString(str, keyPrefix) {
  // Order matters: bold (**) must be tested before italic (*) so "**x**"
  // isn't partially consumed by the single-asterisk italic rule.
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
      // **bold**
      out.push(<strong key={`${keyPrefix}-b${i++}`}>{match[2]}</strong>);
    } else if (match[3] !== undefined) {
      // ~~strike~~
      out.push(<del key={`${keyPrefix}-s${i++}`}>{match[3]}</del>);
    } else if (match[4] !== undefined) {
      // __underline__
      out.push(<u key={`${keyPrefix}-u${i++}`}>{match[4]}</u>);
    } else if (match[5] !== undefined) {
      // `code`
      out.push(
        <code key={`${keyPrefix}-c${i++}`} style={styles.inlineCode}>
          {match[5]}
        </code>,
      );
    } else if (match[6] !== undefined) {
      // *italic*
      out.push(<em key={`${keyPrefix}-i${i++}`}>{match[6]}</em>);
    } else if (match[7] !== undefined && match[8] !== undefined) {
      // [text](url)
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
      // bare URL (auto-link)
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

function renderInlineMarkdown(nodes) {
  // `nodes` is either the raw string, or the array returned by renderMentions
  // (a mix of plain <span> text nodes and <mark> mention-highlight nodes).
  if (typeof nodes === "string") {
    return formatMarkdownString(nodes, "md");
  }

  if (!Array.isArray(nodes)) return nodes;

  return nodes.map((node, idx) => {
    if (typeof node === "string") {
      return (
        <React.Fragment key={`mdf${idx}`}>
          {formatMarkdownString(node, `md${idx}`)}
        </React.Fragment>
      );
    }
    if (React.isValidElement(node) && typeof node.props.children === "string") {
      const formatted = formatMarkdownString(node.props.children, `md${idx}`);
      return React.cloneElement(
        node,
        { key: node.key ?? `mdc${idx}` },
        formatted,
      );
    }
    return node;
  });
}

// ── Markdown <-> HTML for the live (WYSIWYG) compose box ───────────────────────
// The composer is a contenteditable div so toolbar clicks show real bold/italic
// immediately, like Word. We keep `draft` (sent to the backend) as the exact
// same markdown string as before — these two functions are the only bridge
// between "what's on screen" and "what gets sent". Nothing about the send
// payload, mention tracking, or typing logic changes.
function escapeHtml(str = "") {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function markdownToHtml(text = "") {
  if (!text) return "";
  const lines = text.split("\n");
  const htmlLines = lines.map((line) => {
    let escaped = escapeHtml(line);
    // Order matters, same reasoning as formatMarkdownString: bold before italic.
    escaped = escaped.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
    escaped = escaped.replace(/~~(.+?)~~/g, "<s>$1</s>");
    escaped = escaped.replace(/__(.+?)__/g, "<u>$1</u>");
    escaped = escaped.replace(/`(.+?)`/g, "<code>$1</code>");
    escaped = escaped.replace(/\*(.+?)\*/g, "<i>$1</i>");
    // [text](url) -> real anchor, so links inserted via the Link modal
    // render as clickable text in the compose box itself too.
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
  // Walks the contenteditable DOM tree and rebuilds a markdown string.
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
      // Each block-level div/p (Chrome/Firefox wrap new lines in these)
      // becomes its own line, separated by \n, unless it's the very first one.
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

    // Unknown wrapper (span, etc.) — just recurse into children.
    Array.from(n.childNodes).forEach(walk);
  }

  Array.from(node.childNodes).forEach(walk);
  // Strip the zero-width space used internally to keep an empty <code>
  // element focusable right after clicking the Code toolbar button — it
  // should never appear in the sent markdown.
  return out.replace(/\u200b/g, "");
}

// ═════════════════════════════════════════════════════════════════════════════
//  ProjectChat
// ═════════════════════════════════════════════════════════════════════════════
export default function ProjectChat({
  projectId,
  projectName,
  onMessageCountChange,
  isActive,
  initialUnreadCount = 0,
  initialFirstUnreadId = null,
  initialUnreadChannelId = null,
}) {
  const employeeId = parseInt(localStorage.getItem("employeeId") || "0", 10);
  const employeeName =
    localStorage.getItem("employeeName") || `Emp ${employeeId}`;

  // ── State ──────────────────────────────────────────────────────────────────
  const [channels, setChannels] = useState([]);
  const [activeChannel, setActiveChannel] = useState(null);
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [connected, setConnected] = useState(false);
  const [typingUsers, setTypingUsers] = useState({});
  const [unreadCount, setUnreadCount] = useState(0);
  const [inputFocused, setInputFocused] = useState(false);

  // "New" divider — marks the first message the user hadn't seen yet when
  // they opened this channel (see initialUnreadCount/initialFirstUnreadId).
  const [firstNewMessageId, setFirstNewMessageId] = useState(null);
  const [newMessagesCount, setNewMessagesCount] = useState(0);

  // Mentions
  const [projectMembers, setProjectMembers] = useState([]);
  const [mentionOpen, setMentionOpen] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const [mentionedIds, setMentionedIds] = useState([]);
  const [mentionIndex, setMentionIndex] = useState(0);

  // Attachments
  const [pendingFiles, setPendingFiles] = useState([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingFileName, setUploadingFileName] = useState("");
  const {
    isStorageFull,
    storageUsedMB,
    storageLimitMB,
    refresh: refreshResourceLimits,
  } = useResourceLimits();
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  // Toolbar active/selected state — reflects whatever formatting is actually
  // active at the current caret position (like Word/Slack). A button only
  // shows as "selected" while the caret sits inside that formatting; clicking
  // it again removes the formatting and the button un-selects itself.
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    underline: false,
    strikeThrough: false,
  });

  // Link modal (Text + Link fields, like the screenshot)
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkText, setLinkText] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const savedRangeRef = useRef(null); // caret/selection position to restore after closing the modal

  // Refs
  const hubRef = useRef(null);
  const bottomRef = useRef(null);
  const typingTimerRef = useRef(null);
  const prevChannelRef = useRef(null);
  const isActiveRef = useRef(isActive);
  const editorRef = useRef(null); // contenteditable compose box (WYSIWYG)
  const isSelectingRef = useRef(false);
  const mentionDropdownRef = useRef(null);
  const skipNextSyncRef = useRef(false); // avoid re-rendering the editor's innerHTML right after we just typed into it
  const dividerRef = useRef(null); // "New" divider — scroll target
  const initialUnreadCountRef = useRef(initialUnreadCount);
  const initialFirstUnreadIdRef = useRef(initialFirstUnreadId);
  const initialUnreadChannelIdRef = useRef(initialUnreadChannelId);

  // ── Keep isActive ref in sync ──────────────────────────────────────────────
  useEffect(() => {
    isActiveRef.current = isActive;
  }, [isActive]);
  useEffect(() => {
    if (isActive) {
      setUnreadCount(0);
      onMessageCountChange?.(0);
    }
  }, [isActive, onMessageCountChange]);
  useEffect(() => {
    onMessageCountChange?.(unreadCount);
  }, [unreadCount]);

  // ── Register Firebase token ────────────────────────────────────────────────
  useEffect(() => {
    if (!employeeId) return;
    const firebaseToken = localStorage.getItem("fcmToken");
    if (!firebaseToken) return;
    instance
      .post("/CollaborationNotification/register-token", {
        employeeId,
        firebaseToken,
      })
      .catch(() => {});
  }, [employeeId]);

  // ── Fetch channels ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!projectId || !employeeId) return;
    instance
      .get(`/CollaborationChannel/${employeeId}`)
      .then(({ data }) => {
        const all = Array.isArray(data) ? data : [];
        const projectChannels = all.filter((c) => {
          const cId = c.projectId ?? c.ProjectId;
          return cId == projectId;
        });
        setChannels(projectChannels);
        if (projectChannels.length > 0) {
          // If the unread message that opened this project landed in a
          // specific channel, open THAT one — not always the first — so the
          // "New" divider lines up against the right message list.
          const targetChannelId = initialUnreadChannelIdRef.current;
          const targetChannel = targetChannelId
            ? projectChannels.find(
                (c) =>
                  String(c.channelId ?? c.ChannelId) ===
                  String(targetChannelId),
              )
            : null;
          setActiveChannel(targetChannel || projectChannels[0]);
          initialUnreadChannelIdRef.current = null; // only apply once
        }
      })
      .catch(() => setChannels([]));
  }, [projectId, employeeId]);

  // ── Fetch project members ──────────────────────────────────────────────────
  useEffect(() => {
    if (!projectId) return;
    instance
      .get(`/CollaborationChannel/project/${projectId}/members`)
      .then(({ data }) => setProjectMembers(Array.isArray(data) ? data : []))
      .catch(() => setProjectMembers([]));
  }, [projectId]);

  // ── Fetch messages ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!activeChannel) return;
    const channelId = activeChannel.channelId ?? activeChannel.ChannelId;
    setLoadingMsgs(true);
    setMessages([]);
    setFirstNewMessageId(null);
    setNewMessagesCount(0);
    instance
      .get(`/CollaborationMessage/${channelId}?employeeId=${employeeId}`)
      .then(({ data }) => {
        const msgs = Array.isArray(data) ? data : [];
        // API returns newest-first; sort to oldest-first for display
        msgs.sort((a, b) => {
          const ta = new Date(a.createdAt ?? a.CreatedAt ?? 0).getTime();
          const tb = new Date(b.createdAt ?? b.CreatedAt ?? 0).getTime();
          return ta - tb;
        });
        setMessages(msgs);

        // ── If this channel had unread messages when the user clicked it,
        // mark the divider at the first unseen one instead of silently
        // scrolling straight to the bottom as if nothing was missed.
        const pendingUnread = initialUnreadCountRef.current;
        const pendingFirstId = initialFirstUnreadIdRef.current;

        if (msgs.length > 0 && (pendingUnread > 0 || pendingFirstId)) {
          let dividerMsg = null;
          let dividerCount = pendingUnread;

          if (pendingFirstId) {
            const idx = msgs.findIndex(
              (m) =>
                String(m.messageId ?? m.MessageId) === String(pendingFirstId),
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
              dividerRef.current?.scrollIntoView({
                behavior: "auto",
                block: "center",
              });
            });
          }
          initialUnreadCountRef.current = 0; // only apply once
          initialFirstUnreadIdRef.current = null;
        } else if (msgs.length > 0) {
          const channelId = activeChannel.channelId ?? activeChannel.ChannelId;
          const savedScroll = loadPersistedScroll(employeeId, channelId);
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
  }, [activeChannel, employeeId]);

  // ── Scroll to bottom only when user sends or on initial load ──────────────
  const messageListRef = useRef(null);
  const isNearBottomRef = useRef(true);

  function isScrolledToBottom() {
    const el = messageListRef.current;
    if (!el) return true;
    return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  const scrollSaveTimerRef = useRef(null);

  function handleMessageListScroll(e) {
    const el = e.target;
    const threshold = 80;
    isNearBottomRef.current =
      el.scrollHeight - el.scrollTop - el.clientHeight < threshold;
    if (isNearBottomRef.current && newMessagesCount > 0) {
      setNewMessagesCount(0);
      setFirstNewMessageId(null);
    }

    const channelId = activeChannel?.channelId ?? activeChannel?.ChannelId;
    if (channelId) {
      clearTimeout(scrollSaveTimerRef.current);
      scrollSaveTimerRef.current = setTimeout(
        () => savePersistedScroll(employeeId, channelId, el.scrollTop),
        300,
      );
    }
  }

  function scrollToNewDivider() {
    dividerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    setNewMessagesCount(0);
  }

  function dismissNewMessagesBanner() {
    setNewMessagesCount(0);
    setFirstNewMessageId(null);
  }

  useEffect(() => {
    if (isNearBottomRef.current) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  // ── SignalR ────────────────────────────────────────────────────────────────
  useEffect(() => {
    const token =
      localStorage.getItem("token") || localStorage.getItem("authToken");
    const hub = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, token ? { accessTokenFactory: () => token } : {})
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    hub.on("ReceiveMessage", (msg) => {
      setMessages((prev) => {
        const realId = msg.messageId ?? msg.MessageId;
        const incomingEmpId = Number(msg.employeeId ?? msg.EmployeeId);

        let removedOne = false;
        const withoutOptimistic = prev.filter((m) => {
          if (!removedOne && m._optimistic && m.employeeId === incomingEmpId) {
            removedOne = true;
            return false;
          }
          return true;
        });

        if (
          withoutOptimistic.some((m) => (m.messageId ?? m.MessageId) === realId)
        )
          return withoutOptimistic;
        return [...withoutOptimistic, msg];
      });

      const incomingId = msg.messageId ?? msg.MessageId;
      const incomingSenderId = Number(msg.employeeId ?? msg.EmployeeId);
      const atBottom = isScrolledToBottom();
      isNearBottomRef.current = atBottom; // keep the ref in sync too

      if (
        isActiveRef.current &&
        !atBottom &&
        incomingSenderId !== employeeId // don't show "New" for your own message
      ) {
        setFirstNewMessageId((prev) => prev ?? incomingId);
        setNewMessagesCount((n) => n + 1);
      }

      // Check if the incoming message mentions the current user.
      // Always fire the event — ChatHome listens and suppresses the badge
      // if this channel is the one currently open.
      const mentions = msg.mentions ?? msg.Mentions ?? [];
      const isMentioned = mentions.some(
        (m) => Number(m.employeeId ?? m.EmployeeId) === employeeId,
      );
      if (isMentioned) {
        const channelId = msg.channelId ?? msg.ChannelId;
        if (channelId) {
          window.dispatchEvent(
            new CustomEvent("chat:new-mention", {
              detail: { channelId: Number(channelId) },
            }),
          );
        }
      }

      if (!isActiveRef.current) {
        setUnreadCount((n) => n + 1);
      }
    });

    hub.on("ReceiveTyping", (empId, empName, isTyping) => {
      setTypingUsers((prev) => {
        const next = { ...prev };
        if (isTyping) next[String(empId)] = empName;
        else delete next[String(empId)];
        return next;
      });
    });

    // ── MentionCountUpdated: server pushes an authoritative Dictionary<long,int>
    // (channelId → unseen mention count) whenever a mention is saved or marked
    // seen. We relay it to ChatHome via a custom DOM event so the sidebar badges
    // stay in sync in real-time without any polling.
    hub.on("MentionCountUpdated", (counts) => {
      // `counts` is { "123": 2, "456": 0, … } — keys are channelId strings
      window.dispatchEvent(
        new CustomEvent("chat:mention-counts-updated", { detail: { counts } }),
      );
    });

    hub
      .start()
      .then(() => {
        setConnected(true);
        hubRef.current = hub;
        // Join the per-employee group so this client receives MentionCountUpdated
        // pushes sent to employee_{employeeId} on the CollaborationHub.
        if (employeeId) hub.invoke("JoinEmployee", employeeId).catch(() => {});
      })
      .catch(() => setConnected(false));
    hub.onreconnected(() => {
      setConnected(true);
      if (employeeId) hub.invoke("JoinEmployee", employeeId).catch(() => {});
    });
    hub.onclose(() => setConnected(false));

    return () => {
      hub.stop();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Join / leave channel group ─────────────────────────────────────────────
  useEffect(() => {
    const hub = hubRef.current;
    if (!hub || hub.state !== signalR.HubConnectionState.Connected) return;
    const prev = prevChannelRef.current;
    const next = activeChannel
      ? (activeChannel.channelId ?? activeChannel.ChannelId)
      : null;
    if (prev && prev !== next) hub.invoke("LeaveChannel", prev).catch(() => {});
    if (next) hub.invoke("JoinChannel", next).catch(() => {});
    prevChannelRef.current = next;
  }, [activeChannel, connected]);

  // ── Typing ────────────────────────────────────────────────────────────────
  const sendTyping = useCallback(
    (isTyping) => {
      const hub = hubRef.current;
      if (
        !hub ||
        hub.state !== signalR.HubConnectionState.Connected ||
        !activeChannel
      )
        return;
      const channelId = activeChannel.channelId ?? activeChannel.ChannelId;
      hub
        .invoke("SendTyping", channelId, employeeId, employeeName, isTyping)
        .catch(() => {});
    },
    [activeChannel, employeeId, employeeName],
  );

  // ── Filtered mention suggestions ───────────────────────────────────────────
  const mentionSuggestions = projectMembers.filter(
    (m) =>
      (m.employeeId ?? m.EmployeeId) !== employeeId &&
      (m.employeeName ?? m.EmployeeName)
        .toLowerCase()
        .includes(mentionQuery.toLowerCase()),
  );

  useEffect(() => {
    setMentionIndex(0);
  }, [mentionSuggestions.length, mentionOpen]);

  // ── Keep the contenteditable's HTML in sync with `draft` ───────────────────
  // Runs whenever `draft` changes from somewhere OTHER than the user directly
  // typing into the editor (e.g. handleSend() clearing it, the catch block
  // restoring failed text, or switching channels). When the change came from
  // the editor itself (handleDraftInput / insertMention / toolbar actions),
  // skipNextSyncRef suppresses this so we don't clobber the live selection.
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

  // Clear the compose box's contentEditable DOM whenever the active channel
  // changes, mirroring the existing draft-reset-on-channel-switch behavior.
  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = "";
  }, [activeChannel]);

  // ── Sync `draft` (markdown string) FROM the contenteditable's live DOM ─────
  // This is the only thing that changed conceptually: instead of reading
  // e.target.value from a textarea, we read the formatted DOM and convert it
  // back to the same markdown string the rest of the component (send, typing,
  // mention-tracking) already expects.
  function syncDraftFromEditor() {
    const el = editorRef.current;
    if (!el) return "";
    const val = htmlToMarkdown(el);
    skipNextSyncRef.current = true; // we already match the DOM, don't re-render it
    setDraft(val);
    return val;
  }

  // ── Toolbar active-state detection ──────────────────────────────────────────
  // Reflects the formatting under the live caret/selection, exactly like the
  // Bold/Italic buttons in Word highlighting themselves when your cursor sits
  // inside bold/italic text. Re-checked on every selection change so moving
  // the caret in and out of formatted text toggles the button state live.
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

  // ── Draft / @mention detection ─────────────────────────────────────────────
  function handleDraftInput() {
    const val = syncDraftFromEditor();
    sendTyping(true);
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => sendTyping(false), TYPING_MS);
    refreshActiveFormats();

    const match = val.match(/@(\w*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionOpen(true);
    } else {
      if (!isSelectingRef.current) {
        setMentionOpen(false);
        setMentionQuery("");
      }
    }
  }

  // ── Find the markdown line the caret currently sits on ─────────────────────
  // Walks the contenteditable's actual DOM (not just the flattened markdown
  // string) so the line we edit is the one the caret is really inside, not
  // always "the last line in the draft" — this is what caused list edits to
  // jump to the wrong line / wipe out the first line.
  //
  // Rewritten to use a TEXT-OFFSET measurement rather than counting DOM
  // child nodes. Counting child nodes broke whenever the browser didn't wrap
  // every line in its own <div> — most commonly the very first line, which
  // browsers often leave as bare text/inline nodes directly inside the
  // contenteditable until the user presses Enter at least once. That child-
  // count vs line-count mismatch is exactly why list continuation (and the
  // "fix" before it) silently did nothing on the line you were actually
  // typing on. Measuring character offset is robust regardless of how the
  // browser chose to structure the DOM.
  function getCaretLineInfo() {
    const el = editorRef.current;
    const current = htmlToMarkdown(el);
    const lines = current.split("\n");

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !el.contains(sel.anchorNode)) {
      // No usable selection — fall back to the last line (previous behavior).
      return { lines, lineIndex: lines.length - 1, current };
    }

    // Measure how many characters precede the caret, using the SAME walk
    // htmlToMarkdown uses (so <br> / block boundaries count as "\n" exactly
    // like they do when building `current`), by cloning a range from the
    // start of the editor to the caret and reading its converted length.
    const preRange = document.createRange();
    preRange.selectNodeContents(el);
    try {
      preRange.setEnd(sel.anchorNode, sel.anchorOffset);
    } catch {
      return { lines, lineIndex: lines.length - 1, current };
    }

    const preFragment = preRange.cloneContents();
    const preWrapper = document.createElement("div");
    preWrapper.appendChild(preFragment);
    const preText = htmlToMarkdown(preWrapper);

    const caretOffset = preText.length;
    const lineStart =
      current.lastIndexOf("\n", Math.max(caretOffset - 1, 0)) + 1;
    let lineIndex = current.slice(0, lineStart).split("\n").length - 1;
    if (lineIndex < 0) lineIndex = 0;
    if (lineIndex > lines.length - 1) lineIndex = lines.length - 1;

    return { lines, lineIndex, current };
  }

  function handleKeyDown(e) {
    if (mentionOpen && mentionSuggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setMentionIndex((i) => (i + 1) % mentionSuggestions.length);
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setMentionIndex(
          (i) =>
            (i - 1 + mentionSuggestions.length) % mentionSuggestions.length,
        );
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        insertMention(mentionSuggestions[mentionIndex]);
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setMentionOpen(false);
        setMentionQuery("");
        return;
      }
    }

    // ── Formatting shortcuts: Ctrl/Cmd+B, Ctrl/Cmd+I, Ctrl/Cmd+U ──────────────
    // Matches how Word/Slack/etc. let you trigger the same toolbar actions
    // from the keyboard while the cursor/selection is in the text box.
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

  // ── Continue bullet/numbered lists on Enter ─────────────────────────────────
  // Returns true if it handled the Enter key itself (list continuation/exit),
  // false if Enter should fall through to its normal behavior (send).
  function handleListEnter() {
    const el = editorRef.current;
    if (!el) return false;

    const { lines, lineIndex, current } = getCaretLineInfo();
    const line = lines[lineIndex] ?? "";

    const bulletMatch = line.match(/^(-|\*)\s/);
    const numberedMatch = line.match(/^(\d+)\.\s/);
    if (!bulletMatch && !numberedMatch) return false;

    const prefixLen = bulletMatch
      ? bulletMatch[0].length
      : numberedMatch[0].length;
    const contentAfterPrefix = line.slice(prefixLen);

    let newLines;
    if (contentAfterPrefix.trim() === "") {
      // Empty bullet/number + Enter => exit the list: drop the prefix on
      // this line instead of inserting yet another bullet.
      newLines = [...lines];
      newLines[lineIndex] = "";
    } else if (bulletMatch) {
      const marker = bulletMatch[1]; // "-" or "*"
      newLines = [
        ...lines.slice(0, lineIndex + 1),
        `${marker} `,
        ...lines.slice(lineIndex + 1),
      ];
    } else {
      // Numbered list: continue with the next number, then renumber every
      // subsequent contiguous numbered line below so the sequence stays
      // correct (1. 2. 3. ...) even when inserting in the middle.
      const startNum = parseInt(numberedMatch[1], 10);
      newLines = [
        ...lines.slice(0, lineIndex + 1),
        `${startNum + 1}. `,
        ...lines.slice(lineIndex + 1),
      ];
      let n = startNum + 2;
      for (let i = lineIndex + 2; i < newLines.length; i++) {
        if (/^\d+\.\s/.test(newLines[i])) {
          newLines[i] = newLines[i].replace(/^\d+\.\s/, `${n}. `);
          n++;
        } else {
          break;
        }
      }
    }

    const newDraft = newLines.join("\n");
    el.innerHTML = markdownToHtml(newDraft) || "<br>";
    setDraft(newDraft);
    skipNextSyncRef.current = true;

    // Place the caret at the end of the newly-inserted line.
    const targetLineIndex =
      contentAfterPrefix.trim() === "" ? lineIndex : lineIndex + 1;
    placeCaretAtLineEnd(el, targetLineIndex);
    return true;
  }

  // ── Open links clicked inside the compose box itself ────────────────────────
  // Browsers treat a contenteditable element as "editing UI" first, so a
  // plain click on an <a> inside it just moves the caret instead of
  // navigating — that's why links inserted via the Link modal looked dead
  // before being sent. This intercepts clicks specifically on an <a> (or
  // something inside one) and opens it explicitly, while leaving every other
  // click inside the editor (i.e. normal text editing) completely alone.
  function handleEditorClick(e) {
    const anchor = e.target.closest ? e.target.closest("a") : null;
    if (anchor && editorRef.current && editorRef.current.contains(anchor)) {
      e.preventDefault();
      const href = anchor.getAttribute("href");
      if (href) window.open(href, "_blank", "noopener,noreferrer");
    }
  }

  // ── Place the caret at the end of a given markdown line, inside the editor ──
  // markdownToHtml joins lines with <br> tags inside ONE flat block (not one
  // <div> per line), so the editor's children after a full innerHTML rewrite
  // are a flat mix of text/inline nodes and <br> separators — there is no
  // "childNodes[lineIndex]" to index into. This walks that flat list,
  // counting <br> tags as line breaks, and places the caret right before the
  // <br> that ends the target line (or at the very end, for the last line).
  function placeCaretAtLineEnd(el, lineIndex) {
    requestAnimationFrame(() => {
      const sel = window.getSelection();
      const range = document.createRange();

      let currentLine = 0;
      let placed = false;

      function tryPlaceBefore(node) {
        range.setStartBefore(node);
        range.setEndBefore(node);
        placed = true;
      }

      const children = Array.from(el.childNodes);
      for (const node of children) {
        if (currentLine === lineIndex) {
          // We're walking through the target line's content; once we hit the
          // <br> that ends it, place the caret right there.
          if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "BR") {
            tryPlaceBefore(node);
            break;
          }
        }
        if (node.nodeType === Node.ELEMENT_NODE && node.tagName === "BR") {
          currentLine++;
        }
      }

      if (!placed) {
        // Target line is the last line (no trailing <br> after it) — caret
        // goes at the very end of the editor's content.
        range.selectNodeContents(el);
        range.collapse(false);
      }

      sel.removeAllRanges();
      sel.addRange(range);
      el.focus();
      refreshActiveFormats();
    });
  }

  // ── Insert @mention at the live caret position in the contenteditable ──────
  function insertMention(member) {
    const id = member.employeeId ?? member.EmployeeId;
    const name = member.employeeName ?? member.EmployeeName;
    const el = editorRef.current;

    if (el) {
      // Replace the in-progress "@partial" text right before the caret with
      // "@FullName ", same end result as the old string-replace version but
      // operating on the live DOM selection.
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0 && el.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0);
        const node = range.startContainer;
        if (node.nodeType === Node.TEXT_NODE) {
          const text = node.textContent || "";
          const caret = range.startOffset;
          const before = text.slice(0, caret);
          const match = before.match(/@(\w*)$/);
          if (match) {
            const newBefore = before.slice(0, match.index) + `@${name} `;
            node.textContent = newBefore + text.slice(caret);
            const newCaret = newBefore.length;
            const newRange = document.createRange();
            newRange.setStart(node, newCaret);
            newRange.setEnd(node, newCaret);
            sel.removeAllRanges();
            sel.addRange(newRange);
          }
        }
      }
      syncDraftFromEditor();
    } else {
      // Fallback (editor not mounted yet): same logic as before on the string.
      const newDraft = draft.replace(/@(\w*)$/, `@${name} `);
      setDraft(newDraft);
    }

    setMentionedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    setMentionOpen(false);
    setMentionQuery("");
    isSelectingRef.current = false;
    setTimeout(() => editorRef.current?.focus(), 0);
  }

  // ── Toolbar: apply live formatting to the current selection ────────────────
  // Uses document.execCommand against the contenteditable, so Bold/Italic/etc.
  // render immediately and visibly — same as Word — while `draft` (sent to
  // the backend) stays the same **markdown** string as before via
  // syncDraftFromEditor(). Toggle-aware: execCommand naturally un-bolds
  // already-bold selections, same as every other rich text toolbar — clicking
  // an already-active button switches it straight back off.
  function applyMarkdown(command) {
    const el = editorRef.current;
    if (!el) return;
    el.focus();
    document.execCommand(command, false, null);
    syncDraftFromEditor();
    refreshActiveFormats();
  }

  // ── Link tool: opens the "Add link" modal instead of inserting a raw
  // placeholder. Cancel does nothing; Save inserts a real, clickable link
  // (rendered as [text](url) markdown, same convention the rest of the file
  // already parses/renders) at the caret, exactly as typed in the modal.
  function openLinkModal() {
    const el = editorRef.current;
    if (!el) return;
    const sel = window.getSelection();
    const hasSelection =
      sel &&
      sel.rangeCount > 0 &&
      !sel.isCollapsed &&
      el.contains(sel.anchorNode);

    // Remember exactly where to insert the link once the modal closes, and
    // pre-fill "Text" with any selected text (e.g. select "ed", click Link).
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
    if (!text || !url) return; // Save stays disabled for this case in the UI too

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
        // No caret was captured (editor wasn't focused) — append at the end.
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

  // Applies a line-level markdown prefix ("- " or numbered) directly on the
  // `draft` markdown string, then re-renders the editor's HTML from it.
  // (Bullet/numbered lists don't have a clean single execCommand equivalent
  // that maps back to plain "- " / "1. " markdown, so we keep this string-based
  // like before, just sourced from the live editor's current text first.)
  //
  // Fixed to operate on the line the caret is ACTUALLY on (via
  // getCaretLineInfo), instead of always falling back to the last line in
  // the whole draft — that mismatch was why toggling a list could appear to
  // "jump" to the first line and leave it empty.
  function applyLinePrefixOnDraft(transformLines) {
    const el = editorRef.current;
    if (!el) return;

    const { lines, lineIndex } = getCaretLineInfo();
    const block = lines[lineIndex] ?? "";
    const blockLines = block.length ? [block] : [""];
    const newBlockLines = transformLines(blockLines);
    const prefixed = newBlockLines.join("\n");

    const newLines = [...lines];
    // transformLines operates on a single logical "block" (one line here),
    // so it always returns exactly one line back for our list-prefix use case.
    newLines[lineIndex] = prefixed;

    const newDraft = newLines.join("\n");
    el.innerHTML = markdownToHtml(newDraft) || "<br>";
    setDraft(newDraft);
    skipNextSyncRef.current = true;

    placeCaretAtLineEnd(el, lineIndex);
  }

  function applyLinePrefix(prefix) {
    applyLinePrefixOnDraft((lines) => {
      const allPrefixed = lines.every((line) => line.startsWith(prefix));
      return allPrefixed
        ? lines.map((line) => line.slice(prefix.length))
        : lines.map((line) => `${prefix}${line}`);
    });
  }

  function applyOrderedList() {
    applyLinePrefixOnDraft((lines) => {
      const numberedPattern = /^\d+\.\s/;
      const allNumbered = lines.every((line) => numberedPattern.test(line));
      return allNumbered
        ? lines.map((line) => line.replace(numberedPattern, ""))
        : lines.map((line, i) => `${i + 1}. ${line}`);
    });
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
  async function handleSend() {
    const text = draft.trim();
    const hasContent = text || pendingFiles.length > 0;
    if (!hasContent || !activeChannel || sending) return;

    sendTyping(false);
    clearTimeout(typingTimerRef.current);
    setSending(true);
    setDraft("");
    setMentionedIds([]);
    setPendingFiles([]);
    setMentionOpen(false);

    const activeMentions = mentionedIds.filter((id) => {
      const member = projectMembers.find(
        (m) => (m.employeeId ?? m.EmployeeId) === id,
      );
      return (
        member &&
        text.includes(`@${member.employeeName ?? member.EmployeeName}`)
      );
    });

    // Optimistic message (text-only, no files — same as before)
    if (!pendingFiles.length) {
      const optimistic = {
        messageId: `temp_${Date.now()}`,
        channelId: activeChannel.channelId ?? activeChannel.ChannelId,
        employeeId,
        employeeName,
        messageText: text,
        mentions: activeMentions.map((id) => {
          const m = projectMembers.find(
            (p) => (p.employeeId ?? p.EmployeeId) === id,
          );
          return {
            employeeId: id,
            employeeName: m?.employeeName ?? m?.EmployeeName ?? "",
          };
        }),
        attachments: [],
        createdAt: dayjs().utc().format("YYYY-MM-DDTHH:mm:ss"),
        _optimistic: true,
      };
      setMessages((prev) => [...prev, optimistic]);
    }

    try {
      const hasFiles = pendingFiles.length > 0;

      if (hasFiles) {
        setUploadingFiles(true);
        setUploadProgress(0);
        setUploadingFileName(pendingFiles.map((f) => f.name).join(", "));

        const fd = new FormData();
        fd.append(
          "ChannelId",
          activeChannel.channelId ?? activeChannel.ChannelId,
        );
        fd.append("EmployeeId", employeeId);
        fd.append("EmployeeName", employeeName);
        if (text) fd.append("MessageText", text);
        activeMentions.forEach((id) => fd.append("MentionedEmployeeIds", id));
        pendingFiles.forEach((f) => fd.append("Files", f));

        await instance.post("/CollaborationMessage", fd, {
          headers: { "Content-Type": undefined },
          onUploadProgress: (progressEvent) => {
            const percent = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total,
            );
            setUploadProgress(percent);
          },
        });

        refreshResourceLimits();
      } else {
        // Text-only: still multipart/form-data because backend is [FromForm]
        const fd = new FormData();
        fd.append(
          "ChannelId",
          activeChannel.channelId ?? activeChannel.ChannelId,
        );
        fd.append("EmployeeId", employeeId);
        fd.append("EmployeeName", employeeName);
        fd.append("MessageText", text);
        activeMentions.forEach((id) => fd.append("MentionedEmployeeIds", id));

        await instance.post("/CollaborationMessage", fd);
      }
    } catch (err) {
      setDraft(text);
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
      setUploadingFiles(false);
      setUploadProgress(0);
      setUploadingFileName("");
    }
  }

  // ── Typing label ───────────────────────────────────────────────────────────
  const typingNames = Object.values(typingUsers);
  const typingLabel =
    typingNames.length === 0
      ? null
      : typingNames.length === 1
        ? `${typingNames[0]} is typing…`
        : typingNames.length === 2
          ? `${typingNames[0]} and ${typingNames[1]} are typing…`
          : "Several people are typing…";

  if (!employeeId) {
    return (
      <div style={styles.centerBox}>
        <Empty description="Employee session not found." />
      </div>
    );
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <div style={styles.root}>
      {/* ── Sidebar ── */}
      {channels.length > 1 && (
        <aside style={styles.sidebar}>
          <div style={styles.sidebarHeader}>
            <TeamOutlined style={{ marginRight: 7, fontSize: 11 }} />
            Channels
          </div>
          {channels.map((ch) => {
            const id = ch.channelId ?? ch.ChannelId;
            const name = ch.channelName ?? ch.ChannelName;
            const active =
              id === (activeChannel?.channelId ?? activeChannel?.ChannelId);
            return (
              <button
                key={id}
                onClick={() => setActiveChannel(ch)}
                style={{
                  ...styles.channelItem,
                  ...(active ? styles.channelItemActive : {}),
                }}
              >
                <span
                  style={{
                    ...styles.channelIconWrap,
                    ...(active ? styles.channelIconWrapActive : {}),
                  }}
                >
                  <CommentOutlined style={{ fontSize: 11 }} />
                </span>
                <span style={styles.channelName}>{name}</span>
                {active && <span style={styles.channelActiveDot} />}
              </button>
            );
          })}
        </aside>
      )}

      {/* ── Main ── */}
      <div style={styles.main}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.headerLeft}>
            <div style={styles.headerIconWrap}>
              <MessageOutlined style={{ fontSize: 13, color: "#4f46e5" }} />
            </div>
            <div style={styles.headerInfo}>
              <span style={styles.headerTitle}>
                {projectName ?? "Project Chat"}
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
            {/* {projectMembers.length > 0 && (
              <div style={styles.memberCount}>
                <TeamOutlined style={{ fontSize: 11, marginRight: 3, color: "#94a3b8" }} />
                <span>{projectMembers.length}</span>
              </div>
            )} */}
          </div>
        </div>

        {/* Message list */}
        <div
          style={{
            position: "relative",
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* "N new messages" jump pill — appears once the initial-unread
              divider is placed, and lets the user jump straight to it. */}
          {newMessagesCount > 0 && (
            <div style={styles.newMessagesPillWrap}>
              <button
                type="button"
                style={styles.newMessagesPill}
                onClick={scrollToNewDivider}
              >
                <span style={{ marginRight: 6 }}>↓</span>
                {newMessagesCount} new message{newMessagesCount > 1 ? "s" : ""}
                <span
                  role="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    dismissNewMessagesBanner();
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
                <p style={styles.emptyTitle}>
                  {channels.length === 0
                    ? "No channel access"
                    : "Start the conversation"}
                </p>
                <p style={styles.emptyDesc}>
                  {channels.length === 0
                    ? "You are not a member of any channel in this project."
                    : "Be the first to send a message in this channel."}
                </p>
              </div>
            ) : (
              <>
                {messages.map((msg, msgIdx) => {
                  const id = msg.messageId ?? msg.MessageId;
                  const empId = Number(msg.employeeId ?? msg.EmployeeId);
                  const empName =
                    msg.employeeName ?? msg.EmployeeName ?? `Emp ${empId}`;
                  const text =
                    msg.messageText ??
                    msg.MessageText ??
                    msg.message ??
                    msg.Message ??
                    msg.text ??
                    msg.Text ??
                    msg.content ??
                    msg.Content ??
                    msg.body ??
                    msg.Body ??
                    "";
                  const time = msg.createdAt ?? msg.CreatedAt;
                  const isMine = empId === employeeId;
                  const mentions = msg.mentions ?? msg.Mentions ?? [];
                  const attachments = msg.attachments ?? msg.Attachments ?? [];

                  // Group consecutive messages from same sender
                  const prevMsg = messages[msgIdx - 1];
                  const prevEmpId = prevMsg
                    ? Number(prevMsg.employeeId ?? prevMsg.EmployeeId)
                    : null;
                  const isGrouped = prevEmpId === empId && msgIdx > 0;

                  // ── Day boundary for the date divider ──
                  const prevDate = prevMsg
                    ? dayjs
                        .utc(prevMsg.createdAt ?? prevMsg.CreatedAt)
                        .tz(IST)
                        .format("YYYY-MM-DD")
                    : null;
                  const thisDate = dayjs.utc(time).tz(IST).format("YYYY-MM-DD");
                  const showDateDivider = thisDate !== prevDate;

                  return (
                    <React.Fragment key={id}>
                      {showDateDivider && (
                        <div style={styles.dateDividerWrap}>
                          <div style={styles.dateDividerLine} />
                          <span style={styles.dateDividerPill}>
                            {formatDateDivider(time)}
                          </span>
                          <div style={styles.dateDividerLine} />
                        </div>
                      )}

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
                        {/* Avatar column */}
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
                          {!isMine && !isGrouped && (
                            <span style={styles.senderName}>{empName}</span>
                          )}

                          {text && text.trim() ? (
                            <div
                              style={{
                                ...styles.bubble,
                                ...(isMine
                                  ? styles.bubbleMine
                                  : styles.bubbleOther),
                                ...(isGrouped && isMine
                                  ? { borderTopRightRadius: 4 }
                                  : {}),
                                ...(isGrouped && !isMine
                                  ? { borderTopLeftRadius: 4 }
                                  : {}),
                              }}
                            >
                              {renderInlineMarkdown(
                                renderMentions(
                                  text,
                                  mentions,
                                  projectMembers,
                                  isMine,
                                ),
                              )}
                            </div>
                          ) : null}

                          {attachments.length > 0 && (
                            <div style={styles.attachmentList}>
                              {attachments.map((a) => {
                                const aId = a.attachmentId ?? a.AttachmentId;
                                const aName = a.fileName ?? a.FileName;
                                const aUrl = a.filePath ?? a.FilePath;
                                const aSize = a.fileSize ?? a.FileSize;
                                const aType =
                                  a.contentType ?? a.ContentType ?? "";
                                const isImage = aType.startsWith("image/");
                                return (
                                  <div
                                    key={aId}
                                    style={{
                                      ...styles.attachmentCard,
                                      ...(isMine
                                        ? styles.attachmentCardMine
                                        : {}),
                                    }}
                                  >
                                    {isImage ? (
                                      <a
                                        href={aUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                      >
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
                                        <span style={styles.fileName}>
                                          {aName}
                                        </span>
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
                              ...(isMine
                                ? { marginRight: 2 }
                                : { marginLeft: 2 }),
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
          {typingLabel && (
            <div style={styles.typingInner}>
              <span className="typing-dots" style={styles.typingDots}>
                <span />
                <span />
                <span />
              </span>
              <span style={styles.typingText}>{typingLabel}</span>
            </div>
          )}
        </div>

        {/* // ADD BEFORE pendingFiles block */}

        {uploadingFiles && (
          <div style={{ padding: "6px 14px 4px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                background: "linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)",
                borderRadius: 12,
                padding: "10px 12px",
                boxShadow: "0 2px 8px rgba(79,70,229,0.25)",
              }}
            >
              {/* Circular progress ring */}
              <div
                style={{
                  position: "relative",
                  width: 36,
                  height: 36,
                  flexShrink: 0,
                }}
              >
                <svg
                  width="36"
                  height="36"
                  style={{ transform: "rotate(-90deg)" }}
                >
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke="rgba(255,255,255,0.25)"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="18"
                    cy="18"
                    r="14"
                    fill="none"
                    stroke="#fff"
                    strokeWidth="2.5"
                    strokeDasharray={`${2 * Math.PI * 14}`}
                    strokeDashoffset={`${2 * Math.PI * 14 * (1 - uploadProgress / 100)}`}
                    strokeLinecap="round"
                    style={{ transition: "stroke-dashoffset 0.3s ease" }}
                  />
                </svg>
                <span
                  style={{
                    position: "absolute",
                    inset: 0,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 8,
                    fontWeight: 800,
                    color: "#fff",
                  }}
                >
                  {uploadProgress}%
                </span>
              </div>

              {/* File info */}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: "#fff",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {uploadingFileName}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    color: "rgba(255,255,255,0.7)",
                    marginTop: 2,
                  }}
                >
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

        {/* ── Composer: toolbar + input bar, pinned at bottom ── */}
        <div style={styles.composer}>
          <div
            className={`composer-card${inputFocused ? " composer-focused" : ""}`}
            style={{
              ...styles.composerCard,
              ...(inputFocused ? styles.composerCardFocused : {}),
            }}
          >
            {/* Formatting toolbar — applies LIVE formatting in the compose
                box itself (WYSIWYG, like Word), via document.execCommand on
                the contenteditable below. The same formatting is converted
                to markdown (**bold**, *italic*, etc.) in `draft` for sending,
                and rendered back to real formatting in the message bubble
                (see renderInlineMarkdown above) — so what you see while
                typing now matches what's sent and what's displayed.

                Each button reflects whether that formatting is ACTIVE at the
                current caret position (activeFormats), so you get clear
                pressed/selected feedback — and clicking an active button
                turns the formatting off again, the same toggle behavior as
                Word/Slack. */}
            <div style={styles.toolbar}>
              <Tooltip title="Bold (Ctrl+B)">
                <button
                  type="button"
                  style={{
                    ...styles.toolbarBtn,
                    ...(activeFormats.bold ? styles.toolbarBtnActive : {}),
                  }}
                  className="toolbar-icon-btn"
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
                  className="toolbar-icon-btn"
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
                  className="toolbar-icon-btn"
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
                  className="toolbar-icon-btn"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyMarkdown("strikeThrough")}
                >
                  <StrikethroughOutlined />
                </button>
              </Tooltip>
              <Tooltip title="Mention someone">
                <button
                  type="button"
                  style={styles.toolbarBtn}
                  className="toolbar-icon-btn"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const el = editorRef.current;
                    if (!el) return;
                    el.focus();
                    document.execCommand("insertText", false, "@");
                    syncDraftFromEditor();
                    handleDraftInput();
                  }}
                >
                  <span style={{ fontSize: 13, fontWeight: 700 }}>@</span>
                </button>
              </Tooltip>
              {/* <span style={styles.toolbarDivider} /> */}
              <Tooltip title="Link">
                <button
                  type="button"
                  style={styles.toolbarBtn}
                  className="toolbar-icon-btn"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={openLinkModal}
                >
                  <LinkOutlined />
                </button>
              </Tooltip>
              {/* <Tooltip title="Numbered list">
                <button
                  type="button"
                  style={styles.toolbarBtn}
                  className="toolbar-icon-btn"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={applyOrderedList}
                >
                  <OrderedListOutlined />
                </button>
              </Tooltip>
              <Tooltip title="Bulleted list">
                <button
                  type="button"
                  style={styles.toolbarBtn}
                  className="toolbar-icon-btn"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => applyLinePrefix("- ")}
                >
                  <UnorderedListOutlined />
                </button>
              </Tooltip> */}
            </div>

            {/* Input row */}
            <div style={styles.inputBar}>
              {/* Attach */}
              <Upload
                multiple
                showUploadList={false}
                beforeUpload={handleFileSelect}
                accept="*/*"
              >
                <Tooltip title="Attach files">
                  <Button
                    icon={<PaperClipOutlined />}
                    style={styles.iconBtn}
                    // disabled={!activeChannel || !connected}
                  />
                </Tooltip>
              </Upload>

              {/* Compose box wrapper */}
              <div style={{ flex: 1, position: "relative" }}>
                {/* ── WYSIWYG contenteditable composer ──
                    Shows real bold/italic/etc. as you type or click the
                    toolbar — same as Word/Slack. `draft` (the markdown
                    string used for sending, typing-indicator, and mention
                    tracking) is kept in sync via handleDraftInput, so none
                    of that downstream logic changes. */}
                <div
                  ref={editorRef}
                  className="chat-textarea chat-editor"
                  contentEditable={
                    !!activeChannel && connected && channels.length > 0
                  }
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
                  data-placeholder={
                    channels.length === 0
                      ? "You don't have access to any channel."
                      : "Message… use @ to mention someone"
                  }
                  style={{
                    ...styles.textarea,
                    ...(!activeChannel || !connected || channels.length === 0
                      ? styles.textareaDisabled
                      : {}),
                  }}
                />
                {/* ── Custom mention dropdown ── */}
                {mentionOpen && (
                  <div ref={mentionDropdownRef} style={styles.mentionDropdown}>
                    {mentionSuggestions.length === 0 ? (
                      <div style={styles.mentionEmpty}>No members found</div>
                    ) : (
                      mentionSuggestions.map((m, idx) => {
                        const id = m.employeeId ?? m.EmployeeId;
                        const name = m.employeeName ?? m.EmployeeName;
                        return (
                          <button
                            key={id}
                            style={{
                              ...styles.mentionItem,
                              ...(idx === mentionIndex
                                ? styles.mentionItemActive
                                : {}),
                            }}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              isSelectingRef.current = true;
                              insertMention(m);
                            }}
                            onMouseEnter={() => setMentionIndex(idx)}
                          >
                            <Avatar
                              size={26}
                              style={{
                                background: avatarColor(id),
                                marginRight: 8,
                                flexShrink: 0,
                                fontSize: 10,
                                fontWeight: 700,
                              }}
                            >
                              {initials(name)}
                            </Avatar>
                            <span style={styles.mentionName}>{name}</span>
                            {idx === mentionIndex && (
                              <span style={styles.mentionHint}>
                                ↵ to select
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>

              {/* Send */}
              <Button
                type="primary"
                className="custom-btn"
                icon={<SendOutlined style={{ fontSize: 13 }} />}
                onClick={handleSend}
                loading={sending}
                disabled={
                  (!draft.trim() && !pendingFiles.length) ||
                  !activeChannel ||
                  !connected
                }
                style={styles.sendBtn}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── "Add link" modal ── */}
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
            placeholder=""
            style={styles.linkModalInput}
          />
        </div>

        <div style={styles.linkModalField}>
          <label style={styles.linkModalLabel}>Link</label>
          <Input
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder=""
            style={styles.linkModalInput}
            onPressEnter={confirmLinkModal}
          />
        </div>
      </Modal>

      {/* ── Animations & fine-grained overrides ── */}
      <style>{`
        @keyframes typingBounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.4; }
          40% { transform: translateY(-4px); opacity: 1; }
        }
        .typing-dots span {
          display: inline-block;
          width: 5px; height: 5px;
          border-radius: 50%;
          background: #94a3b8;
          margin: 0 1.5px;
          animation: typingBounce 1.2s infinite;
        }
        .typing-dots span:nth-child(2) { animation-delay: 0.15s; }
        .typing-dots span:nth-child(3) { animation-delay: 0.3s; }

        /* Contenteditable composer (chat-editor): placeholder text when empty,
           plus baseline styling for the live formatting tags execCommand
           inserts (b/i/u/s/code) so Bold/Italic/etc. look right immediately
           while typing — matching how the same markdown renders once sent. */
        .chat-editor:empty::before {
          content: attr(data-placeholder);
          color: #94a3b8;
          pointer-events: none;
        }
        .chat-editor b, .chat-editor strong { font-weight: 700; }
        .chat-editor i, .chat-editor em { font-style: italic; }
        .chat-editor u { text-decoration: underline; }
        .chat-editor s, .chat-editor strike, .chat-editor del { text-decoration: line-through; }
        .chat-editor code {
          background: rgba(0,0,0,0.08);
          padding: 1px 4px;
          border-radius: 4px;
          font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
          font-size: 12px;
        }
        .chat-editor a {
          color: #4f46e5;
          text-decoration: underline;
          cursor: pointer;
        }

        /* Composer card — simple neutral border highlight on focus, no animated color */
        .composer-card.composer-focused {
          border-color: #d4d7e6;
        }

        /* Toolbar icon buttons */
        .toolbar-icon-btn {
          transition: background 0.15s ease, color 0.15s ease, transform 0.15s ease;
        }
        .toolbar-icon-btn:hover {
          background: #ede9fe;
          color: #4f46e5;
          transform: translateY(-1px);
        }
        .toolbar-icon-btn:active {
          transform: translateY(0);
        }

        /* Attach icon micro-interaction */
        .attach-icon-btn {
          transition: transform 0.2s ease, color 0.2s ease, border-color 0.2s ease !important;
        }
        .attach-icon-btn:hover:not(:disabled) {
          transform: rotate(-8deg) scale(1.06);
          color: #4f46e5 !important;
          border-color: #c7d2fe !important;
        }

        /* Send button */
        .send-btn {
          transition: transform 0.18s ease, box-shadow 0.18s ease !important;
        }
        .send-btn:hover:not(:disabled) {
          transform: translateY(-1px) scale(1.04);
          box-shadow: 0 4px 14px rgba(79,70,229,0.4) !important;
        }
        .send-btn:active:not(:disabled) {
          transform: translateY(0) scale(0.97);
        }


        /* Disabled state for send & save buttons */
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

// ── Styles ─────────────────────────────────────────────────────────────────────
const styles = {
  root: {
    display: "flex",
    flex: 1,
    height: "100%", // ← just fill whatever ChatHome gives it
    background: "#ffffff",
    borderRadius: 12,
    overflow: "hidden",
    border: "1px solid #e8eaf0",
    boxShadow: "0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(79,70,229,0.04)",
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  },

  // ── Sidebar ──
  sidebar: {
    width: 196,
    borderRight: "1px solid #f0f0f6",
    display: "flex",
    flexDirection: "column",
    background: "#f8f8fc",
    flexShrink: 0,
  },
  sidebarHeader: {
    padding: "14px 12px 8px",
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: "0.08em",
    textTransform: "uppercase",
    color: "#6d6f92",
    display: "flex",
    alignItems: "center",
  },
  channelItem: {
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: "6px 10px 6px 12px",
    textAlign: "left",
    fontSize: 13,
    color: "#475569",
    borderRadius: 6,
    margin: "1px 6px",
    transition: "all 0.15s",
    display: "flex",
    alignItems: "center",
    gap: 6,
    position: "relative",
  },
  channelItemActive: {
    background: "linear-gradient(135deg, #ede9fe 0%, #e0e7ff 100%)",
    color: "#4f46e5",
    fontWeight: 600,
  },
  // Small icon "chip" before the channel name — replaces the plain "#" glyph
  // with a proper icon, consistent with the project-row icon in ChatHome.
  channelIconWrap: {
    width: 18,
    height: 18,
    borderRadius: 5,
    background: "#e6e7f5",
    color: "#7c7fc4",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  channelIconWrapActive: {
    background: "#4f46e5",
    color: "#fff",
  },
  channelName: {
    flex: 1,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  channelActiveDot: {
    width: 6,
    height: 6,
    borderRadius: "50%",
    background: "#4f46e5",
    flexShrink: 0,
  },

  // ── Main ──
  main: {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    background: "#fff",
  },

  // ── Header ──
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
  headerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    background: "linear-gradient(135deg, #ede9fe 0%, #e0e7ff 100%)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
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
  headerSub: {
    fontSize: 11,
    color: "#94a3b8",
    lineHeight: "1.3",
    marginTop: 1,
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
  memberCount: {
    display: "flex",
    alignItems: "center",
    fontSize: 11,
    color: "#94a3b8",
    padding: "3px 8px",
    background: "#f8fafc",
    borderRadius: 20,
    border: "1px solid #e2e8f0",
  },

  // ── Message list ──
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

  // ── Messages ──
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
  senderName: {
    fontSize: 11,
    fontWeight: 700,
    color: "#475569",
    marginBottom: 3,
    letterSpacing: "0.01em",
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
  mentionHighlightMine: {
    background: "rgba(255,255,255,0.22)",
    color: "#fff",
    fontWeight: 700,
    borderRadius: 4,
    padding: "0 3px",
    boxDecorationBreak: "clone",
  },
  mentionHighlightOther: {
    background: "rgba(79,70,229,0.12)",
    color: "#4f46e5",
    fontWeight: 700,
    borderRadius: 4,
    padding: "0 3px",
    boxDecorationBreak: "clone",
  },
  timestamp: {
    fontSize: 10,
    color: "#c0c8d8",
    marginTop: 3,
    letterSpacing: "0.01em",
  },

  // ── Inline markdown (rendered in sent message bubbles) ──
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

  // ── Attachments ──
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

  // ── Pending files ──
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

  // ── Typing ──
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

  // ── Composer (toolbar + input bar), pinned at bottom of flex column ──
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

  // ── Formatting toolbar ──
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
  // Shown only while the caret is actually inside that formatting — gives
  // clear "this is currently on" feedback, and disappears again the moment
  // the formatting is toggled off or the caret moves outside it.
  toolbarBtnActive: {
    background: "#ede9fe",
    color: "#4f46e5",
  },
  toolbarDivider: {
    width: 1,
    height: 16,
    background: "#e6e8f2",
    margin: "0 4px",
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
  textareaDisabled: {
    color: "#b6bccb",
    cursor: "not-allowed",
  },
  // Matches the sidebar's accent color in ChatHome.jsx (#4f46e5 — the active
  // channel icon/text color and the base of the active-row gradient), so the
  // send button visually ties back to the same indigo used for "selected /
  // active" states across the chat UI instead of a separate navy tone.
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

  // ── Mention dropdown ──
  mentionDropdown: {
    position: "absolute",
    bottom: "calc(100% + 8px)",
    left: 0,
    right: 0,
    zIndex: 1000,
    background: "#fff",
    borderRadius: 12,
    boxShadow: "0 8px 32px rgba(0,0,0,0.12), 0 2px 8px rgba(0,0,0,0.06)",
    border: "1px solid #ebedf5",
    maxHeight: 224,
    overflowY: "auto",
    padding: "6px",
  },
  mentionItem: {
    display: "flex",
    alignItems: "center",
    width: "100%",
    background: "none",
    border: "none",
    cursor: "pointer",
    padding: "7px 10px",
    fontSize: 13,
    color: "#1e293b",
    textAlign: "left",
    transition: "background 0.1s",
    borderRadius: 8,
  },
  mentionItemActive: {
    background: "linear-gradient(135deg, #ede9fe 0%, #e8eaff 100%)",
    color: "#4f46e5",
  },
  mentionName: {
    flex: 1,
    fontWeight: 500,
  },
  mentionHint: {
    fontSize: 10,
    color: "#a5b4fc",
    fontStyle: "italic",
    flexShrink: 0,
  },
  mentionEmpty: {
    padding: "12px 14px",
    fontSize: 12,
    color: "#94a3b8",
    textAlign: "center",
  },

  // ── "Add link" modal ──
  linkModalHeader: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  linkModalTitle: {
    fontSize: 22,
    fontWeight: 800,
    color: "#0f172a",
  },
  linkModalClose: {
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: 18,
    color: "#0f172a",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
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
  linkModalActions: {
    display: "flex",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 8,
  },
  linkModalCancelBtn: {
    height: 38,
    borderRadius: 9,
    paddingLeft: 18,
    paddingRight: 18,
    fontWeight: 600,
  },
  linkModalSaveBtn: {
    height: 38,
    borderRadius: 9,
    paddingLeft: 20,
    paddingRight: 20,
    fontWeight: 600,
    background: "#1a1a6e",
    borderColor: "#1a1a6e",
  },

  // ── "New messages" pill + divider ──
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

  // ── Date divider ──
  dateDividerWrap: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    margin: "18px 0 14px",
  },
  dateDividerLine: {
    flex: 1,
    height: 1,
    background: "#e6e8f2",
  },
  dateDividerPill: {
    background: "#fff",
    border: "1px solid #e4e1f7",
    color: "#4f46e5",
    fontSize: 12,
    fontWeight: 600,
    padding: "5px 14px",
    borderRadius: 20,
    flexShrink: 0,
    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
  },
};
