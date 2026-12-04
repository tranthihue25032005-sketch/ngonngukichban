import { Hairstyle, HairstyleImage } from "../../../models/index.js";
import { asyncHandler } from "../../lib/asyncHandler.js";

export const getAllHairstyle = asyncHandler(async (req, res) => {
  const { hairstyleId } = req.query;

  if (!hairstyleId || isNaN(hairstyleId)) {
    return res.status(400).json({
      message: "ID không hợp lệ",
    });
  }

  const images = await HairstyleImage.findAll({
    where: { hairstyleId },
    order: [["displayOrder", "ASC"]],
  });

  return res.status(200).json({
    message: "Lấy danh sách thành công",
    images,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const hairstyleImage = await HairstyleImage.findByPk(id);
  if (!hairstyleImage) {
    return res.status(404).json({
      message: "Không tìm thấy dữ liệu",
    });
  }

  return res.status(200).json({
    message: "Lấy dữ liệu thành công",
    hairstyleImage,
  });
});

export const create = asyncHandler(async (req, res) => {
  const { hairstyleId, imageUrl, overlayPngUrl, displayOrder } = req.body;

  const hairstyleExists = await Hairstyle.findByPk(hairstyleId);
  if (!hairstyleExists) {
    return res.status(404).json({
      message: "Không tìm thấy kiểu tóc để thêm ảnh",
    });
  }

  const newImage = await HairstyleImage.create({
    hairstyleId,
    imageUrl,
    overlayPngUrl,
    displayOrder,
  });
  return res.status(201).json({
    message: "Thêm ảnh thành công",
    newImage,
  });
});

export const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { hairstyleId, imageUrl, overlayPngUrl, displayOrder } = req.body;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "Không tìm thấy ảnh",
    });
  }

  const hairstyleImage = await HairstyleImage.findByPk(id);
  if (!hairstyleImage) {
    return res.status(404).json({
      message: "Không tìm thấy ảnh",
    });
  }

  await hairstyleImage.update({ hairstyleId, imageUrl, overlayPngUrl, displayOrder });
  return res.status(200).json({
    message: "Cập nhật ảnh thành công",
    hairstyleImage,
  });
});

export const remove = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const hairstyleImage = await HairstyleImage.findByPk(id);
  if (!hairstyleImage) {
    return res.status(404).json({
      message: "Không tìm thấy ảnh",
    });
  }

  await hairstyleImage.destroy();

  return res.status(200).json({
    message: "Xóa ảnh thành công",
  });
});
