import {
  getShelvesByStore,
  createShelfForStore,
  updateShelfForStore,
  deleteShelfForStore,
  addMedicineToShelfForStore,
  removeMedicineFromShelfForStore,
} from "./shelf.service.js";

export async function listShelves(req, res) {
  const shelves = await getShelvesByStore(req.user.storeId);
  res.json({ success: true, shelves });
}

export async function createShelf(req, res) {
  const shelf = await createShelfForStore(req.user.storeId, req.body);
  res.status(201).json({ success: true, shelf });
}

export async function updateShelf(req, res) {
  const shelf = await updateShelfForStore(
    req.user.storeId,
    req.params.id,
    req.body,
  );
  res.json({ success: true, shelf });
}

export async function deleteShelf(req, res) {
  await deleteShelfForStore(req.user.storeId, req.params.id);
  res.json({ success: true, message: "Shelf deleted." });
}

export async function addMedicineToShelf(req, res) {
  const shelf = await addMedicineToShelfForStore(
    req.user.storeId,
    req.params.id,
    req.body.medicineId,
  );
  res.json({ success: true, shelf });
}

export async function removeMedicineFromShelf(req, res) {
  const shelf = await removeMedicineFromShelfForStore(
    req.user.storeId,
    req.params.id,
    req.params.medicineId,
  );
  res.json({ success: true, shelf });
}
