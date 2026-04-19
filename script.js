// ========== CONFIGURATION FIREBASE ==========
// ⚠️ REMPLACEZ PAR VOS VRAIES INFORMATIONS FIREBASE ⚠️
const firebaseConfig = {
  apiKey: "AIzaSyDbR0GorCIu7eTk5cRrnQrMpDkCNKdPfXc",
  authDomain: "commande-lampe-11244.firebaseapp.com",
  databaseURL: "https://commande-lampe-11244-default-rtdb.firebaseio.com",
  projectId: "commande-lampe-11244",
  storageBucket: "commande-lampe-11244.firebasestorage.app",
  messagingSenderId: "1077989339330",
  appId: "1:1077989339330:web:8fa3ff48021e359b0c4b5b"
};

// Initialisation Firebase
firebase.initializeApp(firebaseConfig);
const database = firebase.database();

// ========== VARIABLES ==========
const lampeRef = database.ref('/lampe/etat');
const connectionStatusElement = document.getElementById('connectionStatus');
const statusDotElement = document.getElementById('statusDot');
const btnConnect = document.getElementById('btnConnect');
const btnAllumer = document.getElementById('btnAllumer');
const btnEteindre = document.getElementById('btnEteindre');
const btnVoice = document.getElementById('btnVoice');
const lampBulb = document.getElementById('lampBulb');
const timeOnElement = document.getElementById('timeOn');
const timeOffElement = document.getElementById('timeOff');

let isConnected = false;
let lampState = false;
let voiceRecognitionActive = false;
let currentRecognition = null;

// Fonction de synthèse vocale
function speakText(text) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    utterance.rate = 1;
    utterance.pitch = 1;
    utterance.volume = 1;
    window.speechSynthesis.speak(utterance);
}

// ========== FONCTIONS ==========
// Mettre à jour la lampe visuelle
function updateLampVisual(etat) {
    lampState = etat;
    const now = new Date();
    const timeString = now.toLocaleTimeString('fr-FR');
    
    if (etat === true) {
        lampBulb.classList.remove('off');
        lampBulb.classList.add('on');
        timeOnElement.textContent = timeString;
        console.log('💡 Lampe allumée à', timeString);
    } else {
        lampBulb.classList.remove('on');
        lampBulb.classList.add('off');
        timeOffElement.textContent = timeString;
        console.log('🌙 Lampe éteinte à', timeString);
    }
}

// Allumer la lampe
function allumerLampe() {
    if (!isConnected) return;
    lampeRef.set(true)
        .then(() => console.log('✅ Lampe allumée'))
        .catch(error => console.error('❌ Erreur:', error));
}

// Éteindre la lampe
function eteindreLampe() {
    if (!isConnected) return;
    lampeRef.set(false)
        .then(() => console.log('✅ Lampe éteinte'))
        .catch(error => console.error('❌ Erreur:', error));
}

// Mettre à jour le statut de connexion
function updateConnectionStatus(connected) {
    isConnected = connected;
    if (connected) {
        connectionStatusElement.textContent = 'CONNECTÉ';
        statusDotElement.className = 'status-dot online';
        btnConnect.textContent = '📡 Déconnecter';
        btnAllumer.disabled = false;
        btnEteindre.disabled = false;
        btnVoice.disabled = false;
        
        // Écouter Firebase
        lampeRef.on('value', (snapshot) => {
            const etat = snapshot.val();
            console.log('État reçu de Firebase:', etat);
            updateLampVisual(etat);
        });
    } else {
        connectionStatusElement.textContent = 'HORS LIGNE';
        statusDotElement.className = 'status-dot offline';
        btnConnect.textContent = '📡 Se Connecter';
        btnAllumer.disabled = true;
        btnEteindre.disabled = true;
        btnVoice.disabled = true;
        
        // Réinitialiser les heures
        timeOnElement.textContent = '--:--:--';
        timeOffElement.textContent = '--:--:--';
        
        // Arrêter d'écouter Firebase
        lampeRef.off('value');
    }
}

// ========== ÉVÉNEMENTS ==========
// Bouton Se Connecter
btnConnect.addEventListener('click', () => {
    if (isConnected) {
        updateConnectionStatus(false);
        btnConnect.textContent = '📡 Se Connecter';
    } else {
        updateConnectionStatus(true);
        btnConnect.textContent = '📡 Déconnecter';
    }
});

// Boutons de contrôle
btnAllumer.addEventListener('click', allumerLampe);
btnEteindre.addEventListener('click', eteindreLampe);

