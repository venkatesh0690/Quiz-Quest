/**
 * QuizQuest - Main Application Logic
 * Implements a state-driven Single Page Application (SPA).
 * Features a Web Audio API synthesized sound generator,
 * LocalStorage high score system, and a dynamic canvas-based confetti loop.
 */

// ==========================================================================
// GAME STATE
// ==========================================================================
const state = {
    // User configuration
    username: "Guest Challenger",
    avatar: "🚀",
    category: "technology",
    difficulty: "beginner",
    mode: "classic", // 'classic' or 'survival'

    // Active quiz tracking
    questions: [], // 10 questions selected for the session
    currentQuestionIndex: 0,
    score: 0,
    streak: 0,
    lives: 3,
    timer: 0,
    timerInterval: null,
    
    // Session results
    answersHistory: [], // Details of answers in this round
    
    // Sound & Theme preferences
    soundEnabled: true,
    theme: "dark" // "dark" or "light"
};

// Mode Configs
const DIFFICULTY_CONFIG = {
    beginner: { timeLimit: 20, pointsBase: 100 },
    experienced: { timeLimit: 15, pointsBase: 200 },
    expert: { timeLimit: 10, pointsBase: 300 }
};

// ==========================================================================
// DOM ELEMENT CACHE
// ==========================================================================
const DOM = {
    // Screens
    screens: {
        setup: document.getElementById("screen-setup"),
        quiz: document.getElementById("screen-quiz"),
        results: document.getElementById("screen-results"),
        review: document.getElementById("screen-review")
    },
    
    // Header controls
    themeToggle: document.getElementById("btn-theme-toggle"),
    soundToggle: document.getElementById("btn-sound-toggle"),
    leaderboardToggle: document.getElementById("btn-leaderboard-toggle"),
    
    // Setup inputs
    inputUsername: document.getElementById("input-username"),
    avatarOptions: document.querySelectorAll(".avatar-option"),
    categoryCards: document.querySelectorAll(".category-card"),
    difficultyBtns: document.querySelectorAll(".diff-btn"),
    modeBtns: document.querySelectorAll(".mode-btn"),
    btnStartGame: document.getElementById("btn-start-game"),
    
    // Gameplay HUD
    hudAvatar: document.getElementById("hud-avatar"),
    hudUsername: document.getElementById("hud-username"),
    hudStreakContainer: document.getElementById("hud-streak-container"),
    hudStreakCount: document.getElementById("hud-streak-count"),
    hudLivesContainer: document.getElementById("hud-lives-container"),
    hudScore: document.getElementById("hud-score"),
    hudCategoryBadge: document.getElementById("hud-category-badge"),
    
    // Gameplay Timer
    timerText: document.getElementById("timer-text"),
    timerCircle: document.querySelector(".progress-ring__circle"),
    
    // Gameplay Progress
    progressBar: document.getElementById("quiz-progress-bar"),
    progressText: document.getElementById("quiz-progress-text"),
    
    // Question Card
    badgeDifficulty: document.getElementById("badge-difficulty"),
    questionText: document.getElementById("question-text"),
    optionsGrid: document.getElementById("options-grid"),
    optionButtons: document.querySelectorAll(".option-btn"),
    
    // Explanation Panel
    explanationPanel: document.getElementById("explanation-panel"),
    statusCorrectIcon: document.getElementById("status-icon-correct"),
    statusWrongIcon: document.getElementById("status-icon-wrong"),
    explanationTitle: document.getElementById("explanation-title"),
    explanationText: document.getElementById("explanation-text-content"),
    btnNextQuestion: document.getElementById("btn-next-question"),
    
    // Results elements
    resultScore: document.getElementById("result-score"),
    resultAccuracy: document.getElementById("result-accuracy"),
    resultCorrectCount: document.getElementById("result-correct-count"),
    resultStreak: document.getElementById("result-streak"),
    badgeIconPerformance: document.getElementById("badge-icon-performance"),
    badgeTitlePerformance: document.getElementById("badge-title-performance"),
    badgeDescPerformance: document.getElementById("badge-desc-performance"),
    btnReviewAnswers: document.getElementById("btn-review-answers"),
    btnRestartSetup: document.getElementById("btn-restart-setup"),
    btnGoHome: document.getElementById("btn-go-home"),
    confettiCanvas: document.getElementById("confetti-canvas"),
    
    // Review elements
    btnReviewBack: document.getElementById("btn-review-back"),
    reviewListContainer: document.getElementById("review-list-container"),
    
    // Leaderboard Modal
    modalLeaderboard: document.getElementById("modal-leaderboard"),
    btnCloseModal: document.getElementById("btn-close-modal"),
    leaderboardList: document.getElementById("leaderboard-list"),
    btnClearScores: document.getElementById("btn-clear-scores")
};

