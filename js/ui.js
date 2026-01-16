/**
 * ============================================================================
 * UI MANAGER - УПРАВЛЕНИЕ ИНТЕРФЕЙСОМ ИГРЫ
 * ============================================================================
 * 
 * Этот модуль отвечает за:
 * - Управление экранами (меню, выбор персонажа, игра, powerups)
 * - Модальные окна (level up, пауза, game over, сундуки)
 * - HUD (здоровье, опыт, таймер, оружие, убийства)
 * - Обработку ввода (клавиатура, touch/joystick)
 * - Интеграцию с блокчейном (MINT/BUY кнопки)
 * - Сохранение прогресса (золото, powerups, разблокировки)
 * 
 * Основные классы:
 * - UIManager - главный класс управления UI
 * 
 * Зависимости:
 * - Game (game.js) - игровая логика
 * - SpriteManager (spriteManager.js) - иконки персонажей/оружия
 * - ShopContract (shopContract.js) - блокчейн интеграция
 * - GAME_DATA (data.js) - данные персонажей/оружия
 * 
 * @fileoverview Полное управление пользовательским интерфейсом
 * @author Magic Baser Team
 */

// =============================================================================
// ХЕЛПЕР: ПОЛУЧЕНИЕ ИКОНОК СПРАЙТОВ
// =============================================================================

/**
 * Безопасно получает иконку спрайта по типу и ID
 * Проверяет существование spriteManager и нужного метода
 * 
 * @param {string} type - Тип иконки: 'character', 'weapon', 'item', 'ui', 'artifact'
 * @param {string} id - ID элемента для получения иконки
 * @returns {HTMLCanvasElement|null} Canvas с иконкой или null
 */
function getSpriteIcon(type, id) {
    if (typeof spriteManager === 'undefined') return null;
    switch(type) {
        case 'character': return spriteManager.getCharacterIcon ? spriteManager.getCharacterIcon(id) : null;
        case 'weapon': return spriteManager.getWeaponIcon ? spriteManager.getWeaponIcon(id) : null;
        case 'item': return spriteManager.getItemIcon ? spriteManager.getItemIcon(id) : null;
        case 'ui': return spriteManager.getUIIcon ? spriteManager.getUIIcon(id) : null;
        case 'artifact': return spriteManager.getArtifactIcon ? spriteManager.getArtifactIcon(id) : null;
        default: return null;
    }
}

// =============================================================================
// КЛАСС: UIManager - ГЛАВНЫЙ МЕНЕДЖЕР ИНТЕРФЕЙСА
// =============================================================================

class UIManager {
    /**
     * Конструктор UIManager
     * Инициализирует все UI элементы, загружает сохранённые данные,
     * настраивает обработчики событий
     * 
     * @param {Game} game - Экземпляр игры для связи UI с игровой логикой
     */
    constructor(game) {
        // Сохраняем ссылку на игру для доступа к состоянию и методам
        this.game = game;
        
        // =====================================================================
        // ЭКРАНЫ (Screens) - основные разделы интерфейса
        // =====================================================================
        // Каждый экран - это div с классом .screen, только один активен одновременно
        this.screens = {
            mainMenu: document.getElementById('main-menu'),           // Главное меню с кнопками PLAY, CHARACTERS, POWERUPS
            characterSelect: document.getElementById('character-select'), // Выбор персонажа перед игрой
            powerups: document.getElementById('powerups-screen'),     // Экран прокачки постоянных улучшений
            game: document.getElementById('game-screen')              // Игровой экран с canvas и HUD
        };
        
        // =====================================================================
        // МОДАЛЬНЫЕ ОКНА (Modals) - всплывающие окна поверх игры
        // =====================================================================
        // Модальные окна показываются поверх текущего экрана
        this.modals = {
            levelup: document.getElementById('levelup-modal'),   // Окно выбора улучшения при level up
            pause: document.getElementById('pause-modal'),       // Окно паузы с кнопками Resume/Quit
            gameover: document.getElementById('gameover-modal'), // Окно конца игры со статистикой
            chest: document.getElementById('chest-modal')        // Окно открытия сундука с наградами
        };
        
        // =====================================================================
        // HUD ЭЛЕМЕНТЫ - интерфейс во время игры
        // =====================================================================
        // HUD (Heads-Up Display) - элементы отображаемые поверх игры
        this.hud = {
            healthFill: document.getElementById('health-fill'),     // Заполнение полоски здоровья (width: X%)
            healthText: document.getElementById('health-text'),     // Текст здоровья "100/100"
            expFill: document.getElementById('exp-fill'),           // Заполнение полоски опыта
            levelText: document.getElementById('level-text'),       // Текст уровня "Lv. 5"
            timer: document.getElementById('timer'),                // Таймер игры "05:30"
            kills: document.getElementById('kills'),                // Счётчик убийств "💀 150"
            weaponsDisplay: document.getElementById('weapons-display') // Иконки текущего оружия
        };
        
        // =====================================================================
        // СОХРАНЁННЫЕ ДАННЫЕ ИГРОКА (из localStorage)
        // =====================================================================
        // Utils.storage - обёртка над localStorage с JSON сериализацией
        this.gold = Utils.storage.get('magicBaser_gold', 0);                          // Накопленное золото
        this.powerUps = Utils.storage.get('magicBaser_powerUps', {});                 // Купленные постоянные улучшения {id: level}
        this.unlockedCharacters = Utils.storage.get('magicBaser_characters', ['antonio']); // Разблокированные персонажи (deprecated - теперь в блокчейне)
        this.stats = Utils.storage.get('magicBaser_stats', { deaths: 0, totalKills: 0, totalGold: 0 }); // Общая статистика
        
        // Текущий выбранный персонаж (null пока не выбран)
        this.selectedCharacterId = null;
        
        // =====================================================================
        // ОПТИМИЗАЦИЯ #136: Кэш для updateHUD
        // =====================================================================
        // Избегаем пересоздания DOM элементов каждый кадр
        this._cachedSkullCanvas = null;    // Кэшированный canvas с иконкой черепа
        this._cachedSkullImg = null;       // Кэшированное изображение черепа
        this._cachedKillsTextNode = null;  // Кэшированный текстовый узел для счётчика
        this._lastKills = -1;              // Последнее значение убийств (для сравнения)
        this._hudUpdateCounter = 0;        // Счётчик обновлений (для пропуска кадров)
        
        // =====================================================================
        // ОПТИМИЗАЦИЯ: Dirty Flags - обновлять HUD только при изменениях
        // =====================================================================
        // Сравниваем новые значения со старыми, обновляем DOM только если отличаются
        this._lastHp = -1;      // Последнее значение HP
        this._lastMaxHp = -1;   // Последнее значение максимального HP
        this._lastXp = -1;      // Последнее значение XP
        this._lastLevel = -1;   // Последний уровень
        this._lastTime = -1;    // Последнее время (для таймера)
        
        // =====================================================================
        // FIX #24: Event Listener Manager для отслеживания и очистки listeners
        // =====================================================================
        this._eventListeners = typeof EventListenerManager !== 'undefined' 
            ? new EventListenerManager() 
            : null;
        
        // =====================================================================
        // ИНИЦИАЛИЗАЦИЯ
        // =====================================================================
        this.setupEventListeners();  // Настраиваем обработчики кликов на кнопки
        this.setupGameEvents();      // Подписываемся на события игры (levelUp, gameOver, etc)
        this.updateGoldDisplays();   // Обновляем отображение золота во всех местах
        this.initializeUIIcons();    // Рисуем иконки на canvas элементах в UI
        
        // Проверяем разблокировки (достижения, секретные персонажи)
        this.checkUnlocks();
    }
    
    /**
     * Initialize canvas icons in the UI
     */
    initializeUIIcons() {
        // Check if spriteManager exists and has the method
        if (typeof spriteManager === 'undefined' || typeof spriteManager.getUIIcon !== 'function') {
            return;
        }
        
        // FIX #23, #50: Проверяем getElementById и getContext на null
        // Level up icon
        const levelupIcon = document.getElementById('levelup-icon');
        if (levelupIcon) {
            const ctx = levelupIcon.getContext('2d');
            if (ctx) {  // FIX #50
            ctx.imageSmoothingEnabled = false;
            const icon = spriteManager.getUIIcon('level');
            if (icon) ctx.drawImage(icon, 4, 4);
            }
        }
        
        // Pause icon
        const pauseIcon = document.getElementById('pause-icon');
        if (pauseIcon) {
            const ctx = pauseIcon.getContext('2d');
            if (ctx) {  // FIX #50
            ctx.imageSmoothingEnabled = false;
            const icon = spriteManager.getUIIcon('pause');
            if (icon) ctx.drawImage(icon, 0, 0);
            }
        }
        
        // Game over icon
        const gameoverIcon = document.getElementById('gameover-icon');
        if (gameoverIcon) {
            const ctx = gameoverIcon.getContext('2d');
            if (ctx) {  // FIX #50
            ctx.imageSmoothingEnabled = false;
            const icon = spriteManager.getUIIcon('skull');
            if (icon) ctx.drawImage(icon, 0, 0);
            }
        }
        
        // Chest icon
        const chestIcon = document.getElementById('chest-icon');
        if (chestIcon) {
            const ctx = chestIcon.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            const icon = spriteManager.getUIIcon('chest');
            if (icon) ctx.drawImage(icon, 0, 0);
        }
        
        // Button icons - ОПТИМИЗАЦИЯ: for-i вместо forEach
        const btnIcons = document.querySelectorAll('.btn-icon-canvas');
        for (let i = 0, len = btnIcons.length; i < len; i++) {
            const canvas = btnIcons[i];
            const iconType = canvas.dataset.icon;
            if (iconType) {
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                const icon = spriteManager.getUIIcon(iconType);
                if (icon) ctx.drawImage(icon, 0, 0);
            }
        }
        
        // Title icon - draw vampire character
        const titleIcon = document.getElementById('title-icon');
        if (titleIcon && spriteManager.getHeroSprite) {
            const ctx = titleIcon.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            const heroSprite = spriteManager.getHeroSprite('vampira');
            if (heroSprite) {
                ctx.drawImage(heroSprite, 0, 0, 64, 64);
            }
        }
    }
    
