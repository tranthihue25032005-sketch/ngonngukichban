// Cấu hình giới hạn số lượng dịch vụ tối đa được chọn cho từng danh mục
export type CategoryLimitRule =
  | {
      kind: "static";
      categoryName: string;
      maxPerCategory: number;
      label: string;
      // Nhóm dịch vụ chỉ được chọn 1 cái duy nhất
      mutuallyExclusiveGroups?: MutuallyExclusiveGroup[];
      extras?: ExtraUnlock[];
    }
  | {
      kind: "conditional";
      categoryName: string;
      maxPerCategory: number;
      unlockWhenSelectedNames: string[];
      label: string;
      // Số anchor phải match để trigger +bonus (mặc định 1).
      unlockMinMatches?: number;
      // Số slot cộng thêm mỗi lần trigger (mặc định 1).
      unlockBonusSlots?: number;
      mutuallyExclusiveGroups?: MutuallyExclusiveGroup[];
      extras?: ExtraUnlock[];
    };

export type MutuallyExclusiveGroup = {
  // Chỉ áp dụng cho DV có tên match.
  serviceNameContains?: string[];
  serviceNameEquals?: string[];
  // Số DV tối đa có thể chọn đồng thời trong nhóm (mặc định 1).
  cap?: number;
  label: string;
};

export type ExtraUnlock = {
  anchorNames: string[];
  appliesToCategoryNames: string[];
  serviceNameContains?: string[];
  serviceNameEquals?: string[];
  extraCap: number;
  label: string;
};

// Back-compat alias cho code cũ đọc .matchBy/.value/.maxPerCategory.
export type CategoryLimit = Extract<CategoryLimitRule, { kind: "static" }>;

// Thứ tự apply: static trước, conditional sau. Conditional chỉ áp dụng đúng category của DV đang xét.
export const CATEGORY_LIMITS: CategoryLimitRule[] = [
  { kind: "static", categoryName: "Cắt", maxPerCategory: 1, label: "Cắt" },
  { kind: "static", categoryName: "Uốn", maxPerCategory: 1, label: "Uốn" },
  {
    kind: "conditional",
    categoryName: "Nhuộm",
    maxPerCategory: 1,
    unlockWhenSelectedNames: ["Tẩy"],
    label: "Nhuộm",
  },
  {
    kind: "conditional",
    categoryName: "Thư giãn và chăm sóc da",
    maxPerCategory: 2,
    unlockWhenSelectedNames: [
      "Lấy ráy tai",
      "Chăm sóc da mặt",
      "Gội thư giãn",
      "Gội thư giản cổ vai gáy",
    ],
    unlockMinMatches: 2,
    unlockBonusSlots: 1,
    label: "Thư giãn và chăm sóc da",
    // Trong nhóm "gội" chỉ được chọn 1 cái (mutex).
    mutuallyExclusiveGroups: [
      {
        serviceNameContains: ["Gội"],
        cap: 1,
        label: "Chỉ được chọn 1 dịch vụ gội",
      },
    ],
  },
  { kind: "static", categoryName: "Dưỡng tóc", maxPerCategory: 1, label: "Dưỡng tóc" },
  { kind: "static", categoryName: "Combo", maxPerCategory: 1, label: "Combo" },
];

export const MAX_TOTAL_SERVICES = 5;

const DEFAULT_LIMIT = 1;

const norm = (s: string) => s.trim().toLowerCase();

// Tìm static rule cho 1 service dựa trên categoryName (case-insensitive).
export const getCategoryLimit = (service: {
  categoryName: string;
}): CategoryLimit | null => {
  const hit = CATEGORY_LIMITS.find(
    (l) =>
      l.kind === "static" &&
      norm(l.categoryName) === norm(service.categoryName),
  );
  return (hit ?? null) as CategoryLimit | null;
};

// Tìm rule (static hoặc conditional) áp dụng cho service.
const findRuleForService = (
  service: { categoryName: string },
): CategoryLimitRule | null => {
  return (
    CATEGORY_LIMITS.find(
      (l) => norm(l.categoryName) === norm(service.categoryName),
    ) ?? null
  );
};