// ==========================================================================
// SOUND SYSTEM (Web Audio API Synthesizer)
// ==========================================================================
const AudioFX = {
    ctx: null,

    init() {
        if (!this.ctx) {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        }
    },

    play(type) {
        if (!state.soundEnabled) return;
        this.init();
        if (this.ctx.state === "suspended") {
            this.ctx.resume();
        }

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        const now = this.ctx.currentTime;

        switch (type) {
            case "click":
                // Quick wooden click
                osc.type = "sine";
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.exponentialRampToValueAtTime(100, now + 0.08);
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.08);
                osc.start(now);
                osc.stop(now + 0.08);
                break;

            case "correct":
                // Ascending major chord (C-E-G-C)
                const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
                notes.forEach((freq, idx) => {
                    const noteOsc = this.ctx.createOscillator();
                    const noteGain = this.ctx.createGain();
                    noteOsc.connect(noteGain);
                    noteGain.connect(this.ctx.destination);
                    
                    noteOsc.type = "triangle";
                    noteOsc.frequency.setValueAtTime(freq, now + idx * 0.06);
                    noteGain.gain.setValueAtTime(0, now);
                    noteGain.gain.linearRampToValueAtTime(0.15, now + idx * 0.06 + 0.02);
                    noteGain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.06 + 0.3);
                    
                    noteOsc.start(now + idx * 0.06);
                    noteOsc.stop(now + idx * 0.06 + 0.35);
                });
                break;

            case "wrong":
                // Harsh low sound sliding down
                osc.type = "sawtooth";
                osc.frequency.setValueAtTime(180, now);
                osc.frequency.linearRampToValueAtTime(90, now + 0.35);
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);
                osc.start(now);
                osc.stop(now + 0.36);
                break;

            case "tick":
                // Standard clock tick
                osc.type = "sine";
                osc.frequency.setValueAtTime(800, now);
                gain.gain.setValueAtTime(0.05, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
                osc.start(now);
                osc.stop(now + 0.05);
                break;

            case "warning":
                // High warning beep
                osc.type = "square";
                osc.frequency.setValueAtTime(1200, now);
                gain.gain.setValueAtTime(0.1, now);
                gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                osc.start(now);
                osc.stop(now + 0.11);
                break;

            case "victory":
                // Rich ascending chords
                const chords = [
                    [261.63, 329.63, 392.00], // C4, E4, G4
                    [349.23, 440.00, 523.25], // F4, A4, C5
                    [392.00, 493.88, 587.33], // G4, B4, D5
                    [523.25, 659.25, 783.99, 1046.50] // C5, E5, G5, C6
                ];
                chords.forEach((chord, step) => {
                    chord.forEach((freq) => {
                        const noteOsc = this.ctx.createOscillator();
                        const noteGain = this.ctx.createGain();
                        noteOsc.connect(noteGain);
                        noteGain.connect(this.ctx.destination);
                        
                        noteOsc.type = "sine";
                        noteOsc.frequency.setValueAtTime(freq, now + step * 0.2);
                        noteGain.gain.setValueAtTime(0, now);
                        noteGain.gain.linearRampToValueAtTime(0.1, now + step * 0.2 + 0.05);
                        noteGain.gain.exponentialRampToValueAtTime(0.005, now + step * 0.2 + 0.6);
                        
                        noteOsc.start(now + step * 0.2);
                        noteOsc.stop(now + step * 0.2 + 0.75);
                    });
                });
                break;
        }
    }
};

