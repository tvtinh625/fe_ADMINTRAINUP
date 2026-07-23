import React, { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import {
  listenConversations,
  listenMessages,
  sendMessage,
  assignConversation,
  closeConversation,
  clearUnreadAdmin,
} from "../../services/chatService";
import {
  MessageSquare,
  Search,
  Send,
  Image as ImageIcon,
  UserCheck,
  Headphones,
  XCircle,
} from "lucide-react";
import "../../styles/pages/home/ChatManagement.scss";

// Status -> visual "zone" mapping (borrowed from training-load language:
// warm-up / active / cooldown) so color always carries the same meaning
// wherever it shows up — sidebar rail, avatar ring, pill, pulse dot.
const ZONE_BY_STATUS = {
  pending: "warmup",
  active: "active",
  closed: "cooldown",
};

const STATUS_LABEL = {
  pending: "Chờ xử lý",
  active: "Đang tư vấn",
  closed: "Đã xong",
};

export default function ChatManagement() {
  const adminUser = useSelector((state) => state.auth?.user);

  const [conversations, setConversations] = useState([]);
  const [activeTab, setActiveTab] = useState("all"); // 'pending' | 'active' | 'closed' | 'all'
  const [selectedConv, setSelectedConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [showImageInput, setShowImageInput] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const messagesEndRef = useRef(null);

  const adminInfo = {
    id: adminUser?.id || adminUser?.userId || "admin_1",
    name: adminUser?.fullName || adminUser?.username || "Chuyên viên tư vấn",
    avatar: adminUser?.avatarUrl || adminUser?.avatar || "",
  };

  // 1. Listen to Conversations list real-time
  useEffect(() => {
    const unsubscribe = listenConversations(activeTab, (data) => {
      setConversations(data);
      // If currently selected conversation updated, update its local object
      if (selectedConv) {
        const updated = data.find((c) => c.id === selectedConv.id);
        if (updated) setSelectedConv(updated);
      }
    });

    return () => unsubscribe();
  }, [activeTab]);

  // 2. Listen to Messages for selected conversation
  useEffect(() => {
    if (!selectedConv?.id) {
      setMessages([]);
      return;
    }

    // Clear unread count for admin
    clearUnreadAdmin(selectedConv.id);

    const unsubscribe = listenMessages(selectedConv.id, (msgs) => {
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [selectedConv?.id]);

  // Scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Canned replies
  const cannedReplies = [
    "Xin chào! TrainUp có thể hỗ trợ gì cho bạn hôm nay?",
    "Sản phẩm này hiện đang có sẵn hàng và hỗ trợ giao nhanh ạ!",
    "Bạn vui lòng cung cấp thêm thông tin chi tiết để hỗ trợ tốt hơn nhé.",
    "Cảm ơn bạn đã liên hệ TrainUp. Chúc bạn một ngày vui vẻ!",
  ];

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!inputText.trim() && !imageUrl) return;

    await sendMessage(selectedConv.id, adminInfo, inputText.trim(), imageUrl);
    setInputText("");
    setImageUrl("");
    setShowImageInput(false);
  };

  const handleAssign = async () => {
    if (!selectedConv?.id) return;
    await assignConversation(selectedConv.id, adminInfo);
  };

  const handleClose = async () => {
    if (!selectedConv?.id) return;
    await closeConversation(selectedConv.id);
  };

  // Filter conversations search
  const filteredConversations = conversations.filter((c) => {
    const term = searchTerm.toLowerCase();
    return (
      c.userName?.toLowerCase().includes(term) ||
      c.userEmail?.toLowerCase().includes(term) ||
      c.id?.toLowerCase().includes(term)
    );
  });

  const getPendingCount = () => conversations.filter((c) => c.status === "pending").length;
  const getActiveCount = () => conversations.filter((c) => c.status === "active").length;

  const formatTime = (timestamp) => {
    if (!timestamp) return "";
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const zoneOf = (status) => ZONE_BY_STATUS[status] || "cooldown";

  return (
    <div className="chat-management-container">
      {/* Left Sidebar */}
      <div className="conversations-sidebar">
        <div className="sidebar-header">
          <h3 className="title">
            <span className="title-icon">
              <Headphones size={18} />
            </span>
            Tư vấn trực tuyến
          </h3>

          <div className="filter-tabs">
            <button
              className={`tab-btn ${activeTab === "all" ? "active" : ""}`}
              onClick={() => setActiveTab("all")}
            >
              Tất cả
            </button>
            <button
              className={`tab-btn ${activeTab === "pending" ? "active" : ""}`}
              onClick={() => setActiveTab("pending")}
            >
              Chờ xử lý {getPendingCount() > 0 && <span className="badge">{getPendingCount()}</span>}
            </button>
            <button
              className={`tab-btn ${activeTab === "active" ? "active" : ""}`}
              onClick={() => setActiveTab("active")}
            >
              Đang tư vấn
            </button>
            <button
              className={`tab-btn ${activeTab === "closed" ? "active" : ""}`}
              onClick={() => setActiveTab("closed")}
            >
              Đã xong
            </button>
          </div>

          <div className="search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              placeholder="Tìm kiếm khách hàng..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div className="conversation-list">
          {filteredConversations.length === 0 ? (
            <div className="empty-state">
              <MessageSquare size={26} strokeWidth={1.5} />
              <span>Không tìm thấy cuộc trò chuyện nào.</span>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = selectedConv?.id === conv.id;
              const zone = zoneOf(conv.status);
              const unread = conv.unreadCountAdmin > 0;
              return (
                <div
                  key={conv.id}
                  className={`conversation-item zone-${zone} ${isSelected ? "active" : ""}`}
                  onClick={() => setSelectedConv(conv)}
                >
                  <div className="user-avatar">
                    {conv.userAvatar ? (
                      <img src={conv.userAvatar} alt={conv.userName} />
                    ) : (
                      conv.userName?.[0]?.toUpperCase() || "U"
                    )}
                    {conv.status === "pending" && <span className="pulse-dot" />}
                    {unread && <span className="unread-badge">{conv.unreadCountAdmin}</span>}
                  </div>

                  <div className="item-content">
                    <div className="item-top">
                      <span className="user-name">{conv.userName || "Khách hàng"}</span>
                      <span className="time-str">{formatTime(conv.updatedAt)}</span>
                    </div>

                    <div className="item-bottom">
                      <span className={`last-msg ${unread ? "unread" : ""}`}>
                        {conv.lastMessage || "Đã mở cuộc hội thoại"}
                      </span>

                      <span className={`status-pill zone-${zone}`}>{STATUS_LABEL[conv.status] || "Chờ xử lý"}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Main Chat Panel */}
      <div className="chat-main-panel">
        {!selectedConv ? (
          <div className="no-selected">
            <MessageSquare size={40} strokeWidth={1.5} />
            <span>Chọn một cuộc trò chuyện để bắt đầu tư vấn</span>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="main-header">
              <div className="header-user">
                <div className={`avatar zone-${zoneOf(selectedConv.status)}`}>
                  {selectedConv.userAvatar ? (
                    <img src={selectedConv.userAvatar} alt="" />
                  ) : (
                    selectedConv.userName?.[0]?.toUpperCase() || "U"
                  )}
                </div>
                <div className="info">
                  <div className="name-row">
                    <h4 className="name">{selectedConv.userName || "Khách hàng"}</h4>
                    <span className={`status-pill zone-${zoneOf(selectedConv.status)}`}>
                      {STATUS_LABEL[selectedConv.status] || "Chờ xử lý"}
                    </span>
                  </div>
                  <div className="sub">
                    <span>ID: {selectedConv.id}</span>
                    {selectedConv.assignedAdminName && <span>· Phụ trách: {selectedConv.assignedAdminName}</span>}
                  </div>
                </div>
              </div>

              <div className="header-controls">
                {selectedConv.status !== "active" && selectedConv.status !== "closed" && (
                  <button className="btn-action btn-assign" onClick={handleAssign}>
                    <UserCheck size={16} />
                    Tiếp nhận tư vấn
                  </button>
                )}

                {selectedConv.status !== "closed" && (
                  <button className="btn-action btn-close" onClick={handleClose}>
                    <XCircle size={16} />
                    Kết thúc tư vấn
                  </button>
                )}
              </div>
            </div>

            {/* Messages Stream */}
            <div className="messages-area">
              {messages.map((msg) => {
                const isAdmin = msg.senderType === "admin";
                return (
                  <div key={msg.id} className={`msg-row ${isAdmin ? "admin-msg" : "user-msg"}`}>
                    {!isAdmin && <span className="sender-tag">{msg.senderName}</span>}

                    <div className="bubble">
                      {msg.productCard && (
                        <div className="product-card-view">
                          {msg.productCard.image && <img src={msg.productCard.image} alt="" />}
                          <div className="details">
                            <span className="p-title">{msg.productCard.name}</span>
                            <span className="p-price">
                              {typeof msg.productCard.price === "number"
                                ? msg.productCard.price.toLocaleString("vi-VN") + " ₫"
                                : msg.productCard.price}
                            </span>
                          </div>
                        </div>
                      )}

                      {msg.imageUrl && (
                        <img
                          src={msg.imageUrl}
                          alt="Đính kèm"
                          className="attached-img"
                          onClick={() => window.open(msg.imageUrl, "_blank")}
                        />
                      )}

                      {msg.text && <div className="msg-text">{msg.text}</div>}
                    </div>

                    <span className="meta">{formatTime(msg.createdAt)}</span>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Canned Replies Bar */}
            <div className="canned-replies-bar">
              <span className="label">Trả lời nhanh</span>
              {cannedReplies.map((reply, idx) => (
                <button key={idx} className="reply-chip" onClick={() => setInputText(reply)}>
                  {reply}
                </button>
              ))}
            </div>

            {/* Input Panel */}
            <div className="input-panel">
              {showImageInput && (
                <div className="image-url-row">
                  <input
                    type="text"
                    placeholder="Dán đường dẫn ảnh (URL)..."
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                  />
                  <button type="button" onClick={() => setShowImageInput(false)}>
                    Hủy
                  </button>
                </div>
              )}

              <form className="main-input-row" onSubmit={handleSend}>
                <button
                  type="button"
                  className="icon-btn"
                  title="Chèn đường dẫn ảnh"
                  onClick={() => setShowImageInput(!showImageInput)}
                >
                  <ImageIcon size={18} />
                </button>

                <input
                  type="text"
                  placeholder="Nhập nội dung phản hồi khách hàng..."
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                />

                <button type="submit" className="send-btn" disabled={!inputText.trim() && !imageUrl}>
                  <Send size={16} />
                  Gửi
                </button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  );
}