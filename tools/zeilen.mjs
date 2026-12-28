// Alle gesprochenen Zeilen einer Mission als JSON [[Rolle, Text, Regie]]. Aufruf: node tools/zeilen.mjs wiegen
import { MISSIONS, TALK, STREET, NEBENBEI } from '../js/missions.js'; import { CLIENTS } from '../js/data.js';
const id = process.argv[2]; if (id) {
  const M = MISSIONS[id], C = CLIENTS[M.client], F = { ...TALK[M.client], ...M.talk }, S = { ...STREET, ...M.street }, L = [], add = (r, t, d = '') => [t].flat().forEach(q => L.push([r, q, d])), K = C.short;
  const regie = { panic: '[shouting, startled]', hurt: '[in pain]', done: '[relaxed, happy]', thanks: '[impressed]', start: '[cocky]', obey: '[annoyed]', leg: '[proud, excited]' }; for (const k in C.lines) add(K, C.lines[k], regie[k]);
  for (const k in F.call) add('fan', F.call[k], '[calling out excitedly]'); for (const k in F.talk) add('fan', F.talk[k], '[excited]'); for (const k in F.bye) add('fan', F.bye[k], '[happy]');
  for (const k in F.vip) add(k === 'refuse' ? 'Du' : K, F.vip[k], k === 'refuse' ? '[friendly but firm]' : k === 'cut' ? '[apologetic]' : '[cocky]');
  add('fan', F.civ); add('Rivale', F.jeer, '[mocking, shouting]'); add('Rivale', F.back, '[mocking]'); add('Rivale', F.calmed, '[grumbling]'); add(K, F.bark, '[angry]'); add('Du', F.calm, '[calm]'); add(K, F.pull, '[annoyed]'); add(K, F.deny, '[annoyed]');
  if (F.weigh) for (const k in F.weigh) { const [w, t] = F.weigh[k]; add({ 'Novak-Fan': 'Rivale' }[w] || w, t, { hello: '[announcing loudly to a crowd]', kilo: '[announcing loudly to a crowd]', boo: '[shouting, mocking]', boast: '[shouting, cocky]' }[k]); }
  add(K, F.fist || [], '[in pain]'); add(K, F.msg, '[uneasy]'); add(K, F.given); add('leute', F.gift, '[excited]'); add('Mann', F.att || [], '[threatening]'); add(K, 'Hast du das auch gehört?', '[whispering]');
  add('leute', S.runner, '[out of breath, shouting]'); add('leute', S.way, '[friendly]'); add('Gruppe', S.group, '[laughing, shouting]'); add('Fahrer', S.van, '[calling out]'); add('Fahrer', S.vanfree); for (const k in S.answer) add('leute', S.answer[k], k === 'runner' ? '[out of breath]' : ''); add('leute', ['Und … äh … wie weit ist das genau?', 'Alles gut.'], '[hesitant]'); add('Du', Object.values(S.ask), '[calm, firm]'); add('Du', 'Kann ich helfen? Dann einen schönen Tag noch.', '[calm, firm]'); add('neben', NEBENBEI, '[casual conversation]');
  console.log(JSON.stringify(L));
}
