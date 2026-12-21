import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

async function parseAndValidateMedicine(storeId, payload) {
  const name = payload.name?.trim();
  const companyName = payload.companyName?.trim();
  const agencyName = payload.agencyName?.trim();
  const batchNumber = payload.batchNumber?.trim() || null;
  const notes = payload.notes?.trim() || null;
  const typeId = payload.typeId || null;

  if (!name || !companyName || !agencyName) {
    throw new ApiError(
      400,
      "Medicine name, company name, and agency name are required.",
    );
  }

  if (!payload.expiryDate) {
    throw new ApiError(400, "Expiry date is required.");
  }

  // Append UTC midnight when receiving YYYY-MM-DD so timezones don't shift the date
  const rawDate = String(payload.expiryDate);
  const expiryDate = new Date(
    rawDate.includes("T") ? rawDate : `${rawDate}T00:00:00.000Z`,
  );
  if (Number.isNaN(expiryDate.getTime())) {
    throw new ApiError(400, "Please enter a valid expiry date.");
  }

  if (
    payload.purchasePrice === undefined ||
    payload.purchasePrice === null ||
    payload.purchasePrice === ""
  ) {
    throw new ApiError(400, "Purchase price is required.");
  }

  if (payload.mrp === undefined || payload.mrp === null || payload.mrp === "") {
    throw new ApiError(400, "MRP is required.");
  }

  if (
    payload.quantity === undefined ||
    payload.quantity === null ||
    payload.quantity === ""
  ) {
    throw new ApiError(400, "Quantity is required.");
  }

  const purchasePrice = Number(payload.purchasePrice);
  const mrp = Number(payload.mrp);
  const quantity = Number(payload.quantity);

  if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {
    throw new ApiError(400, "Purchase price must be 0 or greater.");
  }

  if (!Number.isFinite(mrp) || mrp < 0) {
    throw new ApiError(400, "MRP must be 0 or greater.");
  }

  if (!Number.isInteger(quantity) || quantity < 0) {
    throw new ApiError(400, "Quantity must be a whole number (0 or greater).");
  }

  if (typeId) {
    const validType = await prisma.medicineType.findFirst({
      where: { id: typeId, storeId },
    });
    if (!validType) {
      throw new ApiError(
        400,
        "Selected medicine type was not found in your store.",
      );
    }
  }

  return {
    name,
    companyName,
    agencyName,
    batchNumber,
    expiryDate,
    purchasePrice,
    mrp,
    quantity,
    notes,
    typeId,
  };
}

export async function getMedicinesByStore(storeId, { search, typeId } = {}) {
  const where = { storeId };

  if (typeId) {
    where.typeId = typeId;
  }

  if (search?.trim()) {
    const q = search.trim();
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { companyName: { contains: q, mode: "insensitive" } },
      { agencyName: { contains: q, mode: "insensitive" } },
      { batchNumber: { contains: q, mode: "insensitive" } },
    ];
  }

  return prisma.medicine.findMany({
    where,
    include: {
      type: { select: { id: true, name: true } },
    },
    orderBy: [{ expiryDate: "asc" }, { name: "asc" }],
  });
}

export async function createMedicineForStore(storeId, payload) {
  const data = await parseAndValidateMedicine(storeId, payload);

  return prisma.medicine.create({
    data: {
      ...data,
      storeId,
    },
    include: {
      type: { select: { id: true, name: true } },
    },
  });
}

export async function updateMedicineForStore(storeId, medicineId, payload) {
  const existing = await prisma.medicine.findFirst({
    where: { id: medicineId, storeId },
  });

  if (!existing) {
    throw new ApiError(404, "Medicine not found.");
  }

  const data = await parseAndValidateMedicine(storeId, payload);

  return prisma.medicine.update({
    where: { id: medicineId },
    data,
    include: {
      type: { select: { id: true, name: true } },
    },
  });
}

export async function deleteMedicineForStore(storeId, medicineId) {
  const existing = await prisma.medicine.findFirst({
    where: { id: medicineId, storeId },
  });

  if (!existing) {
    throw new ApiError(404, "Medicine not found.");
  }

  await prisma.medicine.delete({
    where: { id: medicineId },
  });
}
