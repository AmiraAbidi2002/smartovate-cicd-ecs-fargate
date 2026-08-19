// test.js - Tests unitaires de Rassed (module natif "assert", zero dependance)
// Execution : node test.js  (utilise par buildspec.yml via "npm test")

const assert = require('assert');
const lib = require('./lib');

let nombreTests = 0;
let nombreEchecs = 0;

function test(nom, fonction) {
  nombreTests += 1;
  try {
    fonction();
    console.log(`  OK  - ${nom}`);
  } catch (erreur) {
    nombreEchecs += 1;
    console.error(`  ECHEC - ${nom}`);
    console.error(`         ${erreur.message}`);
  }
}

console.log('Tests unitaires Rassed');
console.log('=======================');

test('un type de publication valide est reconnu', () => {
  assert.strictEqual(lib.typeEstValide('preavis_coupure'), true);
});

test('un type de publication inconnu est rejete', () => {
  assert.strictEqual(lib.typeEstValide('type_qui_n_existe_pas'), false);
});

test('creerPublication remplit les champs par defaut (destinataires, urgence, statut)', () => {
  const publication = lib.creerPublication({
    type: 'incendie_poteau',
    description: 'Poteau en feu rue de la Republique',
    localisation: 'Tunis, rue de la Republique'
  });
  assert.strictEqual(publication.statut, 'en_attente');
  assert.strictEqual(publication.urgence, 'critique');
  assert.ok(publication.destinataires.includes('steg'));
  assert.ok(publication.destinataires.includes('protection_civile'));
  assert.ok(publication.id, 'un id doit etre genere');
});

test('creerPublication rejette un type invalide', () => {
  assert.throws(() => {
    lib.creerPublication({ type: 'inexistant' });
  });
});

test('urgence medicale notifie bien STEG + SAMU + hopital + Croissant-Rouge', () => {
  const publication = lib.creerPublication({ type: 'urgence_medicale', description: 'Patient sous dialyse' });
  ['steg', 'samu', 'hopital', 'croissant_rouge'].forEach((organisme) => {
    assert.ok(publication.destinataires.includes(organisme), `${organisme} doit etre notifie`);
  });
});

test('une publication sans duree prevue n est jamais en retard', () => {
  const publication = lib.creerPublication({ type: 'entraide_eau', description: 'Citerne disponible' });
  assert.strictEqual(lib.estEnRetard(publication), false);
});

test('une publication depasse sa duree prevue est detectee en retard', () => {
  const ilYA2Heures = new Date(Date.now() - 2 * 60 * 60 * 1000);
  const publication = lib.creerPublication(
    { type: 'preavis_coupure', description: 'Coupure electricite', dureePrevueMinutes: 30 },
    ilYA2Heures
  );
  assert.strictEqual(lib.estEnRetard(publication, new Date()), true);
});

test('une publication dans les delais n est pas en retard', () => {
  const ilYA10Minutes = new Date(Date.now() - 10 * 60 * 1000);
  const publication = lib.creerPublication(
    { type: 'preavis_coupure', description: 'Coupure eau', dureePrevueMinutes: 30 },
    ilYA10Minutes
  );
  assert.strictEqual(lib.estEnRetard(publication, new Date()), false);
});

test('une publication resolue n est jamais consideree en retard', () => {
  const ilYA2Heures = new Date(Date.now() - 2 * 60 * 60 * 1000);
  const publication = lib.creerPublication(
    { type: 'preavis_coupure', description: 'Coupure', dureePrevueMinutes: 30 },
    ilYA2Heures
  );
  publication.statut = 'resolu';
  assert.strictEqual(lib.estEnRetard(publication, new Date()), false);
});

test('la liste des organisations contient les organismes nationaux cles', () => {
  const ids = lib.ORGANISATIONS.map((o) => o.id);
  ['steg', 'sonede', 'protection_civile', 'croissant_rouge', 'samu', 'pompiers'].forEach((id) => {
    assert.ok(ids.includes(id), `${id} doit figurer dans la liste des organisations`);
  });
});

test('un statut valide est reconnu, un statut invalide est rejete', () => {
  assert.strictEqual(lib.statutEstValide('pris_en_charge'), true);
  assert.strictEqual(lib.statutEstValide('statut_invente'), false);
});

console.log('=======================');
console.log(`${nombreTests - nombreEchecs}/${nombreTests} tests reussis`);

if (nombreEchecs > 0) {
  console.error(`${nombreEchecs} test(s) en echec.`);
  process.exit(1);
} else {
  console.log('Tous les tests sont passes avec succes.');
  process.exit(0);
}
