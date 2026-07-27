document.addEventListener('DOMContentLoaded', () => {
    if (!requireAdmin()) return;
    chargerVehicules();
});

window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        if (!requireAdmin()) return;
        chargerVehicules();
    }
});

async function chargerVehicules() {
    try {
        const vehicules = await apiRequest('/api/admin/vehicules');
        const tbody = document.getElementById('vehiculesTableBody');
        tbody.innerHTML = vehicules.map(v => `
            <tr>
                <td>${v.id}</td>
                <td>${v.nom}</td>
                <td>${v.capacite}</td>
                <td>${v.immatriculation}</td>
                <td>
                    <button class="btn btn-sm btn-warning" onclick="editVehicule(${v.id})"><i class="fas fa-edit"></i></button>
                    <button class="btn btn-sm btn-danger" onclick="deleteVehicule(${v.id})"><i class="fas fa-trash"></i></button>
                </td>
            </tr>
        `).join('');
    } catch (error) {
        alert('Erreur chargement véhicules: ' + error.message);
    }
}

window.editVehicule = async (id) => {
    try {
        const vehicule = await apiRequest(`/api/admin/vehicules/${id}`);
        document.getElementById('vehiculeId').value = vehicule.id;
        document.getElementById('vehiculeNom').value = vehicule.nom;
        document.getElementById('vehiculeCapacite').value = vehicule.capacite;
        document.getElementById('vehiculeImmat').value = vehicule.immatriculation;
        const modal = new bootstrap.Modal(document.getElementById('vehiculeModal'));
        modal.show();
    } catch (error) {
        alert('Erreur chargement véhicule: ' + error.message);
    }
};

window.resetVehiculeForm = () => {
    document.getElementById('vehiculeId').value = '';
    document.getElementById('vehiculeForm').reset();
};

window.saveVehicule = async () => {
    const id = document.getElementById('vehiculeId').value;
    const data = {
        nom: document.getElementById('vehiculeNom').value,
        capacite: parseInt(document.getElementById('vehiculeCapacite').value),
        immatriculation: document.getElementById('vehiculeImmat').value
    };
    try {
        if (id) {
            await apiRequest(`/api/admin/vehicules/${id}`, { method: 'PUT', body: JSON.stringify(data) });
        } else {
            await apiRequest('/api/admin/vehicules', { method: 'POST', body: JSON.stringify(data) });
        }
        bootstrap.Modal.getInstance(document.getElementById('vehiculeModal')).hide();
        chargerVehicules();
    } catch (error) {
        alert('Erreur sauvegarde: ' + error.message);
    }
};

window.deleteVehicule = async (id) => {
    if (!confirm('Supprimer ce véhicule ?')) return;
    try {
        await apiRequest(`/api/admin/vehicules/${id}`, { method: 'DELETE' });
        chargerVehicules();
    } catch (error) {
        alert('Erreur suppression: ' + error.message);
    }
};