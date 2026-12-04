import { useMemo, useState } from "react";
import { Table, Tag, Avatar, Space, Button, Rate, Tabs, Switch, Tooltip, Descriptions, Drawer, App } from "antd";
import { EditOutlined, KeyOutlined } from "@ant-design/icons";
import type { ColumnsType } from "antd/es/table";
import { useEmployees, useCreateEmployee, useUpdateEmployee, useUpdateEmployeeAccountStatus, useResetPasswordEmployee } from "../../../hooks/useEmployees";
import EmployeeFormModal from "../../../components/employee/EmployeeFormModal";
import type { IEmployee, IEmployeePayload } from "../../../types/employee.type";
import { EMPLOYEE_POSITION_BARBER, EMPLOYEE_POSITION_RECEPTIONIST, EMPLOYEE_POSITION_SHAMPOOIST, EMPLOYEE_POSITION_LABEL, BARBER_LEVEL_COLOR, USER_STATUS_ACTIVE } from "../../../lib/constants";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function EmployeeListPage() {
  const { t } = useLanguage();
  const { data: employees = [], isLoading } = useEmployees();
  const { mutate: createEmployee, isPending: isCreating } = useCreateEmployee();
  const { mutate: updateEmployee, isPending: isUpdating } = useUpdateEmployee();
  const { mutate: resetPasswordEmployee } = useResetPasswordEmployee();
  const { mutate: updateEmployeeAccountStatus } = useUpdateEmployeeAccountStatus();
  const { modal } = App.useApp();
  const [activeTab, setActiveTab] = useState<string>(EMPLOYEE_POSITION_BARBER);
  const [modalVisible, setModalVisible] = useState(false);
  const [detailVisible, setDetailVisible] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<IEmployee | null>(null);
  const [viewingEmployee, setViewingEmployee] = useState<IEmployee | null>(null);
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => emp.position === activeTab);
  }, [employees, activeTab]);
  const handleOpenModal = (emp?: IEmployee) => {
    setEditingEmployee(emp || null);
    setModalVisible(true);
  };
  const handleCloseModal = () => {
    setModalVisible(false);
    setEditingEmployee(null);
  };

  const handleSubmitForm = (data: IEmployeePayload) => {
    if (editingEmployee) updateEmployee({ id: editingEmployee.id, data }, { onSuccess: handleCloseModal });
    else createEmployee(data, { onSuccess: handleCloseModal });
  };

  const handleResetPassword = (record: IEmployee) => {
    modal.confirm({
      title: t('Xác nhận cấp lại mật khẩu', 'Confirm password reset'),
      content: t(`Bạn có chắc chắn muốn cấp lại mật khẩu cho nhân viên ${record.fullName}? Mật khẩu mới sẽ được tạo ngẫu nhiên và gửi qua email.`, `Are you sure you want to reset the password for ${record.fullName}? A new random password will be generated and sent via email.`),
      okText: t('Xác nhận', 'Confirm'),
      cancelText: t('Hủy', 'Cancel'),
      onOk: () => {
        resetPasswordEmployee(record.id);
      }
    });
  };

  const getColumns = (): ColumnsType<IEmployee> => {
    const baseColumns: ColumnsType<IEmployee> = [
      { title: t("Mã NV", "Employee ID"), dataIndex: "employeeCode", className: "font-medium text-blue-600" },
      {
        title: t("Nhân viên", "Employee"), dataIndex: "fullName", render: (name, record) => (
          <Space>
            <Avatar src={record.avatar} size="large">{name?.[0]}</Avatar>
            <div>
              <div className="font-semibold">{name}</div>
              <small className="text-gray-500">{record.email}</small>
            </div>
          </Space>
        ),
      },
      { title: t("SĐT", "Phone"), dataIndex: "phone" },
      { 
        title: t("Trạng thái", "Status"), 
        dataIndex: "status", 
        render: (status) => (
          <Tag color={status === USER_STATUS_ACTIVE ? "green" : "red"}>
            {status === USER_STATUS_ACTIVE ? t("Hoạt động", "Active") : t("Ngừng hoạt động", "Inactive")}
          </Tag>
        )
      },
      {
        title: t("Khóa/Mở", "Lock/Unlock"),
        dataIndex: "accountStatus",
        align: "center",
        render: (accountStatus, record) => (
          <Space onClick={(e) => e.stopPropagation()}>
            <Switch
              checked={accountStatus === USER_STATUS_ACTIVE}
              onChange={(checked, e) => {
                e.stopPropagation();
                const newStatus = checked ? USER_STATUS_ACTIVE : "BLOCKED";
                updateEmployeeAccountStatus({ id: record.id, status: newStatus });
              }}
            />
          </Space>
        )
      },
    ];

    if (activeTab === EMPLOYEE_POSITION_BARBER) {
      baseColumns.splice(3, 0,
        {
          title: t("Trình độ", "Level"), key: "level", render: (_, record) => {
            const level = record.level;
            return level ? <Tag color={BARBER_LEVEL_COLOR[level] || "default"}>{level}</Tag> : "-";
          },
        },
        {
          title: t("Đánh giá", "Rating"), key: "rating", render: (_, record) => {
            if (record.position !== EMPLOYEE_POSITION_BARBER) return "-";

            return (
              <Space direction="vertical" size={0}>
                <Rate disabled allowHalf defaultValue={parseFloat(record.averageRating || "0") || 0} style={{ fontSize: 14 }} />
                <small className="text-gray-500">{record.averageRating || 0} ({record.totalReviews || 0} {t("đánh giá", "reviews")})</small>
              </Space>
            );
          },
        }
      );
    }
    baseColumns.push({
      title: t("Hành động", "Actions"), key: "action", align: "right", render: (_, record) => (
        <Space onClick={(e) => e.stopPropagation()}>
          <Tooltip title={t("Cấp lại mật khẩu", "Reset password")}>
            <Button type="text" className="text-amber-500 hover:text-amber-700" icon={<KeyOutlined />} onClick={(e) => { e.stopPropagation(); handleResetPassword(record); }} />
          </Tooltip>
          <Tooltip title={t("Chỉnh sửa", "Edit")}>
            <Button type="text" className="text-blue-500 hover:text-blue-700" icon={<EditOutlined />} onClick={(e) => { e.stopPropagation(); handleOpenModal(record); }} />
          </Tooltip>
        </Space>
      ),
    });

    return baseColumns;
  };
  const tabs = [
    { key: EMPLOYEE_POSITION_BARBER, label: EMPLOYEE_POSITION_LABEL[EMPLOYEE_POSITION_BARBER] },
    { key: EMPLOYEE_POSITION_SHAMPOOIST, label: EMPLOYEE_POSITION_LABEL[EMPLOYEE_POSITION_SHAMPOOIST] },
    { key: EMPLOYEE_POSITION_RECEPTIONIST, label: EMPLOYEE_POSITION_LABEL[EMPLOYEE_POSITION_RECEPTIONIST] },
  ];

  return (
    <>
      <div className="flex flex-wrap items-center my-2">
        <div className="w-full md:w-1/2">
          <h2 className="font-semibold text-lg mb-1">{t("Quản lý nhân sự", "Staff Management")}</h2>
          <p className="text-gray-500 mb-0">{t("Danh sách nhân sự toàn tiệm", "Complete list of shop staff")}</p>
        </div>
        <div className="w-full md:w-1/2 md:text-right mt-3 md:mt-0">
          <Button type="primary" onClick={() => handleOpenModal()}>{t("+ Thêm nhân viên", "+ Add employee")}</Button>
        </div>
      </div>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-4">
          <Tabs activeKey={activeTab} onChange={setActiveTab} items={tabs.map((tab) => ({
            key: tab.key, label: tab.label, children: (
              <Table 
                rowKey="id" 
                columns={getColumns()} 
                dataSource={filteredEmployees} 
                loading={isLoading} 
                pagination={{ pageSize: 10, showSizeChanger: true }} 
                locale={{ emptyText: t("Chưa có nhân viên nào", "No employees yet") }}
                scroll={{ x: 800 }} 
                onRow={(record) => ({
                  onClick: () => {
                    setViewingEmployee(record);
                    setDetailVisible(true);
                  },
                  className: "cursor-pointer hover:bg-gray-50",
                })}
              />
            )
          }))} />
        </div>
      </div>
      <EmployeeFormModal visible={modalVisible} onCancel={handleCloseModal} onSubmit={handleSubmitForm} initialData={editingEmployee} loading={isCreating || isUpdating} />
      
      <Drawer
        title={<div className="text-lg font-bold">{t("Chi tiết nhân sự", "Employee Details")}</div>}
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
        width={500}
        placement="right"
      >
        {viewingEmployee && (
          <>
            <div className="flex items-center gap-4 mb-6 mt-4">
              <Avatar src={viewingEmployee.avatar} size={72} className="bg-blue-500 text-xl">
                {viewingEmployee.fullName?.[0]?.toUpperCase()}
              </Avatar>
              <div>
                <h3 className="text-xl font-semibold m-0 mb-1">{viewingEmployee.fullName}</h3>
                <p className="text-gray-500 m-0">{viewingEmployee.email}</p>
              </div>
            </div>

            <Descriptions bordered column={1} size="small" labelStyle={{ width: "150px", fontWeight: 500 }}>
              <Descriptions.Item label={t("Mã nhân viên", "Employee ID")}>{viewingEmployee.employeeCode}</Descriptions.Item>
              <Descriptions.Item label={t("Số điện thoại", "Phone number")}>{viewingEmployee.phone}</Descriptions.Item>
              <Descriptions.Item label={t("Chức vụ", "Position")}>
                {EMPLOYEE_POSITION_LABEL[viewingEmployee.position] || viewingEmployee.position}
              </Descriptions.Item>
              <Descriptions.Item label={t("Lương cơ bản", "Base salary")}>
                {viewingEmployee.salary ? new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(viewingEmployee.salary) : "-"}
              </Descriptions.Item>
              <Descriptions.Item label={t("Ngày vào làm", "Hire date")}>
                {viewingEmployee.hireDate ? new Date(viewingEmployee.hireDate).toLocaleDateString('vi-VN') : "-"}
              </Descriptions.Item>
              <Descriptions.Item label={t("Trạng thái", "Status")}>
                <Tag color={viewingEmployee.status === USER_STATUS_ACTIVE ? "green" : "default"}>
                  {viewingEmployee.status === USER_STATUS_ACTIVE ? t("Hoạt động", "Active") : t("Dừng hoạt động", "Inactive")}
                </Tag>
              </Descriptions.Item>
              
              {viewingEmployee.position === EMPLOYEE_POSITION_BARBER && (
                <>
                  <Descriptions.Item label={t("Cấp bậc", "Level")}>
                    {viewingEmployee.level ? (
                      <Tag color={BARBER_LEVEL_COLOR[viewingEmployee.level] || "default"}>
                        {viewingEmployee.level}
                      </Tag>
                    ) : "-"}
                  </Descriptions.Item>
                  <Descriptions.Item label={t("Đánh giá", "Rating")}>
                    <Space>
                      <Rate disabled allowHalf value={parseFloat(viewingEmployee.averageRating || "0") || 0} style={{ fontSize: 14 }} />
                      <span>{viewingEmployee.averageRating || 0} ({viewingEmployee.totalReviews || 0} {t("đánh giá", "reviews")})</span>
                    </Space>
                  </Descriptions.Item>
                  <Descriptions.Item label={t("Mô tả", "Description")}>
                    {viewingEmployee.description || t("Chưa có mô tả", "No description")}
                  </Descriptions.Item>
                </>
              )}
            </Descriptions>
          </>
        )}
      </Drawer>
    </>
  );
}