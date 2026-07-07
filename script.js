// ============================================================
// script.js — ❤️ كان يا ما كان... رحلة حب
// Logique : progression chapitre par chapitre, sans scores
// ============================================================

'use strict';

// ---------- ÉTAT DU JEU ----------
const state = {
  players: ['القلب الأول', 'القلب الثاني'],
  currentPlayer: 0, // 0 ou 1
  currentChapter: 0, // index dans chapters (0-6)
  currentQuestion: 0, // index dans le chapitre (0-9)
  totalChapters: 7,
  questionsPerChapter: 10,
  isPlaying: false,
  gameComplete: false,
  startTime: null,
  timerInterval: null,
  elapsedTime: 0,
  // Statistiques
  stats: {
    chaptersCompleted: 0,
    questionsAnswered: 0,
    totalTime: 0,
    lastChapter: '-',
  },
  // Paramètres
  settings: {
    music: true,
    sound: true,
    animations: true,
    theme: 'light',
  },
};

// ---------- RÉFÉRENCES DOM ----------
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const screens = {
  home: $('#screen-home'),
  players: $('#screen-players'),
  game: $('#screen-game'),
  rules: $('#screen-rules'),
  stats: $('#screen-stats'),
  settings: $('#screen-settings'),
};

const els = {
  // Accueil
  homeBtns: $$('#screen-home .btn'),
  // Configuration
  form: $('#players-form'),
  inputP1: $('#player1'),
  inputP2: $('#player2'),
  // Jeu
  chapterBadge: $('#chapter-badge'),
  chapterTitle: $('#chapter-title'),
  questionCounter: $('#question-counter'),
  cardPlayer: $('#card-player'),
  cardText: $('#card-text'),
  cardHint: $('#card-hint'),
  cardArea: $('#game-card'),
  progressMsg: $('#progress-message'),
  gameActions: $$('#screen-game .btn-action'),
  // Overlay chapitre
  overlayChapter: $('#overlay-chapter'),
  chapterIcon: $('#chapter-icon'),
  chapterTransitionTitle: $('#chapter-transition-title'),
  chapterTransitionSub: $('#chapter-transition-sub'),
  startChapterBtn: $('[data-action="start-chapter"]'),
  // Overlay fin
  overlayEnd: $('#overlay-end'),
  endMessage: $('#end-message'),
  // Statistiques
  statChapters: $('#stat-chapters'),
  statQuestions: $('#stat-questions'),
  statTime: $('#stat-time'),
  statLastChapter: $('#stat-last-chapter'),
  statPlayer1: $('#stat-player1'),
  statPlayer2: $('#stat-player2'),
  // Paramètres
  settingsForm: $('#settings-form'),
  settingMusic: $('#setting-music'),
  settingSound: $('#setting-sound'),
  settingAnimations: $('#setting-animations'),
  settingTheme: $('#setting-theme'),
  resetGameBtn: $('[data-action="reset-game"]'),
};

// ---------- INITIALISATION ----------
document.addEventListener('DOMContentLoaded', () => {
  loadState();
  applyTheme();
  applySettingsUI();
  setupEventListeners();
  showScreen('home');
  updateStatsUI();
  updatePlayerNamesUI();

  // Si une partie était en cours, on affiche un message
  if (state.isPlaying && !state.gameComplete) {
    // On propose de reprendre ou de recommencer
    if (confirm('🎒 تلقيت رحلة مازالت مكملة... تحب تكمّلها؟')) {
      showScreen('game');
      displayQuestion();
    } else {
      resetGame();
    }
  }
});

// ---------- GESTION DES ÉCRANS ----------
function showScreen(screenId) {
  Object.values(screens).forEach(el => el.classList.remove('active'));
  const target = document.getElementById(`screen-${screenId}`);
  if (target) target.classList.add('active');
  if (screenId === 'game' && state.isPlaying) {
    // Si on revient au jeu, on continue
  }
}

