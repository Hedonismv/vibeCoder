// ===== VAMPIRE SURVIVORS - UTILITIES =====
// Вспомогательные функции и классы для игры
// Включает математические операции, пулы объектов, события и оптимизации

// ===== ГЛОБАЛЬНЫЕ КОНСТАНТЫ =====
const TWO_PI = Math.PI * 2;
const HALF_PI = Math.PI * 0.5;
const QUARTER_PI = Math.PI * 0.25;
const PI = Math.PI;
const DEG_TO_RAD = Math.PI / 180;

// ===== ФЛАГ РЕНДЕРИНГА ТЕНЕЙ (отключается при низком FPS) =====
let RENDER_SHADOWS = true;

// Быстрая установка shadowBlur с проверкой флага
const setShadowBlur = (ctx, value) => {
    ctx.shadowBlur = RENDER_SHADOWS ? value : 0;
};

// Функция для переключения теней
const setRenderShadows = (enabled) => {
    RENDER_SHADOWS = enabled;
};

// ===== ОПТИМИЗАЦИЯ: Таблица случайных чисел =====
const RANDOM_TABLE_SIZE = 4096;
const RANDOM_TABLE = new Float32Array(RANDOM_TABLE_SIZE);
for (let i = 0; i < RANDOM_TABLE_SIZE; i++) RANDOM_TABLE[i] = Math.random();
let _randomIndex = 0;

// Быстрый random без вызова Math.random()
const fastRandom = () => RANDOM_TABLE[(_randomIndex++) & (RANDOM_TABLE_SIZE - 1)];

// ===== ОПТИМИЗАЦИЯ: Статические буферы для fastInvSqrt =====
const _invSqrtFloat = new Float32Array(1);
const _invSqrtInt = new Int32Array(_invSqrtFloat.buffer);

// Быстрый random в диапазоне
const fastRandomRange = (min, max) => min + fastRandom() * (max - min);

// Быстрый random int
const fastRandomInt = (min, max) => min + ((fastRandom() * (max - min + 1)) | 0);

// ===== ОПТИМИЗАЦИЯ: Быстрый atan2 (полиномиальная аппроксимация) =====
// Точность ~0.005 радиан, но в 3-5x быстрее Math.atan2
const fastAtan2 = (y, x) => {
    const ax = x < 0 ? -x : x;
    const ay = y < 0 ? -y : y;
    const a = ax < ay ? ax / ay : ay / ax;
    const s = a * a;
    let r = ((-0.0464964749 * s + 0.15931422) * s - 0.327622764) * s * a + a;
    if (ay > ax) r = 1.5707963267948966 - r; // PI/2
    if (x < 0) r = 3.141592653589793 - r;    // PI
    if (y < 0) r = -r;
    return r;
};

// ===== ОПТИМИЗАЦИЯ: Кэш RGBA строк =====
const COLOR_CACHE = new Map();
const COLOR_CACHE_MAX = 5000; // FIX: Лимит размера кэша для предотвращения утечки памяти

const rgba = (r, g, b, a) => {
    // ИСПРАВЛЕНО: используем >>> 0 для unsigned 32-bit ключа
    const key = (((r << 24) | (g << 16) | (b << 8) | ((a * 100) | 0)) >>> 0);
    let color = COLOR_CACHE.get(key);
    if (!color) {
        // FIX: Очищаем кэш если он слишком большой
        if (COLOR_CACHE.size >= COLOR_CACHE_MAX) {
            COLOR_CACHE.clear();
        }
        color = `rgba(${r},${g},${b},${a})`;
        COLOR_CACHE.set(key, color);
    }
    return color;
};

const rgb = (r, g, b) => {
    const key = (r << 16) | (g << 8) | b;
    let color = COLOR_CACHE.get(key);
    if (!color) {
        // FIX: Очищаем кэш если он слишком большой
        if (COLOR_CACHE.size >= COLOR_CACHE_MAX) {
            COLOR_CACHE.clear();
        }
        color = `rgb(${r},${g},${b})`;
        COLOR_CACHE.set(key, color);
    }
    return color;
};

/**
 * Объект с утилитарными функциями
 * @namespace Utils
 */
