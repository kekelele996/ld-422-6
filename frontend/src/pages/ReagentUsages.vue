<template>
  <section style="padding: 24px">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
      <h2 style="margin: 0">试剂领用</h2>
      <el-button type="primary" @click="showDialog = true">新增领用</el-button>
    </div>

    <div style="display: flex; gap: 12px; margin-bottom: 16px">
      <el-select v-model="filterReagentId" placeholder="筛选试剂" clearable style="width: 200px" @change="loadUsages">
        <el-option v-for="r in reagentList" :key="r.id" :label="r.name" :value="r.id" />
      </el-select>
    </div>

    <el-table v-if="usages.length" :data="usages" stripe>
      <el-table-column label="试剂" width="140">
        <template #default="{ row }">{{ getReagentName(row.reagentId) }}</template>
      </el-table-column>
      <el-table-column prop="quantity" label="领用数量" width="120" />
      <el-table-column prop="usedAt" label="领用日期" width="120" />
      <el-table-column prop="purpose" label="用途" />
      <el-table-column label="批次" width="160">
        <template #default="{ row }">
          <el-tag v-if="row.batchId" size="small" type="info">{{ getBatchNo(row.batchId) }}</el-tag>
          <span v-else style="color: #c0c4cc">—</span>
        </template>
      </el-table-column>
      <el-table-column prop="experimentId" label="实验记录" width="120" />
    </el-table>
    <EmptyState v-else description="暂无领用记录" />

    <el-dialog v-model="showDialog" title="新增领用" width="480px" @close="resetForm">
      <el-form :model="form" label-width="80px">
        <el-form-item label="试剂">
          <el-select v-model="form.reagentId" placeholder="选择试剂" @change="onReagentChange">
            <el-option v-for="r in reagentList" :key="r.id" :label="r.name" :value="r.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="领用数量"><el-input-number v-model="form.quantity" :min="0.01" :precision="2" /></el-form-item>
        <el-form-item label="用途"><el-input v-model="form.purpose" /></el-form-item>
        <el-form-item label="实验记录"><el-input v-model="form.experimentId" placeholder="如 ex-001" /></el-form-item>
        <el-form-item label="领用日期"><el-date-picker v-model="form.usedAt" type="date" value-format="YYYY-MM-DD" /></el-form-item>
        <el-form-item v-if="availableBatches.length" label="可用批次">
          <div style="font-size: 12px; color: #909399; line-height: 1.8">
            <div v-for="b in availableBatches" :key="b.id">
              {{ b.batchNo }} — 剩余 {{ b.remainQuantity }}，入库 {{ b.stockInDate }}，有效期至 {{ b.expiryDate }}
            </div>
          </div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showDialog = false">取消</el-button>
        <el-button type="primary" @click="handleCreate">确认领用</el-button>
      </template>
    </el-dialog>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { reagentUsageApi } from "../api/reagentUsage";
import { reagentApi } from "../api/reagent";
import EmptyState from "../components/common/EmptyState.vue";
import type { Reagent, ReagentBatch, ReagentUsage } from "../types/reagent";

const usages = ref<ReagentUsage[]>([]);
const reagentList = ref<Reagent[]>([]);
const allBatches = ref<ReagentBatch[]>([]);
const filterReagentId = ref("");

const showDialog = ref(false);
const form = ref({ reagentId: "", quantity: 1, purpose: "", experimentId: "", usedAt: new Date().toISOString().slice(0, 10) });

const availableBatches = ref<ReagentBatch[]>([]);

function resetForm() {
  form.value = { reagentId: "", quantity: 1, purpose: "", experimentId: "", usedAt: new Date().toISOString().slice(0, 10) };
  availableBatches.value = [];
}

async function onReagentChange(reagentId: string) {
  if (!reagentId) { availableBatches.value = []; return; }
  availableBatches.value = (await reagentApi.listBatches(reagentId)).filter((b) => b.remainQuantity > 0);
}

function getReagentName(reagentId: string) {
  return reagentList.value.find((r) => r.id === reagentId)?.name ?? reagentId;
}

function getBatchNo(batchId: string) {
  return allBatches.value.find((b) => b.id === batchId)?.batchNo ?? batchId;
}

async function loadUsages() {
  usages.value = await reagentUsageApi.list(filterReagentId.value);
}

async function handleCreate() {
  await reagentUsageApi.create(form.value);
  showDialog.value = false;
  resetForm();
  await loadUsages();
}

onMounted(async () => {
  reagentList.value = await reagentApi.list();
  for (const r of reagentList.value) {
    const batches = await reagentApi.listBatches(r.id);
    allBatches.value.push(...batches);
  }
  await loadUsages();
});
</script>