// ==========================================================================
// THEME & SOUND CONTROLLERS
// ==========================================================================
function initSettings() {
    // Load preferences
    const savedTheme = localStorage.getItem("qq_theme");
    const savedSound = localStorage.getItem("qq_sound");

    if (savedTheme === "light") {
        document.body.classList.add("light-theme");
        state.theme = "light";
        DOM.themeToggle.querySelector(".sun-icon").classList.add("hidden");
        DOM.themeToggle.querySelector(".moon-icon").classList.remove("hidden");
    }

    if (savedSound === "false") {
        state.soundEnabled = false;
        DOM.soundToggle.querySelector(".sound-on").classList.add("hidden");
        DOM.soundToggle.querySelector(".sound-off").classList.remove("hidden");
    }

    // Theme listener
    DOM.themeToggle.addEventListener("click", () => {
        AudioFX.play("click");
        if (state.theme === "dark") {
            document.body.classList.add("light-theme");
            state.theme = "light";
            localStorage.setItem("qq_theme", "light");
            DOM.themeToggle.querySelector(".sun-icon").classList.add("hidden");
            DOM.themeToggle.querySelector(".moon-icon").classList.remove("hidden");
        } else {
            document.body.classList.remove("light-theme");
            state.theme = "dark";
            localStorage.setItem("qq_theme", "dark");
            DOM.themeToggle.querySelector(".sun-icon").classList.remove("hidden");
            DOM.themeToggle.querySelector(".moon-icon").classList.add("hidden");
        }
    });

    // Sound listener
    DOM.soundToggle.addEventListener("click", () => {
        state.soundEnabled = !state.soundEnabled;
        localStorage.setItem("qq_sound", state.soundEnabled);
        
        if (state.soundEnabled) {
            DOM.soundToggle.querySelector(".sound-on").classList.remove("hidden");
            DOM.soundToggle.querySelector(".sound-off").classList.add("hidden");
            AudioFX.play("click");
        } else {
            DOM.soundToggle.querySelector(".sound-on").classList.add("hidden");
            DOM.soundToggle.querySelector(".sound-off").classList.remove("hidden");
        }
    });
}

// ==========================================================================
// SPA NAVIGATION
// ==========================================================================
function switchScreen(screenName) {
    Object.values(DOM.screens).forEach(screen => screen.classList.remove("active"));
    DOM.screens[screenName].classList.add("active");
    window.scrollTo(0, 0);
}

// ==========================================================================
// SETUP SCREEN ACTIONS
// ==========================================================================
function initSetupScreen() {
    // Username input listener
    DOM.inputUsername.addEventListener("change", (e) => {
        state.username = e.target.value.trim() || "Guest Challenger";
    });

    // Avatar pickers
    DOM.avatarOptions.forEach(opt => {
        opt.addEventListener("click", () => {
            AudioFX.play("click");
            DOM.avatarOptions.forEach(o => o.classList.remove("active"));
            opt.classList.add("active");
            state.avatar = opt.dataset.avatar;
        });
    });

    // Category cards
    DOM.categoryCards.forEach(card => {
        card.addEventListener("click", () => {
            AudioFX.play("click");
            DOM.categoryCards.forEach(c => c.classList.remove("active"));
            card.classList.add("active");
            state.category = card.dataset.category;
        });
    });

    // Difficulty selectors
    DOM.difficultyBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            AudioFX.play("click");
            DOM.difficultyBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            state.difficulty = btn.dataset.difficulty;
        });
    });

    // Mode selectors
    DOM.modeBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            AudioFX.play("click");
            DOM.modeBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            state.mode = btn.dataset.mode;
        });
    });

    // Start Button
    DOM.btnStartGame.addEventListener("click", () => {
        AudioFX.play("click");
        startQuizSession();
    });
}

