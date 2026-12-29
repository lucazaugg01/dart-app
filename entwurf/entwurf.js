// Nur für den Entwurf: Beispielzahlen und Umschalten der Bildschirme.
// Hier wird noch nichts gerechnet. Diese Datei wird später ersetzt.
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

const spieler = [
  { name: 'Anna', rest: 121, letzte: 95, avg: '76.0' },
  { name: 'Beat', rest: 164, letzte: 60, avg: '67.4' },
  { name: 'Carla', rest: 241, letzte: 45, avg: '52.0' },
  { name: 'Dario', rest: 301, letzte: 26, avg: '40.0' },
  { name: 'Elena', rest: 186, letzte: 100, avg: '63.0' },
  { name: 'Fabio', rest: 342, letzte: 41, avg: '31.8' },
];

// Beispiel-Legs: die ersten zwei Spieler haben je eines gewonnen
const legs = (i) => `<i class="legs" aria-label="Legs ${i < 2 ? 1 : 0}">${i < 2 ? 1 : 0}</i>`;

function zeigeX01(anzahl, finish) {
  const liste = finish
    ? [{ name: 'Anna', rest: 40, letzte: 81, avg: '76.8' }, { name: 'Beat', rest: 104, letzte: 60, avg: '66.2' }]
    : spieler.slice(0, anzahl);
  const [a, ...rest] = liste;
  $('#d-name').textContent = a.name;
  $('#d-rest').textContent = a.rest;
  $('#d-auf').textContent = finish ? 7 : 6;
  $('#d-letzte').textContent = a.letzte;
  $('#d-avg').textContent = a.avg;
  $('#d-check').innerHTML = (finish ? 'D20' : 'T20 T11 D14').split(' ').map((d) => `<b>${d}</b>`).join('');
  $('#summe').textContent = finish ? '40' : '0';
  $('#andere').innerHTML = rest
    .map((s, i) => `<div><span>${s.name}${legs(i + 1)}</span><b>${s.rest}</b><small>Ø ${s.avg}</small></div>`).join('');
  $('#finish').hidden = !finish;
}

const zeichen = [
  ['', 'kein Treffer'],
  ['<path d="M5 19 19 5"/>', '1 Treffer'],
  ['<path d="M5 19 19 5M5 5l14 14"/>', '2 Treffer'],
  ['<circle cx="12" cy="12" r="10"/><path d="M6 18 18 6M6 6l12 12"/>', 'geschlossen'],
];
function zeigeCricket(anzahl) {
  const punkte = [40, 19, 0, 0, 0, 0];
  const felder = {
    20: [3, 1, 0, 2, 0, 1], 19: [1, 3, 2, 0, 1, 0], 18: [3, 3, 3, 3, 3, 3],
    17: [2, 0, 1, 0, 3, 0], 16: [0, 2, 0, 1, 0, 0], 15: [0, 0, 0, 0, 1, 2], Bull: [1, 0, 0, 0, 0, 0],
  };
  const kopf = spieler.slice(0, anzahl)
    .map((s, i) => `<th scope="col" class="${i ? '' : 'aktiv'}">${s.name}<b>${punkte[i]}</b>${legs(i)}</th>`).join('');
  const zeilen = ['20', '19', '18', '17', '16', '15', 'Bull'].map((f) => {
    const t = felder[f].slice(0, anzahl);
    return `<tr class="${t.every((n) => n === 3) ? 'zu' : ''}"><th scope="row">${f}</th>` + t.map((n, i) =>
      `<td class="${i ? '' : 'aktiv'}"><svg viewBox="0 0 24 24" role="img" aria-label="${zeichen[n][1]}">${zeichen[n][0]}</svg></td>`).join('') + '</tr>';
  }).join('');
  $('#tafel').innerHTML = `<thead><tr><td class="leglabel">Legs</td>${kopf}</tr></thead><tbody>${zeilen}</tbody>`;
}

function zeige(ziel) {
  const [name, zahl] = ziel.split('-');
  const schirm = name === 'finish' ? 'x01' : name;
  $$('.schirm').forEach((s) => { s.hidden = s.id !== `s-${schirm}`; });
  if (schirm === 'x01') zeigeX01(Number(zahl) || 2, name === 'finish');
  if (schirm === 'cricket') zeigeCricket(Number(zahl) || 2);
  $('#wahl').value = ziel;
}

