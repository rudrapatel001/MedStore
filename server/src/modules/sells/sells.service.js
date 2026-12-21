import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

const ALLOWED_PAYMENT_MODES = ["CASH", "UPI", "CARD", "CREDIT"];

export async function getSellsByStore(storeId, { search, paymentMode } = {}) {
  const where = { storeId };

  if (paymentMode && ALLOWED_PAYMENT_MODES.includes(paymentMode)) {
    where.paymentMode = paymentMode;
  }

  if (search?.trim()) {
    const q = search.trim();
    where.OR = [
      { medicineName: { contains: q, mode: "insensitive" } },
      { companyName: { contains: q, mode: "insensitive" } },
      { batchNumber: { contains: q, mode: "insensitive" } },
      { customerName: { contains: q, mode: "insensitive" } },
    ];
  }

  return prisma.sell.findMany({
    where,
    orderBy: { soldAt: "desc" },
  });
}

export async function createSellForStore(storeId, payload) {
  const medicineId = payload.medicineId;
  const quantity = Number(payload.quantity);
  const customerName = payload.customerName?.trim() || null;
  const notes = payload.notes?.trim() || null;
  const paymentMode = (payload.paymentMode || "CASH").toUpperCase();

  if (!medicineId) {
    throw new ApiError(400, "Please select a medicine.");
  }

  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new ApiError(
      400,
      "Quantity sold must be a whole number of at least 1.",
    );
  }

  if (!ALLOWED_PAYMENT_MODES.includes(paymentMode)) {
    throw new ApiError(400, "Invalid payment mode.");
  }

  let customUnitPrice = null;
  if (
    payload.unitPrice !== undefined &&
    payload.unitPrice !== null &&
    payload.unitPrice !== ""
  ) {
    customUnitPrice = Number(payload.unitPrice);
    if (!Number.isFinite(customUnitPrice) || customUnitPrice < 0) {
      throw new ApiError(400, "Selling price must be 0 or greater.");
    }
  }

  return prisma.$transaction(async (tx) => {
    const medicine = await tx.medicine.findFirst({
      where: { id: medicineId, storeId },
    });

    if (!medicine) {
      throw new ApiError(404, "Selected medicine was not found in your store.");
    }

    const updated = await tx.medicine.updateMany({
      where: {
        id: medicineId,
        storeId,
        quantity: { gte: quantity },
      },
      data: {
        quantity: { decrement: quantity },
      },
    });

    if (updated.count === 0) {
      throw new ApiError(
        400,
        `Insufficient stock. Only ${medicine.quantity} unit(s) available.`,
      );
    }

    const unitPurchasePrice = Number(medicine.purchasePrice);
    const unitPrice =
      customUnitPrice !== null ? customUnitPrice : Number(medicine.mrp);
    const totalAmount = Number((unitPrice * quantity).toFixed(2));
    const profit = Number(
      ((unitPrice - unitPurchasePrice) * quantity).toFixed(2),
    );

    const sell = await tx.sell.create({
      data: {
        medicineId: medicine.id,
        medicineName: medicine.name,
        companyName: medicine.companyName,
        batchNumber: medicine.batchNumber,
        quantity,
        unitPurchasePrice,
        unitPrice,
        totalAmount,
        profit,
        customerName,
        paymentMode,
        notes,
        storeId,
      },
    });

    return {
      sell,
      remainingQuantity: medicine.quantity - quantity,
    };
  });
}

export async function deleteSellForStore(storeId, sellId) {
  return prisma.$transaction(async (tx) => {
    const sell = await tx.sell.findFirst({
      where: { id: sellId, storeId },
    });

    if (!sell) {
      throw new ApiError(404, "Sale record not found.");
    }

    if (sell.medicineId) {
      await tx.medicine.updateMany({
        where: { id: sell.medicineId, storeId },
        data: { quantity: { increment: sell.quantity } },
      });
    }

    await tx.sell.delete({
      where: { id: sellId },
    });

    return {
      restoredMedicineId: sell.medicineId,
      restoredQuantity: sell.quantity,
    };
  });
}
