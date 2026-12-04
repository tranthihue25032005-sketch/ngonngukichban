import { Router } from "express";
import * as controller from "./ai.controller.js";
// import { authenticate } from "../../middlewares/auth.js"; // Optional: auth middleware

const router = Router();

// Endpoint for analyzing face shape from an image
router.post("/analyze-face", controller.analyzeFace);

// Endpoint for AI virtual hairstyle try-on directly onto the user's portrait
router.post("/try-on-hairstyle", controller.tryOnHairstyle);

// Endpoint chuyển văn bản thành giọng nói cho trợ lý ảo (chị Google / Gemini)
router.post("/tts", controller.textToSpeech);

export default router;
