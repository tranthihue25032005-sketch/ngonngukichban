import { io, Socket } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace("/api", "")
  : "http://localhost:3000";

class SocketService {
  public socket: Socket | null = null;

  public connect(userId?: number) {
    if (!this.socket) {
      this.socket = io(SOCKET_URL, {
        withCredentials: true,
        transports: ["websocket", "polling"],
      });

      this.socket.on("connect", () => {
        console.log("Socket.IO connected:", this.socket?.id);
        if (userId) {
          this.joinUserRoom(userId);
        }
      });
    } else if (!this.socket.connected) {
      this.socket.connect();
    }

    if (userId && this.socket.connected) {
      this.joinUserRoom(userId);
    }

    return this.socket;
  }

  public joinUserRoom(userId: number) {
    if (this.socket) {
      this.socket.emit("join_user_room", userId);
    }
  }

  public disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }
}

export const socketService = new SocketService();
export default socketService;
