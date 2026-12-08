<script setup lang="ts">
import {computed} from 'vue';
import {navigate,path} from './router';
import DocumentsPage from './pages/DocumentsPage.vue';
import SubjectPage from './pages/SubjectPage.vue';
import ReviewPage from './pages/ReviewPage.vue';
import RegressionPage from './pages/RegressionPage.vue';
import RegressionCasePage from './pages/RegressionCasePage.vue';
import ContentPackagesPage from './pages/ContentPackagesPage.vue';

const route=computed(()=>{
  const subject=path.value.match(/^\/subjects\/([0-9a-f-]+)$/i);
  if(subject)return {page:'subject',id:subject[1]};
  const review=path.value.match(/^\/documents\/([0-9a-f-]+)$/i);
  if(review)return {page:'review',id:review[1]};
  const regression=path.value.match(/^\/regression\/([0-9a-f-]+)$/i);
  if(regression)return {page:'case',id:regression[1]};
  return {page:path.value==='/regression'?'regression':path.value==='/content-packages'?'packages':'documents',id:''};
});
</script>
<template>
  <main>
    <header class="app-header"><div><small>MAPEAMENTO AUTOMÁTICO</small><h1>{{route.page==='documents'?'Documentos':route.page==='subject'?'PDFs da matéria':route.page==='review'?'Revisão do PDF':route.page==='case'?'Mapeamento ideal':route.page==='packages'?'Conteúdo para IA':'Validação'}}</h1></div>
      <nav><a href="/" :class="{active:route.page==='documents'||route.page==='subject'||route.page==='review'}" @click.prevent="navigate('/')">Documentos</a><a href="/regression" :class="{active:route.page==='regression'||route.page==='case'}" @click.prevent="navigate('/regression')">Validação</a><a href="/content-packages" :class="{active:route.page==='packages'}" @click.prevent="navigate('/content-packages')">Conteúdo para IA</a></nav>
    </header>
    <DocumentsPage v-if="route.page==='documents'" />
    <SubjectPage v-else-if="route.page==='subject'" :key="route.id" :subject-id="route.id" />
    <ReviewPage v-else-if="route.page==='review'" :key="route.id" :document-id="route.id" />
    <RegressionPage v-else-if="route.page==='regression'" />
    <ContentPackagesPage v-else-if="route.page==='packages'" />
    <RegressionCasePage v-else :key="route.id" :case-id="route.id" />
  </main>
</template>