// ---------- ÉVÉNEMENTS ----------
function setupEventListeners() {
  // Tous les boutons avec data-action
  document.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', handleAction);
  });

  // Formulaire joueurs
  els.form.addEventListener('submit', startGame);

  // Paramètres
  els.settingsForm.addEventListener('submit', (e) => {
    e.preventDefault();
    saveSettings();
    showScreen('home');
  });

  // Réinitialisation
  els.resetGameBtn.addEventListener('click', () => {
    if (confirm('تأكد أنك تريد إعادة تعيين الرحلة؟')) {
      resetGame();
      showScreen('home');
    }
  });

  // Plein écran
  document.querySelector('[data-action="fullscreen"]').addEventListener('click', toggleFullscreen);

  // Thème rapide
  document.querySelector('[data-action="theme"]').addEventListener('click', toggleTheme);

  // Bouton "بدا الفصل" dans l'overlay
  els.startChapterBtn.addEventListener('click', () => {
    els.overlayChapter.classList.add('hidden');
    showScreen('game');
    displayQuestion();
    if (!state.isPlaying) {
      state.isPlaying = true;
      startTimer();
    }
    saveState();
  });

  // Clavier : flèche droite ou Entrée pour passer à la question suivante
  document.addEventListener('keydown', (e) => {
    if (!state.isPlaying || state.gameComplete) return;
    if (e.key === 'ArrowRight' || e.key === 'Enter') {
      e.preventDefault();
      nextQuestion();
    }
    if (e.key === 'Escape') {
      // Retour au menu
      if (confirm('تأكد أنك تريد الخروج من الرحلة؟')) {
        showScreen('home');
      }
    }
  });
}

function handleAction(e) {
  const action = e.currentTarget.dataset.action;
  switch (action) {
    case 'play':
      // Vérifier si une partie est en cours
      if (state.isPlaying && !state.gameComplete) {
        if (confirm('🎒 تلقيت رحلة مازالت مكملة... تحب تكمّلها؟')) {
          showScreen('game');
          displayQuestion();
          return;
        }
      }
      showScreen('players');
      break;

    case 'settings':
      showScreen('settings');
      break;

    case 'rules':
      showScreen('rules');
      break;

    case 'stats':
      showScreen('stats');
      updateStatsUI();
      break;

    case 'back-home':
      if (state.isPlaying && !state.gameComplete) {
        if (confirm('تأكد أنك تريد الخروج من الرحلة؟ ستت savegardé تقدمك.')) {
          saveState();
          state.isPlaying = false;
          stopTimer();
          showScreen('home');
        }
      } else {
        showScreen('home');
      }
      break;

    case 'fullscreen':
      toggleFullscreen();
      break;

    case 'theme':
      toggleTheme();
      break;

    case 'reset-game':
      if (confirm('تأكد أنك تريد إعادة تعيين الرحلة؟')) {
        resetGame();
        showScreen('home');
      }
      break;

    case 'play-again':
      resetGame();
      // Retour à la config
      showScreen('players');
      break;

    case 'next':
      nextQuestion();
      break;

    case 'start-chapter':
      // Géré directement par l'écouteur dédié
      break;

    default:
      console.warn('Action non reconnue:', action);
  }
}

// ---------- GESTION DES JOUEURS ----------
function startGame(e) {
  e.preventDefault();
  // Récupérer les noms
  let p1 = els.inputP1.value.trim() || 'القلب الأول 💙';
  let p2 = els.inputP2.value.trim() || 'القلب الثاني ❤️';
  state.players = [p1, p2];
  state.currentPlayer = 0;
  state.currentChapter = 0;
  state.currentQuestion = 0;
  state.gameComplete = false;
  state.isPlaying = false;
  state.elapsedTime = 0;
  state.stats = {
    chaptersCompleted: 0,
    questionsAnswered: 0,
    totalTime: 0,
    lastChapter: '-',
  };

  updatePlayerNamesUI();
  saveState();

  // Afficher la transition du premier chapitre
  showChapterTransition();
}

function updatePlayerNamesUI() {
  els.statPlayer1.textContent = state.players[0];
  els.statPlayer2.textContent = state.players[1];
}

// ---------- CHANGEMENT DE CHAPITRE ----------
function showChapterTransition() {
  const ch = chapters[state.currentChapter];
  if (!ch) {
    // Fin du jeu
    showEndScreen();
    return;
  }

  els.chapterIcon.textContent = ch.icon;
  els.chapterTransitionTitle.textContent = `الفصل ${state.currentChapter + 1}`;
  els.chapterTransitionSub.textContent = ch.title;

  // Cacher l'overlay de fin s'il est visible
  els.overlayEnd.classList.add('hidden');

  // Afficher l'overlay de chapitre
  els.overlayChapter.classList.remove('hidden');

  // Mettre à jour le badge dans le jeu (préparé)
  els.chapterBadge.textContent = `الفصل ${state.currentChapter + 1}`;
  els.chapterTitle.textContent = `${ch.icon} ${ch.title}`;

  saveState();
}

