// Store OTP tạm thời trong bộ nhớ (Memory Cache)
// Tách riêng để tránh circular import
export const otpStore = new Map(); // Map<userId, { code: string, expiresAt: number }>
