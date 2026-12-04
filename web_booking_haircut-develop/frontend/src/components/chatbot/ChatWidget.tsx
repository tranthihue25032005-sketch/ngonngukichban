import React, { useState, useRef, useEffect } from "react";
import { CloseOutlined, SendOutlined, UserOutlined, HistoryOutlined, LeftOutlined, ClockCircleOutlined, PictureOutlined, DeleteOutlined, StopOutlined, MessageOutlined, DollarOutlined, ScissorOutlined, CustomerServiceOutlined } from "@ant-design/icons";
import { Popconfirm, message as antMessage } from "antd";
import ReactMarkdown from "react-markdown";
import axiosClient from "../../api/axiosClient";
import io, { Socket } from "socket.io-client";
import { useAuth } from "../../contexts/AuthContext";
import { useVoiceAssistant, type VoiceProvider } from "../../hooks/useVoiceAssistant";
import { getLang, tl, useLanguage } from "../../contexts/LanguageContext";

interface ChatMessage {
  id: string;
  role: "user" | "model";
  content: string;
}

const QUICK_REPLIES_VI = [
  "Xem bảng giá dịch vụ",
  "Giờ mở cửa của quán?",
  "Tôi muốn tư vấn kiểu tóc",
  "Cần gặp nhân viên hỗ trợ",
];

const QUICK_REPLIES_EN = [
  "View service prices",
  "What are your opening hours?",
  "I'd like hairstyle advice",
  "I need to talk to a support agent",
];

// Câu "gặp nhân viên hỗ trợ" (cả bản Việt lẫn Anh) kích hoạt chat trực tiếp
const SUPPORT_REQUEST_TEXTS = [QUICK_REPLIES_VI[3], QUICK_REPLIES_EN[3]];

const GREETINGS = {
  vi: {
    title: "Xin chào! Mình là trợ lý ảo của Vintage Fade.",
    body: "Bạn gặp vấn đề hay khó khăn gì? Bấm vào đây để mình hỗ trợ nhé!",
  },
  en: {
    title: "Hello! I'm the Vintage Fade virtual assistant.",
    body: "Having any trouble? Tap here and I'll help you out!",
  },
};

// Lời chào mở đầu theo ngôn ngữ tại thời điểm tạo
const getWelcomeText = () =>
  tl(
    "Xin chào! Mình là trợ lý ảo của Vintage Fade Barber. Mình có thể giúp gì cho bạn hôm nay?",
    "Hello! I'm the virtual assistant of Vintage Fade Barber. How can I help you today?"
  );