const Utils = {
    // ===== FAST TRIG LOOKUP TABLE =====
    _trigInit: false,
    _sinLUT: null,
    _cosLUT: null,
    _trigSize: 2048,
    _trigStep: 0,
    _trigMask: 2047, // size-1, works if size is power of two
    
    // Random number between min and max (ОПТИМИЗИРОВАНО: fastRandom)
    random: (min, max) => fastRandom() * (max - min) + min,
    
    // Random integer between min and max (inclusive)
    // ОПТИМИЗАЦИЯ: fastRandom вместо Math.random
    randomInt: (min, max) => ((fastRandom() * (max - min + 1)) | 0) + min,
    
    // Random element from array (ОПТИМИЗИРОВАНО)
    randomElement: (arr) => arr[(fastRandom() * arr.length) | 0],
    
    // ===== FAST RANDOM (pre-computed table) =====
    fastRandom: fastRandom,
    fastRandomRange: fastRandomRange,
    fastRandomInt: fastRandomInt,
    fastRandomElement: (arr) => arr[(fastRandom() * arr.length) | 0],
    
    // Distance between two points (используй distanceSq где возможно!)
    distance: (x1, y1, x2, y2) => Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2),
    
    // Distance squared - БЕЗ sqrt, используй для сравнений!
    distanceSq: (x1, y1, x2, y2) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        return dx * dx + dy * dy;
    },
    
    // Angle between two points (ОПТИМИЗИРОВАНО: fastAtan2)
    angle: (x1, y1, x2, y2) => fastAtan2(y2 - y1, x2 - x1),
    
    // Expose fastAtan2 as method
    fastAtan2: fastAtan2,
    
    // Fast inverse square root (Quake III algorithm adapted)
    // ОПТИМИЗИРОВАНО: реюзабельные буферы вместо new Float32Array каждый вызов
    fastInvSqrt: (x) => {
        const halfX = 0.5 * x;
        _invSqrtFloat[0] = x;
        _invSqrtInt[0] = 0x5f3759df - (_invSqrtInt[0] >> 1);
        let y = _invSqrtFloat[0];
        y = y * (1.5 - (halfX * y * y));
        return y;
    },
    
    // ОПТИМИЗАЦИЯ: реюзабельный объект для normalize
    _normalizeResult: { x: 0, y: 0 },
    
    // Normalize vector (ОПТИМИЗИРОВАНО: реюзабельный объект)
    normalize: (x, y) => {
        const lenSq = x * x + y * y;
        const r = Utils._normalizeResult;
        if (lenSq === 0) {
            r.x = 0;
            r.y = 0;
            return r;
        }
        // ОПТИМИЗАЦИЯ: fastInvSqrt вместо 1/Math.sqrt
        const invLen = Utils.fastInvSqrt(lenSq);
        r.x = x * invLen;
        r.y = y * invLen;
        return r;
    },
    
    // Lerp
    lerp: (a, b, t) => a + (b - a) * t,
    
    // Clamp value
    clamp: (value, min, max) => Math.min(Math.max(value, min), max),
    
    // Format time as MM:SS
    formatTime: (seconds) => {
        const mins = (seconds / 60) | 0;
        const secs = (seconds % 60) | 0;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    },
    
    // Format number with K/M suffix
    formatNumber: (num) => {
        if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
        if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
        return num.toString();
    },
    
    // Check circle-circle collision (ОПТИМИЗИРОВАНО: без sqrt)
    circleCollision: (x1, y1, r1, x2, y2, r2) => {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const distSq = dx * dx + dy * dy;
        const radiiSum = r1 + r2;
        return distSq < radiiSum * radiiSum;
    },

    // ===== FAST TRIG (sin/cos) с LUT =====
    initTrigLUT() {
        if (Utils._trigInit) return;
        Utils._trigInit = true;
        const size = Utils._trigSize;
        const step = (Math.PI * 2) / size;
        Utils._trigStep = step;
        Utils._trigMask = size - 1; // size should stay power-of-two (2048)
        Utils._sinLUT = new Float32Array(size);
        Utils._cosLUT = new Float32Array(size);
        for (let i = 0; i < size; i++) {
            const angle = i * step;
            Utils._sinLUT[i] = Math.sin(angle);
            Utils._cosLUT[i] = Math.cos(angle);
        }
    },
    
    fastSin(rad) {
        const idx = (rad * (1 / Utils._trigStep)) & Utils._trigMask;
        return Utils._sinLUT[idx];
    },
    
    fastCos(rad) {
        const idx = (rad * (1 / Utils._trigStep)) & Utils._trigMask;
        return Utils._cosLUT[idx];
    },
    
    // ===== ГЛОБАЛЬНЫЙ КЭШ ГРАДИЕНТОВ =====
    _gradientCache: new Map(),
    _gradientCacheLimit: 500,
    
    /**
     * Получить или создать радиальный градиент
     * @param {CanvasRenderingContext2D} ctx
     * @param {string} key - уникальный ключ (размер_цвет1_цвет2...)
     * @param {number} cx - центр X
     * @param {number} cy - центр Y
     * @param {number} r0 - внутренний радиус
     * @param {number} r1 - внешний радиус
     * @param {Array} stops - массив [offset, color]
     */
    getRadialGradient(ctx, key, cx, cy, r0, r1, stops) {
        let gradient = Utils._gradientCache.get(key);
        if (!gradient) {
            // Очистка кэша при переполнении
            if (Utils._gradientCache.size >= Utils._gradientCacheLimit) {
                const first = Utils._gradientCache.keys().next().value;
                Utils._gradientCache.delete(first);
            }
            gradient = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
            for (const [offset, color] of stops) {
                gradient.addColorStop(offset, color);
            }
            Utils._gradientCache.set(key, gradient);
        }
        return gradient;
    },
    
    /**
     * Получить или создать линейный градиент
     */
    getLinearGradient(ctx, key, x0, y0, x1, y1, stops) {
        let gradient = Utils._gradientCache.get(key);
        if (!gradient) {
            if (Utils._gradientCache.size >= Utils._gradientCacheLimit) {
                const first = Utils._gradientCache.keys().next().value;
                Utils._gradientCache.delete(first);
            }
            gradient = ctx.createLinearGradient(x0, y0, x1, y1);
            for (const [offset, color] of stops) {
                gradient.addColorStop(offset, color);
            }
            Utils._gradientCache.set(key, gradient);
        }
        return gradient;
    },
    
    // Check if point is in rectangle
    pointInRect: (px, py, rx, ry, rw, rh) => {
        return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
    },
    
    // ОПТИМИЗАЦИЯ: реюзабельный объект для getSpawnPosition
    _spawnPos: { x: 0, y: 0 },
    
    // Get spawn position outside screen (ОПТИМИЗИРОВАНО: реюзабельный объект)
    getSpawnPosition: (playerX, playerY, canvasWidth, canvasHeight, margin = 100) => {
        const side = Utils.randomInt(0, 3);
        const pos = Utils._spawnPos;
        
        switch (side) {
            case 0: // Top
                pos.x = Utils.random(playerX - canvasWidth, playerX + canvasWidth);
                pos.y = playerY - canvasHeight / 2 - margin;
                break;
            case 1: // Right
                pos.x = playerX + canvasWidth / 2 + margin;
                pos.y = Utils.random(playerY - canvasHeight, playerY + canvasHeight);
                break;
            case 2: // Bottom
                pos.x = Utils.random(playerX - canvasWidth, playerX + canvasWidth);
                pos.y = playerY + canvasHeight / 2 + margin;
                break;
            case 3: // Left
                pos.x = playerX - canvasWidth / 2 - margin;
                pos.y = Utils.random(playerY - canvasHeight, playerY + canvasHeight);
                break;
        }
        
        return pos;
    },
    
    // Get closest enemy to player (ОПТИМИЗИРОВАНО: квадрат дистанции)
    getClosestEnemy: (playerX, playerY, enemies) => {
        let closest = null;
        let closestDistSq = Infinity;
        const len = enemies.length;
        
        for (let i = 0; i < len; i++) {
            const enemy = enemies[i];
            if (!enemy || !enemy.active) continue;
            const dx = enemy.x - playerX;
            const dy = enemy.y - playerY;
            const distSq = dx * dx + dy * dy;
            if (distSq < closestDistSq) {
                closestDistSq = distSq;
                closest = enemy;
            }
        }
        
        return closest;
    },
    
    // Get random enemy in range
    getRandomEnemyInRange: (playerX, playerY, enemies, range) => {
        const rangeSq = range * range;
        Utils._tmpEnemies = Utils._tmpEnemies || [];
        const buf = Utils._tmpEnemies;
        buf.length = 0;
        for (let i = 0, len = enemies.length; i < len; i++) {
            const e = enemies[i];
            if (!e || !e.active) continue;
            const dx = playerX - e.x;
            const dy = playerY - e.y;
            if (dx * dx + dy * dy < rangeSq) buf.push(e);
        }
        if (buf.length === 0) return null;
        const idx = (fastRandom() * buf.length) | 0;
        return buf[idx];
    },
    
    // Weighted random selection (ОПТИМИЗИРОВАНО)
    weightedRandom: (items, weights) => {
        let total = 0;
        for (let i = 0, len = weights.length; i < len; i++) total += weights[i];
        let random = fastRandom() * total;
        
        for (let i = 0; i < items.length; i++) {
            random -= weights[i];
            if (random <= 0) return items[i];
        }
        
        return items[items.length - 1];
    },
    
    // Shuffle array (создаёт копию) - ОПТИМИЗИРОВАНО: fastRandom
    shuffle: (arr) => {
        const result = [...arr];
        for (let i = result.length - 1; i > 0; i--) {
            const j = (fastRandom() * (i + 1)) | 0;
            const tmp = result[i];
            result[i] = result[j];
            result[j] = tmp;
        }
        return result;
    },
    
    // ОПТИМИЗАЦИЯ: In-place shuffle (без создания копии)
    shuffleInPlace: (arr) => {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = (fastRandom() * (i + 1)) | 0;
            const tmp = arr[i];
            arr[i] = arr[j];
            arr[j] = tmp;
        }
        return arr;
    },
    
    // Deep clone object
    // FIX: Используем structuredClone для поддержки Date, Map, Set, циклических ссылок
    clone: (obj) => {
        // structuredClone доступен в современных браузерах (ES2022)
        if (typeof structuredClone === 'function') {
            try {
                return structuredClone(obj);
            } catch (e) {
                // Fallback если объект содержит функции или символы
            }
        }
        // Fallback для старых браузеров
        return JSON.parse(JSON.stringify(obj));
    },
    
    // Check if mobile device
    isMobile: () => {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
               (navigator.maxTouchPoints && navigator.maxTouchPoints > 2);
    },
    
    // Local storage helpers
    storage: {
        get: (key, defaultValue = null) => {
            try {
                const item = localStorage.getItem(key);
                return item ? JSON.parse(item) : defaultValue;
            } catch {
                return defaultValue;
            }
        },
        
        set: (key, value) => {
            try {
                localStorage.setItem(key, JSON.stringify(value));
                return true;
            } catch {
                return false;
            }
        }
    },
    
    // Create particle effect data
    createParticle: (x, y, color, size = 3, speed = 100, lifetime = 0.5) => {
        // ИСПРАВЛЕНО: используем TWO_PI вместо Math.PI * 2
        const angle = Utils.random(0, TWO_PI);
        return {
            x, y,
            vx: Utils.fastCos(angle) * speed,
            vy: Utils.fastSin(angle) * speed,
            color,
            size,
            lifetime,
            maxLifetime: lifetime,
            active: true
        };
    },
    
    // Ease functions
    ease: {
        linear: (t) => t,
        easeIn: (t) => t * t,
        easeOut: (t) => t * (2 - t),
        easeInOut: (t) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t
    }
};

