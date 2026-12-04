import { useQuery } from "@tanstack/react-query";
import { voucherService } from "../services/voucher.service";

export const useVouchers = () => {
  return useQuery({
    queryKey: ["availableVouchers"],
    queryFn: voucherService.getAvailableVouchers,
  });
};
