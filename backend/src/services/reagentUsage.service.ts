import { reagentBatches, reagentUsages, reagents } from "../prisma/seeds/seed.ts";
import type { ReagentUsage } from "../types/interfaces.ts";
import { ApiError } from "../utils/response.ts";

export const reagentUsageService = {
  list(reagentId = "", userId = "") {
    return reagentUsages.filter((item) => (!reagentId || item.reagentId === reagentId) && (!userId || item.userId === userId));
  },
  create(input: Partial<ReagentUsage>, approverId: string) {
    if (!input.reagentId || !input.experimentId) throw new ApiError(400, "USAGE_INVALID", "试剂和实验记录必填");
    const reagent = reagents.find((item) => item.id === input.reagentId);
    if (!reagent) throw new ApiError(404, "REAGENT_NOT_FOUND", "试剂不存在");
    const quantity = Number(input.quantity ?? 0);
    if (quantity <= 0) throw new ApiError(400, "QUANTITY_INVALID", "领用数量必须大于 0");
    if (reagent.stock < quantity) throw new ApiError(409, "INSUFFICIENT_STOCK", "库存不足");

    const fifoBatches = reagentBatches
      .filter((b) => b.reagentId === input.reagentId && b.remainQuantity > 0)
      .sort((a, b) => a.stockInDate.localeCompare(b.stockInDate));

    const totalAvailable = fifoBatches.reduce((sum, b) => sum + b.remainQuantity, 0);
    if (totalAvailable < quantity) throw new ApiError(409, "INSUFFICIENT_BATCH_STOCK", "批次库存不足");

    let remain = quantity;
    let primaryBatchId = "";
    for (const batch of fifoBatches) {
      if (remain <= 0) break;
      const deduct = Math.min(batch.remainQuantity, remain);
      batch.remainQuantity -= deduct;
      remain -= deduct;
      if (!primaryBatchId) primaryBatchId = batch.id;
    }

    reagent.stock -= quantity;
    const usage: ReagentUsage = {
      id: `use-${Date.now()}`,
      reagentId: input.reagentId,
      userId: input.userId ?? "u-student",
      quantity,
      usedAt: input.usedAt ?? new Date().toISOString().slice(0, 10),
      experimentId: input.experimentId,
      purpose: input.purpose ?? "实验消耗",
      approverId,
      batchId: primaryBatchId
    };
    reagentUsages.unshift(usage);
    return usage;
  }
};
