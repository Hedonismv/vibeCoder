// ===== MAGIC BASER - MAIN ENTRY POINT =====
// Точка входа приложения
// Инициализирует игру и UI после загрузки DOM
// Обрабатывает touch-события для мобильных устройств

/**
 * ============================================================================
 * КЛАСС MenuBackground - ДЕМО РЕЖИМ НА ФОНЕ ГЛАВНОГО МЕНЮ
 * ============================================================================
 * 
 * Запускает РЕАЛЬНУЮ игру на фоне меню (не отдельные спрайты).
 * Использует настоящие ассеты: карта, мобы, оружие, эффекты смерти.
 * 
 * Особенности демо-режима:
 * - Бессмертный игрок (invincible = true)
 * - Автоматическое движение к случайным точкам
 * - Много прокаченного оружия 8 уровня (молнии, магические шары и т.д.)
 * - Агрессивный спавн мобов
 * - Без HUD (чистый геймплей)
 * 
 * @class MenuBackground
 */
class MenuBackground {
    
    /**
     * Конструктор - создаёт демо-игру на canvas
     * @param {HTMLCanvasElement} canvas - Canvas для рендера демо
     */
    constructor(canvas) {
        this.canvas = canvas;
        this.demoGame = null;  // Экземпляр реальной Game
        this.running = false;
    }
    
    /**
     * Запуск демо-режима
     * Создаёт реальную Game и запускает её в demoMode
     */
    start() {
        // Уничтожаем старый экземпляр если есть (предотвращает memory leak)
        if (this.demoGame) {
            this.demoGame.destroy();
            this.demoGame = null;
        }
        
        // Создаём новый экземпляр Game для демо
        this.demoGame = new Game(this.canvas);
        
        // Запускаем игру в демо-режиме
        // - demoMode: true - бессмертие, автодвижение, много оружия
        // - imelda - маг с Magic Wand
        // FIX #33: Используем FREE_CHARACTER_ID константу
const charId = (typeof FREE_CHARACTER_ID !== 'undefined') ? FREE_CHARACTER_ID : 'imelda';
        this.demoGame.start(charId, {}, { 
            demoMode: true,
            startWave: 5  // Начинаем с 5 волны для интересности
        });
        
        this.running = true;
        
        console.log('🎬 Demo mode started on menu background');
    }
    
    /**
     * Остановка демо-режима
     */
    stop() {
        this.running = false;
        if (this.demoGame) {
            // Вызываем destroy() для полной очистки ресурсов
            this.demoGame.destroy();
            this.demoGame = null;
        }
        console.log('🛑 Demo mode stopped');
    }
    
    /**
     * Пауза демо (когда меню не активно)
     */
    pause() {
        if (this.demoGame) {
            this.demoGame.isRunning = false;
        }
    }
    
    /**
     * Возобновление демо
     */
    resume() {
        if (this.demoGame && this.running) {
            this.demoGame.isRunning = true;
            this.demoGame.lastTime = performance.now();
            // FIX: Используем globalTimers для отслеживания и очистки
            globalTimers.requestAnimationFrame(this.demoGame.gameLoop);
        }
    }
}

/**
 * Инициализация игры после загрузки DOM
 */
