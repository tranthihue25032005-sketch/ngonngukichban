import { useState, useEffect } from "react";
import { Form, Input, Button, Upload, message, Avatar, Tabs, DatePicker, Radio } from "antd";
import { UploadOutlined, UserOutlined, PhoneOutlined, LockOutlined } from "@ant-design/icons";
import { useAuth } from "../../contexts/AuthContext";
import { updateProfile, changePassword } from "../../services/auth.service";
import type { UploadProps } from "antd";
import { Link, useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { useLanguage } from "../../contexts/LanguageContext";
import Atelier3DScene from "../../components/customer/Atelier3DScene";
import "../../assets/account-theme.css";

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();
  
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [loadingPassword, setLoadingPassword] = useState(false);
  const [avatarBase64, setAvatarBase64] = useState<string | undefined>(user?.avatarUrl);

  useEffect(() => {
    if (user) {
      profileForm.setFieldsValue({
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        dateOfBirth: user.dateOfBirth ? dayjs(user.dateOfBirth) : undefined,
        gender: user.gender || "male"
      });
      setAvatarBase64(user.avatarUrl);
    }
  }, [user, profileForm]);

  // Convert File to Base64
  const getBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });

  const uploadProps: UploadProps = {
    name: "avatar",
    showUploadList: false,
    beforeUpload: async (file) => {
      const isJpgOrPng = file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/jpg";
      if (!isJpgOrPng) {
        message.error(t("Định dạng file không hợp lệ, vui lòng chọn file ảnh (.jpg, .png)", "Invalid file format. Please choose an image file (.jpg or .png)."));
        return Upload.LIST_IGNORE;
      }
      
      const isLt2M = file.size / 1024 / 1024 < 5;
      if (!isLt2M) {
        message.error(t("Ảnh phải nhỏ hơn 5MB!", "Image must be smaller than 5MB!"));
        return Upload.LIST_IGNORE;
      }

      try {
        const base64 = await getBase64(file as unknown as File);
        setAvatarBase64(base64);
      } catch (error) {
        message.error(t("Có lỗi khi đọc file ảnh!", "Something went wrong while reading the image file!"));
      }

      return false;
    },
  };

  const onUpdateProfile = async (values: any) => {
    if (!user) return;
    
    setLoadingProfile(true);
    try {
      const payload = {
        fullName: values.fullName,
        phone: values.phone,
        avatarUrl: avatarBase64,
        dateOfBirth: values.dateOfBirth ? values.dateOfBirth.format("YYYY-MM-DD") : undefined,
        gender: values.gender
      };

      const updatedUser = await updateProfile(user.id, payload);
      const mergedUser = {
        ...user,
        ...updatedUser,
        fullName: updatedUser.fullName || values.fullName,
        dateOfBirth: updatedUser.dateOfBirth || (values.dateOfBirth ? values.dateOfBirth.format("YYYY-MM-DD") : undefined),
        avatarUrl: updatedUser.avatarUrl || avatarBase64,
      };
      updateUser(mergedUser);
    } catch (error) {
      console.error(error);
      message.error(t("Cập nhật thất bại, vui lòng thử lại sau", "Update failed. Please try again later."));
    } finally {
      setLoadingProfile(false);
    }
  };

  const onChangePassword = async (values: any) => {
    if (!user) return;

    setLoadingPassword(true);
    try {
      await changePassword(user.id, values.oldPassword, values.newPassword);
      passwordForm.resetFields();
      
      // Auto logout after successful password change
      setTimeout(() => {
        logout();
        navigate("/login");
      }, 1500);
    } catch (error: any) {
      console.error(error);
      const errMsg = error?.response?.data?.message || t("Đổi mật khẩu thất bại", "Couldn't change your password");
      message.error(errMsg);
    } finally {
      setLoadingPassword(false);
    }
  };

  const handleCancelProfile = () => {
    if (user) {
      profileForm.setFieldsValue({
        fullName: user.fullName,
        phone: user.phone,
        email: user.email,
        dateOfBirth: user.dateOfBirth ? dayjs(user.dateOfBirth) : undefined,
        gender: user.gender || "male"
      });
      setAvatarBase64(user.avatarUrl);
      message.info(t("Đã khôi phục thông tin ban đầu", "Your original information has been restored"));
    }
  };

  const handleCancelPassword = () => {
    passwordForm.resetFields();
    message.info(t("Đã hủy nhập mật khẩu", "Password entry cancelled"));
  };

  return (
    <div className="vf-subpage-root vf-account-page">
      <Atelier3DScene variant="contact" />

      <div className="vf-subpage-content">
        <section className="vf-subpage-hero">
          <div className="vf-subpage-container">
            <div className="vf-subpage-hero-inner">
              <div className="vf-3d-eyebrow">{t("TÀI KHOẢN · VINTAGE FADE", "ACCOUNT · VINTAGE FADE")}</div>
              <h1 className="vf-3d-headline">
                {t("Thông tin", "Personal")}
                <br />
                <em>{t("cá nhân", "information")}</em>
              </h1>
            </div>
          </div>
        </section>

        <div className="vf-subpage-body">
          <div className="vf-subpage-container">
            <div className="vf-account-grid">
              {/* Thẻ hồ sơ */}
              <aside className="vf-glass-panel vf-profile-card">
                <div className="vf-profile-avatar-wrap">
                  <Avatar src={avatarBase64} icon={<UserOutlined />} />
                </div>
                <h3 className="vf-profile-name">{user?.fullName}</h3>
                <p className="vf-profile-mail">{user?.email}</p>
                <Upload {...uploadProps}>
                  <Button icon={<UploadOutlined />}>{t("Đổi ảnh đại diện", "Change profile photo")}</Button>
                </Upload>

                <div className="vf-profile-links">
                  <Link to="/user/history" className="vf-profile-link">
                    <i className="ti-calendar" />
                    {t("Lịch sử đặt lịch", "Booking history")}
                  </Link>
                  <Link to="/user/wallet" className="vf-profile-link">
                    <i className="ti-wallet" />
                    {t("Ví của tôi", "My wallet")}
                  </Link>
                  <Link to="/booking" className="vf-profile-link">
                    <i className="ti-cut" />
                    {t("Đặt lịch mới", "New booking")}
                  </Link>
                </div>
              </aside>

              {/* Form chỉnh sửa */}
              <div className="vf-glass-panel vf-account-panel">
                <Tabs defaultActiveKey="1">
                  {/* TAB 1: THÔNG TIN CÁ NHÂN */}
                  <Tabs.TabPane tab={t("Thông tin cơ bản", "Basic information")} key="1">
                    <h2 className="vf-account-panel-title">{t("Hồ sơ của bạn", "Your profile")}</h2>
                    <p className="vf-account-panel-sub">
                      {t("Cập nhật thông tin để chúng tôi phục vụ bạn tốt hơn.", "Keep your details up to date so we can serve you better.")}
                    </p>

                    <Form
                      form={profileForm}
                      layout="vertical"
                      initialValues={{
                        fullName: user?.fullName,
                        phone: user?.phone,
                        email: user?.email,
                        dateOfBirth: user?.dateOfBirth ? dayjs(user.dateOfBirth) : undefined,
                        gender: user?.gender || "male"
                      }}
                      onFinish={onUpdateProfile}
                    >
                      <Form.Item
                        name="email"
                        label={t("Email (Không thể thay đổi)", "Email (cannot be changed)")}
                      >
                        <Input disabled size="large" />
                      </Form.Item>

                      <Form.Item
                        name="fullName"
                        label={t("Họ và tên", "Full name")}
                        rules={[
                          { required: true, message: t("Vui lòng nhập đầy đủ thông tin bắt buộc", "Please fill in all required fields") },
                          { whitespace: true, message: t("Họ tên không được chỉ chứa khoảng trắng", "Your name can't consist of spaces only") }
                        ]}
                      >
                        <Input prefix={<UserOutlined />} placeholder={t("Nhập họ và tên", "Enter your full name")} size="large" />
                      </Form.Item>

                      <Form.Item
                        name="phone"
                        label={t("Số điện thoại", "Phone number")}
                        rules={[
                          { required: true, message: t("Vui lòng nhập đầy đủ thông tin bắt buộc", "Please fill in all required fields") },
                          { pattern: /(84|0[3|5|7|8|9])+([0-9]{8})\b/, message: t("Số điện thoại không hợp lệ", "Invalid phone number") }
                        ]}
                      >
                        <Input prefix={<PhoneOutlined />} placeholder={t("Nhập số điện thoại", "Enter your phone number")} size="large" />
                      </Form.Item>

                      <div style={{ display: "flex", gap: "24px", flexWrap: "wrap" }}>
                        <Form.Item
                          name="dateOfBirth"
                          label={t("Ngày sinh", "Date of birth")}
                          style={{ flex: "1 1 220px" }}
                        >
                          <DatePicker format="DD/MM/YYYY" size="large" style={{ width: "100%" }} placeholder={t("Chọn ngày sinh", "Select your date of birth")} />
                        </Form.Item>

                        <Form.Item
                          name="gender"
                          label={t("Giới tính", "Gender")}
                          style={{ flex: "1 1 220px" }}
                        >
                          <Radio.Group size="large">
                            <Radio value="male">{t("Nam", "Male")}</Radio>
                            <Radio value="female">{t("Nữ", "Female")}</Radio>
                            <Radio value="other">{t("Khác", "Other")}</Radio>
                          </Radio.Group>
                        </Form.Item>
                      </div>

                      <Form.Item style={{ marginTop: "24px", marginBottom: 0, textAlign: "right" }}>
                        <Button onClick={handleCancelProfile} size="large" style={{ marginRight: "12px" }}>
                          {t("Hủy thay đổi", "Discard changes")}
                        </Button>
                        <Button type="primary" htmlType="submit" size="large" loading={loadingProfile}>
                          {t("Cập nhật hồ sơ", "Update profile")}
                        </Button>
                      </Form.Item>
                    </Form>
                  </Tabs.TabPane>

                  {/* TAB 2: ĐỔI MẬT KHẨU */}
                  <Tabs.TabPane tab={t("Đổi mật khẩu", "Change password")} key="2">
                    <h2 className="vf-account-panel-title">{t("Bảo mật tài khoản", "Account security")}</h2>
                    <p className="vf-account-panel-sub">
                      {t("Sau khi đổi mật khẩu bạn sẽ được đăng xuất để đăng nhập lại.", "After changing your password you will be signed out to log in again.")}
                    </p>

                    <Form
                      form={passwordForm}
                      layout="vertical"
                      onFinish={onChangePassword}
                    >
                      <Form.Item
                        name="oldPassword"
                        label={t("Mật khẩu hiện tại", "Current password")}
                        rules={[{ required: true, message: t("Vui lòng nhập mật khẩu hiện tại", "Please enter your current password") }]}
                      >
                        <Input.Password prefix={<LockOutlined />} placeholder={t("Nhập mật khẩu hiện tại", "Enter your current password")} size="large" />
                      </Form.Item>

                      <Form.Item
                        name="newPassword"
                        label={t("Mật khẩu mới", "New password")}
                        rules={[
                          { required: true, message: t("Vui lòng nhập mật khẩu mới", "Please enter a new password") },
                          { min: 6, message: t("Mật khẩu phải có ít nhất 6 ký tự", "Your password must be at least 6 characters long") }
                        ]}
                      >
                        <Input.Password prefix={<LockOutlined />} placeholder={t("Nhập mật khẩu mới", "Enter a new password")} size="large" />
                      </Form.Item>

                      <Form.Item
                        name="confirmPassword"
                        label={t("Xác nhận mật khẩu mới", "Confirm new password")}
                        dependencies={['newPassword']}
                        rules={[
                          { required: true, message: t("Vui lòng xác nhận mật khẩu mới", "Please confirm your new password") },
                          ({ getFieldValue }) => ({
                            validator(_, value) {
                              if (!value || getFieldValue('newPassword') === value) {
                                return Promise.resolve();
                              }
                              return Promise.reject(new Error(t('Mật khẩu mới không khớp!', 'The new passwords do not match!')));
                            },
                          }),
                        ]}
                      >
                        <Input.Password prefix={<LockOutlined />} placeholder={t("Nhập lại mật khẩu mới", "Re-enter your new password")} size="large" />
                      </Form.Item>

                      <Form.Item style={{ marginTop: "32px", marginBottom: 0, textAlign: "right" }}>
                        <Button onClick={handleCancelPassword} size="large" style={{ marginRight: "12px" }}>
                          {t("Hủy", "Cancel")}
                        </Button>
                        <Button type="primary" htmlType="submit" size="large" loading={loadingPassword}>
                          {t("Đổi mật khẩu", "Change password")}
                        </Button>
                      </Form.Item>
                    </Form>
                  </Tabs.TabPane>
                </Tabs>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