// ==========================================================================
// QUIZ GAMEPLAY LOGIC
// ==========================================================================
function startQuizSession() {
    // 1. Gather configured data
    state.username = DOM.inputUsername.value.trim() || "Guest Challenger";
    
    // 2. Fetch category questions & randomize
    const pool = QUIZ_QUESTIONS[state.category][state.difficulty];
    
    // Select 10 random questions from the pool
    const shuffled = [...pool].sort(() => 0.5 - Math.random());
    state.questions = shuffled.slice(0, 10);
    
    // 3. Reset scores & HUD parameters
    state.currentQuestionIndex = 0;
    state.score = 0;
    state.streak = 0;
    state.lives = 3;
    state.answersHistory = [];
    
    // 4. Bind parameters to HUD
    DOM.hudUsername.textContent = state.username;
    DOM.hudAvatar.textContent = state.avatar;
    DOM.hudScore.textContent = "0";
    DOM.hudStreakContainer.classList.add("hidden");
    DOM.hudCategoryBadge.textContent = state.category.replace("_", " ");
    
    if (state.mode === "survival") {
        DOM.hudLivesContainer.classList.remove("hidden");
        updateLivesHUD();
    } else {
        DOM.hudLivesContainer.classList.add("hidden");
    }
    
    // 5. Present screen
    switchScreen("quiz");
    
    // 6. Load first question
    loadQuestion();
}

function updateLivesHUD() {
    const hearts = DOM.hudLivesContainer.querySelectorAll(".heart");
    hearts.forEach((heart, index) => {
        if (index < state.lives) {
            heart.classList.add("active");
        } else {
            heart.classList.remove("active");
        }
    });
}

function loadQuestion() {
    // Reset state for new question
    clearInterval(state.timerInterval);
    DOM.explanationPanel.classList.add("hidden");
    
    const qData = state.questions[state.currentQuestionIndex];
    const conf = DIFFICULTY_CONFIG[state.difficulty];
    state.timer = conf.timeLimit;
    
    // Render question strings
    DOM.badgeDifficulty.textContent = state.difficulty;
    DOM.badgeDifficulty.className = `badge difficulty-badge ${state.difficulty}`;
    DOM.questionText.textContent = qData.question;
    
    // Reset options buttons
    DOM.optionButtons.forEach((btn, idx) => {
        btn.className = "option-btn";
        btn.querySelector(".option-text").textContent = qData.options[idx];
        btn.dataset.index = idx;
        
        // Remove older click events
        btn.onclick = () => handleAnswerSubmission(idx);
    });
    
    // Update progress numbers
    const progressPercent = ((state.currentQuestionIndex) / state.questions.length) * 100;
    DOM.progressBar.style.width = `${progressPercent}%`;
    DOM.progressText.textContent = `Question ${state.currentQuestionIndex + 1} of ${state.questions.length}`;
    
    // Start radial timer
    initTimerRadial();
    startTimer();
}

// Radial SVG Timer Helper
let circumference = 2 * Math.PI * 24; // r = 24
function initTimerRadial() {
    DOM.timerCircle.style.strokeDasharray = `${circumference} ${circumference}`;
    DOM.timerCircle.style.strokeDashoffset = 0;
    DOM.timerCircle.style.stroke = "#22c55e"; // Reset color
    DOM.timerText.textContent = state.timer;
}

function startTimer() {
    const timeMax = DIFFICULTY_CONFIG[state.difficulty].timeLimit;
    
    state.timerInterval = setInterval(() => {
        state.timer--;
        DOM.timerText.textContent = state.timer;
        
        // Calculate radial circumference percentage
        const progress = state.timer / timeMax;
        const offset = circumference - (progress * circumference);
        DOM.timerCircle.style.strokeDashoffset = offset;
        
        // Warning sound & colors
        if (state.timer <= 3 && state.timer > 0) {
            DOM.timerCircle.style.stroke = "#ef4444"; // Danger red
            AudioFX.play("warning");
        } else {
            AudioFX.play("tick");
        }

        if (state.timer <= 0) {
            clearInterval(state.timerInterval);
            handleAnswerSubmission(-1); // Timeout failure
        }
    }, 1000);
}

