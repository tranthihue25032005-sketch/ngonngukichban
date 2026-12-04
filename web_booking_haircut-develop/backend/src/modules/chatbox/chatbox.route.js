import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { 
  askChatbot, 
  getConversations, 
  getMessages, 
  deleteConversation, 
  deletePublicConversation, 
  getConversationLogs, 
  uploadImage 
} from "./chatbox.controller.js";
import { authenticate, authorize } from "../../middlewares/auth.middleware.js";
import { USER_ROLES } from "../../lib/constants.js";

const router = express.Router();

// Cấu hình multer
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const dir = path.join(process.cwd(), 'public/uploads/chat');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'chat-' + uniqueSuffix + path.extname(file.originalname));
  }
});
const upload = multer({ storage: storage });

// Khách hàng gửi tin nhắn cho AI
router.post("/ask", askChatbot);

// Routes cho Admin/Receptionist
router.get("/conversations", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), getConversations);
router.get("/conversations/:sessionId/messages", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), getMessages);
router.delete("/conversations/:sessionId", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), deleteConversation);
router.get("/conversations/:sessionId/logs", authenticate, authorize(USER_ROLES.ADMIN, USER_ROLES.RECEPTIONIST), getConversationLogs);

// Route public cho khách hàng
router.get("/public/conversations/:sessionId/messages", getMessages);
router.delete("/public/conversations/:sessionId", deletePublicConversation);
router.post("/upload-image", upload.single('image'), uploadImage);

export default router;
