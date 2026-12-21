import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

const DEFAULT_MEDICINE_TYPES = [
  "Normal Tablets",
  "Syrups",
  "Capsules",
  "Ointments",
  "Drops",
  "Injections",
  "Provisions",
];

export async function getMedicineTypesByStore(storeId) {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: { defaultTypesSeeded: true },
  });

  if (store && !store.defaultTypesSeeded) {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.store.updateMany({
        where: { id: storeId, defaultTypesSeeded: false },
        data: { defaultTypesSeeded: true },
      });

      if (updated.count === 1) {
        await tx.medicineType.createMany({
          data: DEFAULT_MEDICINE_TYPES.map((name) => ({
            name,
            storeId,
          })),
          skipDuplicates: true,
        });
      }
    });
  }

  return prisma.medicineType.findMany({
    where: { storeId },
    orderBy: { name: "asc" },
  });
}

export async function createMedicineTypeForStore(storeId, { name }) {
  const trimmedName = name?.trim();

  if (!trimmedName) {
    throw new ApiError(400, "Type name is required.");
  }

  const duplicate = await prisma.medicineType.findFirst({
    where: {
      storeId,
      name: { equals: trimmedName, mode: "insensitive" },
    },
  });

  if (duplicate) {
    throw new ApiError(409, "This medicine type already exists.");
  }

  return prisma.medicineType.create({
    data: {
      name: trimmedName,
      storeId,
    },
  });
}

export async function deleteMedicineTypeForStore(storeId, typeId) {
  const existing = await prisma.medicineType.findFirst({
    where: { id: typeId, storeId },
  });

  if (!existing) {
    throw new ApiError(404, "Medicine type not found.");
  }

  await prisma.medicineType.delete({
    where: { id: typeId },
  });
}