// Startbildschirm
let namen = ['Anna', 'Beat'];
function zeigeNamen() {
  $('#spielerliste').innerHTML = namen.map((_, i) =>
    `<li><span>${i + 1}</span><input aria-label="Name von Spieler ${i + 1}" placeholder="Name" maxlength="12"><button aria-label="Spieler ${i + 1} entfernen"><svg class="icon" aria-hidden="true"><use href="#i-x"/></svg></button></li>`).join('');
  $$('#spielerliste input').forEach((f, i) => {
    f.value = namen[i];
    f.oninput = () => { namen[i] = f.value; };
  });
  $$('#spielerliste button').forEach((b, i) => {
    b.disabled = namen.length === 1;
    b.onclick = () => { namen.splice(i, 1); zeigeNamen(); };
  });
  $('#hinzu').hidden = namen.length >= 6;
  const frei = namen.length < 6 ? spieler.map((s) => s.name).filter((n) => !namen.includes(n)) : [];
  $('#bekannt').innerHTML = frei.map((n) => `<button>${n}</button>`).join('');
  $$('#bekannt button').forEach((b) => { b.onclick = () => { namen.push(b.textContent); zeigeNamen(); }; });
}
$('#hinzu').onclick = () => { namen.push(''); zeigeNamen(); [...$$('#spielerliste input')].at(-1).focus(); };

$$('.wahl button').forEach((b) => {
  b.onclick = () => {
    [...b.parentElement.children].forEach((x) => x.setAttribute('aria-pressed', x === b));
    if (b.parentElement.id === 'spielwahl') $('#outzeile').hidden = b.textContent === 'Cricket';
  };
});
$$('.zaehler').forEach((z) => {
  const [minus, wert, plus] = z.children;
  minus.onclick = () => { wert.textContent = Math.max(1, +wert.textContent - 1); };
  plus.onclick = () => { wert.textContent = Math.min(9, +wert.textContent + 1); };
});
$('#los').onclick = () => zeige($('#outzeile').hidden ? 'cricket' : 'x01');

// Zahlentasten: nur die Anzeige, ohne Spielregeln
$$('#tasten button').forEach((b) => {
  b.onclick = () => {
    const t = b.dataset.t || b.textContent, s = $('#summe');
    if (t === 'Miss') s.textContent = '0';
    else if (t === 'del') s.textContent = s.textContent.slice(0, -1) || '0';
    else if (+(s.textContent + t) <= 180) s.textContent = String(+(s.textContent + t));
  };
});
$('#ok').onclick = () => zeige('finish');

$$('[data-zu]').forEach((b) => { b.onclick = () => zeige(b.dataset.zu); });
$('#wahl').onchange = (e) => zeige(e.target.value);
zeigeNamen();
zeige('start');

// Farbvariante umschalten
$('#farbe').onchange = (e) => { document.documentElement.dataset.farbe = e.target.value; };

// Dartscheibe für die Siegeranzeige zeichnen, das Bull ist hervorgehoben
(() => {
  const punkt = (r, grad) => {
    const w = (grad - 90) * Math.PI / 180;
    return `${(r * Math.cos(w)).toFixed(2)} ${(r * Math.sin(w)).toFixed(2)}`;
  };
  const feld = (innen, aussen, n, klasse) => {
    const a = n * 18 - 9, b = a + 18;
    return `<path class="${klasse}" d="M${punkt(aussen, a)}A${aussen} ${aussen} 0 0 1 ${punkt(aussen, b)}L${punkt(innen, b)}A${innen} ${innen} 0 0 0 ${punkt(innen, a)}Z"/>`;
  };
  let bild = '';
  for (let n = 0; n < 20; n++) {
    const farbe = n % 2 ? 'hell' : 'dunkel';
    bild += feld(88, 98, n, 'ring') + feld(58, 88, n, farbe) + feld(49, 58, n, 'ring') + feld(13, 49, n, farbe);
  }
  $('#scheibe').innerHTML = `${bild}<circle class="ring" r="13"/><circle class="treffer" r="6"/>`;
})();