// ---------- AFFICHAGE D'UNE QUESTION ----------
function displayQuestion() {
  const ch = chapters[state.currentChapter];
  if (!ch) {
    // Fin du jeu
    showEndScreen();
    return;
  }

  const qIndex = state.currentQuestion;
  if (qIndex >= ch.questions.length) {
    // Fin du chapitre → passer au suivant
    state.currentChapter++;
    state.currentQuestion = 0;
    state.stats.chaptersCompleted++;
    state.stats.lastChapter = ch.title;

    if (state.currentChapter >= chapters.length) {
      // Fin de tous les chapitres
      showEndScreen();
      return;
    }

    // Afficher la transition vers le prochain chapitre
    showChapterTransition();
    return;
  }

  const question = ch.questions[qIndex];
  const playerName = state.players[state.currentPlayer];

  // Mettre à jour l'UI
  els.cardPlayer.textContent = `دور ${playerName}`;
  els.cardText.textContent = question;
  els.cardHint.textContent = `💭 فكر مليان و جاوب بصدق`;
  els.questionCounter.textContent = `السؤال ${qIndex + 1} / ${ch.questions.length}`;

  // Mise à jour du badge du chapitre
  els.chapterBadge.textContent = `الفصل ${state.currentChapter + 1}`;
  els.chapterTitle.textContent = `${ch.icon} ${ch.title}`;

  // Animation
  if (state.settings.animations) {
    els.cardArea.classList.remove('card-enter');
    void els.cardArea.offsetWidth;
    els.cardArea.classList.add('card-enter');
  }

  // Message de progression
  const totalAnswered = state.stats.questionsAnswered;
  const totalQuestions = chapters.reduce((sum, c) => sum + c.questions.length, 0);
  els.progressMsg.textContent = `💕 ${totalAnswered} / ${totalQuestions} سؤال جاوبت`;

  // Démarrer le timer si ce n'est pas déjà fait
  if (!state.isPlaying && !state.gameComplete) {
    state.isPlaying = true;
    startTimer();
  }

  saveState();
}

// ---------- QUESTION SUIVANTE ----------
function nextQuestion() {
  if (state.gameComplete) return;

  // Marquer la question comme répondue
  state.stats.questionsAnswered++;

  // Passer au joueur suivant
  state.currentPlayer = 1 - state.currentPlayer;

  // Passer à la question suivante
  state.currentQuestion++;

  // Afficher la question suivante (ou le prochain chapitre)
  displayQuestion();

  saveState();
}

// ---------- FIN DE LA ROUTE ----------
function showEndScreen() {
  state.gameComplete = true;
  state.isPlaying = false;
  stopTimer();

  // Mettre à jour les statistiques finales
  state.stats.totalTime = state.elapsedTime;
  state.stats.chaptersCompleted = chapters.length;

  // Afficher l'overlay de fin
  const msg = `كملتو الرحلة الكاملة... ${chapters.length} فصول، ${chapters.reduce((sum, c) => sum + c.questions.length, 0)} سؤال، و قلبين حبّو بعض أكثر. ❤️`;
  els.endMessage.textContent = msg;

  // Ajouter une petite citation
  const quote = document.createElement('p');
  quote.className = 'end-quote';
  quote.textContent = '"وبعد ما اختاروا بعضهم مرة... بقوا كل نهار يعاودوا يختاروا بعضهم من جديد." 🤍';
  els.endMessage.parentNode.insertBefore(quote, els.endMessage.nextSibling);

  els.overlayEnd.classList.remove('hidden');

  // Confettis
  if (state.settings.animations) {
    launchConfetti();
  }

  saveState();
  updateStatsUI();
}

// ---------- TIMER ----------
function startTimer() {
  state.startTime = Date.now() - state.elapsedTime * 1000;
  state.timerInterval = setInterval(() => {
    state.elapsedTime = Math.floor((Date.now() - state.startTime) / 1000);
    // Mettre à jour les stats si nécessaire
  }, 1000);
}

function stopTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
  // Sauvegarder le temps écoulé
  if (state.startTime) {
    state.elapsedTime = Math.floor((Date.now() - state.startTime) / 1000);
  }
}