function handleAnswerSubmission(selectedIdx) {
    clearInterval(state.timerInterval);
    
    const qData = state.questions[state.currentQuestionIndex];
    const isCorrect = selectedIdx === qData.correct;
    
    // Track stats
    state.answersHistory.push({
        question: qData.question,
        options: qData.options,
        correctIdx: qData.correct,
        selectedIdx: selectedIdx,
        explanation: qData.explanation
    });

    // Disable all option buttons
    DOM.optionButtons.forEach(btn => btn.classList.add("disabled"));
    
    if (isCorrect) {
        AudioFX.play("correct");
        DOM.optionButtons[selectedIdx].classList.add("correct");
        
        // Points Calculation
        // base_points + (remaining_time * factor) * streak_multiplier
        const conf = DIFFICULTY_CONFIG[state.difficulty];
        state.streak++;
        
        const streakBonus = Math.min(2.0, 1.0 + (state.streak - 1) * 0.1);
        const timeBonus = state.timer * (conf.pointsBase * 0.05); // 5% base points per second
        const pointsAwarded = Math.round((conf.pointsBase + timeBonus) * streakBonus);
        
        state.score += pointsAwarded;
        DOM.hudScore.textContent = state.score;
        
        // Update streak hud
        DOM.hudStreakCount.textContent = state.streak;
        if (state.streak >= 2) {
            DOM.hudStreakContainer.classList.remove("hidden");
        }
        
        // Show correct explanation overlay
        showExplanationPanel(true, qData);
        
    } else {
        AudioFX.play("wrong");
        
        // Highlight wrong button
        if (selectedIdx !== -1) {
            DOM.optionButtons[selectedIdx].classList.add("wrong");
        }
        // Highlight correct button
        DOM.optionButtons[qData.correct].classList.add("correct");
        
        // Broken streak
        state.streak = 0;
        DOM.hudStreakContainer.classList.add("hidden");
        
        if (state.mode === "survival") {
            state.lives--;
            updateLivesHUD();
        }
        
        showExplanationPanel(false, qData, selectedIdx === -1);
    }
}

function showExplanationPanel(isCorrect, questionData, isTimeout = false) {
    if (isCorrect) {
        DOM.explanationTitle.textContent = "Splendid! Correct Answer.";
        DOM.explanationTitle.style.color = "var(--color-success)";
        DOM.statusCorrectIcon.classList.remove("hidden");
        DOM.statusWrongIcon.classList.add("hidden");
    } else {
        DOM.explanationTitle.textContent = isTimeout ? "Time Expired!" : "Whoops! Incorrect Answer.";
        DOM.explanationTitle.style.color = "var(--color-danger)";
        DOM.statusCorrectIcon.classList.add("hidden");
        DOM.statusWrongIcon.classList.remove("hidden");
    }
    
    DOM.explanationText.textContent = questionData.explanation;
    DOM.explanationPanel.classList.remove("hidden");
    
    // Check if game over condition met (survival mode out of lives)
    if (state.mode === "survival" && state.lives <= 0) {
        DOM.btnNextQuestion.querySelector("span").textContent = "View Results";
        DOM.btnNextQuestion.onclick = () => finishSession();
    } else if (state.currentQuestionIndex === state.questions.length - 1) {
        DOM.btnNextQuestion.querySelector("span").textContent = "Finish Quiz";
        DOM.btnNextQuestion.onclick = () => finishSession();
    } else {
        DOM.btnNextQuestion.querySelector("span").textContent = "Continue";
        DOM.btnNextQuestion.onclick = () => {
            AudioFX.play("click");
            state.currentQuestionIndex++;
            loadQuestion();
        };
    }
}

