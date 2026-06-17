<template>
  <section style="padding: 24px">
    <div v-if="!selectedReagent">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px">
        <h2 style="margin: 0">试剂管理</h2>
        <el-button type="primary" @click="showCreateDialog = true">新增试剂</el-button>
      </div>
      <el-table :data="reagentStore.items" stripe @row-click="(row: Reagent) => openDetail(row.id)">
        <el-table-column prop="name" label="名称" />
        <el-table-column prop="casNo" label="CAS 号" width="120" />
        <el-table-column prop="stock" label="库存" width="100">
          <template #default="{ row }">
            <span :style="{ color: row.stock < row.minStock ? '#f56c6c' : '' }">{{ row.stock }} {{ row.unit }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="location" label="存放位置" width="140" />
        <el-table-column label="危险等级" width="120">
          <template #default="{ row }">
            <StatusBadge :value="row.hazardLevel" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="160" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click.stop="openStockInDialog(row)">入库</el-button>
            <el-button size="small" link @click.stop="openDetail(row.id)">详情</el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-dialog v-model="showCreateDialog" title="新增试剂" width="500px" @close="resetCreateForm">
        <el-form :model="createForm" label-width="80px">
          <el-form-item label="名称"><el-input v-model="createForm.name" /></el-form-item>
          <el-form-item label="CAS 号"><el-input v-model="createForm.casNo" /></el-form-item>
          <el-form-item label="分子式"><el-input v-model="createForm.formula" /></el-form-item>
          <el-form-item label="纯度"><el-input v-model="createForm.purity" /></el-form-item>
          <el-form-item label="危险等级">
            <el-select v-model="createForm.hazardLevel">
              <el-option v-for="lv in hazardLevels" :key="lv" :label="lv" :value="lv" />
            </el-select>
          </el-form-item>
          <el-form-item label="存储条件">
            <el-select v-model="createForm.storageCondition">
              <el-option v-for="c in storageConditions" :key="c" :label="c" :value="c" />
            </el-select>
          </el-form-item>
          <el-form-item label="供应商"><el-input v-model="createForm.supplier" /></el-form-item>
          <el-form-item label="库存"><el-input-number v-model="createForm.stock" :min="0" /></el-form-item>
          <el-form-item label="单位">
            <el-select v-model="createForm.unit">
              <el-option v-for="u in units" :key="u" :label="u" :value="u" />
            </el-select>
          </el-form-item>
          <el-form-item label="最低库存"><el-input-number v-model="createForm.minStock" :min="0" /></el-form-item>
          <el-form-item label="存放位置"><el-input v-model="createForm.location" /></el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="showCreateDialog = false">取消</el-button>
          <el-button type="primary" @click="handleCreate">确认</el-button>
        </template>
      </el-dialog>

      <el-dialog v-model="showStockInDialog" title="批次入库" width="480px" @close="resetStockInForm">
        <el-form :model="stockInForm" label-width="80px">
          <el-form-item label="试剂">
            <el-input :model-value="stockInTarget?.name" disabled />
          </el-form-item>
          <el-form-item label="批次号"><el-input v-model="stockInForm.batchNo" placeholder="如 ETH-20260601" /></el-form-item>
          <el-form-item label="入库数量"><el-input-number v-model="stockInForm.quantity" :min="0.01" :precision="2" /></el-form-item>
          <el-form-item label="入库日期"><el-date-picker v-model="stockInForm.stockInDate" type="date" value-format="YYYY-MM-DD" /></el-form-item>
          <el-form-item label="有效期"><el-date-picker v-model="stockInForm.expiryDate" type="date" value-format="YYYY-MM-DD" /></el-form-item>
        </el-form>
        <template #footer>
          <el-button @click="showStockInDialog = false">取消</el-button>
          <el-button type="primary" @click="handleStockIn">确认入库</el-button>
        </template>
      </el-dialog>
    </div>

    <div v-else>
      <el-page-header @back="selectedReagent = null" :title="'返回列表'" :content="detail?.name" />
      <div v-if="detail" style="margin-top: 20px">
        <StockAlert :name="detail.name" :stock="detail.stock" :min-stock="detail.minStock" />

        <el-descriptions :column="2" border style="margin-top: 16px">
          <el-descriptions-item label="CAS 号">{{ detail.casNo }}</el-descriptions-item>
          <el-descriptions-item label="分子式">{{ detail.formula }}</el-descriptions-item>
          <el-descriptions-item label="纯度">{{ detail.purity }}</el-descriptions-item>
          <el-descriptions-item label="危险等级"><StatusBadge :value="detail.hazardLevel" /></el-descriptions-item>
          <el-descriptions-item label="存储条件">{{ detail.storageCondition }}</el-descriptions-item>
          <el-descriptions-item label="供应商">{{ detail.supplier }}</el-descriptions-item>
          <el-descriptions-item label="库存">{{ detail.stock }} {{ detail.unit }}</el-descriptions-item>
          <el-descriptions-item label="最低库存">{{ detail.minStock }} {{ detail.unit }}</el-descriptions-item>
          <el-descriptions-item label="存放位置">{{ detail.location }}</el-descriptions-item>
        </el-descriptions>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 24px; margin-bottom: 12px">
          <h3 style="margin: 0">批次库存</h3>
          <el-button size="small" type="primary" @click="openStockInDialog(detail)">入库</el-button>
        </div>
        <el-table :data="detail.batches ?? []" stripe>
          <el-table-column prop="batchNo" label="批次号" width="160" />
          <el-table-column label="入库数量" width="120">
            <template #default="{ row }">{{ row.quantity }} {{ detail.unit }}</template>
          </el-table-column>
          <el-table-column label="剩余库存" width="120">
            <template #default="{ row }">
              <span :style="{ color: row.remainQuantity === 0 ? '#c0c4cc' : row.remainQuantity < row.quantity * 0.2 ? '#e6a23c' : '#67c23a' }">
                {{ row.remainQuantity }} {{ detail.unit }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="stockInDate" label="入库日期" width="120" />
          <el-table-column prop="expiryDate" label="有效期至" width="120">
            <template #default="{ row }">
              <span :style="{ color: isExpired(row.expiryDate) ? '#f56c6c' : '' }">{{ row.expiryDate }}</span>
            </template>
          </el-table-column>
          <el-table-column label="库存占比" min-width="160">
            <template #default="{ row }">
              <el-progress :percentage="Math.round((row.remainQuantity / row.quantity) * 100)" :stroke-width="10" />
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useReagentStore } from "../stores/reagentStore";
import { reagentApi } from "../api/reagent";
import StockAlert from "../components/common/StockAlert.vue";
import StatusBadge from "../components/common/StatusBadge.vue";
import type { Reagent } from "../types/reagent";

const reagentStore = useReagentStore();
const hazardLevels = ["Safe", "Irritant", "Corrosive", "Flammable", "Toxic", "Explosive"];
const storageConditions = ["RoomTemp", "Refrigerated", "Frozen", "Dark", "Ventilated"];
const units = ["g", "mL", "L", "mol", "瓶"];

const selectedReagent = ref<string | null>(null);
const detail = computed(() => reagentStore.currentDetail);

const showCreateDialog = ref(false);
const createForm = ref<Partial<Reagent>>({ name: "", unit: "瓶", hazardLevel: "Safe", storageCondition: "RoomTemp", stock: 0, minStock: 1 });

const showStockInDialog = ref(false);
const stockInTarget = ref<Reagent | null>(null);
const stockInForm = ref({ batchNo: "", quantity: 1, stockInDate: new Date().toISOString().slice(0, 10), expiryDate: "" });

function resetCreateForm() {
  createForm.value = { name: "", unit: "瓶", hazardLevel: "Safe", storageCondition: "RoomTemp", stock: 0, minStock: 1 };
}
function resetStockInForm() {
  stockInForm.value = { batchNo: "", quantity: 1, stockInDate: new Date().toISOString().slice(0, 10), expiryDate: "" };
  stockInTarget.value = null;
}

async function openDetail(id: string) {
  selectedReagent.value = id;
  await reagentStore.loadDetail(id);
}

function openStockInDialog(reagent: Reagent) {
  stockInTarget.value = reagent;
  stockInForm.value.stockInDate = new Date().toISOString().slice(0, 10);
  showStockInDialog.value = true;
}

async function handleCreate() {
  await reagentApi.create(createForm.value);
  showCreateDialog.value = false;
  resetCreateForm();
  await reagentStore.load();
}

async function handleStockIn() {
  if (!stockInTarget.value) return;
  await reagentStore.stockIn(stockInTarget.value.id, stockInForm.value);
  showStockInDialog.value = false;
  resetStockInForm();
  if (selectedReagent.value) await reagentStore.loadDetail(selectedReagent.value);
  else await reagentStore.load();
}

function isExpired(dateStr: string) {
  return new Date(dateStr) < new Date();
}

onMounted(() => reagentStore.load());
</script>