    // =========================================================================
    // МЕТОД: setupEventListeners - НАСТРОЙКА ОБРАБОТЧИКОВ СОБЫТИЙ
    // =========================================================================
    /**
     * Настраивает все обработчики кликов для UI элементов
     * Вызывается один раз в конструкторе
     */
    setupEventListeners() {
        // =====================================================================
        // КНОПКИ ГЛАВНОГО МЕНЮ
        // =====================================================================
        
        // Кнопка PLAY - переход к выбору персонажа с авто-выбором Antonio
        document.getElementById('btn-play').addEventListener('click', () => {
            // Авто-выбираем Antonio как персонажа по умолчанию
            this.selectedCharacterId = 'antonio';
            const char = GAME_DATA.characters['antonio']; // Получаем данные персонажа из data.js
            
            // Заполняем информацию о персонаже в блоке справа
            document.getElementById('char-name').textContent = char.name;
            document.getElementById('char-weapon').textContent = `Weapon: ${GAME_DATA.weapons[char.weapon]?.name || char.weapon}`;
            document.getElementById('char-bonus').textContent = char.bonus;
            
            // Разблокируем кнопку START (она disabled пока персонаж не выбран)
            document.getElementById('btn-start-game').disabled = false;
            
            // Показываем экран выбора персонажа
            this.showScreen('characterSelect');
            this.renderCharacterSelect(); // Рендерим сетку персонажей
        });
        
        // Кнопка CHARACTERS - переход к выбору персонажа
        document.getElementById('btn-characters').addEventListener('click', () => {
            this.showScreen('characterSelect');
            this.renderCharacterSelect();
        });
        
        // Кнопка POWERUPS - переход к экрану прокачки
        document.getElementById('btn-powerups').addEventListener('click', () => {
            this.showScreen('powerups');
            this.renderPowerUps(); // Рендерим список улучшений
        });
        
        // =====================================================================
        // КНОПКИ "BACK" - возврат в главное меню
        // =====================================================================
        // ОПТИМИЗАЦИЯ: for-i вместо forEach (быстрее на 10-20%)
        const backBtns = document.querySelectorAll('.back-btn');
        for (let i = 0, len = backBtns.length; i < len; i++) {
            const btn = backBtns[i];
            btn.addEventListener('click', () => {
                // data-target содержит ID экрана для перехода
                const target = btn.dataset.target;
                // Преобразуем 'main-menu' в 'mainMenu' для объекта screens
                this.showScreen(target === 'main-menu' ? 'mainMenu' : target);
            });
        }
        
        // =====================================================================
        // КНОПКА START GAME - начало игры
        // =====================================================================
        document.getElementById('btn-start-game').addEventListener('click', () => {
            // Сначала проверяем, есть ли у игрока хоть один персонаж
            // Если нет - показываем модальное окно с предложением заминтить
            if (this.checkNeedsMintFreeCharacter()) {
                return; // Модальное окно показано, не начинаем игру
            }
            
            // Если персонаж выбран - начинаем игру
            if (this.selectedCharacterId) {
                this.startGame();
            }
        });
        
        // =====================================================================
        // КНОПКА ПАУЗЫ - работает по click и touch
        // =====================================================================
        const pauseBtn = document.getElementById('btn-pause');
        
        // Общий обработчик для click и touchend
        const handlePause = (e) => {
            e.preventDefault();       // Отменяем стандартное действие
            e.stopPropagation();      // Предотвращаем всплытие (чтобы джойстик не появился)
            
            if (this.game.state === 'playing') {
                this.game.pause();           // Ставим игру на паузу
                this.showModal('pause');     // Показываем модальное окно паузы
                this.updatePauseModal();     // Обновляем статистику в окне
            }
        };
        
        pauseBtn.addEventListener('click', handlePause);     // Обработка клика мыши
        pauseBtn.addEventListener('touchend', handlePause);  // Обработка тача на мобильных
        pauseBtn.style.touchAction = 'manipulation';         // Убираем задержку 300ms на мобильных
        
        // =====================================================================
        // КНОПКИ МОДАЛЬНОГО ОКНА ПАУЗЫ
        // =====================================================================
        
        // Resume - продолжить игру
        document.getElementById('btn-resume').addEventListener('click', () => {
            this.hideModal('pause');  // Скрываем окно паузы
            this.game.resume();       // Продолжаем игру
        });
        
        // Quit - выход в меню
        document.getElementById('btn-quit').addEventListener('click', () => {
            this.hideModal('pause');       // Скрываем окно паузы
            this.game.quit();              // Останавливаем игру
            this.showScreen('mainMenu');   // Переходим в главное меню
        });
        
        // =====================================================================
        // КНОПКИ МОДАЛЬНОГО ОКНА GAME OVER
        // =====================================================================
        
        // Retry - начать заново
        document.getElementById('btn-retry').addEventListener('click', () => {
            this.hideModal('gameover');   // Скрываем окно
            this.startGame();             // Начинаем новую игру
        });
        
        // Revive - воскрешение (блокчейн функция)
        // ВСЕГДА платное - нет бесплатных воскрешений
        document.getElementById('btn-revive').addEventListener('click', async () => {
            console.log('[UI] Revive button clicked - always paid');
            
            // Проверяем наличие контракта магазина
            if (typeof shopContract !== 'undefined') {
                // Покупаем воскрешение (всегда платно)
                console.log('[UI] Buying revive...');
                const success = await shopContract.buyRevive();
                console.log('[UI] buyRevive result:', success);
                if (success) {
                    // После покупки сразу воскрешаем
            this.hideModal('gameover');
                    this.game.revivePlayer();
                }
            } else {
                console.warn('[UI] shopContract not available!');
            }
        });
        
        // Menu - возврат в главное меню
        document.getElementById('btn-menu').addEventListener('click', () => {
            this.hideModal('gameover');
            this.showScreen('mainMenu');
        });
        
        // =====================================================================
        // МОДАЛЬНОЕ ОКНО СУНДУКА
        // =====================================================================
        
        // Collect - закрыть окно сундука и продолжить игру
        document.getElementById('btn-close-chest').addEventListener('click', () => {
            this.hideModal('chest');   // Скрываем окно сундука
            this.game.resume();        // Продолжаем игру
        });
        
        // =====================================================================
        // НАСТРОЙКА ВВОДА
        // =====================================================================
        
        this.setupKeyboardInput();  // Клавиатура (WASD, стрелки, Escape)
        this.setupTouchInput();     // Тач/джойстик для мобильных
    }
    
