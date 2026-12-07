export type Topic = { id:string; title:string; full_name:string; type:'topic'|'subtopic'|'subsubtopic'; parent_id:string|null; start_page:number; end_page:number; display_end_page:number; length_alert:boolean; confidence:number; needs_review:boolean; reviewed:boolean; source:string; warnings:string[]; review_status:'pending'|'correct'|'incorrect'; error_category:string|null; error_note:string|null; excluded:boolean; parser_missed:boolean };
export type ReviewCategory = { code:string; label:string; message:string };
export type Processing = { id:string; status:string; topic_count:number; subtopic_count:number; error_message:string|null };
export type Document = { id:string; original_name:string; page_count:number|null; sha256:string; processing:Processing|null; review:{total:number;reviewed:number;correct:number}|null; length_alert_count:number };
export type ReferenceTopic = { name:string; type:'topic'|'subtopic'; startPage:number; endPage:number };
export type Difference = { kind:'missing'|'extra'|'changed'; expectedIndex?:number; actualIndex?:number; expected?:ReferenceTopic; actual?:ReferenceTopic };
export type Comparison = { passed:boolean; expected:ReferenceTopic[]; actual:ReferenceTopic[]; differences:Difference[] };
export type RegressionCase = { id:string; document_id:string; document:Document; reference:ReferenceTopic[]|null; reference_revision:number; check_status:'never'|'queued'|'running'|'passed'|'failed'|'error'; checked_at:string|null; last_result:Comparison|null; last_error:string|null };
