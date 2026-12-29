// PES frigate. Each value is tagged: GIVEN (project brief), MODEL (measured from the supplied mesh), EST (estimate, not manufacturer data).
window.VESSEL={id:'pes-frigate',
 length:107.11,            // GIVEN, treated as overall length
 beam:14.2,                // GIVEN. Mesh hull measures 13.97
 displacement:2800,        // GIVEN, tonnes, full load (approx.)
 mass:2.8e6,               // kg, equals full-load displacement
 navDraft:5.15,           // MODEL, sonar dome: used for under-keel clearance
 draft:3.92,               // MODEL, keel below y=0; excludes sonar dome and propellers
 waterlineBeam:12.8,       // MODEL
 centerOfBuoyancy:{x:-4.57,y:-1.44},  // MODEL, m from midships (+ forward) and waterline
 centerOfGravity:{x:-4.57,y:2.1},     // EST: KG 6.0 m; x set to buoyancy for level trim
 metacentricHeight:1.4,    // EST (BM 4.9 from mesh waterplane)
 inertia:{roll:9.0e7,pitch:2.0e9,yaw:2.0e9}, // EST kg m2: radii 0.40 beam, 0.25 length
 hull:{meshVolume:2483,blockCoefficient:0.46},  // MODEL, m3 below waterline
 propulsion:{shafts:2,engines:null,maxKnots:28}, // shafts MODEL; engines unverified; speed is a game placeholder
 rudder:{count:2,maxDeg:35,rateDegPerS:null},    // EST / game value; rate not modelled
 visual:{scale:107.11/107.5,offset:{x:-53.75,y:0,z:0},bowAxis:'+X'},
 // Collision and buoyancy hull: [x from midships, deck half-beam, waterline half-beam, keel y]
 stations:[[-53.6,6.35,0,4.73],[-42.8,6.94,6.12,-1.41],[-32.1,6.98,6.24,-2.59],[-21.4,6.98,6.33,-3.47],[-10.7,6.98,6.41,-3.9],[0,6.98,6.33,-3.92],[10.7,6.98,6.37,-3.92],[21.4,6.91,5.44,-3.92],[32.1,6.36,3.31,-3.92],[42.8,4.55,1.2,-3.7],[53.6,.04,0,6.1]]};
// Class-specific handling. All values are calibration ESTIMATES, not operating limits of any real ship.
VESSEL.physics={maxMs:14.4,turnRadius:180,turnGrowth:.5,turnLoss:4,rudRate:4,rudArea:9.5,dragLow:1e4,GM:1.4,freeboard:5.2,draftEff:2.2,rollDamp:.12,pitchDamp:.55,heaveDamp:.45,bowTake:.35,propDepth:3.4};
// GIVEN (project brief) for waves from ahead, at the middle of each sea state: 0-3 28 kn, 4 26, 5 24, 6 18, 7 12, 8 and 9 8. [significant wave height m, knots]
VESSEL.speedEnvelope=[[0,28],[1.25,28],[1.9,26],[3.25,24],[5,18],[7.5,12],[11.5,8],[15.2,8]];
// WIND AND DRIFT. side, front: silhouette above the waterline, m2; sideX, sideH: its centre, m forward of midships and above the water. All MODEL (test-harness/area.js).
// beam, bow, stern, delta: published coefficients for the type "Destroyer" (Blendermann 1994, as listed in Fossen's MSS toolbox).
// gradient: the wind is given for 10 m height and is weaker at the height of the hull, (5.97/10)^0.22. crossflow: Hoerner's curve at beam / (2 x draft) = 1.63.
VESSEL.wind={side:1031,front:216,sideX:.27,sideH:5.97,beam:.85,bow:.60,stern:.65,delta:.65,gradient:.89,crossflow:.69};
// MODEL: underwater side in 20 strips [m forward of midships, mean depth m]
VESSEL.underwater=[[-50.9,1.49],[-45.5,2.15],[-40.2,2.88],[-34.8,3.96],[-29.5,3.98],[-24.1,3.98],[-18.7,3.98],[-13.4,3.94],[-8,3.98],[-2.7,3.98],[2.7,3.98],[8,3.98],[13.4,3.98],[18.7,3.98],[24.1,4.78],[29.5,3.98],[34.8,3.98],[40.2,3.96],[45.5,1.79],[50.9,0]];
