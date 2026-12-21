import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

const ALLOWED_CATEGORIES = [
  "AGENCY_PAYMENT",
  "RENT",
  "ELECTRICITY",
  "SALARY",
  "MAINTENANCE",
  "OTHER",
];

const ALLOWED_PAYMENT_MODES = ["CASH", "UPI", "CARD", "BANK_TRANSFER"];

function parseAndValidateExpense(payload) {
  const title = payload.title?.trim();
  const category = (payload.category || "OTHER").toUpperCase();
  const paymentMode = (payload.paymentMode || "CASH").toUpperCase();
  const vendorName = payload.vendorName?.trim() || null;
  const notes = payload.notes?.trim() || null;

  if (!title) {
    throw new ApiError(400, "Expense title is required.");
  }

  if (!ALLOWED_CATEGORIES.includes(category)) {
    throw new ApiError(400, "Invalid expense category.");
  }

  if (!ALLOWED_PAYMENT_MODES.includes(paymentMode)) {
    throw new ApiError(400, "Invalid payment mode.");
  }

  if (
    payload.amount === undefined ||
    payload.amount === null ||
    payload.amount === ""
  ) {
    throw new ApiError(400, "Expense amount is required.");
  }

  const amount = Number(payload.amount);
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new ApiError(400, "Expense amount must be greater than 0.");
  }

  let expenseDate;
  if (payload.expenseDate) {
    const rawDate = String(payload.expenseDate);
    expenseDate = new Date(
      rawDate.includes("T") ? rawDate : `${rawDate}T00:00:00.000Z`,
    );
    if (Number.isNaN(expenseDate.getTime())) {
      throw new ApiError(400, "Please enter a valid expense date.");
    }
  } else {
    const now = new Date();
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const dd = String(now.getDate()).padStart(2, "0");
    expenseDate = new Date(`${yyyy}-${mm}-${dd}T00:00:00.000Z`);
  }

  return {
    title,
    category,
    amount: Number(amount.toFixed(2)),
    paymentMode,
    vendorName,
    expenseDate,
    notes,
  };
}

export async function getExpensesByStore(
  storeId,
  { search, category, paymentMode } = {},
) {
  const where = { storeId };

  if (category && ALLOWED_CATEGORIES.includes(category.toUpperCase())) {
    where.category = category.toUpperCase();
  }

  if (
    paymentMode &&
    ALLOWED_PAYMENT_MODES.includes(paymentMode.toUpperCase())
  ) {
    where.paymentMode = paymentMode.toUpperCase();
  }

  if (search?.trim()) {
    const q = search.trim();
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { vendorName: { contains: q, mode: "insensitive" } },
      { notes: { contains: q, mode: "insensitive" } },
    ];
  }

  return prisma.expense.findMany({
    where,
    orderBy: [{ expenseDate: "desc" }, { createdAt: "desc" }],
  });
}

export async function createExpenseForStore(storeId, payload) {
  const data = parseAndValidateExpense(payload);

  return prisma.expense.create({
    data: {
      ...data,
      storeId,
    },
  });
}

export async function updateExpenseForStore(storeId, expenseId, payload) {
  const existing = await prisma.expense.findFirst({
    where: { id: expenseId, storeId },
  });

  if (!existing) {
    throw new ApiError(404, "Expense not found.");
  }

  const data = parseAndValidateExpense(payload);

  return prisma.expense.update({
    where: { id: expenseId },
    data,
  });
}

export async function deleteExpenseForStore(storeId, expenseId) {
  const existing = await prisma.expense.findFirst({
    where: { id: expenseId, storeId },
  });

  if (!existing) {
    throw new ApiError(404, "Expense not found.");
  }

  await prisma.expense.delete({
    where: { id: expenseId },
  });
}
