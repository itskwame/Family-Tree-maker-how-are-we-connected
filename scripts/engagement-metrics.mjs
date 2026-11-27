// Summarize opt-in daily counters only; never infer actual human retention from test data.
export function summarizeEngagement(rows,today){
 const end=Date.parse(today+'T00:00:00Z'),day=86400000,visits=rows.filter(r=>r.kind==='visit'),first=new Map();
 for(const r of visits){const t=Date.parse(r.day+'T00:00:00Z');first.set(r.user_id,Math.min(first.get(r.user_id)??t,t))}
 const active=days=>new Set(visits.filter(r=>Date.parse(r.day+'T00:00:00Z')>end-days*day&&Date.parse(r.day+'T00:00:00Z')<=end).map(r=>r.user_id)).size;
 const retained=d=>{const eligible=[...first].filter(([,t])=>end-t>=d*day);const returned=eligible.filter(([u,t])=>visits.some(r=>r.user_id===u&&Date.parse(r.day+'T00:00:00Z')===t+d*day)).length;return {eligible:eligible.length,returned,rate:eligible.length?returned/eligible.length:null}};
 const unique=k=>new Set(rows.filter(r=>r.kind===k).map(r=>r.user_id)).size;
 const started=unique('join_started'),completed=unique('join_completed');
 return {observedUsers:first.size,weeklyActiveUsers:active(7),monthlyActiveUsers:active(30),day7:retained(7),day30:retained(30),firstDayActivated:[...first].filter(([u,t])=>rows.some(r=>r.user_id===u&&r.kind==='activated'&&Date.parse(r.day+'T00:00:00Z')===t)).length,meaningfulInteractions:rows.filter(r=>r.kind==='meaningful').reduce((n,r)=>n+r.count,0),connectionExplorations:unique('discovered'),shareHandoffs:unique('share_handoff'),invitationAcceptances:unique('invitation_accepted'),notificationEngagement:unique('notification_opened'),digestEngagement:unique('digest_opened'),onboarding:{started,completed,incomplete:Math.max(0,started-completed),note:'Incomplete is not confirmed abandonment; approvals and email waits must be separated.'}};
}
