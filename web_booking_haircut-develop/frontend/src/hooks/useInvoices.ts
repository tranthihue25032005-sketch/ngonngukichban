import { useQuery } from "@tanstack/react-query";
import { invoiceService, GetInvoicesParams } from "../services/invoice.service";

export const useInvoices = (params?: GetInvoicesParams) => {
  return useQuery({
    queryKey: ["invoices", params],
    queryFn: async () => {
      const response = await invoiceService.getInvoices(params);
      return response.data;
    },
  });
};

export const useInvoiceDetail = (id: number) => {
  return useQuery({
    queryKey: ["invoices", id],
    queryFn: async () => {
      if (!id) return null;
      const response = await invoiceService.getInvoiceById(id);
      return response.data;
    },
    enabled: !!id,
  });
};
