// ===== REDIRECTION ADMIN (appelée aussi au chargement) =====
function redirectAdmin() {
    if (currentUser && currentUser.role === 'admin') {
        window.location.href = '/admin/dashboard.html';
        return true;
    }
    return false;
}

// ===== INIT DES BOUTONS "VOIR LES TRAJETS" =====
function initBoutonsVoirTrajet() {
    // Si admin, on ne fait rien (de toute façon il sera redirigé)
    if (currentUser && currentUser.role === 'admin') return;

    document.querySelectorAll('.voir-trajet').forEach(button => {
        button.addEventListener('click', function(e) {
            e.preventDefault();

            const depart = this.dataset.depart || null;
            const destination = this.dataset.destination || null;

            let redirectUrl = '/reservation.html';
            const params = [];
            if (depart) params.push('depart=' + encodeURIComponent(depart));
            if (destination) params.push('destination=' + encodeURIComponent(destination));
            if (params.length) redirectUrl += '?' + params.join('&');

            if (authToken && currentUser) {
                window.location.href = redirectUrl;
            } else {
                const modal = new bootstrap.Modal(document.getElementById('loginModal'));
                modal.show();

                const modalBody = document.querySelector('#loginModal .modal-body');
                const existingAlert = modalBody.querySelector('.alert-info');
                if (!existingAlert) {
                    let message = '🔐 Veuillez vous connecter pour réserver un trajet.';
                    if (destination) message += ` Vers ${destination}.`;
                    if (depart) message += ` Au départ de ${depart}.`;
                    modalBody.insertAdjacentHTML('afterbegin',
                        `<div class="alert alert-info alert-dismissible fade show">${message}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`
                    );
                }
                sessionStorage.setItem('redirectAfterLogin', redirectUrl);
            }
        });
    });
}

// ===== CHARGEMENT DE LA PAGE =====
document.addEventListener('DOMContentLoaded', function() {
    // 1. Rediriger l'admin si nécessaire
    if (redirectAdmin()) return;

    // 2. Initialiser les boutons
    initBoutonsVoirTrajet();
});

// ===== QUAND LA PAGE REVIENT DU CACHE (bouton Retour) =====
window.addEventListener('pageshow', function(event) {
    // event.persisted = true si la page vient du cache
    if (event.persisted) {
        redirectAdmin();
    }
});