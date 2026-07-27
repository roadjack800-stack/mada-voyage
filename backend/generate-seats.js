const db = require('./config/db');

(async function generateSeats() {
    try {
        console.log('🔍 Vérification des sièges...');
        const [vehicules] = await db.query('SELECT id, capacite FROM vehicules');

        if (vehicules.length === 0) {
            console.log('⚠️ Aucun véhicule trouvé. Créez d\'abord un véhicule.');
            process.exit();
        }

        for (const v of vehicules) {
            const [existing] = await db.query('SELECT COUNT(*) AS count FROM sieges WHERE vehicule_id = ?', [v.id]);

            if (existing[0].count === 0) {
                console.log(`🛠️ Génération des sièges pour le véhicule ${v.id} (capacité ${v.capacite})`);
                const lettres = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
                const sieges = [];
                for (let i = 0; i < v.capacite; i++) {
                    const lettre = lettres[Math.floor(i / 10)];
                    const numero = (i % 10) + 1;
                    sieges.push([v.id, `${lettre}${numero}`]);
                }
                await db.query('INSERT INTO sieges (vehicule_id, numero_siege) VALUES ?', [sieges]);
                console.log(`✅ ${sieges.length} sièges créés pour le véhicule ${v.id}.`);
            } else {
                console.log(`✅ Véhicule ${v.id} a déjà ${existing[0].count} sièges.`);
            }
        }
        console.log('✅ Terminé.');
        process.exit();
    } catch (error) {
        console.error('❌ Erreur :', error);
        process.exit(1);
    }
})();