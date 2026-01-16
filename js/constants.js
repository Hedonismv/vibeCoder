/**
 * ============================================================================
 * CONSTANTS - ГЛОБАЛЬНЫЕ КОНСТАНТЫ И УТИЛИТЫ
 * ============================================================================
 * 
 * Этот файл содержит:
 * - Константы цен и конфигурации
 * - ID персонажей
 * - Fallback RPC endpoints
 * - Утилиты debounce/throttle
 * - Управление таймерами
 */

// =============================================================================
// DEBUG MODE - Установить false для production
// =============================================================================

const DEBUG_MODE = false; // FIX: Установить false для production сборки

/**
 * Обёртка для console.log - выводит только в debug режиме
 * @param {...any} args - аргументы для console.log
 */
const debugLog = DEBUG_MODE ? console.log.bind(console) : () => {};
const debugWarn = DEBUG_MODE ? console.warn.bind(console) : () => {};
const debugError = console.error.bind(console); // Ошибки всегда выводим

// =============================================================================
// PRODUCTION: Отключение console.log/warn для performance
// =============================================================================
if (!DEBUG_MODE && typeof window !== 'undefined') {
    // Сохраняем оригинальные методы для debugError
    const originalLog = console.log;
    const originalWarn = console.warn;
    
    // Заменяем на no-op в production (кроме ошибок)
    console.log = () => {};
    console.warn = () => {};
    
    // Восстанавливаем при включении debug через URL (?debug=1)
    if (window.location?.search?.includes('debug=1')) {
        console.log = originalLog;
        console.warn = originalWarn;
    }
}

// =============================================================================
// ЦЕНЫ (единый источник правды)
// =============================================================================

const PRICES = {
    CHARACTER: '0.00030',      // Цена персонажа в ETH
    REVIVE: '0.00030',         // Цена воскрешения в ETH
    CHARACTER_WEI: '300000000000000',  // То же в wei
    REVIVE_WEI: '300000000000000'
};

// =============================================================================
// ID ПЕРСОНАЖЕЙ (избегаем magic strings)
// =============================================================================

const CHARACTER_IDS = {
    // Стартовые
    ANTONIO: 'antonio',
    IMELDA: 'imelda',
    PASQUALINA: 'pasqualina',
    GENNARO: 'gennaro',
    
    // Разблокируемые
    ARCA: 'arca',
    PORTA: 'porta',
    POE: 'poe',
    SUOR_CLERICI: 'suorClerici',
    DOMMARIO: 'dommario',
    KROCHI: 'krochi',
    
    // Секретные
    EXDASH: 'exdash',
    RED: 'red',
    
    // Премиум
    MORTIS: 'mortis',
    VAMPIRA: 'vampira',
    BERSERK: 'berserk',
    LUNA: 'luna',
    IRONCLAD: 'ironclad',
    SPEEDSTER: 'speedster',
    PYROMANCER: 'pyromancer',
    GAMBLER: 'gambler'
};

// Бесплатный персонаж
const FREE_CHARACTER_ID = CHARACTER_IDS.IMELDA;

// Список всех валидных ID (для проверки в контракте)
const VALID_CHARACTER_IDS = Object.values(CHARACTER_IDS);

// =============================================================================
// FIX #14: Добавляем недостающие ID (redDeath вместо red)
// =============================================================================
CHARACTER_IDS.RED_DEATH = 'redDeath';  // FIX #14: правильный ID

// =============================================================================
// FIX #32: Константы состояний игры (вместо magic strings)
// =============================================================================
const GAME_STATES = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    LEVELUP: 'levelup',
    GAMEOVER: 'gameover'
};

// =============================================================================
// FIX #11, #60: Игровые константы (вместо magic numbers)
// =============================================================================
const GAME_CONSTANTS = {
    BAT_SWARM_INTERVAL: 30,           // Интервал роя мышей (секунды)
    BAT_SWARM_COUNT_PER_SIDE: 60,     // Количество мышей С КАЖДОЙ стороны
    BAT_SWARM_BONUS_PER_3_WAVES: 10,  // +10 мышей каждые 3 волны
    BAT_SWARM_MIN_WAVE: 3,            // Минимальная волна для роя
    FATALITY_KILL_THRESHOLD: 10,      // Убийств для FATALITY
    DEMO_SPAWN_INTERVAL: 1.5,         // Интервал спавна в демо-режиме
    TX_TIMEOUT: 60000,                // Таймаут транзакции (мс)
    MAX_LEVEL: 200,                   // Максимальный уровень персонажа
    XP_REDUCTION_WAVE: 3,             // После этой волны XP уменьшается
    XP_REDUCTION_MULT: 0.5            // Множитель уменьшения XP
};

// =============================================================================
// RPC ENDPOINTS (с fallback)
// =============================================================================

const RPC_ENDPOINTS = [
    'https://mainnet.base.org',
    'https://base.llamarpc.com',
    'https://base.publicnode.com',
    'https://1rpc.io/base',
    'https://base.meowrpc.com'
];

// Текущий индекс RPC (для round-robin при ошибках)
let _currentRpcIndex = 0;

