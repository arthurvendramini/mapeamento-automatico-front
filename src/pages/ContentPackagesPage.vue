<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { api, jsonBody } from '../api';
import type { Document } from '../types';
import { renderMarkdown } from '../utils/render-markdown';

type Topic = { id: string; documentId: string; name: string; startPage: number; endPage: number };
type Result = { topic_id: string; corrected_title: string; markdown: string | null; omission_reason: string | null };
type Lesson = { documentId: string; name: string };
type Package = { id: string; subject: string; created_at: string; manifest: { lessons: Lesson[]; topics: Topic[] }; results?: Result[] };
const documents = ref<Document[]>([]), packages = ref<Package[]>([]), selected = ref<string[]>([]);
const subject = ref(''), active = ref<Package | null>(null), busy = ref(false), message = ref('');
const openLessons = ref<string[]>([]), openTopics = ref<string[]>([]);
const eligible = computed(() => documents.value.filter(doc => doc.processing?.status === 'completed' && !!doc.review?.total && doc.review.correct === doc.review.total));
const resultByTopic = computed(() => new Map((active.value?.results ?? []).map(result => [result.topic_id, result])));
function lessonTopics(lesson: Lesson) { return active.value?.manifest.topics.filter(topic => topic.documentId === lesson.documentId) ?? []; }
function toggle(list: string[], id: string) { const index = list.indexOf(id); if (index >= 0) list.splice(index, 1); else list.push(id); }
async function refresh() {
  try { [documents.value, packages.value] = await Promise.all([api<Document[]>('/api/documents'), api<Package[]>('/api/content-packages')]); }
  catch (error) { message.value = String(error); }
}
function move(index: number, direction: number) { const next = index + direction; if (next < 0 || next >= selected.value.length) return; [selected.value[index], selected.value[next]] = [selected.value[next], selected.value[index]]; }
async function create() {
  busy.value = true; message.value = '';
  try {
    const item = await api<Package>('/api/content-packages', { method: 'POST', ...jsonBody({ subject: subject.value, documentIds: selected.value }) });
    await refresh(); await open(item.id); selected.value = [];
    message.value = 'Pacote criado. Baixe o ZIP e envie os três arquivos para o chat de IA.';
  } catch (error) { message.value = String(error); } finally { busy.value = false; }
}
async function open(id: string) { try { active.value = await api<Package>(`/api/content-packages/${id}`); openLessons.value = []; openTopics.value = []; } catch (error) { message.value = String(error); } }
async function remove(item: Package) {
  if (!confirm(`Excluir permanentemente o pacote “${item.subject}” com ${item.manifest.lessons.length} aula(s)? O ZIP e todos os Markdown importados serão removidos.`)) return;
  busy.value = true; message.value = '';
  try {
    await api(`/api/content-packages/${item.id}`, { method: 'DELETE' });
    if (active.value?.id === item.id) { active.value = null; openLessons.value = []; openTopics.value = []; }
    await refresh();
    message.value = 'Pacote excluído.';
  } catch (error) { message.value = String(error); }
  finally { busy.value = false; }
}
async function importFile(event: Event) {
  if (!active.value) return;
  const file = (event.target as HTMLInputElement).files?.[0]; if (!file) return;
  busy.value = true; message.value = '';
  try {
    const data = JSON.parse(await file.text()) as unknown;
    active.value = await api<Package>(`/api/content-packages/${active.value.id}/results`, { method: 'POST', ...jsonBody(data) });
    message.value = 'Resultado importado.';
  } catch (error) { message.value = String(error); } finally { busy.value = false; (event.target as HTMLInputElement).value = ''; }
}
function downloadText(result: Result) {
  if (!result.markdown) return;
  const url = URL.createObjectURL(new Blob([result.markdown], { type: 'text/markdown' }));
  const link = window.document.createElement('a'); link.href = url; link.download = `${result.topic_id}.md`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
onMounted(() => { void refresh(); });
</script>

<template>
  <p v-if="message" class="message">{{message}}</p>
  <section class="selection-panel"><h2>Preparar pacote</h2><p>Selecione aulas revisadas, defina a matéria e ajuste a ordem. O pacote contém PDF combinado, índice de páginas e instruções para o chat.</p>
    <label>Matéria <input v-model.trim="subject" maxlength="200" placeholder="Ex.: Direito Administrativo"></label>
    <div class="selection-list"><label v-for="doc in eligible" :key="doc.id"><input v-model="selected" type="checkbox" :value="doc.id">{{doc.original_name}}</label></div>
    <h3 v-if="selected.length">Ordem das aulas</h3><div v-for="(id,index) in selected" :key="id" class="package-order"><span>{{index+1}}. {{eligible.find(doc=>doc.id===id)?.original_name}}</span><button :disabled="index===0" @click="move(index,-1)">↑</button><button :disabled="index===selected.length-1" @click="move(index,1)">↓</button></div>
    <button :disabled="busy||!subject||!selected.length" @click="create">{{busy?'Preparando…':'Criar pacote'}}</button>
  </section>
  <h2>Pacotes</h2><article v-for="item in packages" :key="item.id" class="document-card"><div><strong>{{item.subject}}</strong><p>{{item.manifest.lessons.length}} aula(s) · {{item.manifest.topics.length}} conteúdo(s)</p></div><div class="card-actions"><button :disabled="busy" @click="open(item.id)">Ver resultados</button><a :href="`/api/content-packages/${item.id}/file`" download>Baixar ZIP</a><button class="danger" :disabled="busy" @click="remove(item)">Excluir pacote</button></div></article>
  <section v-if="active" class="selection-panel"><h2>{{active.subject}}</h2><p>{{active.results?.length??0}} de {{active.manifest.topics.length}} conteúdos importados. O PDF combinado reúne todas as aulas selecionadas em um único arquivo.</p><label>Importar resultado JSON <input type="file" accept="application/json,.json" :disabled="busy" @change="importFile"></label>
    <section v-for="(lesson,index) in active.manifest.lessons" :key="lesson.documentId" class="package-lesson">
      <button class="package-lesson-toggle" :aria-expanded="openLessons.includes(lesson.documentId)" @click="toggle(openLessons,lesson.documentId)"><span>{{openLessons.includes(lesson.documentId)?'▾':'▸'}} Aula {{index+1}} — {{lesson.name}}</span><small>{{lessonTopics(lesson).length}} conteúdo(s)</small></button>
      <div v-if="openLessons.includes(lesson.documentId)" class="package-lesson-topics">
        <article v-for="topic in lessonTopics(lesson)" :key="topic.id" class="package-topic">
          <div class="package-result"><button class="package-topic-toggle" :aria-expanded="openTopics.includes(topic.id)" @click="toggle(openTopics,topic.id)">{{openTopics.includes(topic.id)?'▾':'▸'}} {{resultByTopic.get(topic.id)?.corrected_title??topic.name}}</button><small>p. {{topic.startPage}}–{{topic.endPage}}</small><button v-if="resultByTopic.get(topic.id)?.markdown" @click="downloadText(resultByTopic.get(topic.id)!)">Baixar Markdown</button><span v-else-if="resultByTopic.get(topic.id)?.omission_reason">Omitido</span><span v-else>Pendente</span></div>
          <div v-if="openTopics.includes(topic.id)" class="package-topic-content"><p v-if="resultByTopic.get(topic.id)?.omission_reason">Omitido: {{resultByTopic.get(topic.id)?.omission_reason}}</p><div v-else-if="resultByTopic.get(topic.id)?.markdown" class="markdown-preview" v-html="renderMarkdown(resultByTopic.get(topic.id)!.markdown!)"></div><p v-else>Conteúdo ainda não importado.</p></div>
        </article>
      </div>
    </section>
  </section>
</template>