const nameMatchesExtra = (
  serviceName: string,
  extra: ExtraUnlock,
): boolean => {
  const n = norm(serviceName);
  if (extra.serviceNameEquals?.some((v) => norm(v) === n)) return true;
  if (extra.serviceNameContains?.some((v) => n.includes(norm(v)))) return true;
  return false;
};

const nameMatchesGroup = (
  serviceName: string,
  group: MutuallyExclusiveGroup,
): boolean => {
  const n = norm(serviceName);
  if (group.serviceNameEquals?.some((v) => norm(v) === n)) return true;
  if (group.serviceNameContains?.some((v) => n.includes(norm(v)))) return true;
  return false;
};

// Trả về { disabled, reason } kiểm tra điều kiện mutex cho 1 service
export const mutexStatusForService = (
  service: { id: number; categoryName: string; name: string },
  selectedIds: readonly number[],
  services: readonly {
    id: number;
    categoryName: string;
    name: string;
  }[],
): { disabled: boolean; reason?: string } => {
  const isCurrentServiceCombo = norm(service.categoryName) === "combo";
  const selectedCombo = services.find(s => selectedIds.includes(s.id) && norm(s.categoryName) === "combo" && s.id !== service.id);

  if (selectedCombo && !isCurrentServiceCombo) {
    if (norm(service.categoryName) === "cắt" && norm(selectedCombo.name).includes("cắt")) {
      return { disabled: true, reason: "Bạn đã chọn Combo (bao gồm cắt) nên không thể chọn cắt lẻ." };
    }
    if (norm(service.name).includes("gội") && norm(selectedCombo.name).includes("gội")) {
      return { disabled: true, reason: "Bạn đã chọn Combo (bao gồm gội) nên không thể chọn gội lẻ." };
    }
    if (norm(service.name).includes("ráy tai") && norm(selectedCombo.name).includes("ráy tai")) {
      return { disabled: true, reason: "Bạn đã chọn Combo (bao gồm ráy tai) nên không thể chọn lẻ." };
    }
    if (norm(service.name).includes("chăm sóc da") && norm(selectedCombo.name).includes("chăm sóc da")) {
      return { disabled: true, reason: "Bạn đã chọn Combo (bao gồm chăm sóc da) nên không thể chọn lẻ." };
    }
  }

  if (isCurrentServiceCombo) {
    const conflictCat = norm(service.name).includes("cắt") && services.some(s => selectedIds.includes(s.id) && norm(s.categoryName) === "cắt");
    const conflictGoi = norm(service.name).includes("gội") && services.some(s => selectedIds.includes(s.id) && norm(s.categoryName) !== "combo" && norm(s.name).includes("gội"));
    const conflictTai = norm(service.name).includes("ráy tai") && services.some(s => selectedIds.includes(s.id) && norm(s.categoryName) !== "combo" && norm(s.name).includes("ráy tai"));
    const conflictDa = norm(service.name).includes("chăm sóc da") && services.some(s => selectedIds.includes(s.id) && norm(s.categoryName) !== "combo" && norm(s.name).includes("chăm sóc da"));

    if (conflictCat || conflictGoi || conflictTai || conflictDa) {
      return { disabled: true, reason: "Bạn đã chọn dịch vụ lẻ (Cắt/Gội) có trong Combo này. Vui lòng bỏ chọn dịch vụ lẻ trước." };
    }
  }
  
  const rule = findRuleForService(service);
  if (!rule || !rule.mutuallyExclusiveGroups) return { disabled: false };
  for (const group of rule.mutuallyExclusiveGroups) {
    if (!nameMatchesGroup(service.name, group)) continue;
    const cap = group.cap ?? 1;
    const sameGroupSelected = services.filter(
      (s) =>
        selectedIds.includes(s.id) &&
        s.id !== service.id &&
        norm(s.categoryName) === norm(service.categoryName) &&
        nameMatchesGroup(s.name, group),
    ).length;
    if (sameGroupSelected >= cap) {
      return { disabled: true, reason: group.label };
    }
  }
  return { disabled: false };
};

