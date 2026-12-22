// Order of shots. Hard cuts sit just before a line starts; the other changes are drawn over the outgoing shot.
const SHOTS = [[0, sRide], [CUT.town, sTray], [CUT.whatif, sWhatIf], [CUT.stops, sStops], [CUT.fly, sFly], [CUT.air, sAir], [CUT.ocean, sOcean], [CUT.again, sAgain], [CUT.slam, sSlam], [CUT.luck, sNight]];
const BLUR = [[CUT.fly, CUT.fly + .12, 5]];
function draw(c, t) {
  const early = { 1: .3, 5: .24, 6: .3 }, i = SHOTS.reduce((k, s, j) => t >= s[0] + (early[j] || 0) ? j : k, 0), shot = j => k => { k.save(); SHOTS[j][1](k, t); k.restore(); }; shot(i)(c);
  if (i === 0) FX.iris(c, t, CUT.town - .32, 960, 560, shot(1), { dur: .62 }); if (i === 4) FX.lineWipe(c, t, CUT.air - .26, shot(5), { dir: 'right', dur: .5 }); if (i === 5) FX.iris(c, t, CUT.ocean - .32, 960, 560, shot(6), { dur: .62 }); FX.blink(c, t, CUT.luck, { half: .22 });
}