/**
 * Получить текущий RPC endpoint
 * @returns {string} URL
 */
function getCurrentRpc() {
    return RPC_ENDPOINTS[_currentRpcIndex];
}

/**
 * Переключиться на следующий RPC (при ошибке)
 * @returns {string} Новый URL
 */
function switchToNextRpc() {
    _currentRpcIndex = (_currentRpcIndex + 1) % RPC_ENDPOINTS.length;
    console.log('[RPC] Switching to:', RPC_ENDPOINTS[_currentRpcIndex]);
    return RPC_ENDPOINTS[_currentRpcIndex];
}

// =============================================================================
// DEBOUNCE / THROTTLE (для предотвращения спама)
// =============================================================================

/**
 * Debounce - откладывает выполнение до прекращения вызовов
 * @param {Function} func - Функция для debounce
 * @param {number} wait - Задержка в мс
 * @returns {Function} Debounced функция
 */
function debounce(func, wait = 300) {
    let timeoutId = null;
    
    const debounced = function(...args) {
        if (timeoutId) {
            clearTimeout(timeoutId);
        }
        timeoutId = setTimeout(() => {
            func.apply(this, args);
            timeoutId = null;
        }, wait);
    };
    
    debounced.cancel = function() {
        if (timeoutId) {
            clearTimeout(timeoutId);
            timeoutId = null;
        }
    };
    
    return debounced;
}

/**
 * Throttle - ограничивает частоту вызовов
 * @param {Function} func - Функция для throttle
 * @param {number} limit - Минимальный интервал в мс
 * @returns {Function} Throttled функция
 */
function throttle(func, limit = 300) {
    let inThrottle = false;
    let lastArgs = null;
    
    return function(...args) {
        if (!inThrottle) {
            func.apply(this, args);
            inThrottle = true;
            setTimeout(() => {
                inThrottle = false;
                if (lastArgs) {
                    func.apply(this, lastArgs);
                    lastArgs = null;
                }
            }, limit);
        } else {
            lastArgs = args;
        }
    };
}

// =============================================================================
// TIMER MANAGER (для отслеживания и очистки таймеров)
// =============================================================================

class TimerManager {
    constructor() {
        this.timeouts = new Set();
        this.intervals = new Set();
        this.animationFrames = new Set();
        
        // FIX: Bind методы к this для использования через переменные
        this.setTimeout = this.setTimeout.bind(this);
        this.setInterval = this.setInterval.bind(this);
        this.requestAnimationFrame = this.requestAnimationFrame.bind(this);
        this.clearTimeout = this.clearTimeout.bind(this);
        this.clearInterval = this.clearInterval.bind(this);
        this.cancelAnimationFrame = this.cancelAnimationFrame.bind(this);
        this.clearAll = this.clearAll.bind(this);
    }
    
    /**
     * setTimeout с отслеживанием
     * @param {Function} callback 
     * @param {number} delay 
     * @returns {number} Timer ID
     */
    setTimeout(callback, delay) {
        // FIX: Явно используем window.setTimeout чтобы избежать рекурсии
        const id = window.setTimeout(() => {
            this.timeouts.delete(id);
            callback();
        }, delay);
        this.timeouts.add(id);
        return id;
    }
    
    /**
     * setInterval с отслеживанием
     * @param {Function} callback 
     * @param {number} interval 
     * @returns {number} Timer ID
     */
    setInterval(callback, interval) {
        // FIX: Явно используем window.setInterval
        const id = window.setInterval(callback, interval);
        this.intervals.add(id);
        return id;
    }
    
    /**
     * requestAnimationFrame с отслеживанием
     * @param {Function} callback 
     * @returns {number} Frame ID
     */
    requestAnimationFrame(callback) {
        // FIX: Явно используем window.requestAnimationFrame
        const id = window.requestAnimationFrame((time) => {
            this.animationFrames.delete(id);
            callback(time);
        });
        this.animationFrames.add(id);
        return id;
    }
    
    /**
     * Очистить конкретный timeout
     * @param {number} id 
     */
    clearTimeout(id) {
        // FIX: Явно используем window.clearTimeout
        window.clearTimeout(id);
        this.timeouts.delete(id);
    }
    
    /**
     * Очистить конкретный interval
     * @param {number} id 
     */
    clearInterval(id) {
        // FIX: Явно используем window.clearInterval
        window.clearInterval(id);
        this.intervals.delete(id);
    }
    
    /**
     * Отменить конкретный animationFrame
     * @param {number} id 
     */
    cancelAnimationFrame(id) {
        // FIX: Явно используем window.cancelAnimationFrame
        window.cancelAnimationFrame(id);
        this.animationFrames.delete(id);
    }
    
    /**
     * Очистить ВСЕ таймеры (вызывать при destroy)
     */
    clearAll() {
        // Очищаем все timeouts
        for (const id of this.timeouts) {
            window.clearTimeout(id);
        }
        this.timeouts.clear();
        
        // Очищаем все intervals
        for (const id of this.intervals) {
            window.clearInterval(id);
        }
        this.intervals.clear();
        
        // Отменяем все animation frames
        for (const id of this.animationFrames) {
            window.cancelAnimationFrame(id);
        }
        this.animationFrames.clear();
        
        console.log('[TimerManager] All timers cleared');
    }
    
