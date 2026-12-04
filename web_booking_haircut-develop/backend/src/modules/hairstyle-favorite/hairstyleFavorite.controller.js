import { Hairstyle, HairstyleFavorite, User } from "../../../models/index.js";
import { asyncHandler } from "../../lib/asyncHandler.js";

export const getAll = asyncHandler(async (req, res) => {
  const { customerId } = req.query;

  if (!customerId || isNaN(customerId)) {
    return res.status(400).json({
      message: "ID không hợp lệ",
    });
  }

  const favorites = await HairstyleFavorite.findAll({
    where: { customerId },
    order: [["created_at", "DESC"]],
    include: [
      {
        model: Hairstyle,
        as: "hairstyle",
      },
    ],
  });

  return res.status(200).json({
    message: "Lấy danh sách thành công",
    favorites,
  });
});

export const getOne = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (isNaN(id)) {
    return res.status(400).json({
      message: "ID không hợp lệ. Vui lòng truyền vào một số nguyên",
    });
  }

  const hairstyleFavorite = await HairstyleFavorite.findByPk(id, {
    include: [{ model: Hairstyle, as: "hairstyle" }],
  });

  if (!hairstyleFavorite) {
    return res.status(404).json({
      message: "Không tìm thấy dữ liệu",
    });
  }

  return res.status(200).json({
    message: "Lấy dữ liệu thành công",
    hairstyleFavorite,
  });
});

export const create = asyncHandler(async (req, res) => {
  const { customerId, hairstyleId } = req.body;

  const hairstyleExists = await Hairstyle.findByPk(hairstyleId);
  if (!hairstyleExists) {
    return res.status(404).json({
      message: "Kiểu tóc không tồn tại",
    });
  }

  const UserExists = await User.findByPk(customerId);
  if (!UserExists) {
    return res.status(404).json({
      message: "Khách hàng không tồn tại",
    });
  }

  const alreadyFavorited = await HairstyleFavorite.findOne({
    where: { customerId, hairstyleId },
  });
  if (alreadyFavorited) {
    return res.status(400).json({
      message: "Bạn đã thích kiểu tóc này rồi",
    });
  }

  const favorite = await HairstyleFavorite.create({
    customerId,
    hairstyleId,
  });

  return res.status(201).json({
    message: "Đã thêm vào danh sách yêu thích",
    favorite,
  });
});

export const remove = asyncHandler(async (req, res) => {
  const { customerId, hairstyleId } = req.query;

  if (!customerId || !hairstyleId) {
    return res.status(400).json({
      message: "Thiếu customerId hoặc hairstyleId",
    });
  }

  const favorite = await HairstyleFavorite.findOne({
    where: { customerId, hairstyleId },
  });
  if (!favorite) {
    return res.status(404).json({
      message: "Không tìm thấy dữ liệu yêu thích",
    });
  }

  await favorite.destroy();

  return res.status(200).json({
    message: "Bỏ yêu thích kiểu tóc",
  });
});
