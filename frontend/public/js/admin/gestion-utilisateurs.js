document.addEventListener('DOMContentLoaded', () => {
    if (!requireAdmin()) return;
    chargerUtilisateurs();
});

window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        if (!requireAdmin()) return;
        chargerUtilisateurs();
    }
});

async function chargerUtilisateurs() {
    try {
        const users = await apiRequest('/api/admin/users');
        const tbody = document.getElementById('usersTableBody');
        let html = '';
        users.forEach(u => {
            if (currentUser && u.id === currentUser.id) return;

            if (u.role !== 'client') return;

            html += `
                <tr>
                    <td>${u.id}</td>
                    <td>${u.nom}</td>
                    <td>${u.email}</td>
                    <td><span class="badge bg-secondary">Client</span></td>
                    <td>
                        <select class="form-select form-select-sm" onchange="changeRole(${u.id}, this.value)">
                            <option value="client" selected>Client</option>
                            <option value="admin">Admin</option>
                        </select>
                    </td>
                    <td>
                        <button class="btn btn-sm btn-info" onclick="voirHistorique(${u.id}, '${u.nom}')">
                            <i class="fas fa-history"></i> Historique
                        </button>
                    </td>
                </tr>
            `;
        });

        if (html === '') {
            html = `<tr><td colspan="6" class="text-center text-muted">Aucun client à gérer.</td></tr>`;
        }
        tbody.innerHTML = html;
    } catch (error) {
        alert('Erreur chargement utilisateurs: ' + error.message);
    }
}

window.changeRole = async (userId, newRole) => {
    try {
        await apiRequest(`/api/admin/users/${userId}/role`, { method: 'PUT', body: JSON.stringify({ role: newRole }) });
        alert('✅ Rôle mis à jour avec succès.');
        chargerUtilisateurs();
    } catch (error) {
        alert('❌ Erreur : ' + error.message);
    }
};

window.voirHistorique = async (userId, nom) => {
    document.getElementById('historiqueUserNom').textContent = nom;
    const body = document.getElementById('historiqueModalBody');
    body.innerHTML = '<p class="text-muted">Chargement...</p>';

    try {
        const reservations = await apiRequest(`/api/admin/users/${userId}/historique`);
        if (reservations.length === 0) {
            body.innerHTML = '<p class="text-muted">Aucune réservation pour ce client.</p>';
        } else {
            let html = '';
            reservations.forEach(r => {
                const date = new Date(r.date_depart);
                const statusClass = r.statut === 'confirmée' ? 'bg-success' : (r.statut === 'annulée' ? 'bg-danger' : 'bg-warning');
                html += `
                    <div class="card mb-2">
                        <div class="card-body">
                            <div class="d-flex justify-content-between">
                                <strong>${r.depart} → ${r.destination}</strong>
                                <span class="badge ${statusClass}">${r.statut}</span>
                            </div>
                            <p class="mb-1">${date.toLocaleDateString('fr-FR')} à ${date.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit'})}</p>
                            <p class="mb-1">Sièges : ${r.sieges || 'N/A'}</p>
                            <p class="mb-0"><strong>${r.montant_total} Ar</strong></p>
                            ${r.statut === 'confirmée' ? `<button class="btn btn-sm btn-outline-danger mt-2" onclick="annulerReservationAdmin(${r.id}, ${userId})">Annuler</button>` : ''}
                        </div>
                    </div>
                `;
            });
            body.innerHTML = html;
        }
        const modal = new bootstrap.Modal(document.getElementById('historiqueModal'));
        modal.show();
    } catch (error) {
        body.innerHTML = `<p class="text-danger">Erreur : ${error.message}</p>`;
    }
};

window.annulerReservationAdmin = async (reservationId, userId) => {
    if (!confirm('Annuler cette réservation ?')) return;
    try {
        await apiRequest(`/api/annuler/${reservationId}`, { method: 'PUT' });
        alert('✅ Réservation annulée');
        voirHistorique(userId, document.getElementById('historiqueUserNom').textContent);
    } catch (error) {
        alert('❌ Erreur : ' + error.message);
    }
};