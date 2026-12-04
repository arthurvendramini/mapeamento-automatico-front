<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { api, jsonBody } from '../api';
import { navigate } from '../router';
import type { Document, RegressionCase } from '../types';
import RegressionDiff from '../components/RegressionDiff.vue';

const cases = ref<RegressionCase[]>([]);
const documents = ref<Document[]>([]);
const selected = ref<string[]>([]);
const message = ref('');
const busy = ref(false);
let timer: ReturnType<typeof setInterval> | undefined;

const eligible = computed(() => documents.value.filter(document =>
  document.processing?.status === 'completed' &&
  document.review !== null && document.review.total > 0 && document.review.correct === document.review.total &&
  !cases.value.some(item => item.document_id === document.id)));
const running = computed(() => cases.value.some(item => item.check_status === 'queued' || item.check_status === 'running'));

async function refresh() {
  try {
    [cases.value, documents.value] = await Promise.all([
      api<RegressionCase[]>('/api/regression/cases'), api<Document[]>('/api/documents'),
    ]);
    selected.value = selected.value.filter(id => eligible.value.some(document => document.id === id));
  } catch (error) { message.value = String(error); }
}
async function refreshCases() {
  try { cases.value = await api<RegressionCase[]>('/api/regression/cases'); }
  catch (error) { message.value = String(error); }
}
async function add() {
  if (!selected.value.length) return;
  busy.value = true;
  message.value = '';
  try {
    await api('/api/regression/cases', { method: 'POST', ...jsonBody({ documentIds: selected.value }) });
    selected.value = [];
    await refresh();
  } catch (error) { message.value = String(error); }
  finally { busy.value = false; }
}
async function checkAll() {
  busy.value = true;
  message.value = '';
  try {
    await api('/api/regression/check-all', { method: 'POST' });
    await refresh();
  } catch (error) { message.value = String(error); }
  finally { busy.value = false; }
}
async function remove(item: RegressionCase) {
  if (!confirm(`Remover “${item.document.original_name}” da validação? O PDF permanecerá em Documentos.`)) return;
  busy.value = true;
  try {
    await api(`/api/regression/cases/${item.id}`, { method: 'DELETE' });
    await refresh();
  } catch (error) { message.value = String(error); }
  finally { busy.value = false; }
}
onMounted(() => { void refresh(); timer = setInterval(() => { if (running.value) void refreshCases(); }, 3000); });
onUnmounted(() => { if (timer) clearInterval(timer); });
</script>

<template>
  <p v-if="message" class="message">{{ message }}</p>
  <p>Selecione PDFs cujos tópicos estejam todos revisados e marcados como corretos. O mapeamento atual ficará salvo como referência.</p>
  <section class="selection-bar selection-panel">
    <div class="section-heading"><h2>Adicionar PDFs</h2><span>{{ selected.length }} selecionado(s)</span></div>
    <div v-if="eligible.length" class="selection-list">
      <label v-for="document in eligible" :key="document.id"><input v-model="selected" type="checkbox" :value="document.id">{{ document.original_name }} <small>· {{ document.review?.total }} tópicos corretos</small></label>
    </div>
    <p v-else>Nenhum PDF elegível disponível. Revise todos os tópicos e marque-os como corretos na página Documentos.</p>
    <button :disabled="!selected.length || busy" @click="add">Adicionar selecionados</button>
  </section>
  <div class="section-heading"><div><h2>PDFs em validação</h2><p>{{ cases.length }} PDF(s) selecionado(s)</p></div><button :disabled="busy || running || !cases.length || cases.some(item => item.reference === null)" @click="checkAll">{{ running ? 'Validando…' : 'Validar todos novamente' }}</button></div>
  <article v-for="item in cases" :key="item.id" class="regression-card">
    <div class="section-heading"><div><strong>{{ item.document.original_name }}</strong><p>{{ item.reference?.length ?? 0 }} tópico(s) na referência</p></div><div class="card-actions"><button @click="navigate(`/regression/${item.id}`)">Ver PDF</button><button class="danger" :disabled="busy || item.check_status === 'queued' || item.check_status === 'running'" @click="remove(item)">Remover</button></div></div>
    <p v-if="item.check_status === 'queued' || item.check_status === 'running'" class="check-state">Validando este PDF…</p>
    <p v-if="item.reference === null" class="message">Referência indisponível. Remova este PDF da validação e selecione-o novamente.</p>
    <p v-if="item.check_status === 'error'" class="message">Falha ao validar: {{ item.last_error }}</p>
    <RegressionDiff v-if="item.check_status === 'failed' && item.last_result" :result="item.last_result" />
  </article>
  <p v-if="!cases.length">Nenhum PDF selecionado para validação.</p>
</template>