// ==========================================================================
// RESULTS SCREEN LOGIC
// ==========================================================================
function finishSession() {
    AudioFX.play("victory");
    
    // Save to high score board
    saveHighScore();
    
    // Render statistical details
    const correctCount = state.answersHistory.filter(a => a.selectedIdx === a.correctIdx).length;
    const accuracy = Math.round((correctCount / state.answersHistory.length) * 100) || 0;
    
    DOM.resultScore.textContent = state.score;
    DOM.resultAccuracy.textContent = `${accuracy}%`;
    DOM.resultCorrectCount.textContent = `${correctCount} / ${state.questions.length}`;
    
    // Find highest streak reached during session
    let maxStreak = 0;
    let currentTempStreak = 0;
    state.answersHistory.forEach(a => {
        if (a.selectedIdx === a.correctIdx) {
            currentTempStreak++;
            if (currentTempStreak > maxStreak) maxStreak = currentTempStreak;
        } else {
            currentTempStreak = 0;
        }
    });
    DOM.resultStreak.textContent = `${maxStreak} 🔥`;
    
    // Define dynamic badges feedback
    setPerformanceFeedback(accuracy);
    
    // Trigger screen switch
    switchScreen("results");
    
    // Trigger Canvas confetti
    startConfettiShower();
}

function setPerformanceFeedback(accuracy) {
    let icon, title, desc;
    if (accuracy >= 90) {
        icon = "🎓";
        title = "Omniscient Sage";
        desc = `Phenomenal performance, ${state.username}! You've demonstrated complete mastery over this topic.`;
    } else if (accuracy >= 70) {
        icon = "🏆";
        title = "Knowledge Knight";
        desc = `Excellent work, ${state.username}! Highly analytical mind and fast processing skills.`;
    } else if (accuracy >= 45) {
        icon = "🛡️";
        title = "Insightful Scout";
        desc = `Well played, ${state.username}. Good foundational facts, just practice a bit more to scale up.`;
    } else {
        icon = "⚓";
        title = "Novice Challenger";
        desc = `Keep learning, ${state.username}! Review your mistakes to cement these facts.`;
    }
    
    DOM.badgeIconPerformance.textContent = icon;
    DOM.badgeTitlePerformance.textContent = title;
    DOM.badgeDescPerformance.textContent = desc;
}

// ==========================================================================
// CONFETTI CANVAS EFFECT
// ==========================================================================
let confettiActive = false;
let confettiAnimationId = null;
function startConfettiShower() {
    const canvas = DOM.confettiCanvas;
    const ctx = canvas.getContext("2d");
    
    canvas.width = canvas.parentElement.offsetWidth;
    canvas.height = canvas.parentElement.offsetHeight;
    
    const colors = ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b", "#ec4899", "#06b6d4"];
    const particles = [];
    
    // Confetti Blaster: Launch particles from bottom corners
    // Left blaster (x = 0, y = height), pointing up-right
    // Right blaster (x = width, y = height), pointing up-left
    
    function createParticle(side) {
        const isLeft = side === "left";
        const x = isLeft ? 0 : canvas.width;
        const y = canvas.height;
        
        // Random angle around 45 degrees up (in radians)
        // Left goes up-right: -45 deg +/- 15 deg (-30 to -60 deg)
        // Right goes up-left: -135 deg +/- 15 deg (-120 to -150 deg)
        const baseAngle = isLeft ? -Math.PI / 4 : -3 * Math.PI / 4;
        const angle = baseAngle + (Math.random() * 0.4 - 0.2); 
        const speed = Math.random() * 12 + 10; // High speed launch
        
        return {
            x: x,
            y: y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            r: Math.random() * 5 + 4,
            color: colors[Math.floor(Math.random() * colors.length)],
            tilt: Math.random() * 10 - 5,
            tiltAngleIncremental: Math.random() * 0.08 + 0.03,
            tiltAngle: 0,
            opacity: 1
        };
    }
    
    // Spawn initial burst of particles
    for (let i = 0; i < 75; i++) {
        particles.push(createParticle("left"));
        particles.push(createParticle("right"));
    }
    
    confettiActive = true;
    let frames = 0;
    
    function draw() {
        if (!confettiActive) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Slowly stream in some extra trailing particles for the first 120 frames
        if (frames < 120 && frames % 2 === 0) {
            particles.push(createParticle("left"));
            particles.push(createParticle("right"));
        }
        frames++;
        
        particles.forEach((p, idx) => {
            // Apply physics: gravity + air resistance
            p.vy += 0.28; // Gravity pulling down
            p.vx *= 0.985; // Air resistance horizontal
            p.vy *= 0.985; // Air resistance vertical
            
            p.x += p.vx;
            p.y += p.vy;
            
            p.tiltAngle += p.tiltAngleIncremental;
            p.tilt = Math.sin(p.tiltAngle) * 12;
            
            // Fade out when falling near the bottom
            if (p.y > canvas.height * 0.7) {
                p.opacity -= 0.02;
            }
            
            if (p.opacity > 0) {
                ctx.beginPath();
                ctx.save();
                ctx.globalAlpha = p.opacity;
                ctx.lineWidth = p.r;
                ctx.strokeStyle = p.color;
                ctx.moveTo(p.x + p.tilt + p.r / 2, p.y);
                ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r / 2);
                ctx.stroke();
                ctx.restore();
            }
        });
        
        // Filter out dead/invisible particles
        const activeParticles = particles.filter(p => p.opacity > 0 && p.y < canvas.height + 20 && p.x > -20 && p.x < canvas.width + 20);
        particles.length = 0;
        particles.push(...activeParticles);
        
        if (particles.length > 0) {
            confettiAnimationId = requestAnimationFrame(draw);
        } else {
            confettiActive = false;
        }
    }
    
    draw();
    
    // Stop confetti after 6 seconds
    setTimeout(() => {
        confettiActive = false;
        cancelAnimationFrame(confettiAnimationId);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }, 6000);
}

