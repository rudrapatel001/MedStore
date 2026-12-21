import {
  getSellsByStore,
  createSellForStore,
  deleteSellForStore,
} from "./sells.service.js";

export async function listSells(req, res) {
  const { search, paymentMode } = req.query;
  const sells = await getSellsByStore(req.user.storeId, {
    search,
    paymentMode,
  });
  res.json({ success: true, sells });
}

export async function createSell(req, res) {
  const result = await createSellForStore(req.user.storeId, req.body);
  res.status(201).json({
    success: true,
    sell: result.sell,
    remainingQuantity: result.remainingQuantity,
  });
}

export async function deleteSell(req, res) {
  const result = await deleteSellForStore(req.user.storeId, req.params.id);
  res.json({
    success: true,
    message: "Sale canceled and stock restored.",
    ...result,
  });
}
