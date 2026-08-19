// script.js - Frontend Rassed (aucune dependance, JS natif du navigateur)

const LABELS_STATUT = {
  en_attente: 'En attente',
  pris_en_charge: 'Pris en charge',
  resolu: 'Resolu'
};

let typesPublicationCache = {};

async function chargerTypes() {
  const reponse = await fetch('/api/types');
  typesPublicationCache = await reponse.json();

  const selectType = document.getElementById('type');
  const selectFiltreType = document.getElementById('filtre-type');

  Object.entries(typesPublicationCache).forEach(([cle, info]) => {
    const option1 = document.createElement('option');
    option1.value = cle;
    option1.textContent = info.label;
    selectType.appendChild(option1);

    const option2 = document.createElement('option');
    option2.value = cle;
    option2.textContent = info.label;
    selectFiltreType.appendChild(option2);
  });
}

async function chargerOrganisations() {
  const reponse = await fetch('/api/organisations');
  const organisations = await reponse.json();
  const conteneur = document.getElementById('liste-organisations');
  conteneur.innerHTML = organisations
    .map((org) => `<span class="organisation-tag">${org.nom}</span>`)
    .join('');
}

async function chargerPublications() {
  const type = document.getElementById('filtre-type').value;
  const statut = document.getElementById('filtre-statut').value;

  const params = new URLSearchParams();
  if (type) params.set('type', type);
  if (statut) params.set('statut', statut);

  const reponse = await fetch('/api/publications?' + params.toString());
  const publications = await reponse.json();

  const conteneur = document.getElementById('liste-publications');
  if (publications.length === 0) {
    conteneur.innerHTML = '<p>Aucune publication pour le moment.</p>';
    return;
  }

  conteneur.innerHTML = publications.map(construirePublicationHTML).join('');

  // Attacher les actions de changement de statut
  document.querySelectorAll('[data-action-statut]').forEach((bouton) => {
    bouton.addEventListener('click', async () => {
      const id = bouton.getAttribute('data-id');
      const nouveauStatut = bouton.getAttribute('data-action-statut');
      await fetch(`/api/publications/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ statut: nouveauStatut })
      });
      chargerPublications();
    });
  });
}

function construirePublicationHTML(publication) {
  const date = new Date(publication.dateCreation).toLocaleString('fr-FR');
  const badgeRetard = publication.enRetard ? '<span class="badge retard">En retard</span>' : '';

  const boutonsStatut = ['en_attente', 'pris_en_charge', 'resolu']
    .filter((s) => s !== publication.statut)
    .map((s) => `<button data-action-statut="${s}" data-id="${publication.id}">Marquer ${LABELS_STATUT[s].toLowerCase()}</button>`)
    .join('');

  return `
    <div class="publication urgence-${publication.urgence}">
      <div class="publication-entete">
        <span class="publication-titre">${publication.label}</span>
        <span>
          <span class="badge ${publication.statut}">${LABELS_STATUT[publication.statut]}</span>
          ${badgeRetard}
        </span>
      </div>
      <div class="publication-meta">
        ${publication.localisation ? publication.localisation + ' - ' : ''}${date}
      </div>
      <p>${publication.description}</p>
      <div class="publication-destinataires">
        Destinataires : ${publication.destinataires.join(', ')}
      </div>
      <div class="actions-statut">${boutonsStatut}</div>
    </div>
  `;
}

document.getElementById('formulaire-publication').addEventListener('submit', async (evenement) => {
  evenement.preventDefault();
  const formulaire = evenement.target;

  const donnees = {
    type: formulaire.type.value,
    localisation: formulaire.localisation.value,
    description: formulaire.description.value,
    dureePrevueMinutes: formulaire.dureePrevueMinutes.value || null
  };

  const reponse = await fetch('/api/publications', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(donnees)
  });

  const messageConfirmation = document.getElementById('message-confirmation');
  if (reponse.ok) {
    messageConfirmation.textContent = 'Publication envoyee avec succes.';
    formulaire.reset();
    chargerPublications();
  } else {
    messageConfirmation.textContent = 'Erreur lors de l\'envoi.';
  }
  setTimeout(() => { messageConfirmation.textContent = ''; }, 3000);
});

document.getElementById('bouton-actualiser').addEventListener('click', chargerPublications);
document.getElementById('filtre-type').addEventListener('change', chargerPublications);
document.getElementById('filtre-statut').addEventListener('change', chargerPublications);

chargerTypes().then(chargerPublications);
chargerOrganisations();
