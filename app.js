// État de l'application
let state = {
    total: 0,
    fois: 0,
    interval: 0,
    notificationsSent: 0,
    timerId: null,
    startTime: null,
    nextNotificationTime: null
};

// Élé¬¬ments DOM
const totalInput = document.getElementById('total');
const foisInput = document.getElementById('fois');
const resultatInput = document.getElementById('resultat');
const intervalInput = document.getElementById('interval');
const btnPermission = document.getElementById('btn-permission');
const btnStart = document.getElementById('btn-start');
const btnStop = document.getElementById('btn-stop');
const btnClear = document.getElementById('btn-clear');
const statusDiv = document.getElementById('status');
const progressContainer = document.getElementById('progress');
const progressFill = document.getElementById('progress-fill');
const progressText = document.getElementById('progress-text');
const logDiv = document.getElementById('log');

// Charger l état depuis localStorage
function loadState() {
    const saved = localStorage.getItem('calculateurState');
    if (saved) {
        state = JSON.parse(saved);
        totalInput.value = state.total || '';
        foisInput.value = state.fois || '';
        intervalInput.value = state.interval || '';
        resultatInput.value = state.total && state.fois ? (state.total / state.fois).toFixed(2) : '';
        
        if (state.timerId) {
            updateStatus('active');
            progressContainer.style.display = 'block';
            updateProgress();
            btnStart.disabled = true;
            btnStop.disabled = false;
            
            // Recalculer le prochain temps de notification
            if (state.nextNotificationTime) {
                const delay = state.nextNotificationTime - Date.now();
                if (delay > 0) {
                    state.timerId = setTimeout(sendNotification, delay);
                } else {
                    sendNotification();
                }
            }
        }
    }
    updateLogFromStorage();
}

// Sauvegarder l état dans localStorage
function saveState() {
    localStorage.setItem('calculateurState', JSON.stringify(state));
}

// Mettre à jour le calcul
function updateCalculation() {
    const total = parseFloat(totalInput.value) || 0;
    const fois = parseFloat(foisInput.value) || 0;
    
    state.total = total;
    state.fois = fois;
    
    if (total > 0 && fois > 0) {
        resultatInput.value = (total / fois).toFixed(2);
    } else {
        resultatInput.value = '';
    }
    
    checkInputs();
    saveState();
}

// Vérifier si les inputs sont valides
function checkInputs() {
    const total = parseFloat(totalInput.value) || 0;
    const fois = parseFloat(foisInput.value) || 0;
    const interval = parseFloat(intervalInput.value) || 0;
    
    state.interval = interval;
    
    btnStart.disabled = !(total > 0 && fois > 0 && interval > 0 && Notification.permission === 'granted');
}

// Demander la permission pour les notifications
async function requestPermission() {
    if (!('Notification' in window)) {
        addLog('❌ Votre navigateur ne supporte pas les notifications', 'error');
        updateStatus('warning', 'Votre navigateur ne supporte pas les notifications');
        return;
    }
    
    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
        addLog('✅ Permissions de notifications accordÃ©es', 'success');
        btnPermission.textContent = '✅ Notifications autorisÃ©es';
        btnPermission.disabled = true;
        checkInputs();
        
        // Enregistrer le service worker pour les notifications en background
        if ('serviceWorker' in navigator) {
            try {
                await navigator.serviceWorker.register('sw.js');
                addLog('✅ Service Worker enregistrÃ©', 'success');
            } catch (error) {
                addLog('⚠️ Erreur Service Worker: ' + error.message, 'warning');
            }
        }
    } else {
        addLog('❌ Permissions de notifications refusÃ©es', 'error');
        updateStatus('warning', 'Veuillez autoriser les notifications dans les paramÃ¨tres de votre navigateur');
    }
    
    saveState();
}

// Démarrer les notifications
function startNotifications() {
    const total = parseFloat(totalInput.value) || 0;
    const fois = parseFloat(foisInput.value) || 0;
    const interval = parseFloat(intervalInput.value) || 0;
    
    if (total <= 0 || fois <= 0 || interval <= 0) {
        addLog('❌ Veuillez remplir tous les champs correctement', 'error');
        return;
    }
    
    state.notificationsSent = 0;
    state.startTime = Date.now();
    state.interval = interval;
    
    updateStatus('active', `Notifications actives - ${fois} notifications toutes les ${interval} heure(s)`);
    progressContainer.style.display = 'block';
    updateProgress();
    
    btnStart.disabled = true;
    btnStop.disabled = false;
    totalInput.disabled = true;
    foisInput.disabled = true;
    intervalInput.disabled = true;
    
    addLog(`▶️ DÃ©marrage: ${fois} notifications toutes les ${interval} heure(s)`, 'success');
    
    // PremiÃ¨re notification immÃ©diate
    sendNotification();
    
    saveState();
}