document.addEventListener('DOMContentLoaded', async () => {
    console.log('✨ Magic Baser - Starting...');
    
    // ===== DEV MODE: Skip wallet connection via ?dev URL param =====
    const isDevMode = window.location.search.includes('dev');
    window.IS_DEV_MODE = isDevMode;
    if (isDevMode) {
        console.log('🔧 DEV MODE ENABLED - Skipping wallet connection');
    }
    
    // ===== DEBUG: Reset on ?reset=1 =====
    if (window.location.search.includes('reset=1')) {
        console.log('🔄 Resetting user data...');
        localStorage.removeItem('magicbaser_user');
        localStorage.removeItem('magicbaser_progress_guest');
        // Reload without the parameter
        window.location.href = window.location.origin + window.location.pathname;
        return;
    }
    
    // ===== ИНИЦИАЛИЗАЦИЯ BASE AUTH =====
    await BaseAuth.init();
    
    // ===== SETUP CONNECT BUTTON =====
    setupConnectButton();
    
    // ===== CHECK IF IN BASE.APP OR DEV MODE =====
    // In Base.app, user is already authenticated via SDK - skip Connect
    // In dev mode, skip wallet connection for testing
    if (isDevMode) {
        // ! DEV MODE - skip wallet, auto-unlock imelda
        console.log('🔧 Dev mode - skipping connect, auto-unlocking imelda');
        skipToMainMenu();
    } else if (window.isInMiniApp && window.miniAppContext && window.miniAppContext.user) {
        // Base.app - user already authenticated
        console.log('📱 In Base.app - user authenticated via SDK');
        const context = window.miniAppContext;
        const user = {
            displayName: context.user.displayName || context.user.username,
            username: context.user.username,
            pfpUrl: context.user.pfpUrl
        };
        updateUserProfile(user);
        skipToMainMenu();
    } else {
        // Browser - always show Connect screen
        console.log('🔗 Showing connect screen...');
        // Clear any old saved session to force fresh connect
        // localStorage.removeItem('magicbaser_user'); // Uncomment to force reconnect
    }
    
    // ===== ИНИЦИАЛИЗАЦИЯ ДЕМО-ФОНА МЕНЮ =====
    const menuBgCanvas = document.getElementById('menu-bg-canvas');
    let menuBg = null;
    if (menuBgCanvas) {
        menuBg = new MenuBackground(menuBgCanvas);
        window.menuBg = menuBg;
        // Демо запустится автоматически через ui.showScreen('mainMenu')
    }
    
    // ===== ИНИЦИАЛИЗАЦИЯ ОСНОВНОЙ ИГРЫ =====
    const canvas = document.getElementById('game-canvas');
    
    // Создаём экземпляр игры
    const game = new Game(canvas);
    
    // Создаём UI менеджер
    const ui = new UIManager(game);
    
    // Экспортируем для отладки
    window.game = game;
    window.ui = ui;
    
    console.log('🎮 Game initialized!');
    
    // Показываем главное меню
    ui.showScreen('mainMenu');
    
    // ===== BASE.APP MINI-APP SDK =====
    if (window.FarcasterMiniApp && window.FarcasterMiniApp.actions) {
        try {
            await window.FarcasterMiniApp.actions.ready();
            console.log('📱 Base.app MiniApp SDK ready!');
        } catch (e) {
            console.log('Running outside Base.app context');
        }
    }
    
    // Прелоад эмодзи шрифтов
    preloadEmojis();
    
    // ===== ТЕСТОВЫЕ РЕЖИМЫ (через URL параметры) =====
    
    // Функция для автозапуска тестовых режимов
    const runTestMode = (mode) => {
        globalTimers.setTimeout(() => {
            if (menuBg) menuBg.stop();
            
            if (mode === 'test') {
            ui.selectedCharacterId = 'antonio';
            ui.startGame();
            } else if (mode === 'godmode') {
            ui.testStartWave = 10;
            ui.testEvolutionMode = true;
                ui.selectedCharacterId = 'antonio';
                
                // Максимальные powerUps для godmode - ОПТИМИЗАЦИЯ: for-in
                const maxPowerUps = {};
                for (const id in GAME_DATA.powerUps) {
                    maxPowerUps[id] = GAME_DATA.powerUps[id].maxLevel;
                }
                ui.powerUps = maxPowerUps;
                
                console.log('🔥 GODMODE: Волна 10, все powerUps максимум!');
                ui.startGame();
            } else if (mode.startsWith('wave:')) {
                const waveNum = parseInt(mode.split(':')[1], 10);
                ui.testStartWave = waveNum;
            ui.selectedCharacterId = 'antonio';
            ui.startGame();
    }
        }, 100);
    };
    
    // Проверка параметров URL и запуск после connect (если нужно)
    const pendingTestMode = (() => {
        if (window.location.search.includes('test')) return 'test';
        if (window.location.search.includes('godmode')) return 'godmode';
    const waveMatch = window.location.search.match(/wave=(\d+)/);
        if (waveMatch) return 'wave:' + waveMatch[1];
        return null;
    })();
    
    // Если уже подключены - запускаем сразу
    if (pendingTestMode && !BaseAuth.needsConnection()) {
        runTestMode(pendingTestMode);
    } else if (pendingTestMode) {
        // Сохраняем режим для запуска после connect
        window._pendingTestMode = pendingTestMode;
    }
});

