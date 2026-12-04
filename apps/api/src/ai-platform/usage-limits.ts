import type {AgentCode} from '@atelier/contracts';
import {one,type Tx} from '../db.js';

export async function allowanceForDay(db:Tx,agent:AgentCode,next:number) {
  const limits=await one<{shop:number|null;agent:number|null}>(db,"SELECT (SELECT daily_units FROM ai_shop_settings) AS shop,(SELECT daily_units FROM ai_agent_settings WHERE agent=$1) AS agent",[agent]);
  if(limits?.shop==null&&limits?.agent==null) return true;
  const combined=await one<{shop:number;agent:number}>(db,'WITH calls AS ('+
    "SELECT agent,reserved AS units FROM ai_usage_entries WHERE usage_kind='RESERVED' UNION ALL "+
    "SELECT agent,units FROM ai_usage_signals WHERE tenant_id=current_tenant() AND usage_day=(now() AT TIME ZONE 'UTC')::date UNION ALL "+
    "SELECT 'SHOPPING',units FROM ai_usage WHERE created_at>=date_trunc('day',now(),'UTC')) "+
    'SELECT coalesce(sum(units),0)::float8 AS shop,coalesce(sum(units) FILTER(WHERE agent=$1),0)::float8 AS agent FROM calls',[agent]);
  return combined!.shop+next<=(limits?.shop??Infinity)&&combined!.agent+next<=(limits?.agent??Infinity);
}
