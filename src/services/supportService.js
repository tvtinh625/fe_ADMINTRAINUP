import axiosClient from "../config/axios/axiosClient";

/**
 * Gọi REST API tới ChatController của Java Backend (/api/chat)
 */

export const getConversationsApi = async (status = "all") => {
  const res = await axiosClient.get("/chat/conversations", {
    params: { status },
  });
  return res.data?.data || res.data || [];
};

export const getMessagesApi = async (conversationId) => {
  if (!conversationId) return [];
  const res = await axiosClient.get(`/chat/conversations/${conversationId}/messages`);
  return res.data?.data || res.data || [];
};

export const sendMessageApi = async (conversation, adminInfo, text) => {
  const payload = {
    userId: conversation.userId || conversation.id,
    userName: conversation.userName || "Khách hàng",
    userEmail: conversation.userEmail || "",
    userAvatar: conversation.userAvatar || "",
    senderType: "admin",
    text: text,
  };
  const res = await axiosClient.post("/chat/send", payload);
  return res.data?.data || res.data;
};

export const assignConversationApi = async (conversationId, adminInfo) => {
  const payload = {
    adminId: String(adminInfo?.id || "admin_1"),
    adminName: adminInfo?.name || "Chuyên viên Hỗ trợ",
  };
  const res = await axiosClient.post(`/chat/conversations/${conversationId}/assign`, payload);
  return res.data?.data || res.data;
};

export const closeConversationApi = async (conversationId) => {
  const res = await axiosClient.post(`/chat/conversations/${conversationId}/close`);
  return res.data?.data || res.data;
};