    /**
     * Получить статистику
     * @returns {Object}
     */
    getStats() {
        return {
            timeouts: this.timeouts.size,
            intervals: this.intervals.size,
            animationFrames: this.animationFrames.size
        };
    }
}

// Глобальный менеджер таймеров
const globalTimers = new TimerManager();

// =============================================================================
// EVENT LISTENER MANAGER (для отслеживания и очистки)
// =============================================================================

class EventListenerManager {
    constructor() {
        this.listeners = [];
    }
    
    /**
     * Добавить event listener с отслеживанием
     * @param {EventTarget} target - DOM элемент
     * @param {string} event - Тип события
     * @param {Function} handler - Обработчик
     * @param {Object} options - Опции
     */
    add(target, event, handler, options = {}) {
        target.addEventListener(event, handler, options);
        this.listeners.push({ target, event, handler, options });
    }
    
    /**
     * Удалить конкретный listener
     * @param {EventTarget} target 
     * @param {string} event 
     * @param {Function} handler 
     */
    remove(target, event, handler) {
        target.removeEventListener(event, handler);
        // FIX: for-i вместо filter для лучшей производительности
        const newListeners = [];
        for (let i = 0, len = this.listeners.length; i < len; i++) {
            const l = this.listeners[i];
            if (!(l.target === target && l.event === event && l.handler === handler)) {
                newListeners.push(l);
            }
        }
        this.listeners = newListeners;
    }
    
    /**
     * Удалить ВСЕ listeners (вызывать при destroy)
     */
    removeAll() {
        // FIX: for-i вместо forEach
        for (let i = 0, len = this.listeners.length; i < len; i++) {
            const { target, event, handler, options } = this.listeners[i];
            target.removeEventListener(event, handler, options);
        }
        this.listeners = [];
    }
    
    /**
     * Получить количество активных listeners
     * @returns {number}
     */
    getCount() {
        return this.listeners.length;
    }
}

// =============================================================================
// TOAST NOTIFICATION SYSTEM (замена alert())
// =============================================================================

/**
 * Показать toast уведомление
 * @param {string} message - Текст сообщения
 * @param {string} type - Тип: 'success', 'error', 'warning', 'info'
 * @param {number} duration - Длительность в мс (default 3000)
 */
function showToast(message, type = 'info', duration = 3000) {
    // Удаляем старые toast'ы
    const existing = document.querySelectorAll('.game-toast');
    existing.forEach(t => t.remove());
    
    // Конфигурация по типу
    const config = {
        success: { bg: '#22c55e', border: '#4ade80', icon: '✅' },
        error: { bg: '#ef4444', border: '#f87171', icon: '❌' },
        warning: { bg: '#f59e0b', border: '#fbbf24', icon: '⚠️' },
        info: { bg: '#3b82f6', border: '#60a5fa', icon: 'ℹ️' }
    };
    
    const { bg, border, icon } = config[type] || config.info;
    
    const toast = document.createElement('div');
    toast.className = 'game-toast';
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%) translateY(-100px);
        background: linear-gradient(135deg, ${bg} 0%, ${bg}dd 100%);
        border: 3px solid ${border};
        border-radius: 12px;
        padding: 16px 24px;
        color: #fff;
        font-family: 'Press Start 2P', monospace;
        font-size: 10px;
        text-align: center;
        z-index: 999999;
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
        animation: toastSlideIn 0.3s ease forwards;
        display: flex;
        align-items: center;
        gap: 12px;
        max-width: 90vw;
    `;
    
    toast.innerHTML = `
        <span style="font-size: 18px;">${icon}</span>
        <span style="text-shadow: 1px 1px 2px rgba(0,0,0,0.5);">${message}</span>
    `;
    
    // Добавляем анимацию если её нет
    if (!document.getElementById('toast-animations')) {
        const style = document.createElement('style');
        style.id = 'toast-animations';
        style.textContent = `
            @keyframes toastSlideIn {
                from { transform: translateX(-50%) translateY(-100px); opacity: 0; }
                to { transform: translateX(-50%) translateY(0); opacity: 1; }
            }
            @keyframes toastSlideOut {
                from { transform: translateX(-50%) translateY(0); opacity: 1; }
                to { transform: translateX(-50%) translateY(-100px); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(toast);
    
    // Автоудаление
    globalTimers.setTimeout(() => {
        toast.style.animation = 'toastSlideOut 0.3s ease forwards';
        globalTimers.setTimeout(() => toast.remove(), 300);
    }, duration);
}

// =============================================================================
// ЭКСПОРТ (для использования в других файлах)
// =============================================================================

// Всё уже в глобальной области видимости (vanilla JS)
// Для модулей можно добавить:
// export { PRICES, CHARACTER_IDS, ... };

console.log('[Constants] Loaded: PRICES, CHARACTER_IDS, RPC_ENDPOINTS, TimerManager, EventListenerManager, showToast');