// Envoyer une notification
function sendNotification() {
    const fois = parseFloat(foisInput.value) || 0;
    const interval = parseFloat(intervalInput.value) || 0;
    
    if (state.notificationsSent >= fois) {
        stopNotifications();
        addLog('✅ Toutes les notifications ont Ã ©tÃ© envoyÃ©es!', 'success');
        updateStatus('warning', 'TerminÃ© - Toutes les notifications envoyÃ©es');
        return;
    }
    
    state.notificationsSent++;
    state.nextNotificationTime = Date.now() + (interval * 60 * 60 * 1000);
    
    // Notification
    if (Notification.permission === 'granted') {
        const title = `Notification ${state.notificationsSent}/${fois}`;
        const body = `Total: ${state.total} | DivisÃ© par: ${fois} = ${resultatInput.value}`;
        
        new Notification(title, {
            body: body,
            icon: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🔔</text></svg>',
            badge: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><text y=".9em" font-size="90">🔔</text></svg>',
            vibrate: [200, 100, 200],
            requireInteraction: false
        });
        
        addLog(`🔔 Notification ${state.notificationsSent}/${fois} envoyÃ©e`, 'info');
    }
    
    updateProgress();
    saveState();
    
    // Planifier la prochaine notification
    if (state.notificationsSent < fois) {
        const delay = interval * 60 * 60 * 1000; // convertir heures en ms
        state.timerId = setTimeout(sendNotification, delay);
        addLog(`⏰ Prochaine notification dans ${interval} heure(s)`, 'info');
    } else {
        stopNotifications();
    }
}

// ArrÃªter les notifications
function stopNotifications() {
    if (state.timerId) {
        clearTimeout(state.timerId);
        state.timerId = null;
    }
    
    state.timerId = null;
    state.nextNotificationTime = null;
    
    updateStatus('warning', 'Notifications arrÃªtÃ©es');
    progressContainer.style.display = 'none';
    
    btnStart.disabled = false;
    btnStop.disabled = true;
    totalInput.disabled = false;
    foisInput.disabled = false;
    intervalInput.disabled = false;
    
    addLog('⏹️ Notifications arrÃªtÃ©es', 'warning');
    
    saveState();
}

// Mettre à jour la barre de progression
function updateProgress() {
    const fois = parseFloat(foisInput.value) || 0;
    const percent = fois > 0 ? (state.notificationsSent / fois) * 100 : 0;
    
    progressFill.style.width = `${percent}%`;
    progressText.textContent = `${state.notificationsSent} / ${fois} notifications envoyÃ©es`;
}

// Mettre à jour le statut
function updateStatus(type, message) {
    statusDiv.className = 'status ' + type;
    
    let html = '';
    
    if (type === 'active') {
        html += `<p><strong>✅ Actif</strong></p>`;
        html += `<p>Prochaine notification: ${formatNextNotification(state.nextNotificationTime)}</p>`;
    } else if (type === 'warning') {
        html += `<p><strong>⏸️ En pause</strong></p>`;
    } else {
        html += `<p><strong>⏳ En attente</strong></p>`;
    }
    
    if (message) {
        html += `<p>${message}</p>`;
    }
    
    statusDiv.innerHTML = html;
}

// Formater la prochaine notification
function formatNextNotification(timestamp) {
    if (!timestamp) return 'N/A';
    
    const date = new Date(timestamp);
    const now = new Date();
    const diff = timestamp - now;
    
    if (diff <= 0) {
        return 'Maintenant';
    }
    
    const hours = Math.floor(diff / (60 * 60 * 1000));
    const minutes = Math.floor((diff % (60 * 60 * 1000)) / (60 * 1000));
    
    if (hours > 0) {
        return `dans ${hours}h ${minutes}min (${date.toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'})})`;
    } else {
        return `dans ${minutes}min (${date.toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'})})`;
    }
}

// Ajouter un message au journal
function addLog(message, type = 'info') {
    const timestamp = new Date().toLocaleTimeString('fr-FR');
    const p = document.createElement('p');
    
    let icon = 'ℹ️';
    if (type === 'success') icon = '✅';
    if (type === 'error') icon = '❌';
    if (type === 'warning') icon = '⚠️';
    if (type === 'info') icon = '📝';
    
    p.textContent = `[${timestamp}] ${icon} ${message}`;
    logDiv.appendChild(p);
    logDiv.scrollTop = logDiv.scrollHeight;
    
    // Sauvegarder dans localStorage
    saveLogToStorage(`[${timestamp}] ${icon} ${message}`);
}

// Sauvegarder le journal
function saveLogToStorage(message) {
    let logs = JSON.parse(localStorage.getItem('calculateurLog') || '[]');
    logs.push(message);
    // Garder seulement les 50 derniers messages
    if (logs.length > 50) logs = logs.slice(-50);
    localStorage.setItem('calculateurLog', JSON.stringify(logs));
}

// Charger le journal depuis localStorage
function updateLogFromStorage() {
    const logs = JSON.parse(localStorage.getItem('calculateurLog') || '[]');
    logDiv.innerHTML = logs.map(log => `<p>${log}</p>`).join('');
    logDiv.scrollTop = logDiv.scrollHeight;
}

// Effacer le journal
function clearLog() {
    logDiv.innerHTML = '';
    localStorage.removeItem('calculateurLog');
    addLog('🗑️ Journal effacÃ©', 'warning');
}

// Écouteurs d'Ã©vÃ©nements
totalInput.addEventListener('input', updateCalculation);
foisInput.addEventListener('input', updateCalculation);
intervalInput.addEventListener('input', checkInputs);
btnPermission.addEventListener('click', requestPermission);
btnStart.addEventListener('click', startNotifications);
btnStop.addEventListener('click', stopNotifications);
btnClear.addEventListener('click', clearLog);

// Initialisation
loadState();

// VÃ©rifier la permission au chargement
if ('Notification' in window && Notification.permission === 'granted') {
    btnPermission.textContent = '✅ Notifications autorisÃ©es';
    btnPermission.disabled = true;
}

// Mettre à jour l'affichage du statut toutes les minutes
setInterval(() => {
    if (state.timerId && state.nextNotificationTime) {
        updateStatus('active', `Notifications actives - ${state.fois} notifications toutes les ${state.interval} heure(s)`);
    }
}, 60000);