// Инициализируем LUT для быстрых sin/cos сразу при загрузке
Utils.initTrigLUT();

// Object pool for performance
// ОПТИМИЗИРОВАНО: O(1) release вместо O(n) indexOf + splice
class ObjectPool {
    // FIX #54: Добавлен maxPoolSize для предотвращения утечки памяти
    constructor(createFn, resetFn, initialSize = 100, maxPoolSize = 500) {
        this.createFn = createFn;
        this.resetFn = resetFn;
        this.pool = [];
        this.active = [];
        this.maxPoolSize = maxPoolSize;  // FIX #54: лимит размера пула
        this._indexMap = new Map(); // O(1) поиск индекса объекта
        
        for (let i = 0; i < initialSize; i++) {
            this.pool.push(this.createFn());
        }
    }
    
    get() {
        let obj = this.pool.pop();
        if (!obj) {
            // FIX #6: Создаём новый объект если пул пуст
            obj = this.createFn();
            if (!obj) {
                console.warn('[ObjectPool] Failed to create object');
                return null;  // FIX #6: Возвращаем null вместо undefined
            }
        }
        obj.active = true;
        // Сохраняем индекс для O(1) удаления
        this._indexMap.set(obj, this.active.length);
        this.active.push(obj);
        return obj;
    }
    