    // =========================================================================
    // МЕТОД: setupKeyboardInput - НАСТРОЙКА КЛАВИАТУРНОГО ВВОДА
    // =========================================================================
    /**
     * Настраивает обработку клавиатуры для управления персонажем
     * Поддерживает WASD и стрелки для движения, Escape для паузы
     */
    setupKeyboardInput() {
        // Объект для хранения состояния нажатых клавиш
        // keys['w'] = true означает что W зажата
        this.keys = {};
        
        // Обработчик нажатия клавиши
        window.addEventListener('keydown', (e) => {
            // Игнорируем ввод если пользователь печатает в текстовом поле
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }
            
            // Приводим клавишу к нижнему регистру для единообразия
            const key = e.key.toLowerCase();
            this.keys[key] = true; // Помечаем клавишу как нажатую
            
            // Предотвращаем прокрутку страницы стрелками и пробелом
            if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
                e.preventDefault();
            }
            
            // Обновляем направление движения персонажа
            this.updateInputFromKeys();
            
            // Обработка Escape - пауза/снятие с паузы
            if (e.key === 'Escape') {
                if (this.game.state === 'playing') {
                    // Если играем - ставим на паузу
                    this.game.pause();
                    this.showModal('pause');
                    this.updatePauseModal();
                } else if (this.game.state === 'paused') {
                    // Если на паузе - продолжаем
                    this.hideModal('pause');
                    this.game.resume();
                }
            }
        });
        
        // Обработчик отпускания клавиши
        window.addEventListener('keyup', (e) => {
            const key = e.key.toLowerCase();
            this.keys[key] = false; // Помечаем клавишу как отпущенную
            this.updateInputFromKeys(); // Пересчитываем направление
        });
        
        // При клике на игровой экран снимаем фокус с полей ввода
        // Это нужно чтобы клавиатура работала для управления
        document.getElementById('game-screen').addEventListener('click', () => {
            document.activeElement.blur();
        });
    }
    
    // =========================================================================
    // МЕТОД: updateInputFromKeys - ПРЕОБРАЗОВАНИЕ КЛАВИШ В НАПРАВЛЕНИЕ
    // =========================================================================
    /**
     * Преобразует состояние нажатых клавиш в вектор направления
     * и передаёт его в игру через game.setInput()
     * 
     * Вызывается при каждом нажатии/отпускании клавиши
     */
    updateInputFromKeys() {
        let x = 0, y = 0; // Вектор направления (от -1 до 1)
        
        // W или стрелка вверх - движение вверх (y уменьшается)
        if (this.keys['w'] || this.keys['arrowup']) y -= 1;
        
        // S или стрелка вниз - движение вниз (y увеличивается)
        if (this.keys['s'] || this.keys['arrowdown']) y += 1;
        
        // A или стрелка влево - движение влево (x уменьшается)
        if (this.keys['a'] || this.keys['arrowleft']) x -= 1;
        
        // D или стрелка вправо - движение вправо (x увеличивается)
        if (this.keys['d'] || this.keys['arrowright']) x += 1;
        
        // Передаём направление в игру (нормализация происходит в Game)
        this.game.setInput(x, y);
    }
    
    // =========================================================================
    // МЕТОД: setupTouchInput - НАСТРОЙКА СЕНСОРНОГО УПРАВЛЕНИЯ
    // =========================================================================
    /**
     * Настраивает floating joystick для мобильных устройств
     * 
     * Принцип работы:
     * 1. Нажимаешь в любом месте экрана - появляется джойстик
     * 2. Ведёшь палец от точки касания - персонаж движется в том направлении
     * 3. Отпускаешь - джойстик исчезает, персонаж останавливается
     */
    setupTouchInput() {
        // =====================================================================
        // БЛОКИРОВКА СКРОЛЛА СТРАНИЦЫ ВО ВРЕМЯ ИГРЫ
        // =====================================================================
        // Блокируем только touchmove на игровом canvas чтобы страница не скроллилась
        const gameCanvas = document.getElementById('game-canvas');
        if (gameCanvas) {
            gameCanvas.addEventListener('touchmove', (e) => {
                // Блокируем скролл только когда игра активна
                if (this.game && this.game.state === 'playing') {
                    e.preventDefault();
                }
            }, { passive: false }); // passive: false нужен для preventDefault
        }
        
        // Получаем контейнер игрового экрана
        const gameScreen = document.getElementById('game-screen');
        
        // =====================================================================
        // СОЗДАНИЕ ЭЛЕМЕНТОВ ДЖОЙСТИКА
        // =====================================================================
        
        // Контейнер джойстика - позиционируется там где нажали
        const joystickContainer = document.createElement('div');
        joystickContainer.id = 'floating-joystick';
        joystickContainer.style.cssText = `
            position: fixed;           /* Фиксированное позиционирование */
            pointer-events: none;      /* Не перехватывает события - проходят насквозь */
            z-index: 1000;             /* Поверх игры но под модальными окнами */
            display: none;             /* Изначально скрыт */
        `;
        
        // Внешний круг - база джойстика (полупрозрачный белый)
        const joystickBase = document.createElement('div');
        joystickBase.style.cssText = `
            width: 120px;                              /* Диаметр базы */
            height: 120px;
            border-radius: 50%;                        /* Круглая форма */
            background: rgba(255, 255, 255, 0.15);     /* Полупрозрачный белый фон */
            border: 3px solid rgba(255, 255, 255, 0.3); /* Белая рамка */
            position: absolute;
            transform: translate(-50%, -50%);          /* Центрирование относительно точки касания */
        `;
        
        // Внутренний круг - стик (голубой с свечением)
        const joystickStick = document.createElement('div');
        joystickStick.style.cssText = `
            width: 50px;                               /* Диаметр стика */
            height: 50px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(0, 200, 255, 0.9) 0%, rgba(0, 150, 255, 0.7) 100%); /* Голубой градиент */
            border: 2px solid rgba(255, 255, 255, 0.5);
            box-shadow: 0 0 15px rgba(0, 200, 255, 0.5); /* Голубое свечение */
            position: absolute;
            transform: translate(-50%, -50%);          /* Центрирование */
            left: 50%;                                 /* Изначально в центре базы */
            top: 50%;
        `;
        
        // Собираем DOM структуру джойстика
        joystickBase.appendChild(joystickStick);         // Стик внутри базы
        joystickContainer.appendChild(joystickBase);     // База внутри контейнера
        document.body.appendChild(joystickContainer);    // Контейнер в body
        
        // =====================================================================
        // ПЕРЕМЕННЫЕ СОСТОЯНИЯ ДЖОЙСТИКА
        // =====================================================================
        let isTouching = false;    // Флаг: пользователь сейчас касается экрана
        let startX = 0;            // X координата начала касания
        let startY = 0;            // Y координата начала касания
        const maxRadius = 50;      // Максимальное отклонение стика от центра в пикселях
        
        // =====================================================================
        // ФУНКЦИЯ: Показать джойстик в указанных координатах
        // =====================================================================
        const showJoystick = (x, y) => {
            joystickContainer.style.display = 'block';     // Делаем видимым
            joystickContainer.style.left = x + 'px';       // Позиция X
            joystickContainer.style.top = y + 'px';        // Позиция Y
            joystickBase.style.left = '0px';               // База в начале координат контейнера
            joystickBase.style.top = '0px';
            joystickStick.style.left = '50%';              // Стик в центре базы
            joystickStick.style.top = '50%';
        };
        
        // =====================================================================
        // ФУНКЦИЯ: Скрыть джойстик
        // =====================================================================
        const hideJoystick = () => {
            joystickContainer.style.display = 'none';
        };
        
        // =====================================================================
        // ФУНКЦИЯ: Обновить позицию стика и направление движения
        // =====================================================================
        const updateJoystick = (currentX, currentY) => {
            // Вычисляем вектор от начальной точки до текущей позиции пальца
            let dx = currentX - startX;  // Смещение по X
            let dy = currentY - startY;  // Смещение по Y
            
            // Вычисляем расстояние от центра
            const dist = Math.sqrt(dx * dx + dy * dy);
            
            // Ограничиваем радиус - стик не может выйти за пределы базы
            if (dist > maxRadius) {
                dx = (dx / dist) * maxRadius;  // Нормализуем и масштабируем
                dy = (dy / dist) * maxRadius;
            }
            
            // Обновляем визуальную позицию стика (в процентах от базы)
            joystickStick.style.left = (50 + (dx / 60) * 50) + '%';
            joystickStick.style.top = (50 + (dy / 60) * 50) + '%';
            
            // Преобразуем в направление движения
            if (dist > 10) { // Мёртвая зона 10px - чтобы случайные касания не двигали персонажа
                const normX = dx / maxRadius;  // Нормализованное направление X (-1 до 1)
                const normY = dy / maxRadius;  // Нормализованное направление Y (-1 до 1)
                this.game.setInput(normX, normY);  // Передаём в игру
            } else {
                this.game.setInput(0, 0);  // В мёртвой зоне - остановка
            }
        };
        
        // =====================================================================
        // ОБРАБОТЧИК: Начало касания (touchstart)
        // =====================================================================
        const handleTouchStart = (e) => {
            // Проверяем что игра запущена
            if (!this.game || this.game.state !== 'playing') return;
            
            // Проверяем что не нажали на UI элементы
            // Если нажали на кнопку/HUD - джойстик не появляется
            const target = e.target;
            if (target.closest('button') || 
                target.closest('.pause-btn') || 
                target.closest('#btn-pause') ||
                target.closest('#hud-top') ||
                target.closest('.hud-top') ||
                target.closest('.modal') ||
                target.closest('.menu-btn') ||
                target.closest('.weapons-display') ||
                target.tagName === 'BUTTON') {
                return; // Выходим - не показываем джойстик
            }
            
            e.preventDefault();       // Блокируем стандартное поведение (скролл, zoom)
            isTouching = true;        // Устанавливаем флаг касания
            
            // Получаем координаты касания (поддержка и touch и mouse)
            const touch = e.touches ? e.touches[0] : e;
            startX = touch.clientX;   // Запоминаем начальные координаты
            startY = touch.clientY;
            
            showJoystick(startX, startY);  // Показываем джойстик
        };
        
        // =====================================================================
        // ОБРАБОТЧИК: Движение пальца (touchmove)
        // =====================================================================
        const handleTouchMove = (e) => {
            if (!isTouching || !this.game) return;  // Игнорируем если не касаемся
            
            e.preventDefault();  // Блокируем скролл страницы
            
            const touch = e.touches ? e.touches[0] : e;
            updateJoystick(touch.clientX, touch.clientY);  // Обновляем джойстик
        };
        
        // =====================================================================
        // ОБРАБОТЧИК: Конец касания (touchend, touchcancel)
        // =====================================================================
        const handleTouchEnd = (e) => {
            if (e) e.preventDefault();
            isTouching = false;              // Сбрасываем флаг
            hideJoystick();                  // Скрываем джойстик
            if (this.game) this.game.setInput(0, 0);  // Останавливаем персонажа
        };
        
        // =====================================================================
        // ПРИВЯЗКА ОБРАБОТЧИКОВ К СОБЫТИЯМ
        // =====================================================================
        
        // Touch события для мобильных
        gameScreen.addEventListener('touchstart', handleTouchStart, { passive: false });
        gameScreen.addEventListener('touchmove', handleTouchMove, { passive: false });
        gameScreen.addEventListener('touchend', handleTouchEnd, { passive: false });
        gameScreen.addEventListener('touchcancel', handleTouchEnd, { passive: false });
        
        // Поддержка мыши для тестирования на ПК
        gameScreen.addEventListener('mousedown', (e) => {
            if (!this.game || this.game.state !== 'playing') return;
            handleTouchStart(e);
        });
        window.addEventListener('mousemove', (e) => {
            if (isTouching) {
                updateJoystick(e.clientX, e.clientY);
            }
        });
        window.addEventListener('mouseup', handleTouchEnd);
    }
    
    // =========================================================================
    // МЕТОД: setupGameEvents - ПОДПИСКА НА ИГРОВЫЕ СОБЫТИЯ
    // =========================================================================
    /**
     * Подписывается на события игры через систему game.on()
     * Связывает игровую логику с обновлением UI
     */
    setupGameEvents() {
        // Обновление HUD каждый кадр (HP, XP, таймер, убийства)
        this.game.on('update', (data) => {
            this.updateHUD(data);  // data содержит hp, maxHp, xp, level, time, kills
        });
        
        // Level Up - показать окно выбора улучшения
        this.game.on('levelUp', (data) => {
            this.showLevelUpModal(data);  // data содержит options - массив доступных улучшений
        });
        
        // Game Over - показать окно с результатами
        this.game.on('gameOver', (data) => {
            this.handleGameOver(data);  // data содержит kills, time, gold
        });
        
        // Открытие сундука - показать награды
        this.game.on('chestOpen', (rewards) => {
            this.showChestModal(rewards);  // rewards - массив {type, id, amount}
        });
        
        // Появление босса - показать предупреждение
        this.game.on('bossSpawn', (bossName) => {
            this.showBossWarning(bossName);  // Анимированное "WARNING! BOSS INCOMING!"
        });
        
        // Воскрешение игрока - показать эффект
        this.game.on('revival', (remaining) => {
            this.showRevivalEffect(remaining);  // remaining - оставшиеся жизни
        });
        
        // Выбор улучшения - обновить отображение оружия в HUD
        this.game.on('upgradeSelected', () => {
            this.updateWeaponsDisplay();
        });
    }
    
    // =========================================================================
    // МЕТОД: showScreen - ПЕРЕКЛЮЧЕНИЕ ЭКРАНОВ
    // =========================================================================
    /**
     * Показывает указанный экран, скрывая все остальные
     * Также управляет демо-игрой на фоне меню
     * 
     * @param {string} screenName - Ключ экрана: 'mainMenu', 'characterSelect', 'powerups', 'game'
     */
    showScreen(screenName) {
        // Скрываем все экраны - убираем класс 'active'
        // ОПТИМИЗАЦИЯ: for-in быстрее чем Object.values().forEach()
        for (const key in this.screens) {
            const screen = this.screens[key];
            if (screen) screen.classList.remove('active');
        }
        
        // Показываем нужный экран - добавляем класс 'active'
        if (this.screens[screenName]) {
            this.screens[screenName].classList.add('active');
        }
        
        // =====================================================================
        // УПРАВЛЕНИЕ ДЕМО-РЕЖИМОМ НА ФОНЕ МЕНЮ
        // =====================================================================
        if (screenName === 'mainMenu') {
            // При возврате в главное меню - показываем демо-игру на фоне
            
            // Переносим canvas фона в main-menu если его там нет
            // (canvas мог остаться в loading-screen после загрузки)
            const bgCanvas = document.getElementById('menu-bg-canvas');
            const mainMenuEl = this.screens.mainMenu;
            if (bgCanvas && mainMenuEl && !mainMenuEl.contains(bgCanvas)) {
                mainMenuEl.insertBefore(bgCanvas, mainMenuEl.firstChild);
            }
            
            // Перезапускаем демо если не запущено
            if (window.menuBg && !window.menuBg.running) {
                globalTimers.setTimeout(() => window.menuBg.start(), 100);
            }
        } else {
            // При переходе на другой экран - останавливаем демо
            if (window.menuBg) {
                window.menuBg.stop();
            }
        }
    }
    
    // =========================================================================
    // МЕТОДЫ: УПРАВЛЕНИЕ МОДАЛЬНЫМИ ОКНАМИ
    // =========================================================================
    
    /**
     * Показывает модальное окно
     * @param {string} modalName - Ключ окна: 'levelup', 'pause', 'gameover', 'chest'
     */
    showModal(modalName) {
        if (this.modals[modalName]) {
            this.modals[modalName].classList.add('active');  // CSS .active делает видимым
        }
    }
    
    /**
     * Скрывает модальное окно
     * @param {string} modalName - Ключ окна
     */
    hideModal(modalName) {
        if (this.modals[modalName]) {
            this.modals[modalName].classList.remove('active');
        }
    }
    
    /**
     * Скрывает все модальные окна
     * Используется при старте игры для очистки
     */
    hideAllModals() {
        // ОПТИМИЗАЦИЯ: for-in вместо Object.values
        for (const key in this.modals) {
            const modal = this.modals[key];
            if (modal) modal.classList.remove('active');
        }
    }
    
    // =========================================================================
    // МЕТОД: renderCharacterSelect - РЕНДЕРИНГ СЕТКИ ПЕРСОНАЖЕЙ
    // =========================================================================
    /**
     * Создаёт и отображает карточки всех персонажей
     * Проверяет владение через блокчейн контракт
     * Добавляет кнопки MINT/BUY для заблокированных персонажей
     */
    renderCharacterSelect() {
        // Получаем контейнер сетки
        const grid = document.getElementById('characters-grid');
        if (!grid) return; // FIX: null check
        grid.innerHTML = '';  // Очищаем от предыдущего содержимого
        
        // Перебираем всех персонажей из data.js
        for (const id in GAME_DATA.characters) {
            const char = GAME_DATA.characters[id];  // Данные персонажа
            
            // Проверяем, является ли это бесплатным персонажем (Imelda)
            const isFreeChar = id === 'imelda';
            
            // =====================================================================
            // ПРОВЕРКА ВЛАДЕНИЯ ЧЕРЕЗ БЛОКЧЕЙН
            // =====================================================================
            // Персонаж доступен если:
            // 1. shopContract существует
            // 2. _ownedCharacters (Set) содержит ID персонажа
            const isAvailable = typeof shopContract !== 'undefined' && 
                               shopContract._ownedCharacters && 
                               shopContract._ownedCharacters.has(id);
            
            // =====================================================================
            // СОЗДАНИЕ КАРТОЧКИ ПЕРСОНАЖА
            // =====================================================================
            const card = document.createElement('div');
            card.className = 'character-card' + (!isAvailable ? ' locked' : '');  // .locked для недоступных
            card.dataset.id = id;  // Сохраняем ID для обработчика клика
            
            // =====================================================================
            // ИКОНКА ПЕРСОНАЖА
            // =====================================================================
            const iconContainer = document.createElement('div');
            iconContainer.className = 'char-icon';
            
            // Пытаемся получить спрайт из spriteManager
            if (typeof spriteManager !== 'undefined' && spriteManager.getCharacterIcon) {
                const charCanvas = spriteManager.getCharacterIcon(id);
                if (charCanvas) {
                    // Создаём canvas для отображения иконки
                    const img = document.createElement('canvas');
                    img.width = 48;
                    img.height = 48;
                    const imgCtx = img.getContext('2d');
                    imgCtx.imageSmoothingEnabled = false;  // Пиксельная графика без сглаживания
                    imgCtx.drawImage(charCanvas, 0, 0);
                    iconContainer.appendChild(img);
                }
            } else {
                // Fallback - используем текстовую иконку (эмодзи)
                iconContainer.textContent = char.icon || '?';
            }
            
            const nameSpan = document.createElement('span');
            nameSpan.className = 'char-name';
            nameSpan.textContent = char.name.split(' ')[0];
            
            // ADD elements to card!
            card.appendChild(iconContainer);
            card.appendChild(nameSpan);
            
            if (!isAvailable) {
                // Make icon grayscale for locked characters
                iconContainer.style.filter = 'grayscale(100%) brightness(0.7)';
                iconContainer.style.opacity = '0.6';
                // Show action button for locked characters
                const actionBtn = document.createElement('button');
                actionBtn.className = 'char-action-btn';
                
                // Маленькая красивая голубая кнопка
                if (isFreeChar) {
                    actionBtn.textContent = '🎁 MINT';
                } else {
                    actionBtn.textContent = '💎 0.0003 ETH';
                }
                
                // Стили для компактной голубой кнопки
                actionBtn.style.cssText = `
                    background: linear-gradient(180deg, #00c8ff 0%, #0099dd 50%, #0077bb 100%) !important;
                    border: 1px solid #00ddff !important;
                    color: #fff !important;
                    padding: 4px 10px !important;
                    font-size: 8px !important;
                    font-family: var(--font-pixel) !important;
                    cursor: pointer !important;
                    border-radius: 3px !important;
                    text-shadow: 1px 1px 1px rgba(0,0,0,0.5) !important;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.3) !important;
                    position: relative !important;
                    bottom: auto !important;
                    left: auto !important;
                    transform: none !important;
                    margin-top: 6px !important;
                    transition: all 0.15s ease !important;
                `;
                
                actionBtn.onmouseenter = () => {
                    actionBtn.style.background = 'linear-gradient(180deg, #33ddff 0%, #00bbff 50%, #0099dd 100%)';
                    actionBtn.style.boxShadow = '0 2px 8px rgba(0,200,255,0.5), inset 0 1px 0 rgba(255,255,255,0.4)';
                    actionBtn.style.transform = 'scale(1.05)';
                };
                actionBtn.onmouseleave = () => {
                    actionBtn.style.background = 'linear-gradient(180deg, #00c8ff 0%, #0099dd 50%, #0077bb 100%)';
                    actionBtn.style.boxShadow = '0 2px 4px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.3)';
                    actionBtn.style.transform = 'scale(1)';
                };
                
                card.appendChild(actionBtn);
            }
            
            card.addEventListener('click', () => {
                if (!isAvailable) {
                    // Show purchase modal
                    this.showPurchaseModal(id, char, isFreeChar);
                    return;
                }
                
                // Select character
                const cards = document.querySelectorAll('.character-card');
                for (let ci = 0, clen = cards.length; ci < clen; ci++) {
                    cards[ci].classList.remove('selected');
                }
                card.classList.add('selected');
                this.selectedCharacterId = id;
                
                // Update info
                document.getElementById('char-name').textContent = char.name;
                document.getElementById('char-weapon').textContent = `Weapon: ${GAME_DATA.weapons[char.weapon]?.name || char.weapon}`;
                document.getElementById('char-bonus').textContent = char.bonus;
                document.getElementById('btn-start-game').disabled = false;
            });
            
            // Update card class based on availability
            card.className = 'character-card' + (!isAvailable ? ' locked' : '');
            
            grid.appendChild(card);
        }
        
        this.updateGoldDisplays();
    }
    
    unlockCharacter(id, cost) {
        if (this.gold < cost) return;
        
        this.gold -= cost;
        this.unlockedCharacters.push(id);
        
        Utils.storage.set('magicBaser_gold', this.gold);
        Utils.storage.set('magicBaser_characters', this.unlockedCharacters);
        
        this.renderCharacterSelect();
    }
    
    showPurchaseModal(charId, charData, isFreeChar) {
        // Remove existing modal if any
        const existing = document.getElementById('purchase-modal');
        if (existing) existing.remove();
        
        const modal = document.createElement('div');
        modal.id = 'purchase-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.85);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            animation: fadeIn 0.2s ease;
        `;
        
        const hasMetaMask = typeof window.ethereum !== 'undefined';
        
        let buttonsHtml = '';
        
        if (isFreeChar) {
            // Free character - MINT button
            buttonsHtml = `
                <button id="btn-mint-char" class="purchase-btn mint" ${!hasMetaMask ? 'disabled' : ''}>
                    🎁 MINT FREE
                </button>
                ${!hasMetaMask ? '<p class="wallet-hint">Install MetaMask to mint</p>' : ''}
            `;
            } else {
            // Paid character - BUY with ETH only
            buttonsHtml = `
                <button id="btn-buy-eth" class="purchase-btn eth" ${!hasMetaMask ? 'disabled' : ''}>
                    💎 BUY 0.00030 ETH
                </button>
                ${!hasMetaMask ? '<p class="wallet-hint">Install MetaMask to purchase</p>' : ''}
            `;
        }
        
        modal.innerHTML = `
            <div class="purchase-content" style="
                background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
                border: 3px solid #e94560;
                border-radius: 16px;
                padding: 24px;
                text-align: center;
                max-width: 320px;
                font-family: 'Press Start 2P', monospace;
            ">
                <h2 style="color: #e94560; margin: 0 0 16px 0; font-size: 14px;">
                    ${isFreeChar ? '🎁 FREE CHARACTER' : '🔒 UNLOCK CHARACTER'}
                </h2>
                <h3 style="color: #fff; margin: 0 0 8px 0; font-size: 16px;">
                    ${charData.name}
                </h3>
                <p style="color: #888; font-size: 8px; margin: 0 0 20px 0;">
                    ${charData.bonus}
                </p>
                <div style="display: flex; flex-direction: column; gap: 12px;">
                    ${buttonsHtml}
                </div>
                <button id="btn-close-purchase" style="
                    margin-top: 16px;
                    background: transparent;
                    border: 1px solid #666;
                    color: #666;
                    padding: 8px 16px;
                    border-radius: 8px;
                    cursor: pointer;
                    font-family: inherit;
                    font-size: 8px;
                ">CANCEL</button>
            </div>
            <style>
                @keyframes fadeIn {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                .purchase-btn {
                    padding: 12px 16px;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    font-family: 'Press Start 2P', monospace;
                    font-size: 10px;
                    transition: transform 0.1s, box-shadow 0.1s;
                }
                .purchase-btn:hover:not(:disabled) {
                    transform: scale(1.05);
                }
                .purchase-btn:disabled {
                    opacity: 0.5;
                    cursor: not-allowed;
                }
                .purchase-btn.mint {
                    background: linear-gradient(135deg, #00d9ff 0%, #0077ff 100%);
                    color: #fff;
                    box-shadow: 0 4px 15px rgba(0, 217, 255, 0.4);
                }
                .purchase-btn.eth {
                    background: linear-gradient(135deg, #627eea 0%, #4c63b6 100%);
                    color: #fff;
                    box-shadow: 0 4px 15px rgba(98, 126, 234, 0.4);
                }
                .purchase-btn.gold {
                    background: linear-gradient(135deg, #f7b731 0%, #eb8c10 100%);
                    color: #1a1a2e;
                    box-shadow: 0 4px 15px rgba(247, 183, 49, 0.4);
                }
                .wallet-hint {
                    color: #e94560;
                    font-size: 8px;
                    margin: 8px 0 0 0;
                }
            </style>
        `;
        
        document.body.appendChild(modal);
        
        // Event handlers
        document.getElementById('btn-close-purchase').addEventListener('click', () => {
            modal.remove();
        });
        
        modal.addEventListener('click', (e) => {
            if (e.target === modal) modal.remove();
        });
        
        if (isFreeChar) {
            const mintBtn = document.getElementById('btn-mint-char');
            if (mintBtn) {
                mintBtn.addEventListener('click', async () => {
                    if (!hasMetaMask) {
                        showToast('Please install MetaMask to mint characters!', 'warning');
            return;
        }
                    mintBtn.textContent = 'MINTING...';
                    mintBtn.disabled = true;
                    
                    try {
                        // Connect wallet and init contract
                        if (!shopContract.isInitialized()) {
                            // This will show MetaMask popup
                            const user = await BaseAuth.connect();
                            if (!user || !user.walletAddress) {
                                throw new Error('Wallet not connected');
                            }
                            // Init contract - it will detect the right provider
                            const initResult = await shopContract.init();
                            if (!initResult) {
                                throw new Error('Failed to initialize contract');
                            }
                        }
                        const success = await shopContract.mintFreeCharacter();
                        if (success) {
                            modal.remove();
            this.renderCharacterSelect();
                        }
                    } catch (err) {
                        console.error('Mint failed:', err);
                        mintBtn.textContent = '🎁 MINT FREE';
                        mintBtn.disabled = false;
                    }
                });
            }
            } else {
            const ethBtn = document.getElementById('btn-buy-eth');
            
            if (ethBtn) {
                ethBtn.addEventListener('click', async () => {
                    if (!hasMetaMask) {
                        showToast('Please install MetaMask to buy with ETH!', 'warning');
            return;
        }
                    ethBtn.textContent = 'BUYING...';
                    ethBtn.disabled = true;
                    
                    try {
                        // Connect wallet and init contract
                        if (!shopContract.isInitialized()) {
                            // This will show MetaMask popup
                            const user = await BaseAuth.connect();
                            if (!user || !user.walletAddress) {
                                throw new Error('Wallet not connected');
                            }
                            // Init contract - it will detect the right provider
                            const initResult = await shopContract.init();
                            if (!initResult) {
                                throw new Error('Failed to initialize contract');
                            }
                        }
                        const success = await shopContract.buyCharacter(charId);
                        if (success) {
                            modal.remove();
            this.renderCharacterSelect();
                        }
                    } catch (err) {
                        console.error('Purchase failed:', err);
                        ethBtn.textContent = '💎 BUY 0.00030 ETH';
                        ethBtn.disabled = false;
                    }
                });
            }
        }
    }
    
    /**
     * Проверяет есть ли у игрока хоть один персонаж
     * @returns {boolean} true if modal was shown (game should not start)
     */
    checkNeedsMintFreeCharacter() {
        console.log('[UI] checkNeedsMintFreeCharacter called');
        
        // Проверяем через блокчейн контракт
        let hasAnyCharacter = false;
        
        // Проверяем shopContract
        if (typeof shopContract !== 'undefined' && shopContract._ownedCharacters) {
            hasAnyCharacter = shopContract._ownedCharacters.size > 0;
            console.log('[UI] shopContract owned:', [...shopContract._ownedCharacters]);
        } else {
            console.log('[UI] shopContract not available or no _ownedCharacters');
        }
        
        // Также проверяем paymasterManager
        if (!hasAnyCharacter && typeof paymasterManager !== 'undefined' && paymasterManager.ownedCharacters) {
            hasAnyCharacter = paymasterManager.ownedCharacters.size > 0;
            console.log('[UI] paymasterManager owned:', [...paymasterManager.ownedCharacters]);
        }
        
        console.log('[UI] hasAnyCharacter:', hasAnyCharacter);
        
        // Если нет ни одного персонажа - показываем модальное окно
        if (!hasAnyCharacter) {
            console.log('[UI] Showing no character modal');
            this.showNoCharacterModal();
            return true;
        }
        
        // Проверяем что выбранный персонаж доступен
            if (this.selectedCharacterId) {
            let isSelectedAvailable = false;
            
            if (typeof shopContract !== 'undefined' && shopContract._ownedCharacters) {
                isSelectedAvailable = shopContract._ownedCharacters.has(this.selectedCharacterId);
            }
            if (!isSelectedAvailable && typeof paymasterManager !== 'undefined' && paymasterManager.ownedCharacters) {
                isSelectedAvailable = paymasterManager.ownedCharacters.has(this.selectedCharacterId);
            }
            
            if (!isSelectedAvailable) {
                console.log('[UI] Selected character not owned:', this.selectedCharacterId);
                this.showNoCharacterModal();
                return true;
            }
        }
        
        return false;
    }
    
    /**
     * Показывает модальное окно "Нет персонажей" в стиле игры
     */
    showNoCharacterModal() {
        const existing = document.getElementById('no-character-modal');
        if (existing) existing.remove();
        
        const modal = document.createElement('div');
        modal.id = 'no-character-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.95);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 99999;
        `;
        
        modal.innerHTML = `
            <div style="
                background: linear-gradient(180deg, #1a1a2e 0%, #0f0f1a 100%);
                border: 4px solid #c9302c;
                box-shadow: 0 0 30px rgba(201, 48, 44, 0.5), inset 0 0 20px rgba(0,0,0,0.5);
                padding: 30px;
                max-width: 320px;
                width: 90%;
                text-align: center;
            ">
                <h2 style="
                    font-family: 'Press Start 2P', monospace;
                    font-size: 14px;
                    color: #c9302c;
                    text-shadow: 2px 2px 0 #6b1a17;
                    margin-bottom: 15px;
                ">⚠️ No Characters!</h2>
                
                <p style="
                    font-family: 'Press Start 2P', monospace;
                    font-size: 9px;
                    color: #888;
                    margin-bottom: 25px;
                    line-height: 1.6;
                ">You need at least one character to play.</p>
                
                <div style="display:flex;flex-direction:column;gap:12px;">
                    <button id="btn-mint-free" style="
                        font-family: 'Press Start 2P', monospace;
                        font-size: 10px;
                        padding: 16px 20px;
                        background: linear-gradient(180deg, #22c55e 0%, #16a34a 100%);
                        border: 3px solid #4ade80;
                        color: #000;
                        cursor: pointer;
                        box-shadow: 0 4px 0 #166534, 0 0 15px rgba(34, 197, 94, 0.4);
                    ">🎁 MINT IMELDA FREE</button>
                    
                    <p style="font-family:'Press Start 2P',monospace;font-size:8px;color:#555;">or</p>
                    
                    <button id="btn-go-shop" style="
                        font-family: 'Press Start 2P', monospace;
                        font-size: 9px;
                        padding: 14px 18px;
                        background: linear-gradient(180deg, #3b82f6 0%, #2563eb 100%);
                        border: 3px solid #60a5fa;
                        color: #fff;
                        cursor: pointer;
                        box-shadow: 0 4px 0 #1e40af, 0 0 15px rgba(59, 130, 246, 0.4);
                    ">💎 BUY CHARACTER<br><span style="font-size:7px;opacity:0.8;">0.0003 ETH</span></button>
                </div>
                
                <button id="btn-close-no-char" style="
                    font-family: 'Press Start 2P', monospace;
                    font-size: 8px;
                    padding: 10px 20px;
                    margin-top: 20px;
                    background: #2a2a3a;
                    border: 2px solid #444;
                    color: #666;
                    cursor: pointer;
                ">Cancel</button>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // Mint free
        document.getElementById('btn-mint-free').addEventListener('click', async () => {
            modal.remove();
            if (typeof shopContract !== 'undefined') {
                await shopContract.mintFreeCharacter();
            this.renderCharacterSelect();
            }
        });
        
        // Go to shop
        document.getElementById('btn-go-shop').addEventListener('click', () => {
            modal.remove();
            this.showScreen('characterSelect');
            this.renderCharacterSelect();
        });
        
        // Cancel
        document.getElementById('btn-close-no-char').addEventListener('click', () => {
            modal.remove();
        });
    }
    
    /**
     * Show modal prompting to mint free character
     */
    showMintFreeModal(charData) {
        const existing = document.getElementById('mint-free-modal');
        if (existing) existing.remove();
        
        const hasMetaMask = typeof window.ethereum !== 'undefined';
        
        const modal = document.createElement('div');
        modal.id = 'mint-free-modal';
        modal.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.9);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 9999;
            animation: fadeIn 0.3s ease;
        `;
        
        modal.innerHTML = `
            <div style="
                background: linear-gradient(135deg, #0f0f23 0%, #1a1a3e 100%);
                border: 3px solid #00d9ff;
                border-radius: 20px;
                padding: 32px;
                text-align: center;
                max-width: 360px;
                font-family: 'Press Start 2P', monospace;
                box-shadow: 0 0 40px rgba(0, 217, 255, 0.3);
            ">
                <h2 style="color: #00d9ff; margin: 0 0 16px 0; font-size: 12px;">
                    🎮 WELCOME TO MAGIC BASER!
                </h2>
                <p style="color: #888; font-size: 8px; margin: 0 0 20px 0; line-height: 1.6;">
                    Mint your free starter character to begin your adventure!
                </p>
                <div style="
                    background: rgba(0,217,255,0.1);
                    border: 2px solid #00d9ff;
                    border-radius: 12px;
                    padding: 16px;
                    margin-bottom: 20px;
                ">
                    <h3 style="color: #fff; margin: 0 0 8px 0; font-size: 14px;">
                        ${charData.name}
                    </h3>
                    <p style="color: #00d9ff; font-size: 8px; margin: 0;">
                        ${charData.bonus}
                    </p>
                </div>
                <button id="btn-mint-free-start" class="purchase-btn mint" style="
                    width: 100%;
                    padding: 16px;
                    background: linear-gradient(135deg, #00d9ff 0%, #0077ff 100%);
                    border: none;
                    border-radius: 10px;
                    color: #fff;
                    font-family: 'Press Start 2P', monospace;
                    font-size: 12px;
                    cursor: pointer;
                    box-shadow: 0 4px 20px rgba(0, 217, 255, 0.4);
                    transition: transform 0.1s;
                " ${!hasMetaMask ? 'disabled style="opacity: 0.5;"' : ''}>
                    🎁 MINT FREE & PLAY
                </button>
                ${!hasMetaMask ? `
                    <p style="color: #e94560; font-size: 8px; margin: 16px 0 0 0;">
                        Install MetaMask to mint your character
                    </p>
                ` : ''}
            </div>
            <style>
                @keyframes fadeIn {
                    from { opacity: 0; transform: scale(0.95); }
                    to { opacity: 1; transform: scale(1); }
                }
                #btn-mint-free-start:hover:not(:disabled) {
                    transform: scale(1.02);
                }
            </style>
        `;
        
        document.body.appendChild(modal);
        
        const mintBtn = document.getElementById('btn-mint-free-start');
        if (mintBtn && hasMetaMask) {
            mintBtn.addEventListener('click', async () => {
                mintBtn.textContent = '⏳ MINTING...';
                mintBtn.disabled = true;
                
                try {
                    // Connect wallet if needed
                    if (!shopContract.contract) {
                        await BaseAuth.connect();
                    }
                    
                    const success = await shopContract.mintFreeCharacter();
                    if (success) {
                        // Add imelda to unlocked characters
                        if (!this.unlockedCharacters.includes('imelda')) {
                            this.unlockedCharacters.push('imelda');
                            Utils.storage.set('magicBaser_characters', this.unlockedCharacters);
                        }
                        
                        modal.remove();
                        
                        // Auto-select Imelda and start game
                        this.selectedCharacterId = 'imelda';
                        this.startGame();
            } else {
                        mintBtn.textContent = '🎁 MINT FREE & PLAY';
                        mintBtn.disabled = false;
                    }
                } catch (err) {
                    console.error('Mint failed:', err);
                    mintBtn.textContent = '🎁 MINT FREE & PLAY';
                    mintBtn.disabled = false;
                }
            });
        }
    }
    
    renderPowerUps() {
        const grid = document.getElementById('powerups-grid');
        if (!grid) return; // FIX: null check
        grid.innerHTML = '';
        
        // ОПТИМИЗАЦИЯ: for-in
        for (const id in GAME_DATA.powerUps) {
            const powerUp = GAME_DATA.powerUps[id];
            const currentLevel = this.powerUps[id] || 0;
            const isMaxed = currentLevel >= powerUp.maxLevel;
            const cost = Math.floor(powerUp.cost * (1 + currentLevel * 0.5));
            const canAfford = this.gold >= cost;
            
            const card = document.createElement('div');
            card.className = 'powerup-card' + (isMaxed ? ' maxed' : '');
            
            // Build card with canvas icons
            const iconSpan = document.createElement('span');
            iconSpan.className = 'pu-icon';
            const puCanvas = getSpriteIcon('item', id);
            if (puCanvas) {
                const puImg = document.createElement('canvas');
                puImg.width = 32;
                puImg.height = 32;
                const puCtx = puImg.getContext('2d');
                puCtx.imageSmoothingEnabled = false;
                puCtx.drawImage(puCanvas, 0, 0);
                iconSpan.appendChild(puImg);
            }
            
            const nameSpan = document.createElement('span');
            nameSpan.className = 'pu-name';
            nameSpan.textContent = powerUp.name;
            
            const levelSpan = document.createElement('span');
            levelSpan.className = 'pu-level';
            levelSpan.textContent = `${currentLevel}/${powerUp.maxLevel}`;
            
            const costSpan = document.createElement('span');
            costSpan.className = 'pu-cost';
            if (!isMaxed) {
                const coinCanvas = getSpriteIcon('ui', 'gold');
                if (coinCanvas) {
                    const coinImg = document.createElement('canvas');
                    coinImg.width = 24;
                    coinImg.height = 24;
                    coinImg.style.verticalAlign = 'middle';
                    const coinCtx = coinImg.getContext('2d');
                    coinCtx.imageSmoothingEnabled = false;
                    coinCtx.drawImage(coinCanvas, 0, 0);
                    costSpan.appendChild(coinImg);
                }
                costSpan.appendChild(document.createTextNode(` ${cost}`));
            } else {
                costSpan.textContent = 'MAX';
            }
            
            card.appendChild(iconSpan);
            card.appendChild(nameSpan);
            card.appendChild(levelSpan);
            card.appendChild(costSpan);
            
            if (!isMaxed) {
                card.addEventListener('click', () => {
                    if (canAfford) {
                        this.buyPowerUp(id, cost);
                    }
                });
            }
            
            grid.appendChild(card);
        }
        
        this.updateGoldDisplays();
    }
    
    buyPowerUp(id, cost) {
        if (this.gold < cost) return;
        
        this.gold -= cost;
        this.powerUps[id] = (this.powerUps[id] || 0) + 1;
        
        Utils.storage.set('magicBaser_gold', this.gold);
        Utils.storage.set('magicBaser_powerUps', this.powerUps);
        
        this.renderPowerUps();
    }
    
    updateGoldDisplays() {
        document.getElementById('menu-gold').textContent = this.gold;
        document.getElementById('select-gold').textContent = this.gold;
        document.getElementById('powerups-gold').textContent = this.gold;
    }
    
    startGame() {
        // Останавливаем демо на фоне меню
        if (window.menuBg) {
            window.menuBg.stop();
        }
        
        this.showScreen('game');
        this.hideAllModals();
        
        // Pass test mode options if enabled
        const options = {
            startWave: this.testStartWave || 1,
            evolutionMode: this.testEvolutionMode || false
        };
        
        this.game.start(this.selectedCharacterId, this.powerUps, options);
        this.updateWeaponsDisplay();
        
        // Reset test flags after use
        this.testStartWave = null;
        this.testEvolutionMode = false;
    }
    
    updateHUD(data) {
        // ОПТИМИЗАЦИЯ: Dirty flags - обновляем DOM только при изменении значений
        const hpFloor = Math.floor(data.hp);
        const maxHpFloor = Math.floor(data.maxHp);
        
        // Health bar - только при изменении
        if (hpFloor !== this._lastHp || maxHpFloor !== this._lastMaxHp) {
            this._lastHp = hpFloor;
            this._lastMaxHp = maxHpFloor;
        const healthPercent = (data.hp / data.maxHp) * 100;
        this.hud.healthFill.style.width = healthPercent + '%';
            this.hud.healthText.textContent = `${hpFloor}/${maxHpFloor}`;
        }
        
        // XP bar - только при изменении XP или уровня
        if (data.xp !== this._lastXp || data.level !== this._lastLevel) {
            this._lastXp = data.xp;
            this._lastLevel = data.level;
        const xpPercent = (data.xp / data.xpToNext) * 100;
        this.hud.expFill.style.width = xpPercent + '%';
        this.hud.levelText.textContent = `Lv. ${data.level}`;
        }
        
        // Timer - только при изменении секунды
        const timeSeconds = Math.floor(data.time);
        if (timeSeconds !== this._lastTime) {
            this._lastTime = timeSeconds;
        this.hud.timer.textContent = Utils.formatTime(data.time);
        }
        
        // ОПТИМИЗАЦИЯ #136: Kills - кэшируем skull canvas и текстовый узел
        // Обновляем только если kills изменился
        if (data.kills !== this._lastKills) {
            this._lastKills = data.kills;
            
            // Первый раз или после сброса - создаём элементы
            if (!this._cachedSkullImg) {
        this.hud.kills.innerHTML = '';
        const skullCanvas = getSpriteIcon('ui', 'skull');
        if (skullCanvas) {
                    this._cachedSkullImg = document.createElement('canvas');
                    this._cachedSkullImg.width = 24;
                    this._cachedSkullImg.height = 24;
                    this._cachedSkullImg.style.verticalAlign = 'middle';
                    const skullCtx = this._cachedSkullImg.getContext('2d');
            skullCtx.imageSmoothingEnabled = false;
            skullCtx.drawImage(skullCanvas, 0, 0);
                    this.hud.kills.appendChild(this._cachedSkullImg);
                }
                this._cachedKillsTextNode = document.createTextNode(` ${Utils.formatNumber(data.kills)}`);
                this.hud.kills.appendChild(this._cachedKillsTextNode);
            } else {
                // Обновляем только текст (без создания новых элементов)
                this._cachedKillsTextNode.nodeValue = ` ${Utils.formatNumber(data.kills)}`;
            }
        }
    }
    
    updateWeaponsDisplay() {
        const container = this.hud.weaponsDisplay;
        container.innerHTML = '';
        
        const weapons = this.game.getWeapons();
        for (let i = 0, len = weapons.length; i < len; i++) {
            const weapon = weapons[i];
            const slot = document.createElement('div');
            slot.className = 'weapon-slot' + (weapon.isEvolved ? ' evolved' : '');
            
            // Use canvas icon
            const weaponCanvas = getSpriteIcon('weapon', weapon.data.id);
            if (weaponCanvas) {
                const weaponImg = document.createElement('canvas');
                weaponImg.width = 32;
                weaponImg.height = 32;
                const weaponCtx = weaponImg.getContext('2d');
                weaponCtx.imageSmoothingEnabled = false;
                weaponCtx.drawImage(weaponCanvas, 0, 0);
                slot.appendChild(weaponImg);
            }
            
            slot.title = `${weapon.data.name} Lv.${weapon.level}`;
            container.appendChild(slot);
        }
    }
    
    showLevelUpModal(data) {
        document.getElementById('new-level-text').textContent = `Level ${data.level}`;
        
        const optionsContainer = document.getElementById('upgrade-options');
        optionsContainer.innerHTML = '';
        
        const opts = data.options;
        for (let i = 0, len = opts.length; i < len; i++) {
            const option = opts[i];
            const optionEl = document.createElement('div');
            optionEl.className = 'upgrade-option';
            
            if (option.type === 'newWeapon' || option.type === 'newPassive') {
                optionEl.classList.add('new-weapon');
            }
            
            // Create upgrade icon using canvas
            const iconSpan = document.createElement('span');
            iconSpan.className = 'upgrade-icon';
            
            let iconCanvas = null;
            if (option.type === 'weapon' || option.type === 'newWeapon' || option.type === 'weaponUpgrade') {
                iconCanvas = getSpriteIcon('weapon', option.id);
            } else if (option.type === 'passive' || option.type === 'newPassive' || option.type === 'passiveUpgrade') {
                iconCanvas = getSpriteIcon('item', option.id);
            }
            
            if (iconCanvas) {
                const iconImg = document.createElement('canvas');
                iconImg.width = 32;
                iconImg.height = 32;
                const iconCtx = iconImg.getContext('2d');
                iconCtx.imageSmoothingEnabled = false;
                iconCtx.drawImage(iconCanvas, 0, 0);
                iconSpan.appendChild(iconImg);
            }
            
            const infoDiv = document.createElement('div');
            infoDiv.className = 'upgrade-info';
            infoDiv.innerHTML = `
                <h4>${option.name}</h4>
                <p>${option.description}</p>
                <span class="upgrade-level">Level ${option.level}</span>
            `;
            
            optionEl.appendChild(iconSpan);
            optionEl.appendChild(infoDiv);
            
            optionEl.addEventListener('click', () => {
                this.hideModal('levelup');
                this.game.selectUpgrade(option);
            });
            
            optionsContainer.appendChild(optionEl);
        }
        
        this.showModal('levelup');
    }
    
    updatePauseModal() {
        document.getElementById('pause-time').textContent = Utils.formatTime(this.game.gameTime);
        document.getElementById('pause-level').textContent = this.game.player.level;
        document.getElementById('pause-kills').textContent = this.game.kills;
        
        const weaponsList = document.getElementById('pause-weapons-list');
        weaponsList.innerHTML = '';
        
        const pauseWeapons = this.game.getWeapons();
        for (let i = 0, len = pauseWeapons.length; i < len; i++) {
            const weapon = pauseWeapons[i];
            const slot = document.createElement('div');
            slot.className = 'weapon-slot' + (weapon.isEvolved ? ' evolved' : '');
            
            // Use canvas icon
            const weaponCanvas = getSpriteIcon('weapon', weapon.data.id);
            if (weaponCanvas) {
                const weaponImg = document.createElement('canvas');
                weaponImg.width = 32;
                weaponImg.height = 32;
                const weaponCtx = weaponImg.getContext('2d');
                weaponCtx.imageSmoothingEnabled = false;
                weaponCtx.drawImage(weaponCanvas, 0, 0);
                slot.appendChild(weaponImg);
            }
            
            weaponsList.appendChild(slot);
        }
    }
    
    handleGameOver(data) {
        // Update stats
        this.stats.deaths++;
        this.stats.totalKills += data.kills;
        this.stats.totalGold += data.gold;
        Utils.storage.set('magicBaser_stats', this.stats);
        
        // Add gold
        this.gold += data.gold;
        Utils.storage.set('magicBaser_gold', this.gold);
        
        // Check unlocks
        this.checkUnlocks();
        
        // Update modal
        const wasKilledByDeath = data.time >= 30 * 60;
        document.getElementById('gameover-title').textContent = 
            wasKilledByDeath ? '💀 DEATH CAME' : '💀 GAME OVER';
        
        document.getElementById('final-time').textContent = Utils.formatTime(data.time);
        document.getElementById('final-level').textContent = data.level;
        document.getElementById('final-kills').textContent = Utils.formatNumber(data.kills);
        document.getElementById('final-gold').textContent = `+${data.gold}`;
        
        // Show Revive button if wallet connected
        const reviveBtn = document.getElementById('btn-revive');
        const revivesInfo = document.getElementById('revives-available');
        
        if (typeof shopContract !== 'undefined' && shopContract.contract) {
            reviveBtn.style.display = 'flex';
            
            // Всегда платное воскрешение - показываем цену
            revivesInfo.style.display = 'none';  // Убираем "X revives available"
            reviveBtn.querySelector('.revive-price').textContent = '0.00030 ETH';
        } else {
            reviveBtn.style.display = 'none';
            revivesInfo.style.display = 'none';
        }
        
        this.showModal('gameover');
    }
    
    showChestModal(rewards) {
        this.game.pause();
        
        const container = document.getElementById('chest-rewards');
        container.innerHTML = '';
        
        for (let i = 0, len = rewards.length; i < len; i++) {
            const reward = rewards[i];
            const rewardEl = document.createElement('div');
            rewardEl.className = 'chest-reward';
            
            const iconSpan = document.createElement('span');
            iconSpan.className = 'reward-icon';
            
            // Get appropriate icon
            let rewardCanvas = null;
            if (reward.type === 'gold') {
                rewardCanvas = getSpriteIcon('ui', 'gold');
            } else if (reward.type === 'weapon') {
                rewardCanvas = getSpriteIcon('weapon', reward.id);
            } else if (reward.type === 'passive') {
                rewardCanvas = getSpriteIcon('item', reward.id);
            } else {
                rewardCanvas = getSpriteIcon('ui', 'chest');
            }
            
            if (rewardCanvas) {
                const rewardImg = document.createElement('canvas');
                rewardImg.width = 32;
                rewardImg.height = 32;
                const rewardCtx = rewardImg.getContext('2d');
                rewardCtx.imageSmoothingEnabled = false;
                rewardCtx.drawImage(rewardCanvas, 0, 0);
                iconSpan.appendChild(rewardImg);
            }
            
            const nameSpan = document.createElement('span');
            nameSpan.className = 'reward-name';
            nameSpan.textContent = reward.name;
            
            rewardEl.appendChild(iconSpan);
            rewardEl.appendChild(nameSpan);
            container.appendChild(rewardEl);
        }
        
        this.showModal('chest');
    }
    
    showBossWarning(bossName) {
        // Create warning element
        const warning = document.createElement('div');
        warning.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            font-family: 'Cinzel', serif;
            font-size: 32px;
            font-weight: bold;
            color: #ff4444;
            text-shadow: 0 0 20px rgba(255, 0, 0, 0.8);
            animation: bossWarning 2s ease-out forwards;
            z-index: 200;
            pointer-events: none;
        `;
        warning.textContent = `⚠️ ${bossName} ⚠️`;
        
        const style = document.createElement('style');
        style.textContent = `
            @keyframes bossWarning {
                0% { opacity: 0; transform: translate(-50%, -50%) scale(0.5); }
                20% { opacity: 1; transform: translate(-50%, -50%) scale(1.2); }
                80% { opacity: 1; transform: translate(-50%, -50%) scale(1); }
                100% { opacity: 0; transform: translate(-50%, -50%) scale(0.8); }
            }
        `;
        document.head.appendChild(style);
        
        document.body.appendChild(warning);
        
        globalTimers.setTimeout(() => {
            warning.remove();
        }, 2000);
    }
    
    showRevivalEffect(remaining) {
        const effect = document.createElement('div');
        effect.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            font-family: 'Cinzel', serif;
            font-size: 28px;
            font-weight: bold;
            color: #44ff44;
            text-shadow: 0 0 20px rgba(0, 255, 0, 0.8);
            animation: revivalEffect 1.5s ease-out forwards;
            z-index: 200;
            pointer-events: none;
        `;
        effect.textContent = `✨ REVIVAL! (${remaining} left) ✨`;
        
        document.body.appendChild(effect);
        
        globalTimers.setTimeout(() => {
            effect.remove();
        }, 1500);
    }
    
    checkSecretCode(code) {
        const secret = GAME_DATA.secretCodes[code.toLowerCase()];
        if (!secret) return;
        
        switch (secret.type) {
            case 'character':
                if (!this.unlockedCharacters.includes(secret.unlock)) {
                    this.unlockedCharacters.push(secret.unlock);
                    Utils.storage.set('magicBaser_characters', this.unlockedCharacters);
                    showToast(`🎉 Character ${GAME_DATA.characters[secret.unlock].name} unlocked!`, 'success');
                }
                break;
                
            case 'music':
            case 'map':
                showToast(secret.message, 'info');
                break;
                
            case 'testWave':
                this.testStartWave = secret.wave;
                showToast(`⚡ ${secret.message}`, 'info');
                break;
                
            case 'testEvolution':
                this.testEvolutionMode = true;
                showToast(`✨ ${secret.message}`, 'info');
                break;
                
            case 'testGodmode':
                this.testStartWave = secret.wave;
                this.testEvolutionMode = secret.evolution;
                showToast(`👑 ${secret.message}`, 'success');
                break;
        }
    }
    
    checkUnlocks() {
        // Check time-based unlocks
        const stats = this.stats;
        
        // Krochi - die 100 times
        if (stats.deaths >= 100 && !this.unlockedCharacters.includes('krochi')) {
            this.unlockedCharacters.push('krochi');
            Utils.storage.set('magicBaser_characters', this.unlockedCharacters);
        }
        
        // Dommario - collect 5000 gold total
        if (stats.totalGold >= 5000 && !this.unlockedCharacters.includes('dommario')) {
            this.unlockedCharacters.push('dommario');
            Utils.storage.set('magicBaser_characters', this.unlockedCharacters);
        }
        
        // Gennaro - reach minute 20 (checked during game)
        // For now, unlock after 1000 kills
        if (stats.totalKills >= 1000 && !this.unlockedCharacters.includes('gennaro')) {
            this.unlockedCharacters.push('gennaro');
            Utils.storage.set('magicBaser_characters', this.unlockedCharacters);
        }
    }
    
    /**
     * FIX #24: Destroy method - очистка всех event listeners
     * Вызывать при уничтожении UIManager для предотвращения утечек памяти
     */
    destroy() {
        // Удаляем все отслеживаемые event listeners
        if (this._eventListeners) {
            this._eventListeners.removeAll();
        }
        
        // Очищаем кэши
        this._cachedSkullCanvas = null;
        this._cachedSkullImg = null;
        this._cachedKillsTextNode = null;
        
        console.log('[UI] UIManager destroyed');
    }
}
