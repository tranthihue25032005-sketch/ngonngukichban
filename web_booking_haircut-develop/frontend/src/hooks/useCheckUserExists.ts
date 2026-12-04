import { checkEmailExists, checkPhoneExists } from "../services/auth.service";
import { tl } from "../contexts/LanguageContext";

export const useCheckUserExists = () => {
    const checkEmail = async (email: string): Promise<string | true | undefined> => {
        if (!email) return undefined;
        const exists = await checkEmailExists(email);
        return exists ? tl("Email đã được sử dụng", "This email is already in use") : undefined;
    };

    const checkPhone = async (phone: string): Promise<string | true | undefined> => {
        if (!phone) return undefined;
        const exists = await checkPhoneExists(phone);
        return exists ? tl("Số điện thoại đã được sử dụng", "This phone number is already in use") : undefined;
    };

    return {
        checkEmail,
        checkPhone,
    };
};
