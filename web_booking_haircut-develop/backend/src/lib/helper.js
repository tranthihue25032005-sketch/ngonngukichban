// Đổi chuỗi giờ "08:30:00" hoặc "08:30" sang tổng số phút từ đầu ngày 
export const timeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const parts = timeStr.split(":");
  return parseInt(parts[0], 10) * 60 + parseInt(parts[1], 10);
};

// Đổi tổng số phút sang chuỗi "HH:mm:ss" (VD: 510 -> "08:30:00")
export const minutesToTime = (totalMinutes) => {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const hStr = hours.toString().padStart(2, "0");
  const mStr = mins.toString().padStart(2, "0");
  return `${hStr}:${mStr}:00`;
};