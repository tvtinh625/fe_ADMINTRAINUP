import React, { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { message } from "antd";
import axios from "axios";
import {
  MessageSquare,
  Search,
  Send,
  User,
  CheckCircle,
  XCircle,
  RefreshCw,
  Sparkles,
  Clock,
  MessageCircle,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Zap,
} from "lucide-react";
import "../../styles/pages/home/AdminSupport.scss";

// URL trỏ trực tiếp tới Java Chat Backend
const CHAT_API_URL = import.meta.env.VITE_CHAT_API_URL || "http://localhost:8080/api/chat";

// Helper đính kèm Token đăng nhập Admin
const getAuthHeaders = () => {
  const token = localStorage.getItem("cms_access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const ZONE_BY_STATUS = {
  pending: "warmup",
  active: "active",
  closed: "cooldown",
};

export default function AdminSupport() {
  const adminUser = useSelector((state) => state.auth?.user);

  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef(null);

  const adminInfo = {
    id: adminUser?.id || adminUser?.userId || "admin_1",
    name: adminUser?.fullName || adminUser?.username || "Chuyên viên tư vấn",
    avatar: adminUser?.avatarUrl || adminUser?.avatar || "",
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 1. Fetch Conversations
  const fetchConversations = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${CHAT_API_URL}/conversations`, {
        params: { status: statusFilter },
        headers: getAuthHeaders(),
      });
      if (res && res.data) {
        const list = Array.isArray(res.data) ? res.data : (res.data.data || []);
        setConversations(list);

        if (selectedConv) {
          const updated = list.find((c) => (c.id || c._id) === (selectedConv.id || selectedConv._id));
          if (updated) setSelectedConv(updated);
        }
      }
    } catch (err) {
      console.error("[AdminSupport] Error fetching conversations:", err);
    } finally {
      setLoading(false);
    }
  };

  // 2. Fetch Messages
  const fetchMessages = async (convId) => {
    if (!convId) return;
    try {
      const res = await axios.get(`${CHAT_API_URL}/conversations/${convId}/messages`, {
        headers: getAuthHeaders(),
      });
      if (res && res.data) {
        const msgList = Array.isArray(res.data) ? res.data : (res.data.data || []);
        setMessages(msgList);
      }
    } catch (err) {
      console.error("[AdminSupport] Error fetching messages:", err);
    }
  };

  // Polling mỗi 3 giây
  useEffect(() => {
    fetchConversations();
    const interval = setInterval(() => {
      fetchConversations();
      if (selectedConv?.id || selectedConv?._id) {
        fetchMessages(selectedConv.id || selectedConv._id);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [statusFilter, selectedConv?.id, selectedConv?._id]);

  const handleSelectConv = (conv) => {
    setSelectedConv(conv);
    fetchMessages(conv.id || conv._id);
  };

  // Admin gửi tin nhắn
  const handleSendMessage = async (e = null, customText = null) => {
    if (e) e.preventDefault();

    if (!selectedConv) {
      message.warning("Vui lòng chọn một cuộc hội thoại!");
      return;
    }

    const text = (customText !== null ? customText : inputMessage).trim();
    if (!text) return;
    if (sending) return;

    setSending(true);
    try {
      const payload = {
        userId: selectedConv.userId || selectedConv.id,
        userName: selectedConv.userName,
        userEmail: selectedConv.userEmail,
        userAvatar: selectedConv.userAvatar,
        senderType: "admin",
        text: text,
      };

      const res = await axios.post(`${CHAT_API_URL}/send`, payload, {
        headers: getAuthHeaders(),
      });

      if (res && res.data) {
        setInputMessage("");
        fetchMessages(selectedConv.id || selectedConv._id);
        fetchConversations();
      }
    } catch (err) {
      console.error("[AdminSupport] Error sending message:", err);
      message.error("Gửi tin nhắn thất bại!");
    } finally {
      setSending(false);
    }
  };

  // Admin tiếp nhận cuộc tư vấn
  const handleAssign = async () => {
    const convId = selectedConv?.id || selectedConv?._id;
    if (!convId) return;
    try {
      const res = await axios.post(`${CHAT_API_URL}/conversations/${convId}/assign`, {
        adminId: adminInfo.id,
        adminName: adminInfo.name,
      }, {
        headers: getAuthHeaders(),
      });
      if (res && res.data) {
        setSelectedConv(res.data.data || res.data);
        fetchConversations();
        message.success("Đã tiếp nhận cuộc tư vấn thành công!");
      }
    } catch (err) {
      message.error("Lỗi khi tiếp nhận cuộc tư vấn!");
    }
  };

  // Admin kết thúc cuộc tư vấn
  const handleClose = async () => {
    const convId = selectedConv?.id || selectedConv?._id;
    if (!convId) return;
    try {
      const res = await axios.post(`${CHAT_API_URL}/conversations/${convId}/close`, {}, {
        headers: getAuthHeaders(),
      });
      if (res && res.data) {
        setSelectedConv(res.data.data || res.data);
        fetchConversations();
        message.info("Đã kết thúc cuộc tư vấn!");
      }
    } catch (err) {
      message.error("Lỗi khi kết thúc cuộc tư vấn!");
    }
  };

  // Filter conversations
  const filteredConversations = conversations.filter((c) => {
    const matchName = c.userName?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchEmail = c.userEmail?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchName || matchEmail;
  });

  // Calculate statistics
  const stats = {
    total: conversations.length,
    pending: conversations.filter((c) => c.status === "pending").length,
    active: conversations.filter((c) => c.status === "active").length,
    closed: conversations.filter((c) => c.status === "closed").length,
  };

  const cannedReplies = [
    "Xin chào! Em có thể hỗ trợ gì cho anh/chị ạ?",
    "Sản phẩm này bên em đang có sẵn hàng và giao trong 24h ạ.",
    "Dạ đơn hàng của anh/chị đang được vận chuyển, mã vận đơn sẽ gửi qua SMS ạ.",
    "Cảm ơn anh/chị đã liên hệ TrainUp. Chúc anh/chị một ngày tốt lành!",
  ];

  const zoneOf = (status) => ZONE_BY_STATUS[status] || "cooldown";

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = new Date(timestamp);
    return isNaN(date.getTime()) ? "" : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="admin-support-page">
      {/* Header Bar */}
      <div className="page-header">
        <div className="title-area">
          <div className="title-icon-wrap">
            <MessageSquare size={18} />
          </div>
          <div className="title-text">
            <h2>Quản lý Hỗ trợ Khách hàng</h2>
            <p>Hệ thống tư vấn trực tuyến thời gian thực</p>
          </div>
        </div>

        <div className="header-actions-right">
          <button className="refresh-btn" onClick={fetchConversations} title="Cập nhật danh sách">
            <RefreshCw size={13} className={loading ? "spin" : ""} /> Đồng bộ
          </button>
        </div>
      </div>

      {/* Stats Summary Dashboard - Act as filter buttons */}
      <div className="stats-summary-grid">
        <div
          className={`stat-card total ${statusFilter === "all" ? "active-filter" : ""}`}
          onClick={() => setStatusFilter("all")}
        >
          <div className="stat-icon blue">
            <MessageCircle size={18} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.total}</span>
            <span className="stat-label">Tất cả hội thoại</span>
          </div>
        </div>

        <div
          className={`stat-card pending ${statusFilter === "pending" ? "active-filter" : ""}`}
          onClick={() => setStatusFilter("pending")}
        >
          <div className="stat-icon amber">
            <AlertCircle size={18} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.pending}</span>
            <span className="stat-label">Chờ tư vấn</span>
          </div>
          {stats.pending > 0 && <span className="pulse-badge">{stats.pending} mới</span>}
        </div>

        <div
          className={`stat-card active ${statusFilter === "active" ? "active-filter" : ""}`}
          onClick={() => setStatusFilter("active")}
        >
          <div className="stat-icon indigo">
            <Zap size={18} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.active}</span>
            <span className="stat-label">Đang phản hồi</span>
          </div>
        </div>

        <div
          className={`stat-card closed ${statusFilter === "closed" ? "active-filter" : ""}`}
          onClick={() => setStatusFilter("closed")}
        >
          <div className="stat-icon green">
            <CheckCircle2 size={18} />
          </div>
          <div className="stat-content">
            <span className="stat-value">{stats.closed}</span>
            <span className="stat-label">Đã hoàn thành</span>
          </div>
        </div>
      </div>

      {/* Main Split Container */}
      <div className="support-container">
        {/* LEFT COLUMN: Sidebar List */}
        <div className="conversations-sidebar">
          {/* Compact Search Box placed right at top of sidebar */}
          <div className="sidebar-search-box">
            <Search size={14} className="search-icon" />
            <input
              type="text"
              placeholder="Tìm theo tên hoặc email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button className="clear-search" onClick={() => setSearchQuery("")}>
                <XCircle size={13} />
              </button>
            )}
          </div>

          {/* Conversations Items List */}
          <div className="conversations-list">
            {filteredConversations.length === 0 ? (
              <div className="empty-sidebar">
                <MessageSquare size={28} strokeWidth={1.5} className="empty-icon" />
                <h4>Không tìm thấy hội thoại</h4>
                <p>Thử tìm kiếm với từ khóa khác.</p>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const convId = conv.id || conv._id;
                const isSelected = (selectedConv?.id || selectedConv?._id) === convId;
                const zone = zoneOf(conv.status);
                return (
                  <div
                    key={convId}
                    className={`conversation-item zone-${zone} ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelectConv(conv)}
                  >
                    <div className="avatar-wrapper">
                      {conv.userAvatar ? (
                        <img src={conv.userAvatar} alt={conv.userName} className="avatar-img" />
                      ) : (
                        <div className="avatar-placeholder">
                          <User size={16} />
                        </div>
                      )}
                      <span className={`status-dot ${conv.status}`} />
                    </div>

                    <div className="conv-info">
                      <div className="top-row">
                        <span className="user-name">{conv.userName || "Khách hàng"}</span>
                        <span className="time">{formatTime(conv.createdAt || conv.updatedAt)}</span>
                      </div>
                      <div className="email-text">{conv.userEmail || "Chưa có email"}</div>
                      <div className="last-msg">{conv.lastMessage || "Chưa có tin nhắn..."}</div>
                    </div>

                    <div className="status-indicator">
                      <span className={`badge zone-${zone}`}>
                        {conv.status === "active"
                          ? "Đang xử lý"
                          : conv.status === "closed"
                          ? "Đã xong"
                          : "Chờ hỗ trợ"}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Chat Timeline & Workspace */}
        <div className="chat-main-panel">
          {selectedConv ? (
            <>
              {/* Header */}
              <div className="chat-header">
                <div className="user-details">
                  <div className={`main-avatar zone-${zoneOf(selectedConv.status)}`}>
                    {selectedConv.userAvatar ? (
                      <img src={selectedConv.userAvatar} alt={selectedConv.userName} />
                    ) : (
                      <User size={20} />
                    )}
                  </div>
                  <div className="text-wrap">
                    <div className="name-status">
                      <h3>{selectedConv.userName || "Khách hàng"}</h3>
                      <span className={`header-badge ${selectedConv.status}`}>
                        {selectedConv.status === "active"
                          ? "• Đang tư vấn"
                          : selectedConv.status === "closed"
                          ? "• Đã kết thúc"
                          : "• Đang chờ hỗ trợ"}
                      </span>
                    </div>
                    <p>{selectedConv.userEmail ? `Email: ${selectedConv.userEmail}` : `ID: ${selectedConv.userId || selectedConv.id}`}</p>
                  </div>
                </div>

                <div className="header-actions">
                  {selectedConv.status !== "active" && selectedConv.status !== "closed" && (
                    <button className="btn-assign" onClick={handleAssign}>
                      <CheckCircle size={15} /> Tiếp nhận ngay
                    </button>
                  )}
                  {selectedConv.status !== "closed" && (
                    <button className="btn-close" onClick={handleClose}>
                      <XCircle size={15} /> Kết thúc phiên
                    </button>
                  )}
                </div>
              </div>

              {/* Message Timeline */}
              <div className="messages-timeline">
                <div className="timeline-notice">
                  <ShieldCheck size={13} />
                  <span>Cuộc trò chuyện bảo mật. Vui lòng giữ lịch sự và tôn trọng khách hàng.</span>
                </div>

                {messages.map((msg, index) => {
                  const isAdmin = msg.senderType === "admin";
                  return (
                    <div key={msg.id || msg._id || index} className={`message-bubble-row ${isAdmin ? "admin" : "user"}`}>
                      <div className="sender-meta">
                        <span className="sender-tag">{msg.senderName || (isAdmin ? "Tư vấn viên (Admin)" : selectedConv.userName || "Khách hàng")}</span>
                      </div>

                      <div className="bubble-content">
                        {msg.text}
                      </div>

                      <div className="bubble-footer">
                        <Clock size={10} />
                        <span className="timestamp">{formatTime(msg.createdAt)}</span>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Canned Quick Replies */}
              <div className="canned-replies-bar">
                <span className="label">
                  <Sparkles size={13} className="sparkle-icon" /> Trả lời nhanh:
                </span>
                <div className="replies-scroll">
                  {cannedReplies.map((r, idx) => (
                    <button key={idx} onClick={() => handleSendMessage(null, r)} title="Bấm để gửi ngay">
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Area */}
              <form className="chat-input-bar" onSubmit={(e) => handleSendMessage(e)}>
                <div className="input-wrapper">
                  <input
                    type="text"
                    placeholder="Nhập nội dung phản hồi khách hàng..."
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn-send" disabled={sending || !inputMessage.trim()}>
                  {sending ? (
                    <RefreshCw size={14} className="spin" />
                  ) : (
                    <>
                      <Send size={14} /> Gửi tin nhắn
                    </>
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="empty-main-panel">
              <div className="empty-icon-box">
                <MessageSquare size={42} strokeWidth={1.5} />
              </div>
              <h3>Chưa chọn cuộc hội thoại nào</h3>
              <p>Chọn một khách hàng ở danh sách bên trái để xem lịch sử trò chuyện và bắt đầu tư vấn trực tiếp.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
