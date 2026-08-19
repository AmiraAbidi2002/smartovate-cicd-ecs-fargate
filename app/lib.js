// lib.js - Logique metier de Rassed (fonctions pures, faciles a tester)

// --- Organisations nationales ---
const ORGANISATIONS = [
  { id: 'steg', nom: 'STEG - Societe Tunisienne de l Electricite et du Gaz', domaine: 'electricite' },
  { id: 'sonede', nom: 'SONEDE - Societe Nationale d Exploitation et de Distribution des Eaux', domaine: 'eau' },
  { id: 'protection_civile', nom: 'Protection Civile', domaine: 'urgence' },
  { id: 'croissant_rouge', nom: 'Croissant-Rouge Tunisien', domaine: 'urgence' },
  { id: 'samu', nom: 'SAMU - Service d Aide Medicale Urgente', domaine: 'sante' },
  { id: 'hopital', nom: 'Hopitaux publics', domaine: 'sante' },
  { id: 'police', nom: 'Police Nationale', domaine: 'securite' },
  { id: 'garde_nationale', nom: 'Garde Nationale', domaine: 'securite' },
  { id: 'onas', nom: 'ONAS - Office National de l Assainissement', domaine: 'assainissement' },
  { id: 'municipalite', nom: 'Municipalite', domaine: 'local' },
  { id: 'pompiers', nom: 'Sapeurs-Pompiers', domaine: 'urgence' }
];

// --- Types de publications : label, destinataires par defaut, niveau d'urgence ---
const TYPES_PUBLICATION = {
  preavis_coupure: {
    label: 'Preavis de coupure eau/electricite',
    destinataires: ['steg', 'sonede'],
    urgence: 'normale'
  },
  reclamation_depassement: {
    label: 'Reclamation - depassement de duree annoncee',
    destinataires: ['steg', 'sonede'],
    urgence: 'haute'
  },
  entraide_eau: {
    label: 'Entraide eau (citerne/puits disponible)',
    destinataires: ['municipalite'],
    urgence: 'normale'
  },
  fuite_visible: {
    label: 'Fuite d eau visible dans la rue',
    destinataires: ['sonede', 'onas'],
    urgence: 'haute'
  },
  urgence_medicale: {
    label: 'Urgence medicale (respirateur/dialyse)',
    destinataires: ['steg', 'samu', 'hopital', 'croissant_rouge'],
    urgence: 'critique'
  },
  protection_projet: {
    label: 'Protection de projet/evenement (ne pas couper)',
    destinataires: ['steg'],
    urgence: 'haute'
  },
  incendie_poteau: {
    label: 'Incendie poteau/transformateur electrique',
    destinataires: ['steg', 'protection_civile', 'pompiers', 'croissant_rouge'],
    urgence: 'critique'
  }
};

const STATUTS_VALIDES = ['en_attente', 'pris_en_charge', 'resolu'];

/**
 * Verifie si un type de publication existe.
 */
function typeEstValide(type) {
  return Object.prototype.hasOwnProperty.call(TYPES_PUBLICATION, type);
}

/**
 * Construit un objet publication complet a partir des donnees fournies par l'utilisateur.
 * dateReference permet d'injecter une date fixe dans les tests (sinon: new Date()).
 */
function creerPublication(donneesEntree, dateReference) {
  if (!donneesEntree || !typeEstValide(donneesEntree.type)) {
    throw new Error('Type de publication invalide');
  }
  const typeInfo = TYPES_PUBLICATION[donneesEntree.type];
  const maintenant = dateReference || new Date();

  return {
    id: donneesEntree.id || String(maintenant.getTime()) + Math.random().toString(16).slice(2, 8),
    type: donneesEntree.type,
    label: typeInfo.label,
    description: donneesEntree.description || '',
    localisation: donneesEntree.localisation || '',
    dureePrevueMinutes: donneesEntree.dureePrevueMinutes ? Number(donneesEntree.dureePrevueMinutes) : null,
    urgence: typeInfo.urgence,
    destinataires: typeInfo.destinataires,
    statut: 'en_attente',
    dateCreation: maintenant.toISOString()
  };
}

/**
 * Calcule si une publication est en retard par rapport a sa duree prevue.
 * dateActuelle est injectable pour les tests (sinon: new Date()).
 */
function estEnRetard(publication, dateActuelle) {
  if (!publication || !publication.dureePrevueMinutes || publication.statut === 'resolu') {
    return false;
  }
  const maintenant = dateActuelle || new Date();
  const dateCreation = new Date(publication.dateCreation);
  const minutesEcoulees = (maintenant.getTime() - dateCreation.getTime()) / 60000;
  return minutesEcoulees > publication.dureePrevueMinutes;
}

/**
 * Verifie qu'un statut est autorise.
 */
function statutEstValide(statut) {
  return STATUTS_VALIDES.includes(statut);
}

module.exports = {
  ORGANISATIONS,
  TYPES_PUBLICATION,
  STATUTS_VALIDES,
  typeEstValide,
  creerPublication,
  estEnRetard,
  statutEstValide
};
