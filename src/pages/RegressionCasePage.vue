<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { api } from '../api';
import { navigate } from '../router';
import type { RegressionCase } from '../types';
import PdfViewer from '../components/PdfViewer.vue';
import RegressionDiff from '../components/RegressionDiff.vue';

const props = defineProps<{ caseId: string }>();
const item = ref<RegressionCase | null>(null);
const page = ref(1);
const message = ref('');
let timer: ReturnType<typeof setInterval> | undefined;
async function refresh() {
  try { item.value = await api<RegressionCase>(`/api/regression/cases/${props.caseId}`); }
  catch (error) { message.value = String(error); }
}
onMounted(() => { void refresh(); timer = setInterval(() => { if (item.value && ['queued', 'running'].includes(item.value.check_status)) void refresh(); }, 2000); });
onUnmounted(() => { if (timer) clearInterval(timer); });
</script>

<template>
  <p v-if="message" class="message">{{ message }}</p>
  <p v-if="!item">Carregando PDF...</p>
  <template v-else>
    <div class="page-title"><h2>{{ item.document.original_name }}</h2><button @click="navigate('/regression')">Voltar à validação</button></div>
    <p v-if="item.check_status === 'queued' || item.check_status === 'running'" class="check-state">Validando este PDF…</p>
    <p v-if="item.check_status === 'error'" class="message">Falha ao validar: {{ item.last_error }}</p>
    <RegressionDiff v-if="item.check_status === 'failed' && item.last_result" :result="item.last_result" />
    <div class="regression-layout">
      <PdfViewer :document-id="item.document.id" :page-count="item.document.page_count" v-model:page="page" />
      <section class="reference-editor"><h3>Mapeamento revisado salvo</h3><p>Selecione um item para abrir sua página inicial no PDF. Esta referência não muda durante as validações.</p>
        <button v-for="(topic, index) in item.reference ?? []" :key="index" class="reference-item" @click="page=topic.startPage"><span>{{ index + 1 }}. {{ topic.name }}</span><small>{{ topic.type === 'topic' ? 'Tópico' : 'Subtópico' }} · páginas {{ topic.startPage }}–{{ topic.endPage }}</small></button>
      </section>
    </div>
  </template>
</template>