/**
 * Прелоад эмодзи для правильного рендеринга
 */
function preloadEmojis() {
    const emojis = [
        '🧛', '🦇', '💀', '🧟', '👻', '🐺', '🧙‍♀️',
        '🔗', '🪄', '🗡️', '🪓', '✝️', '📕', '🔥', '🧄', '💧', '💠', '⚡', '⭐',
        '🕊️', '🦅', '🕐', '🌿', '💉', '✨', '⚔️', '💫', '📘', '👻', '🌊', '🔮', '🌩️', '🌕', '🦋',
        '🥬', '🛡️', '💔', '🍅', '📒', '🕯️', '🦾', '📿', '👯', '🪽', '🧲', '🍀', '👑', '🎭', '💀', '🍰',
        '💰', '❤️', '💚', '⏱️', '🔵', '👟', '⏳', '🎯', '📈', '🎲', '⏭️', '🚫',
        '🌸', '👁️', '🦀', '📦', '🎁'
    ];
    
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    
    ctx.font = '20px serif';
    // FIX: for-i вместо forEach для лучшей производительности
    for (let i = 0, len = emojis.length; i < len; i++) {
        ctx.fillText(emojis[i], 10, 50);
    }
}

// ===== CONNECT SCREEN LOGIC =====

/**
 * Setup connect button click handlers for both MetaMask and Coinbase
 */
function setupConnectButton() {
    const coinbaseBtn = document.getElementById('btn-connect-coinbase');
    const metamaskBtn = document.getElementById('btn-connect-metamask');
    
    // Fallback for old single button
    const legacyBtn = document.getElementById('btn-connect');
    
    console.log('[Main] Setting up wallet buttons...');
    
    // Generic handler function
    const createHandler = (connectFn, btn, walletName) => {
        let isProcessing = false; // Флаг для предотвращения двойного вызова
        let lastEventTime = 0;    // Время последнего события
        
        return async (e) => {
        e.preventDefault();
            e.stopPropagation();

            // Предотвращаем двойной вызов (click + touchend на мобильных)
    const now = Date.now();
            if (isProcessing || now - lastEventTime < 500) {
                console.log(`[Main] ${walletName} - preventing duplicate event`);
                return;
            }
            lastEventTime = now;
            isProcessing = true;
            
            console.log(`[Main] ${walletName} button clicked!`);
            
            // Show loading state
            btn.classList.add('loading');
            const textEl = btn.querySelector('.connect-text');
            if (textEl) textEl.textContent = 'CONNECTING...';
            
            try {
                console.log(`[Main] Calling ${walletName} connect...`);
                const user = await connectFn();
                console.log(`[Main] ${walletName} connected:`, user);
                
                // Show connected state
                btn.classList.remove('loading');
                btn.classList.add('connected');
                const iconEl = btn.querySelector('.connect-icon');
                if (iconEl) iconEl.textContent = '✓';
                if (textEl) textEl.textContent = 'CONNECTED!';
                
                // Update user profile
                updateUserProfile(user);
                
                // Transition to main menu
                globalTimers.setTimeout(() => {
                    skipToMainMenu();
                }, 800);
                
                console.log('✅ Connected:', user.displayName || user.walletAddress);
                
            } catch (error) {
                console.error(`${walletName} connection failed:`, error);
                btn.classList.remove('loading');
                if (textEl) textEl.textContent = 'TRY AGAIN';
                isProcessing = false; // Разрешаем повторную попытку
            }
        };
    };
    
    // Setup Coinbase button
    if (coinbaseBtn) {
        const handleCoinbase = createHandler(BaseAuth.connectCoinbase, coinbaseBtn, 'Coinbase');
        coinbaseBtn.addEventListener('click', handleCoinbase);
        coinbaseBtn.addEventListener('touchend', handleCoinbase);
        coinbaseBtn.style.touchAction = 'manipulation';
        console.log('[Main] ✅ Coinbase button ready');
    }
    
    // Setup MetaMask button
    if (metamaskBtn) {
        const handleMetaMask = createHandler(BaseAuth.connectMetaMask, metamaskBtn, 'MetaMask');
        metamaskBtn.addEventListener('click', handleMetaMask);
        metamaskBtn.addEventListener('touchend', handleMetaMask);
        metamaskBtn.style.touchAction = 'manipulation';
        console.log('[Main] ✅ MetaMask button ready');
    }
    
    // Legacy single button fallback
    if (legacyBtn && !coinbaseBtn && !metamaskBtn) {
        const handleConnect = createHandler(BaseAuth.connect, legacyBtn, 'Wallet');
        legacyBtn.addEventListener('click', handleConnect);
        legacyBtn.addEventListener('touchend', handleConnect);
        legacyBtn.style.touchAction = 'manipulation';
        console.log('[Main] ✅ Legacy connect button ready');
    }
}

