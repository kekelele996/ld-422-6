import type { User } from "../types/interfaces.ts";
import { reagentService } from "../services/reagent.service.ts";
import { auditLogMiddleware } from "../middlewares/auditLog.middleware.ts";
import { rbacMiddleware } from "../middlewares/rbac.middleware.ts";

export const reagentController = {
  list(query: URLSearchParams) {
    return reagentService.list(query.get("lowOnly") === "true");
  },
  detail(id: string) {
    return reagentService.detail(id);
  },
  create(user: User, body: Record<string, unknown>) {
    rbacMiddleware(user, ["Admin", "PI", "SubPI", "Researcher"]);
    const reagent = reagentService.create(body);
    auditLogMiddleware(user, "CREATE_REAGENT", "Reagent", reagent.id);
    return reagent;
  },
  stockIn(user: User, id: string, body: Record<string, unknown>) {
    rbacMiddleware(user, ["Admin", "PI", "SubPI", "Researcher"]);
    const quantity = Number(body.quantity ?? 0);
    const batchNo = String(body.batchNo ?? "");
    const stockInDate = String(body.stockInDate ?? new Date().toISOString().slice(0, 10));
    const expiryDate = String(body.expiryDate ?? "");
    if (!batchNo) throw new Error("批次号不能为空");
    if (!expiryDate) throw new Error("有效期不能为空");
    const result = reagentService.stockIn(id, quantity, batchNo, stockInDate, expiryDate);
    auditLogMiddleware(user, "STOCK_IN_REAGENT", "Reagent", id);
    return result;
  },
  listBatches(reagentId: string) {
    return reagentService.listBatches(reagentId);
  }
};
