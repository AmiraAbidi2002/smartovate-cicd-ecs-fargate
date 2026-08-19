// server.js - Serveur Rassed. Aucune dependance npm : uniquement les modules
// natifs de Node.js (http, fs, path, url).

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const lib = require('./lib');
const stockage = require('./stockage');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

function envoyerJSON(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(JSON.stringify(data));
}

function lireCorpsRequete(req) {
  return new Promise((resolve, reject) => {
    let corps = '';
    req.on('data', (chunk) => { corps += chunk; });
    req.on('end', () => {
      try {
        resolve(corps ? JSON.parse(corps) : {});
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

function servirFichierStatique(res, cheminFichier) {
  const extensions = { '.html': 'text/html', '.css': 'text/css', '.js': 'application/javascript' };
  const ext = path.extname(cheminFichier);
  fs.readFile(cheminFichier, (err, contenu) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Fichier non trouve');
      return;
    }
    res.writeHead(200, { 'Content-Type': extensions[ext] || 'text/plain' });
    res.end(contenu);
  });
}

const server = http.createServer(async (req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const chemin = parsedUrl.pathname;

  // Route de sante, utilisee par l'Application Load Balancer (Sprint 3)
  if (chemin === '/health') {
    envoyerJSON(res, 200, { statut: 'OK' });
    return;
  }

  if (chemin === '/api/organisations' && req.method === 'GET') {
    envoyerJSON(res, 200, lib.ORGANISATIONS);
    return;
  }

  if (chemin === '/api/types' && req.method === 'GET') {
    envoyerJSON(res, 200, lib.TYPES_PUBLICATION);
    return;
  }

  if (chemin === '/api/publications' && req.method === 'GET') {
    try {
      const donnees = stockage.lireDonnees();
      let publications = donnees.publications.map((p) => ({
        ...p,
        enRetard: lib.estEnRetard(p)
      }));
      if (parsedUrl.query.type) {
        publications = publications.filter((p) => p.type === parsedUrl.query.type);
      }
      if (parsedUrl.query.statut) {
        publications = publications.filter((p) => p.statut === parsedUrl.query.statut);
      }
      publications.sort((a, b) => new Date(b.dateCreation) - new Date(a.dateCreation));
      envoyerJSON(res, 200, publications);
    } catch (e) {
      envoyerJSON(res, 500, { erreur: 'Erreur de lecture des donnees' });
    }
    return;
  }

  if (chemin === '/api/publications' && req.method === 'POST') {
    try {
      const corps = await lireCorpsRequete(req);
      const nouvellePublication = lib.creerPublication(corps);
      const donnees = stockage.lireDonnees();
      donnees.publications.push(nouvellePublication);
      stockage.ecrireDonnees(donnees);
      envoyerJSON(res, 201, nouvellePublication);
    } catch (e) {
      envoyerJSON(res, 400, { erreur: e.message || 'Requete invalide' });
    }
    return;
  }

  const correspondancePatch = chemin.match(/^\/api\/publications\/([^/]+)$/);
  if (correspondancePatch && req.method === 'PATCH') {
    try {
      const id = correspondancePatch[1];
      const corps = await lireCorpsRequete(req);
      const donnees = stockage.lireDonnees();
      const publication = donnees.publications.find((p) => p.id === id);
      if (!publication) {
        envoyerJSON(res, 404, { erreur: 'Publication non trouvee' });
        return;
      }
      if (corps.statut && lib.statutEstValide(corps.statut)) {
        publication.statut = corps.statut;
      }
      stockage.ecrireDonnees(donnees);
      envoyerJSON(res, 200, publication);
    } catch (e) {
      envoyerJSON(res, 400, { erreur: e.message || 'Requete invalide' });
    }
    return;
  }

  // Fichiers du frontend
  let cheminFichier = chemin === '/' ? '/index.html' : chemin;
  cheminFichier = path.join(PUBLIC_DIR, cheminFichier);
  if (fs.existsSync(cheminFichier) && fs.statSync(cheminFichier).isFile()) {
    servirFichierStatique(res, cheminFichier);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Page non trouvee');
});

// On ne demarre le serveur que si ce fichier est execute directement
// (et non importe par test.js), pour permettre des tests sans ouvrir de port.
if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`Rassed - serveur demarre sur le port ${PORT} (donnees: ${stockage.DATA_DIR})`);
  });
}

module.exports = server;
