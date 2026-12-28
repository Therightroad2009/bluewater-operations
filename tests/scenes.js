// The fixed scenes. set runs in the page: weather, sea state, hour, speed in knots, order (0 to 6), then the camera. run: seconds of simulation before the picture.
module.exports={
 'midday-side':{run:8,set:()=>{setting('few',4,11.5,12,2);aim(20,10,-95,5,8,0)}},
 'bow-full-speed':{run:14,set:()=>{setting('broken',4,15.2,27,6);aim(95,14,-26,30,6,0)}},
 'wake-from-above':{run:14,set:()=>{setting('few',4,13,27,6);aim(-20,95,.1,-20.5,0,0)}},
 'foredeck-close':{run:4,set:()=>{setting('scattered',4,15.2,12,2);aim(52,11,8,36,5,0)}},
 'bridge-inside':{run:4,set:()=>{setting('scattered',4,10,12,2);aim(48,20,-20,14,13,0)}},
 'sunset':{run:8,set:()=>{setting('broken',4,17.6,18,4);aim(-95,16,30,-40,6,0)}},
 'storm':{run:8,set:()=>{setting('storm',7,14,15,3);aim(72,38,58,4,8,0)}},
 'night':{run:4,set:()=>{setting('scattered',3,21,12,2);aim(20,14,-95,5,8,0)}},
 'under-water':{run:8,set:()=>{setting('few',4,11.5,14,3);aim(-85,-9,22,-35,-2,0)}},
 'half-under':{run:8,set:()=>{setting('few',4,11.5,12,2);aim(46,0,-60,10,6,0,true)}},
 'san-andres':{run:3,tile:'sa',set:()=>{setting('few',4,10,12,2);FREE.update=()=>{};FREE.goto(-8174,60,3920,.9,-.12)}}
};
