// Monthly climate of San Andres and the open sea just east of it. Averages, not a record of any particular day.
// cloud, wet, ts: hourly airport reports, Gustavo Rojas Pinilla (SKSP, WMO 80001), 1996-2024, NOAA Integrated Surface Database.
//   cloud: % of reports with 1-2, 3-4, 5-7 and 8 eighths of cloud (0 eighths is practically never reported). wet, ts: % of reports with rain, with thunder.
// mm, days, heavy: mean rain, days of 1 mm or more and of 20 mm or more, 1991-2020, NOAA GHCN-Daily, station CO000080001 (months with gaps left out).
// u, v: mean wind (kn, blowing towards east and north) and su, sv its spread; hs, tm, dir: height, mean period and direction (from) of the waves.
//   ECMWF ERA5 at 12.5 N 81.5 W, 2005-2024, 100 sampled hours a month. At sea the wind is 2 to 6 kn stronger than at the airport.
// PACIFIC: open sea west of Buenaventura, 3.75 N 78.0 W. All from ECMWF ERA5, 2005-2024, 100 sampled hours a month: wind, waves, and cloud (share of hours with up to 2, 3-4, 5-7 and 8 eighths).
// wet and ts have no usable hourly record there; they are EST from the well-known rainfall of this coast, among the highest on Earth: about three times the rain hours of San Andres, thunder mostly May to November.
(function(root){
const M={
 cloud:[[45,27,19,9],[51,27,16,6],[52,27,15,5],[38,27,24,10],[20,24,32,24],[13,20,33,34],[13,21,35,30],[18,23,34,26],[19,24,33,23],[17,24,35,25],[21,23,31,26],[34,25,24,17]],
 wet:[3,1.7,.9,1.1,4,6.3,4.9,4.8,5.4,7.8,8.9,4.9],ts:[.03,.03,.02,.1,.7,2.7,2,2.6,3.6,2.3,1.4,.2],
 mm:[83,37,26,38,133,167,168,186,220,268,288,137],days:[13.4,8.7,5.1,4.7,10.8,13.8,17,16.8,16.3,18.3,19.2,15.8],heavy:[.9,.3,.3,.3,2,2.2,1.8,2.5,3.4,4.1,3.9,1.4],
 u:[-11.7,-10.8,-10.2,-10.1,-9,-10.6,-12.7,-9.7,-7,-3.9,-6.7,-10.1],v:[-9.1,-8.1,-7.6,-5.7,-3.7,-2.6,-5.1,-3.6,-2,-1.4,-6.8,-8.2],
 su:[4.5,3.4,3.1,3.1,4.3,5.4,4.3,3.9,5.2,7.2,6.1,5],sv:[4.3,4.1,4.2,3.5,4.5,4.5,3.7,4.2,4,6.5,5.6,4.8],
 hs:[1.92,1.72,1.54,1.31,1.25,1.49,1.7,1.28,1.03,1,1.29,1.68],tm:[6.9,6.7,6.5,6.1,6.2,6.6,6.7,6.4,6,5.8,5.9,6.6],dir:[66,67,67,71,72,75,73,72,73,67,54,63]};
const P={cloud:[[4,13,32,51],[4,8,47,41],[11,10,28,51],[2,7,33,58],[2,5,21,72],[1,1,18,80],[1,5,27,67],[1,2,19,78],[1,5,19,75],[1,7,18,74],[1,5,35,59],[1,7,35,57]],
 wet:[13,11,11,15,18,17,15,16,18,19,19,17],ts:[.6,.5,.6,1.5,2.5,2.5,2.2,2.4,2.8,2.6,2,1],
 mm:M.mm,days:M.days,heavy:M.heavy.map(v=>v*1.6),
 u:[5.1,2.9,3.2,3.3,5.3,5.8,6.2,6.6,7.3,7,7.7,6.8],v:[2.6,1.3,1.1,2.3,2.6,2.9,3.8,2.7,2.9,3.8,3.8,4],
 su:[3.6,2.7,3.4,2.9,3.4,3.2,2.9,3,3.2,3.4,3.5,3.7],sv:[4.4,4.2,3.3,3.8,3.6,3.7,3.5,3.5,3.8,3.4,4.4,3.7],
 hs:[.97,.87,.82,.79,.93,.99,1.01,.98,1.04,1.07,1.02,.96],tm:[8.2,8.7,9.3,9.4,8.6,8.3,7.9,7.5,7.6,7.6,7,7.3],dir:[279,286,271,252,244,244,242,244,246,249,251,258]};
// values for any date, blended between the middles of the months, so nothing jumps on the first of a month
const at=(ms,area)=>{const M_=area==='pacific'?P:M;const d=new Date(ms),y=d.getUTCFullYear(),m=d.getUTCMonth(),len=new Date(Date.UTC(y,m+1,0)).getUTCDate(),p=m+(d.getUTCDate()-1+d.getUTCHours()/24)/len-.5,i=Math.floor(p),t=p-i,a=(i+12)%12,b=(i+13)%12,r={month:m};
 for(const k in M_){const m_=M_[k];r[k]=Array.isArray(m_[0])?m_[a].map((q,j)=>q+(m_[b][j]-q)*t):m_[a]+(m_[b]-m_[a])*t}return r};
root.CLIMATE={M,P,at};if(typeof module!=='undefined')module.exports=root.CLIMATE;
})(typeof window!=='undefined'?window:globalThis);
