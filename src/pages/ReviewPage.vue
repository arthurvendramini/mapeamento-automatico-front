<script setup lang="ts">
import {onMounted,onUnmounted,ref} from 'vue';
import {api,jsonBody} from '../api';
import {navigate} from '../router';
import type {Document,ReviewCategory,Topic} from '../types';
import PdfViewer from '../components/PdfViewer.vue';
import TopicCard from '../components/TopicCard.vue';
const props=defineProps<{documentId:string}>();
const document=ref<Document|null>(null),topics=ref<Topic[]>([]),categories=ref<ReviewCategory[]>([]),page=ref(1),filter=ref(false),message=ref(''),savingId=ref<string|null>(null);
const showAdd=ref(false),adding=ref(false),newTitle=ref(''),newType=ref<'topic'|'subtopic'|'subsubtopic'>('topic'),newStart=ref(1),newEnd=ref(1),newParentId=ref('');
let timer:ReturnType<typeof setInterval>|undefined;
async function refresh(){
  try{
    const docs=await api<Document[]>('/api/documents');
    document.value=docs.find(item=>item.id===props.documentId)??null;
    if(document.value?.processing?.status==='completed')topics.value=await api<Topic[]>(`/api/processings/${document.value.processing.id}/topics`);
  }catch(error){message.value=String(error)}
}
async function action(run:()=>Promise<void>){try{message.value='';await run()}catch(error){message.value=String(error)}}
async function markCorrect(topic:Topic){await action(async()=>{savingId.value=topic.id;try{await api(`/api/topics/${topic.id}/review`,{method:'PUT',...jsonBody({status:'correct'})});await refresh()}finally{savingId.value=null}})}
async function markIncorrect(topic:Topic,category:string,errorNote:string){await action(async()=>{savingId.value=topic.id;try{await api(`/api/topics/${topic.id}/review`,{method:'PUT',...jsonBody({status:'incorrect',category,errorNote})});await refresh()}finally{savingId.value=null}})}
async function associateParent(topic:Topic,parentId:string){await action(async()=>{savingId.value=topic.id;try{await api(`/api/topics/${topic.id}`,{method:'PATCH',...jsonBody({parent_id:parentId})});await refresh()}finally{savingId.value=null}})}
async function removeSubsubtopic(topic:Topic){if(!confirm(`Remover o sub-subtópico “${topic.full_name}”?`))return;await action(async()=>{savingId.value=topic.id;try{await api(`/api/topics/${topic.id}`,{method:'DELETE'});await refresh()}finally{savingId.value=null}})}
function openAdd(){newTitle.value='';newType.value='topic';newStart.value=page.value;newEnd.value=page.value;newParentId.value=[...topics.value].filter(topic=>topic.type==='topic'&&!topic.excluded&&topic.start_page<=page.value).at(-1)?.id??'';showAdd.value=true}
async function submitAdd(){if(!document.value?.processing)return;await action(async()=>{adding.value=true;try{await api(`/api/processings/${document.value!.processing!.id}/topics`,{method:'POST',...jsonBody({title:newTitle.value,type:newType.value,parent_id:newType.value==='topic'?null:newParentId.value,start_page:newStart.value,end_page:newEnd.value})});page.value=newStart.value;showAdd.value=false;await refresh();message.value=newType.value==='subsubtopic'?'Sub-subtópico adicionado. A referência do parser permaneceu igual.':'Conteúdo adicionado e registrado como não reconhecido pelo parser.'}finally{adding.value=false}})}
async function download(){if(!document.value?.processing)return;await action(async()=>{const data=await api<unknown>(`/api/processings/${document.value!.processing!.id}/export`),anchor=window.document.createElement('a');anchor.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));anchor.download='mapeamento.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),1000)})}
onMounted(()=>{void refresh();void api<ReviewCategory[]>('/api/review-categories').then(value=>categories.value=value).catch(error=>message.value=String(error));timer=setInterval(()=>{if(document.value&&['pending','processing'].includes(document.value.processing?.status??''))void refresh()},3000)});
onUnmounted(()=>{if(timer)clearInterval(timer)});
</script>
<template>
  <p v-if="message" class="message">{{message}}</p>
  <p v-if="!document">PDF não encontrado.</p>
  <template v-else><div class="page-title"><h2>{{document.original_name}}</h2><button @click="navigate(`/subjects/${document.subject_id}`)">Voltar à matéria</button></div>
    <p v-if="document.processing?.status!=='completed'">{{document.processing?.status}} {{document.processing?.error_message}}</p>
    <nav class="toolbar"><button @click="refresh">Atualizar</button><button :disabled="document.processing?.status!=='completed'" @click="openAdd">Adicionar tópico / subtópico / sub-subtópico</button><button :disabled="document.processing?.status!=='completed'" @click="download">Exportar JSON</button><label><input v-model="filter" type="checkbox"> Só não avaliados</label></nav>
    <p v-if="document.length_alert_count" class="length-alert-summary">{{document.length_alert_count}} conteúdo(s) com trecho acima de 10 páginas. Confira se há divisões visíveis no PDF.</p>
    <form v-if="showAdd" class="add-form" @submit.prevent="submitAdd"><h2>Adicionar conteúdo</h2><p>{{newType==='subsubtopic'?'O sub-subtópico será manual e não entrará na validação do parser.':'Tópicos e subtópicos adicionados são registrados como falha de reconhecimento do parser.'}}</p><div class="add-fields"><label>Nome<input v-model.trim="newTitle" type="text" maxlength="500" required></label><label>Tipo<select v-model="newType" @change="newParentId='' "><option value="topic">Tópico</option><option value="subtopic">Subtópico</option><option value="subsubtopic">Sub-subtópico</option></select></label><label>Página inicial<input v-model.number="newStart" type="number" min="1" :max="document.page_count??undefined" required @change="newEnd=Math.max(newStart,newEnd)"></label><label>Página final<input v-model.number="newEnd" type="number" :min="newStart" :max="document.page_count??undefined" required></label><label v-if="newType!=='topic'">Conteúdo pai<select v-model="newParentId" required><option value="" disabled>Selecione</option><option v-for="parent in topics.filter(topic=>!topic.excluded&&(newType==='subtopic'?topic.type==='topic':topic.type==='topic'||topic.type==='subtopic'))" :key="parent.id" :value="parent.id">{{parent.full_name}} (p. {{parent.start_page}}–{{parent.end_page}})</option></select></label></div><div class="add-actions"><button type="submit" :disabled="adding||!newTitle.trim()||(newType!=='topic'&&!newParentId)">Salvar conteúdo</button><button type="button" @click="showAdd=false">Cancelar</button></div></form>
    <div class="review"><PdfViewer :document-id="document.id" :page-count="document.page_count" v-model:page="page" /><section class="list"><TopicCard v-for="topic in topics.filter(item=>!filter||item.review_status==='pending')" :key="topic.id" :topic="topic" :categories="categories" :parents="topics.filter(parent=>parent.type==='topic'&&!parent.excluded&&parent.start_page<=topic.start_page)" :saving="savingId===topic.id" @select="page=$event" @correct="markCorrect(topic)" @incorrect="(category,note)=>markIncorrect(topic,category,note)" @associate="parentId=>associateParent(topic,parentId)" @remove="removeSubsubtopic(topic)" /></section></div>
  </template>
</template>
