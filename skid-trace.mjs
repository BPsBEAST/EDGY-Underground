// Contact-patch position in the same +Z-forward coordinate convention as the rig.
export function tirePoint(x,z,h,wx,wz){const s=Math.sin(h),c=Math.cos(h);return {x:x+c*wx+s*wz,z:z-s*wx+c*wz}}