/**
 * Skip connect screen and go to main menu
 * Shows loading screen with progress bar and game background
 * Takes 5 seconds to load blockchain data
 */
async function skipToMainMenu() {
    const connectScreen = document.getElementById('connect-screen');
    const loadingScreen = document.getElementById('loading-screen');
    const mainMenu = document.getElementById('main-menu');
    const progressBar = document.getElementById('loading-progress-bar');
    const percentText = document.getElementById('loading-percent');
    const statusText = document.getElementById('loading-status');
    const loadingCanvas = document.getElementById('loading-bg-canvas');
    
    // Step 1: Hide connect screen, show loading
    if (connectScreen) {
        connectScreen.classList.remove('active');
    }
    if (loadingScreen) {
        loadingScreen.classList.add('active');
    }
    
    console.log('⏳ Loading player data from blockchain...');
    
    // =========================================================================
    // ЗАПУСК ДЕМО-ИГРЫ НА ФОНЕ ЗАГРУЗКИ
    // =========================================================================
    let loadingDemoGame = null;
    if (loadingCanvas && typeof Game !== 'undefined') {
        try {
            loadingDemoGame = new Game(loadingCanvas);
            // FIX #33: Используем FREE_CHARACTER_ID константу
const charId = (typeof FREE_CHARACTER_ID !== 'undefined') ? FREE_CHARACTER_ID : 'imelda';
            loadingDemoGame.start(charId, {}, { 
                demoMode: true,
                startWave: 3
            });
            console.log('🎬 Loading background demo started');
        } catch (e) {
            console.warn('Could not start loading demo:', e);
        }
    }
    
    // Функция для уничтожения loading demo
    const destroyLoadingDemo = () => {
        if (loadingDemoGame) {
            loadingDemoGame.destroy();
            loadingDemoGame = null;
            console.log('🛑 Loading demo destroyed');
        }
    };
    
    // =========================================================================
    // АНИМАЦИЯ ПРОГРЕСС-БАРА (5 секунд, 1 секунда в dev режиме)
    // =========================================================================
    const TOTAL_LOAD_TIME = window.IS_DEV_MODE ? 1000 : 5000;
    const startTime = Date.now();
    let currentProgress = 0;
    
    // Массив подсказок
    const tips = [
        '💡 Tip: Collect XP crystals to level up!',
        '⚔️ Tip: Weapons auto-attack nearby enemies',
        '💀 Tip: Survive as long as you can!',
        '🎁 Tip: Open chests for bonus rewards',
        '⬆️ Tip: Choose upgrades wisely on level up',
        '🔥 Tip: Some weapons can evolve!'
    ];
    const tipElement = document.querySelector('.loading-tip');
    if (tipElement) {
        // FIX: Используем fastRandom вместо Math.random
        tipElement.textContent = tips[(fastRandom() * tips.length) | 0];
    }
    
    // Функция обновления прогресса
    const updateProgress = (percent, status) => {
        if (progressBar) progressBar.style.width = percent + '%';
        if (percentText) percentText.textContent = Math.round(percent) + '%';
        if (statusText && status) statusText.textContent = status;
    };
    
    // Step 2: Инициализация контракта (0-30%)
    updateProgress(5, 'Connecting to Base network...');
    
    try {
        // Инициализация shopContract
        if (typeof shopContract !== 'undefined' && !shopContract.isInitialized()) {
            updateProgress(10, 'Initializing smart contract...');
            await shopContract.init();
            updateProgress(30, 'Contract connected!');
        } else {
            updateProgress(30, 'Contract ready');
        }
    } catch (error) {
        console.warn('⚠️ Contract init failed:', error.message);
        updateProgress(30, 'Offline mode');
    }
    
    // Step 3: Загрузка данных игрока (30-70%)
    updateProgress(35, 'Loading your characters...');
    
    try {
        if (typeof shopContract !== 'undefined' && shopContract.contract) {
            updateProgress(45, 'Fetching owned characters...');
            await shopContract.refreshPlayerData();
            updateProgress(70, 'Characters loaded!');
            
            const ownedCount = shopContract._ownedCharacters?.size || 0;
            console.log(`✅ Loaded ${ownedCount} characters from blockchain`);
        } else {
            updateProgress(70, 'Skipping blockchain sync');
        }
    } catch (error) {
        console.warn('⚠️ Could not load player data:', error.message);
        updateProgress(70, 'Using cached data');
    }
    
    // Step 4: Плавная анимация до 100% (оставшееся время)
    updateProgress(75, 'Preparing game assets...');
    
    // Ждём оставшееся время до 5 секунд
    const elapsed = Date.now() - startTime;
    const remaining = Math.max(0, TOTAL_LOAD_TIME - elapsed);
    
    // Плавная анимация прогресса
    const animateRemaining = () => {
        return new Promise(resolve => {
            const animStart = Date.now();
            const startPercent = 75;
            const endPercent = 100;
            
            const animate = () => {
                const animElapsed = Date.now() - animStart;
                const progress = Math.min(1, animElapsed / remaining);
                const currentPercent = startPercent + (endPercent - startPercent) * progress;
                
                updateProgress(currentPercent, 
                    progress < 0.3 ? 'Loading sprites...' :
                    progress < 0.6 ? 'Initializing systems...' :
                    progress < 0.9 ? 'Almost ready...' :
                    'Ready!'
                );
                
                if (progress < 1) {
                    // FIX: Используем globalTimers для отслеживания
                    globalTimers.requestAnimationFrame(animate);
                } else {
                    resolve();
                }
            };
            
            if (remaining > 100) {
                animate();
            } else {
                updateProgress(100, 'Ready!');
                resolve();
            }
        });
    };
    
    await animateRemaining();
    
    // Финальная пауза перед переходом
    await new Promise(resolve => globalTimers.setTimeout(resolve, 500));
    
    // =========================================================================
    // ОСТАНАВЛИВАЕМ ДЕМО И ПЕРЕХОДИМ В МЕНЮ
    // =========================================================================
    
    // Останавливаем demo на loading screen
    if (loadingDemoGame) {
        loadingDemoGame.isRunning = false;
        loadingDemoGame = null;
    }
    
    // Step 5: Destroy loading demo and hide loading screen
    destroyLoadingDemo(); // Очищаем ресурсы демо
    
    if (loadingScreen) {
        loadingScreen.classList.remove('active');
    }
    if (mainMenu) {
        mainMenu.classList.add('active');
    }
    
    // Move the canvas to main menu if needed
    const menuCanvas = document.getElementById('menu-bg-canvas');
    if (menuCanvas && mainMenu && !mainMenu.contains(menuCanvas)) {
        mainMenu.insertBefore(menuCanvas, mainMenu.firstChild);
    }
    
    console.log('📱 Switched to main menu');
    
    // Запускаем отложенный тестовый режим если есть
    if (window._pendingTestMode && window.ui) {
        const mode = window._pendingTestMode;
        const menuBg = window.menuBg;
        
        globalTimers.setTimeout(() => {
            if (menuBg) menuBg.stop();
            
            if (mode === 'test') {
                window.ui.selectedCharacterId = 'antonio';
                window.ui.startGame();
            } else if (mode === 'godmode') {
                window.ui.testStartWave = 10;
                window.ui.testEvolutionMode = true;
                window.ui.selectedCharacterId = 'antonio';
                
                const maxPowerUps = {};
                for (const id in GAME_DATA.powerUps) {
                    maxPowerUps[id] = GAME_DATA.powerUps[id].maxLevel;
                }
                window.ui.powerUps = maxPowerUps;
                
                console.log('🔥 GODMODE: Волна 10, все powerUps максимум!');
                window.ui.startGame();
            } else if (mode.startsWith('wave:')) {
                const waveNum = parseInt(mode.split(':')[1], 10);
                window.ui.testStartWave = waveNum;
                window.ui.selectedCharacterId = 'antonio';
                window.ui.startGame();
            }
        }, 100);
        
        window._pendingTestMode = null;
    }
}

