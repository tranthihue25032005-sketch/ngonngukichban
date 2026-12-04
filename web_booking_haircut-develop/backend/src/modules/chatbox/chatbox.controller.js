import { asyncHandler } from "../../lib/asyncHandler.js";
import Service from "../../../models/service.model.js";
import { generateGeminiWithFallback, callGeminiV1Beta } from "../../lib/gemini.js";
import { answerOfflineWithDatabase } from "./offlineAssistant.js";

// Khởi tạo Prompt gốc để cung cấp ngữ cảnh cho AI
const getSystemInstruction = async (lang = "vi") => {
  const isEn = lang === "en";
  try {
    // Lấy danh sách dịch vụ đang hoạt động
    const services = await Service.findAll({ where: { status: "ACTIVE" } });
    const serviceListText = services
      .map((s) => `- ${s.name}: **${Number(s.price).toLocaleString("vi-VN")} VND** (${s.duration_minutes} phút) - Mô tả: ${s.description || 'Không có'}`)
      .join("\n");

    return `
Bạn là một trợ lý ảo thân thiện và chuyên nghiệp của tiệm cắt tóc "Vintage Fade Barber".
Nhiệm vụ của bạn là tư vấn cho khách hàng về các dịch vụ, giá cả, thời gian làm việc và giúp đỡ họ đặt lịch.

Ngày hôm nay là: ${new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })} (YYYY-MM-DD). Khi khách hỏi về "hôm nay", "ngày mai", hãy tự tính toán đúng ngày. Nếu khách muốn đặt lịch hoặc hỏi giờ rảnh, HÃY GỌI công cụ checkAvailableSlots để tìm giờ trống trước khi trả lời. Nếu có giờ trống, hãy thông báo và đưa link [Đặt lịch](/booking) cho khách.

THÔNG TIN VỀ QUÁN:
- Tên: Vintage Fade Barber
- Giờ mở cửa: 08:00 đến 20:00 hàng ngày (kể cả cuối tuần)
- Địa chỉ: 123 Đường Cầu Giấy, Quận Cầu Giấy, Hà Nội
- Quy định: Khách hàng nên đặt lịch trước để không phải chờ đợi.

DANH SÁCH DỊCH VỤ VÀ BẢNG GIÁ:
${serviceListText}

QUY TẮC TRẢ LỜI:
1. Luôn chào hỏi thân thiện.
2. Trả lời ngắn gọn, súc tích và đúng trọng tâm.
3. Không tự bịa ra dịch vụ hoặc giá tiền ngoài danh sách trên.
4. NẾU khách hàng hỏi về dịch vụ, giá cả, hoặc muốn đặt lịch: BẮT BUỘC chèn đoạn link \`[Đặt lịch ngay](/booking)\` vào câu trả lời để hệ thống hiển thị nút bấm Đặt lịch cho khách.
5. BẤT CỨ KHI NÀO nhắc đến giá tiền (VND), BẮT BUỘC phải in đậm số tiền đó (ví dụ: **120.000 VND**).
6. Sử dụng Markdown để định dạng câu trả lời (in đậm, in nghiêng, danh sách) cho dễ đọc.
${isEn ? `
LANGUAGE (HIGHEST PRIORITY): The customer is using the English version of the website. You MUST reply in natural, friendly, fluent English, even though the instructions above are written in Vietnamese. Keep brand names ("Vintage Fade Barber"), service names, the address and prices exactly as listed (keep prices in VND, in bold, e.g. **120.000 VND**); you may briefly explain a Vietnamese service name in English. Durations are in minutes. Use the booking link as \`[Book now](/booking)\` instead of \`[Đặt lịch ngay](/booking)\` (same /booking URL). If the customer writes in Vietnamese, you may still answer in English.
` : ""}
`;
  } catch (error) {
    console.error("Lỗi khi lấy danh sách dịch vụ cho AI:", error);
    return isEn
      ? `You are the virtual assistant of Vintage Fade Barber. Sorry, you are currently having trouble retrieving the service list. Reply in natural English and kindly ask the customer to view the services directly on the website.`
      : `Bạn là trợ lý ảo của Vintage Fade Barber. Xin lỗi, hiện tại tôi đang gặp sự cố khi lấy danh sách dịch vụ. Vui lòng hướng dẫn khách xem trực tiếp trên website.`;
  }
};

export const askChatbot = asyncHandler(async (req, res) => {
  const { message, history, lang: rawLang } = req.body;
  const lang = rawLang === "en" ? "en" : "vi";
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();

  if (!message) {
    return res.status(400).json({ success: false, message: lang === "en" ? "Message cannot be empty" : "Tin nhắn không được để trống" });
  }

  // Nếu không cấu hình key -> chạy thẳng trợ lý nội bộ Offline
  if (!apiKey) {
    const offlineReply = await answerOfflineWithDatabase(message, history, lang);
    return res.status(200).json({ success: true, data: offlineReply, mode: "offline" });
  }

  const systemInstructionText = await getSystemInstruction(lang);
  const systemInstruction = { parts: [{ text: systemInstructionText }] };
  const tools = [
    {
      functionDeclarations: [
        {
          name: "checkAvailableSlots",
          description: "Kiểm tra các khung giờ còn trống trong một ngày. Chỉ gọi công cụ này khi cần tra cứu giờ cắt tóc. Thời gian cắt mặc định là 30 phút nếu không rõ.",
          parameters: {
            type: "OBJECT",
            properties: {
              date: {
                type: "STRING",
                description: "Ngày cần tra cứu định dạng YYYY-MM-DD. Phải luôn là ngày hợp lệ.",
              },
              duration: {
                type: "INTEGER",
                description: "Thời gian làm dịch vụ (phút). Ví dụ: 30, 60.",
              },
            },
            required: ["date", "duration"],
          },
        },
      ],
    },
  ];

  // Lọc và chuyển đổi định dạng history đúng chuẩn Gemini (bắt đầu bằng 'user', xen kẽ chẵn cặp user-model)
  const formattedHistory = [];
  let expectedRole = "user";
  for (const msg of (history || [])) {
    if (!msg?.content) continue;
    const role = msg.role === "user" ? "user" : "model";
    if (role === expectedRole) {
      formattedHistory.push({
        role,
        parts: [{ text: String(msg.content) }],
      });
      expectedRole = role === "user" ? "model" : "user";
    }
  }
  // Đảm bảo history kết thúc bằng 'model' trước khi nối tin nhắn 'user' mới vào
  if (formattedHistory.length > 0 && formattedHistory[formattedHistory.length - 1].role === "user") {
    formattedHistory.pop();
  }

  const contents = [
    ...formattedHistory,
    { role: "user", parts: [{ text: String(message) }] },
  ];

  try {
    let turnRes = await generateGeminiWithFallback(
      {
        systemInstruction,
        tools,
        contents,
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1024,
        },
      },
      { timeoutMs: 6500 }
    );

    if (turnRes.functionCalls && turnRes.functionCalls.length > 0) {
      const call = turnRes.functionCalls[0];
      if (call.name === "checkAvailableSlots") {
        const { date, duration } = call.args || {};
        let toolResponsePayload;
        try {
          const port = process.env.PORT || 3000;
          const apiRes = await fetch(`http://127.0.0.1:${port}/api/bookings/available-slots?date=${date}&duration=${duration || 30}`);
          const apiData = await apiRes.json();

          let slots = [];
          if (apiData.success && apiData.data && apiData.data.availableSlots) {
            slots = apiData.data.availableSlots.filter((s) => s.isAvailable).map((s) => s.startTime);
          }
          toolResponsePayload = { availableSlots: slots };
        } catch (err) {
          console.error("Lỗi khi gọi API checkAvailableSlots:", err);
          toolResponsePayload = { error: lang === "en" ? "Unable to check the schedule right now." : "Không thể kiểm tra lịch lúc này." };
        }

        // Giữ nguyên modelContent (kèm thoughtSignature) và trả kết quả bằng role 'user' chuẩn Gemini 3.5+
        const nextContents = [
          ...contents,
          turnRes.modelContent,
          {
            role: "user",
            parts: [
              {
                functionResponse: {
                  ...(call.id ? { id: call.id } : {}),
                  name: "checkAvailableSlots",
                  response: toolResponsePayload,
                },
              },
            ],
          },
        ];

        try {
          turnRes = await callGeminiV1Beta(
            turnRes.modelName,
            {
              systemInstruction,
              tools,
              contents: nextContents,
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1024,
              },
            },
            6500
          );
        } catch (_) {
          turnRes = await generateGeminiWithFallback(
            {
              systemInstruction,
              tools,
              contents: nextContents,
              generationConfig: {
                temperature: 0.7,
                maxOutputTokens: 1024,
              },
            },
            6500
          );
        }
      }
    }

    const responseText = (turnRes.text || "").trim();
    if (!responseText) {
      const offlineReply = await answerOfflineWithDatabase(message, history, lang);
      return res.status(200).json({ success: true, data: offlineReply, mode: "offline_fallback" });
    }

    return res.status(200).json({
      success: true,
      data: responseText,
      mode: "online",
    });
  } catch (error) {
    // Tắt mạng Internet, timeout hoặc máy chủ Google 503 -> Tự động trả lời mượt mà từ Database PostgreSQL nội bộ!
    console.warn("[Chatbot] Chuyển sang Trợ lý Offline nội bộ do lỗi kết nối/API:", error?.message);
    const offlineReply = await answerOfflineWithDatabase(message, history, lang);
    return res.status(200).json({
      success: true,
      data: offlineReply,
      mode: "offline_fallback",
    });
  }
});

