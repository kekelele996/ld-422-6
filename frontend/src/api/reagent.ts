import { API_PATHS } from "../constants/apiPaths";
import { request } from "../utils/request";
import type { Reagent, ReagentBatch } from "../types/reagent";

export const reagentApi = {
  list: (lowOnly = false) => request<Reagent[]>(`${API_PATHS.reagents}?lowOnly=${lowOnly}`),
  detail: (id: string) => request<Reagent & { batches: ReagentBatch[] }>(`${API_PATHS.reagents}/${id}`),
  create: (payload: Partial<Reagent>) => request<Reagent>(API_PATHS.reagents, { method: "POST", body: JSON.stringify(payload) }),
  stockIn: (id: string, payload: { quantity: number; batchNo: string; stockInDate: string; expiryDate: string }) =>
    request<{ reagent: Reagent; batch: ReagentBatch }>(`${API_PATHS.reagents}/${id}/stock-in`, { method: "PATCH", body: JSON.stringify(payload) }),
  listBatches: (reagentId: string) => request<ReagentBatch[]>(`${API_PATHS.reagents}/${reagentId}/batches`)
};
