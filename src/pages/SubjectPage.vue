<script setup lang="ts">
import {computed,onMounted,onUnmounted,ref,watch} from 'vue';
import {api,jsonBody} from '../api';
import {navigate} from '../router';
import type {Document,Subject} from '../types';
import UploadPanel from '../components/UploadPanel.vue';
import {deleteBatch} from '../utils/delete-batch';

const props=defineProps<{subjectId:string}>();
const subject=ref<Subject|null>(null),subjects=ref<Subject[]>([]),allDocs=ref<Document[]>([]),message=ref(''),loading=ref(true),selecting=ref(false),selectedIds=ref<string[]>([]),deleting=ref(false),movingId=ref<string|null>(null);
const docs=computed(()=>allDocs.value.filter(document=>document.subject_id===props.subjectId));
const deletable=computed(()=>docs.value.filter(document=>!['pending','processing'].includes(document.processing?.status??'')));
let timer:ReturnType<typeof setInterval>|undefined;

async function refresh(){
  try{
    const [loadedSubjects,documents]=await Promise.all([api<Subject[]>('/api/subjects'),api<Document[]>('/api/documents')]);
    subject.value=loadedSubjects.find(item=>item.id===props.subjectId)??null;
    subjects.value=loadedSubjects;
    allDocs.value=documents;
    selectedIds.value=selectedIds.value.filter(id=>docs.value.some(document=>document.id===id));
  }catch(error){message.value=String(error)}finally{loading.value=false}
}
async function process(document:Document){
  try{message.value='';await api(`/api/documents/${document.id}/process`,{method:'POST'});await refresh()}
  catch(error){message.value=String(error)}
}
async function remove(document:Document){
  if(!confirm(`Excluir permanentemente “${document.original_name}”? O PDF, os mapeamentos e as avaliações serão removidos.`))return;
  try{message.value='';await api(`/api/documents/${document.id}`,{method:'DELETE'});await refresh();message.value='PDF excluído.'}
  catch(error){message.value=String(error)}
}
async function move(document:Document,event:Event){
  const select=event.target as HTMLSelectElement,subjectId=select.value;
  if(!subjectId||subjectId===document.subject_id)return;
  movingId.value=document.id;message.value='';
  try{await api(`/api/documents/${document.id}/subject`,{method:'PATCH',...jsonBody({subjectId})});await refresh();message.value='PDF movido para outra matéria.'}
  catch(error){select.value=document.subject_id;message.value=String(error)}finally{movingId.value=null}
}
function toggleSelection(){selecting.value=!selecting.value;selectedIds.value=[];message.value=''}
function toggleAll(){const ids=deletable.value.map(document=>document.id);selectedIds.value=selectedIds.value.length===ids.length?[]:ids}
async function removeSelected(){
  if(!selectedIds.value.length)return;
  const chosen=docs.value.filter(document=>selectedIds.value.includes(document.id));
  if(!confirm(`Excluir permanentemente ${chosen.length} PDF(s) selecionado(s), com seus mapeamentos e avaliações?`))return;
  deleting.value=true;message.value='';
  try{
    const {removed,failures}=await deleteBatch(chosen,document=>api(`/api/documents/${document.id}`,{method:'DELETE'}));
    await refresh();
    selectedIds.value=failures.map(item=>item.id).filter(id=>docs.value.some(document=>document.id===id));
    if(!failures.length)selecting.value=false;
    message.value=`${removed} PDF(s) excluído(s).${failures.length?`\nFalhas: ${failures.map(item=>`${item.name}: ${item.reason}`).join('\n')}`:''}`;
  }finally{deleting.value=false}
}
onMounted(()=>{void refresh();timer=setInterval(()=>{if(docs.value.some(document=>['pending','processing'].includes(document.processing?.status??'')))void refresh()},3000)});
onUnmounted(()=>{if(timer)clearInterval(timer)});
watch(()=>props.subjectId,()=>{selectedIds.value=[];selecting.value=false;void refresh()});
</script>

<template>
  <div class="subject-page-heading"><button @click="navigate('/')">← Matérias</button><div><small>MATÉRIA</small><h2>{{subject?.name??'Carregando matéria…'}}</h2><p>{{docs.length}} PDF(s) nesta matéria</p></div></div>
  <p v-if="message" class="message">{{message}}</p>
  <template v-if="subject">
    <div class="document-toolbar"><UploadPanel :subject-id="subject.id" @done="refresh"/><button :disabled="deleting||!docs.length" @click="toggleSelection">{{selecting?'Cancelar seleção':'Selecionar para excluir'}}</button></div>
    <div v-if="selecting" class="bulk-actions"><span>{{selectedIds.length}} selecionado(s)</span><button :disabled="deleting||!deletable.length" @click="toggleAll">{{selectedIds.length===deletable.length?'Desmarcar todos':'Selecionar todos'}}</button><button class="danger" :disabled="deleting||!selectedIds.length" @click="removeSelected">{{deleting?'Excluindo…':`Excluir selecionados (${selectedIds.length})`}}</button></div>
    <article v-for="document in docs" :key="document.id" class="document-card">
      <label v-if="selecting" class="document-select"><input v-model="selectedIds" type="checkbox" :value="document.id" :disabled="deleting||['pending','processing'].includes(document.processing?.status??'')"><span class="sr-only">Selecionar {{document.original_name}}</span></label>
      <div class="document-details"><strong>{{document.original_name}}</strong><p>{{document.page_count??'—'}} páginas · {{document.processing?.status??'—'}} · {{document.processing?.topic_count??0}} tópicos</p>
        <span v-if="document.review" class="document-review" :class="document.review.total===0?'empty':document.review.correct===document.review.total?'complete':'partial'">{{document.review.total===0?'Sem tópicos para revisar':document.review.correct===document.review.total?'✓ Revisado e correto':document.review.reviewed===document.review.total?'Revisado com erros':`${document.review.reviewed} de ${document.review.total} tópicos revisados`}}</span>
        <span v-if="document.length_alert_count" class="document-review length-alert-count">⚠ {{document.length_alert_count}} conteúdo(s) longos</span>
        <span v-else-if="document.processing?.status==='pending'||document.processing?.status==='processing'" class="document-review empty">Aguardando processamento</span>
        <span v-else-if="document.processing?.status==='failed'" class="document-review empty">Processamento falhou</span>
        <label v-if="!selecting&&subjects.length>1" class="move-document">Matéria <select :value="document.subject_id" :disabled="movingId===document.id" @change="move(document,$event)"><option v-for="item in subjects" :key="item.id" :value="item.id">{{item.name}}</option></select></label>
      </div>
      <div v-if="!selecting" class="card-actions"><button @click="navigate(`/documents/${document.id}`)">Abrir</button><button @click="process(document)">Reprocessar</button><button class="danger" :disabled="document.processing?.status==='pending'||document.processing?.status==='processing'" @click="remove(document)">Excluir PDF</button></div>
    </article>
    <p v-if="!docs.length">Nenhum PDF nesta matéria. Envie um ou mais arquivos para começar.</p>
  </template>
  <p v-else-if="!loading&&!message">Matéria não encontrada.</p>
</template>
