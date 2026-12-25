/* A one-week toy roster made of lights. Made-up people and shifts; it only shows how an edit rate is counted. */
(() => {
  const $ = s => document.querySelector(s), { zh, track } = Liz;
  const PEOPLE = [['小美', 'Mia'], ['阿哲', 'Jay'], ['雅婷', 'Tina'], ['志明', 'Ming'], ['佩君', 'Amy']];
  const DAYS = [['一', 'Mon'], ['二', 'Tue'], ['三', 'Wed'], ['四', 'Thu'], ['五', 'Fri'], ['六', 'Sat'], ['日', 'Sun']];
  const NAME = { E: ['早', 'AM'], L: ['晚', 'PM'], O: ['休', 'off'] }, FULL = { E: ['早班', 'morning shift'], L: ['晚班', 'evening shift'], O: ['休假', 'day off'] };
  // the AI's draft: every day has both shifts, nobody goes from an evening straight into a morning
  const DRAFT = ['EEOEOEE', 'LOLLLLO', 'OLLOEEL', 'EEEOELO', 'LLOLLOE'].map(r => [...r]);
  // [person, day, new shift]
  const FIX = { rule: [[3, 5, 'E']], taste: [[2, 1, 'E'], [2, 2, 'E']], human: [[1, 3, 'O'], [1, 1, 'L']] };
  let now; const MET = { rule: n => n.filter(v => v[5] === 'E').length > 2, taste: n => n[2].filter(x => x === 'E').length > n[2].filter(x => x === 'L').length, human: n => n[1][3] === 'O' }, held = f => MET[f](now); // the board decides whether a wish is met
  const i = () => zh() ? 0 : 1, changed = (p, d) => now[p][d] !== DRAFT[p][d];
  const draw = () => {
    const k = i();
    $('#roster').innerHTML = `<thead><tr><td></td>${DAYS.map(d => `<th scope="col">${d[k]}</th>`).join('')}</tr></thead><tbody>` + PEOPLE.map((n, p) =>
      `<tr><th scope="row">${n[k]}</th>${DAYS.map((d, x) => `<td><button type="button" class="${now[p][x]}${changed(p, x) ? ' edit' : ''}" data-p="${p}" data-d="${x}" aria-label="${n[k]} ${d[k]} ${FULL[now[p][x]][k]}">${NAME[now[p][x]][k]}</button></td>`).join('')}</tr>`).join('') + '</tbody>';
    let n = 0; now.forEach((r, p) => r.forEach((v, d) => n += changed(p, d)));
    $('#rate').innerHTML = `${Math.round(n / 35 * 100)}<small>%</small>`;
    $('#count').textContent = zh() ? `35 格改了 ${n} 格` : `${n} of 35 cells edited`;
    document.querySelectorAll('[data-fix]').forEach(b => b.setAttribute('aria-pressed', held(b.dataset.fix)));
  };
  const reset = () => { now = DRAFT.map(r => [...r]); draw() };
  document.querySelectorAll('[data-fix]').forEach(b => b.addEventListener('click', () => { const f = b.dataset.fix, on = held(f);
    FIX[f].forEach(([p, d, v]) => now[p][d] = on ? DRAFT[p][d] : v); draw(); track('roster_fix', { fix: f, on: !on }) }));
  $('#roster').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const { p, d } = b.dataset;
    now[p][d] = { E: 'L', L: 'O', O: 'E' }[now[p][d]]; draw(); $(`#roster [data-p="${p}"][data-d="${d}"]`).focus() });
  $('#again').addEventListener('click', reset);
  document.addEventListener('langchange', draw); reset();
})();
