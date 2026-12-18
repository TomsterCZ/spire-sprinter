// The three climbers: how each one moves, and the words on their card.
(function (root) {
  'use strict';
  const CHARACTERS = {
    pip: {
      name: 'PIP', title: 'the lamplighter', land: 'The Moonlit Kingdom', song: 'march',
      blurb: 'Steady and true', stats: { jump: 3, speed: 3, air: 3 },
      params: {},
    },
    lyra: {
      name: 'LYRA', title: 'the harp maiden', land: 'The Sky Gardens', song: 'harp',
      blurb: 'High and floating', stats: { jump: 5, speed: 2, air: 4 },
      params: { gravity: 1180, jumpSpeed: 500, speedBonus: 1.3, doubleJump: 540, apexHang: 0.55, maxFall: 680,
        runSpeed: 410, burstAccel: 1300, runAccel: 520, friction: 1200, airAccel: 1000, airTurn: 1400 },
    },
    nutmeg: {
      name: 'NUTMEG', title: 'the squirrel', land: 'The Amber Woods', song: 'jingle',
      blurb: 'Quick and twitchy', stats: { jump: 2, speed: 5, air: 5 },
      params: { gravity: 1900, jumpSpeed: 550, speedBonus: 1.45, doubleJump: 560, apexHang: 0.9, maxFall: 1150,
        runSpeed: 540, burstAccel: 2800, burstSpeed: 300, runAccel: 900, turnAccel: 3600, friction: 2000, airAccel: 1600, airTurn: 3000 },
    },
  };
  if (typeof module !== 'undefined') module.exports = CHARACTERS;
  else root.CHARACTERS = CHARACTERS;
})(this);
