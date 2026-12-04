import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp, ConfigProvider } from "antd";
import viVN from "antd/locale/vi_VN";
import enUS from "antd/locale/en_US";
import "./index.css";
import "./assets/components.css";
import App from "./App.tsx";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { LanguageProvider, useLanguage } from "./contexts/LanguageContext";
import ZaloPayDialog from "./components/customer/ZaloPayDialog";

const queryClient = new QueryClient();

function AppProviders() {
  const { lang } = useLanguage();
  return (
    <ConfigProvider locale={lang === "en" ? enUS : viVN}>
      <AntdApp>
        <AuthProvider>
          <App />
          <ZaloPayDialog />
        </AuthProvider>
      </AntdApp>
    </ConfigProvider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <AppProviders />
        </LanguageProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>,
);