import Service from "../../models/service.model.js";
import ServiceCategory from "../../models/serviceCategory.model.js";

const SERVICES_INDEX = "services";

function getMeiliConfig() {
  return {
    host: (process.env.MEILI_HOST || "http://127.0.0.1:7700").replace(/\/+$/, ""),
    apiKey: process.env.MEILI_MASTER_KEY || "vintage_fade_meili_master_key_2026",
  };
}

// Chuẩn hóa tiếng Việt không dấu để tối ưu tìm kiếm keyword
export function normalizeVietnamese(str = "") {
  return String(str)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ")
    .trim();
}

// Bộ từ đồng nghĩa chuyên ngành Barber Shop (Việt + Anh)
export const BARBER_SYNONYMS = {
  cat: ["cat toc", "hot toc", "haircut", "tia toc"],
  "cat toc": ["cat", "hot toc", "haircut"],
  "hot toc": ["cat toc", "cat"],
  haircut: ["cat toc", "cat"],
  uon: ["xoan", "uon xoan", "perm", "lam xoan"],
  xoan: ["uon", "uon xoan", "perm"],
  perm: ["uon", "uon xoan"],
  nhuom: ["nhuom toc", "nhuom mau", "color", "doi mau"],
  color: ["nhuom", "nhuom mau"],
  bac: ["phu bac", "nhuom phu bac", "toc bac"],
  goi: ["goi dau", "thu gian", "massage", "duong sinh", "spa"],
  "goi dau": ["goi", "thu gian", "duong sinh"],
  massage: ["goi", "thu gian", "co vai gay", "duong sinh"],
  "ray tai": ["lay ray tai", "ngoay tai"],
  "da mat": ["cham soc da", "skin", "mat na", "spa"],
  "tre em": ["be trai", "kid", "nho"],
  "ep side": ["ep toc", "down perm", "ep mai"],
  tay: ["tay toc", "nang tone", "bleach"],
  "phuc hoi": ["duong toc", "lipid", "hap dau"],
};

