<script setup lang="ts">
import {computed} from 'vue';
import {navigate,path} from './router';
import DocumentsPage from './pages/DocumentsPage.vue';
import ReviewPage from './pages/ReviewPage.vue';
import RegressionPage from './pages/RegressionPage.vue';
import RegressionCasePage from './pages/RegressionCasePage.vue';

const route=computed(()=>{
  const review=path.value.match(/^\/documents\/([0-9a-f-]+)$/i);
  if(review)return {page:'review',id:review[1]};
  const regression=path.value.match(/^\/regression\/([0-9a-f-]+)$/i);
  if(regression)return {page:'case',id:regression[1]};
  return {page:path.value==='/regression'?'regression':'documents',id:''};
});
</script>
<template>
  <main>
    <header class="app-header"><div><small>MAPEAMENTO AUTOMÁTICO</small><h1>{{route.page==='documents'?'Documentos':route.page==='review'?'Revisão do PDF':route.page==='case'?'Mapeamento ideal':'Validação'}}</h1></div>
      <nav><a href="/" :class="{active:route.page==='documents'||route.page==='review'}" @click.prevent="navigate('/')">Documentos</a><a href="/regression" :class="{active:route.page==='regression'||route.page==='case'}" @click.prevent="navigate('/regression')">Validação</a></nav>
    </header>
    <DocumentsPage v-if="route.page==='documents'" />
    <ReviewPage v-else-if="route.page==='review'" :key="route.id" :document-id="route.id" />
    <RegressionPage v-else-if="route.page==='regression'" />
    <RegressionCasePage v-else :key="route.id" :case-id="route.id" />
  </main>
</template>
