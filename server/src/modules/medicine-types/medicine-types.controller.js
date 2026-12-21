import {
  getMedicineTypesByStore,
  createMedicineTypeForStore,
  deleteMedicineTypeForStore,
} from "./medicine-types.service.js";

export async function listMedicineTypes(req, res) {
  const types = await getMedicineTypesByStore(req.user.storeId);
  res.json({ success: true, types });
}

export async function createMedicineType(req, res) {
  const type = await createMedicineTypeForStore(req.user.storeId, req.body);
  res.status(201).json({ success: true, type });
}

export async function deleteMedicineType(req, res) {
  await deleteMedicineTypeForStore(req.user.storeId, req.params.id);
  res.json({ success: true, message: "Medicine type deleted." });
}