const ChatWidget: React.FC = () => {
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "model",
      content: getWelcomeText(),
    },
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isLiveChat, setIsLiveChat] = useState(false);
  const sessionIdRef = useRef<string>(
    (() => {
      let sid = localStorage.getItem("chat_session_id");
      if (!sid) {
        sid = "session_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
        localStorage.setItem("chat_session_id", sid);
      }
      return sid;
    })()
  );
  const [, setSocket] = useState<Socket | null>(null);
  const socketRef = useRef<Socket | null>(null);
  
  const [viewMode, setViewMode] = useState<"chat" | "history_list" | "history_view">("chat");
  const [historySessions, setHistorySessions] = useState<{id: string, date: number}[]>([]);
  const [historyMessages, setHistoryMessages] = useState<ChatMessage[]>([]);
  const [viewingHistoryDate, setViewingHistoryDate] = useState<number>(0);

  const chatContainerRef = useRef<HTMLDivElement>(null);

  // Nhân vật trợ lý thi thoảng thò đầu ra vẫy tay chào khách
  const [showGreeting, setShowGreeting] = useState(false);
  const [greetingKey, setGreetingKey] = useState(0);
  const greetSnoozedRef = useRef(false);
  const [voiceReply, setVoiceReply] = useState<boolean>(() => localStorage.getItem("vfc_voice_reply") === "1");
  const voiceProvider: VoiceProvider = "google"; // giọng chị Google

  const [typedCount, setTypedCount] = useState(0);

  const greeting = lang === "en" ? GREETINGS.en : GREETINGS.vi;
  const GREET_TITLE = greeting.title;
  const GREET_BODY = greeting.body;
  const GREET_TOTAL = GREET_TITLE.length + GREET_BODY.length;
  const quickReplies = lang === "en" ? QUICK_REPLIES_EN : QUICK_REPLIES_VI;

  // Đổi ngôn ngữ: nếu mới chỉ có lời chào mở đầu thì tạo lại bằng ngôn ngữ mới
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length !== 1 || prev[0].id !== "welcome") return prev;
      const content = getWelcomeText();
      return prev[0].content === content ? prev : [{ ...prev[0], content }];
    });
  }, [lang]);

  useEffect(() => {
    if (isOpen) {
      setShowGreeting(false);
      return;
    }
    // Thò lên 1 lần (~4,5 giây) rồi nghỉ 5 giây mới thò tiếp, tránh hiện liên tục
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    const popUp = () => {
      if (greetSnoozedRef.current) return;
      setGreetingKey((k) => k + 1);
      setShowGreeting(true);
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(() => setShowGreeting(false), 4600);
    };
    const firstTimer = setTimeout(popUp, 1500);
    const loopTimer = setInterval(popUp, 9500);
    return () => {
      clearTimeout(firstTimer);
      clearInterval(loopTimer);
      if (hideTimer) clearTimeout(hideTimer);
    };
  }, [isOpen]);

  // Hiệu ứng nhân vật "nói": từng chữ hiện ra lần lượt sau khi thò lên
  useEffect(() => {
    if (!showGreeting) return;
    setTypedCount(0);
    let typer: ReturnType<typeof setInterval> | undefined;
    const startTimer = setTimeout(() => {
      let i = 0;
      typer = setInterval(() => {
        i += 1;
        setTypedCount(i);
        if (i >= GREET_TOTAL && typer) clearInterval(typer);
      }, 28);
    }, 650);
    return () => {
      clearTimeout(startTimer);
      if (typer) clearInterval(typer);
    };
  }, [greetingKey, showGreeting, GREET_TOTAL]);

  const dismissGreeting = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowGreeting(false);
    greetSnoozedRef.current = true;
  };
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scrollToBottom = () => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  };

  const handleEndSessionDueToInactivity = () => {
    if (messages.length <= 1) return; // Ignore if only the welcome message exists

    if (isLiveChat && socketRef.current) {
      socketRef.current.emit("end_chat_session", { sessionId: sessionIdRef.current, adminOnly: false });
    }

    setIsLiveChat(false);
    setMessages(prev => [
      ...prev,
      {
        id: "timeout_" + Date.now(),
        role: "model",
        content: tl(
          "Cuộc trò chuyện đã tự động kết thúc do không có phản hồi trong 5 phút. Cảm ơn bạn đã liên hệ!",
          "The conversation ended automatically after 5 minutes without a reply. Thank you for contacting us!"
        )
      }
    ]);
    
    const history = JSON.parse(localStorage.getItem("chat_history_sessions") || "[]");
    if (!history.find((h: any) => h.id === sessionIdRef.current)) {
       history.push({ id: sessionIdRef.current, date: Date.now() });
       localStorage.setItem("chat_history_sessions", JSON.stringify(history));
    }
    
    const newSid = "session_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    localStorage.setItem("chat_session_id", newSid);
    sessionIdRef.current = newSid;
    
    setIsOpen(false);
  };

  const resetInactivityTimer = () => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current);
    }
    inactivityTimerRef.current = setTimeout(() => {
      handleEndSessionDueToInactivity();
    }, 5 * 60 * 1000); // 5 minutes
  };

  useEffect(() => {
    scrollToBottom();
    
    // Nếu có hơn 1 tin nhắn (tức là đã có tương tác) hoặc widget đang mở
    if (messages.length > 1 || isOpen) {
      resetInactivityTimer();
    } else {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    }
    
    return () => {
      if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    };
  }, [messages, isOpen]);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const renderMessageContent = (msg: ChatMessage) => {
    if (msg.content.startsWith("[IMAGE]")) {
      const url = msg.content.replace("[IMAGE]", "");
      return <img src={url} alt="Uploaded" />;
    }
    if (msg.role === "model") {
      return (
        <div className="vfc-md">
          <ReactMarkdown
            components={{
              h1: ({node, ...props}) => <div className="vfc-md-h1" {...props} />,
              h2: ({node, ...props}) => <div className="vfc-md-h2" {...props} />,
              h3: ({node, ...props}) => <div className="vfc-md-h3" {...props} />,
              p: ({node, ...props}) => <p className="vfc-md-p" {...props} />,
              ul: ({node, ...props}) => <ul className="vfc-md-ul" {...props} />,
              ol: ({node, ...props}) => <ol className="vfc-md-ol" {...props} />,
              li: ({node, ...props}) => <li className="vfc-md-li" {...props} />,
              a: ({node, href, ...props}) => {
                if (href === "/booking") {
                  return (
                    <a href={href} className="vfc-cta" {...props}>
                      {props.children}
                    </a>
                  );
                }
                return <a href={href} className="vfc-link" {...props} />;
              },
              strong: ({node, ...props}) => <strong {...props} />
            }}
          >
            {msg.content}
          </ReactMarkdown>
        </div>
      );
    }
    return <span className="vfc-user-text">{msg.content}</span>;
  };

  useEffect(() => {
    const backendUrl = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:3000";
    const newSocket = io(backendUrl, { withCredentials: true });
    setSocket(newSocket);

    newSocket.on("connect", () => {
      const sid = localStorage.getItem("chat_session_id") || sessionIdRef.current;
      sessionIdRef.current = sid;
      newSocket.emit("join_chat_session", sid);
      fetchHistory(sid);
    });

    const fetchHistory = async (sid: string) => {
      try {
        const localMsgsRaw = localStorage.getItem("chat_messages_" + sid);
        let loadedMsgs = null;
        let isDbActive = false;

        const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
        const res = await fetch(`${backendUrl}/chatbox/public/conversations/${sid}/messages`);
        const data = await res.json();
        
        if (data.success && data.data && data.data.length > 0) {
          loadedMsgs = data.data.map((m: any) => ({
            id: m.id.toString(),
            role: m.senderRole === "user" ? "user" : "model",
            content: m.content
          }));
          if (data.status === "ACTIVE") isDbActive = true;
        } else if (localMsgsRaw) {
          loadedMsgs = JSON.parse(localMsgsRaw);
        }

        if (loadedMsgs && loadedMsgs.length > 0) {
          if (isDbActive || (!data.data?.length && localMsgsRaw)) {
            // Nếu session DB đang ACTIVE hoặc chỉ có local messages
            setIsLiveChat(isDbActive);
            setMessages(loadedMsgs);
          } else {
            // Session DB đã CLOSED
            setIsLiveChat(false);
            const history = JSON.parse(localStorage.getItem("chat_history_sessions") || "[]");
            if (!history.find((h: any) => h.id === sid)) {
               history.push({ id: sid, date: Date.now() });
               localStorage.setItem("chat_history_sessions", JSON.stringify(history));
            }
            const newSid = "session_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
            localStorage.setItem("chat_session_id", newSid);
            sessionIdRef.current = newSid;
            newSocket.emit("join_chat_session", newSid);
            
            setMessages([{
              id: "welcome",
              role: "model",
              content: getWelcomeText(),
            }]);
          }
        }
      } catch (err) {
        console.error("Lỗi lấy lịch sử chat:", err);
      }
    };

    newSocket.on("receive_chat_message", (msg: any) => {
      // Nhận tin nhắn từ Admin
      if (msg.senderRole === "admin") {
        setMessages(prev => [
          ...prev,
          { id: msg.id.toString(), role: "model", content: msg.content }
        ]);
        setIsLoading(false);
      }
    });

    // Admin kết thúc cuộc trò chuyện
    newSocket.on("conversation_ended", (data: { message?: string }) => {
      setIsLiveChat(false);
      setMessages(prev => [
        ...prev,
        {
          id: "ended_" + Date.now(),
          role: "model",
          content: data.message || tl("Cuộc trò chuyện đã kết thúc. Cảm ơn bạn đã liên hệ!", "The conversation has ended. Thank you for contacting us!")
        }
      ]);
      // Lưu vào lịch sử
      const history = JSON.parse(localStorage.getItem("chat_history_sessions") || "[]");
      if (!history.find((h: any) => h.id === sessionIdRef.current)) {
         history.push({ id: sessionIdRef.current, date: Date.now() });
         localStorage.setItem("chat_history_sessions", JSON.stringify(history));
      }
      // Khởi tạo sẵn session mới vào localStorage
      const newSid = "session_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
      localStorage.setItem("chat_session_id", newSid);
    });

    socketRef.current = newSocket;

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;

    const newUserMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: text,
    };

    setMessages((prev) => [...prev, newUserMsg]);
    setInputValue("");
    
    if (SUPPORT_REQUEST_TEXTS.includes(text) && !isLiveChat) {
       if (!user) {
         setMessages((prev) => [
           ...prev,
           { id: Date.now().toString() + "_sys", role: "model", content: tl("Để gặp trực tiếp nhân viên hỗ trợ, bạn vui lòng Đăng nhập vào hệ thống trước nhé!", "To talk to a support agent directly, please log in first!") }
         ]);
         return;
       }

       setIsLiveChat(true);
       setMessages((prev) => [
         ...prev,
         { id: Date.now().toString() + "_sys", role: "model", content: tl("Hệ thống đang kết nối bạn với nhân viên hỗ trợ. Vui lòng đợi trong giây lát...", "Connecting you with a support agent. Please wait a moment...") }
       ]);
       if (socketRef.current) {
         socketRef.current.emit("request_human_support", {
           sessionId: sessionIdRef.current,
           customerName: user?.full_name || "Khách hàng",
           history: messages.map(m => ({ role: m.role, content: m.content }))
         });
       }
       return;
    }

    if (isLiveChat) {
       if (socketRef.current) {
         socketRef.current.emit("send_chat_message", {
           sessionId: sessionIdRef.current,
           senderRole: "user",
           content: text
         });
       }
       return;
    }

    setIsLoading(true);

    try {
      // Gọi API chatbox
      const response = await axiosClient.post("/chatbox/ask", {
        message: text,
        history: messages.map((m) => ({ role: m.role, content: m.content })),
        lang: getLang(),
      });

      const data = response.data;
      if (data.success) {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: "model",
            content: data.data,
          },
        ]);
      } else {
        throw new Error(data.message || tl("Lỗi không xác định", "Unknown error"));
      }
    } catch (error: any) {
      console.error("Lỗi chatbox:", error);
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "model",
          content: tl(
            "Xin lỗi, hiện tại hệ thống đang quá tải hoặc gặp sự cố. Bạn vui lòng thử lại sau hoặc liên hệ Hotline nhé!",
            "Sorry, the system is currently overloaded or having a problem. Please try again later or contact our hotline!"
          ),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("image", file);

    try {
      setIsLoading(true);
      const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
      const res = await fetch(`${backendUrl}/chatbox/upload-image`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (data.success) {
        handleSendMessage(`[IMAGE]${data.url}`);
      } else {
        antMessage.error(tl("Lỗi khi tải ảnh lên", "Failed to upload the image"));
      }
    } catch (err) {
      console.error(err);
      antMessage.error(tl("Lỗi khi tải ảnh lên", "Failed to upload the image"));
    } finally {
      setIsLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const saveSessionToHistory = (sid: string) => {
    const history = JSON.parse(localStorage.getItem("chat_history_sessions") || "[]");
    if (!history.find((h: any) => h.id === sid)) {
       history.push({ id: sid, date: Date.now() });
       localStorage.setItem("chat_history_sessions", JSON.stringify(history));
    }
  };

  const startNewSession = () => {
    const newSid = "session_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    localStorage.setItem("chat_session_id", newSid);
    sessionIdRef.current = newSid;
    if (socketRef.current) {
       socketRef.current.emit("join_chat_session", newSid);
    }
    setMessages([{
      id: "welcome",
      role: "model",
      content: getWelcomeText(),
    }]);
  };

  const handleEndChat = () => {
    if (socketRef.current && isLiveChat) {
      socketRef.current.emit("end_conversation", { sessionId: sessionIdRef.current, endedBy: "customer" });
    }
    setIsLiveChat(false);
    setMessages(prev => [
      ...prev,
      {
        id: "ended_" + Date.now(),
        role: "model",
        content: tl(
          "Cuộc trò chuyện đã kết thúc. Mình là trợ lý ảo, có thể giúp gì thêm cho bạn không?",
          "The conversation has ended. I'm the virtual assistant, is there anything else I can help you with?"
        ),
      },
    ]);
    if (sessionIdRef.current) {
      saveSessionToHistory(sessionIdRef.current);
    }
    const newSid = "session_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
    localStorage.setItem("chat_session_id", newSid);
  };

  useEffect(() => {
    if (messages && messages.length > 0 && sessionIdRef.current) {
      localStorage.setItem("chat_messages_" + sessionIdRef.current, JSON.stringify(messages));
    }
  }, [messages]);

  const loadHistoryList = () => {
    const history = JSON.parse(localStorage.getItem("chat_history_sessions") || "[]");
    setHistorySessions(history.sort((a: any, b: any) => b.date - a.date));
    setViewMode("history_list");
  };

  const handleDeleteSession = async (e: React.MouseEvent, sid: string) => {
    e.stopPropagation();
    try {
      const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
      await fetch(`${backendUrl}/chatbox/public/conversations/${sid}`, {
        method: "DELETE"
      });
      const history = JSON.parse(localStorage.getItem("chat_history_sessions") || "[]");
      const newHistory = history.filter((h: any) => h.id !== sid);
      localStorage.setItem("chat_history_sessions", JSON.stringify(newHistory));
      setHistorySessions(newHistory.sort((a: any, b: any) => b.date - a.date));
      localStorage.removeItem("chat_messages_" + sid);
      if (sessionIdRef.current === sid) {
        startNewSession();
      }
      antMessage.success(tl("Đã xóa cuộc trò chuyện", "Conversation deleted"));
    } catch (error) {
      antMessage.error(tl("Lỗi khi xóa", "Failed to delete"));
    }
  };

  const handleViewHistorySession = async (sid: string, date: number) => {
    setViewingHistoryDate(date);
    setViewMode("history_view");
    try {
      const backendUrl = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
      const res = await fetch(`${backendUrl}/chatbox/public/conversations/${sid}/messages`);
      const data = await res.json();
      
      const localMsgsRaw = localStorage.getItem("chat_messages_" + sid);
      
      if (data.success && data.data && data.data.length > 0) {
        setHistoryMessages(data.data.map((m: any) => ({
          id: m.id.toString(),
          role: m.senderRole === "user" ? "user" : "model",
          content: m.content
        })));
      } else if (localMsgsRaw) {
        setHistoryMessages(JSON.parse(localMsgsRaw));
      } else {
        setHistoryMessages([]);
      }
    } catch (e) { 
      console.error(e);
      const localMsgsRaw = localStorage.getItem("chat_messages_" + sid);
      if (localMsgsRaw) setHistoryMessages(JSON.parse(localMsgsRaw));
    }
  };

  const handleOpenWidget = () => {
    setIsOpen(true);
    // Kiểm tra xem session đã thay đổi chưa (nếu vừa end thì localStorage có session mới)
    const localSid = localStorage.getItem("chat_session_id");
    if (localSid && localSid !== sessionIdRef.current) {
      sessionIdRef.current = localSid;
      setMessages([{ id: "welcome", role: "model", content: getWelcomeText() }]);
      if (socketRef.current) {
        socketRef.current.emit("join_chat_session", localSid);
      }
    }
    setViewMode("chat");
  };

  // Biểu tượng kéo Barber vàng đồng (huy hiệu trợ lý)
  const renderChatIcon = (size: number) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5.5 4h13A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H10l-4 3.5V16H5.5A1.5 1.5 0 0 1 4 14.5v-9A1.5 1.5 0 0 1 5.5 4Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      <circle cx="8.8" cy="10" r="1.15" fill="currentColor" />
      <circle cx="12" cy="10" r="1.15" fill="currentColor" />
      <circle cx="15.2" cy="10" r="1.15" fill="currentColor" />
    </svg>
  );

  const QUICK_REPLY_ICONS = [
    <DollarOutlined key="i0" />,
    <ClockCircleOutlined key="i1" />,
    <ScissorOutlined key="i2" />,
    <CustomerServiceOutlined key="i3" />,
  ];

  const renderMessageRow = (msg: ChatMessage, live: boolean) => {
    const isUser = msg.role === "user";
    const isImage = msg.content.startsWith("[IMAGE]");
    return (
      <div key={msg.id} className={`vfc-row ${isUser ? "is-user" : "is-bot"}`}>
        {!isUser && (
          <div className={`vfc-avatar${live ? " is-live" : ""}`}>
            {live ? <UserOutlined style={{ fontSize: 13 }} /> : renderChatIcon(15)}
          </div>
        )}
        <div className={`vfc-bubble ${isUser ? "is-user" : "is-bot"}${isImage ? " is-image" : ""}`}>
          {renderMessageContent(msg)}
        </div>
      </div>
    );
  };

  // ===== Trợ lý giọng nói: nói vào micro & đọc to câu trả lời =====
  const voice = useVoiceAssistant({
    onFinalResult: (text) => {
      setVoiceReply(true); // nói chuyện bằng giọng thì trợ lý cũng trả lời bằng giọng
      handleSendMessage(text);
    },
    onError: (msg) => antMessage.warning(msg),
  });

  useEffect(() => {
    localStorage.setItem("vfc_voice_reply", voiceReply ? "1" : "0");
    if (!voiceReply) voice.stopSpeaking();
  }, [voiceReply]);

  useEffect(() => {
    if (!isOpen) {
      voice.stopSpeaking();
      voice.stopListening();
    }
  }, [isOpen]);

  // Đọc to câu trả lời mới của trợ lý (chỉ khi đó là phản hồi cho tin nhắn của khách)
  const prevMessagesRef = useRef<ChatMessage[]>(messages);
  useEffect(() => {
    const prev = prevMessagesRef.current;
    prevMessagesRef.current = messages;
    const last = messages[messages.length - 1];
    if (!last) return;
    if (last.role === "user") {
      voice.stopSpeaking();
      return;
    }
    if (!voiceReply || !isOpen || viewMode !== "chat") return;
    const prevLast = prev[prev.length - 1];
    if (messages.length > prev.length && prevLast && prevLast.role === "user" && !last.content.startsWith("[IMAGE]")) {
      voice.speak(last.content, voiceProvider);
    }
  }, [messages]);

  const renderMicIcon = (size: number) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 18v3M9 21h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );

  const renderSpeakerIcon = (on: boolean, size: number) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4v-5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      {on ? (
        <>
          <path d="M15.5 9a4.2 4.2 0 0 1 0 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M18 6.6a7.6 7.6 0 0 1 0 10.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        </>
      ) : (
        <path d="M16 9.5l5 5M21 9.5l-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      )}
    </svg>
  );

  const typedTitle = GREET_TITLE.slice(0, typedCount);
  const typedBody = GREET_BODY.slice(0, Math.max(0, typedCount - GREET_TITLE.length));
  const isTalking = typedCount > 0 && typedCount < GREET_TOTAL;

  const headerTitle =
    viewMode === "history_list"
      ? t("Lịch sử trò chuyện", "Chat history")
      : viewMode === "history_view"
        ? t("Xem lại trò chuyện", "Review conversation")
        : isLiveChat
          ? t("Nhân viên hỗ trợ", "Support agent")
          : t("Trợ lý Vintage Fade", "Vintage Fade Assistant");

  return (
    <div className="vfc-root" style={{ bottom: "85px", right: "20px" }}>
      {/* Nhân vật trợ lý thò đầu ra vẫy tay chào khách */}
      {!isOpen && showGreeting && (
        <div className="vfc-greet" key={greetingKey}>
          <div className={`vfc-peek${isTalking ? " is-talking" : ""}`} aria-hidden="true">
            <svg width="92" height="104" viewBox="0 0 92 104" fill="none">
              {/* Thân & áo gi-lê */}
              <path d="M12 104C12 84 26 76 46 76C66 76 80 84 80 104Z" fill="#3b2a1b" stroke="#dfc08f" strokeWidth="1.4" />
              <path d="M37 77L46 93L55 77Z" fill="#f4eee4" />
              <path d="M46 90L43 104H49Z" fill="#c9a066" />
              {/* Cổ */}
              <rect x="40" y="64" width="12" height="15" rx="5" fill="#e8b48f" />
              {/* Tai */}
              <ellipse cx="25" cy="46" rx="3.4" ry="5" fill="#e8b48f" />
              <ellipse cx="67" cy="46" rx="3.4" ry="5" fill="#e8b48f" />
              {/* Đầu */}
              <ellipse cx="46" cy="44" rx="21" ry="24" fill="#f0c4a0" />
              {/* Tóc pompadour */}
              <path d="M24 42C20 18 40 8 54 12C68 14 74 26 68 42C66 34 62 28 56 26C46 30 34 30 28 36C26 38 25 40 24 42Z" fill="#241811" />
              <path d="M30 21C38 10 58 8 66 20" stroke="#4a3220" strokeWidth="2" fill="none" strokeLinecap="round" />
              {/* Lông mày, mắt, má hồng, miệng cười */}
              <path d="M32 38.5Q37.5 35.5 43 38.5" stroke="#241811" strokeWidth="1.9" fill="none" strokeLinecap="round" />
              <path d="M49 38.5Q54.5 35.5 60 38.5" stroke="#241811" strokeWidth="1.9" fill="none" strokeLinecap="round" />
              <circle cx="38" cy="46" r="2.6" fill="#1a1008" />
              <circle cx="54" cy="46" r="2.6" fill="#1a1008" />
              <circle cx="39" cy="45" r="0.9" fill="#ffffff" />
              <circle cx="55" cy="45" r="0.9" fill="#ffffff" />
              <ellipse cx="31" cy="53" rx="4" ry="2.4" fill="#f0968a" opacity="0.45" />
              <ellipse cx="61" cy="53" rx="4" ry="2.4" fill="#f0968a" opacity="0.45" />
              <path className="vfc-mouth-smile" d="M38.5 55Q46 63 53.5 55" stroke="#8b4f39" strokeWidth="2" fill="none" strokeLinecap="round" />
              <ellipse className="vfc-mouth-open" cx="46" cy="58" rx="4.6" ry="3.6" fill="#7a2f2a" />
              {/* Bàn tay giơ lên vẫy chào */}
              <g className="vfc-wave-hand">
                <path d="M76 92C83 80 85 68 81 58" stroke="#3b2a1b" strokeWidth="10" strokeLinecap="round" fill="none" />
                <ellipse cx="74.5" cy="41" rx="2.3" ry="5" fill="#f0c4a0" transform="rotate(-14 74.5 41)" />
                <ellipse cx="80" cy="39" rx="2.3" ry="5.4" fill="#f0c4a0" />
                <ellipse cx="85.5" cy="41" rx="2.3" ry="5" fill="#f0c4a0" transform="rotate(14 85.5 41)" />
                <circle cx="80" cy="51" r="7.6" fill="#f0c4a0" />
              </g>
            </svg>
          </div>
          <button type="button" className="vfc-greet-bubble" onClick={handleOpenWidget}>
            <span className="vfc-greet-close" role="button" aria-label={t("Tắt lời chào", "Dismiss greeting")} onClick={dismissGreeting}>
              ×
            </span>
            <span className="vfc-greet-sizer" aria-hidden="true">
              <strong>{GREET_TITLE}</strong>
              <span>{GREET_BODY}</span>
            </span>
            <span className="vfc-greet-live">
              <strong>{typedTitle}</strong>
              <span>
                {typedBody}
                {typedCount < GREET_TOTAL && <i className="vfc-caret" />}
              </span>
            </span>
          </button>
        </div>
      )}

      {/* Nút mở chat */}
      {!isOpen && (
        <button onClick={handleOpenWidget} className="vfc-launcher" aria-label={t("Mở trợ lý ảo Vintage Fade", "Open the Vintage Fade virtual assistant")}>
          <span className="vfc-launcher-ring" aria-hidden="true" />
          <span className="vfc-launcher-core">{renderChatIcon(26)}</span>
          <span className="vfc-launcher-tip">{t("Cần tư vấn kiểu tóc?", "Need hairstyle advice?")}</span>
        </button>
      )}

      {/* Cửa sổ chat */}
      {isOpen && (
        <div className={`vfc-window${viewMode === "chat" && isLiveChat ? " is-live" : ""}`}>
          {/* Header */}
          <div className="vfc-header">
            <div className="vfc-header-left">
              {viewMode !== "chat" ? (
                <button
                  onClick={() => setViewMode(viewMode === "history_view" ? "history_list" : "chat")}
                  className="vfc-icon-btn"
                  aria-label={t("Quay lại", "Back")}
                >
                  <LeftOutlined />
                </button>
              ) : (
                <div className={`vfc-header-avatar${isLiveChat ? " is-live" : ""}`}>
                  {isLiveChat ? <UserOutlined style={{ fontSize: 18 }} /> : renderChatIcon(22)}
                </div>
              )}
              <div className="vfc-header-text">
                <p className="vfc-title">{headerTitle}</p>
                {viewMode === "chat" && (
                  <p className="vfc-status">
                    <span className="vfc-status-dot" />
                    {isLiveChat ? t("Đang trực tuyến", "Online now") : t("Trực tuyến 24/7", "Online 24/7")}
                  </p>
                )}
                {viewMode === "history_view" && (
                  <p className="vfc-status is-muted">{new Date(viewingHistoryDate).toLocaleString(lang === "en" ? "en-US" : "vi-VN")}</p>
                )}
              </div>
            </div>

            <div className="vfc-header-actions">
              {viewMode === "chat" && voice.ttsSupported && (
                <button
                  onClick={() => setVoiceReply((v) => !v)}
                  className={`vfc-icon-btn${voiceReply ? " is-active" : ""}${voice.isSpeaking ? " is-speaking" : ""}`}
                  title={voiceReply ? t("Đang bật đọc to câu trả lời — bấm để tắt", "Reading replies aloud is on — click to turn off") : t("Bật đọc to câu trả lời của trợ lý", "Turn on reading the assistant's replies aloud")}
                  aria-label={t("Bật hoặc tắt đọc to câu trả lời", "Turn reading replies aloud on or off")}
                  aria-pressed={voiceReply}
                >
                  {renderSpeakerIcon(voiceReply, 15)}
                </button>
              )}
              {viewMode === "chat" && (
                <button onClick={loadHistoryList} className="vfc-icon-btn" title={t("Xem lịch sử", "View history")} aria-label={t("Xem lịch sử", "View history")}>
                  <HistoryOutlined />
                </button>
              )}
              {viewMode === "chat" && (
                <button
                  onClick={() => {
                    handleEndChat();
                    setIsOpen(false);
                  }}
                  className="vfc-icon-btn is-danger"
                  title={t("Kết thúc trò chuyện", "End conversation")}
                  aria-label={t("Kết thúc trò chuyện", "End conversation")}
                >
                  <StopOutlined />
                </button>
              )}
              <button onClick={() => setIsOpen(false)} className="vfc-icon-btn" aria-label={t("Đóng", "Close")}>
                <CloseOutlined />
              </button>
            </div>
          </div>

          {/* Khu vực tin nhắn */}
          {viewMode === "chat" && (
            <div ref={chatContainerRef} className="vfc-messages">
              {messages.length <= 1 && (
                <div className="vfc-intro">
                  <div className="vfc-intro-badge">{renderChatIcon(20)}</div>
                  <div>
                    <div className="vfc-intro-title">Vintage Fade Barber</div>
                    <div className="vfc-intro-sub">{t("Hỏi nhanh về dịch vụ, bảng giá, đặt lịch & kiểu tóc phù hợp.", "Quick answers about services, prices, booking & the right hairstyle.")}</div>
                  </div>
                </div>
              )}

              {messages.map((msg) => renderMessageRow(msg, isLiveChat))}

              {/* Gợi ý nhanh */}
              {!isLoading && messages.length > 0 && messages[messages.length - 1].role === "model" && (
                <div className="vfc-quick">
                  {quickReplies.map((reply, idx) => (
                    <button key={idx} onClick={() => handleSendMessage(reply)} className="vfc-chip">
                      <span className="vfc-chip-icon">{QUICK_REPLY_ICONS[idx]}</span>
                      <span>{reply}</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Đang soạn tin */}
              {isLoading && (
                <div className="vfc-row is-bot">
                  <div className={`vfc-avatar${isLiveChat ? " is-live" : ""}`}>
                    {isLiveChat ? <UserOutlined style={{ fontSize: 13 }} /> : renderChatIcon(15)}
                  </div>
                  <div className="vfc-bubble is-bot vfc-typing">
                    <span />
                    <span />
                    <span />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Danh sách lịch sử */}
          {viewMode === "history_list" && (
            <div className="vfc-messages vfc-history">
              {historySessions.length === 0 ? (
                <div className="vfc-empty">
                  <ClockCircleOutlined style={{ fontSize: 34, color: "rgba(223,192,143,0.55)", marginBottom: 12 }} />
                  <p>{t("Chưa có lịch sử trò chuyện nào.", "No chat history yet.")}</p>
                </div>
              ) : (
                historySessions.map((session, index) => (
                  <div
                    key={index}
                    onClick={() => handleViewHistorySession(session.id, session.date)}
                    className="vfc-history-item"
                  >
                    <div className="vfc-history-icon">
                      <MessageOutlined />
                    </div>
                    <div className="vfc-history-text">
                      <p className="vfc-history-title">{t("Cuộc trò chuyện", "Conversation")}</p>
                      <p className="vfc-history-date">{new Date(session.date).toLocaleString(lang === "en" ? "en-US" : "vi-VN")}</p>
                    </div>
                    <Popconfirm
                      title={t("Xóa cuộc trò chuyện này?", "Delete this conversation?")}
                      onConfirm={(e) => handleDeleteSession(e as unknown as React.MouseEvent, session.id)}
                      onCancel={(e) => e?.stopPropagation()}
                    >
                      <button onClick={(e) => e.stopPropagation()} className="vfc-icon-btn is-danger" aria-label={t("Xóa", "Delete")}>
                        <DeleteOutlined />
                      </button>
                    </Popconfirm>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Xem lại một cuộc trò chuyện cũ */}
          {viewMode === "history_view" && (
            <div className="vfc-messages">{historyMessages.map((msg) => renderMessageRow(msg, false))}</div>
          )}

          {/* Ô nhập tin nhắn */}
          {viewMode === "chat" && (
            <div className="vfc-input-bar">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleUploadImage}
                accept="image/*"
                style={{ display: "none" }}
              />
              {voice.isListening && (
                <div className="vfc-listening-bar">
                  <span className="vfc-wave" aria-hidden="true">
                    <i /><i /><i /><i /><i />
                  </span>
                  <span>{t("Đang nghe... bạn cứ nói câu hỏi nhé", "Listening... go ahead and ask your question")}</span>
                  <button type="button" onClick={voice.stopListening} className="vfc-listening-stop">
                    {t("Xong", "Done")}
                  </button>
                </div>
              )}
              <div className="vfc-input-wrap">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading}
                  className="vfc-attach"
                  aria-label={t("Gửi hình ảnh", "Send an image")}
                >
                  <PictureOutlined style={{ fontSize: 17 }} />
                </button>
                <input
                  value={voice.isListening && voice.interim ? voice.interim : inputValue}
                  readOnly={voice.isListening}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(inputValue);
                    }
                  }}
                  placeholder={voice.isListening ? t("Đang nghe bạn nói...", "Listening to you...") : isLiveChat ? t("Nhắn tin cho nhân viên...", "Message the support agent...") : t("Hỏi về dịch vụ, giá, kiểu tóc...", "Ask about services, prices, hairstyles...")}
                  disabled={isLoading}
                  className="vfc-input"
                />
                <button
                  type="button"
                  onClick={() => (voice.isListening ? voice.stopListening() : voice.startListening())}
                  disabled={isLoading || !voice.recognitionSupported}
                  className={`vfc-mic${voice.isListening ? " is-listening" : ""}`}
                  title={voice.recognitionSupported ? (voice.isListening ? t("Bấm để dừng nghe", "Click to stop listening") : t("Bấm để nói chuyện với trợ lý", "Click to talk to the assistant")) : t("Trình duyệt chưa hỗ trợ giọng nói (dùng Chrome hoặc Edge)", "Your browser doesn't support voice input (use Chrome or Edge)")}
                  aria-label={t("Nói chuyện với trợ lý bằng giọng nói", "Talk to the assistant by voice")}
                >
                  {renderMicIcon(18)}
                </button>
                <button
                  onClick={() => handleSendMessage(inputValue)}
                  disabled={!inputValue.trim() || isLoading}
                  className="vfc-send"
                  aria-label={t("Gửi", "Send")}
                >
                  <SendOutlined style={{ fontSize: 15 }} />
                </button>
              </div>
              <div className="vfc-foot-note">{t("Trợ lý AI có thể nhầm lẫn · Gọi hotline để xác nhận lịch", "The AI assistant can make mistakes · Call the hotline to confirm your booking")}</div>
            </div>
          )}
        </div>
      )}

      <style>{`
        .vfc-root {
          position: fixed;
          z-index: 999;
          font-family: "Be Vietnam Pro", "Inter", system-ui, sans-serif;
          --vfc-gold: #dfc08f;
          --vfc-gold-deep: #b38e5c;
          --vfc-bg: #130d08;
          --vfc-panel: #1b130c;
          --vfc-cream: #f3e7d3;
          --vfc-accent: #dfc08f;
        }

        /* ----- Nút mở chat ----- */
        .vfc-launcher {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 60px;
          height: 60px;
          padding: 0;
          border: none;
          outline: none;
          background: transparent;
          cursor: pointer;
          margin-left: auto;
        }
        .vfc-launcher-core {
          position: relative;
          z-index: 2;
          width: 58px;
          height: 58px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #1a1008;
          background: linear-gradient(135deg, #f3d9a4 0%, #dfc08f 45%, #b38e5c 100%);
          border: 2px solid rgba(255, 244, 220, 0.55);
          box-shadow: 0 10px 28px rgba(0, 0, 0, 0.55), 0 0 22px rgba(223, 192, 143, 0.35);
          transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.3s ease;
        }
        .vfc-launcher:hover .vfc-launcher-core {
          transform: scale(1.08) rotate(-6deg);
          box-shadow: 0 14px 34px rgba(0, 0, 0, 0.6), 0 0 30px rgba(223, 192, 143, 0.55);
        }
        .vfc-launcher-ring {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          border: 2px solid rgba(223, 192, 143, 0.7);
          animation: vfcPulse 2.4s ease-out infinite;
          z-index: 1;
        }
        .vfc-launcher-tip {
          position: absolute;
          right: 70px;
          top: 50%;
          transform: translateY(-50%) translateX(8px);
          white-space: nowrap;
          padding: 8px 14px;
          border-radius: 999px;
          background: rgba(20, 14, 9, 0.94);
          border: 1px solid rgba(223, 192, 143, 0.4);
          color: var(--vfc-cream);
          font-size: 12.5px;
          font-weight: 500;
          opacity: 0;
          pointer-events: none;
          transition: opacity 0.25s ease, transform 0.25s ease;
          box-shadow: 0 8px 22px rgba(0, 0, 0, 0.45);
        }
        .vfc-launcher:hover .vfc-launcher-tip {
          opacity: 1;
          transform: translateY(-50%) translateX(0);
        }
        @keyframes vfcPulse {
          0% { transform: scale(1); opacity: 0.75; }
          100% { transform: scale(1.65); opacity: 0; }
        }

        /* ----- Cửa sổ chat ----- */
        .vfc-window {
          width: 392px;
          height: 600px;
          max-height: 82vh;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          border-radius: 22px;
          background: var(--vfc-bg);
          border: 1px solid rgba(223, 192, 143, 0.34);
          box-shadow: 0 28px 70px rgba(0, 0, 0, 0.7), 0 0 0 1px rgba(0, 0, 0, 0.4);
          animation: vfcWindowIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
          transform-origin: bottom right;
        }
        .vfc-window.is-live {
          --vfc-accent: #6ee7b7;
        }
        @keyframes vfcWindowIn {
          from { opacity: 0; transform: translateY(18px) scale(0.96); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }

        /* Header */
        .vfc-header {
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 14px 14px 14px 16px;
          background:
            radial-gradient(circle at 12% 0%, rgba(223, 192, 143, 0.22) 0%, transparent 55%),
            linear-gradient(135deg, #2c1f13 0%, #170f09 100%);
          border-bottom: 1px solid rgba(223, 192, 143, 0.28);
        }
        .vfc-header-left {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }
        .vfc-header-avatar {
          width: 42px;
          height: 42px;
          border-radius: 50%;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #1a1008;
          background: linear-gradient(135deg, #f3d9a4, #b38e5c);
          box-shadow: 0 0 0 3px rgba(223, 192, 143, 0.2);
        }
        .vfc-header-avatar.is-live {
          background: linear-gradient(135deg, #6ee7b7, #059669);
          color: #04261b;
          box-shadow: 0 0 0 3px rgba(110, 231, 183, 0.22);
        }
        .vfc-header-text {
          min-width: 0;
        }
        .vfc-title {
          margin: 0;
          font-family: "Playfair Display", Georgia, serif;
          font-size: 17px;
          font-weight: 600;
          line-height: 1.2;
          color: #ffffff;
          letter-spacing: 0.2px;
          white-space: nowrap;
        }
        .vfc-status {
          margin: 3px 0 0;
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 11.5px;
          color: var(--vfc-accent);
          white-space: nowrap;
        }
        .vfc-status.is-muted {
          color: rgba(255, 255, 255, 0.55);
        }
        .vfc-status-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #4ade80;
          box-shadow: 0 0 8px #4ade80;
          flex-shrink: 0;
          animation: vfcBlink 2s ease-in-out infinite;
        }
        @keyframes vfcBlink {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.45; }
        }
        .vfc-header-actions {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
          position: relative;
          z-index: 5;
        }
        .vfc-icon-btn {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 1px solid rgba(223, 192, 143, 0.22);
          background: rgba(255, 255, 255, 0.05);
          color: #f1dcb4;
          font-size: 13px;
          cursor: pointer;
          outline: none;
          transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
        }
        .vfc-icon-btn:hover {
          background: rgba(223, 192, 143, 0.18);
          border-color: rgba(223, 192, 143, 0.55);
          color: #ffffff;
        }
        .vfc-icon-btn.is-danger {
          color: #fca5a5;
          border-color: rgba(248, 113, 113, 0.28);
        }
        .vfc-icon-btn.is-danger:hover {
          background: rgba(239, 68, 68, 0.2);
          border-color: rgba(248, 113, 113, 0.6);
          color: #fecaca;
        }

        /* Khu vực tin nhắn */
        .vfc-messages {
          flex: 1;
          overflow-y: auto;
          padding: 16px 14px 10px;
          display: flex;
          flex-direction: column;
          gap: 12px;
          background:
            radial-gradient(circle at 85% 0%, rgba(223, 192, 143, 0.07) 0%, transparent 45%),
            var(--vfc-bg);
          scroll-behavior: smooth;
        }
        .vfc-messages::-webkit-scrollbar { width: 5px; }
        .vfc-messages::-webkit-scrollbar-thumb {
          background: rgba(223, 192, 143, 0.28);
          border-radius: 4px;
        }

        .vfc-intro {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px 14px;
          border-radius: 14px;
          background: rgba(223, 192, 143, 0.08);
          border: 1px solid rgba(223, 192, 143, 0.24);
        }
        .vfc-intro-badge {
          width: 38px;
          height: 38px;
          border-radius: 12px;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--vfc-gold);
          background: rgba(223, 192, 143, 0.12);
          border: 1px solid rgba(223, 192, 143, 0.35);
        }
        .vfc-intro-title {
          font-family: "Playfair Display", Georgia, serif;
          font-size: 15px;
          font-weight: 600;
          color: #ffffff;
        }
        .vfc-intro-sub {
          margin-top: 2px;
          font-size: 12px;
          line-height: 1.5;
          color: rgba(255, 255, 255, 0.62);
        }

        .vfc-row {
          display: flex;
          align-items: flex-end;
          gap: 8px;
          width: 100%;
          animation: vfcMsgIn 0.32s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .vfc-row.is-user { justify-content: flex-end; }
        .vfc-row.is-bot { justify-content: flex-start; }
        @keyframes vfcMsgIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .vfc-avatar {
          width: 28px;
          height: 28px;
          border-radius: 50%;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 2px;
          color: var(--vfc-gold);
          background: #251a10;
          border: 1px solid rgba(223, 192, 143, 0.4);
        }
        .vfc-avatar.is-live {
          color: #6ee7b7;
          border-color: rgba(110, 231, 183, 0.5);
          background: rgba(5, 150, 105, 0.2);
        }

        .vfc-bubble {
          min-width: 0;
          max-width: 80%;
          padding: 10px 14px;
          font-size: 13.5px;
          line-height: 1.6;
          word-break: break-word;
        }
        .vfc-bubble.is-bot {
          background: #24190f;
          color: var(--vfc-cream);
          border: 1px solid rgba(223, 192, 143, 0.2);
          border-radius: 16px 16px 16px 4px;
          box-shadow: 0 6px 16px rgba(0, 0, 0, 0.28);
        }
        .vfc-bubble.is-user {
          color: #1c1209;
          font-weight: 500;
          background: linear-gradient(135deg, #f0d29b 0%, #dfc08f 50%, #c49d63 100%);
          border-radius: 16px 16px 4px 16px;
          box-shadow: 0 8px 18px rgba(0, 0, 0, 0.35);
        }
        .vfc-bubble.is-image {
          background: transparent;
          border: none;
          box-shadow: none;
          padding: 0;
        }
        .vfc-bubble img {
          display: block;
          max-width: 100%;
          max-height: 190px;
          border-radius: 14px;
          border: 1px solid rgba(223, 192, 143, 0.4);
          object-fit: contain;
        }
        .vfc-user-text {
          display: block;
          word-break: break-word;
        }

        /* Markdown trong tin nhắn của trợ lý */
        .vfc-md { font-size: 13.5px; color: var(--vfc-cream); }
        .vfc-md-h1, .vfc-md-h2, .vfc-md-h3 {
          font-family: "Playfair Display", Georgia, serif;
          font-weight: 600;
          color: #ffffff;
          margin: 8px 0 4px;
        }
        .vfc-md-h1 { font-size: 16px; }
        .vfc-md-h2 { font-size: 15px; }
        .vfc-md-h3 { font-size: 14px; }
        .vfc-md-p { margin: 0 0 6px; line-height: 1.65; }
        .vfc-md-ul, .vfc-md-ol { margin: 0 0 6px; padding-left: 18px; }
        .vfc-md-ul { list-style: disc; }
        .vfc-md-ol { list-style: decimal; }
        .vfc-md-li { margin: 0 0 3px; }
        .vfc-md-li::marker { color: var(--vfc-gold); }
        .vfc-md strong { color: #f6dfb0; font-weight: 700; }
        .vfc-md a.vfc-link {
          color: var(--vfc-gold);
          text-decoration: underline;
          text-underline-offset: 3px;
        }
        .vfc-md a.vfc-cta {
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 10px 0 4px;
          padding: 11px 18px;
          border-radius: 12px;
          font-weight: 700;
          font-size: 13px;
          letter-spacing: 0.6px;
          text-transform: uppercase;
          text-decoration: none;
          color: #1a1008;
          background: linear-gradient(135deg, #f3d9a4 0%, #dfc08f 50%, #b38e5c 100%);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.4);
          transition: transform 0.2s ease, filter 0.2s ease;
        }
        .vfc-md a.vfc-cta:hover {
          transform: translateY(-2px);
          filter: brightness(1.07);
          color: #1a1008;
        }

        /* Gợi ý nhanh */
        .vfc-quick {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 8px;
          margin: 2px 0 0 36px;
        }
        .vfc-chip {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 9px 11px;
          border-radius: 12px;
          text-align: left;
          font-family: inherit;
          font-size: 12px;
          line-height: 1.35;
          font-weight: 500;
          color: var(--vfc-cream);
          background: rgba(223, 192, 143, 0.07);
          border: 1px solid rgba(223, 192, 143, 0.28);
          cursor: pointer;
          outline: none;
          transition: all 0.22s ease;
        }
        .vfc-chip:hover {
          background: rgba(223, 192, 143, 0.2);
          border-color: var(--vfc-gold);
          color: #ffffff;
          transform: translateY(-1px);
        }
        .vfc-chip-icon {
          width: 24px;
          height: 24px;
          flex-shrink: 0;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 12px;
          color: var(--vfc-gold);
          background: rgba(223, 192, 143, 0.14);
        }

        /* Đang soạn tin */
        .vfc-typing {
          display: flex !important;
          align-items: center;
          gap: 5px;
          padding: 13px 16px !important;
        }
        .vfc-typing span {
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--vfc-gold);
          animation: vfcDot 1.2s ease-in-out infinite;
        }
        .vfc-typing span:nth-child(2) { animation-delay: 0.18s; }
        .vfc-typing span:nth-child(3) { animation-delay: 0.36s; }
        @keyframes vfcDot {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.45; }
          30% { transform: translateY(-5px); opacity: 1; }
        }

        /* Lịch sử */
        .vfc-history { gap: 10px; }
        .vfc-empty {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          color: rgba(255, 255, 255, 0.55);
          font-size: 13px;
        }
        .vfc-empty p { margin: 0; }
        .vfc-history-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 12px;
          border-radius: 14px;
          cursor: pointer;
          background: #1f160d;
          border: 1px solid rgba(223, 192, 143, 0.2);
          transition: background 0.2s ease, border-color 0.2s ease;
        }
        .vfc-history-item:hover {
          background: #2a1d11;
          border-color: rgba(223, 192, 143, 0.5);
        }
        .vfc-history-icon {
          width: 38px;
          height: 38px;
          border-radius: 50%;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--vfc-gold);
          background: rgba(223, 192, 143, 0.12);
          border: 1px solid rgba(223, 192, 143, 0.3);
        }
        .vfc-history-text { flex: 1; min-width: 0; }
        .vfc-history-title {
          margin: 0;
          font-size: 13.5px;
          font-weight: 600;
          color: #ffffff;
        }
        .vfc-history-date {
          margin: 2px 0 0;
          font-size: 11.5px;
          color: rgba(255, 255, 255, 0.5);
        }

        /* Ô nhập */
        .vfc-input-bar {
          flex-shrink: 0;
          padding: 10px 12px 8px;
          background: var(--vfc-panel);
          border-top: 1px solid rgba(223, 192, 143, 0.22);
        }
        .vfc-input-wrap {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 5px 5px 5px 8px;
          border-radius: 999px;
          background: #0f0a06;
          border: 1px solid rgba(223, 192, 143, 0.28);
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }
        .vfc-input-wrap:focus-within {
          border-color: var(--vfc-gold);
          box-shadow: 0 0 0 3px rgba(223, 192, 143, 0.16);
        }
        .vfc-attach {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          outline: none;
          background: transparent;
          color: rgba(223, 192, 143, 0.85);
          cursor: pointer;
          transition: background 0.2s ease, color 0.2s ease;
        }
        .vfc-attach:hover:not(:disabled) {
          background: rgba(223, 192, 143, 0.16);
          color: #ffffff;
        }
        .vfc-attach:disabled { opacity: 0.4; cursor: not-allowed; }
        .vfc-input {
          flex: 1;
          min-width: 0;
          border: none;
          outline: none;
          background: transparent;
          color: #ffffff;
          font-family: inherit;
          font-size: 13.5px;
          padding: 8px 4px;
        }
        .vfc-input::placeholder { color: rgba(255, 255, 255, 0.4); }
        .vfc-input:disabled { opacity: 0.6; }
        .vfc-send {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          outline: none;
          color: #1a1008;
          background: linear-gradient(135deg, #f3d9a4 0%, #dfc08f 50%, #b38e5c 100%);
          cursor: pointer;
          transition: transform 0.2s ease, filter 0.2s ease, opacity 0.2s ease;
        }
        .vfc-send:hover:not(:disabled) {
          transform: scale(1.08);
          filter: brightness(1.08);
        }
        .vfc-send:disabled { opacity: 0.35; cursor: not-allowed; }
        .vfc-window.is-live .vfc-send {
          background: linear-gradient(135deg, #6ee7b7, #059669);
          color: #04261b;
        }
        .vfc-foot-note {
          margin-top: 7px;
          text-align: center;
          font-size: 10.5px;
          color: rgba(255, 255, 255, 0.36);
        }

        @media (max-width: 480px) {
          .vfc-window {
            width: calc(100vw - 24px);
            height: 78vh;
          }
          .vfc-quick { margin-left: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .vfc-launcher-ring,
          .vfc-status-dot,
          .vfc-typing span { animation: none; }
        }
        /* ===== Chữ trắng sáng, nền sáng hơn cho dễ đọc ===== */
        .vfc-root { --vfc-cream: #ffffff; --vfc-bg: #1d140d; --vfc-panel: #241a11; }
        .vfc-window { background: #1d140d; }
        .vfc-messages {
          background:
            radial-gradient(circle at 85% 0%, rgba(223, 192, 143, 0.12) 0%, transparent 50%),
            #1d140d;
        }
        .vfc-bubble.is-bot {
          color: #ffffff;
          background: #33241a;
          border-color: rgba(223, 192, 143, 0.34);
        }
        .vfc-bubble.is-user {
          color: #ffffff;
          font-weight: 500;
          background: linear-gradient(135deg, #a67c3f 0%, #8c6732 55%, #735127 100%);
          border: 1px solid rgba(243, 217, 164, 0.5);
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
        }
        .vfc-user-text, .vfc-md, .vfc-md-p, .vfc-md-li, .vfc-md-ul, .vfc-md-ol { color: #ffffff; }
        .vfc-md strong { color: #ffe6b0; }
        .vfc-md a.vfc-link { color: #ffe0a3; }
        .vfc-md a.vfc-cta {
          color: #ffffff;
          background: linear-gradient(135deg, #b88a47 0%, #8c6732 100%);
          border: 1px solid rgba(243, 217, 164, 0.55);
          text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
        }
        .vfc-md a.vfc-cta:hover { color: #ffffff; }
        .vfc-chip { color: #ffffff; background: rgba(223, 192, 143, 0.14); border-color: rgba(223, 192, 143, 0.42); }
        .vfc-chip:hover { background: rgba(223, 192, 143, 0.28); }
        .vfc-intro-sub { color: rgba(255, 255, 255, 0.85); }
        .vfc-status.is-muted { color: rgba(255, 255, 255, 0.78); }
        .vfc-empty { color: rgba(255, 255, 255, 0.78); }
        .vfc-history-date { color: rgba(255, 255, 255, 0.72); }
        .vfc-history-item { background: #2a1d12; }
        .vfc-input-wrap { background: #170f09; }
        .vfc-input::placeholder { color: rgba(255, 255, 255, 0.6); }
        .vfc-attach { color: #f3d9a4; }
        .vfc-foot-note { color: rgba(255, 255, 255, 0.62); }
        .vfc-send { color: #ffffff; background: linear-gradient(135deg, #b88a47 0%, #8c6732 100%); }
        /* ===== Nhân vật trợ lý thò đầu ra chào khách ===== */
        .vfc-greet { display: contents; }
        .vfc-peek {
          position: absolute;
          right: -4px;
          bottom: 38px;
          width: 92px;
          height: 104px;
          z-index: 1;
          pointer-events: none;
          animation: vfcPeek 8s cubic-bezier(0.22, 1, 0.36, 1) both;
          filter: drop-shadow(0 6px 10px rgba(0, 0, 0, 0.45));
        }
        .vfc-wave-hand {
          transform-box: fill-box;
          transform-origin: 50% 100%;
          animation: vfcWave 0.7s ease-in-out 0.8s 9 alternate both;
        }
        @keyframes vfcPeek {
          0% { transform: translateY(76px); opacity: 0; }
          7% { transform: translateY(-5px); opacity: 1; }
          10% { transform: translateY(0); }
          90% { transform: translateY(0); opacity: 1; }
          100% { transform: translateY(76px); opacity: 0; }
        }
        @keyframes vfcWave {
          from { transform: rotate(-16deg); }
          to { transform: rotate(18deg); }
        }
        .vfc-greet-bubble {
          position: absolute;
          right: 84px;
          bottom: 78px;
          width: 244px;
          z-index: 3;
          display: flex;
          flex-direction: column;
          gap: 4px;
          padding: 13px 30px 13px 15px;
          text-align: left;
          font-family: inherit;
          color: #ffffff;
          background: #2d1f13;
          border: 1px solid rgba(223, 192, 143, 0.6);
          border-radius: 16px 16px 4px 16px;
          box-shadow: 0 14px 34px rgba(0, 0, 0, 0.55);
          cursor: pointer;
          outline: none;
          animation: vfcGreetBubble 8s cubic-bezier(0.22, 1, 0.36, 1) both;
          transform-origin: bottom right;
        }
        .vfc-greet-bubble strong {
          font-family: "Playfair Display", Georgia, serif;
          font-size: 14px;
          font-weight: 600;
          line-height: 1.35;
          color: #ffffff;
        }
        .vfc-greet-bubble span:not(.vfc-greet-close) {
          font-size: 12.5px;
          line-height: 1.5;
          color: rgba(255, 255, 255, 0.9);
        }
        .vfc-greet-bubble:hover {
          border-color: #dfc08f;
          background: #36261a;
        }
        .vfc-greet-close {
          position: absolute;
          top: 6px;
          right: 8px;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          line-height: 1;
          color: rgba(255, 255, 255, 0.75);
          background: rgba(255, 255, 255, 0.08);
        }
        .vfc-greet-close:hover {
          color: #ffffff;
          background: rgba(239, 68, 68, 0.5);
        }
        @keyframes vfcGreetBubble {
          0% { opacity: 0; transform: translateX(14px) scale(0.88); }
          14% { opacity: 1; transform: translateX(0) scale(1); }
          90% { opacity: 1; transform: translateX(0) scale(1); }
          100% { opacity: 0; transform: translateX(14px) scale(0.92); }
        }
        @media (max-width: 480px) {
          .vfc-greet-bubble { width: 210px; right: 76px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .vfc-wave-hand { animation: none; }
        }
        /* ===== Nhân vật thò đầu ra chào: cứ 3 giây 1 lần ===== */
        .vfc-peek {
          animation: vfcPeek 3s cubic-bezier(0.22, 1, 0.36, 1) infinite;
        }
        .vfc-wave-hand {
          animation: vfcWave 0.45s ease-in-out infinite alternate both;
        }
        @keyframes vfcPeek {
          0% { transform: translateY(78px); opacity: 0; }
          13% { transform: translateY(-6px); opacity: 1; }
          20% { transform: translateY(0); opacity: 1; }
          76% { transform: translateY(0); opacity: 1; }
          92% { transform: translateY(78px); opacity: 0; }
          100% { transform: translateY(78px); opacity: 0; }
        }
        .vfc-greet-bubble {
          animation: vfcGreetBubbleIn 0.5s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes vfcGreetBubbleIn {
          from { opacity: 0; transform: translateX(14px) scale(0.88); }
          to { opacity: 1; transform: translateX(0) scale(1); }
        }
        /* ===== Chu kỳ 5 giây: thò lên, nói từng chữ từ miệng, rút xuống ===== */
        .vfc-peek {
          animation: vfcPeek5 5s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes vfcPeek5 {
          0% { transform: translateY(78px); opacity: 0; }
          9% { transform: translateY(-6px); opacity: 1; }
          13% { transform: translateY(0); opacity: 1; }
          86% { transform: translateY(0); opacity: 1; }
          96% { transform: translateY(78px); opacity: 0; }
          100% { transform: translateY(78px); opacity: 0; }
        }
        .vfc-mouth-open {
          opacity: 0;
          transform-box: fill-box;
          transform-origin: center;
        }
        .vfc-peek.is-talking .vfc-mouth-smile { opacity: 0; }
        .vfc-peek.is-talking .vfc-mouth-open {
          animation: vfcTalk 0.24s steps(1) infinite alternate;
        }
        @keyframes vfcTalk {
          0% { opacity: 1; transform: scaleY(1); }
          100% { opacity: 1; transform: scaleY(0.35); }
        }

        /* Khung thoại: đuôi chỉ thẳng vào miệng nhân vật */
        .vfc-greet-bubble {
          right: 70px;
          bottom: 66px;
          width: 252px;
          display: block;
          padding: 13px 30px 13px 15px;
          border-radius: 16px 16px 4px 16px;
          animation: vfcBubbleLife 5s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .vfc-greet-bubble::before,
        .vfc-greet-bubble::after {
          content: "";
          position: absolute;
          clip-path: polygon(0 0, 100% 50%, 0 100%);
        }
        .vfc-greet-bubble::before {
          right: -28px;
          bottom: 8px;
          width: 28px;
          height: 20px;
          background: #dfc08f;
        }
        .vfc-greet-bubble::after {
          right: -25px;
          bottom: 10px;
          width: 26px;
          height: 16px;
          background: #2d1f13;
        }
        .vfc-greet-bubble:hover::after { background: #36261a; }
        .vfc-greet-sizer,
        .vfc-greet-live {
          display: flex;
          flex-direction: column;
          gap: 4px;
          text-align: left;
        }
        .vfc-greet-sizer { visibility: hidden; }
        .vfc-greet-live {
          position: absolute;
          left: 15px;
          right: 30px;
          top: 13px;
        }
        .vfc-greet-sizer strong,
        .vfc-greet-live strong {
          font-family: "Playfair Display", Georgia, serif;
          font-size: 14px;
          font-weight: 600;
          line-height: 1.35;
          color: #ffffff;
        }
        .vfc-greet-sizer > span,
        .vfc-greet-live > span {
          font-size: 12.5px;
          line-height: 1.5;
          color: rgba(255, 255, 255, 0.92);
        }
        .vfc-caret {
          display: inline-block;
          width: 1.5px;
          height: 1em;
          margin-left: 2px;
          vertical-align: -2px;
          background: #dfc08f;
          animation: vfcCaret 0.6s steps(1) infinite;
        }
        @keyframes vfcCaret {
          0%, 100% { opacity: 1; }
          50% { opacity: 0; }
        }
        @keyframes vfcBubbleLife {
          0% { opacity: 0; visibility: hidden; transform: translateX(10px) scale(0.9); }
          7% { opacity: 0; visibility: visible; transform: translateX(10px) scale(0.9); }
          13% { opacity: 1; visibility: visible; transform: translateX(0) scale(1); }
          84% { opacity: 1; visibility: visible; transform: translateX(0) scale(1); }
          92% { opacity: 0; visibility: hidden; transform: translateX(10px) scale(0.94); }
          100% { opacity: 0; visibility: hidden; }
        }
        @media (max-width: 480px) {
          .vfc-greet-bubble { width: 218px; right: 70px; }
        }
        /* ===== Thò lên ~4,5 giây rồi nghỉ 5 giây ===== */
        .vfc-peek {
          animation: vfcPeek45 4.5s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes vfcPeek45 {
          0% { transform: translateY(78px); opacity: 0; }
          11% { transform: translateY(-6px); opacity: 1; }
          16% { transform: translateY(0); opacity: 1; }
          86% { transform: translateY(0); opacity: 1; }
          100% { transform: translateY(78px); opacity: 0; }
        }
        .vfc-greet-bubble {
          animation: vfcBubble45 4.5s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        @keyframes vfcBubble45 {
          0% { opacity: 0; visibility: hidden; transform: translateX(10px) scale(0.9); }
          8% { opacity: 0; visibility: visible; transform: translateX(10px) scale(0.9); }
          15% { opacity: 1; visibility: visible; transform: translateX(0) scale(1); }
          84% { opacity: 1; visibility: visible; transform: translateX(0) scale(1); }
          94% { opacity: 0; visibility: hidden; transform: translateX(10px) scale(0.94); }
          100% { opacity: 0; visibility: hidden; }
        }
        /* ===== Trợ lý giọng nói: micro, loa, sóng âm ===== */
        .vfc-icon-btn.is-active {
          background: rgba(223, 192, 143, 0.28);
          border-color: #dfc08f;
          color: #ffffff;
        }
        .vfc-icon-btn.is-speaking {
          animation: vfcSpeakPulse 1s ease-in-out infinite;
        }
        @keyframes vfcSpeakPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(223, 192, 143, 0.55); }
          50% { box-shadow: 0 0 0 6px rgba(223, 192, 143, 0); }
        }
        .vfc-mic {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          flex-shrink: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          outline: none;
          background: transparent;
          color: #f3d9a4;
          cursor: pointer;
          transition: background 0.2s ease, color 0.2s ease;
        }
        .vfc-mic:hover:not(:disabled) {
          background: rgba(223, 192, 143, 0.2);
          color: #ffffff;
        }
        .vfc-mic:disabled { opacity: 0.35; cursor: not-allowed; }
        .vfc-mic.is-listening {
          color: #ffffff;
          background: linear-gradient(135deg, #e25555, #b32d2d);
          animation: vfcMicPulse 1.2s ease-out infinite;
        }
        @keyframes vfcMicPulse {
          0% { box-shadow: 0 0 0 0 rgba(226, 85, 85, 0.6); }
          100% { box-shadow: 0 0 0 12px rgba(226, 85, 85, 0); }
        }
        .vfc-listening-bar {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 8px 12px;
          margin-bottom: 8px;
          border-radius: 12px;
          background: rgba(226, 85, 85, 0.14);
          border: 1px solid rgba(248, 113, 113, 0.42);
          color: #ffffff;
          font-size: 12.5px;
        }
        .vfc-listening-bar > span:nth-child(2) { flex: 1; }
        .vfc-wave {
          display: flex;
          align-items: center;
          gap: 3px;
          height: 18px;
        }
        .vfc-wave i {
          display: block;
          width: 3px;
          height: 100%;
          border-radius: 2px;
          background: #fca5a5;
          transform-origin: center;
          animation: vfcWaveBar 0.9s ease-in-out infinite;
        }
        .vfc-wave i:nth-child(2) { animation-delay: 0.12s; }
        .vfc-wave i:nth-child(3) { animation-delay: 0.24s; }
        .vfc-wave i:nth-child(4) { animation-delay: 0.36s; }
        .vfc-wave i:nth-child(5) { animation-delay: 0.48s; }
        @keyframes vfcWaveBar {
          0%, 100% { transform: scaleY(0.25); }
          50% { transform: scaleY(1); }
        }
        .vfc-listening-stop {
          padding: 4px 12px;
          border-radius: 999px;
          border: 1px solid rgba(255, 255, 255, 0.4);
          background: rgba(255, 255, 255, 0.1);
          color: #ffffff;
          font-family: inherit;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }
        .vfc-listening-stop:hover { background: rgba(255, 255, 255, 0.22); }
        /* ===== Chọn giọng đọc ===== */
        .vfc-voice-pill {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 8px;
          font-size: 11.5px;
          color: rgba(255, 255, 255, 0.78);
        }
        .vfc-voice-pill span { margin-right: 2px; }
        .vfc-voice-pill button {
          padding: 4px 11px;
          border-radius: 999px;
          font-family: inherit;
          font-size: 11.5px;
          font-weight: 600;
          color: #ffffff;
          background: rgba(223, 192, 143, 0.1);
          border: 1px solid rgba(223, 192, 143, 0.32);
          cursor: pointer;
          outline: none;
          transition: all 0.2s ease;
        }
        .vfc-voice-pill button:hover { background: rgba(223, 192, 143, 0.24); }
        .vfc-voice-pill button.is-on {
          background: linear-gradient(135deg, #b88a47 0%, #8c6732 100%);
          border-color: rgba(243, 217, 164, 0.6);
        }
        /* ===== Sửa header bị chật: chữ không đè lên các nút ===== */
        .vfc-header {
          padding: 12px 12px 12px 14px;
          gap: 8px;
        }
        .vfc-header-left {
          flex: 1 1 auto;
          min-width: 0;
          gap: 10px;
        }
        .vfc-header-avatar {
          width: 38px;
          height: 38px;
        }
        .vfc-header-text {
          flex: 1 1 auto;
          min-width: 0;
          overflow: hidden;
        }
        .vfc-title {
          font-size: 15.5px;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .vfc-status {
          font-size: 11px;
          overflow: hidden;
          white-space: nowrap;
        }
        .vfc-header-actions {
          gap: 4px;
          flex: 0 0 auto;
        }
        .vfc-icon-btn {
          width: 30px;
          height: 30px;
        }
      `}</style>
    </div>
  );
};

export default ChatWidget;