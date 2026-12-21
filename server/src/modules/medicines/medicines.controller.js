import {
  getMedicinesByStore,
  createMedicineForStore,
  updateMedicineForStore,
  deleteMedicineForStore,
} from "./medicines.service.js";

export async function listMedicines(req, res) {
  const { search, typeId } = req.query;
  const medicines = await getMedicinesByStore(req.user.storeId, {
    search,
    typeId,
  });
  res.json({ success: true, medicines });
}

export async function createMedicine(req, res) {
  const medicine = await createMedicineForStore(req.user.storeId, req.body);
  res.status(201).json({ success: true, medicine });
}

export async function updateMedicine(req, res) {
  const medicine = await updateMedicineForStore(
    req.user.storeId,
    req.params.id,
    req.body,
  );
  res.json({ success: true, medicine });
}

export async function deleteMedicine(req, res) {
  await deleteMedicineForStore(req.user.storeId, req.params.id);
  res.json({ success: true, message: "Medicine deleted." });
}