// Make functions globally available
window.setupConnectButton = setupConnectButton;
window.skipToMainMenu = skipToMainMenu;

// ===== USER PROFILE UPDATE =====

/**
 * Update user profile display in the UI
 * Shows avatar, username (not 0x address!), and level
 * @param {Object} user - User data from BaseAuth
 */
function updateUserProfile(user) {
    const avatarEl = document.getElementById('user-avatar');
    const nameEl = document.getElementById('user-name');
    const levelEl = document.getElementById('user-level');
    
    if (avatarEl) {
        avatarEl.src = user.pfpUrl || BaseAuth.getUserAvatar();
        avatarEl.onerror = () => {
            // Fallback to generated avatar
            avatarEl.src = BaseAuth.getUserAvatar();
        };
    }
    
    if (nameEl) {
        // Display username or displayName, NOT 0x address!
        const displayName = user.displayName || user.username || 'Player';
        nameEl.textContent = displayName.length > 15 
            ? displayName.substring(0, 15) + '...' 
            : displayName;
    }
    
    if (levelEl) {
        // Load saved progress to get player level
        const progress = BaseAuth.loadProgress();
        const playerLevel = progress?.totalLevel || 1;
        levelEl.textContent = `Lv. ${playerLevel}`;
    }
    
    console.log('✅ User profile updated:', user.displayName || user.username);
}

