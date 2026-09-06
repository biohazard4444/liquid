import type { FastifyReply, FastifyRequest } from "fastify";
import { auditLog } from "../../../lib/audit.js";
import { CHART_DATA_LIMIT } from "../../../config/constants.js";
import {
  createExpenseSchema,
  updateExpenseSchema,
  expenseIdParamsSchema,
  expenseFiltersSchema,
  financeSummarySchema,
} from "./expenses.schema.js";

// ─── Serializer ──────────────────────────────────────────────────────────────

function serializeExpense(expense: any) {
  return {
    id: expense.id,
    category: expense.category,
    amount: expense.amount.toString(),
    currency: expense.currency,
    description: expense.description,
    date: expense.date.toISOString(),
    recordedById: expense.recordedById,
    recordedBy: expense.recordedBy
      ? { id: expense.recordedBy.id, fullName: expense.recordedBy.fullName }
      : null,
    orderId: expense.orderId,
    order: expense.order
      ? { id: expense.order.id, displayId: expense.order.displayId, customerName: expense.order.customerName }
      : null,
    workerId: expense.workerId,
    worker: expense.worker
      ? { id: expense.worker.id, name: expense.worker.name }
      : null,
    createdAt: expense.createdAt.toISOString(),
    updatedAt: expense.updatedAt.toISOString(),
  };
}

// ─── List Expenses ───────────────────────────────────────────────────────────

