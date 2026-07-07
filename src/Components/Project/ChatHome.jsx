import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import {
  Input,
  Spin,
  Empty,
  Badge,
  Layout,
  Flex,
  Typography,
  List,
  Avatar,
  Modal,
  Button,
  Tooltip,
} from "antd";
import {
  SearchOutlined,
  MessageOutlined,
  UserOutlined,
  CaretRightFilled,
  CommentOutlined,
} from "@ant-design/icons";
import * as signalR from "@microsoft/signalr";
import instance from "../../Axios";
import { BASE_URL } from "../../Axios";
import ProjectChat from "./ProjectChat";
import DirectChat from "./DirectChat";

const { Sider, Content } = Layout;
const { Text, Title } = Typography;

const DM_HUB_URL = `${BASE_URL}/directMessageHub`;
const DM_LIST_POLL_MS = 12000; // backend doesn't push conversation-list updates yet — poll until it does

const UNREAD_STORAGE_KEY = (employeeId) => `chat_unread_${employeeId}`;

const ACTIVE_VIEW_KEY = (employeeId) => `chat_active_view_${employeeId}`;

function loadPersistedActiveView(employeeId) {
  try {
    const raw = localStorage.getItem(ACTIVE_VIEW_KEY(employeeId));
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function savePersistedActiveView(employeeId, view) {
  try {
    let minimal = null;
    if (view?.type === "project") {
      minimal = { type: "project", projectId: view.projectId };
    } else if (view?.type === "dm" && view.conversationId != null) {
      minimal = {
        type: "dm",
        conversationId: view.conversationId,
        otherEmployeeId: view.otherEmployeeId,
      };
    }
    if (!minimal) return;
    localStorage.setItem(ACTIVE_VIEW_KEY(employeeId), JSON.stringify(minimal));
  } catch {
    // storage full/unavailable — silently skip
  }
}

function loadPersistedUnread(employeeId) {
  try {
    const raw = localStorage.getItem(UNREAD_STORAGE_KEY(employeeId));
    if (!raw) return { byProject: {}, byConversation: {} };
    const parsed = JSON.parse(raw);
    return {
      byProject: parsed.byProject || {},
      byConversation: parsed.byConversation || {},
    };
  } catch {
    return { byProject: {}, byConversation: {} };
  }
}

function savePersistedUnread(employeeId, byProject, byConversation) {
  try {
    localStorage.setItem(
      UNREAD_STORAGE_KEY(employeeId),
      JSON.stringify({ byProject, byConversation }),
    );
  } catch {
    // storage full/unavailable — silently skip, in-memory state still works
  }
}

// ── Avatar helpers (shared look with ProjectChat/DirectChat) ──────────────────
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
const avatarColor = (id) =>
  AVATAR_COLORS[Math.abs(Number(id) || 0) % AVATAR_COLORS.length];
const initials = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

// View selection in the right-hand panel: either a project channel or a DM.
// { type: "project", projectId, projectName }
// { type: "dm", conversationId, otherEmployeeId, otherEmployeeName }
function viewKey(view) {
  if (!view) return "none";
  return view.type === "project"
    ? `project_${view.projectId}`
    : `dm_${view.conversationId ?? `new_${view.otherEmployeeId}`}`;
}

export default function ChatHome() {
  const employeeId = parseInt(localStorage.getItem("employeeId") || "0", 10);
  const industryId = parseInt(localStorage.getItem("industryId") || "0", 10);

  const [loading, setLoading] = useState(true);
  const [projects, setProjects] = useState([]); // [{ projectId, projectName, channelId, channelName }]
  const projectsRef = useRef([]);
  useEffect(() => {
    projectsRef.current = projects;
    // Join any channels not yet joined (e.g. loaded after the hub connected)
    const hub = collabHubRef.current;
    if (hub && hub.state === signalR.HubConnectionState.Connected) {
      projects.forEach((p) => {
        if (p.channelId) hub.invoke("JoinChannel", p.channelId).catch(() => {});
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects]);
  const [search, setSearch] = useState("");
  // Unread messages tracked by MESSAGE ID (deduped), not a raw counter — this
  // guarantees the badge can never be inflated by a duplicate hub delivery,
  // and lets us reopen a project at the exact "first unread" message.
  const [unreadMsgIdsByProject, setUnreadMsgIdsByProject] = useState(
    () => loadPersistedUnread(employeeId).byProject,
  );
  const [firstUnreadChannelByProject, setFirstUnreadChannelByProject] =
    useState({});
  // mention counts per channelId — shown as purple badge in sidebar
  const [mentionByChannel, setMentionByChannel] = useState({});

  // ── Direct messages ──────────────────────────────────────────────────────
  const [conversations, setConversations] = useState([]); // my-conversations list
  const conversationsRef = useRef([]);
  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [unreadMsgIdsByConversation, setUnreadMsgIdsByConversation] = useState(
    () => loadPersistedUnread(employeeId).byConversation,
  );

  useEffect(() => {
    if (!employeeId) return;
    savePersistedUnread(
      employeeId,
      unreadMsgIdsByProject,
      unreadMsgIdsByConversation,
    );
  }, [employeeId, unreadMsgIdsByProject, unreadMsgIdsByConversation]);

  // New-message picker
  const [pickerOpen, setPickerOpen] = useState(false);
  const [allEmployees, setAllEmployees] = useState([]);
  const [employeesLoading, setEmployeesLoading] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");

  // ── Collapsible sidebar sections ──────────────────────────────────────────
  const [channelsOpen, setChannelsOpen] = useState(true);
  const [dmOpen, setDmOpen] = useState(true);

  // Unified "what's showing on the right" selection.
  const [activeView, setActiveView] = useState(null);

  // ── Load: chat channels for this employee ──
  useEffect(() => {
    if (!employeeId) return;
    let cancelled = false;

    async function load() {
      setLoading(true);
      try {
        const { data } = await instance.get(
          `/CollaborationChannel/${employeeId}`,
        );
        const channels = Array.isArray(data) ? data : [];

        const chatProjects = channels
          .map((c) => {
            const projectId = Number(c.projectId ?? c.ProjectId);
            if (Number.isNaN(projectId)) return null;
            return {
              projectId,
              channelId: c.channelId ?? c.ChannelId,
              channelName: c.channelName ?? c.ChannelName ?? "",
              projectName:
                c.projectName ??
                c.ProjectName ??
                c.channelName ??
                c.ChannelName ??
                `Project ${projectId}`,
              // mentionCount is now returned directly by the channel endpoint
              mentionCount: c.mentionCount ?? c.MentionCount ?? 0,
            };
          })
          .filter(Boolean);

        if (cancelled) return;
        setProjects(chatProjects);

        // Build mention counts map from the channel list (no extra API calls needed)
        const counts = {};
        chatProjects.forEach((p) => {
          if (p.channelId && p.mentionCount > 0) {
            counts[p.channelId] = p.mentionCount;
          }
        });

        // Fallback: if the channel list gave us no counts at all, fetch directly
        // from the dedicated endpoint (handles the case where the backend isn't
        // deployed yet with the updated channel query).
        if (Object.keys(counts).length === 0) {
          try {
            const { data: mentionData } = await instance.get(
              `/CollaborationMessage/mention-counts/${employeeId}`,
            );
            const list = Array.isArray(mentionData) ? mentionData : [];
            list.forEach((item) => {
              const cid = item.channelId ?? item.ChannelId;
              const cnt = item.mentionCount ?? item.MentionCount ?? 0;
              if (cid && cnt > 0) counts[cid] = cnt;
            });
          } catch {
            // fallback fetch failed — no mention counts available this load
          }
        }

        if (!cancelled) setMentionByChannel(counts);
        await fetchChannelUnreadCounts(chatProjects);
        // View selection now happens in the dedicated "restore view" effect
        // below, once BOTH projects and conversations (and their unread
        // counts) have finished loading — doing it here raced against the
        // unread-count fetch, which is why the first channel opened with no
        // "New" divider even when messages were actually unread.
      } catch {
        if (!cancelled) {
          setProjects([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [employeeId]);

  // ── Load: my DM conversations, then poll for updates ───────────────────────
  // Backend has no push event for "new conversation" / "new message landed in
  // a conversation you're not currently viewing" yet, so this list is kept
  // fresh by polling. Swap for a SignalR listener once that event exists.
  const fetchConversations = useCallback(() => {
    if (!employeeId) return Promise.resolve();
    return instance
      .get(`/CollaborationDirectConversation/my-conversations/${employeeId}`)
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        setConversations(list);
      })
      .catch(() => setConversations([]));
  }, [employeeId]);

  // ── Fetch per-conversation unread counts (seed for the DM badges) ──────────
  const fetchUnreadCounts = useCallback(() => {
    if (!employeeId) return Promise.resolve();
    return instance
      .get(`/CollaborationDirectMessage/unread-count`, {
        params: { employeeId },
      })
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        const seeded = {};
        list.forEach((item) => {
          const convId = item.conversationId ?? item.ConversationId;
          const count =
            item.unreadCount ??
            item.UnreadCount ??
            item.count ??
            item.Count ??
            0;
          if (convId && count > 0) {
            // Seed placeholder ids so the existing array-length badge logic
            // (unreadMsgIdsByConversation[id].length) keeps working unchanged.
            seeded[convId] = Array.from(
              { length: count },
              (_, i) => `seed_${convId}_${i}`,
            );
          }
        });
        // prev wins on conflicts — anything already tracked live via the
        // DirectMessageHub socket is more current than this REST snapshot.
        setUnreadMsgIdsByConversation((prev) => ({ ...seeded, ...prev }));
      })
      .catch(() => {});
  }, [employeeId]);

  // ── Fetch per-channel unread counts (seed for the blue channel badges) ─────
  const fetchChannelUnreadCounts = useCallback((projectsList) => {
    if (!employeeId) return Promise.resolve();
    return instance
      .get(`/CollaborationMessage/unread-count`, { params: { employeeId } })
      .then(({ data }) => {
        const raw = Array.isArray(data) ? data : (data?.data ?? data);
        const seeded = {};
        const firstUnreadChannel = {};
        const list = projectsList || projectsRef.current;

        if (Array.isArray(raw)) {
          raw.forEach((item) => {
            const channelId = item.channelId ?? item.ChannelId;
            const count = item.unreadCount ?? item.UnreadCount ?? 0;
            const project = list.find((p) => p.channelId === channelId);
            if (project && count > 0) {
              seeded[project.projectId] = Array.from(
                { length: count },
                (_, i) => `seed_${channelId}_${i}`,
              );
              firstUnreadChannel[project.projectId] = channelId;
            }
          });
        }

        setUnreadMsgIdsByProject((prev) => ({ ...seeded, ...prev }));
        setFirstUnreadChannelByProject((prev) => ({
          ...firstUnreadChannel,
          ...prev,
        }));
      })
      .catch(() => {});
  }, [employeeId]);

  // ── PUT: mark a conversation's messages as seen ──────────────────────────
  const markConversationSeen = useCallback(
    (conversationId) => {
      if (!conversationId || !employeeId) return;
      instance
        .put(`/CollaborationDirectMessage/${conversationId}/seen`, null, {
          params: { employeeId },
        })
        .catch(() => {});
    },
    [employeeId],
  );

  useEffect(() => {
    if (!employeeId) return;
    setConversationsLoading(true);
    Promise.all([fetchConversations(), fetchUnreadCounts()]).finally(() =>
      setConversationsLoading(false),
    );

    const timer = setInterval(fetchConversations, DM_LIST_POLL_MS);
    return () => clearInterval(timer);
  }, [employeeId, fetchConversations, fetchUnreadCounts]);

  // ── Real-time mention badge: listen for the custom event fired by
  //    useFirebaseMessaging when a foreground push arrives for a mention.
  //    This updates the sidebar badge count immediately — no refresh needed.
  useEffect(() => {
    function handleNewMention(e) {
      const { channelId } = e.detail ?? {};
      if (!channelId) return;

      setActiveView((prev) => {
        // Find which projectId this channelId belongs to
        const matchingProject = projects.find((p) => p.channelId === channelId);
        const isCurrentlyViewing =
          prev?.type === "project" &&
          matchingProject &&
          matchingProject.projectId === prev.projectId;

        // Only show badge if user is NOT currently looking at this channel
        if (!isCurrentlyViewing) {
          setMentionByChannel((counts) => ({
            ...counts,
            [channelId]: (counts[channelId] || 0) + 1,
          }));
        }
        return prev;
      });
    }

    // ── Server-authoritative mention counts from SignalR MentionCountUpdated ──
    // Fired by ProjectChat whenever the hub pushes a fresh Dictionary<long,int>
    // (channelId → unseen count). This replaces the optimistic +1 from
    // handleNewMention with the exact server count, and also handles decrements
    // (e.g. when mentions are marked seen in another tab/device).
    function handleMentionCountsUpdated(e) {
      const { counts } = e.detail ?? {};
      if (!counts || typeof counts !== "object") return;

      setActiveView((prev) => {
        setMentionByChannel(() => {
          const next = {};
          Object.entries(counts).forEach(([channelIdStr, count]) => {
            const cid = Number(channelIdStr);
            if (!cid || !count) return; // skip 0 counts and invalid ids

            // Suppress badge for the channel the user is actively viewing
            const matchingProject = projects.find((p) => p.channelId === cid);
            const isCurrentlyViewing =
              prev?.type === "project" &&
              matchingProject &&
              matchingProject.projectId === prev.projectId;

            if (!isCurrentlyViewing && count > 0) {
              next[cid] = count;
            }
          });
          return next;
        });
        return prev;
      });
    }

    window.addEventListener("chat:new-mention", handleNewMention);
    window.addEventListener(
      "chat:mention-counts-updated",
      handleMentionCountsUpdated,
    );
    return () => {
      window.removeEventListener("chat:new-mention", handleNewMention);
      window.removeEventListener(
        "chat:mention-counts-updated",
        handleMentionCountsUpdated,
      );
    };
  }, [projects]);

  // ── DirectMessageHub: join the per-user group once for this session, and
  //    track unread DMs in the background regardless of which DM (if any)
  //    is currently open — this is what actually lets the sidebar badge for
  //    a conversation you're NOT looking at light up in real time.
  const dmHubRef = useRef(null);
  useEffect(() => {
    if (!employeeId) return;
    const token =
      localStorage.getItem("token") || localStorage.getItem("authToken");
    const hub = new signalR.HubConnectionBuilder()
      .withUrl(DM_HUB_URL, token ? { accessTokenFactory: () => token } : {})
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    hub.on("ReceiveDirectMessage", (msg) => {
      const senderId = Number(msg.senderEmployeeId ?? msg.SenderEmployeeId);
      if (senderId === employeeId) return;

      const msgConvId = msg.conversationId ?? msg.ConversationId;
      const msgId = msg.messageId ?? msg.MessageId;
      const view = activeViewRef.current;
      const isCurrentlyViewing =
        view?.type === "dm" && view.conversationId === msgConvId;
      if (isCurrentlyViewing) return;

      setUnreadMsgIdsByConversation((prev) => {
        const existing = prev[msgConvId] || [];
        if (existing.some((id) => String(id) === String(msgId))) return prev;
        return { ...prev, [msgConvId]: [...existing, msgId] };
      });

      const known = conversationsRef.current.some(
        (c) => (c.conversationId ?? c.ConversationId) === msgConvId,
      );
      if (!known) fetchConversations();
    });

    hub
      .start()
      .then(() => {
        dmHubRef.current = hub;
        hub.invoke("JoinUser", employeeId).catch(() => {});
      })
      .catch(() => {});
    hub.onreconnected(() => {
      hub.invoke("JoinUser", employeeId).catch(() => {});
    });

    return () => {
      hub.invoke("LeaveUser", employeeId).catch(() => {});
      hub.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [employeeId, fetchConversations]);

  // ── CollaborationHub: background listener across ALL project channels ────
  // Joins every channel group the employee has access to (not just the one
  // currently open in ProjectChat) so project unread badges + mentions stay
  // accurate for channels the user isn't currently looking at. This is the
  // same connection that previously only listened for MentionCountUpdated.
  const collabHubRef = useRef(null);
  const COLLAB_HUB_URL = `${BASE_URL}/collaborationHub`;

  useEffect(() => {
    if (!employeeId) return;
    const token =
      localStorage.getItem("token") || localStorage.getItem("authToken");
    const hub = new signalR.HubConnectionBuilder()
      .withUrl(COLLAB_HUB_URL, token ? { accessTokenFactory: () => token } : {})
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    hub.on("MentionCountUpdated", (countsDict) => {
      if (!countsDict || typeof countsDict !== "object") return;
      window.dispatchEvent(
        new CustomEvent("chat:mention-counts-updated", {
          detail: { counts: countsDict },
        }),
      );
    });

    hub.on("ReceiveMessage", (msg) => {
      const channelId = msg.channelId ?? msg.ChannelId;
      const senderId = Number(msg.employeeId ?? msg.EmployeeId);
      const msgId = msg.messageId ?? msg.MessageId;
      if (!channelId || senderId === employeeId) return;

      const project = projectsRef.current.find(
        (p) => p.channelId === channelId,
      );
      if (!project) return;

      const view = activeViewRef.current;
      const isCurrentlyViewing =
        view?.type === "project" && view.projectId === project.projectId;
      if (isCurrentlyViewing) return;

      setUnreadMsgIdsByProject((prev) => {
        const existing = prev[project.projectId] || [];
        if (existing.some((id) => String(id) === String(msgId))) return prev;
        return { ...prev, [project.projectId]: [...existing, msgId] };
      });
      setFirstUnreadChannelByProject((prev) =>
        prev[project.projectId]
          ? prev
          : { ...prev, [project.projectId]: channelId },
      );
    });

    function joinAllChannels() {
      hub.invoke("JoinEmployee", employeeId).catch(() => {});
      projectsRef.current.forEach((p) => {
        if (p.channelId) hub.invoke("JoinChannel", p.channelId).catch(() => {});
      });
    }

    hub
      .start()
      .then(() => {
        collabHubRef.current = hub;
        joinAllChannels();
      })
      .catch(() => {});
    hub.onreconnected(joinAllChannels);

    return () => {
      hub.invoke("LeaveEmployee", employeeId).catch(() => {});
      hub.stop();
    };
  }, [employeeId]);

  // ── Employee directory for the "+ New message" picker ─────────────────────
  // GET /CollaborationDirectConversation/employees/{industryId} — confirmed
  // against the backend: returns { EmployeeId, EmployeeName } for active,
  // non-deleted employees in this industry. Duplicate names across different
  // employeeIds are expected (different people, same name) — dedupe by id.
  function loadEmployeesIfNeeded() {
    if (allEmployees.length > 0 || employeesLoading) return;
    if (!industryId) return;
    setEmployeesLoading(true);
    instance
      .get(`/CollaborationDirectConversation/employees/${industryId}`)
      .then(({ data }) => {
        const list = Array.isArray(data) ? data : [];
        const seen = new Set();
        const deduped = list.filter((e) => {
          const id = e.employeeId ?? e.EmployeeId;
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });
        setAllEmployees(deduped);
      })
      .catch(() => setAllEmployees([]))
      .finally(() => setEmployeesLoading(false));
  }

  function openPicker() {
    setPickerSearch("");
    setPickerOpen(true);
    loadEmployeesIfNeeded();
  }

  const filteredEmployees = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    const list = allEmployees.filter(
      (e) => Number(e.employeeId ?? e.EmployeeId) !== employeeId,
    );
    if (!q) return list;
    return list.filter((e) =>
      (e.employeeName ?? e.EmployeeName ?? "").toLowerCase().includes(q),
    );
  }, [allEmployees, pickerSearch, employeeId]);

  function handlePickEmployee(emp) {
    const otherId = Number(emp.employeeId ?? emp.EmployeeId);
    const otherName =
      emp.employeeName ?? emp.EmployeeName ?? `Employee ${otherId}`;
    setPickerOpen(false);

    // If a conversation with this person already exists, open it directly
    // instead of letting DirectChat create a duplicate on first send.
    // CollaborationDirectConversationGet is flat: ConversationId, EmployeeId,
    // EmployeeName — EmployeeId here is already resolved server-side to "the
    // other party", so this is a direct match, not a guess.
    const existing = conversations.find(
      (c) => Number(c.employeeId ?? c.EmployeeId) === otherId,
    );
    if (existing) {
      const convId = existing.conversationId ?? existing.ConversationId;
      setActiveView({
        type: "dm",
        conversationId: convId,
        otherEmployeeId: otherId,
        otherEmployeeName: otherName,
      });
      setUnreadMsgIdsByConversation((prev) => {
        // ← add this block
        const next = { ...prev };
        delete next[convId];
        return next;
      });
      markConversationSeen(convId); // ← add this
      return;
    }

    // No existing conversation — open a fresh DM view with no conversationId
    // yet; DirectChat creates the conversation on first send.
    setActiveView({
      type: "dm",
      conversationId: null,
      otherEmployeeId: otherId,
      otherEmployeeName: otherName,
    });
  }

  function handleSelectConversation(conv) {
    const convId = conv.conversationId ?? conv.ConversationId;
    const otherId = Number(conv.employeeId ?? conv.EmployeeId);
    const otherName =
      conv.employeeName ?? conv.EmployeeName ?? `Employee ${otherId}`;
    const unreadIds = unreadMsgIdsByConversation[convId] || [];
    setActiveView({
      type: "dm",
      conversationId: convId,
      otherEmployeeId: otherId,
      otherEmployeeName: otherName,
      initialUnreadCount: unreadIds.length,
      initialFirstUnreadId: unreadIds[0] || null,
    });
    setUnreadMsgIdsByConversation((prev) => {
      const next = { ...prev };
      delete next[convId];
      return next;
    });
    markConversationSeen(convId); // ← add this
  }

  function handleSelectProject(project) {
    const unreadIds = unreadMsgIdsByProject[project.projectId] || [];
    const priorUnreadChannelId =
      firstUnreadChannelByProject[project.projectId] || null;
    setActiveView({
      type: "project",
      projectId: project.projectId,
      projectName: project.projectName,
      initialUnreadCount: unreadIds.length,
      initialFirstUnreadId: unreadIds[0] || null,
      // A project can have multiple channels — open the one the unread
      // message actually landed in, not just whichever loads first.
      initialUnreadChannelId: priorUnreadChannelId,
    });
    setUnreadMsgIdsByProject((prev) => {
      const next = { ...prev };
      delete next[project.projectId];
      return next;
    });
    setFirstUnreadChannelByProject((prev) => {
      const next = { ...prev };
      delete next[project.projectId];
      return next;
    });

    // Clear mention badge and notify backend that mentions were seen
    if (project.channelId && mentionByChannel[project.channelId]) {
      setMentionByChannel((prev) => {
        const next = { ...prev };
        delete next[project.channelId];
        return next;
      });
      instance
        .put(
          `/CollaborationMessage/${project.channelId}/mention-seen?employeeId=${employeeId}`,
        )
        .catch(() => {});
    }
  }

  // ── Restore last-viewed channel/DM once BOTH projects and conversations
  // (with their unread counts) have finished loading. Fixes: navigating
  // away and back always reset to the first project instead of remembering
  // what was open, and the first channel never got a "New" divider because
  // it was selected before the unread-count API call had resolved.
  const viewRestoredRef = useRef(false);
  useEffect(() => {
    if (viewRestoredRef.current) return;
    if (loading || conversationsLoading) return;
    viewRestoredRef.current = true;

    const persisted = loadPersistedActiveView(employeeId);

    if (persisted?.type === "project") {
      const match = projects.find((p) => p.projectId === persisted.projectId);
      if (match) {
        handleSelectProject(match);
        return;
      }
    } else if (persisted?.type === "dm") {
      const match = conversations.find(
        (c) => (c.conversationId ?? c.ConversationId) === persisted.conversationId,
      );
      if (match) {
        handleSelectConversation(match);
        return;
      }
    }

    if (projects[0]) {
      handleSelectProject(projects[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, conversationsLoading, projects, conversations]);

  // ── Persist whichever channel/DM is currently open, so it can be restored
  // above the next time this page mounts.
  useEffect(() => {
    if (!employeeId || !activeView) return;
    savePersistedActiveView(employeeId, activeView);
  }, [employeeId, activeView]);

  // ── Stable unread-count callbacks (avoid effect re-fire loops — see note
  //    in the original ProjectChat wiring below) ──────────────────────────────
  const activeViewRef = useRef(null);
  useEffect(() => {
    activeViewRef.current = activeView;
  }, [activeView]);

  const handleProjectMessageCountChange = useCallback((count) => {
    const view = activeViewRef.current;
    if (!view || view.type !== "project") return;
    // ProjectChat only calls this with 0 (it's always rendered isActive here);
    // this just guarantees the badge is cleared, mirroring handleSelectProject.
    if (count === 0) {
      setUnreadMsgIdsByProject((prev) => {
        const next = { ...prev };
        delete next[view.projectId];
        return next;
      });
    }
  }, []);

  const handleDmMessageCountChange = useCallback((count) => {
    const view = activeViewRef.current;
    if (!view || view.type !== "dm") return;
    // Key unread by conversationId once known; while a brand-new DM has no
    // conversationId yet, there's nothing in the list to badge anyway.
    if (view.conversationId == null) return;
    if (count === 0) {
      setUnreadMsgIdsByConversation((prev) => {
        const next = { ...prev };
        delete next[view.conversationId];
        return next;
      });
    }
  }, []);

  // When a brand-new DM gets its conversationId assigned (first message
  // sent), refresh the conversations list so it shows up in the sidebar.
  function handleConversationCreated(newConversationId) {
    setActiveView((prev) =>
      prev && prev.type === "dm" && prev.conversationId == null
        ? { ...prev, conversationId: newConversationId }
        : prev,
    );
    fetchConversations();
  }

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => p.projectName.toLowerCase().includes(q));
  }, [projects, search]);

  const filteredConversations = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) =>
      (c.employeeName ?? c.EmployeeName ?? "").toLowerCase().includes(q),
    );
  }, [conversations, search]);

  if (!employeeId) {
    return (
      <Flex align="center" justify="center" style={{ height: "60vh" }}>
        <Empty description="Employee session not found." />
      </Flex>
    );
  }

  const noResultsAtAll =
    filteredProjects.length === 0 && filteredConversations.length === 0;

  return (
    <Layout
      style={{
        height: "calc(100vh - 140px)",
        background: "#fff",
        borderRadius: 12,
        overflow: "hidden",
        border: "1px solid #e8eaf0",
        boxShadow:
          "0 1px 4px rgba(0,0,0,0.06), 0 4px 16px rgba(79,70,229,0.04)",
      }}
    >
      {/* ── Left: channel + DM list (Slack-style) ──
          Background forced explicitly here (not just declared once) because
          this Sider was rendering with a dark navy background from a parent
          theme/CSS in production, while text colors below assume the light
          #f8f8fc background — that mismatch is what made channel/DM row text
          nearly unreadable except on hover/active states. className gives a
          CSS rule with higher specificity than inherited ant-design defaults,
          and the inline style is a second guarantee. */}
      <Sider
        width={260}
        theme="light"
        className="chat-home-sider"
        style={{
          background: "#f8f8fc",
          borderRight: "1px solid #f0f0f6",
        }}
      >
        <style>{`
          .chat-home-sider,
          .chat-home-sider .ant-layout-sider-children {
            background: #f8f8fc !important;
          }
          .chat-home-row:hover {
            background: #eef0fb !important;
          }
          .chat-home-section-header:hover {
            background: #f3f4f6;
          }
        `}</style>
        <Flex vertical style={{ height: "100%" }}>
          <Flex align="center" gap={10} style={{ padding: "16px 14px 10px" }}>
            <MessageOutlined style={{ fontSize: 22, color: "#4f46e5" }} />
            <Title
              level={5}
              style={{
                margin: 0,
                color: "#0f172a",
                fontWeight: 800,
                fontSize: 16,
              }}
            >
              Messages
            </Title>
          </Flex>

          <div style={{ padding: "0 12px 10px" }}>
            <Input
              placeholder="Search a conversation…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              prefix={
                <SearchOutlined style={{ color: "#6b7280", fontSize: 12 }} />
              }
              allowClear
              style={{
                borderRadius: 8,
                background: "#fff",
                border: "1px solid #e6e8f2",
              }}
            />
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "0 6px 10px" }}>
            {loading ? (
              <Flex
                align="center"
                justify="center"
                style={{ padding: "24px 0" }}
              >
                <Spin />
              </Flex>
            ) : (
              <>
                {/* ── Channels section ── */}
                <SectionHeader
                  label="Channels"
                  open={channelsOpen}
                  onToggle={() => setChannelsOpen((v) => !v)}
                />
                {channelsOpen &&
                  (filteredProjects.length === 0 ? (
                    <EmptySection
                      text={
                        projects.length === 0
                          ? "No project chats available"
                          : "No projects match your search"
                      }
                    />
                  ) : (
                    <List
                      itemLayout="horizontal"
                      dataSource={filteredProjects}
                      split={false}
                      renderItem={(p) => {
                        const active =
                          activeView?.type === "project" &&
                          activeView.projectId === p.projectId;
                        const unread = (
                          unreadMsgIdsByProject[p.projectId] || []
                        ).length;
                        const mentionCount = !active
                          ? mentionByChannel[p.channelId] || 0
                          : 0;
                        const hasMention = mentionCount > 0;
                        // Bold whenever ANYTHING is unread (mention or normal),
                        // but only show a number badge for mentions.
                        const isBold = !active && (unread > 0 || hasMention);
                        return (
                          <List.Item
                            key={p.projectId}
                            onClick={() => handleSelectProject(p)}
                            className="chat-home-row"
                            style={rowStyle(active)}
                          >
                            <div
                              style={{
                                width: 26,
                                height: 26,
                                borderRadius: 7,
                                background: active
                                  ? "linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)"
                                  : avatarColor(p.projectId),
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                                marginRight: 4,
                              }}
                            >
                              <CommentOutlined
                                style={{ color: "#fff", fontSize: 13 }}
                              />
                            </div>
                            <Text
                              ellipsis
                              style={{
                                flex: 1,
                                fontSize: 14,
                                color: active
                                  ? "#312e81"
                                  : isBold
                                    ? "#0f172a"
                                    : "#475569",
                                fontWeight: active ? 600 : isBold ? 700 : 500,
                              }}
                            >
                              {p.projectName}
                            </Text>
                            {hasMention && (
                              <Badge
                                count={mentionCount}
                                style={{
                                  backgroundColor: "#4f46e5",
                                  flexShrink: 0,
                                }}
                              />
                            )}
                          </List.Item>
                        );
                      }}
                    />
                  ))}

                {/* ── Direct Messages section ── */}
                <SectionHeader
                  label="Direct Messages"
                  open={dmOpen}
                  onToggle={() => setDmOpen((v) => !v)}
                  action={
                    <Tooltip title="Search people">
                      <Button
                        type="text"
                        size="small"
                        icon={<SearchOutlined style={{ fontSize: 12 }} />}
                        onClick={(e) => {
                          e.stopPropagation();
                          openPicker();
                        }}
                        style={{
                          width: 22,
                          height: 22,
                          minWidth: 22,
                          padding: 0,
                        }}
                      />
                    </Tooltip>
                  }
                />
                {dmOpen &&
                  (conversationsLoading ? (
                    <Flex
                      align="center"
                      justify="center"
                      style={{ padding: "12px 0" }}
                    >
                      <Spin size="small" />
                    </Flex>
                  ) : filteredConversations.length === 0 ? (
                    <EmptySection
                      text={
                        conversations.length === 0
                          ? "No conversations yet"
                          : "No people match your search"
                      }
                    />
                  ) : (
                    <List
                      itemLayout="horizontal"
                      dataSource={filteredConversations}
                      split={false}
                      renderItem={(c) => {
                        const convId = c.conversationId ?? c.ConversationId;
                        const otherId = Number(c.employeeId ?? c.EmployeeId);
                        const otherName =
                          c.employeeName ??
                          c.EmployeeName ??
                          `Employee ${otherId}`;
                        const active =
                          activeView?.type === "dm" &&
                          activeView.conversationId === convId;
                        const unread = (
                          unreadMsgIdsByConversation[convId] || []
                        ).length;
                        const hasUnread = !active && unread > 0;
                        return (
                          <List.Item
                            key={convId}
                            onClick={() => handleSelectConversation(c)}
                            className="chat-home-row"
                            style={rowStyle(active)}
                          >
                            <Avatar
                              size={26}
                              style={{
                                background: avatarColor(otherId),
                                flexShrink: 0,
                                fontSize: 10,
                                fontWeight: 700,
                                marginRight: 4,
                              }}
                            >
                              {initials(otherName)}
                            </Avatar>
                            <Text
                              ellipsis
                              style={{
                                flex: 1,
                                fontSize: 14,
                                color: active
                                  ? "#312e81"
                                  : hasUnread
                                    ? "#0f172a"
                                    : "#475569",
                                fontWeight: active
                                  ? 600
                                  : hasUnread
                                    ? 700
                                    : 500,
                              }}
                            >
                              {otherName}
                            </Text>
                            {hasUnread && (
                              <Badge
                                count={unread}
                                style={{
                                  backgroundColor: "#4f46e5",
                                  flexShrink: 0,
                                }}
                              />
                            )}
                          </List.Item>
                        );
                      }}
                    />
                  ))}

                {noResultsAtAll && search.trim() && (
                  <EmptySection text="No matches found" />
                )}
              </>
            )}
          </div>
        </Flex>
      </Sider>

      {/* ── Right: chat panel ── */}
      <Content
        style={{
          display: "flex",
          flexDirection: "column",
          minWidth: 0,
          background: "#fff",
        }}
      >
        {activeView?.type === "project" ? (
          <ProjectChat
            key={viewKey(activeView)}
            projectId={activeView.projectId}
            projectName={activeView.projectName}
            isActive
            initialUnreadCount={activeView.initialUnreadCount ?? 0}
            initialFirstUnreadId={activeView.initialFirstUnreadId ?? null}
            initialUnreadChannelId={activeView.initialUnreadChannelId ?? null}
            onMessageCountChange={handleProjectMessageCountChange}
          />
        ) : activeView?.type === "dm" ? (
          <DirectChat
            key={viewKey(activeView)}
            conversationId={activeView.conversationId}
            otherEmployeeId={activeView.otherEmployeeId}
            otherEmployeeName={activeView.otherEmployeeName}
            isActive
            initialUnreadCount={activeView.initialUnreadCount ?? 0}
            initialFirstUnreadId={activeView.initialFirstUnreadId ?? null}
            onMessageCountChange={handleDmMessageCountChange}
            onConversationCreated={handleConversationCreated}
          />
        ) : (
          !loading && (
            <Flex
              vertical
              align="center"
              justify="center"
              flex={1}
              style={{ padding: "40px 20px", textAlign: "center" }}
            >
              <Flex
                align="center"
                justify="center"
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  background:
                    "linear-gradient(135deg, #ede9fe 0%, #e0e7ff 100%)",
                  marginBottom: 14,
                }}
              >
                <MessageOutlined style={{ fontSize: 28, color: "#c7d2fe" }} />
              </Flex>
              <Title level={5} style={{ margin: "0 0 6px" }}>
                No conversation selected
              </Title>
              <Text
                type="secondary"
                style={{ maxWidth: 220, lineHeight: "1.5" }}
              >
                Pick a project or person on the left to view its chat.
              </Text>
            </Flex>
          )
        )}
      </Content>

      {/* ── New message picker ── */}
      <Modal
        open={pickerOpen}
        onCancel={() => setPickerOpen(false)}
        title="New message"
        footer={null}
        width={420}
        destroyOnClose
      >
        <Input
          autoFocus
          placeholder="Search people…"
          value={pickerSearch}
          onChange={(e) => setPickerSearch(e.target.value)}
          prefix={<SearchOutlined style={{ color: "#8a93a8", fontSize: 12 }} />}
          allowClear
          style={{ marginBottom: 12 }}
        />
        <div style={{ maxHeight: 360, overflowY: "auto" }}>
          {employeesLoading ? (
            <Flex align="center" justify="center" style={{ padding: 24 }}>
              <Spin />
            </Flex>
          ) : filteredEmployees.length === 0 ? (
            <Empty
              description="No people found"
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
          ) : (
            <List
              itemLayout="horizontal"
              dataSource={filteredEmployees}
              split={false}
              renderItem={(e) => {
                const id = Number(e.employeeId ?? e.EmployeeId);
                const name =
                  e.employeeName ?? e.EmployeeName ?? `Employee ${id}`;
                return (
                  <List.Item
                    key={id}
                    onClick={() => handlePickEmployee(e)}
                    style={{
                      cursor: "pointer",
                      padding: "8px 10px",
                      borderRadius: 8,
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <Avatar
                      size={30}
                      style={{
                        background: avatarColor(id),
                        flexShrink: 0,
                        fontSize: 11,
                        fontWeight: 700,
                      }}
                      icon={!name ? <UserOutlined /> : undefined}
                    >
                      {initials(name)}
                    </Avatar>
                    <Text style={{ fontSize: 14, fontWeight: 500 }}>
                      {name}
                    </Text>
                  </List.Item>
                );
              }}
            />
          )}
        </div>
      </Modal>
    </Layout>
  );
}