async function meiliFetch(endpoint, options = {}, timeoutMs = 4000) {
  const { host, apiKey } = getMeiliConfig();
  const headers = {
    "Content-Type": "application/json",
    ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${host}${endpoint}`, {
    ...options,
    headers,
    signal: AbortSignal.timeout(timeoutMs),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.message || `Meilisearch HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function waitForMeiliTask(taskUid, maxWaitMs = 5000) {
  if (taskUid === undefined || taskUid === null) return null;
  const started = Date.now();
  while (Date.now() - started < maxWaitMs) {
    const task = await meiliFetch(`/tasks/${taskUid}`, { method: "GET" }, 2500);
    if (task.status === "succeeded" || task.status === "failed") {
      return task;
    }
    await new Promise((r) => setTimeout(r, 80));
  }
  return null;
}

export async function checkMeiliHealth() {
  try {
    const health = await meiliFetch("/health", { method: "GET" }, 1500);
    return health?.status === "available";
  } catch {
    return false;
  }
}

export function buildServiceDocument(service, categoryName = "") {
  const plain = typeof service.toJSON === "function" ? service.toJSON() : service;
  const name = String(plain.name || "");
  const description = String(plain.description || "");
  const catName = String(categoryName || "");

  return {
    id: Number(plain.id),
    category_id: Number(plain.category_id),
    category_name: catName,
    category_name_normalized: normalizeVietnamese(catName),
    name,
    name_normalized: normalizeVietnamese(name),
    description,
    description_normalized: normalizeVietnamese(description),
    duration_minutes: Number(plain.duration_minutes || 0),
    price: Number(plain.price || 0),
    image_url: plain.image_url || "",
    is_spa: Boolean(plain.is_spa),
    is_deposit_required: Boolean(plain.is_deposit_required),
    deposit_percent: Number(plain.deposit_percent || 0),
    commission_rate: Number(plain.commission_rate ?? plain.commissionRate ?? 0),
    status: plain.status || "ACTIVE",
    created_at: plain.created_at ? new Date(plain.created_at).toISOString() : null,
    updated_at: plain.updated_at ? new Date(plain.updated_at).toISOString() : null,
  };
}

// Khởi tạo Index và cấu hình tối ưu Keyword tiếng Việt + Typo Tolerance + Synonyms
export async function configureServicesIndex() {
  try {
    await meiliFetch("/indexes", {
      method: "POST",
      body: JSON.stringify({ uid: SERVICES_INDEX, primaryKey: "id" }),
    });
  } catch {
    // Index đã tồn tại
  }

  const task = await meiliFetch(`/indexes/${SERVICES_INDEX}/settings`, {
    method: "PATCH",
    body: JSON.stringify({
      searchableAttributes: [
        "name",
        "name_normalized",
        "category_name",
        "category_name_normalized",
        "description",
        "description_normalized",
      ],
      filterableAttributes: [
        "category_id",
        "status",
        "price",
        "duration_minutes",
        "is_spa",
        "is_deposit_required",
      ],
      sortableAttributes: ["price", "duration_minutes", "id", "created_at"],
      rankingRules: [
        "words",
        "typo",
        "proximity",
        "attribute",
        "sort",
        "exactness",
      ],
      typoTolerance: {
        enabled: true,
        minWordSizeForTypos: {
          oneTypo: 3,
          twoTypos: 6,
        },
      },
      synonyms: BARBER_SYNONYMS,
    }),
  });

  if (task?.taskUid !== undefined) {
    await waitForMeiliTask(task.taskUid);
  }
}

// Đồng bộ toàn bộ bảng services từ PostgreSQL sang Meilisearch
export async function syncAllServicesToMeilisearch() {
  const healthy = await checkMeiliHealth();
  if (!healthy) {
    console.warn("[Meilisearch] Container chưa sẵn sàng (port 7700), sẽ tự dùng PostgreSQL fallback khi tìm kiếm.");
    return { synced: false, count: 0 };
  }

  await configureServicesIndex();

  const [services, categories] = await Promise.all([
    Service.findAll({ order: [["id", "ASC"]] }),
    ServiceCategory.findAll(),
  ]);
  const catMap = new Map(categories.map((c) => [Number(c.id), c.name]));
  const docs = services.map((s) => buildServiceDocument(s, catMap.get(Number(s.category_id)) || ""));

  // Xóa sạch document cũ rồi nạp mới để đảm bảo khớp 100% với PostgreSQL
  const delTask = await meiliFetch(`/indexes/${SERVICES_INDEX}/documents`, {
    method: "DELETE",
  });
  if (delTask?.taskUid !== undefined) {
    await waitForMeiliTask(delTask.taskUid);
  }

  if (docs.length > 0) {
    const addTask = await meiliFetch(`/indexes/${SERVICES_INDEX}/documents`, {
      method: "POST",
      body: JSON.stringify(docs),
    });
    if (addTask?.taskUid !== undefined) {
      await waitForMeiliTask(addTask.taskUid);
    }
  }

  console.log(`[Meilisearch] Đã đồng bộ thành công ${docs.length} dịch vụ vào index "${SERVICES_INDEX}".`);
  return { synced: true, count: docs.length };
}

export async function upsertServicesToMeilisearch(serviceList) {
  try {
    const arr = Array.isArray(serviceList) ? serviceList : [serviceList];
    if (arr.length === 0) return;
    const categories = await ServiceCategory.findAll();
    const catMap = new Map(categories.map((c) => [Number(c.id), c.name]));
    const docs = arr.map((s) => buildServiceDocument(s, catMap.get(Number(s.category_id)) || ""));
    await meiliFetch(`/indexes/${SERVICES_INDEX}/documents`, {
      method: "POST",
      body: JSON.stringify(docs),
    });
  } catch (err) {
    console.warn("[Meilisearch] Đồng bộ upsert bỏ qua:", err.message);
  }
}

export async function deleteServicesFromMeilisearch(ids) {
  try {
    const arr = (Array.isArray(ids) ? ids : [ids]).map(Number).filter((n) => !Number.isNaN(n));
    if (arr.length === 0) return;
    await meiliFetch(`/indexes/${SERVICES_INDEX}/documents/delete-batch`, {
      method: "POST",
      body: JSON.stringify(arr),
    });
  } catch (err) {
    console.warn("[Meilisearch] Đồng bộ delete bỏ qua:", err.message);
  }
}

// Tính khoảng cách Levenshtein nhẹ cho chế độ fallback khi Meilisearch tắt
function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[m][n];
}

async function searchFallbackPostgres({ q, category_id, status, minPrice, maxPrice, limit = 100, offset = 0 }) {
  const t0 = Date.now();
  const [services, categories] = await Promise.all([
    Service.findAll({ order: [["id", "DESC"]] }),
    ServiceCategory.findAll(),
  ]);
  const catMap = new Map(categories.map((c) => [Number(c.id), c.name]));

  const normQ = normalizeVietnamese(q);
  const rawTokens = normQ ? normQ.split(" ").filter(Boolean) : [];
  // Mở rộng từ đồng nghĩa cho chế độ fallback
  const expandedGroups = rawTokens.map((tok) => {
    const syns = BARBER_SYNONYMS[tok] || [];
    return [tok, ...syns.map((s) => normalizeVietnamese(s))];
  });

  let docs = services.map((s) => buildServiceDocument(s, catMap.get(Number(s.category_id)) || ""));

  if (category_id) docs = docs.filter((d) => d.category_id === Number(category_id));
  if (status) docs = docs.filter((d) => d.status === status);
  if (minPrice !== undefined && minPrice !== "") docs = docs.filter((d) => d.price >= Number(minPrice));
  if (maxPrice !== undefined && maxPrice !== "") docs = docs.filter((d) => d.price <= Number(maxPrice));

  if (normQ) {
    const scored = [];
    for (const d of docs) {
      const haystack = `${d.name_normalized} ${d.category_name_normalized} ${d.description_normalized}`;
      const words = haystack.split(/[^a-z0-9]+/).filter(Boolean);
      let score = 0;
      if (d.name_normalized.includes(normQ)) score += 100;
      if (d.category_name_normalized.includes(normQ)) score += 50;
      if (d.description_normalized.includes(normQ)) score += 25;

      let matchedTokens = 0;
      for (const group of expandedGroups) {
        const hit = group.some((g) => {
          if (haystack.includes(g)) return true;
          return words.some((w) => g.length >= 3 && levenshtein(w, g) <= 1);
        });
        if (hit) {
          matchedTokens++;
          score += 20;
        }
      }
      if (score > 0 && matchedTokens >= Math.max(1, Math.ceil(rawTokens.length * 0.6))) {
        scored.push({ ...d, _rankingScore: Math.min(1, score / 150) });
      }
    }
    scored.sort((a, b) => b._rankingScore - a._rankingScore);
    docs = scored;
  }

  const total = docs.length;
  const paged = docs.slice(offset, offset + limit);

  return {
    hits: paged,
    estimatedTotalHits: total,
    processingTimeMs: Date.now() - t0,
    engine: "postgres_fallback",
    query: q || "",
  };
}

// Tìm kiếm tối ưu bằng Meilisearch (kèm tự động Highlight từ khóa + Fallback an toàn)
export async function searchServicesOptimized({
  q = "",
  category_id,
  status,
  minPrice,
  maxPrice,
  sort,
  limit = 100,
  offset = 0,
}) {
  const filters = [];
  if (category_id) filters.push(`category_id = ${Number(category_id)}`);
  if (status) filters.push(`status = "${String(status).replace(/"/g, "")}"`);
  if (minPrice !== undefined && minPrice !== "") filters.push(`price >= ${Number(minPrice)}`);
  if (maxPrice !== undefined && maxPrice !== "") filters.push(`price <= ${Number(maxPrice)}`);

  const body = {
    q: String(q || "").trim(),
    limit: Number(limit) || 100,
    offset: Number(offset) || 0,
    attributesToHighlight: ["name", "description", "category_name"],
    highlightPreTag: "<mark>",
    highlightPostTag: "</mark>",
    showRankingScore: true,
    ...(filters.length > 0 ? { filter: filters } : {}),
    ...(sort ? { sort: Array.isArray(sort) ? sort : [sort] } : {}),
  };

  try {
    let result = await meiliFetch(`/indexes/${SERVICES_INDEX}/search`, {
      method: "POST",
      body: JSON.stringify(body),
    }, 3000);

    // Nếu tìm có dấu gõ lỗi nhẹ mà chưa ra -> tự thử chuẩn hóa không dấu 1 lần nữa
    if (body.q && (!result.hits || result.hits.length === 0)) {
      const normalizedQ = normalizeVietnamese(body.q);
      if (normalizedQ && normalizedQ !== body.q.toLowerCase()) {
        const retryResult = await meiliFetch(`/indexes/${SERVICES_INDEX}/search`, {
          method: "POST",
          body: JSON.stringify({ ...body, q: normalizedQ }),
        }, 3000);
        if (retryResult.hits?.length > 0) {
          result = retryResult;
        }
      }
    }

    return {
      hits: result.hits || [],
      estimatedTotalHits: result.estimatedTotalHits ?? (result.hits?.length || 0),
      processingTimeMs: result.processingTimeMs ?? 0,
      engine: "meilisearch",
      query: body.q,
    };
  } catch (err) {
    console.warn("[Meilisearch] Lỗi tìm kiếm, chuyển sang PostgreSQL fallback:", err.message);
    return searchFallbackPostgres({ q, category_id, status, minPrice, maxPrice, limit, offset });
  }
}
