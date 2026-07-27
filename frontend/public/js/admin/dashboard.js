document.addEventListener('DOMContentLoaded', async function() {
    if (!requireAdmin()) return;

    try {
        const stats = await apiRequest('/api/admin/dashboard/stats');
        document.getElementById('statsUsers').textContent = stats.users;
        document.getElementById('statsTrajets').textContent = stats.trajets;
        document.getElementById('statsReservations').textContent = stats.reservations;
        document.getElementById('statsConfirmations').textContent = stats.confirmations;
    } catch (error) {
        alert('Erreur chargement statistiques : ' + error.message);
    }
});