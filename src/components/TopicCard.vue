<script setup lang="ts">
import {ref} from 'vue';
import type {ReviewCategory,Topic} from '../types';
const props=defineProps<{topic:Topic;categories:ReviewCategory[];saving:boolean}>();
const emit=defineEmits<{select:[number];correct:[];incorrect:[string,string];remove:[]}>();
const open=ref(false),category=ref(''),note=ref('');
function edit(){open.value=true;category.value=props.topic.error_category??'';note.value=props.topic.error_note??''}
function save(){if(!category.value||category.value==='other'&&!note.value.trim())return;emit('incorrect',category.value,note.value.trim());open.value=false}
</script>
<template>
  <article :class="{excluded:topic.excluded}" @click="emit('select',topic.start_page)">
    <div class="topic-header"><strong>{{topic.full_name}}</strong><span class="review-badge" :class="topic.source==='manual'&&topic.review_status==='incorrect'&&!topic.parser_missed?'corrected':topic.review_status">{{topic.review_status==='correct'?'Certo':topic.parser_missed?'Não reconhecido':topic.source==='manual'&&topic.review_status==='incorrect'?'Correção manual':topic.review_status==='incorrect'?'Errado':'Não avaliado'}}</span></div>
    <p>{{topic.type==='subsubtopic'?'Sub-subtópico':topic.type==='subtopic'?'Subtópico':'Tópico'}} · {{topic.start_page}}–{{topic.display_end_page??topic.end_page}} <span v-if="topic.display_end_page!==undefined&&topic.display_end_page!==topic.end_page">· parser: {{topic.start_page}}–{{topic.end_page}}</span> · confiança {{Math.round(topic.confidence*100)}}% · {{topic.source==='manual'?'manual':'automático'}} <span v-if="topic.excluded" class="excluded-label">· Excluído do mapeamento</span> <span v-if="topic.parser_missed" class="missed-label">· Não reconhecido pelo parser</span></p>
    <p v-if="topic.length_alert" class="length-alert">⚠ Trecho acima de 10 páginas. Verifique se há uma divisão de conteúdo no PDF.</p>
    <small v-for="warning in topic.warnings" :key="warning">{{warning}}</small>
    <p v-if="topic.error_note" class="error-note">{{topic.review_status==='incorrect'?'Erro':'Erro registrado anteriormente'}}: <strong>{{categories.find(item=>item.code===topic.error_category)?.label??'Outro erro'}}</strong> — {{topic.error_note}}</p>
    <div class="review-actions"><button class="correct" :class="{selected:topic.review_status==='correct'}" :disabled="saving" @click.stop="emit('correct')">Certo</button><button class="incorrect" :class="{selected:topic.review_status==='incorrect'}" :disabled="saving" @click.stop="edit">Errado</button><button v-if="topic.type==='subsubtopic'&&topic.source==='manual'" class="danger" :disabled="saving" @click.stop="emit('remove')">Remover sub-subtópico</button></div>
    <div v-if="open" class="error-editor" @click.stop><label>Categoria do erro</label><select v-model="category"><option value="" disabled>Selecione</option><option v-for="item in categories" :key="item.code" :value="item.code">{{item.label}}</option></select><label>Detalhes {{category==='other'?'(obrigatórios)':'(opcionais)'}}</label><textarea v-model="note" maxlength="5000" rows="4" :placeholder="categories.find(item=>item.code===category)?.message||'Descreva o erro não catalogado'"></textarea><div><button :disabled="saving||!category||(category==='other'&&!note.trim())" @click="save">Salvar erro</button><button @click="open=false">Cancelar</button></div></div>
  </article>
</template>