    release(obj) {
        if (!obj || !obj.active) return; // FIX #30: Проверка на null + уже освобождён
        obj.active = false;
        this.resetFn(obj);
        
        // ОПТИМИЗАЦИЯ: O(1) swap-and-pop вместо O(n) indexOf + splice
        const index = this._indexMap.get(obj);
        if (index !== undefined) {
            const lastIdx = this.active.length - 1;
            if (index !== lastIdx) {
                // Перемещаем последний элемент на место удаляемого
                const lastObj = this.active[lastIdx];
                this.active[index] = lastObj;
                this._indexMap.set(lastObj, index);
            }
            this.active.pop();
            this._indexMap.delete(obj);
        }
        
        // FIX #54: Не добавляем в пул если превышен лимит (garbage collection удалит объект)
        if (this.pool.length < this.maxPoolSize) {
        this.pool.push(obj);
        }
    }
    
    releaseAll() {
        // ОПТИМИЗАЦИЯ: очищаем за O(n) вместо O(n²)
        for (let i = 0, len = this.active.length; i < len; i++) {
            const obj = this.active[i];
            obj.active = false;
            this.resetFn(obj);
            this.pool.push(obj);
        }
        this.active.length = 0;
        this._indexMap.clear();
    }
    
    getActive() {
        return this.active;
    }
}

