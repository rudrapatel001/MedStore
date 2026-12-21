import {
  getExpensesByStore,
  createExpenseForStore,
  updateExpenseForStore,
  deleteExpenseForStore,
} from "./expenses.service.js";

export async function listExpenses(req, res) {
  const { search, category, paymentMode } = req.query;
  const expenses = await getExpensesByStore(req.user.storeId, {
    search,
    category,
    paymentMode,
  });
  res.json({ success: true, expenses });
}

export async function createExpense(req, res) {
  const expense = await createExpenseForStore(req.user.storeId, req.body);
  res.status(201).json({ success: true, expense });
}

export async function updateExpense(req, res) {
  const expense = await updateExpenseForStore(
    req.user.storeId,
    req.params.id,
    req.body,
  );
  res.json({ success: true, expense });
}

export async function deleteExpense(req, res) {
  await deleteExpenseForStore(req.user.storeId, req.params.id);
  res.json({ success: true, message: "Expense deleted." });
}
