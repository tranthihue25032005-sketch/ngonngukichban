import Service from "../../../models/service.model.js";
import ServiceCategory from "../../../models/serviceCategory.model.js";
import BookingService from "../../../models/bookingService.model.js";
import { sequelize } from "../../config/database.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import { Op } from "sequelize";
import {
  searchServicesOptimized,
  syncAllServicesToMeilisearch,
  upsertServicesToMeilisearch,
  deleteServicesFromMeilisearch,
} from "../../lib/meilisearch.js";

// Sinh tên bản sao duy nhất không vượt quá 100 ký tự (VARCHAR(100))
function buildUniqueName(originalName, existingLowerNames, suffixLabel = "Bản sao") {
  const cleanBase = String(originalName || "Dịch vụ")
    .replace(/\s*\(Bản sao(?:\s+\d+)?\)\s*$/i, "")
    .trim();

  let counter = 1;
  while (counter < 1000) {
    const suffix = counter === 1 ? ` (${suffixLabel})` : ` (${suffixLabel} ${counter})`;
    const maxBaseLen = Math.max(1, 100 - suffix.length);
    const candidate = `${cleanBase.slice(0, maxBaseLen)}${suffix}`;
    if (!existingLowerNames.has(candidate.toLowerCase())) {
      existingLowerNames.add(candidate.toLowerCase());
      return candidate;
    }
    counter++;
  }
  const fallback = `${cleanBase.slice(0, 80)} (${Date.now().toString().slice(-6)})`;
  existingLowerNames.add(fallback.toLowerCase());
  return fallback;
}

export const getAll = asyncHandler(async (req, res) => {
  const { status, category_id } = req.query;
  const condition = {};
  if (status) condition.status = status;
  if (category_id) condition.category_id = category_id;

  const services = await Service.findAll({
    where: condition,
    order: [["id", "DESC"]],
  });

  return res.status(200).json({
    message: "Lấy danh sách thành công",
    services,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const service = await Service.findByPk(id);
  if (!service) {
    return res.status(404).json({
      message: "Không tìm thấy dữ liệu",
    });
  }

  return res.status(200).json({
    message: "Lấy dữ liệu thành công",
    service,
  });
});

export const create = asyncHandler(async (req, res) => {
  const {
    category_id,
    name,
    description,
    duration_minutes,
    price,
    image_url,
    is_deposit_required,
    deposit_percent,
    commission_rate,
  } = req.body;

  const existingService = await Service.findOne({ where: { name } });
  if (existingService) {
    return res.status(409).json({
      message: "Tên dịch vụ đã tồn tại",
    });
  }

  const existingCategory = await ServiceCategory.findByPk(category_id);
  if (!existingCategory) {
    return res.status(404).json({
      message: "Danh mục dịch vụ không tồn tại",
    });
  }

  const service = await Service.create({
    category_id,
    name,
    description,
    duration_minutes,
    price,
    image_url,
    is_deposit_required,
    deposit_percent,
    commissionRate: commission_rate,
  });

  void upsertServicesToMeilisearch(service);

  return res.status(201).json({
    message: "Tạo dịch vụ thành công",
    service,
  });
});
export const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const {
    name,
    category_id,
    description,
    duration_minutes,
    price,
    image_url,
    is_deposit_required,
    deposit_percent,
    commission_rate,
    status,
  } = req.body;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const service = await Service.findByPk(id);
  if (!service) {
    return res.status(404).json({
      message: "Không tìm thấy dữ liệu",
    });
  }

  if (name && name !== service.name) {
    const existingName = await Service.findOne({
      where: { name: name, id: { [Op.ne]: id } },
    });
    if (existingName) {
      return res.status(409).json({
        message: "Tên dịch vụ đã tồn tại, vui lòng chọn tên khác",
      });
    }
  }

  if (category_id && category_id !== service.category_id) {
    const categoryExists = await ServiceCategory.findByPk(category_id);
    if (!categoryExists) {
      return res.status(404).json({
        message: "Danh mục không tồn tại",
      });
    }
  }

  await service.update({
    name,
    category_id,
    description,
    duration_minutes,
    price,
    image_url,
    is_deposit_required,
    deposit_percent,
    commissionRate: commission_rate,
    status,
  });

  void upsertServicesToMeilisearch(service);

  return res.status(200).json({
    message: "Cập nhật dịch vụ thành công",
    service,
  });
});

export const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const service = await Service.findByPk(id);
  if (!service) {
    return res.status(404).json({
      message: "Không tìm thấy dịch vụ cần xóa",
    });
  }

  const bookingCount = await BookingService.count({ where: { serviceId: service.id } });
  if (bookingCount === 0) {
    const deletedId = service.id;
    await service.destroy();
    void deleteServicesFromMeilisearch(deletedId);
    return res.status(200).json({
      message: "Đã xóa dịch vụ thành công",
      hardDeleted: true,
    });
  }

  if (service.status === "INACTIVE") {
    return res.status(200).json({
      message: "Dịch vụ đang có lịch sử đặt hẹn nên được giữ ở trạng thái Ngừng hoạt động",
      hardDeleted: false,
    });
  }

  // Dịch vụ đã có lịch sử đặt hẹn -> chuyển sang INACTIVE để bảo toàn hóa đơn/lịch sử
  service.status = "INACTIVE";
  await service.save();
  void upsertServicesToMeilisearch(service);

  return res.status(200).json({
    message: "Dịch vụ đã có lịch sử đặt hẹn nên được chuyển sang Ngừng hoạt động",
    hardDeleted: false,
  });
});

