// Single-player free-roam activities. All scores are computed from the simulation.
export const ACTIVITIES=[
 {id:'marta-speed',type:'speed',name:'MIDNIGHT SPEED TRAP',city:'Santa Marta',color:'#36e9ff',icon:'V',points:[[-100,0],[-20,0]],radius:9,limit:20,tiers:[70,100,130]},
 {id:'penafiel-speed',type:'speed',name:'CAVALUM SPEED TRAP',city:'Penafiel',color:'#36e9ff',icon:'V',points:[[125,120],[232,120]],radius:9,limit:22,tiers:[85,115,145]},
 {id:'marta-drift',type:'drift',name:'INDUSTRIAL DRIFT ZONE',city:'Santa Marta',color:'#b68aff',icon:'D',points:[[-120,0]],radius:40,limit:25,tiers:[250,600,1000]},
 {id:'comba-drift',type:'drift',name:'SERRA DRIFT ZONE',city:'Santa Comba',color:'#b68aff',icon:'D',points:[[121,-351]],radius:42,limit:25,tiers:[250,600,1000]},
 {id:'marta-trial',type:'trial',name:'HISTORIC TIME ATTACK',city:'Santa Marta',color:'#ff4ca8',icon:'T',points:[[0,-65],[0,-120],[120,-120],[120,0],[0,0]],radius:13,limit:60,tiers:[55,40,28]},
 {id:'comba-trial',type:'trial',name:'SERRA TIME ATTACK',city:'Santa Comba',color:'#ff4ca8',icon:'T',points:[[120,-230],[121,-351],[122,-485],[239,-480],[241,-345],[244,-230]],radius:16,limit:85,tiers:[75,58,43]}
];
export const activityType=a=>a.type==='speed'?'SPEED TRAP':a.type==='drift'?'DRIFT ZONE':'TIME ATTACK';
export function selectActivity(id){const event=ACTIVITIES.find(a=>a.id===id);return event?{event,phase:'approach',elapsed:0,idx:0,score:0,medal:0}:null}
export function activityTarget(run){return run&&!['done','failed'].includes(run.phase)?run.event.points[run.idx]:null}
export function activityMedal(event,score){return event.tiers.reduce((m,t)=>m+Number(event.type==='trial'?score<=t:score>=t),0)}
export function activityReward(medal,previous=0){const level=Math.max(0,Math.min(3,Math.floor(medal))),prior=Math.max(0,Math.min(level,Math.floor(previous)));return {cash:Math.max(0,[0,1000,2200,4000][level]-[0,1000,2200,4000][prior]),rep:Math.max(0,[0,25,55,100][level]-[0,25,55,100][prior])}}
export function tickActivity(run,{x,z,speed,drift=0,dt}){
 if(!run||!['approach','running'].includes(run.phase)||!Number.isFinite(dt)||dt<=0)return run;
 const e=run.event,p=e.points[run.idx],inside=Math.hypot(x-p[0],z-p[1])<=(e.type==='drift'&&run.phase==='approach'?10:e.radius);
 if(run.phase==='approach'){if(inside){run.phase='running';run.elapsed=0;run.idx=e.type==='drift'?0:1}return run}
 run.elapsed+=dt;
 if(e.type==='drift'){
  if(Math.hypot(x-p[0],z-p[1])<=e.radius)run.score+=Math.max(0,drift);
  if(run.elapsed>=e.limit){run.medal=activityMedal(e,run.score);run.phase='done'}
 }else if(run.elapsed>e.limit){run.phase='failed'}
 else if(inside){
  if(e.type==='speed'){run.score=Math.max(0,speed);run.medal=activityMedal(e,run.score);run.phase='done'}
  else if(++run.idx>=e.points.length){run.score=run.elapsed;run.medal=activityMedal(e,run.score);run.phase='done'}
 }
 return run;
}
export function activityScoreText(event,score){return event.type==='speed'?Math.round(score)+' KM/H':event.type==='drift'?Math.floor(score)+' PTS':score.toFixed(2)+' S'}
export function activityGoal(event){return event.type==='speed'?'Cross the second gate at speed':event.type==='drift'?'Score drift points inside the zone':'Reach every checkpoint before time runs out'}