// Make function globally available
window.updateUserProfile = updateUserProfile;

// ===== ОБРАБОТКА TOUCH-СОБЫТИЙ =====

// Предотвращаем скролл на игровом экране
document.addEventListener('touchmove', (e) => {
    if (e.target.closest('#game-screen')) {
        e.preventDefault();
    }
}, { passive: false });

// Предотвращаем двойной тап зум
let lastTouchEnd = 0;
document.addEventListener('touchend', (e) => {
    const now = Date.now();
    if (now - lastTouchEnd <= 300) {
        e.preventDefault();
    }
    lastTouchEnd = now;
}, { passive: false });

// ===== SERVICE WORKER ДЛЯ PWA (опционально) =====
if ('serviceWorker' in navigator) {
    // navigator.serviceWorker.register('/sw.js');
}

// ===== DEBUG FUNCTIONS (доступны из консоли) =====

/**
 * Быстрый старт godmode - волна 10, все скиллы, все оружие
 * Вызвать из консоли: godmode() или godmode('vampire')
 * @param {string} characterId - ID персонажа (по умолчанию 'antonio')
 */
window.godmode = function(characterId = 'antonio') {
    const ui = window.ui;
    if (!ui) {
        console.error('❌ UI не инициализирован!');
        return;
    }
    
    // Останавливаем демо если есть
    if (window.menuBg) window.menuBg.stop();
    
    // Максимальные powerUps - ОПТИМИЗАЦИЯ: for-in
    const maxPowerUps = {};
    for (const id in GAME_DATA.powerUps) {
        maxPowerUps[id] = GAME_DATA.powerUps[id].maxLevel;
    }
    ui.powerUps = maxPowerUps;
    
    // Настройки теста
    ui.testStartWave = 10;
    ui.testEvolutionMode = true;
    ui.selectedCharacterId = characterId;
    
    console.log(`🔥 GODMODE активирован! Персонаж: ${characterId}, Волна: 10`);
    console.log('📈 Все powerUps на максимуме:', maxPowerUps);
    
    ui.startGame();
};