// Xóa nhiều dịch vụ từ danh sách Checkbox
export const bulkDelete = asyncHandler(async (req, res) => {
  const { ids } = req.body;
  const uniqueIds = [...new Set(ids.map(Number))];

  const transaction = await sequelize.transaction();
  try {
    const services = await Service.findAll({
      where: { id: { [Op.in]: uniqueIds } },
      transaction,
    });

    if (services.length === 0) {
      await transaction.rollback();
      return res.status(404).json({ message: "Không tìm thấy bản ghi nào để xóa" });
    }

    const usedRows = await BookingService.findAll({
      where: { serviceId: { [Op.in]: uniqueIds } },
      attributes: ["serviceId"],
      group: ["serviceId"],
      transaction,
    });
    const usedSet = new Set(usedRows.map((r) => Number(r.serviceId)));

    const hardDeleteIds = [];
    const softDeleteIds = [];
    for (const s of services) {
      if (usedSet.has(Number(s.id))) {
        softDeleteIds.push(s.id);
      } else {
        hardDeleteIds.push(s.id);
      }
    }

    if (hardDeleteIds.length > 0) {
      await Service.destroy({ where: { id: { [Op.in]: hardDeleteIds } }, transaction });
    }
    if (softDeleteIds.length > 0) {
      await Service.update(
        { status: "INACTIVE" },
        { where: { id: { [Op.in]: softDeleteIds } }, transaction }
      );
    }

    await transaction.commit();

    if (hardDeleteIds.length > 0) void deleteServicesFromMeilisearch(hardDeleteIds);
    if (softDeleteIds.length > 0) {
      const updatedSoft = await Service.findAll({ where: { id: { [Op.in]: softDeleteIds } } });
      void upsertServicesToMeilisearch(updatedSoft);
    }

    const parts = [];
    if (hardDeleteIds.length > 0) parts.push(`đã xóa vĩnh viễn ${hardDeleteIds.length} bản ghi`);
    if (softDeleteIds.length > 0) parts.push(`ngừng hoạt động ${softDeleteIds.length} bản ghi đang có lịch sử đặt hẹn`);

    return res.status(200).json({
      message: `Xử lý thành công: ${parts.join(", ")}.`,
      deletedCount: hardDeleteIds.length,
      deactivatedCount: softDeleteIds.length,
    });
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
});

// Sao chép 1 bản ghi
export const cloneOne = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (isNaN(id)) {
    return res.status(400).json({ message: "ID không hợp lệ" });
  }

  const source = await Service.findByPk(id);
  if (!source) {
    return res.status(404).json({ message: "Không tìm thấy dịch vụ cần sao chép" });
  }

  const allServices = await Service.findAll({ attributes: ["name"] });
  const existingNames = new Set(allServices.map((s) => String(s.name).toLowerCase()));
  const newName = buildUniqueName(source.name, existingNames, "Bản sao");

  const cloned = await Service.create({
    category_id: source.category_id,
    name: newName,
    description: source.description,
    duration_minutes: source.duration_minutes,
    price: source.price,
    image_url: source.image_url,
    is_spa: source.is_spa,
    is_deposit_required: source.is_deposit_required,
    deposit_percent: source.deposit_percent,
    commissionRate: source.commissionRate ?? 0,
    status: source.status,
  });

  void upsertServicesToMeilisearch(cloned);

  return res.status(201).json({
    message: `Đã sao chép thành công thành "${cloned.name}"`,
    service: cloned,
  });
});

