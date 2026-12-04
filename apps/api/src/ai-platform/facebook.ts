import {one,type Tx} from '../db.js';
import {conflict} from '../errors.js';

interface FacebookPublisher {
  publish(db:Tx,runId:string,content:string):Promise<{id:string;channel:'FACEBOOK_MOCK'}>;
}
export const facebookPublisher:FacebookPublisher={
  async publish(db,runId,content) {
    await db.query("INSERT INTO ai_mock_publications(tenant_id,run_id,content,channel) VALUES(current_tenant(),$1,$2,'FACEBOOK_MOCK') ON CONFLICT DO NOTHING",
      [runId,content]);
    const row=await one<{id:string;channel:'FACEBOOK_MOCK';content:string}>(db,'SELECT id,channel,content FROM ai_mock_publications WHERE run_id=$1',[runId]);
    if(!row||row.content!==content) throw conflict('Chứng từ mô phỏng khác nội dung đã duyệt.');
    return {id:row.id,channel:row.channel};
  },
};
