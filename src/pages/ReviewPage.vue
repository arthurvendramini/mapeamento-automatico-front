<script setup lang="ts">
import {onMounted,onUnmounted,ref} from 'vue';
import {api,jsonBody} from '../api';
import {navigate} from '../router';
import type {Document,ReviewCategory,Topic} from '../types';
import PdfViewer from '../components/PdfViewer.vue';
import TopicCard from '../components/TopicCard.vue';
const props=defineProps<{documentId:string}>();
const document=ref<Document|null>(null),topics=ref<Topic[]>([]),categories=ref<ReviewCategory[]>([]),page=ref(1),filter=ref(false),message=ref(''),savingId=ref<string|null>(null);
const showAdd=ref(false),adding=ref(false),newTitle=ref(''),newType=ref<'topic'|'subtopic'>('topic'),newStart=ref(1),newEnd=ref(1),newParentId=ref('');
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
function openAdd(){newTitle.value='';newType.value='topic';newStart.value=page.value;newEnd.value=page.value;newParentId.value=[...topics.value].filter(topic=>topic.type==='topic'&&(!topic.excluded||topic.error_category!=='video_preview')&&topic.start_page<=page.value).at(-1)?.id??'';showAdd.value=true}
async function submitAdd(){if(!document.value?.processing)return;await action(async()=>{adding.value=true;try{await api(`/api/processings/${document.value!.processing!.id}/topics`,{method:'POST',...jsonBody({title:newTitle.value,type:newType.value,parent_id:newType.value==='subtopic'?newParentId.value:null,start_page:newStart.value,end_page:newEnd.value})});page.value=newStart.value;showAdd.value=false;await refresh();message.value='Conteúdo adicionado e registrado como não reconhecido pelo parser.'}finally{adding.value=false}})}
async function download(){if(!document.value?.processing)return;await action(async()=>{const data=await api<unknown>(`/api/processings/${document.value!.processing!.id}/export`),anchor=window.document.createElement('a');anchor.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));anchor.download='mapeamento.json';anchor.click();setTimeout(()=>URL.revokeObjectURL(anchor.href),1000)})}
onMounted(()=>{void refresh();void api<ReviewCategory[]>('/api/review-categories').then(value=>categories.value=value).catch(error=>message.value=String(error));timer=setInterval(()=>{if(document.value&&['pending','processing'].includes(document.value.processing?.status??''))void refresh()},3000)});
onUnmounted(()=>{if(timer)clearInterval(timer)});
</script>
<template>
  <p v-if="message" class="message">{{message}}</p>
  <p v-if="!document">PDF não encontrado.</p>
  <template v-else><div class="page-title"><h2>{{document.original_name}}</h2><button @click="navigate('/')">Voltar</button></div>
    <p v-if="document.processing?.status!=='completed'">{{document.processing?.status}} {{document.processing?.error_message}}</p>
    <nav class="toolbar"><button @click="refresh">Atualizar</button><button :disabled="document.processing?.status!=='completed'" @click="openAdd">Adicionar tópico / subtópico</button><button :disabled="document.processing?.status!=='completed'" @click="download">Exportar JSON</button><label><input v-model="filter" type="checkbox"> Só não avaliados</label></nav>
    <form v-if="showAdd" class="add-form" @submit.prevent="submitAdd"><h2>Adicionar conteúdo não reconhecido</h2><p>O item será incluído no mapeamento e registrado como falha de reconhecimento do parser.</p><div class="add-fields"><label>Nome<input v-model.trim="newTitle" type="text" maxlength="500" required></label><label>Tipo<select v-model="newType"><option value="topic">Tópico</option><option value="subtopic">Subtópico</option></select></label><label>Página inicial<input v-model.number="newStart" type="number" min="1" :max="document.page_count??undefined" required @change="newEnd=Math.max(newStart,newEnd)"></label><label>Página final<input v-model.number="newEnd" type="number" :min="newStart" :max="document.page_count??undefined" required></label><label v-if="newType==='subtopic'">Tópico pai<select v-model="newParentId" required><option value="" disabled>Selecione</option><option v-for="parent in topics.filter(topic=>topic.type==='topic'&&(!topic.excluded||topic.error_category!=='video_preview'))" :key="parent.id" :value="parent.id">{{parent.title}} (p. {{parent.start_page}})</option></select></label></div><div class="add-actions"><button type="submit" :disabled="adding||!newTitle.trim()||(newType==='subtopic'&&!newParentId)">Salvar conteúdo</button><button type="button" @click="showAdd=false">Cancelar</button></div></form>
    <div class="review"><PdfViewer :document-id="document.id" :page-count="document.page_count" v-model:page="page" /><section class="list"><TopicCard v-for="topic in topics.filter(item=>!filter||item.review_status==='pending')" :key="topic.id" :topic="topic" :categories="categories" :saving="savingId===topic.id" @select="page=$event" @correct="markCorrect(topic)" @incorrect="(category,note)=>markIncorrect(topic,category,note)" /></section></div>
  </template>
</template>
