import { Server } from "socket.io";

let io;

export const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: ["http://localhost:5173", "http://localhost:3000"],
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      credentials: true,
    },
  });

  io.on("connection", (socket) => {
    console.log("Socket client connected:", socket.id);

    // Client tham gia room theo ID tài khoản để nhận thông báo cá nhân
    socket.on("join_user_room", (userId) => {
      if (userId) {
        const roomName = `user_${userId}`;
        socket.join(roomName);
        console.log(`Socket ${socket.id} joined room ${roomName}`);
      }
    });

    // ====== LIVE CHAT EVENTS ======

    // 1. Khách hàng tham gia phòng chat dựa vào sessionId
    socket.on("join_chat_session", (sessionId) => {
      if (sessionId) {
        socket.join(`chat_${sessionId}`);
        console.log(`Socket ${socket.id} joined chat session: ${sessionId}`);
      }
    });

    // 2. Lễ tân/Admin tham gia phòng chung để nhận yêu cầu hỗ trợ mới
    socket.on("join_admin_room", () => {
      socket.join("admin_support_room");
      console.log(`Admin/Receptionist ${socket.id} joined support room`);
    });

    // 3. Khách hàng yêu cầu gặp nhân viên (Handoff)
    socket.on("request_human_support", async (data) => {
      try {
        const { Conversation, Message, ConversationLog } = await import("../../models/index.js");
        const { sessionId, customerName, history } = data;
        
        // Tìm hoặc tạo Conversation
        let [conversation, created] = await Conversation.findOrCreate({
          where: { sessionId },
          defaults: { customerName: customerName || "Khách vãng lai", status: "ACTIVE" }
        });

        // Cập nhật lại tên nếu có tên thật (khác tên mặc định cũ)
        const defaultNames = ["Khách web", "Khách vãng lai"];
        const hasRealName = customerName && !defaultNames.includes(customerName);
        const currentIsDefault = defaultNames.includes(conversation.customerName);

        if (!created) {
          if (conversation.status === "CLOSED") conversation.status = "ACTIVE";
          // Ghi đè tên nếu vừa có tên thật, hoặc tên cũ vẫn là mặc định
          if (hasRealName || (customerName && currentIsDefault)) {
            conversation.customerName = customerName;
          }
          await conversation.save();
        }

        // Lưu lịch sử AI chat trước đó
        if (created && history && history.length > 0) {
           const messagesData = history.map(msg => ({
             conversationId: conversation.id,
             senderRole: msg.role === "user" ? "user" : "model",
             content: msg.content
           }));
           await Message.bulkCreate(messagesData);
           
           // Log: Khách hàng yêu cầu
           const log = await ConversationLog.create({
             conversationId: conversation.id,
             actionTitle: "Khách hàng yêu cầu hỗ trợ trực tiếp",
             note: "Khách hàng đã chuyển từ Chat AI sang kết nối với nhân viên.",
             performedBy: conversation.customerName || "Khách hàng"
           });
           
           io.to("admin_support_room").emit("new_conversation_log", { sessionId: conversation.sessionId, log });
        }

        // Thông báo cho toàn bộ Admin đang online biết có yêu cầu mới
        io.to("admin_support_room").emit("new_support_request", {
          conversationId: conversation.id,
          sessionId: conversation.sessionId,
          customerName: conversation.customerName,
          status: conversation.status,
          createdAt: conversation.createdAt
        });

      } catch (error) {
        console.error("Lỗi request_human_support:", error);
      }
    });

    // 4. Gửi tin nhắn (Khách -> Admin HOẶC Admin -> Khách)
    socket.on("send_chat_message", async (data) => {
      try {
        const { Conversation, Message, ConversationLog } = await import("../../models/index.js");
        const { sessionId, senderRole, content } = data; // senderRole: 'user' hoặc 'admin'
        
        const conversation = await Conversation.findOne({ where: { sessionId } });
        if (!conversation) return;

        // Kiểm tra xem đây có phải là tin nhắn đầu tiên của admin không
        if (senderRole === "admin") {
           const adminMsgCount = await Message.count({ 
             where: { conversationId: conversation.id, senderRole: "admin" } 
           });
           if (adminMsgCount === 0) {
             const log = await ConversationLog.create({
               conversationId: conversation.id,
               actionTitle: "Bắt đầu hỗ trợ",
               note: "Nhân viên đã tiếp nhận và phản hồi tin nhắn đầu tiên.",
               performedBy: data.performedBy || "Quản trị viên/Lễ tân"
             });
             io.to("admin_support_room").emit("new_conversation_log", { sessionId, log });
           }
        }

        // Lưu vào DB
        const savedMsg = await Message.create({
          conversationId: conversation.id,
          senderRole,
          content
        });

        // Phát lại tin nhắn cho cả phòng (gồm Khách và các Admin đang theo dõi session này)
        // Lưu ý: Admin khi mở chi tiết 1 chat thì cũng cần emit join_chat_session(sessionId)
        io.to(`chat_${sessionId}`).emit("receive_chat_message", savedMsg);
        
        // Cập nhật lên danh sách chat chung của Admin
        io.to("admin_support_room").emit("chat_updated", {
          sessionId,
          lastMessage: savedMsg
        });
      } catch (error) {
        console.error("Lỗi send_chat_message:", error);
      }
    });

    // Kết thúc cuộc trò chuyện - cập nhật DB + thông báo cả 2 phía
    socket.on("end_conversation", async (data) => {
      try {
        const { Conversation, ConversationLog } = await import("../../models/index.js");
        const { sessionId, endedBy } = data; // endedBy: "admin" | "customer"

        const conversation = await Conversation.findOne({ where: { sessionId } });
        if (!conversation) return;

        // Cập nhật trạng thái CLOSED trong DB
        conversation.status = "CLOSED";
        await conversation.save();

        const performedBy = endedBy === "admin" ? (data.performedBy || "Quản trị viên/Lễ tân") : (conversation.customerName || "Khách hàng");
        const note = endedBy === "admin" ? "Cuộc trò chuyện đã được đánh dấu hoàn tất." : "Khách hàng đã chủ động kết thúc cuộc trò chuyện.";

        // Ghi log tự động
        const log = await ConversationLog.create({
           conversationId: conversation.id,
           actionTitle: "Kết thúc cuộc trò chuyện",
           note,
           performedBy
        });
        
        io.to("admin_support_room").emit("new_conversation_log", { sessionId, log });

        // Thông báo cho khách hàng (room của session)
        io.to(`chat_${sessionId}`).emit("conversation_ended", {
          sessionId,
          message: "Cuộc trò chuyện đã kết thúc. Cảm ơn bạn đã liên hệ với Vintage Fade Barber!"
        });

        // Thông báo riêng cho admin room (khác event để admin không nhận 2 lần)
        io.to("admin_support_room").emit("conversation_closed", { sessionId });

        console.log(`Conversation ${sessionId} ended and saved as CLOSED.`);
      } catch (error) {
        console.error("Lỗi end_conversation:", error);
      }
    });

    socket.on("disconnect", () => {
      console.log("Socket client disconnected:", socket.id);
    });
  });

  return io;
};

export const getIO = () => {
  if (!io) {
    throw new Error("Socket.IO chưa được khởi tạo!");
  }
  return io;
};