// Sao chép nhiều bản ghi được chọn
export const bulkClone = asyncHandler(async (req, res) => {
  const { ids } = req.body;
  const uniqueIds = [...new Set(ids.map(Number))];

  const transaction = await sequelize.transaction();
  try {
    const sources = await Service.findAll({
      where: { id: { [Op.in]: uniqueIds } },
      order: [["id", "ASC"]],
      transaction,
    });

    if (sources.length === 0) {
      await transaction.rollback();
      return res.status(404).json({ message: "Không tìm thấy bản ghi nào để sao chép" });
    }

    const allServices = await Service.findAll({ attributes: ["name"], transaction });
    const existingNames = new Set(allServices.map((s) => String(s.name).toLowerCase()));

    const createdList = [];
    for (const source of sources) {
      const newName = buildUniqueName(source.name, existingNames, "Bản sao");
      const cloned = await Service.create(
        {
          category_id: source.category_id,
          name: newName,
          description: source.description,
          duration_minutes: source.duration_minutes,
          price: source.price,
          image_url: source.image_url,
          is_spa: source.is_spa,
          is_deposit_required: source.is_deposit_required,
          deposit_percent: source.deposit_percent,
          commissionRate: source.commissionRate ?? 0,
          status: source.status,
        },
        { transaction }
      );
      createdList.push(cloned);
    }

    await transaction.commit();
    void upsertServicesToMeilisearch(createdList);
    return res.status(201).json({
      message: `Đã sao chép thành công ${createdList.length} bản ghi`,
      clonedCount: createdList.length,
      services: createdList,
    });
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
});

// Import hàng loạt từ Excel / JSON / XML
export const bulkImport = asyncHandler(async (req, res) => {
  const { items, skipDuplicates = false } = req.body;

  const transaction = await sequelize.transaction();
  try {
    const categories = await ServiceCategory.findAll({ order: [["id", "ASC"]], transaction });
    if (categories.length === 0) {
      await transaction.rollback();
      return res.status(400).json({ message: "Hệ thống chưa có danh mục dịch vụ nào để gắn dữ liệu Import" });
    }

    const categoryById = new Map(categories.map((c) => [Number(c.id), c.id]));
    const categoryByName = new Map(
      categories.map((c) => [String(c.name || "").trim().toLowerCase(), c.id])
    );
    const defaultCategoryId = categories[0].id;

    const allServices = await Service.findAll({ attributes: ["name"], transaction });
    const existingNames = new Set(allServices.map((s) => String(s.name).toLowerCase()));

    const createdList = [];
    let skippedCount = 0;

    for (const item of items) {
      const rawName = String(item.name || "").trim();
      if (!rawName) {
        skippedCount++;
        continue;
      }

      let finalName = rawName.slice(0, 100);
      if (existingNames.has(finalName.toLowerCase())) {
        if (skipDuplicates) {
          skippedCount++;
          continue;
        }
        finalName = buildUniqueName(finalName, existingNames, "Import");
      } else {
        existingNames.add(finalName.toLowerCase());
      }

      let resolvedCategoryId = defaultCategoryId;
      if (item.category_id && categoryById.has(Number(item.category_id))) {
        resolvedCategoryId = Number(item.category_id);
      } else if (item.category_name) {
        const matched = categoryByName.get(String(item.category_name).trim().toLowerCase());
        if (matched) resolvedCategoryId = matched;
      }

      const isDeposit = Boolean(item.is_deposit_required);
      const depositPercent = isDeposit
        ? Math.min(100, Math.max(1, Number(item.deposit_percent) || 30))
        : 0;

      const created = await Service.create(
        {
          category_id: resolvedCategoryId,
          name: finalName,
          description: item.description ? String(item.description) : "",
          duration_minutes: Math.max(1, parseInt(item.duration_minutes, 10) || 30),
          price: Math.max(0, Number(item.price) || 0),
          image_url: item.image_url ? String(item.image_url) : "",
          is_spa: Boolean(item.is_spa),
          is_deposit_required: isDeposit,
          deposit_percent: depositPercent,
          commissionRate: Math.min(100, Math.max(0, Number(item.commission_rate) || 0)),
          status: item.status === "INACTIVE" ? "INACTIVE" : "ACTIVE",
        },
        { transaction }
      );
      createdList.push(created);
    }

    await transaction.commit();
    void upsertServicesToMeilisearch(createdList);
    return res.status(201).json({
      message: `Import thành công ${createdList.length} dịch vụ${skippedCount > 0 ? ` (bỏ qua ${skippedCount} dòng trùng/lỗi)` : ""}!`,
      createdCount: createdList.length,
      skippedCount,
      services: createdList,
    });
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
});

// Tìm kiếm tối ưu từ khóa bằng Meilisearch (tiếng Việt không dấu, chịu lỗi chính tả, từ đồng nghĩa, highlight)
export const searchServices = asyncHandler(async (req, res) => {
  const { q = "", category_id, status, minPrice, maxPrice, sort, limit = 100, offset = 0 } = req.query;

  const result = await searchServicesOptimized({
    q,
    category_id: category_id ? Number(category_id) : undefined,
    status: status || undefined,
    minPrice,
    maxPrice,
    sort,
    limit: Number(limit) || 100,
    offset: Number(offset) || 0,
  });

  return res.status(200).json({
    success: true,
    message: "Tìm kiếm thành công",
    services: result.hits,
    meta: {
      total: result.estimatedTotalHits,
      processingTimeMs: result.processingTimeMs,
      engine: result.engine,
      query: result.query,
    },
  });
});

// Đồng bộ lại toàn bộ dữ liệu dịch vụ từ PostgreSQL sang Meilisearch
export const reindexSearch = asyncHandler(async (req, res) => {
  const result = await syncAllServicesToMeilisearch();
  if (!result.synced) {
    return res.status(503).json({
      success: false,
      message: "Không thể kết nối Meilisearch (kiểm tra Docker container cổng 7700)",
    });
  }
  return res.status(200).json({
    success: true,
    message: `Đã đồng bộ thành công ${result.count} dịch vụ sang Meilisearch!`,
    count: result.count,
  });
});
