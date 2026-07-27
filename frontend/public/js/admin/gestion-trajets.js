document.addEventListener('DOMContentLoaded', () => {
    if (!requireAdmin()) return;
    chargerVehiculesPourSelect();
    chargerTrajets();
});

window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        if (!requireAdmin()) return;
        chargerVehiculesPourSelect();
        chargerTrajets();
    }
});

async function chargerVehiculesPourSelect() {
    try {
        const vehicules = await apiRequest('/api/admin/vehicules');
        const select = document.getElementById('trajetVehicule');
        select.innerHTML = vehicules.map(v => `<option value="${v.id}">${v.nom} (${v.immatriculation})</option>`).join('');
    } catch (error) {
        console.error('Erreur chargement véhicules:', error);
    }
}

async function chargerTrajets() {
    try {
        const trajets = await apiRequest('/api/admin/trajets');
        const tbody = document.getElementById('trajetsTableBody');
        tbody.innerHTML = trajets.map(t => `
            <tr>
                <td>${t.id}</td>
                <td>${t.depart}</td>
                <td>${t.destination}</td>
                <td>${new Date(t.date_depart).toLocaleString('fr-FR')}</td>
                <td>${t.prix_unitaire} Ar</td>
                <td>${t.vehicule_nom}</td>
                <td>
                    <button class="btn btn-sm btn-warning" onclick="editTrajet(${t.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger" onclick="deleteTrajet(${t.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        alert('Erreur chargement trajets: ' + error.message);
    }
}

window.editTrajet = async (id) => {
    try {
        const trajet = await apiRequest(`/api/admin/trajets/${id}`);
        document.getElementById('trajetId').value = trajet.id;
        document.getElementById('trajetDepart').value = trajet.depart;
        document.getElementById('trajetDestination').value = trajet.destination;
        document.getElementById('trajetDate').value = trajet.date_depart.slice(0, 16);
        document.getElementById('trajetPrix').value = trajet.prix_unitaire;
        document.getElementById('trajetVehicule').value = trajet.vehicule_id;
        document.getElementById('trajetDuree').value = trajet.duree_estimee || '';
        document.getElementById('trajetDescription').value = trajet.description || '';
        const modal = new bootstrap.Modal(document.getElementById('trajetModal'));
        modal.show();
    } catch (error) {
        alert('Erreur chargement trajet: ' + error.message);
    }
};

window.resetTrajetForm = () => {
    document.getElementById('trajetId').value = '';
    document.getElementById('trajetForm').reset();
};

window.saveTrajet = async () => {
    const id = document.getElementById('trajetId').value;
    const data = {
        depart: document.getElementById('trajetDepart').value,
        destination: document.getElementById('trajetDestination').value,
        date_depart: document.getElementById('trajetDate').value,
        prix_unitaire: parseFloat(document.getElementById('trajetPrix').value),
        vehicule_id: parseInt(document.getElementById('trajetVehicule').value),
        duree_estimee: document.getElementById('trajetDuree').value,
        description: document.getElementById('trajetDescription').value
    };
    try {
        if (id) {
            await apiRequest(`/api/admin/trajets/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        } else {
            await apiRequest('/api/admin/trajets', { method: 'POST', body: JSON.stringify(data) });
        }
        bootstrap.Modal.getInstance(document.getElementById('trajetModal')).hide();
        chargerTrajets();
    } catch (error) {
        alert('Erreur sauvegarde: ' + error.message);
    }
};

window.deleteTrajet = async (id) => {
    if (!confirm('Supprimer ce trajet ?')) return;
    try {
        await apiRequest(`/api/admin/trajets/${id}`, { method: 'DELETE' });
        chargerTrajets();
    } catch (error) {
        alert('Erreur suppression: ' + error.message);
    }
};