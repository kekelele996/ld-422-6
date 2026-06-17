import { defineStore } from "pinia";
import { reagentApi } from "../api/reagent";
import type { Reagent, ReagentBatch } from "../types/reagent";

export const useReagentStore = defineStore("reagents", {
  state: () => ({
    items: [] as Reagent[],
    currentDetail: null as (Reagent & { batches: ReagentBatch[] }) | null,
    batches: [] as ReagentBatch[]
  }),
  actions: {
    async load(lowOnly = false) {
      this.items = await reagentApi.list(lowOnly);
    },
    async loadDetail(id: string) {
      this.currentDetail = await reagentApi.detail(id);
      this.batches = this.currentDetail.batches ?? [];
    },
    async loadBatches(reagentId: string) {
      this.batches = await reagentApi.listBatches(reagentId);
    },
    async stockIn(id: string, payload: { quantity: number; batchNo: string; stockInDate: string; expiryDate: string }) {
      await reagentApi.stockIn(id, payload);
      await this.loadDetail(id);
    }
  }
});