// ── Small shared bits ─────────────────────────────────────────────────────────
function SectionHeader({ label, open, onToggle, action }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "12px 10px 6px",
      }}
    >
      <div
        className="chat-home-section-header"
        onClick={onToggle}
        style={{
          display: "flex",
          alignItems: "center",
          gap: 6,
          cursor: "pointer",
          userSelect: "none",
          borderRadius: 6,
          padding: "2px 6px",
          transition: "background .15s ease",
        }}
      >
        <CaretRightFilled
          style={{
            fontSize: 9,
            color: "#7d7d86",
            transform: open ? "rotate(90deg)" : "rotate(0deg)",
            transition: "transform .18s ease",
            flexShrink: 0,
          }}
        />
        <Text
          style={{
            fontSize: 11,
            fontWeight: 700,
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "#64748b",
          }}
        >
          {label}
        </Text>
      </div>
      {action}
    </div>
  );
}

function EmptySection({ text }) {
  return (
    <Flex
      vertical
      align="center"
      justify="center"
      style={{ textAlign: "center", padding: "16px 16px" }}
    >
      <Text style={{ fontSize: 12, color: "#94a3b8" }}>{text}</Text>
    </Flex>
  );
}

function rowStyle(active) {
  return {
    cursor: "pointer",
    padding: "8px 10px",
    minHeight: 40,
    margin: "2px 0",
    borderRadius: 6,
    background: active
      ? "linear-gradient(135deg, #ede9fe 0%, #e0e7ff 100%)"
      : "transparent",
    border: "none",
    display: "flex",
    alignItems: "center",
    gap: 8,
    transition: "background 0.15s ease",
  };
}