/**
 * Простой эмиттер событий
 * Позволяет подписываться на события и отправлять их
 * @class EventEmitter
 */
class EventEmitter {
    constructor() {
        this.events = {};
    }
    
    on(event, listener) {
        if (!this.events[event]) {
            this.events[event] = [];
        }
        this.events[event].push(listener);
    }
    
    off(event, listener) {
        if (!this.events[event]) return;
        const arr = this.events[event];
        for (let i = arr.length - 1; i >= 0; i--) {
            if (arr[i] === listener) {
                arr[i] = arr[arr.length - 1];
                arr.pop();
            }
        }
    }
    
    emit(event, ...args) {
        if (!this.events[event]) return;
        // ИСПРАВЛЕНО: for-i вместо forEach для производительности
        const listeners = this.events[event];
        for (let i = 0, len = listeners.length; i < len; i++) {
            listeners[i](...args);
        }
    }
}

/**
 * Пространственная хеш-сетка для оптимизации коллизий
 * ОПТИМИЗИРОВАНО: числовые ключи, переиспользуемые массивы
 * @class SpatialHashGrid
 */
class SpatialHashGrid {
    constructor(cellSize = 100) {
        this.cellSize = cellSize;
        this.invCellSize = 1 / cellSize; // Умножение быстрее деления
        this.grid = new Map();
        this._queryResults = []; // Переиспользуемый массив для query
    }
    
    // Числовой ключ вместо строки (быстрее хеширование)
    _getKey(x, y) {
        const cx = (x * this.invCellSize) | 0;
        const cy = (y * this.invCellSize) | 0;
        // Cantor pairing function для уникального ключа
        return ((cx + cy) * (cx + cy + 1) / 2) + cy;
    }
    
    clear() {
        this.grid.clear();
    }
    
    insert(entity) {
        const key = this._getKey(entity.x, entity.y);
        let cell = this.grid.get(key);
        if (!cell) {
            cell = [];
            this.grid.set(key, cell);
        }
        cell.push(entity);
    }
    