const isAnchorSatisfied = (
  service: { categoryName: string; name: string },
  rule: CategoryLimitRule,
  selectedIds: readonly number[],
  services: readonly {
    id: number;
    categoryName: string;
    name: string;
  }[],
): boolean => {
  if (!rule.extras || rule.extras.length === 0) return false;
  return rule.extras.some((extra) =>
    services.some(
      (s) =>
        selectedIds.includes(s.id) &&
        norm(s.categoryName) === norm(service.categoryName) &&
        extra.anchorNames.some((a) => norm(a) === norm(s.name)),
    ),
  );
};

const extraCapForService = (
  service: { categoryName: string; name: string },
  selectedIds: readonly number[],
  services: readonly {
    id: number;
    categoryName: string;
    name: string;
  }[],
): number => {
  let total = 0;
  for (const rule of CATEGORY_LIMITS) {
    if (!rule.extras) continue;
    const ruleCategoryOk =
      norm(rule.categoryName) !== norm(service.categoryName);
    if (!ruleCategoryOk) continue;
    for (const extra of rule.extras) {
      const categoryOk = extra.appliesToCategoryNames.some(
        (c) => norm(c) === norm(service.categoryName),
      );
      if (!categoryOk) continue;
      const anchorHit = services.some(
        (s) =>
          selectedIds.includes(s.id) &&
          norm(s.categoryName) === norm(rule.categoryName) &&
          extra.anchorNames.some((a) => norm(a) === norm(s.name)),
      );
      if (!anchorHit) continue;
      // Đếm số DV đã chọn khớp filter trong category đích.
      const used = services.filter(
        (s) =>
          selectedIds.includes(s.id) &&
          norm(s.categoryName) === norm(service.categoryName) &&
          nameMatchesExtra(s.name, extra),
      ).length;
      // Cộng phần extra chưa dùng.
      total += Math.max(0, extra.extraCap - used);
    }
  }
  return total;
};

// Tính max cap cho service, xét selection hiện tại và các slot mở rộng
export const effectiveMaxForService = (
  service: {
    id: number;
    categoryName: string;
    name: string;
  },
  selectedIds: readonly number[],
  services: readonly {
    id: number;
    categoryName: string;
    name: string;
  }[],
): number => {
  // 1. Cap riêng của category hiện tại.
  const ownRule = findRuleForService(service);
  let cap = DEFAULT_LIMIT;
  if (ownRule) {
    if (ownRule.kind === "static") {
      cap = ownRule.maxPerCategory;
    } else {
      const matchedNames = new Set(
        ownRule.unlockWhenSelectedNames.map((u) => norm(u)),
      );
      const unlockHits = services.filter(
        (s) =>
          selectedIds.includes(s.id) &&
          norm(s.categoryName) === norm(service.categoryName) &&
          matchedNames.has(norm(s.name)),
      );
      const minMatches = ownRule.unlockMinMatches ?? 1;
      const bonus = ownRule.unlockBonusSlots ?? 1;
      cap =
        unlockHits.length >= minMatches
          ? ownRule.maxPerCategory + bonus
          : ownRule.maxPerCategory;
    }
  }

  // 2. Extras từ category khác (anchor kích hoạt).
  cap += extraCapForService(service, selectedIds, services);

  // 3. Anchor cũng có thể mở cho chính category đó khi rule có extras
  //    và appliesToCategoryNames chứa categoryName hiện tại.
  for (const rule of CATEGORY_LIMITS) {
    if (!rule.extras) continue;
    if (
      norm(rule.categoryName) !== norm(service.categoryName) &&
      isAnchorSatisfied(service, rule, selectedIds, services)
    ) {
      // đã tính ở extraCapForService (category khác). Bỏ qua.
      continue;
    }
  }

  return cap;
};

// Helper đếm số dịch vụ đã chọn (áp dụng cho badge UI)
export const effectiveMaxForCategory = (
  categoryName: string,
  selectedIds: readonly number[],
  services: readonly {
    id: number;
    categoryName: string;
    name: string;
  }[],
): number => {
  const probe: { id: number; categoryName: string; name: string } = {
    id: -1,
    categoryName,
    name: "",
  };
  return effectiveMaxForService(probe, selectedIds, services);
};