import { asyncHandler } from "../../lib/asyncHandler.js";
import { synthesizeSpeech } from "../../lib/tts.js";
import FaceAnalysis from "../../../models/faceAnalysis.model.js";
import {
  generateGeminiWithFallback,
  generateHairstyleTryOnImage,
} from "../../lib/gemini.js";

export const analyzeFace = asyncHandler(async (req, res) => {
  const { imageUrl, lang: rawLang } = req.body;
  const isEn = rawLang === "en";
  
  if (!imageUrl) {
    return res.status(400).json({
      message: isEn ? "Please provide an image" : "Vui lòng cung cấp hình ảnh",
    });
  }

  try {
    // Tách phần base64 nếu imageUrl có prefix "data:image/jpeg;base64,"
    const base64Data = imageUrl.replace(/^data:image\/\w+;base64,/, "");
    
    const availableStyles = [
      { id: 1, name: "Pompadour Fade", image: "/img/hairstyles/1.jpg", desc: "Mái vuốt dựng cao, hai bên fade thấp/trung bình", descEn: "High-volume styled top with a low to mid fade on the sides" },
      { id: 2, name: "Side Part 7/3", image: "/img/hairstyles/2.jpg", desc: "Rẽ ngôi 7/3 tự nhiên, hai bên cắt gọn", descEn: "Natural 7/3 side part with neatly trimmed sides" },
      { id: 3, name: "Classic Side Part", image: "/img/hairstyles/3.jpg", desc: "Rẽ ngôi cổ điển, tóc chải gọn, phong cách lịch lãm", descEn: "Timeless side part combed neatly for a refined, gentlemanly look" },
      { id: 4, name: "Textured Crop / French Crop xoăn", image: "/img/hairstyles/4.jpg", desc: "Mái ngắn, tóc trên được tạo texture và hơi xoăn", descEn: "Short fringe with textured, lightly curled hair on top" },
      { id: 5, name: "Ivy League", image: "/img/hairstyles/5.jpg", desc: "Gần giống Side Part nhưng tóc ngắn hơn, phong cách doanh nhân", descEn: "Similar to a side part but shorter, with a clean executive style" },
      { id: 6, name: "French Crop", image: "/img/hairstyles/6.jpg", desc: "Mái ngang ngắn, hai bên fade cao, kiểu đang rất phổ biến", descEn: "Short horizontal fringe with a high fade on the sides — a trending favorite" },
      { id: 7, name: "Curly Mullet Fade", image: "/img/hairstyles/7.jpg", desc: "Hai bên fade, phần gáy để dài hơn, tóc xoăn", descEn: "Faded sides with a longer curly back for an edgy modern silhouette" },
      { id: 8, name: "Buzz Cut Fade", image: "/img/hairstyles/8.jpg", desc: "Đầu đinh kết hợp fade, cực ngắn và gọn", descEn: "Ultra-short buzz cut blended with a clean skin fade" },
      { id: 9, name: "Textured Quiff", image: "/img/hairstyles/9.jpg", desc: "Mái dựng nhẹ, có texture, hai bên fade thấp", descEn: "Lightly lifted textured front with a low taper fade on the sides" }
    ];

    const catalogString = JSON.stringify(availableStyles.map(s => ({ id: s.id, name: s.name, description: isEn ? s.descEn : s.desc })));
    const outputLang = isEn ? "English" : "Vietnamese";

    const prompt = `You are an expert hairstylist and face shape analyzer. Analyze the provided image of a person's face. 
    0. First, check if the image contains a clear human face. If it does NOT (e.g., it's an object, animal, landscape, cartoon, completely obscured, or too blurry), set "isValidFace" to false and provide a reason in "invalidReason" (in ${outputLang}). If it IS a valid human face, set "isValidFace" to true and "invalidReason" to "".
    1. Determine the face shape (OVAL, ROUND, SQUARE, HEART, DIAMOND, LONG).
    2. Provide a confidence score between 0.80 and 0.99 for your face shape analysis.
    3. Provide 2 distinct facial characteristics of the person in the image (in ${outputLang}). Example: ${isEn ? '"Broad forehead, angular jawline"' : '"Trán rộng, xương hàm góc cạnh"'}. Return as an array of strings.
    4. Provide a personalized hairstyle and salon service suggestion based on their face shape (in ${outputLang}). 
       IMPORTANT: You MUST advise the customer on WHICH SALON SERVICES they should choose when booking that best suit their face and the recommended styles. 
       CRITICAL: You MUST ONLY recommend services from this EXACT list: 
       - Cắt tóc nam
       - Cắt trẻ em
       - Uốn tiêu chuẩn
       - Uốn cao cấp
       - Uốn prem lock
       - Uốn xu hướng
       - Ép side
       - Nhuộm màu tiêu chuẩn
       - Nhuộm thời trang
       - Nhuộm xu hướng
       - Nhuộm phủ bạc
       - Tẩy
       - Gội thư giãn
       - Gội thư giãn cổ vai gáy
       - Lấy ráy tai
       - Chăm sóc da mặt
       - Dưỡng tóc phục hồi lipid bond
       Do NOT invent or suggest any other services (e.g., do not say "Cắt tạo kiểu" or "Uốn phồng" unless mapping them directly to "Cắt tóc nam" or "Uốn tiêu chuẩn"). 
       Example: ${isEn ? '"With a square face, you should book Cắt tóc nam (Men\'s Haircut) paired with Uốn tiêu chuẩn (Standard Perm)..."' : '"Với khuôn mặt vuông, bạn nên chọn gói Cắt tóc nam kết hợp Uốn tiêu chuẩn..."'}
    5. Recommend exactly 8 distinct men's hairstyles. IMPORTANT: You MUST select EXACTLY 8 hairstyles from the following catalog:
       ${catalogString}
       Do NOT invent new hairstyles.
       Assign suitability scores so that:
       - 3 hairstyles are "Most Suitable" (suitabilityScore between 90 and 99).
       - 3 hairstyles are "Quite Suitable" (suitabilityScore between 75 and 89).
       - 2 hairstyles are "Not Suitable" (suitabilityScore between 50 and 74).
       For each hairstyle, give:
       - id: The exact id from the catalog.
       - name: The exact name from the catalog.
       - suitabilityScore: A score based on the rules above.
       - trendScore: A score from 80 to 95
       
    Respond ONLY with a valid JSON object matching this exact structure (the values below are just examples, you MUST predict the real values based on the image):
    {
      "isValidFace": true,
      "invalidReason": "",
      "faceShape": "<CHOOSE ONE: OVAL, ROUND, SQUARE, HEART, DIAMOND, LONG>",
      "confidenceScore": 0.95,
      "characteristics": ["Trán rộng", "Cằm vuông góc cạnh"],
      "personalizedSuggestion": "Với khuôn mặt của bạn, bạn hợp với...",
      "hairstyles": [
        {
          "id": 1,
          "name": "Pompadour Fade",
          "suitabilityScore": 95,
          "trendScore": 90
        }
      ]
    }`;

    const imageParts = [
      {
        inlineData: {
          data: base64Data,
          mimeType: "image/jpeg"
        }
      }
    ];

    const geminiRes = await generateGeminiWithFallback(
      {
        contents: [
          {
            role: "user",
            parts: [{ text: prompt }, ...imageParts],
          },
        ],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.4,
          maxOutputTokens: 1024,
        },
      },
      { timeoutMs: 12000 }
    );

    const responseText = geminiRes.text;
    
    // Tìm phần JSON trong câu trả lời (phòng trường hợp AI trả về text có bọc markdown)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("Gemini failed to return JSON. Raw response:", responseText);
      return res.status(400).json({
        success: false,
        message: isEn ? "AI could not detect a face or the image is invalid." : "AI không thể nhận diện khuôn mặt hoặc ảnh không hợp lệ.",
        error: responseText
      });
    }
    
    const analysisResult = JSON.parse(jsonMatch[0]);

    if (analysisResult.isValidFace === false) {
      return res.status(400).json({
        success: false,
        message: analysisResult.invalidReason || (isEn ? "Invalid image. Please choose a clear photo of a human face." : "Ảnh không hợp lệ. Vui lòng chọn ảnh chứa khuôn mặt người rõ ràng.")
      });
    }

    if (analysisResult.hairstyles && Array.isArray(analysisResult.hairstyles)) {
      analysisResult.hairstyles = analysisResult.hairstyles.map((style) => {
        // Tìm kiểu tóc chuẩn từ catalog dựa vào id AI chọn
        const catalogStyle = availableStyles.find(s => s.id === style.id) || availableStyles[0];
        return {
          ...style,
          name: catalogStyle.name, // Ép lại tên cho chắc chắn khớp
          description: isEn ? catalogStyle.descEn : catalogStyle.desc,
          images: [{ imageUrl: catalogStyle.image }]
        };
      });
    }

    // Lưu vào database nếu user đã đăng nhập (bỏ qua nếu lỗi database ở local)
    let analysis = null;
    if (req.user) {
      try {
        analysis = await FaceAnalysis.create({
          customer_id: req.user.id,
          image_url: imageUrl, // có thể quá dài, cân nhắc lưu link thực tế
          detected_face_shape: analysisResult.faceShape,
          confidence_score: analysisResult.confidenceScore,
          analyzed_at: new Date()
        });
      } catch (dbErr) {
        console.error("Lỗi lưu FaceAnalysis vào DB (có thể do Postgres chưa chạy):", dbErr);
      }
    }

    return res.status(200).json({
      message: "Phân tích khuôn mặt bằng Gemini thành công",
      data: {
        faceShape: analysisResult.faceShape,
        confidenceScore: analysisResult.confidenceScore,
        characteristics: analysisResult.characteristics,
        personalizedSuggestion: analysisResult.personalizedSuggestion,
        imageUrl: imageUrl,
        analysisId: analysis ? analysis.id : null,
        hairstyles: analysisResult.hairstyles
      }
    });

  } catch (error) {
    console.error("Gemini API Error:", error);
    return res.status(500).json({
      message: "Lỗi AI: " + (error.message || error.toString()),
      error: error.message
    });
  }
});

