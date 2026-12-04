<script setup lang="ts">
import {ref} from 'vue';
const props=defineProps<{documentId:string;pageCount:number|null;page:number}>();
const emit=defineEmits<{ 'update:page':[number] }>();
const zoom=ref(100);
const go=(number:number)=>emit('update:page',Math.max(1,Math.min(props.pageCount??1,number)));
</script>
<template>
  <section class="viewer"><div class="controls"><button @click="go(page-1)">‹</button>Página {{page}} / {{pageCount??'—'}}<button @click="go(page+1)">›</button><button @click="zoom=Math.max(50,zoom-25)">−</button>{{zoom}}%<button @click="zoom=Math.min(200,zoom+25)">+</button></div><iframe :key="`${page}-${zoom}`" :src="`/api/documents/${documentId}/file#page=${page}&zoom=${zoom}`" title="PDF" /></section>
</template>
