// Original, stylised vehicle geometry. Coordinates are game units, not factory CAD.
export const VEHICLES={
 s13:{length:4.48,width:1.75,axles:[-1.30,1.23],wheel:.335,tire:.205,spokes:6,hood: .84,deck:.90,roof:1.31,roofWidth:.68,cabin:[-1.37,-.78,.10,.76],ends:[.87,.91],style:'silvia',wing:'lip',exhaust:1},
 e46:{length:4.55,width:1.82,axles:[-1.36,1.36],wheel:.355,tire:.245,spokes:10,hood:.91,deck:.99,roof:1.40,roofWidth:.69,cabin:[-1.55,-.77,.16,.91],ends:[.88,.83],style:'e46',wing:'lip',exhaust:4},
 r34:{length:4.60,width:1.86,axles:[-1.33,1.33],wheel:.355,tire:.25,spokes:6,hood:.94,deck:1.04,roof:1.39,roofWidth:.73,cabin:[-1.45,-.84,.22,.94],ends:[.94,.93],style:'r34',wing:'high',exhaust:1},
 a80:{length:4.52,width:1.86,axles:[-1.27,1.28],wheel:.35,tire:.255,spokes:5,hood:.80,deck:.95,roof:1.29,roofWidth:.64,cabin:[-1.62,-.69,.06,.86],ends:[.79,.73],style:'supra',wing:'arch',exhaust:1},
 generic:{length:4.40,width:1.83,axles:[-1.30,1.29],wheel:.34,tire:.22,spokes:5,hood:.88,deck:.92,roof:1.34,roofWidth:.68,cabin:[-1.40,-.68,.17,.85],ends:[.83,.82],style:'generic',wing:'lip',exhaust:2}
};
export const HERO_IDS=Object.keys(VEHICLES).filter(id=>id!=='generic');