    getNearby(x, y, radius = 1) {
        const results = this._queryResults;
        results.length = 0; // Очищаем без создания нового массива
        
        const cx = (x * this.invCellSize) | 0;
        const cy = (y * this.invCellSize) | 0;
        
        for (let dx = -radius; dx <= radius; dx++) {
            const ncx = cx + dx;
            for (let dy = -radius; dy <= radius; dy++) {
                const ncy = cy + dy;
                const key = ((ncx + ncy) * (ncx + ncy + 1) / 2) + ncy;
                const cell = this.grid.get(key);
                if (cell) {
                    // Быстрее чем spread operator
                    const cellLen = cell.length;
                    for (let i = 0; i < cellLen; i++) {
                        results.push(cell[i]);
                    }
                }
            }
        }
        
        return results;
    }
    
    // Alias for getNearby - used by weapons.js
    query(x, y, width = 50, height = 50) {
        // Convert pixel radius to cell radius
        const cellRadius = Math.ceil(Math.max(width, height) * this.invCellSize * 0.5);
        return this.getNearby(x + width * 0.5, y + height * 0.5, cellRadius);
    }
    
    rebuild(entities) {
        this.clear();
        const len = entities.length;
        for (let i = 0; i < len; i++) {
            const entity = entities[i];
            if (entity.active) {
                this.insert(entity);
            }
        }
    }
}

/**
 * Кэш для рендеринга текста в offscreen canvas
 * Избегает повторного рендеринга одинакового текста
 */
class TextCache {
    constructor(maxSize = 100) {
        this.cache = new Map();
        this.maxSize = maxSize;
    }
    
    /**
     * Получить или создать кэшированный текст
     * @param {string} text - текст для рендера
     * @param {string} font - шрифт (напр. "bold 24px Cinzel")
     * @param {string} fillStyle - цвет заливки
     * @param {string} strokeStyle - цвет обводки (опционально)
     * @param {number} lineWidth - толщина обводки
     * @returns {{canvas: HTMLCanvasElement, width: number, height: number}}
     */
    get(text, font, fillStyle, strokeStyle = null, lineWidth = 0) {
        const key = `${text}_${font}_${fillStyle}_${strokeStyle}_${lineWidth}`;
        
        if (this.cache.has(key)) {
            return this.cache.get(key);
        }
        
        // LRU очистка при переполнении
        if (this.cache.size >= this.maxSize) {
            const firstKey = this.cache.keys().next().value;
            this.cache.delete(firstKey);
        }
        
        // Создаём offscreen canvas
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        
        // Измеряем текст
        ctx.font = font;
        const metrics = ctx.measureText(text);
        const fontSizeMatch = font.match(/(\d+)px/);
        const fontSize = fontSizeMatch ? parseInt(fontSizeMatch[1], 10) : 16;
        const width = Math.max(10, Math.ceil(metrics.width) + lineWidth * 2 + 4);
        const height = Math.max(10, Math.ceil(fontSize * 1.4) + lineWidth * 2);
        
        canvas.width = width;
        canvas.height = height;
        
        // Рендерим
        ctx.font = font;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        
        const cx = width / 2;
        const cy = height / 2;
        
        if (strokeStyle && lineWidth > 0) {
            ctx.strokeStyle = strokeStyle;
            ctx.lineWidth = lineWidth;
            ctx.strokeText(text, cx, cy);
        }
        
        ctx.fillStyle = fillStyle;
        ctx.fillText(text, cx, cy);
        
        const result = { canvas, width, height };
        this.cache.set(key, result);
        return result;
    }
    
    /**
     * Отрисовать кэшированный текст
     * @param {CanvasRenderingContext2D} ctx
     * @param {string} text
     * @param {number} x - центр X
     * @param {number} y - центр Y
     * @param {string} font
     * @param {string} fillStyle
     * @param {string} strokeStyle
     * @param {number} lineWidth
     */
    draw(ctx, text, x, y, font, fillStyle, strokeStyle = null, lineWidth = 0) {
        if (!text) return; // Пустой текст - не рисуем
        const cached = this.get(text, font, fillStyle, strokeStyle, lineWidth);
        if (!cached || !cached.canvas || cached.canvas.width === 0) return;
        ctx.drawImage(
            cached.canvas,
            (x - cached.width / 2) | 0,
            (y - cached.height / 2) | 0
        );
    }
    
    /**
     * Очистить кэш
     */
    clear() {
        this.cache.clear();
    }
}

// Глобальный экземпляр кэша текста
const textCache = new TextCache(150);
