import React, { useState, useEffect, useRef } from "react";
import { message } from "antd";
import axios from "axios";
import {
  MessageSquare,
  Search,
  Send,
  User,
  Clock,
  CheckCircle,
  AlertCircle,
  XCircle,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import "../../styles/pages/home/AdminSupport.scss";

const envApiUrl = import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || "http://localhost:8080/api";
const cleanApiBase = envApiUrl.endsWith("/api") ? envApiUrl : `${envApiUrl.replace(/\/$/, "")}/api`;
const API_BASE_URL = `${cleanApiBase}/chat`;

export default function AdminSupport() {
  const [conversations, setConversations] = useState([]);
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);

  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // 1. Fetch Conversations List
  const fetchConversations = async () => {
    try {
      const res = await axios.get(`${API_BASE_URL}/conversations`, {
        params: { status: statusFilter },
      });
      if (res.data) {
        setConversations(res.data);
      }
    } catch (err) {
      console.error("[AdminSupport] Error fetching conversations:", err);
    }
  };

  // 2. Fetch Messages for Selected Conversation
  const fetchMessages = async (convId) => {
    if (!convId) return;
    try {
      const res = await axios.get(`${API_BASE_URL}/conversations/${convId}/messages`);
      if (res.data) {
        setMessages(res.data);
      }
    } catch (err) {
      console.error("[AdminSupport] Error fetching messages:", err);
    }
  };

  // Real-time polling every 3 seconds for conversations & messages
  useEffect(() => {
    fetchConversations();
    const interval = setInterval(() => {
      fetchConversations();
      if (selectedConv?.id) {
        fetchMessages(selectedConv.id);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [statusFilter, selectedConv?.id]);

  const handleSelectConv = (conv) => {
    setSelectedConv(conv);
    fetchMessages(conv.id);
  };

  // Admin Sends Message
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
        userId: selectedConv.userId,
        userName: selectedConv.userName,
        userEmail: selectedConv.userEmail,
        userAvatar: selectedConv.userAvatar,
        senderType: "admin",
        text: text,
      };

      const res = await axios.post(`${API_BASE_URL}/send`, payload);
      if (res.data) {
        setInputMessage("");
        fetchMessages(selectedConv.id);
        fetchConversations();
      }
    } catch (err) {
      console.error("[AdminSupport] Error sending message:", err);
      message.error("Không thể gửi tin nhắn!");
    } finally {
      setSending(false);
    }
  };

  // Admin Assigns Conversation
  const handleAssign = async () => {
    if (!selectedConv) return;
    try {
      const res = await axios.post(`${API_BASE_URL}/conversations/${selectedConv.id}/assign`, {
        adminId: "admin_1",
        adminName: "Quản trị viên / Chuyên viên",
      });
      if (res.data) {
        setSelectedConv(res.data);
        fetchConversations();
        message.success("Đã tiếp nhận cuộc tư vấn!");
      }
    } catch (err) {
      message.error("Lỗi khi tiếp nhận!");
    }
  };

  // Admin Closes Conversation
  const handleClose = async () => {
    if (!selectedConv) return;
    try {
      const res = await axios.post(`${API_BASE_URL}/conversations/${selectedConv.id}/close`);
      if (res.data) {
        setSelectedConv(res.data);
        fetchConversations();
        message.info("Đã kết thúc cuộc tư vấn!");
      }
    } catch (err) {
      message.error("Lỗi khi kết thúc!");
    }
  };

  // Filter conversations search
  const filteredConversations = conversations.filter((c) => {
    const matchName = c.userName?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchEmail = c.userEmail?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchName || matchEmail;
  });

  const cannedReplies = [
    "Xin chào! Em có thể hỗ trợ gì cho anh/chị ạ?",
    "Sản phẩm này bên em đang có sẵn hàng và giao trong 24h ạ.",
    "Dạ đơn hàng của anh/chị đang được vận chuyển, mã vận đơn sẽ gửi qua SMS ạ.",
    "Cảm ơn anh/chị đã liên hệ TrainUp. Chúc anh/chị một ngày tốt lành!",
  ];

  return (
    <div className="admin-support-page">
      {/* Page Header */}
      <div className="page-header">
        <div className="title-area">
          <h2><MessageSquare className="icon" /> Quản lý Hỗ trợ & Tư vấn Trực tuyến</h2>
          <p>Hệ thống hỗ trợ và tư vấn thời gian thực giữa Khách hàng và Admin</p>
        </div>
        <button className="refresh-btn" onClick={fetchConversations} title="Làm mới">
          <RefreshCw size={16} /> Làm mới
        </button>
      </div>

      <div className="support-container">
        {/* LEFT COLUMN: Conversations List */}
        <div className="conversations-sidebar">
          {/* Search Bar */}
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              placeholder="Tìm theo tên hoặc email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {/* Status Filter Tabs */}
          <div className="status-tabs">
            <button
              className={statusFilter === "all" ? "active" : ""}
              onClick={() => setStatusFilter("all")}
            >
              Tất cả
            </button>
            <button
              className={statusFilter === "pending" ? "active" : ""}
              onClick={() => setStatusFilter("pending")}
            >
              Chờ xử lý
            </button>
            <button
              className={statusFilter === "active" ? "active" : ""}
              onClick={() => setStatusFilter("active")}
            >
              Đang tư vấn
            </button>
            <button
              className={statusFilter === "closed" ? "active" : ""}
              onClick={() => setStatusFilter("closed")}
            >
              Đã xong
            </button>
          </div>

          {/* Conversations Items */}
          <div className="conversations-list">
            {filteredConversations.length === 0 ? (
              <div className="empty-sidebar">Không tìm thấy cuộc hội thoại nào.</div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = selectedConv?.id === conv.id;
                return (
                  <div
                    key={conv.id}
                    className={`conversation-item ${isSelected ? "selected" : ""}`}
                    onClick={() => handleSelectConv(conv)}
                  >
                    <div className="avatar">
                      {conv.userAvatar ? (
                        <img src={conv.userAvatar} alt={conv.userName} />
                      ) : (
                        <User size={20} />
                      )}
                    </div>
                    <div className="conv-info">
                      <div className="top-row">
                        <span className="user-name">{conv.userName || "Khách hàng"}</span>
                        <span className="time">
                          {conv.updatedAt
                            ? new Date(conv.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                            : ""}
                        </span>
                      </div>
                      <div className="email-text">{conv.userEmail || "Chưa có email"}</div>
                      <div className="last-msg">{conv.lastMessage || "..."}</div>
                    </div>
                    <div className="status-indicator">
                      <span className={`badge ${conv.status || "pending"}`}>
                        {conv.status === "active"
                          ? "Đang xử lý"
                          : conv.status === "closed"
                          ? "Đã xong"
                          : "Chưa xử lý"}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Chat Timeline & Actions */}
        <div className="chat-main-panel">
          {selectedConv ? (
            <>
              {/* Header */}
              <div className="chat-header">
                <div className="user-details">
                  <div className="main-avatar">
                    {selectedConv.userAvatar ? (
                      <img src={selectedConv.userAvatar} alt={selectedConv.userName} />
                    ) : (
                      <User size={24} />
                    )}
                  </div>
                  <div>
                    <h3>{selectedConv.userName || "Khách hàng"}</h3>
                    <p>{selectedConv.userEmail ? `Email: ${selectedConv.userEmail}` : `ID: ${selectedConv.userId}`}</p>
                  </div>
                </div>

                <div className="header-actions">
                  {selectedConv.status !== "active" && selectedConv.status !== "closed" && (
                    <button className="btn-assign" onClick={handleAssign}>
                      <CheckCircle size={16} /> Tiếp nhận tư vấn
                    </button>
                  )}
                  {selectedConv.status !== "closed" && (
                    <button className="btn-close" onClick={handleClose}>
                      <XCircle size={16} /> Kết thúc tư vấn
                    </button>
                  )}
                </div>
              </div>

              {/* Message Timeline */}
              <div className="messages-timeline">
                {messages.map((msg) => {
                  const isAdmin = msg.senderType === "admin";
                  return (
                    <div key={msg.id} className={`message-bubble-row ${isAdmin ? "admin" : "user"}`}>
                      <span className="sender-tag">{msg.senderName || (isAdmin ? "Admin" : "Khách hàng")}</span>
                      <div className="bubble-content">{msg.text}</div>
                      <span className="timestamp">
                        {msg.createdAt
                          ? new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                          : ""}
                      </span>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Canned Replies */}
              <div className="canned-replies-bar">
                <span className="label"><Sparkles size={14} /> Mẫu trả lời nhanh:</span>
                <div className="replies-scroll">
                  {cannedReplies.map((r, idx) => (
                    <button key={idx} onClick={() => handleSendMessage(null, r)}>
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {/* Input Bar */}
              <form className="chat-input-bar" onSubmit={(e) => handleSendMessage(e)}>
                <input
                  type="text"
                  placeholder="Nhập nội dung phản hồi khách hàng..."
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                />
                <button type="submit" className="btn-send" disabled={sending}>
                  <Send size={16} /> Gửi
                </button>
              </form>
            </>
          ) : (
            <div className="empty-main-panel">
              <MessageSquare size={48} className="empty-icon" />
              <h3>Vui lòng chọn một cuộc hội thoại</h3>
              <p>Chọn cuộc hội thoại ở danh sách bên trái để bắt đầu nhắn tin trực tiếp với khách hàng.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