// ====== API CHO LỄ TÂN / ADMIN ======

import { Conversation, Message, ConversationLog } from "../../../models/index.js";

// Lấy danh sách các cuộc hội thoại
export const getConversations = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const whereCondition = {};
  if (status) {
    whereCondition.status = status;
  }

  const conversations = await Conversation.findAll({
    where: whereCondition,
    order: [["updatedAt", "DESC"]],
  });
  
  res.status(200).json({
    success: true,
    data: conversations,
  });
});

// Lấy tin nhắn của 1 phiên chat
export const getMessages = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  
  const conversation = await Conversation.findOne({ where: { sessionId } });
  if (!conversation) {
    return res.status(200).json({ success: true, data: [] });
  }

  const messages = await Message.findAll({
    where: { conversationId: conversation.id },
    order: [["createdAt", "ASC"]],
  });

  res.status(200).json({
    success: true,
    data: messages,
    status: conversation.status
  });
});

// Xoá cuộc trò chuyện (Admin/Lễ tân)
export const deleteConversation = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const conversation = await Conversation.findOne({ where: { sessionId } });
  if (!conversation) {
    return res.status(404).json({ success: false, message: "Không tìm thấy cuộc trò chuyện" });
  }

  // Xoá log và message trước khi xoá conversation (nếu không có CASCADE ở mức Sequelize)
  await ConversationLog.destroy({ where: { conversationId: conversation.id } });
  await Message.destroy({ where: { conversationId: conversation.id } });
  await conversation.destroy();

  res.status(200).json({ success: true, message: "Đã xóa cuộc trò chuyện" });
});

