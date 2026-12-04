import bcrypt from "bcrypt";
import crypto from "crypto";

export const generateRandomPassword = (length = 4) => {
  return crypto.randomBytes(length).toString('hex');
};

export const hashPassword = async (password) => {
  const salt = await bcrypt.genSalt(10);
  return await bcrypt.hash(password, salt);
};