// ---------- STATISTIQUES ----------
function updateStatsUI() {
  const stats = state.stats;
  const totalChapters = chapters.length;
  els.statChapters.textContent = `${stats.chaptersCompleted} / ${totalChapters}`;
  els.statQuestions.textContent = stats.questionsAnswered;

  const time = stats.totalTime || state.elapsedTime || 0;
  const mins = Math.floor(time / 60);
  const secs = time % 60;
  els.statTime.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  els.statLastChapter.textContent = stats.lastChapter || '-';
  els.statPlayer1.textContent = state.players[0] || '-';
  els.statPlayer2.textContent = state.players[1] || '-';
}

// ---------- PARAMÈTRES ----------
function applySettingsUI() {
  const s = state.settings;
  els.settingMusic.checked = s.music;
  els.settingSound.checked = s.sound;
  els.settingAnimations.checked = s.animations;
  els.settingTheme.checked = (s.theme === 'dark');
}

function saveSettings() {
  state.settings.music = els.settingMusic.checked;
  state.settings.sound = els.settingSound.checked;
  state.settings.animations = els.settingAnimations.checked;
  state.settings.theme = els.settingTheme.checked ? 'dark' : 'light';
  applyTheme();
  saveState();
}

function applyTheme() {
  const theme = state.settings.theme;
  document.documentElement.setAttribute('data-theme', theme);
  const themeBtn = document.querySelector('[data-action="theme"]');
  if (theme === 'dark') {
    themeBtn.innerHTML = '☀️ وضع نهار';
  } else {
    themeBtn.innerHTML = '🌙 وضع ليلي';
  }
}

function toggleTheme() {
  state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
  applyTheme();
  els.settingTheme.checked = (state.settings.theme === 'dark');
  saveState();
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(() => {});
  } else {
    document.exitFullscreen().catch(() => {});
  }
}

// ---------- RÉINITIALISATION ----------
function resetGame() {
  stopTimer();
  state.isPlaying = false;
  state.gameComplete = false;
  state.currentChapter = 0;
  state.currentQuestion = 0;
  state.currentPlayer = 0;
  state.elapsedTime = 0;
  state.stats = {
    chaptersCompleted: 0,
    questionsAnswered: 0,
    totalTime: 0,
    lastChapter: '-',
  };
  els.overlayEnd.classList.add('hidden');
  els.overlayChapter.classList.add('hidden');
  updateStatsUI();
  saveState();
}

// ---------- CONFETTIS ----------
function launchConfetti() {
  const container = document.createElement('div');
  container.className = 'confetti-container';
  document.body.appendChild(container);

  const colors = ['#FF4D6D', '#FF758F', '#FFD166', '#06D6A0', '#118AB2', '#EF476F', '#FFD700'];
  for (let i = 0; i < 80; i++) {
    const el = document.createElement('div');
    el.className = `confetti color-${Math.floor(Math.random() * 7) + 1}`;
    el.style.left = Math.random() * 100 + '%';
    el.style.animationDuration = (Math.random() * 2.5 + 1.5) + 's';
    el.style.animationDelay = (Math.random() * 2) + 's';
    el.style.width = (Math.random() * 8 + 4) + 'px';
    el.style.height = (Math.random() * 8 + 4) + 'px';
    container.appendChild(el);
  }

  setTimeout(() => container.remove(), 5000);
}

// ---------- PERSISTANCE (localStorage) ----------
function saveState() {
  try {
    const data = {
      players: state.players,
      currentPlayer: state.currentPlayer,
      currentChapter: state.currentChapter,
      currentQuestion: state.currentQuestion,
      isPlaying: state.isPlaying,
      gameComplete: state.gameComplete,
      elapsedTime: state.elapsedTime,
      stats: state.stats,
      settings: state.settings,
    };
    localStorage.setItem('kaneYaMaKaneState', JSON.stringify(data));
  } catch (e) {
    console.warn('Erreur sauvegarde:', e);
  }
}

function loadState() {
  try {
    const raw = localStorage.getItem('kaneYaMaKaneState');
    if (!raw) return;
    const data = JSON.parse(raw);
    Object.assign(state, data);

    // Mettre à jour les champs du formulaire
    if (data.players) {
      els.inputP1.value = data.players[0] || '';
      els.inputP2.value = data.players[1] || '';
    }
    applySettingsUI();
    applyTheme();
    updatePlayerNamesUI();

    // Si la partie était en cours mais terminée, on reset partiellement
    if (state.gameComplete) {
      state.isPlaying = false;
    }
  } catch (e) {
    console.warn('Erreur chargement état:', e);
  }
}

// ---------- NETTOYAGE ----------
console.log('✅ script.js chargé avec succès');
console.log(`📚 ${chapters.length} chapitres disponibles`);