/**
 * Старт с определённой волны
 * Вызвать из консоли: startWave(15) или startWave(20, 'vampire')
 * @param {number} wave - Номер волны
 * @param {string} characterId - ID персонажа (по умолчанию 'antonio')
 */
window.startWave = function(wave, characterId = 'antonio') {
    const ui = window.ui;
    if (!ui) {
        console.error('❌ UI не инициализирован!');
        return;
    }
    
    if (window.menuBg) window.menuBg.stop();
    
    ui.testStartWave = wave;
    ui.selectedCharacterId = characterId;
    
    console.log(`⚔️ Старт с волны ${wave}! Персонаж: ${characterId}`);
    
            ui.startGame();
};

/**
 * Мгновенно поднять уровень игрока (во время игры)
 * Вызвать из консоли: levelUp() или levelUp(50)
 * @param {number} levels - Сколько уровней добавить (по умолчанию 10)
 */
window.levelUp = function(levels = 10) {
    const game = window.game;
    if (!game || !game.player) {
        console.error('❌ Игра не запущена!');
        return;
    }
    
    for (let i = 0; i < levels; i++) {
        game.player.level++;
        game.player.xpToNext = GAME_DATA.xpTable[game.player.level] || 99999;
        game.showLevelUpOptions();
    }
    
    console.log(`⬆️ +${levels} уровней! Текущий: ${game.player.level}`);
};

/**
 * Добавить оружие игроку (во время игры)
 * Вызвать из консоли: addWeapon('lightningRing')
 * Доступные: magicWand, fireball, knife, whip, garlic, kingBible, lightningRing, fireWand
 * @param {string} weaponId - ID оружия
 */
window.addWeapon = function(weaponId) {
    const game = window.game;
    if (!game || !game.weaponManager) {
        console.error('❌ Игра не запущена!');
        return;
    }
    
    if (!GAME_DATA.weapons[weaponId]) {
        console.error(`❌ Оружие "${weaponId}" не найдено!`);
        console.log('Доступные оружия:', Object.keys(GAME_DATA.weapons).join(', '));
        return;
    }
    
    game.weaponManager.addWeapon(weaponId);
    console.log(`🗡️ Добавлено оружие: ${GAME_DATA.weapons[weaponId].name}`);
};

/**
 * Включить бессмертие (во время игры)
 * Вызвать из консоли: immortal()
 */
window.immortal = function() {
    const game = window.game;
    if (!game || !game.player) {
        console.error('❌ Игра не запущена!');
        return;
    }
    
    game.player.invincible = !game.player.invincible;
    console.log(`✨ Бессмертие: ${game.player.invincible ? 'ВКЛ' : 'ВЫКЛ'}`);
};

/**
 * Показать список всех debug команд
 */
window.debug = function() {
    console.log(`
╔══════════════════════════════════════════════════════════════╗
║                    🎮 DEBUG COMMANDS 🎮                       ║
╠══════════════════════════════════════════════════════════════╣
║  godmode()           - Волна 10, все скиллы макс             ║
║  godmode('vampire')  - То же, но с другим персонажем         ║
║  startWave(15)       - Старт с указанной волны               ║
║  levelUp()           - +10 уровней (во время игры)           ║
║  levelUp(50)         - +50 уровней                           ║
║  addWeapon('knife')  - Добавить оружие                       ║
║  immortal()          - Вкл/выкл бессмертие                   ║
╚══════════════════════════════════════════════════════════════╝

📋 Доступные персонажи: ${Object.keys(GAME_DATA.characters).join(', ')}
🗡️ Доступные оружия: ${Object.keys(GAME_DATA.weapons).join(', ')}
    `);
};

console.log('🎮 Debug команды загружены! Введите debug() для списка.');