// Bouton Commande Vocale - TOGGLE
btnVoice.addEventListener('click', () => {
    if (!isConnected) {
        alert('Veuillez d\'abord vous connecter');
        return;
    }
    
    // Si la reconnaissance vocale est active, l'arrêter
    if (voiceRecognitionActive) {
        stopVoiceRecognition();
        return;
    }
    
    // Sinon, la démarrer
    startVoiceRecognition();
});

// Fonction pour démarrer la reconnaissance vocale
function startVoiceRecognition() {
    // Vérifier le support de la reconnaissance vocale
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
        alert('La reconnaissance vocale n\'est pas supportée par votre navigateur');
        return;
    }
    
    voiceRecognitionActive = true;
    currentRecognition = new SpeechRecognition();
    currentRecognition.lang = 'fr-FR';
    currentRecognition.continuous = false;
    currentRecognition.interimResults = false;
    
    // Mise à jour UI - en écoute
    btnVoice.innerHTML = '<span class="btn-icon">🎤</span><span class="btn-label">Arrêter l\'écoute</span>';
    btnVoice.classList.add('voice-active');
    btnAllumer.disabled = true;
    btnEteindre.disabled = true;
    
    console.log('🎤 Reconnaissance vocale démarrée');
    
    // Annoncer l'activation
    speakText('Commande vocale activée');
    
    currentRecognition.onresult = (event) => {
        if (event.results.length > 0) {
            const transcript = event.results[0][0].transcript.toLowerCase().trim();
            console.log('Commande reçue:', transcript);
            
            // Déterminer l'action
            if (transcript.includes('allumer') || transcript.includes('allume')) {
                console.log('✅ Action: Allumer');
                allumerLampe();
                speakText('Lampe allumée');
            } else if (transcript.includes('éteindre') || transcript.includes('éteint') || transcript.includes('éteindre la lampe')) {
                console.log('✅ Action: Éteindre');
                eteindreLampe();
                speakText('Lampe éteinte');
            } else {
                console.log('❓ Commande non reconnue:', transcript);
                speakText('Commande non reconnue');
            }
        }
    };
    
    currentRecognition.onerror = (event) => {
        console.error('❌ Erreur reconnaissance vocale:', event.error);
        
        // Ignorer l'erreur "no-speech" et relancer automatiquement
        if (event.error === 'no-speech') {
            console.log('⚠️ Aucun son détecté, relance l\'écoute...');
            if (voiceRecognitionActive && currentRecognition) {
                setTimeout(() => {
                    if (voiceRecognitionActive) {
                        currentRecognition.start();
                    }
                }, 1000);
            }
            return;
        }
        
        let errorMsg = 'Erreur de reconnaissance vocale: ';
        switch(event.error) {
            case 'network':
                errorMsg += 'Problème de connexion réseau';
                break;
            case 'not-allowed':
                errorMsg += 'Accès au microphone refusé';
                break;
            case 'audio-capture':
                errorMsg += 'Microphone non disponible';
                break;
            default:
                errorMsg += event.error;
        }
        
        console.error(errorMsg);
        alert(errorMsg);
        resetVoiceButton();
    };
    
    currentRecognition.onend = () => {
        console.log('🎤 Reconnaissance vocale terminée');
        if (voiceRecognitionActive) {
            // Redémarrer automatiquement si l'utilisateur n'a pas cliqué pour arrêter
            currentRecognition.start();
        }
    };
    
    currentRecognition.start();
}

// Fonction pour arrêter la reconnaissance vocale
function stopVoiceRecognition() {
    if (currentRecognition) {
        currentRecognition.stop();
    }
    
    // Annoncer la désactivation
    speakText('Commande vocale désactivée');
    
    resetVoiceButton();
}

// Réinitialiser le bouton Commande Vocale
function resetVoiceButton() {
    voiceRecognitionActive = false;
    
    if (isConnected) {
        btnVoice.innerHTML = '<span class="btn-icon">🎤</span><span class="btn-label">Commande Vocale</span>';
        btnVoice.classList.remove('voice-active');
        btnVoice.disabled = false;
        btnAllumer.disabled = false;
        btnEteindre.disabled = false;
    }
}

// Vérifier la connexion Firebase au démarrage
firebase.database().ref('.info/connected').on('value', (snap) => {
    if (snap.val() === true) {
        console.log('✅ Firebase backend connecté');
    } else {
        console.log('❌ Firebase backend déconnecté');
    }
});

// Initialiser la lampe comme éteinte
updateLampVisual(false);

console.log('Interface prête ! 🚀');
