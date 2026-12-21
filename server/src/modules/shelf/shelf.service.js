import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

const shelfInclude = {
  types: {
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  },
  medicines: {
    select: {
      id: true,
      name: true,
      companyName: true,
      agencyName: true,
      batchNumber: true,
      expiryDate: true,
      mrp: true,
      quantity: true,
      typeId: true,
      type: { select: { id: true, name: true } },
    },
    orderBy: { name: "asc" },
  },
};

async function validateTypeIds(storeId, typeIds) {
  if (!Array.isArray(typeIds) || typeIds.length === 0) {
    return [];
  }

  const uniqueIds = [...new Set(typeIds.filter(Boolean))];
  if (uniqueIds.length === 0) {
    return [];
  }

  const validTypes = await prisma.medicineType.findMany({
    where: {
      storeId,
      id: { in: uniqueIds },
    },
    select: { id: true },
  });

  if (validTypes.length !== uniqueIds.length) {
    throw new ApiError(
      400,
      "One or more selected medicine types were not found.",
    );
  }

  return uniqueIds;
}

export async function getShelvesByStore(storeId) {
  return prisma.shelf.findMany({
    where: { storeId },
    include: shelfInclude,
    orderBy: [{ name: "asc" }, { createdAt: "desc" }],
  });
}

export async function createShelfForStore(
  storeId,
  { name, description, typeIds },
) {
  const trimmedName = name?.trim();
  if (!trimmedName) {
    throw new ApiError(400, "Shelf name is required.");
  }

  const validTypeIds = await validateTypeIds(storeId, typeIds);

  return prisma.shelf.create({
    data: {
      name: trimmedName,
      description: description?.trim() || null,
      storeId,
      types: {
        connect: validTypeIds.map((id) => ({ id })),
      },
    },
    include: shelfInclude,
  });
}

export async function updateShelfForStore(
  storeId,
  shelfId,
  { name, description, typeIds },
) {
  const trimmedName = name?.trim();
  if (!trimmedName) {
    throw new ApiError(400, "Shelf name is required.");
  }

  const existing = await prisma.shelf.findFirst({
    where: { id: shelfId, storeId },
  });

  if (!existing) {
    throw new ApiError(404, "Shelf not found.");
  }

  const validTypeIds = await validateTypeIds(storeId, typeIds);

  return prisma.shelf.update({
    where: { id: shelfId },
    data: {
      name: trimmedName,
      description: description?.trim() || null,
      types: {
        set: validTypeIds.map((id) => ({ id })),
      },
    },
    include: shelfInclude,
  });
}

export async function deleteShelfForStore(storeId, shelfId) {
  const existing = await prisma.shelf.findFirst({
    where: { id: shelfId, storeId },
  });

  if (!existing) {
    throw new ApiError(404, "Shelf not found.");
  }

  await prisma.shelf.delete({
    where: { id: shelfId },
  });
}

export async function addMedicineToShelfForStore(storeId, shelfId, medicineId) {
  if (!medicineId) {
    throw new ApiError(400, "Please select a medicine to add.");
  }

  const [shelf, medicine] = await Promise.all([
    prisma.shelf.findFirst({
      where: { id: shelfId, storeId },
      include: { medicines: { select: { id: true } } },
    }),
    prisma.medicine.findFirst({
      where: { id: medicineId, storeId },
      select: { id: true },
    }),
  ]);

  if (!shelf) {
    throw new ApiError(404, "Shelf not found.");
  }

  if (!medicine) {
    throw new ApiError(404, "Medicine not found in your store.");
  }

  const alreadyOnShelf = shelf.medicines.some((m) => m.id === medicineId);
  if (alreadyOnShelf) {
    throw new ApiError(409, "This medicine is already added to this shelf.");
  }

  return prisma.shelf.update({
    where: { id: shelfId },
    data: {
      medicines: {
        connect: { id: medicineId },
      },
    },
    include: shelfInclude,
  });
}

export async function removeMedicineFromShelfForStore(
  storeId,
  shelfId,
  medicineId,
) {
  const shelf = await prisma.shelf.findFirst({
    where: { id: shelfId, storeId },
    include: { medicines: { select: { id: true } } },
  });

  if (!shelf) {
    throw new ApiError(404, "Shelf not found.");
  }

  const isLinked = shelf.medicines.some((m) => m.id === medicineId);
  if (!isLinked) {
    throw new ApiError(404, "Medicine is not on this shelf.");
  }

  return prisma.shelf.update({
    where: { id: shelfId },
    data: {
      medicines: {
        disconnect: { id: medicineId },
      },
    },
    include: shelfInclude,
  });
}
