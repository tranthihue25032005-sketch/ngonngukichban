import React, { useEffect, useState, useRef } from "react";
import { Layout, Avatar, Input, Button, Spin, Tag, Tabs } from "antd";
import { UserOutlined, SendOutlined, MessageOutlined, PoweroffOutlined, PictureOutlined, DeleteOutlined } from "@ant-design/icons";
import { Modal, message } from "antd";
import axiosClient from "../../api/axiosClient";
import io, { Socket } from "socket.io-client";
import { useAuth } from "../../contexts/AuthContext";
import { useLanguage, tl } from "../../contexts/LanguageContext";

const { Sider, Content } = Layout;

interface Conversation {
  id: number;
  sessionId: string;
  status: "ACTIVE" | "CLOSED";
  customerName: string;
  updatedAt: string;
}

interface Message {
  id: number;
  senderRole: "user" | "admin" | "model";
  content: string;
  createdAt: string;
}

interface ConversationLog {
  id: number;
  actionTitle: string;
  note: string;
  performedBy: string;
  createdAt: string;
}

const ChatSupportPage: React.FC = () => {
  const { t, lang } = useLanguage();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedSession, setSelectedSession] = useState<string | null>(null);
  const [selectedCustomerName, setSelectedCustomerName] = useState<string>("");
  const selectedSessionRef = useRef<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [logs, setLogs] = useState<ConversationLog[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isEnded, setIsEnded] = useState(false);
  const [socket, setSocket] = useState<Socket | null>(null);
  
  const { user } = useAuth();
  const getPerformedBy = () => {
    const role = (user?.role || "").toLowerCase();
    const name = user?.fullName || user?.full_name || "";
    if (role === "receptionist") return `Lễ tân (${name || "Receptionist"})`;
    if (role === "admin") return `Quản trị viên (${name || "System Admin"})`;
    return "Quản trị viên/Lễ tân";
  };

  // Sync ref với state
  const setSelectedSessionWithRef = (sid: string | null) => {
    selectedSessionRef.current = sid;
    setSelectedSession(sid);
    setIsEnded(false);
  };

  const chatContainerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Khởi tạo Socket
  useEffect(() => {
    const backendUrl = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:3000";
    const newSocket = io(backendUrl, { withCredentials: true });
    
    setSocket(newSocket);

    newSocket.on("connect", () => {
      newSocket.emit("join_admin_room");
    });

    newSocket.on("new_support_request", (conv: Conversation) => {
      setConversations(prev => {
        if (prev.find(c => c.sessionId === conv.sessionId)) return prev;
        return [conv, ...prev];
      });
    });

    newSocket.on("chat_updated", (data: { sessionId: string; lastMessage: Message }) => {
       // Cập nhật lại list hội thoại để nhảy lên đầu (tuỳ chọn)
    });

    newSocket.on("receive_chat_message", (msg: Message) => {
      setMessages(prev => [...prev, msg]);
    });

    // Lắng nghe khi cuộc trò chuyện bị kết thúc từ phía khách hoặc admin khác
    newSocket.on("conversation_closed", (data: { sessionId: string }) => {
      // Cập nhật trạng thái thành CLOSED thay vì xóa ngay để không mất thông tin hiển thị
      setConversations(prev => prev.map(c => c.sessionId === data.sessionId ? { ...c, status: "CLOSED" } : c));
      
      // Nếu đang xem session này thì cập nhật
      if (selectedSessionRef.current === data.sessionId) {
        setIsEnded(true);
        setMessages(prev => [
          ...prev,
          { id: -1, senderRole: "model", content: tl("--- Cuộc trò chuyện đã kết thúc ---", "--- Conversation has ended ---"), createdAt: new Date().toISOString() }
        ]);
      }
    });

    newSocket.on("new_conversation_log", (data: { sessionId: string; log: ConversationLog }) => {
      if (selectedSessionRef.current === data.sessionId) {
        setLogs(prev => [...prev, data.log]);
      }
    });

    fetchConversations();

    return () => {
      newSocket.disconnect();
    };
  }, []);

  // Lấy danh sách hội thoại
  const fetchConversations = async () => {
    try {
      setIsLoading(true);
      const res = await axiosClient.get("/chatbox/conversations");
      if (res.data.success) {
        setConversations(res.data.data);
      }
    } catch (error) {
      console.error("Lỗi tải hội thoại:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Chọn 1 hội thoại
  const handleSelectConversation = async (sessionId: string) => {
    setSelectedSessionWithRef(sessionId);
    const conv = conversations.find(c => c.sessionId === sessionId);
    if (conv) setSelectedCustomerName(conv.customerName);
    
    setMessages([]);
    setLogs([]);
    setIsEnded(conv ? conv.status === "CLOSED" : false);
    
    if (socket) {
      socket.emit("join_chat_session", sessionId);
    }

    try {
      const res = await axiosClient.get(`/chatbox/conversations/${sessionId}/messages`);
      if (res.data.success) {
        setMessages(res.data.data);
      }
      
      const logsRes = await axiosClient.get(`/chatbox/conversations/${sessionId}/logs`);
      if (logsRes.data.success) {
        setLogs(logsRes.data.data);
      }
    } catch (error) {
      console.error("Lỗi tải tin nhắn:", error);
    }
  };

  // Gửi tin nhắn
  const handleSendMessage = () => {
    if (!inputValue.trim() || !selectedSession || !socket) return;

    socket.emit("send_chat_message", {
      sessionId: selectedSession,
      senderRole: "admin",
      content: inputValue,
      performedBy: getPerformedBy()
    });
    setInputValue("");
  };

  // Kết thúc cuộc trò chuyện
  const handleEndConversation = () => {
    if (!selectedSession || !socket) return;
    Modal.confirm({
      title: t("Kết thúc cuộc trò chuyện?", "End conversation?"),
      content: t("Cuộc hội thoại sẽ được đánh dấu đã xử lý và lưu lại vào hệ thống.", "This conversation will be marked as resolved and saved to the system."),
      okText: t("Kết thúc", "End"),
      okType: "danger",
      cancelText: t("Huỷ", "Cancel"),
      onOk() {
        socket.emit("end_conversation", { sessionId: selectedSessionRef.current, endedBy: "admin", performedBy: getPerformedBy() });
        message.success(t("Cuộc trò chuyện đã được kết thúc và lưu lại.", "Conversation has been ended and saved."));
      },
    });
  };

  // Upload ảnh
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);

    try {
      const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
      const res = await fetch(`${backendUrl}/chatbox/upload-image`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        if (!selectedSession || !socket) return;
        socket.emit("send_chat_message", {
          sessionId: selectedSession,
          senderRole: "admin",
          content: `[IMAGE]${data.url}`,
          performedBy: getPerformedBy()
        });
      } else {
        message.error(t("Lỗi khi tải ảnh lên", "Failed to upload image"));
      }
    } catch (err) {
      console.error(err);
      message.error(t("Lỗi khi tải ảnh lên", "Failed to upload image"));
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // Xóa cuộc trò chuyện
  const handleDeleteConversation = () => {
    if (!selectedSession) return;
    Modal.confirm({
      title: t("Xóa cuộc trò chuyện?", "Delete conversation?"),
      content: t("Bạn có chắc chắn muốn xóa toàn bộ tin nhắn và nhật ký của cuộc trò chuyện này không? Hành động này không thể hoàn tác.", "Are you sure you want to delete all messages and logs of this conversation? This action cannot be undone."),
      okText: t("Xóa", "Delete"),
      okType: "danger",
      cancelText: t("Huỷ", "Cancel"),
      async onOk() {
        try {
          await axiosClient.delete(`/chatbox/conversations/${selectedSession}`);
          message.success(t("Đã xóa cuộc trò chuyện", "Conversation deleted"));
          setConversations(prev => prev.filter(c => c.sessionId !== selectedSession));
          setSelectedSessionWithRef(null);
        } catch (err) {
          message.error(t("Lỗi khi xóa cuộc trò chuyện", "Failed to delete conversation"));
        }
      },
    });
  };

  // Render text hoặc ảnh
  const renderMessageContent = (msgContent: string) => {
      if (msgContent.startsWith("[IMAGE]")) {
        const url = msgContent.replace("[IMAGE]", "");
        return <img src={url} alt="Uploaded" className="max-w-full rounded-md object-contain" style={{ maxHeight: '180px', display: 'block' }} />;
      }
      return <span style={{ display: "block" }}>{msgContent}</span>;
  };

  return (
    <Layout className="h-[calc(100vh-130px)] bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
      <Sider width={320} theme="light" className="border-r border-gray-200 flex flex-col">
        <div className="p-4 font-bold text-lg border-b border-gray-200">
          {t("Danh sách khách hàng", "Customer List")}
        </div>
        <Tabs
          defaultActiveKey="ACTIVE"
          className="px-4 pt-2 chat-support-tabs flex-1"
          items={[
            {
              key: "ACTIVE",
              label: t("Đang chờ", "Waiting"),
              children: (
                <Spin spinning={isLoading}>
                  <div className="overflow-y-auto h-[calc(100vh-190px)] flex flex-col -mx-4">
                    {conversations.filter(c => c.status === "ACTIVE").map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleSelectConversation(item.sessionId)}
                        className={`flex items-center gap-3 p-4 cursor-pointer hover:bg-blue-50 transition-colors border-b border-gray-100 ${
                          selectedSession === item.sessionId ? "bg-blue-50 border-l-4 border-l-blue-600" : "border-l-4 border-l-transparent"
                        }`}
                      >
                        <Avatar icon={<UserOutlined />} className="bg-blue-100 text-blue-600 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm text-gray-900 truncate">
                            {item.customerName}
                          </div>
                          <div className="flex justify-between items-center text-xs mt-1">
                            <span className="text-blue-500 font-medium truncate">{t("Đang yêu cầu", "Requesting support")}</span>
                            <span className="text-gray-400 ml-2 whitespace-nowrap">
                              {item.updatedAt ? new Date(item.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                    {conversations.filter(c => c.status === "ACTIVE").length === 0 && !isLoading && (
                      <div className="p-8 text-center text-gray-400 text-sm">
                        {t("Không có cuộc gọi hỗ trợ nào.", "No active support requests.")}
                      </div>
                    )}
                  </div>
                </Spin>
              )
            },
            {
              key: "CLOSED",
              label: t("Lịch sử", "History"),
              children: (
                <Spin spinning={isLoading}>
                  <div className="overflow-y-auto h-[calc(100vh-190px)] flex flex-col -mx-4">
                    {conversations.filter(c => c.status === "CLOSED").map((item) => (
                      <div
                        key={item.id}
                        onClick={() => handleSelectConversation(item.sessionId)}
                        className={`flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50 transition-colors border-b border-gray-100 ${
                          selectedSession === item.sessionId ? "bg-gray-50 border-l-4 border-l-gray-600" : "border-l-4 border-l-transparent"
                        }`}
                      >
                        <Avatar icon={<UserOutlined />} className="bg-gray-200 text-gray-500 flex-shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="font-semibold text-sm text-gray-700 truncate">
                            {item.customerName}
                          </div>
                          <div className="flex justify-between items-center text-xs mt-1">
                            <span className="text-gray-400 truncate">{t("Đã kết thúc", "Ended")}</span>
                            <span className="text-gray-400 ml-2 whitespace-nowrap">
                              {item.updatedAt ? new Date(item.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                    {conversations.filter(c => c.status === "CLOSED").length === 0 && !isLoading && (
                      <div className="p-8 text-center text-gray-400 text-sm">
                        {t("Chưa có lịch sử trò chuyện.", "No conversation history yet.")}
                      </div>
                    )}
                  </div>
                </Spin>
              )
            }
          ]}
        />
      </Sider>
      <Content className="flex flex-col bg-gray-50 h-full overflow-hidden">
        {selectedSession ? (
          <div className="flex w-full h-full flex-1 overflow-hidden">
            {/* Cột trái (Chat) */}
            <div className="w-[65%] flex flex-col border-r border-gray-200 bg-white h-full relative">
              <div className="p-4 bg-white border-b border-gray-200 shadow-sm z-10 flex justify-between items-center flex-shrink-0">
              <div className="font-bold text-lg flex items-center gap-2">
                <Avatar icon={<UserOutlined />} />
                {selectedCustomerName}
                {isEnded ? (
                  <Tag color="default" className="ml-2">{t("Đã hỗ trợ", "Resolved")}</Tag>
                ) : (
                  <Tag color="green" className="ml-2">{t("Đang hỗ trợ", "In progress")}</Tag>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  onClick={handleDeleteConversation}
                  size="small"
                  title={t("Xóa", "Delete")}
                />
                {!isEnded && (
                  <Button
                    danger
                    type="primary"
                    icon={<PoweroffOutlined />}
                    onClick={handleEndConversation}
                    size="small"
                  >
                    {t("Kết thúc", "End")}
                  </Button>
                )}
              </div>
            </div>
            
            <div 
              ref={chatContainerRef}
              className="flex-1 overflow-y-auto p-6 flex flex-col gap-3" 
              style={{ background: "#f1f5f9", scrollBehavior: "smooth" }}
            >
              {messages.map((msg, idx) => {
                const isAdmin = msg.senderRole === "admin";
                const isModel = msg.senderRole === "model";
                return (
                  <div key={idx} className={`flex items-end gap-2 ${isAdmin ? "justify-end" : "justify-start"}`}>
                    {/* Avatar bên trái cho khách/AI */}
                    {!isAdmin && (
                      <div
                        style={{
                          width: 30, height: 30, borderRadius: "50%",
                          background: isModel ? "#1a2744" : "#6b7280",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          flexShrink: 0
                        }}
                      >
                        <UserOutlined style={{ fontSize: 13, color: "#fff" }} />
                      </div>
                    )}

                    <div
                      style={{
                        maxWidth: "65%",
                        padding: "10px 14px",
                        borderRadius: isAdmin ? "18px 18px 4px 18px" : "18px 18px 18px 4px",
                        background: isAdmin ? "#2563eb" : isModel ? "#e2e8f0" : "#ffffff",
                        color: isAdmin ? "#ffffff" : "#1f2937",
                        fontSize: 14,
                        lineHeight: 1.5,
                        wordBreak: "break-word",
                        boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
                        border: isAdmin ? "none" : "1px solid #e5e7eb",
                      }}
                    >
                      {isModel && (
                        <div style={{ fontSize: 10, color: "#6b7280", marginBottom: 4, fontWeight: 600 }}>
                          {t("AI trả lời:", "AI reply:")}
                        </div>
                      )}
                      <div style={{ color: isAdmin ? "#ffffff" : "#1f2937" }}>
                        {msg.id === -1 ? (
                          <span style={{ display: "block" }}>{t("--- Cuộc trò chuyện đã kết thúc ---", "--- Conversation has ended ---")}</span>
                        ) : (
                          renderMessageContent(msg.content)
                        )}
                      </div>
                    </div>

                    {/* Avatar bên phải cho Admin */}
                    {isAdmin && (
                      <div
                        style={{
                          width: 30, height: 30, borderRadius: "50%",
                          background: "#2563eb",
                          display: "flex", alignItems: "center", justifyContent: "center",
                          flexShrink: 0
                        }}
                      >
                        <UserOutlined style={{ fontSize: 13, color: "#fff" }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            
            <div className="p-4 bg-white border-t border-gray-200">
              {isEnded ? (
                <div style={{ textAlign: "center", color: "#9ca3af", fontSize: 13, padding: "8px" }}>
                  {t("Cuộc trò chuyện đã kết thúc", "Conversation has ended")}
                </div>
              ) : (
              <div className="flex gap-2 items-center">
                <input type="file" ref={fileInputRef} onChange={handleUploadImage} accept="image/*" style={{ display: 'none' }} />
                <Button 
                  icon={<PictureOutlined />} 
                  onClick={() => fileInputRef.current?.click()} 
                  shape="circle" 
                  size="large"
                />
                <Input
                  size="large"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onPressEnter={handleSendMessage}
                  placeholder={t("Nhập câu trả lời của bạn...", "Type your reply...")}
                  className="rounded-full"
                />
                <Button
                  size="large"
                  type="primary"
                  shape="circle"
                  icon={<SendOutlined />}
                  onClick={handleSendMessage}
                  className="bg-blue-600"
                />
              </div>
              )}
            </div>
          </div>
          
          {/* Cột phải - Nhật ký tự động */}
          <div className="w-[35%] flex flex-col bg-[#f8fafc] h-full relative border-l border-white">
            <div className="p-4 bg-white font-bold text-[15px] border-b border-gray-200 shadow-sm z-10 text-gray-800 flex-shrink-0">
               {t("Nhật ký xử lý", "Activity Log")}
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3">
              {logs.length === 0 ? (
                <div className="text-center text-gray-400 text-sm mt-4">{t("Chưa có nhật ký nào.", "No logs yet.")}</div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} className="bg-white p-3 rounded-lg border border-blue-100 shadow-sm">
                    <div className="font-semibold text-[13px] text-blue-700 mb-1">{log.actionTitle}</div>
                    <div className="text-[11px] text-gray-400 mb-2">
                      {log.createdAt ? `${new Date(log.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - ${new Date(log.createdAt).toLocaleDateString(lang === 'en' ? 'en-US' : 'vi-VN')}` : ""}
                    </div>
                    <div className="text-[12px] text-gray-700 mb-1">
                      <span className="font-medium">{t("Người thực hiện: ", "Performed by: ")}</span>{log.performedBy}
                    </div>
                    {log.note && (
                      <div className="text-[12px] text-gray-600 bg-blue-50/50 p-2 rounded-md mt-1 italic">
                        ℹ️ {t("Ghi chú:", "Note:")} {log.note}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400 flex-col gap-4">
            <MessageOutlined style={{ fontSize: 64, color: '#e5e7eb' }} />
            <p>{t("Chọn một khách hàng để bắt đầu trò chuyện", "Select a customer to start chatting")}</p>
          </div>
        )}
      </Content>
    </Layout>
  );
};

export default ChatSupportPage;
