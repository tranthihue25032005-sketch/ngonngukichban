import dns from "dns";
import express from "express";
import http from "http";

dns.setDefaultResultOrder("ipv4first");
import cors from "cors";
import dotenv from "dotenv";
import router from "./routes/index.js";
import { sequelize } from "./config/database.js";
import { startBookingCronJobs } from "./modules/booking/booking.cron.js";
import { initSocket } from "./config/socket.js";
import { syncAllServicesToMeilisearch } from "./lib/meilisearch.js";
import walletRoutes from "./modules/wallet/wallet.route.js";
import path from "path";

dotenv.config();

const app = express();
const server = http.createServer(app);
initSocket(server);

app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

app.use("/api", router);
app.use("/api/wallet", walletRoutes);

// Phục vụ file tĩnh (ảnh upload)
app.use("/uploads", express.static(path.join(process.cwd(), "public/uploads")));

try {
  await sequelize.authenticate();
  console.log("Database connected");
} catch (error) {
  console.error(error);
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
  
  // Khởi động các tác vụ chạy ngầm
  startBookingCronJobs();

  // Tự động đồng bộ dữ liệu sang Meilisearch khi server khởi động
  setTimeout(() => {
    syncAllServicesToMeilisearch().catch((err) =>
      console.warn("[Meilisearch] Không thể đồng bộ lúc khởi động:", err.message)
    );
  }, 1000);
});