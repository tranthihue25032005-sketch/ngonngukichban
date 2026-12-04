import { useState } from "react";
import { Button } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import DailyScheduleCalendar from "../../../components/admin/dashboard/DailyScheduleCalendar";
import ScheduleAssignmentModal from "../../../components/admin/schedule/ScheduleAssignmentModal";
import { useLanguage } from "../../../contexts/LanguageContext";

export default function SchedulePage() {
  const { t } = useLanguage();
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <div className="row my-2">
        <div className="col-12">
          <div className="d-flex align-items-center justify-content-between ">
            <div>
              <h2 className="fw-semibold mb-1">{t("Lịch làm việc", "Work Schedule")}</h2>
              <p className="text-muted mb-0">{t("Quản lý lịch làm việc của toàn bộ thợ", "Manage work schedules for all barbers")}</p>
            </div>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setIsModalOpen(true)}>
              {t("Phân công lịch làm việc", "Assign Work Schedule")}
            </Button>
          </div>
        </div>
      </div>

      <div className="row mt-4">
        <div className="col-lg-12">
          <div className="card w-100">
            <div className="card-body">
              <p className="text-md fw-medium fs-3 mb-1">{t("Tổng quan lịch cắt của thợ", "Barber Schedule Overview")}</p>
              <DailyScheduleCalendar />
            </div>
          </div>
        </div>
      </div>

      <ScheduleAssignmentModal
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        onSuccess={() => { 
          setTimeout(() => {
            window.location.reload(); 
          }, 1500);
        }}
      />
    </>
  );
}
