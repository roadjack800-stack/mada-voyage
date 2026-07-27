document.addEventListener('DOMContentLoaded', function() {
    if (!requireAuth()) return;
    initReservation();
});

window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        if (!requireAuth()) return;
        const form = document.getElementById('searchTrajetForm');
        if (form) form.dispatchEvent(new Event('submit'));
    }
});

function initReservation() {
    const form = document.getElementById('searchTrajetForm');
    const resultsDiv = document.getElementById('resultatsTrajets');
    let trajetSelectionne = null;
    let siegeSelectionnes = [];

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('depart')) document.getElementById('depart').value = urlParams.get('depart');
    if (urlParams.get('destination')) document.getElementById('destination').value = urlParams.get('destination');
    if (urlParams.get('date')) document.getElementById('dateVoyage').value = urlParams.get('date');
    if (urlParams.get('passagers')) document.getElementById('nbPassagers').value = urlParams.get('passagers');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const depart = document.getElementById('depart').value.trim();
        const destination = document.getElementById('destination').value.trim();
        const date = document.getElementById('dateVoyage').value;

        try {
            const trajets = await apiRequest('/api/reservations/trajets');
            let filtered = trajets;
            if (depart) filtered = filtered.filter(t => t.depart.toLowerCase() === depart.toLowerCase());
            if (destination) filtered = filtered.filter(t => t.destination.toLowerCase() === destination.toLowerCase());
            if (date) filtered = filtered.filter(t => t.date_depart.startsWith(date));
            afficherTrajets(filtered);
        } catch (error) {
            alert('Erreur de recherche : ' + error.message);
        }
    });

    function afficherTrajets(trajets) {
        if (trajets.length === 0) {
            resultsDiv.innerHTML = '<div class="alert alert-info text-center">Aucun trajet trouvé pour ces critères.</div>';
            return;
        }
        let html = '';
        trajets.forEach(t => {
            const dateObj = new Date(t.date_depart);
            const dateStr = dateObj.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
            const heureStr = dateObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
            html += `
                <div class="trajet-card">
                    <div class="info">
                        <h5><i class="fas fa-arrow-right text-secondary me-2"></i>${t.depart} → ${t.destination}</h5>
                        <div class="d-flex flex-wrap gap-3">
                            <span><i class="far fa-calendar-alt"></i> ${dateStr} à ${heureStr}</span>
                            <span><i class="far fa-clock"></i> ${t.duree_estimee || 'Durée non précisée'}</span>
                            <span><i class="fas fa-bus"></i> ${t.vehicule_nom}</span>
                            <span class="badge bg-secondary">${t.immatriculation}</span>
                        </div>
                        <p class="mt-1"><strong>${t.prix_unitaire} Ar</strong> / place</p>
                    </div>
                    <button class="btn-select" data-id="${t.id}" onclick="ouvrirSelectionSieges(${t.id})">
                        <i class="fas fa-chair me-2"></i>Choisir
                    </button>
                </div>
            `;
        });
        resultsDiv.innerHTML = html;
    }

    window.ouvrirSelectionSieges = async function(trajetId) {
        try {
            const data = await apiRequest(`/api/reservations/trajets/${trajetId}`);
            trajetSelectionne = data.trajet;
            const sieges = data.sieges;

            document.getElementById('siegeTrajetInfo').innerText = `${trajetSelectionne.depart} → ${trajetSelectionne.destination}`;
            document.getElementById('siegePrixInfo').innerText = trajetSelectionne.prix_unitaire;

            const grid = document.getElementById('seatGrid');
            grid.innerHTML = '';

            // Filtrer CH1 et CH2
            const passagers = sieges.filter(s => s.numero_siege !== 'CH1' && s.numero_siege !== 'CH2');

            // Séparer en 2 colonnes
            const moitie = Math.ceil(passagers.length / 2);
            const colonneGauche = passagers.slice(0, moitie);
            const colonneDroite = passagers.slice(moitie);

            let html = '';

            // LIGNE 1 : CHAUFFEUR + COPILOTE
            html += `<div class="seat-col">`;
            html += `<div class="seat driver">🚗 CHAUFFEUR</div>`;
            html += `</div>`;
            html += `<div class="seat-col-center">⬛</div>`;
            html += `<div class="seat-col">`;
            html += `<div class="seat copilot">🧑‍✈️ COPILOTE</div>`;
            html += `</div>`;

            // LIGNE 2 : PASSAGERS GAUCHE
            html += `<div class="seat-col">`;
            colonneGauche.forEach(s => {
                const classe = s.disponible ? 'disponible' : 'reserve';
                html += `<div class="seat ${classe}" data-id="${s.id}" data-disponible="${s.disponible}">${s.numero_siege}</div>`;
            });
            html += `</div>`;

            html += `<div class="seat-col-center">⬛</div>`;

            // LIGNE 3 : PASSAGERS DROITE
            html += `<div class="seat-col">`;
            colonneDroite.forEach(s => {
                const classe = s.disponible ? 'disponible' : 'reserve';
                html += `<div class="seat ${classe}" data-id="${s.id}" data-disponible="${s.disponible}">${s.numero_siege}</div>`;
            });
            html += `</div>`;

            grid.innerHTML = html;

            document.querySelectorAll('#seatGrid .seat.disponible').forEach(el => {
                el.addEventListener('click', () => toggleSiege(el));
            });

            siegeSelectionnes = [];
            updateSelectedInfo();
            const modal = new bootstrap.Modal(document.getElementById('siegeModal'));
            modal.show();

            document.getElementById('confirmReservation').onclick = async function() {
                if (siegeSelectionnes.length === 0) {
                    alert('Sélectionnez au moins un siège.');
                    return;
                }
                const nbPassagers = parseInt(document.getElementById('nbPassagers').value) || 1;
                if (siegeSelectionnes.length !== nbPassagers) {
                    alert(`Vous avez sélectionné ${siegeSelectionnes.length} siège(s) mais vous recherchez ${nbPassagers} place(s).`);
                    return;
                }
                try {
                    const result = await apiRequest('/api/reservations/reserver', {
                        method: 'POST',
                        body: JSON.stringify({
                            trajetId: trajetSelectionne.id,
                            siegeIds: siegeSelectionnes
                        })
                    });
                    modal.hide();
                    window.location.href = '/confirmation.html';
                } catch (error) {
                    alert('❌ Erreur : ' + error.message);
                }
            };
        } catch (error) {
            alert('Erreur : ' + error.message);
        }
    };

    function toggleSiege(element) {
        const id = parseInt(element.dataset.id);
        const index = siegeSelectionnes.indexOf(id);
        if (index === -1) {
            siegeSelectionnes.push(id);
            element.classList.add('selected');
        } else {
            siegeSelectionnes.splice(index, 1);
            element.classList.remove('selected');
        }
        updateSelectedInfo();
    }

    function updateSelectedInfo() {
        const count = siegeSelectionnes.length;
        document.getElementById('selectedSeatsInfo').innerText = count > 0 ? `${count} siège(s) sélectionné(s)` : 'Aucun siège sélectionné';
    }

    if (urlParams.toString()) {
        form.dispatchEvent(new Event('submit'));
    }
}