export async function listExpensesController(request: FastifyRequest, reply: FastifyReply) {
  const filters = expenseFiltersSchema.safeParse(request.query);
  if (!filters.success) {
    return reply.code(400).send({ statusCode: 400, error: "Bad Request", message: "Неверные фильтры", details: filters.error.flatten() });
  }

  const { category, dateFrom, dateTo, page, limit } = filters.data;
  const where: any = {};
  if (category) where.category = category;
  if (dateFrom || dateTo) {
    where.date = {};
    if (dateFrom) where.date.gte = new Date(dateFrom);
    if (dateTo) where.date.lte = new Date(dateTo + "T23:59:59.999Z");
  }

  const [expenses, total] = await request.server.prisma.$transaction([
    request.server.prisma.expense.findMany({
      where,
      include: {
        recordedBy: { select: { id: true, fullName: true } },
        order: { select: { id: true, displayId: true, customerName: true } },
        worker: { select: { id: true, name: true } },
      },
      orderBy: { date: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    request.server.prisma.expense.count({ where }),
  ]);

  return reply.code(200).send({
    data: expenses.map(serializeExpense),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
}

// ─── Create Expense ──────────────────────────────────────────────────────────

export async function createExpenseController(request: FastifyRequest, reply: FastifyReply) {
  const body = createExpenseSchema.safeParse(request.body);
  if (!body.success) {
    return reply.code(400).send({ statusCode: 400, error: "Bad Request", message: "Неверные данные расхода", details: body.error.flatten() });
  }

  const expense = await request.server.prisma.expense.create({
    data: {
      ...body.data,
      date: new Date(body.data.date),
      recordedById: request.user!.sub,
    },
    include: {
      recordedBy: { select: { id: true, fullName: true } },
      order: { select: { id: true, displayId: true, customerName: true } },
      worker: { select: { id: true, name: true } },
    },
  });

  auditLog(request.log, {
    entity: "expense",
    entityId: expense.id,
    action: "create",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      category: { before: null, after: expense.category },
      amount: { before: null, after: expense.amount.toString() },
    },
  }, request.server.prisma);

  return reply.code(201).send(serializeExpense(expense));
}

// ─── Update Expense ──────────────────────────────────────────────────────────

export async function updateExpenseController(request: FastifyRequest, reply: FastifyReply) {
  const params = expenseIdParamsSchema.safeParse(request.params);
  const body = updateExpenseSchema.safeParse(request.body);
  if (!params.success) {
    return reply.code(400).send({ statusCode: 400, error: "Bad Request", message: "Неверный ID расхода", details: params.error.flatten() });
  }
  if (!body.success) {
    return reply.code(400).send({ statusCode: 400, error: "Bad Request", message: "Неверные данные для обновления", details: body.error.flatten() });
  }

  const existing = await request.server.prisma.expense.findUnique({ where: { id: params.data.id } });
  if (!existing) {
    return reply.code(404).send({ statusCode: 404, error: "Not Found", message: `Expense '${params.data.id}' not found` });
  }

  const updateData: any = { ...body.data };
  if (updateData.date) updateData.date = new Date(updateData.date);

  const expense = await request.server.prisma.expense.update({
    where: { id: params.data.id },
    data: updateData,
    include: {
      recordedBy: { select: { id: true, fullName: true } },
      order: { select: { id: true, displayId: true, customerName: true } },
      worker: { select: { id: true, name: true } },
    },
  });

  auditLog(request.log, {
    entity: "expense",
    entityId: params.data.id,
    action: "update",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: {
      category: { before: existing.category, after: expense.category },
      amount: { before: existing.amount.toString(), after: expense.amount.toString() },
    },
  }, request.server.prisma);

  return reply.code(200).send(serializeExpense(expense));
}

// ─── Delete Expense ──────────────────────────────────────────────────────────

export async function deleteExpenseController(request: FastifyRequest, reply: FastifyReply) {
  const params = expenseIdParamsSchema.safeParse(request.params);
  if (!params.success) {
    return reply.code(400).send({ statusCode: 400, error: "Bad Request", message: "Неверный ID расхода", details: params.error.flatten() });
  }

  const existing = await request.server.prisma.expense.findUnique({ where: { id: params.data.id } });
  if (!existing) {
    return reply.code(404).send({ statusCode: 404, error: "Not Found", message: `Expense '${params.data.id}' not found` });
  }

  await request.server.prisma.expense.delete({ where: { id: params.data.id } });

  auditLog(request.log, {
    entity: "expense",
    entityId: params.data.id,
    action: "delete",
    actorId: request.user?.sub,
    actorName: request.user?.fullName,
    changes: { category: { before: existing.category, after: "DELETED" }, amount: { before: existing.amount.toString(), after: "DELETED" } },
  }, request.server.prisma);

  return reply.code(200).send({ success: true });
}

// ─── Finance Summary ─────────────────────────────────────────────────────────

export async function financeSummaryController(request: FastifyRequest, reply: FastifyReply) {
  const query = financeSummarySchema.safeParse(request.query);
  if (!query.success) {
    return reply.code(400).send({ statusCode: 400, error: "Bad Request", message: "Неверный запрос", details: query.error.flatten() });
  }

  const { dateFrom, dateTo } = query.data;

  const orderWhere: any = { status: "COMPLETED" };
  const expenseWhere: any = {};

  if (dateFrom || dateTo) {
    orderWhere.createdAt = {};
    expenseWhere.date = {};
    if (dateFrom) {
      orderWhere.createdAt.gte = new Date(dateFrom);
      expenseWhere.date.gte = new Date(dateFrom);
    }
    if (dateTo) {
      orderWhere.createdAt.lte = new Date(dateTo + "T23:59:59.999Z");
      expenseWhere.date.lte = new Date(dateTo + "T23:59:59.999Z");
    }
  }

  const [incomeResult, expensesByCategory, totalExpensesResult, allCompletedOrders, allExpenses] =
    await request.server.prisma.$transaction([
      request.server.prisma.order.aggregate({
        where: orderWhere,
        _sum: { quotedPrice: true },
        _count: { id: true },
      }),
      request.server.prisma.expense.groupBy({
        by: ["category"],
        where: expenseWhere,
        _sum: { amount: true },
        _count: { id: true },
        orderBy: { _sum: { amount: "desc" } },
      }),
      request.server.prisma.expense.aggregate({
        where: expenseWhere,
        _sum: { amount: true },
        _count: { id: true },
      }),
      request.server.prisma.order.findMany({
        where: orderWhere,
        select: { quotedPrice: true, createdAt: true },
        take: CHART_DATA_LIMIT,
      }),
      request.server.prisma.expense.findMany({
        where: expenseWhere,
        select: { amount: true, date: true },
        take: CHART_DATA_LIMIT,
      }),
    ]);

  const totalIncome = Number((incomeResult._sum as any)?.quotedPrice?.toString() ?? 0);
  const totalExpenses = Number((totalExpensesResult._sum as any)?.amount?.toString() ?? 0);
  const profit = totalIncome - totalExpenses;

  const monthlyIncome: Record<string, number> = {};
  const monthlyExpenses: Record<string, number> = {};

  for (const order of allCompletedOrders) {
    const monthKey = new Date(order.createdAt).toLocaleDateString("ru-RU", { month: "short", year: "numeric" });
    monthlyIncome[monthKey] = (monthlyIncome[monthKey] || 0) + Number(order.quotedPrice?.toString() ?? 0);
  }

  for (const exp of allExpenses) {
    const monthKey = new Date(exp.date).toLocaleDateString("ru-RU", { month: "short", year: "numeric" });
    monthlyExpenses[monthKey] = (monthlyExpenses[monthKey] || 0) + Number(exp.amount.toString());
  }

  return reply.code(200).send({
    income: { total: totalIncome, orderCount: (incomeResult._count as { id: number })?.id ?? 0 },
    expenses: {
      total: totalExpenses,
      count: (totalExpensesResult._count as { id: number })?.id ?? 0,
      byCategory: expensesByCategory.map((c) => ({
        category: c.category,
        total: c._sum?.amount?.toString() ?? "0",
        count: (c._count as { id: number })?.id ?? 0,
      })),
    },
    profit,
    charts: { monthlyIncome, monthlyExpenses },
  });
}
