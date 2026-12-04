import Joi from "joi";
import { EmployeeSalary, User, Employee } from "../../../models/index.js";
import { Op } from "sequelize";

// Schema validation
const salarySchema = Joi.object({
  employeeId: Joi.number().required().messages({
    "any.required": "Nhân viên là bắt buộc",
  }),
  salaryMonth: Joi.date().required().messages({
    "any.required": "Tháng lương là bắt buộc",
  }),
  basicSalary: Joi.number().min(0).required().messages({
    "number.min": "Lương cơ bản không được âm",
    "any.required": "Lương cơ bản là bắt buộc",
  }),
  bonus: Joi.number().min(0).default(0).messages({
    "number.min": "Tiền thưởng không được âm",
  }),
  deduction: Joi.number().min(0).default(0).messages({
    "number.min": "Tiền khấu trừ không được âm",
  }),
});

export const getSalaries = async (req, res) => {
  try {
    const { page = 1, limit = 10, employeeId, salaryMonth, status } = req.query;
    const offset = (page - 1) * limit;

    const where = {};
    if (employeeId) {
      where.employeeId = employeeId;
    }
    if (status) {
      where.status = status;
    }
    if (salaryMonth) {
      // Assuming salaryMonth is YYYY-MM
      // Since it's DATEONLY, we can match exact or range. 
      // For simplicity, we assume front-end sends exact 'YYYY-MM-01'
      where.salaryMonth = salaryMonth;
    }

    const { count, rows } = await EmployeeSalary.findAndCountAll({
      where,
      include: [
        {
          model: User,
          as: "employee",
          attributes: ["id", "fullName", "email", "phone", "role"],
          include: [
            {
              model: Employee,
              as: "employee",
              attributes: ["employeeCode", "position"],
            },
          ],
        },
      ],
      order: [["salaryMonth", "DESC"], ["id", "DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Lỗi lấy danh sách lương:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi lấy danh sách lương" });
  }
};

export const getSalaryById = async (req, res) => {
  try {
    const { id } = req.params;
    const salary = await EmployeeSalary.findByPk(id, {
      include: [
        {
          model: User,
          as: "employee",
          attributes: ["id", "fullName", "email", "phone", "role"],
          include: [
            {
              model: Employee,
              as: "employee",
              attributes: ["employeeCode", "position"],
            },
          ],
        },
      ],
    });

    if (!salary) {
      return res.status(404).json({ success: false, message: "Không tìm thấy bảng lương" });
    }

    res.status(200).json({ success: true, data: salary });
  } catch (error) {
    console.error("Lỗi lấy chi tiết lương:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi lấy chi tiết lương" });
  }
};

export const createSalary = async (req, res) => {
  try {
    const { error, value } = salarySchema.validate(req.body);
    if (error) {
      return res.status(422).json({ success: false, message: error.details[0].message });
    }

    const { employeeId, salaryMonth, basicSalary, bonus, deduction } = value;

    // Check if user exists and is actually an employee (BARBER or RECEPTIONIST or ADMIN)
    const user = await User.findByPk(employeeId);
    if (!user) {
      return res.status(404).json({ success: false, message: "Không tìm thấy nhân viên này" });
    }

    // Check duplicate month for same employee
    const existingSalary = await EmployeeSalary.findOne({
      where: { employeeId, salaryMonth },
    });
    if (existingSalary) {
      return res.status(400).json({ success: false, message: "Bảng lương của nhân viên này trong tháng đã tồn tại" });
    }

    const totalSalary = Number(basicSalary) + Number(bonus) - Number(deduction);
    if (totalSalary < 0) {
      return res.status(400).json({ success: false, message: "Tổng lương không được nhỏ hơn 0" });
    }

    const newSalary = await EmployeeSalary.create({
      employeeId,
      salaryMonth,
      basicSalary,
      bonus,
      deduction,
      totalSalary,
      status: "UNPAID",
    });

    res.status(201).json({ success: true, message: "Tạo bảng lương thành công", data: newSalary });
  } catch (error) {
    console.error("Lỗi tạo bảng lương:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi tạo bảng lương" });
  }
};

export const updateSalary = async (req, res) => {
  try {
    const { id } = req.params;
    const salary = await EmployeeSalary.findByPk(id);

    if (!salary) {
      return res.status(404).json({ success: false, message: "Không tìm thấy bảng lương" });
    }

    if (salary.status === "PAID") {
      return res.status(400).json({ success: false, message: "Không thể chỉnh sửa bảng lương đã thanh toán" });
    }

    const { error, value } = salarySchema.validate(req.body);
    if (error) {
      return res.status(422).json({ success: false, message: error.details[0].message });
    }

    const { employeeId, salaryMonth, basicSalary, bonus, deduction } = value;

    // If changing month or employee, check duplication
    if (salary.employeeId !== employeeId || salary.salaryMonth !== salaryMonth) {
      const existingSalary = await EmployeeSalary.findOne({
        where: { 
          employeeId, 
          salaryMonth,
          id: { [Op.ne]: id } 
        },
      });
      if (existingSalary) {
        return res.status(400).json({ success: false, message: "Bảng lương của nhân viên này trong tháng đã tồn tại" });
      }
    }

    const totalSalary = Number(basicSalary) + Number(bonus) - Number(deduction);
    if (totalSalary < 0) {
      return res.status(400).json({ success: false, message: "Tổng lương không được nhỏ hơn 0" });
    }

    salary.employeeId = employeeId;
    salary.salaryMonth = salaryMonth;
    salary.basicSalary = basicSalary;
    salary.bonus = bonus;
    salary.deduction = deduction;
    salary.totalSalary = totalSalary;

    await salary.save();

    res.status(200).json({ success: true, message: "Cập nhật bảng lương thành công", data: salary });
  } catch (error) {
    console.error("Lỗi cập nhật bảng lương:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi cập nhật bảng lương" });
  }
};

export const deleteSalary = async (req, res) => {
  try {
    const { id } = req.params;
    const salary = await EmployeeSalary.findByPk(id);

    if (!salary) {
      return res.status(404).json({ success: false, message: "Không tìm thấy bảng lương" });
    }

    if (salary.status === "PAID") {
      return res.status(400).json({ success: false, message: "Không thể xóa bảng lương đã thanh toán" });
    }

    await salary.destroy();

    res.status(200).json({ success: true, message: "Xóa bảng lương thành công" });
  } catch (error) {
    console.error("Lỗi xóa bảng lương:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi xóa bảng lương" });
  }
};

export const paySalary = async (req, res) => {
  try {
    const { id } = req.params;
    const salary = await EmployeeSalary.findByPk(id);

    if (!salary) {
      return res.status(404).json({ success: false, message: "Không tìm thấy bảng lương" });
    }

    if (salary.status === "PAID") {
      return res.status(400).json({ success: false, message: "Bảng lương này đã được thanh toán trước đó" });
    }

    salary.status = "PAID";
    salary.paidAt = new Date();
    await salary.save();

    res.status(200).json({ success: true, message: "Thanh toán bảng lương thành công", data: salary });
  } catch (error) {
    console.error("Lỗi thanh toán lương:", error);
    res.status(500).json({ success: false, message: "Lỗi hệ thống khi thanh toán lương" });
  }
};
