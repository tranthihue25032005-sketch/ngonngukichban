import ServiceCategory from "../../../models/serviceCategory.model.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import Service from "../../../models/service.model.js";
import { Op } from "sequelize";

export const getAll = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const condition = {};
  if (status) {
    condition.status = status;
  }

  let serviceCategories = await ServiceCategory.findAll({
    where: condition,
    order: [["id", "DESC"]],
  });

  const orderMap = {
    "combo": 1,
    "cắt": 2,
    "uốn": 3,
    "nhuộm": 4,
    "thư giãn": 5, // Matches "Thư giãn và chăm sóc da"
    "chăm sóc da": 5,
    "dưỡng": 6, // Matches "Dưỡng tóc"
  };

  serviceCategories.sort((a, b) => {
    const nameA = a.name.toLowerCase();
    const nameB = b.name.toLowerCase();

    const getOrder = (name) => {
      for (const [key, val] of Object.entries(orderMap)) {
        if (name.includes(key)) return val;
      }
      return 999;
    };

    const orderA = getOrder(nameA);
    const orderB = getOrder(nameB);

    if (orderA !== orderB) {
      return orderA - orderB;
    }
    return 0;
  });

  return res.status(200).json({
    message: "Lấy danh sách thành công",
    serviceCategories,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const serviceCategory = await ServiceCategory.findByPk(id);
  if (!serviceCategory) {
    return res.status(404).json({
      message: "Không tìm thấy dữ liệu",
    });
  }

  return res.status(200).json({
    message: "Lấy dữ liệu thành công",
    serviceCategory,
  });
});

export const create = asyncHandler(async (req, res) => {
  const { name, description } = req.body;

  const existing = await ServiceCategory.findOne({ where: { name } });
  if (existing) {
    return res.status(409).json({
      message: "Tên danh mục dịch vụ đã tồn tại",
    });
  }

  const serviceCategory = await ServiceCategory.create({ name, description });

  return res.status(201).json({
    message: "Tạo danh mục dịch vụ thành công",
    serviceCategory,
  });
});

export const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description } = req.body;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const serviceCategory = await ServiceCategory.findByPk(id);
  if (!serviceCategory) {
    return res.status(404).json({
      message: "Không tìm thấy dữ liệu",
    });
  }

  if (name && name !== serviceCategory.name) {
    const existingName = await ServiceCategory.findOne({
      where: { name: name, id: { [Op.ne]: id } },
    });
    if (existingName) {
      return res.status(409).json({
        message: "Tên danh mục dịch vụ đã tồn tại, vui lòng chọn tên khác",
      });
    }
  }

  await serviceCategory.update({ name, description });

  return res.status(200).json({
    message: "Cập nhật danh mục dịch vụ thành công",
    serviceCategory,
  });
});

export const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const serviceCategory = await ServiceCategory.findByPk(id);
  if (!serviceCategory) {
    return res.status(404).json({
      message: "Không tìm thấy danh mục dịch vụ cần xóa",
    });
  }

  const relatedServicesCount = await Service.count({
    where: { category_id: id, status: 'ACTIVE' },
  });

  if (relatedServicesCount > 0) {
    return res.status(400).json({
      message: "Không thể ngừng hoạt động vì danh mục đang chứa dịch vụ đang hoạt động",
    });
  }

  // Check if it's already INACTIVE
  if (serviceCategory.status === "INACTIVE") {
    return res.status(400).json({
      message: "Danh mục này đã bị xóa trước đó",
    });
  }

  // Thay vì xóa cứng, ta đổi trạng thái thành INACTIVE
  serviceCategory.status = "INACTIVE";
  await serviceCategory.save();
  return res.status(200).json({
    message: "Xóa danh mục dịch vụ thành công",
  });
});
