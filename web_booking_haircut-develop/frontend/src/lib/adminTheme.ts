// Bật / tắt giao diện "Luxe" cho các layout quản trị (Admin, Lễ tân, Thợ)
const LUXE_LINK_ID = "admin-luxe-css";
const LUXE_BODY_CLASS = "vf-admin-theme";

export const enableAdminTheme = () => {
  if (typeof document === "undefined") return;
  if (!document.getElementById(LUXE_LINK_ID)) {
    const link = document.createElement("link");
    link.id = LUXE_LINK_ID;
    link.rel = "stylesheet";
    link.href = "/css/admin/admin-luxe.css";
    document.head.appendChild(link);
  }
  document.body.classList.add(LUXE_BODY_CLASS);
};

export const disableAdminTheme = () => {
  if (typeof document === "undefined") return;
  document.getElementById(LUXE_LINK_ID)?.remove();
  document.body.classList.remove(LUXE_BODY_CLASS);
};
