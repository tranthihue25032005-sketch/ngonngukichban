import Hairstyle from "../../../models/hairstyle.model.js";
import HairstyleImage from "../../../models/hairstyleImage.model.js";
import { asyncHandler } from "../../lib/asyncHandler.js";
import { Op } from "sequelize";

export const getAll = asyncHandler(async (req, res) => {
  const { faceShape } = req.query;
  const where = {};
  if (faceShape) {
    where.faceShape = faceShape;
  }

  const hairstyles = await Hairstyle.findAll({
    where,
    include: [
      {
        model: HairstyleImage,
        as: "images",
        attributes: ["id", "imageUrl", "overlayPngUrl", "displayOrder"],
      },
    ],
    order: [
      ["suitabilityScore", "DESC"],
      ["trendScore", "DESC"],
    ],
  });

  return res.status(200).json({
    message: "Lấy danh sách thành công",
    hairstyles,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const hairstyle = await Hairstyle.findByPk(id);
  if (!hairstyle) {
    return res.status(404).json({
      message: "Không tìm thấy dữ liệu",
    });
  }

  return res.status(200).json({
    message: "Lấy dữ liệu thành công",
    hairstyle,
  });
});

export const create = asyncHandler(async (req, res) => {
  const {
    name,
    description,
    faceShape,
    recommendedAgeGroup,
    trendScore,
    suitabilityScore,
  } = req.body;

  const existingHairstyle = await Hairstyle.findOne({
    where: { name },
  });
  if (existingHairstyle) {
    return res.status(409).json({
      message: "Tên kiểu tóc đã tồn tại trong thư viện",
    });
  }

  const hairstyle = await Hairstyle.create({
    name,
    description,
    faceShape,
    recommendedAgeGroup,
    trendScore,
    suitabilityScore,
  });

  return res.status(201).json({
    message: "Tạo kiểu tóc thành công",
    hairstyle,
  });
});

export const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const hairstyle = await Hairstyle.findByPk(id);
  if (!hairstyle) {
    return res.status(404).json({
      message: "Không tìm thấy dữ liệu",
    });
  }

  if (name && name !== hairstyle.name) {
    const existingName = await Hairstyle.findOne({
      where: { name: name, id: { [Op.ne]: id } },
    });
    if (existingName) {
      return res.status(409).json({
        message: "Tên kiểu tóc đã tồn tại, vui lòng chọn tên khác",
      });
    }
  }

  await hairstyle.update(req.body);

  return res.status(200).json({
    message: "Cập nhật kiểu tóc thành công",
    hairstyle,
  });
});

export const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const hairstyle = await Hairstyle.findByPk(id);
  if (!hairstyle) {
    return res.status(404).json({
      message: "Không tìm thấy kiểu tóc cần xóa",
    });
  }

  await hairstyle.destroy();

  return res.status(200).json({
    message: "Xóa kiểu tóc thành công",
  });
});