export const tryOnHairstyle = asyncHandler(async (req, res) => {
  const { imageUrl, styleName, styleDesc, faceShape, lang: rawLang } = req.body || {};
  const isEn = rawLang === "en";

  if (!imageUrl || !styleName) {
    return res.status(400).json({
      success: false,
      message: isEn ? "Missing face photo or hairstyle name." : "Thiếu ảnh khuôn mặt hoặc tên kiểu tóc cần ghép.",
    });
  }

  const mimeMatch = imageUrl.match(/^data:(image\/\w+);base64,/);
  const mimeType = mimeMatch ? mimeMatch[1] : "image/jpeg";
  const base64Data = imageUrl.replace(/^data:image\/\w+;base64,/, "");

  const result = await generateHairstyleTryOnImage({
    base64Data,
    mimeType,
    styleName,
    styleDesc,
    faceShape,
  });

  return res.status(200).json({
    success: Boolean(result.image),
    data: {
      generatedImage: result.image,
      provider: result.provider,
      quotaRequired: result.quotaRequired,
      message: result.image
        ? (isEn ? "Hairstyle try-on generated successfully" : "Ghép kiểu tóc lên khuôn mặt thành công")
        : result.error || (isEn ? "The free AI try-on server is temporarily busy. Please try again in a few minutes." : "Máy chủ ghép tóc AI miễn phí đang tạm bận, bạn hãy thử lại sau ít phút."),
    },
  });
});

// Chuyển văn bản thành giọng nói (giọng chị Google hoặc giọng Gemini AI) cho trợ lý ảo
export const textToSpeech = asyncHandler(async (req, res) => {
  const { text, provider, lang } = req.body || {};
  const ttsLang = lang === "en" ? "en" : "vi";
  if (!text || !String(text).trim()) {
    return res.status(400).json({ success: false, message: ttsLang === "en" ? "Missing text to read." : "Thiếu nội dung cần đọc." });
  }

  const result = await synthesizeSpeech({ text, provider, lang: ttsLang });
  if (!result) {
    return res.status(502).json({ success: false, message: ttsLang === "en" ? "Unable to generate speech right now." : "Không tạo được giọng đọc lúc này." });
  }

  res.set({
    "Content-Type": result.mime,
    "Cache-Control": "private, max-age=3600",
    "X-TTS-Provider": result.provider,
  });
  return res.status(200).send(result.buffer);
});
