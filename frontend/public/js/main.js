let authToken = localStorage.getItem('token');
let currentUser = null;

function decodeToken(token) {
    try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        return payload;
    } catch (e) {
        return null;
    }
}

if (authToken) {
    const payload = decodeToken(authToken);
    if (payload) {
        currentUser = {
            id: payload.id,
            email: payload.email,
            role: payload.role,
            nom: payload.nom || 'Utilisateur'
        };
    } else {
        logout();
    }
}

function updateNavbar() {
    const nav = document.getElementById('navLinks');
    if (!nav) return;

    if (currentUser) {
        let links = `
            <li class="nav-item"><a class="nav-link" href="/reservation.html"><i class="fas fa-search me-1"></i>Réserver</a></li>
            <li class="nav-item"><a class="nav-link" href="/historique.html"><i class="fas fa-history me-1"></i>Historique</a></li>
        `;
        if (currentUser.role === 'admin') {
            links += `
                <li class="nav-item"><a class="nav-link" href="/admin/dashboard.html"><i class="fas fa-chart-pie me-1"></i>Dashboard</a></li>
            `;
        }
        links += `
            <li class="nav-item dropdown">
                <a class="nav-link dropdown-toggle" href="#" id="userDropdown" role="button" data-bs-toggle="dropdown">
                    <i class="fas fa-user-circle"></i> ${currentUser.nom}
                </a>
                <ul class="dropdown-menu dropdown-menu-end">
                    <li><span class="dropdown-item-text"><small class="text-muted">Rôle : ${currentUser.role === 'admin' ? 'Administrateur' : 'Client'}</small></span></li>
                    <li><hr class="dropdown-divider"></li>
                    <li><a class="dropdown-item" href="#" onclick="logout()"><i class="fas fa-sign-out-alt me-2 text-danger"></i>Déconnexion</a></li>
                </ul>
            </li>
        `;
        nav.innerHTML = links;
    } else {
        nav.innerHTML = `
            <li class="nav-item"><a class="nav-link" href="/">Accueil</a></li>
            <li class="nav-item"><a class="nav-link" href="#" data-bs-toggle="modal" data-bs-target="#loginModal">Connexion</a></li>
        `;
    }
}

function setAuth(token, user) {
    authToken = token;
    currentUser = user;
    localStorage.setItem('token', token);
    updateNavbar();
}

function logout() {
    localStorage.removeItem('token');
    authToken = null;
    currentUser = null;
    sessionStorage.clear();
    updateNavbar();
    window.location.replace('/');
}

async function apiRequest(url, options = {}) {
    const headers = {
        'Content-Type': 'application/json',
        ...options.headers
    };
    if (authToken) {
        headers['Authorization'] = `Bearer ${authToken}`;
    }
    const response = await fetch(url, {
        ...options,
        headers
    });
    if (!response.ok) {
        let errorMessage = 'Erreur API';
        try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
        } catch (e) {}
        throw new Error(errorMessage);
    }
    return response.json();
}

function requireAuth(redirectTo = '/') {
    if (!authToken) {
        window.location.replace('/');
        return false;
    }
    return true;
}

function requireAdmin(redirectTo = '/') {
    if (!authToken) {
        window.location.replace('/');
        return false;
    }
    if (currentUser.role !== 'admin') {
        window.location.replace('/');
        return false;
    }
    return true;
}

document.addEventListener('DOMContentLoaded', function() {
    updateNavbar();

    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const showRegister = document.getElementById('showRegister');
    const showLogin = document.getElementById('showLogin');

    if (showRegister) {
        showRegister.addEventListener('click', function(e) {
            e.preventDefault();
            loginForm.style.display = 'none';
            registerForm.style.display = 'block';
        });
    }
    if (showLogin) {
        showLogin.addEventListener('click', function(e) {
            e.preventDefault();
            loginForm.style.display = 'block';
            registerForm.style.display = 'none';
        });
    }

    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const email = document.getElementById('loginEmail').value.trim();
            const password = document.getElementById('loginPassword').value.trim();

            if (!email || !password) {
                alert('Veuillez remplir tous les champs.');
                return;
            }

            try {
                const data = await apiRequest('/api/auth/login', {
                    method: 'POST',
                    body: JSON.stringify({ email, mot_de_passe: password })
                });
                setAuth(data.token, data.user);
                const modal = bootstrap.Modal.getInstance(document.getElementById('loginModal'));
                if (modal) modal.hide();

                if (data.user.role === 'admin') {
                    window.location.replace('/admin/dashboard.html');
                } else {
                    window.location.replace('/reservation.html');
                }
            } catch (error) {
                alert('Erreur de connexion : ' + error.message);
            }
        });
    }

    if (registerForm) {
        registerForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            const nom = document.getElementById('regNom').value.trim();
            const email = document.getElementById('regEmail').value.trim();
            const password = document.getElementById('regPassword').value.trim();
            const role = document.getElementById('regRole').value;

            if (!nom || !email || !password) {
                alert('Veuillez remplir tous les champs.');
                return;
            }
            if (password.length < 6) {
                alert('Le mot de passe doit contenir au moins 6 caractères.');
                return;
            }

            try {
                await apiRequest('/api/auth/register', {
                    method: 'POST',
                    body: JSON.stringify({ nom, email, mot_de_passe: password, role })
                });
                alert(`Inscription réussie !\nCompte créé en tant que : ${role === 'admin' ? 'Administrateur' : 'Client'}\nVous pouvez maintenant vous connecter.`);
                loginForm.style.display = 'block';
                registerForm.style.display = 'none';
                document.getElementById('loginEmail').value = email;
                document.getElementById('loginPassword').value = '';
            } catch (error) {
                alert('Erreur d\'inscription : ' + error.message);
            }
        });
    }
});