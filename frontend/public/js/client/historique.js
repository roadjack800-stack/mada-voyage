document.addEventListener('DOMContentLoaded', function() {
    if (!requireAuth()) return;
    loadHistorique();
});

window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        if (!requireAuth()) return;
        loadHistorique();
    }
});

async function loadHistorique() {
    const container = document.getElementById('historiqueListe');
    try {
        const reservations = await apiRequest('/api/reservations/historique');
        if (reservations.length === 0) {
            container.innerHTML = '<p class="text-center text-muted">Aucune réservation passée.</p>';
            return;
        }
        let html = '';
        reservations.forEach(r => {
            const date = new Date(r.date_depart);
            const statusClass = r.statut === 'confirmée' ? 'bg-success' : (r.statut === 'annulée' ? 'bg-danger' : 'bg-warning text-dark');
            html += `
                <div class="trajet-card">
                    <div class="info">
                        <h5>${r.depart} → ${r.destination}</h5>
                        <div class="d-flex flex-wrap gap-3">
                            <span><i class="far fa-calendar-alt"></i> ${date.toLocaleDateString('fr-FR')} à ${date.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'})}</span>
                            <span><i class="fas fa-chair"></i> Sièges : ${r.sieges || 'N/A'}</span>
                            <span><strong>${r.montant_total} Ar</strong></span>
                        </div>
                    </div>
                    <div>
                        <span class="badge ${statusClass}">${r.statut}</span>
                        ${r.statut === 'confirmée' ? `<button class="btn btn-sm btn-outline-danger ms-2" onclick="annulerReservation(${r.id})"><i class="fas fa-times"></i> Annuler</button>` : ''}
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
    } catch (error) {
        container.innerHTML = '<p class="text-danger">Erreur de chargement : ' + error.message + '</p>';
    }
}

window.annulerReservation = async function(id) {
    if (!confirm('Voulez-vous vraiment annuler cette réservation ?')) return;
    try {
        await apiRequest(`/api/reservations/annuler/${id}`, { method: 'PUT' });
        alert('Réservation annulée.');
        loadHistorique();
    } catch (error) {
        alert('Erreur : ' + error.message);
    }
};