import { prisma } from "../../config/db.js";
import { ApiError } from "../../utils/ApiError.js";

const LOW_STOCK_THRESHOLD = 10;

export async function getDashboardSummary(storeId) {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    select: {
      id: true,
      name: true,
      expiryAlertDays: true,
      plan: true,
    },
  });

  if (!store) {
    throw new ApiError(404, "Store not found.");
  }

  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");

  // Local boundaries for timestamp fields (Sell.soldAt)
  const todayStart = new Date(yyyy, now.getMonth(), now.getDate());
  const monthStart = new Date(yyyy, now.getMonth(), 1);

  // UTC date boundaries for date-only fields (Medicine.expiryDate, Expense.expenseDate)
  const todayUtc = new Date(`${yyyy}-${mm}-${dd}T00:00:00.000Z`);
  const tomorrowUtc = new Date(todayUtc.getTime() + 24 * 60 * 60 * 1000);
  const monthStartUtc = new Date(`${yyyy}-${mm}-01T00:00:00.000Z`);
  const nextMonthStartUtc = new Date(
    Date.UTC(now.getFullYear(), now.getMonth() + 1, 1),
  );
  const expiryThresholdUtc = new Date(
    todayUtc.getTime() + store.expiryAlertDays * 24 * 60 * 60 * 1000,
  );

  const alertMedicineSelect = {
    id: true,
    name: true,
    companyName: true,
    agencyName: true,
    batchNumber: true,
    expiryDate: true,
    quantity: true,
    mrp: true,
    shelves: {
      select: { id: true, name: true },
    },
  };

  const [
    medicineAgg,
    shelfCount,
    expiredMedicines,
    expiringSoonMedicines,
    lowStockCount,
    lowStockItems,
    todaySellsAgg,
    monthSellsAgg,
    todayExpensesAgg,
    monthExpensesAgg,
    recentSells,
  ] = await Promise.all([
    prisma.medicine.aggregate({
      where: { storeId },
      _count: { id: true },
      _sum: { quantity: true },
    }),
    prisma.shelf.count({ where: { storeId } }),
    prisma.medicine.findMany({
      where: {
        storeId,
        quantity: { gt: 0 },
        expiryDate: { lt: todayUtc },
      },
      select: alertMedicineSelect,
      orderBy: { expiryDate: "asc" },
    }),
    prisma.medicine.findMany({
      where: {
        storeId,
        quantity: { gt: 0 },
        expiryDate: { gte: todayUtc, lte: expiryThresholdUtc },
      },
      select: alertMedicineSelect,
      orderBy: { expiryDate: "asc" },
    }),
    prisma.medicine.count({
      where: { storeId, quantity: { lte: LOW_STOCK_THRESHOLD } },
    }),
    prisma.medicine.findMany({
      where: { storeId, quantity: { lte: LOW_STOCK_THRESHOLD } },
      select: alertMedicineSelect,
      orderBy: [{ quantity: "asc" }, { name: "asc" }],
      take: 8,
    }),
    prisma.sell.aggregate({
      where: { storeId, soldAt: { gte: todayStart } },
      _sum: { totalAmount: true, profit: true, quantity: true },
    }),
    prisma.sell.aggregate({
      where: { storeId, soldAt: { gte: monthStart } },
      _sum: { totalAmount: true, profit: true },
    }),
    prisma.expense.aggregate({
      where: {
        storeId,
        expenseDate: { gte: todayUtc, lt: tomorrowUtc },
      },
      _sum: { amount: true },
    }),
    prisma.expense.aggregate({
      where: {
        storeId,
        expenseDate: { gte: monthStartUtc, lt: nextMonthStartUtc },
      },
      _sum: { amount: true },
    }),
    prisma.sell.findMany({
      where: { storeId },
      orderBy: { soldAt: "desc" },
      take: 5,
    }),
  ]);

  const monthSales = Number(monthSellsAgg._sum.totalAmount || 0);
  const monthExpenses = Number(monthExpensesAgg._sum.amount || 0);

  return {
    store,
    inventory: {
      totalMedicines: medicineAgg._count.id,
      totalUnits: medicineAgg._sum.quantity || 0,
      totalShelves: shelfCount,
      expiredCount: expiredMedicines.length,
      expiringSoonCount: expiringSoonMedicines.length,
      lowStockCount,
      lowStockThreshold: LOW_STOCK_THRESHOLD,
    },
    finance: {
      todaySales: Number(todaySellsAgg._sum.totalAmount || 0),
      todayProfit: Number(todaySellsAgg._sum.profit || 0),
      todayUnitsSold: todaySellsAgg._sum.quantity || 0,
      todayExpenses: Number(todayExpensesAgg._sum.amount || 0),
      monthSales,
      monthProfit: Number(monthSellsAgg._sum.profit || 0),
      monthExpenses,
      monthNetCashflow: Number((monthSales - monthExpenses).toFixed(2)),
    },
    expiryAlerts: {
      expired: expiredMedicines,
      expiringSoon: expiringSoonMedicines,
    },
    lowStockItems,
    recentSells,
  };
}