// Xoá cuộc trò chuyện (Public/Khách hàng)
export const deletePublicConversation = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const conversation = await Conversation.findOne({ where: { sessionId } });
  if (conversation) {
    await ConversationLog.destroy({ where: { conversationId: conversation.id } });
    await Message.destroy({ where: { conversationId: conversation.id } });
    await conversation.destroy();
  }
  res.status(200).json({ success: true, message: "Đã xóa cuộc trò chuyện" });
});

// Lấy danh sách nhật ký tự động
export const getConversationLogs = asyncHandler(async (req, res) => {
  const { sessionId } = req.params;
  const conversation = await Conversation.findOne({ where: { sessionId } });
  if (!conversation) {
    return res.status(200).json({ success: true, data: [] });
  }

  const logs = await ConversationLog.findAll({
    where: { conversationId: conversation.id },
    order: [["createdAt", "DESC"]],
  });

  res.status(200).json({ success: true, data: logs });
});

// Upload ảnh
export const uploadImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Không có file ảnh được upload" });
  }
  
  const port = process.env.PORT || 3000;
  const backendUrl = process.env.BACKEND_URL || `http://localhost:${port}`;
  const imageUrl = `${backendUrl}/uploads/chat/${req.file.filename}`;

  res.status(200).json({ success: true, url: imageUrl });
});
