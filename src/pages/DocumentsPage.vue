<script setup lang="ts">
import {computed,onMounted,ref} from 'vue';
import {api,jsonBody} from '../api';
import {navigate} from '../router';
import type {Document,Subject} from '../types';

const subjects=ref<Subject[]>([]),documents=ref<Document[]>([]),name=ref(''),message=ref(''),creating=ref(false);
const groups=computed(()=>subjects.value.map(subject=>({
  subject,
  documents:documents.value.filter(document=>document.subject_id===subject.id),
})));
async function refresh(){
  try{
    [subjects.value,documents.value]=await Promise.all([
      api<Subject[]>('/api/subjects'),api<Document[]>('/api/documents'),
    ]);
  }catch(error){message.value=String(error)}
}
async function create(){
  if(!name.value.trim()||creating.value)return;
  creating.value=true;message.value='';
  try{
    const subject=await api<Subject>('/api/subjects',{method:'POST',...jsonBody({name:name.value})});
    name.value='';
    navigate(`/subjects/${subject.id}`);
  }catch(error){message.value=String(error)}finally{creating.value=false}
}
onMounted(()=>{void refresh()});
</script>

<template>
  <div class="subjects-intro"><div><h2>Matérias</h2><p>Organize as aulas por matéria. Abra uma matéria para enviar e revisar seus PDFs.</p></div><span>{{subjects.length}} matéria(s) · {{documents.length}} PDF(s)</span></div>
  <form class="subject-create" @submit.prevent="create"><label for="new-subject">Nova matéria</label><div><input id="new-subject" v-model="name" maxlength="120" placeholder="Ex.: Contabilidade" required><button type="submit" :disabled="creating||!name.trim()">{{creating?'Criando…':'Criar matéria'}}</button></div></form>
  <p v-if="message" class="message">{{message}}</p>
  <div class="subject-grid">
    <article v-for="group in groups" :key="group.subject.id" class="subject-card">
      <div><small>MATÉRIA</small><h3>{{group.subject.name}}</h3><p>{{group.documents.length}} PDF(s) · {{group.documents.filter(document=>document.processing?.status==='completed').length}} processado(s)</p>
        <p v-if="group.documents.length" class="subject-preview">{{group.documents.slice(0,3).map(document=>document.original_name).join(' · ')}}</p>
        <p v-else class="subject-preview">Nenhum PDF enviado ainda.</p>
      </div>
      <button @click="navigate(`/subjects/${group.subject.id}`)">Abrir matéria</button>
    </article>
  </div>
  <p v-if="!subjects.length" class="empty-subjects">Crie a primeira matéria para começar a enviar PDFs.</p>
</template>
