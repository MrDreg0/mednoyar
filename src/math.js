export const TAU = Math.PI * 2;
export const clamp = (n, min=0, max=1) => Math.min(max,Math.max(min,n));
export const mix = (a,b,k) => a + (b-a)*k;
export const dist = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export const angle = (a,b) => Math.atan2(b.x-a.x,b.z-a.z);
export const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
export function rng(seed) {
  let n = seed | 0;
  const roll = () => {
    let z = n = (n + 0x6D2B79F5) | 0;
    z = Math.imul(z ^ z>>>15,z|1);
    z ^= z + Math.imul(z ^ z>>>7,z|61);
    return ((z ^ z>>>14) >>> 0) / 4294967296;
  };
  roll.range = (a,b) => mix(a,b,roll());
  roll.int = (a,b) => a + Math.floor(roll()*(b-a+1));
  roll.pick = a => a[Math.floor(roll()*a.length)];
  roll.state = () => n;
  return roll;
}
// An orthographic basis. Input, picking and the camera share the same axes.
export const YAW = 0.71, PITCH = 0.575;
export const RX = Math.cos(YAW), RZ = Math.sin(YAW);
export const DX = -RZ, DZ = RX, TILT = Math.sin(PITCH), UP = Math.cos(PITCH);
export const screenVector = (u,v) => ({x:RX*u+DX*v,z:RZ*u+DZ*v});
export const polar = (a,d=1) => ({x:Math.sin(a)*d,z:Math.cos(a)*d});
export const shift = (p,a,d) => ({x:p.x+d*Math.sin(a),z:p.z+d*Math.cos(a)});
export function unit(x,z) {
  const m=Math.hypot(x,z)||1;
  return {x:x/m,z:z/m};
}