// ==========================================================================
// REVIEW SCREEN LOGIC
// ==========================================================================
function populateReviewList() {
    DOM.reviewListContainer.innerHTML = "";
    
    state.answersHistory.forEach((ans, index) => {
        const card = document.createElement("div");
        card.className = "card review-card animate-fade-in";
        card.style.animationDelay = `${index * 0.05}s`;
        
        const isUserCorrect = ans.selectedIdx === ans.correctIdx;
        
        // Question number & status
        const qNum = document.createElement("div");
        qNum.className = "review-q-num";
        qNum.textContent = `Question ${index + 1} • ${isUserCorrect ? 'Correct' : ans.selectedIdx === -1 ? 'Timeout' : 'Incorrect'}`;
        qNum.style.color = isUserCorrect ? 'var(--color-success)' : 'var(--color-danger)';
        
        const qTitle = document.createElement("div");
        qTitle.className = "review-q-title";
        qTitle.textContent = ans.question;
        
        // Option columns container
        const optionsDiv = document.createElement("div");
        optionsDiv.className = "review-options";
        
        ans.options.forEach((optText, oIdx) => {
            const optItem = document.createElement("div");
            optItem.className = "review-option-item";
            optItem.innerHTML = `<strong>${String.fromCharCode(65 + oIdx)}:</strong> ${optText}`;
            
            if (oIdx === ans.correctIdx) {
                optItem.classList.add("correct");
            } else if (oIdx === ans.selectedIdx) {
                optItem.classList.add("wrong");
            }
            
            optionsDiv.appendChild(optItem);
        });
        
        // Explanation
        const expDiv = document.createElement("div");
        expDiv.className = "review-explanation";
        expDiv.innerHTML = `<strong>Explanation:</strong> ${ans.explanation}`;
        
        // Append all elements
        card.appendChild(qNum);
        card.appendChild(qTitle);
        card.appendChild(optionsDiv);
        card.appendChild(expDiv);
        
        DOM.reviewListContainer.appendChild(card);
    });
}

