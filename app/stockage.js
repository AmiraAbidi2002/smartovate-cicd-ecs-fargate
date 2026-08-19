// stockage.js - Lecture/ecriture du fichier de donnees, compatible EFS

const fs = require('fs');
const path = require('path');

// Si un volume EFS est monte (Sprint 3), la variable d'environnement DATA_DIR
// pointera vers /mnt/efs/data. En local (ta VM), on utilise le dossier courant.
const DATA_DIR = process.env.DATA_DIR || __dirname;
const DATA_FILE = path.join(DATA_DIR, 'data.json');
const DATA_FILE_TMP = path.join(DATA_DIR, 'data.json.tmp');

function initialiser() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify({ publications: [] }, null, 2));
  }
}

function lireDonnees() {
  initialiser();
  const contenu = fs.readFileSync(DATA_FILE, 'utf8');
  if (!contenu || !contenu.trim()) {
    // Fichier vide (ex: interruption pendant une ecriture precedente) :
    // on repart d'une base saine au lieu de planter.
    const donneesInitiales = { publications: [] };
    ecrireDonnees(donneesInitiales);
    return donneesInitiales;
  }
  try {
    return JSON.parse(contenu);
  } catch (e) {
    // Fichier corrompu (JSON invalide) : meme logique de reparation.
    const donneesInitiales = { publications: [] };
    ecrireDonnees(donneesInitiales);
    return donneesInitiales;
  }
}

/**
 * Ecriture atomique : on ecrit dans un fichier temporaire puis on le renomme.
 * Ca evite un fichier data.json corrompu si le processus est interrompu en
 * pleine ecriture (utile car 2 taches ECS peuvent lire/ecrire en parallele
 * sur le meme volume EFS).
 */
function ecrireDonnees(donnees) {
  initialiser();
  fs.writeFileSync(DATA_FILE_TMP, JSON.stringify(donnees, null, 2));
  fs.renameSync(DATA_FILE_TMP, DATA_FILE);
}

module.exports = { lireDonnees, ecrireDonnees, DATA_FILE, DATA_DIR };
