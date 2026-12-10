// Fixed-step simulation and presentation helpers.
export function frameGate(now,next,interval){
 if(next===null||now-next>interval*3)return now+interval;
 if(now+0.75<next)return null;
 return next+interval;
}
export function mixAngle(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t}
export function mixPose(a,b,t,out){
 for(const k of ['x','y','z','pitch','roll','bodyPitch','bodyRoll','heave'])out[k]=a[k]+(b[k]-a[k])*t;
 out.heading=mixAngle(a.heading,b.heading,t);return out;
}
export function resolutionStep(current,profile,fps,slowWindows){
 if(fps<profile.fps*.8&&slowWindows>=2)return Math.max(profile.minRatio,Math.round((current-.1)*100)/100);
 return current;
}