// ==========================================================================
// LOCAL LEADERBOARD SYSTEM
// ==========================================================================
function saveHighScore() {
    const records = JSON.parse(localStorage.getItem("qq_leaderboard") || "{}");
    const key = `${state.category}_${state.difficulty}`;
    
    // Check if score is higher than saved record
    const existing = records[key] ? records[key].score : 0;
    if (state.score > existing) {
        records[key] = {
            username: state.username,
            score: state.score,
            date: new Date().toLocaleDateString()
        };
        localStorage.setItem("qq_leaderboard", JSON.stringify(records));
    }
}

function showLeaderboardModal() {
    DOM.leaderboardList.innerHTML = "";
    const records = JSON.parse(localStorage.getItem("qq_leaderboard") || "{}");
    
    const categories = ["technology", "business", "indian_news", "health", "exercise", "general_knowledge", "companies", "stock_market", "softwares", "hardware"];
    const difficulties = ["beginner", "experienced", "expert"];
    
    let entriesFound = false;

    categories.forEach(cat => {
        difficulties.forEach(diff => {
            const key = `${cat}_${diff}`;
            if (records[key]) {
                entriesFound = true;
                const item = document.createElement("div");
                item.className = "leaderboard-item";
                
                const catLabel = cat.replace("_", " ");
                item.innerHTML = `
                    <div class="leaderboard-cat">
                        <span>🏆</span>
                        <div>
                            <div style="font-weight: 700; text-transform: capitalize;">${catLabel}</div>
                            <div style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase;">${diff} • ${records[key].username}</div>
                        </div>
                    </div>
                    <div class="leaderboard-score">${records[key].score} pts</div>
                `;
                DOM.leaderboardList.appendChild(item);
            }
        });
    });

    if (!entriesFound) {
        DOM.leaderboardList.innerHTML = `
            <div style="text-align: center; color: var(--text-muted); padding: 20px 0; font-size: 0.9rem;">
                No high scores recorded yet. Be the first to register a record!
            </div>
        `;
    }
    
    DOM.modalLeaderboard.classList.remove("hidden");
    DOM.modalLeaderboard.style.opacity = 1;
}

function closeLeaderboardModal() {
    DOM.modalLeaderboard.style.opacity = 0;
    setTimeout(() => {
        DOM.modalLeaderboard.classList.add("hidden");
    }, 300);
}

function clearAllHighScores() {
    if (confirm("Are you sure you want to delete all local high scores? This action cannot be undone.")) {
        localStorage.removeItem("qq_leaderboard");
        showLeaderboardModal(); // Refresh view
    }
}

// ==========================================================================
// APP INITIALIZATION
// ==========================================================================
function init() {
    // Setup Settings (Theme, Sound)
    initSettings();
    
    // Bind Setup screen interactions
    initSetupScreen();
    
    // Bind Results screen actions
    DOM.btnReviewAnswers.addEventListener("click", () => {
        AudioFX.play("click");
        populateReviewList();
        switchScreen("review");
    });
    
    DOM.btnRestartSetup.addEventListener("click", () => {
        AudioFX.play("click");
        switchScreen("setup");
    });

    DOM.btnGoHome.addEventListener("click", () => {
        AudioFX.play("click");
        switchScreen("setup");
    });
    
    // Bind Review screen actions
    DOM.btnReviewBack.addEventListener("click", () => {
        AudioFX.play("click");
        switchScreen("results");
    });
    
    // Leaderboard modal controls
    DOM.leaderboardToggle.addEventListener("click", () => {
        AudioFX.play("click");
        showLeaderboardModal();
    });
    DOM.btnCloseModal.addEventListener("click", () => {
        AudioFX.play("click");
        closeLeaderboardModal();
    });
    DOM.btnClearScores.addEventListener("click", clearAllHighScores);
    
    // Close modal when clicking background overlay
    DOM.modalLeaderboard.addEventListener("click", (e) => {
        if (e.target === DOM.modalLeaderboard) {
            closeLeaderboardModal();
        }
    });

    // Handle ESC key to close modal
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && !DOM.modalLeaderboard.classList.contains("hidden")) {
            closeLeaderboardModal();
        }
    });
}

// Load initialization when DOM ready
document.addEventListener("DOMContentLoaded", init);
