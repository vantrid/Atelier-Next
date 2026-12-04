import type {Account,Input,KnowledgeCitation,KnowledgeDoc,KnowledgeRevision,knowledgeAction,knowledgeInput} from '@atelier/contracts';
import {audit,one,type Tx} from '../db.js';
import {conflict,missing} from '../errors.js';

export function normalizeSearch(text:string) {
  return text.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').replace(/[^a-z0-9]+/g,' ').trim();
}
const fillers=new Set('toi minh muon tim san pham mua cho co con hang khong ve o voi xin mot cai duoc chua thuong nao nhu the gia bao nhieu gi ban em anh chi giup xem ben cua shop'.split(' '));
export function keywords(text:string) {
  return [...new Set(normalizeSearch(text).split(' ').filter(word=>word.length>=2&&!fillers.has(word)))].slice(0,12);
}
const DOC='id,title,kind,audience,revision,active_revision AS "activeRevision",status,updated_at AS "updatedAt"';
export async function documents(db:Tx) {
  return (await db.query<KnowledgeDoc>('SELECT '+DOC+' FROM ai_documents ORDER BY updated_at DESC LIMIT 80')).rows;
}
export async function revisions(db:Tx,id:string) {
  if(!await one(db,'SELECT id FROM ai_documents WHERE id=$1',[id])) throw missing();
  return (await db.query<KnowledgeRevision>(`SELECT document_id AS id,revision,title,kind,audience,content,format,
    created_at AS "createdAt" FROM ai_document_revisions WHERE document_id=$1 ORDER BY revision DESC LIMIT 30`,[id])).rows;
}
export async function saveDocument(db:Tx,actor:Account,input:Input<typeof knowledgeInput>,id:string|undefined,trace:string) {
  const fields=[input.title,input.kind,input.audience];
  const document=id
    ? await one<KnowledgeDoc>(db,`UPDATE ai_documents SET title=$1,kind=$2,audience=$3,revision=revision+1,updated_at=now()
        WHERE id=$4 AND revision=$5 RETURNING `+DOC,[...fields,id,input.version??null])
    : await one<KnowledgeDoc>(db,`INSERT INTO ai_documents(tenant_id,title,kind,audience,created_by)
        VALUES(current_tenant(),$1,$2,$3,$4) RETURNING `+DOC,[...fields,actor.id]);
  if(!document) throw conflict('Tài liệu đã có phiên bản mới.');
  await db.query(`INSERT INTO ai_document_revisions(tenant_id,document_id,revision,title,kind,audience,content,format,created_by)
     VALUES(current_tenant(),$1,$2,$3,$4,$5,$6,$7,$8)`,
  [document.id,document.revision,...fields,input.content,input.format,actor.id]);
  await audit(db,actor.id,document.id,'ai_knowledge.draft_saved',trace);
  return document;
}
export async function changeDocument(db:Tx,actor:Account,id:string,input:Input<typeof knowledgeAction>,trace:string) {
  const doc=await one<KnowledgeDoc>(db,'SELECT '+DOC+' FROM ai_documents WHERE id=$1 FOR UPDATE',[id]);
  if(!doc) throw missing();
  if(doc.revision!==input.version) throw conflict('Tài liệu đã có phiên bản mới.');
  if(input.action==='ARCHIVE') {
    await db.query("UPDATE ai_documents SET status='ARCHIVED',active_revision=NULL,updated_at=now() WHERE id=$1",[id]);
  } else {
    const version=input.action==='REINDEX'?doc.activeRevision??doc.revision:doc.revision;
    const revision=await one<{content:string;title:string}>(db,
      'SELECT content,title FROM ai_document_revisions WHERE document_id=$1 AND revision=$2',[id,version]);
    if(!revision) throw missing();
    const text=revision.content.trim();
    const bodies=text.match(/[\s\S]{1,700}(?:\s|$)|[\s\S]{1,700}/g)??[];
    await db.query('DELETE FROM ai_chunks WHERE document_id=$1 AND revision=$2',[id,version]);
    for(const [position,body] of bodies.entries()) {
      await db.query(`INSERT INTO ai_chunks(tenant_id,document_id,revision,position,body,normalized)
        VALUES(current_tenant(),$1,$2,$3,$4,$5)`,[id,version,position,body.trim(),normalizeSearch(revision.title+' '+body)]);
    }
    if(input.action==='PUBLISH') await db.query("UPDATE ai_documents SET status='ACTIVE',active_revision=$2,updated_at=now() WHERE id=$1",[id,version]);
  }
  await audit(db,actor.id,id,'ai_knowledge.'+input.action.toLowerCase(),trace);
  return one<KnowledgeDoc>(db,'SELECT '+DOC+' FROM ai_documents WHERE id=$1',[id]);
}
export async function removeDocument(db:Tx,actor:Account,id:string,version:number,trace:string) {
  const result=await db.query("DELETE FROM ai_documents WHERE id=$1 AND revision=$2 AND status='ARCHIVED'",[id,version]);
  if(!result.rowCount) throw conflict('Chỉ xóa đúng phiên bản tài liệu đã ngừng sử dụng.');
  await audit(db,actor.id,id,'ai_knowledge.deleted',trace);
  return {deleted:true};
}
export async function retrieve(db:Tx,query:string,role:Account['role']):Promise<KnowledgeCitation[]> {
  const tokens=keywords(query);
  if(!tokens.length) return [];
  const audiences=role==='OWNER'?['OWNER','STAFF','PUBLIC']:role==='STAFF'?['STAFF','PUBLIC']:['PUBLIC'];
  return (await db.query<KnowledgeCitation>(`SELECT c.document_id AS id,v.title,c.revision,c.position,
     left(c.body,420) AS excerpt FROM ai_chunks c
     JOIN ai_documents d ON d.tenant_id=c.tenant_id AND d.id=c.document_id AND d.active_revision=c.revision AND d.status='ACTIVE'
     JOIN ai_document_revisions v ON v.tenant_id=c.tenant_id AND v.document_id=c.document_id AND v.revision=c.revision
     WHERE v.audience=ANY($2::text[]) AND c.search @@ to_tsquery('simple',$1)
     ORDER BY ts_rank(c.search,to_tsquery('simple',$1)) DESC,c.document_id,c.position LIMIT 4`,
  [tokens.join(' | '),audiences])).rows;
}
export async function verifyPublicCitations(db:Tx,citations:KnowledgeCitation[]) {
  if(!citations.length) return [];
  const published=(await db.query<{id:string;revision:number}>(`SELECT d.id,d.active_revision AS revision FROM ai_documents d
    JOIN ai_document_revisions r ON r.tenant_id=d.tenant_id AND r.document_id=d.id AND r.revision=d.active_revision
    WHERE d.id=ANY($1::uuid[]) AND d.status='ACTIVE' AND r.audience='PUBLIC' ORDER BY d.id FOR SHARE OF d`,
  [citations.map(item=>item.id)])).rows;
  return citations.filter(item=>published.some(row=>row.id===item.id&&row.revision===item.revision));
}
