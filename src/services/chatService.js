import {
  collection,
  doc,
  query,
  where,
  orderBy,
  onSnapshot,
  addDoc,
  updateDoc,
  serverTimestamp,
  increment,
} from "firebase/firestore";
import { db } from "../config/firebase/firebaseConfig";

export const listenConversations = (statusFilter = "all", callback) => {
  const convRef = collection(db, "conversations");
  let q;

  if (statusFilter && statusFilter !== "all") {
    q = query(convRef, where("status", "==", statusFilter), orderBy("updatedAt", "desc"));
  } else {
    q = query(convRef, orderBy("updatedAt", "desc"));
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      callback(list);
    },
    (error) => {
      console.error("Lỗi khi lắng nghe danh sách cuộc trò chuyện:", error);
    }
  );
};

export const listenMessages = (conversationId, callback) => {
  if (!conversationId) return () => {};

  const messagesRef = collection(db, "conversations", conversationId, "messages");
  const q = query(messagesRef, orderBy("createdAt", "asc"));

  return onSnapshot(
    q,
    (snapshot) => {
      const msgs = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data(),
      }));
      callback(msgs);
    },
    (error) => {
      console.error("Lỗi khi lắng nghe tin nhắn:", error);
    }
  );
};

export const sendMessage = async (conversationId, adminInfo, text, imageUrl = null, productCard = null) => {
  if (!conversationId) return;

  const messagesRef = collection(db, "conversations", conversationId, "messages");
  const msgPayload = {
    senderId: String(adminInfo?.id || "admin_1"),
    senderType: "admin",
    senderName: adminInfo?.name || "Chuyên viên tư vấn",
    senderAvatar: adminInfo?.avatar || "",
    text: text || "",
    createdAt: serverTimestamp(),
  };

  if (imageUrl) msgPayload.imageUrl = imageUrl;
  if (productCard) msgPayload.productCard = productCard;

  await addDoc(messagesRef, msgPayload);

  const convRef = doc(db, "conversations", conversationId);
  await updateDoc(convRef, {
    lastMessage: text || (imageUrl ? "[Hình ảnh]" : "[Sản phẩm]"),
    lastSender: "admin",
    updatedAt: serverTimestamp(),
    unreadCountUser: increment(1),
    unreadCountAdmin: 0,
  });
};

export const assignConversation = async (conversationId, adminInfo) => {
  if (!conversationId) return;

  const convRef = doc(db, "conversations", conversationId);
  await updateDoc(convRef, {
    status: "active",
    assignedAdminId: String(adminInfo?.id || "admin_1"),
    assignedAdminName: adminInfo?.name || "Chuyên viên tư vấn",
    updatedAt: serverTimestamp(),
  });
};

export const closeConversation = async (conversationId) => {
  if (!conversationId) return;

  const convRef = doc(db, "conversations", conversationId);
  await updateDoc(convRef, {
    status: "closed",
    updatedAt: serverTimestamp(),
  });
};

export const clearUnreadAdmin = async (conversationId) => {
  if (!conversationId) return;

  const convRef = doc(db, "conversations", conversationId);
  await updateDoc(convRef, {
    unreadCountAdmin: 0,
  });
};
