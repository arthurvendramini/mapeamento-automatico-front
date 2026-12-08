<script setup lang="ts">
import {ref} from 'vue';
import {api} from '../api';
import {uploadBatch,type UploadItem} from '../utils/upload-batch';
const props=defineProps<{subjectId:string}>();
const emit=defineEmits<{done:[]}>();
const uploading=ref(false),items=ref<UploadItem[]>([]),summary=ref('');
async function upload(event:Event){
  const input=event.target as HTMLInputElement,files=Array.from(input.files??[]);
  input.value='';if(!files.length||uploading.value)return;
  uploading.value=true;summary.value='';
  try{
    const result=await uploadBatch(files,async file=>{
      const form=new FormData();form.set('file',file);form.set('subjectId',props.subjectId);
      await api('/api/documents',{method:'POST',body:form});
    },value=>{items.value=value});
    summary.value=`${result.filter(item=>item.status==='sent').length} de ${files.length} PDF(s) enviados para processamento.`;
    emit('done');
  }catch(error){summary.value=String(error)}finally{uploading.value=false}
}
</script>
<template>
  <label class="upload" :class="{disabled:uploading}">{{uploading?'Enviando PDFs…':'Enviar PDFs'}}<input hidden type="file" accept=".pdf,application/pdf" multiple :disabled="uploading" @change="upload"></label>
  <p v-if="summary" class="message">{{summary}}</p>
  <section v-if="items.length" class="upload-status" aria-live="polite"><strong>Envios</strong><ul><li v-for="(item,index) in items" :key="index"><span>{{item.name}}</span><span :class="item.status">{{item.status==='waiting'?'Aguardando':item.status==='uploading'?'Enviando':item.status==='sent'?'Enviado para processamento':'Falhou'}}</span><small v-if="item.error">{{item.error}}</small></li></ul></section>
</template>
