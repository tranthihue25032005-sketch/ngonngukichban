import { useEffect } from "react";
import { Modal, Form, Input, Select, Button, DatePicker, InputNumber, Row, Col } from "antd";
import dayjs from "dayjs";
import { EMPLOYEE_POSITION_BARBER, EMPLOYEE_POSITION_RECEPTIONIST, EMPLOYEE_POSITION_SHAMPOOIST, EMPLOYEE_POSITION_LABEL } from "../../lib/constants";
import type { IEmployee, IEmployeePayload } from "../../types/employee.type";
import { useLanguage } from "../../contexts/LanguageContext";

interface EmployeeFormModalProps {
    visible: boolean;
    onCancel: () => void;
    onSubmit: (data: IEmployeePayload) => void;
    initialData: IEmployee | null;
    loading: boolean;
}

export default function EmployeeFormModal({
    visible,
    onCancel,
    onSubmit,
    initialData,
    loading,
}: EmployeeFormModalProps) {
    const { t } = useLanguage();
    const [form] = Form.useForm();
    const position = Form.useWatch("position", form);

    useEffect(() => {
        if (visible) {
            if (initialData) {
                form.setFieldsValue({
                    employeeCode: initialData.employeeCode,
                    fullName: initialData.fullName,
                    email: initialData.email,
                    phone: initialData.phone,
                    position: initialData.position,
                    hireDate: initialData.hireDate ? dayjs(initialData.hireDate) : null,
                    salary: initialData.salary,
                    status: initialData.status,
                    level: initialData.level,
                    description: initialData.description,
                    gender: initialData.gender,
                    dateOfBirth: initialData.dateOfBirth ? dayjs(initialData.dateOfBirth) : null,
                });
            } else {
                form.resetFields();
                form.setFieldsValue({
                    employeeCode: `EMP-${Math.floor(1000 + Math.random() * 9000)}`
                });
            }
        }
    }, [visible, initialData, form]);

    const handleFinish = (values: any) => {
        const payload = {
            ...values,
            employeeCode: form.getFieldValue("employeeCode"),
            hireDate: values.hireDate ? values.hireDate.format("YYYY-MM-DD") : undefined,
            dateOfBirth: values.dateOfBirth ? values.dateOfBirth.format("YYYY-MM-DD") : undefined,
        };
        onSubmit(payload);
    };

    return (
        <Modal
            title={initialData ? t("Chỉnh sửa nhân viên", "Edit employee") : t("Thêm nhân viên mới", "Add new employee")}
            open={visible}
            onCancel={onCancel}
            footer={null}
            destroyOnHidden
            width={700}
        >
            <Form form={form} layout="vertical" onFinish={handleFinish} autoComplete="off">
                <Row gutter={16}>
                    <Col span={12}>
                        <Form.Item label={t("Mã nhân viên", "Employee code")} name="employeeCode" rules={[{ required: true, message: t("Vui lòng nhập mã NV", "Please enter employee code") }]}>
                            <Input style={{ height: 32 }} placeholder={t("Nhập mã nhân viên", "Enter employee code")} disabled />
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item label={t("Họ và tên", "Full name")} name="fullName" rules={[{ required: true, message: t("Vui lòng nhập họ tên", "Please enter full name") }]}>
                            <Input style={{ height: 32 }} placeholder={t("Nhập họ và tên nhân viên", "Enter employee full name")} />
                        </Form.Item>
                    </Col>
                </Row>
                
                <Row gutter={16}>
                    <Col span={12}>
                        <Form.Item label="Email" name="email" rules={[{ required: true, message: t("Vui lòng nhập email", "Please enter email") }, { type: "email", message: t("Email không hợp lệ", "Invalid email") }]}>
                            <Input style={{ height: 32 }} placeholder={t("Nhập email", "Enter email")} disabled={!!initialData} />
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item label={t("Số điện thoại", "Phone number")} name="phone" rules={[{ required: true, message: t("Vui lòng nhập số điện thoại", "Please enter phone number") }, { pattern: /^0\d{9}$/, message: t("Số điện thoại không hợp lệ", "Invalid phone number") }]}>
                            <Input style={{ height: 32 }} placeholder={t("Nhập số điện thoại (vd: 0987654321)", "Enter phone number (e.g. 0987654321)")} />
                        </Form.Item>
                    </Col>
                </Row>

                {!initialData && (
                    <Row gutter={16}>
                        <Col span={24}>
                            <Form.Item label={t("Mật khẩu", "Password")} name="password" rules={[{ required: true, message: t("Vui lòng nhập mật khẩu", "Please enter password") }, { min: 6, message: t("Mật khẩu ít nhất 6 ký tự", "Password must be at least 6 characters") }]}>
                                <Input.Password style={{ height: 32 }} placeholder={t("Nhập mật khẩu", "Enter password")} />
                            </Form.Item>
                        </Col>
                    </Row>
                )}

                <Row gutter={16}>
                    <Col span={12}>
                        <Form.Item label={t("Giới tính", "Gender")} name="gender">
                            <Select style={{ height: 32 }} placeholder={t("Chọn giới tính", "Select gender")}>
                                <Select.Option value="MALE">{t("Nam", "Male")}</Select.Option>
                                <Select.Option value="FEMALE">{t("Nữ", "Female")}</Select.Option>
                                <Select.Option value="OTHER">{t("Khác", "Other")}</Select.Option>
                            </Select>
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item label={t("Ngày sinh", "Date of birth")} name="dateOfBirth">
                            <DatePicker style={{ height: 32 }} format="DD/MM/YYYY" className="w-full" placeholder={t("Chọn ngày sinh", "Select date of birth")} disabledDate={(current) => current && current > dayjs().endOf('day')} />
                        </Form.Item>
                    </Col>
                </Row>

                <Row gutter={16}>
                    <Col span={12}>
                        <Form.Item label={t("Ngày vào làm", "Hire date")} name="hireDate" rules={[{ required: true, message: t("Vui lòng chọn ngày", "Please select a date") }]}>
                            <DatePicker style={{ height: 32 }} format="DD/MM/YYYY" className="w-full" placeholder={t("Chọn ngày vào làm", "Select hire date")} />
                        </Form.Item>
                    </Col>
                    <Col span={12}>
                        <Form.Item label={t("Mức lương cơ bản", "Base salary")} name="salary" rules={[{ required: true, message: t("Vui lòng nhập lương", "Please enter salary") }]}>
                            <InputNumber 
                                className="w-full"
                                style={{ height: 32, width: '100%' }}
                                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                                parser={(value) => value?.replace(/\$\s?|(,*)/g, '') as unknown as number}
                                placeholder={t("VD: 15,000,000", "e.g. 15,000,000")}                          
                            />
                        </Form.Item>
                    </Col>
                </Row>

                <Form.Item label={t("Vị trí / Chức vụ", "Position / Role")} name="position" rules={[{ required: true, message: t("Vui lòng chọn chức vụ", "Please select position") }]}>
                    <Select style={{ height: 32 }} placeholder={t("Chọn chức vụ", "Select position")}>
                        <Select.Option value={EMPLOYEE_POSITION_BARBER}>{EMPLOYEE_POSITION_LABEL[EMPLOYEE_POSITION_BARBER]}</Select.Option>
                        <Select.Option value={EMPLOYEE_POSITION_SHAMPOOIST}>{EMPLOYEE_POSITION_LABEL[EMPLOYEE_POSITION_SHAMPOOIST]}</Select.Option>
                        <Select.Option value={EMPLOYEE_POSITION_RECEPTIONIST}>{EMPLOYEE_POSITION_LABEL[EMPLOYEE_POSITION_RECEPTIONIST]}</Select.Option>
                    </Select>
                </Form.Item>
                {position === EMPLOYEE_POSITION_BARBER && (
                    <>
                        <Form.Item label={t("Cấp bậc (Level)", "Level")} name="level" rules={[{ required: true, message: t("Vui lòng chọn cấp bậc", "Please select level") }]}>
                            <Select style={{ height: 32 }} placeholder={t("Chọn cấp bậc (dành riêng cho thợ cắt)", "Select level (for barbers only)")}>
                                <Select.Option value="Senior Barber">Senior Barber</Select.Option>
                                <Select.Option value="Master Barber">Master Barber</Select.Option>
                            </Select>
                        </Form.Item>
                        <Form.Item label={t("Mô tả chuyên môn", "Professional description")} name="description">
                            <Input.TextArea rows={3} placeholder={t("Mô tả kỹ năng, chuyên môn...", "Describe skills and expertise...")} />
                        </Form.Item>
                    </>
                )}
                {initialData && (
                    <Form.Item label={t("Trạng thái", "Status")} name="status">
                        <Select style={{ height: 32 }}>
                            <Select.Option value="ACTIVE">{t("Hoạt động (ACTIVE)", "Active (ACTIVE)")}</Select.Option>
                            <Select.Option value="INACTIVE">{t("Ngừng hoạt động (INACTIVE)", "Inactive (INACTIVE)")}</Select.Option>
                        </Select>
                    </Form.Item>
                )}
                <div className="flex justify-end gap-2 mt-4">
                    <Button onClick={onCancel} disabled={loading}>{t("Hủy", "Cancel")}</Button>
                    <Button type="primary" htmlType="submit" loading={loading}>{initialData ? t("Cập nhật", "Update") : t("Thêm mới", "Add new")}</Button>
                </div>
            </Form>
        </Modal>
    );
}