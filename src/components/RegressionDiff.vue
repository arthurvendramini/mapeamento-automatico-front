<script setup lang="ts">
import type {Comparison} from '../types';
defineProps<{result:Comparison}>();
</script>
<template>
  <section class="regression-diff"><h3>{{result.passed?'Mapeamento validado':'Diferenças encontradas'}}</h3><p>{{result.expected.length}} item(ns) na referência · {{result.actual.length}} no resultado automático<span v-if="result.recognizedForReview?.length"> · {{result.recognizedForReview.length}} identificado(s) e pendente(s) de revisão após questões</span></p>
    <details v-if="result.recognizedForReview?.length"><summary>Ver títulos reconhecidos para revisão</summary><ul><li v-for="(match,index) in result.recognizedForReview" :key="index">{{match.expected.name}} · página {{match.detected.startPage}} · intervalo ideal {{match.expected.startPage}}–{{match.expected.endPage}}</li></ul></details>
    <ol v-if="result.differences.length"><li v-for="(difference,index) in result.differences" :key="index" :class="difference.kind"><strong>{{difference.kind==='missing'?'Faltando':difference.kind==='extra'?'Extra':'Páginas diferentes'}}</strong> · {{difference.expected?.name??difference.actual?.name}}<span v-if="difference.expected"> · ideal: {{difference.expected.startPage}}–{{difference.expected.endPage}}</span><span v-if="difference.actual"> · automático: {{difference.actual.startPage}}–{{difference.actual.endPage}}</span></li></ol>
  </section>
</template>
