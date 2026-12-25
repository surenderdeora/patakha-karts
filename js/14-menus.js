// menus.js: Menu, pause and results screens, tips, and their button actions.
// Classic script (not a module). All files in js/ share one global scope and load in number order.

const BT = (a, l, c, i) =>
  '<div class="btn' +
  (c ? ' ' + c : '') +
  '" role="button" tabindex="0" data-act="' +
  a +
  '">' +
  (i ? '<i class="ti ti-' + i + '" aria-hidden="true"></i>' : '') +
  l +
  '</div>';
function TIPS() {
  const t =
    SET.ctrl === 'btn'
      ? [['steering-wheel', 'Hold Gas to go, Brake to stop or reverse']]
      : SET.ctrl === 'joy'
        ? [['steering-wheel', 'Stick steers, pull down to brake or reverse']]
        : [
            ['steering-wheel', 'Kart drives itself, you just steer'],
            ['hand-stop', 'Hold Brake to stop, keep holding to reverse'],
          ];
  t.push(
    ['diamond', 'Grab gems for weapons, then hit Fire'],
    ['flame', 'Hit Nitro when full. Blue pads give +35'],
  );
  if (!mob) t.push(['keyboard', 'Keys: WASD, Space fire, Shift nitro, P pause']);
  return (
    '<div class="tips">' +
    t
      .map(
        ([i, s]) =>
          '<div><i class="ti ti-' + i + '" aria-hidden="true"></i><span>' + s + '</span></div>',
      )
      .join('') +
    '</div>'
  );
}
function setOv() {
  let h = '';
  if (GS === 'menu') {
    const d = ['Chill', 'Normal', 'Savage'][SET.diff],
      c = { auto: 'Auto drive', btn: 'Buttons', joy: 'Joystick' }[SET.ctrl];
    h =
      '<div class="ttl"><b>Patakha</b> Karts</div>' +
      (HELPON
        ? TIPS()
        : '<div class="sub">Original kart chaos with bots and 9 wild weapons</div>') +
      BT('play', "Let's roll", 'pri xl', 'player-play') +
      '<div class="g2">' +
      BT('edit', 'Build a map', '', 'map') +
      BT('set', 'Settings', '', 'settings') +
      BT('ctl', 'Controls', '', 'device-gamepad-2') +
      BT('help', HELPON ? 'Hide tips' : 'How to play', '', 'help') +
      '</div>' +
      (HELPON
        ? ''
        : '<div class="chips" role="button" tabindex="0" aria-label="Match setup" data-act="quick"><span class="chip">' +
          SET.bots +
          ' ' +
          d.toLowerCase() +
          (SET.bots === 1 ? ' bot' : ' bots') +
          '</span><span class="chip">' +
          SET.time / 60 +
          ' min</span><span class="chip">' +
          c +
          '</span></div>');
  } else if (GS === 'pause')
    h =
      '<div class="ttl">Paused</div><div class="sub">Take a breather, bro</div>' +
      BT('resume', 'Resume', 'pri xl', 'player-play') +
      '<div class="g2">' +
      BT('set', 'Settings', '', 'settings') +
      BT('ctl', 'Controls', '', 'device-gamepad-2') +
      '</div>' +
      BT('quit', 'Quit match', 'qt');
  else if (GS === 'over' && RES)
    h =
      '<div class="ttl" style="font-size:22px">' +
      RES.head +
      '</div><div class="sub">' +
      RES.sub +
      '</div><div class="rk">' +
      RES.rows +
      '</div>' +
      BT('play', 'Run it back', 'pri xl', 'refresh') +
      '<div class="g2">' +
      BT('menu', 'Menu', '', 'home') +
      BT('edit', 'Build a map', '', 'map') +
      '</div>';
  ov.innerHTML = h ? '<div class="card">' + h + '</div>' : '';
}
function act(a) {
  if (a === 'play') start();
  else if (a === 'resume') resume();
  else if (a === 'quit' || a === 'menu') quit();
  else if (a === 'edit') editor();
  else if (a === 'set' || a === 'quick') {
    PREV = GS;
    GS = 'set';
    if (a === 'quick') TAB = 'Game';
    mkSet();
    ui();
  } else if (a === 'ctl') layOpen();
  else if (a === 'help') {
    HELPON = !HELPON;
    setOv();
  }
}
ov.addEventListener('click', (e) => {
  const a = e.target.closest('[data-act]');
  if (!a) return;
  AU.init();
  AU.sfx('click');
  act(a.dataset.act);
});
