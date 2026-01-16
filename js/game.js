/**
 * ============================================================================
 * GAME ENGINE - ГЛАВНЫЙ ИГРОВОЙ ДВИЖОК
 * ============================================================================
 * 
 * Этот модуль является сердцем игры и отвечает за:
 * 
 * ИГРОВОЙ ЦИКЛ:
 * - gameLoop() - основной цикл (update + render каждый кадр)
 * - update() - обновление всех сущностей
 * - render() - отрисовка всех слоёв
 * 
 * СУЩНОСТИ:
 * - Player - игрок (управление, коллизии, урон)
 * - Enemies - враги (спавн, AI, патфайндинг)
 * - Projectiles - снаряды от оружия
 * - Loot - дроп (XP кристаллы, золото, еда)
 * 
 * СИСТЕМЫ:
 * - BloodSystem - лужи крови на полу
 * - LightingSystem - динамическое освещение
 * - WaveManager - волны врагов и боссы
 * - WeaponManager - оружие игрока
 * - Camera - следование за игроком
 * 
 * РЕНДЕРИНГ (слои снизу вверх):
 * 1. Карта (тайлы)
 * 2. Декорации (руны, травы)
 * 3. Лужи крови
 * 4. XP кристаллы и золото
 * 5. Враги и игрок
 * 6. Снаряды и эффекты
 * 7. Damage numbers
 * 8. HUD и UI
 * 
 * ОПТИМИЗАЦИИ:
 * - Object Pooling для снарядов и врагов
 * - Кэширование строк чисел для damage numbers
 * - Dirty flags для HUD (обновление только при изменении)
 * - Frustum culling (не рендерим за экраном)
 * - Lookup tables вместо switch/if chains
 * 
 * @fileoverview Главный игровой движок Magic Baser
 * @author Magic Baser Team
 */

// ===== VAMPIRE SURVIVORS - GAME ENGINE =====
// Главный игровой движок - управляет игровым циклом, сущностями и рендерингом
// Включает системы освещения, волн и боссов

// ===== ОПТИМИЗАЦИЯ: Константы вынесены из функций =====
const BLOOD_COLORS = ['#8a0000', '#aa0000', '#cc0000', '#660000', '#ff2020'];
const BLOOD_COLORS_LEN = BLOOD_COLORS.length;

// Маппинг типов источников света на спрайты декораций
const LIGHT_TYPE_TO_SPRITE = {
    'lantern': 'lantern', 'torch': 'torch', 'candle': 'candle',
    'fireBrazier': 'fireBrazier', 'magicCrystal': 'magicCrystal',
    'blueCrystal': 'blueCrystal', 'greenCrystal': 'greenCrystal',
    'soulFlame': 'soulFlame', 'runicStone': 'runicStone',
    'holyShrine': 'holyShrine', 'mushroom': 'mushroom'
};

// ОПТИМИЗАЦИЯ: вынесенные массивы для lookup
const COBBLE_TYPES = ['cobble1', 'cobble2', 'cobble3'];
const WEATHER_MODES = ['none', 'fog', 'drizzle'];

// ОПТИМИЗАЦИЯ: константы для демо-режима (избегаем создания массивов в функциях)
const DEMO_WEAPONS = ['magicWand', 'lightningRing', 'fireWand', 'kingBible', 'garlic'];
const DEMO_ENEMY_TYPES = ['skeleton', 'zombie', 'bat', 'ghost'];
const RUNE_SYMBOLS = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ'];

// ОПТИМИЗАЦИЯ: используем глобальные константы PI, HALF_PI, DEG_TO_RAD из utils.js

// ОПТИМИЗАЦИЯ #49: константа для footstep dust
const FOOTSTEP_DUST_COLOR = 'rgba(60,60,60,0.9)';

// ОПТИМИЗАЦИЯ: константа цветов эффектов попаданий
const HIT_EFFECT_COLORS = {
    fire: '#ff9c44',
    lightning: '#a8e7ff',
    holy: '#ffe08a',
    garlic: '#a6ffba',
    whip: '#ff6666',
    knife: '#d8f3ff',
    axe: '#ff6666',
    ice: '#8fd4ff',
    magic: '#d6a7ff'
};

// ОПТИМИЗАЦИЯ: константа для chaos эффектов (избегаем создания массива каждый раз)
const CHAOS_EFFECTS = ['heal', 'damage', 'speed', 'invincible', 'gold'];

// ===== ОПТИМИЗАЦИЯ: Кэш строк чисел для damage numbers =====
const NUMBER_STRING_CACHE = {};
for (let i = 0; i <= 9999; i++) NUMBER_STRING_CACHE[i] = i.toString();
const getNumberString = (n) => NUMBER_STRING_CACHE[n] || n.toString();

// ===== ОПТИМИЗАЦИЯ: Lookup table для типов оружия =====
const WEAPON_CAST_TYPES = {
    fireWand: 'fire', hellfire: 'fire',
    santaWater: 'ice', laBorra: 'ice', clockLancet: 'ice',
    lightningRing: 'lightning', thunderLoop: 'lightning',
    holyWand: 'holy', cross: 'holy', heavenSword: 'holy', kingBible: 'holy', unholyVespers: 'holy', peachone: 'holy',
    pentagram: 'dark', gorgeousMoon: 'dark', garlic: 'dark', soulEater: 'dark', ebonyWings: 'dark', vandalier: 'dark',
    whip: 'slash', bloodyTear: 'slash',
    knife: 'throw', thousandEdge: 'throw',
    axe: 'swing', deathSpiral: 'swing',
    runetracer: 'rune', noFuture: 'rune',
    laurel: 'shield'
};

const WEAPON_LIGHT_TYPES = {
    fireWand: 'fire', hellfire: 'fire',
    lightningRing: 'lightning', thunderLoop: 'lightning',
    holyWand: 'holy', cross: 'holy', heavenSword: 'holy',
    garlic: 'garlic', soulEater: 'garlic',
    whip: 'whip', bloodyTear: 'whip',
    knife: 'knife', thousandEdge: 'knife',
    axe: 'axe', deathSpiral: 'axe',
    santaWater: 'ice', laBorra: 'ice',
    runetracer: 'magic', noFuture: 'magic'
};

/**
 * Система луж крови на полу
 * ОПТИМИЗИРОВАНО: 
 * - Пул объектов для переиспользования
 * - Лимит pendingPools для предотвращения переполнения
 * - Frustum culling для рендеринга
 * - Эффективное удаление (без shift)
 */
class BloodSystem {
    constructor() {
        this.bloodPools = []; // {x, y, variant, lifetime, alpha}
        this.bloodPool = [];  // Пул для переиспользования объектов
        this.pendingPools = []; // Отложенные лужи {x, y, count, delay}
        this.maxPools = 100;  // FIX: Уменьшено с 200 до 100 для быстрой очистки
        this.maxPendingPools = 50; // FIX: Уменьшено с 100 до 50
        this.lifetime = 5;    // 5 секунд жизни лужи
        // FIX #9: Размеры viewport для frustum culling
        this.viewportWidth = 800;
        this.viewportHeight = 600;
    }
    
    /**
     * Получить объект из пула или создать новый
     */
    _getPoolObject() {
        if (this.bloodPool.length > 0) {
            return this.bloodPool.pop();
        }
        return { x: 0, y: 0, variant: 0, lifetime: 0, alpha: 0 };
    }
    
    /**
     * Добавить лужу крови
     * @param {number} x - координата X
     * @param {number} y - координата Y
     */
    addBlood(x, y) {
        // FIX #7: Эффективное удаление старой лужи (swap вместо shift - O(1) вместо O(n))
        if (this.bloodPools.length >= this.maxPools) {
            // Берём первую (самую старую) и возвращаем в пул
            const oldest = this.bloodPools[0];
            if (this.bloodPool.length < 100) {
                this.bloodPool.push(oldest);
            }
            // Перемещаем последний элемент на место первого
            this.bloodPools[0] = this.bloodPools[this.bloodPools.length - 1];
            this.bloodPools.pop();
        }
        
        // Берём из пула или создаём
        const pool = this._getPoolObject();
        pool.x = x + (fastRandom() - 0.5) * 10;
        pool.y = y + (fastRandom() - 0.5) * 10;
        pool.variant = (fastRandom() * 5) | 0;
        pool.lifetime = this.lifetime;
        pool.alpha = 0.8;
        
        this.bloodPools.push(pool);
    }

    /**
     * Добавить несколько луж сразу (жёсткие убийства/боссы)
     */
    addBurst(x, y, count = 3) {
        for (let i = 0; i < count; i++) {
            this.addBlood(
                x + fastRandomRange(-18, 18),
                y + fastRandomRange(-18, 18)
            );
        }
    }
    
    /**
     * Добавить лужи с задержкой (появятся через delay секунд)
     * FIX #2: Добавлен лимит pendingPools
     * @param {number} x - координата X
     * @param {number} y - координата Y
     * @param {number} count - количество луж
     * @param {number} delay - задержка в секундах
     */
    addDelayedBurst(x, y, count = 3, delay = 1.0) {
        // FIX #2: Лимит отложенных луж чтобы избежать переполнения памяти
        if (this.pendingPools.length >= this.maxPendingPools) {
            return; // Пропускаем если очередь переполнена
        }
        
        this.pendingPools.push({
            x: x,
            y: y,
            count: count,
            delay: delay
        });
    }
    
    /**
     * Обновление системы (ОПТИМИЗИРОВАНО: swap-and-pop + пул)
     * @param {number} dt - delta time
     */
    update(dt) {
        // FIX: Обрабатываем ВСЕ готовые отложенные лужи за кадр (без лимита)
        // Это предотвращает накопление очереди при массовых убийствах
        for (let i = this.pendingPools.length - 1; i >= 0; i--) {
            const pending = this.pendingPools[i];
            pending.delay -= dt;
            
            if (pending.delay <= 0) {
                // Время пришло - создаём лужи
                this.addBurst(pending.x, pending.y, pending.count);
                // Удаляем из очереди (swap-and-pop)
                this.pendingPools[i] = this.pendingPools[this.pendingPools.length - 1];
                this.pendingPools.pop();
            }
        }
        
        let writeIndex = 0;
        
        for (let i = 0; i < this.bloodPools.length; i++) {
            const pool = this.bloodPools[i];
            pool.lifetime -= dt;
            
            // Затухание в последние 2 секунды
            if (pool.lifetime < 2) {
                pool.alpha = Math.max(0, pool.lifetime / 2 * 0.7);
            }
            
            // Если ещё жива - сохраняем
            if (pool.lifetime > 0) {
                if (writeIndex !== i) {
                    this.bloodPools[writeIndex] = pool;
                }
                writeIndex++;
            } else {
                // Возвращаем в пул для переиспользования (с лимитом)
                if (this.bloodPool.length < 100) {
                    this.bloodPool.push(pool);
                }
            }
        }
        
        // Обрезаем массив за один раз
        this.bloodPools.length = writeIndex;
    }
    
    /**
     * Рендеринг луж крови
     * FIX #9: Добавлен frustum culling
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} cameraX
     * @param {number} cameraY
     * @param {number} viewportW - ширина viewport (опционально)
     * @param {number} viewportH - высота viewport (опционально)
     */
    render(ctx, cameraX, cameraY, viewportW, viewportH) {
        // Обновляем размеры viewport если переданы
        if (viewportW) this.viewportWidth = viewportW;
        if (viewportH) this.viewportHeight = viewportH;
        
        const len = this.bloodPools.length;
        const margin = 30; // Отступ для луж частично за экраном
        const minX = -margin;
        const maxX = this.viewportWidth + margin;
        const minY = -margin;
        const maxY = this.viewportHeight + margin;
        
        for (let i = 0; i < len; i++) {
            const pool = this.bloodPools[i];
            // Integer координаты для чёткого рендера
            const screenX = (pool.x - cameraX) | 0;
            const screenY = (pool.y - cameraY) | 0;
            
            // FIX #9: Frustum culling - пропускаем лужи за экраном
            if (screenX < minX || screenX > maxX || screenY < minY || screenY > maxY) {
                continue;
            }
            
            ctx.globalAlpha = pool.alpha;
            this._drawBloodVariant(ctx, screenX, screenY, pool.variant);
        }
        ctx.globalAlpha = 1;
    }
    
    /**
     * Рисует пиксельную лужу крови в 16-бит стиле
     * FIX #8: Убран неиспользуемый параметр size
     * FIX #10,#12: Оптимизировано - меньше fillRect, один fillStyle
     */
    _drawBloodVariant(ctx, x, y, variant) {
        // Основной цвет устанавливается один раз для всех вариантов
        ctx.fillStyle = '#8a0000';
        
        switch(variant) {
            case 0: // Брызги влево-вправо
                ctx.fillRect(x - 6, y - 2, 12, 4);
                ctx.fillRect(x - 4, y - 4, 8, 8);
                ctx.fillRect(x - 14, y - 1, 6, 2);
                ctx.fillRect(x - 18, y + 2, 4, 2);
                ctx.fillRect(x + 8, y, 6, 2);
                ctx.fillRect(x + 12, y - 3, 4, 2);
                break;
                
            case 1: // Брызги вверх-вниз
                ctx.fillRect(x - 3, y - 4, 6, 8);
                ctx.fillRect(x - 5, y - 2, 10, 4);
                ctx.fillRect(x - 2, y - 12, 4, 6);
                ctx.fillRect(x - 1, y + 6, 4, 8);
                ctx.fillRect(x + 5, y + 8, 3, 4);
                break;
                
            case 2: // Диагональные брызги
                ctx.fillRect(x - 4, y - 4, 8, 8);
                ctx.fillRect(x - 10, y - 10, 4, 3);
                ctx.fillRect(x + 8, y + 6, 5, 3);
                ctx.fillRect(x + 6, y - 8, 4, 3);
                ctx.fillRect(x - 8, y + 8, 4, 2);
                break;
                
            case 3: // Звёздные брызги
                ctx.fillRect(x - 3, y - 3, 6, 6);
                ctx.fillRect(x - 1, y - 12, 2, 8);
                ctx.fillRect(x - 1, y + 4, 2, 8);
                ctx.fillRect(x - 12, y - 1, 8, 2);
                ctx.fillRect(x + 4, y - 1, 8, 2);
                break;
                
            case 4: // Хаотичные брызги
                ctx.fillRect(x - 5, y - 3, 10, 6);
                ctx.fillRect(x - 16, y + 2, 4, 2);
                ctx.fillRect(x + 14, y - 4, 3, 3);
                ctx.fillRect(x - 8, y - 10, 2, 4);
                ctx.fillRect(x + 6, y + 10, 3, 2);
                break;
        }
    }
    
    /**
     * Очистить все лужи
     * FIX #3: Очищает также pendingPools и ограничивает bloodPool
     */
    clear() {
        this.bloodPools = [];
        this.pendingPools = [];
        // Ограничиваем пул объектов
        if (this.bloodPool.length > 50) {
            this.bloodPool.length = 50;
        }
    }
    
    /**
     * FIX #5: Обрезать лужи при изменении maxPools
     */
    setMaxPools(newMax) {
        this.maxPools = newMax;
        // Если луж больше нового лимита - удаляем лишние
        while (this.bloodPools.length > this.maxPools) {
            const removed = this.bloodPools.pop();
            if (this.bloodPool.length < 50) {
                this.bloodPool.push(removed);
            }
        }
    }
}

class Game extends EventEmitter {
    /**
     * Конструктор игрового движка
     * @param {HTMLCanvasElement} canvas - игровой канвас
     */
    constructor(canvas) {
        super(); // Наследуем от EventEmitter для событий
        
        // Ссылки на канвас и контекст рисования
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.ctx.imageSmoothingEnabled = false; // 16-bit pixel art style
        
        // ===== СОСТОЯНИЕ ИГРЫ =====
        this.state = 'menu'; // menu, playing, paused, levelup, gameover
        this.gameTime = 0;   // Время игры в секундах
        this.kills = 0;      // Счётчик убийств
        this.goldEarned = 0; // Заработанное золото
        this.isRunning = false; // Флаг активного игрового цикла
        this.frame = 0;      // Счётчик кадров для анимаций
        this.lastMoveDir = 1; // Последнее направление движения (1=право, -1=лево)
        // Кэш для градиентов/теней
        this.gradientCache = new Map();
        
        // ===== ДЕМО-РЕЖИМ (для фона меню) =====
        this.demoMode = false;           // Включён ли демо-режим
        this.demoTargetX = 0;            // Цель автодвижения X
        this.demoTargetY = 0;            // Цель автодвижения Y
        this.demoMoveTimer = 0;          // Таймер смены цели
        
        // ===== РОЙ ЛЕТУЧИХ МЫШЕЙ =====
        this.batSwarm = [];              // Массив летучих мышей
        this.batSwarmTimer = 0;          // Таймер до следующего роя
        this.batSwarmInterval = 30;      // Интервал между роями (секунды)
        this.batSwarmActive = false;     // Активен ли рой сейчас
        
        // ===== ИГРОК =====
        this.player = null;
        this.selectedCharacter = null;
        
        // ===== МЕНЕДЖЕРЫ =====
        this.weaponManager = new WeaponManager(); // Система оружия
        this.lighting = null;    // Система освещения (инициализируется позже)
        this.waveSystem = null;  // Система волн (инициализируется позже)
        this.bloodSystem = new BloodSystem(); // Система луж крови
        
        // Обработчик активации щита - визуальный эффект
        this.weaponManager.onShieldActivate = (x, y, duration) => {
            // Создаём кольцо частиц вокруг игрока
            for (let i = 0; i < 16; i++) {
                const angle = (i / 16) * TWO_PI;
                const p = this.particlePool.get();
                if (!p) continue; // FIX: pool exhausted
                p.init(
                    x + Utils.fastCos(angle) * 40,
                    y + Utils.fastSin(angle) * 40,
                    '#ffff00',
                    6, 0, 0.8
                );
                p.vx = Utils.fastCos(angle) * 50;
                p.vy = Utils.fastSin(angle) * 50;
            }
        };
        
        // Обработчик использования оружия - анимация каста
        this.weaponManager.onWeaponFire = (weaponId, weaponType, x, y) => {
            // Не показываем анимацию для aura (постоянный эффект)
            if (weaponType === 'aura') return;
            
            // Ограничиваем частоту анимаций
            if (this.castAnimation) return;
            
            const castType = this.getCastType(weaponId);
            this.triggerCastAnimation(castType);
        };
        
        // ===== СЛУЧАЙНЫЕ СОБЫТИЯ =====
        this.mapEvents = [];      // Активные события на карте
        this.eventSpawnTimer = 30; // Первое событие через 30 сек
        this.activeBuffs = [];    // Активные временные бафы
        
        // ОПТИМИЗАЦИЯ: кэш для getTotalBuff (избегаем создания объекта каждый вызов)
        this._cachedTotalBuff = { might: 0, speed: 0, armor: 0, luck: 0, cooldown: 0 };
        this._buffsDirty = true;
        
        // ОПТИМИЗАЦИЯ: ленивая проверка синергий (только при изменении оружия)
        this._synergiesDirty = true;
        
        // ОПТИМИЗАЦИЯ: кэш для emit('update') (избегаем создания объекта каждый кадр)
        this._updateData = {
            time: 0, kills: 0, level: 0, hp: 0, maxHp: 0, xp: 0, xpToNext: 0, wave: 0
        };
        
        // ===== СИСТЕМА ДОСТИЖЕНИЙ =====
        this.achievements = this.loadAchievements();
        this.achievementQueue = []; // Очередь показа достижений
        this.currentAchievementDisplay = null;
        this.stats = {
            totalKills: 0,
            totalGold: 0,
            totalBosses: 0,
            totalEvolutions: 0,
            totalEvents: 0,
            maxCombo: 0,
            noDamageTime: 0,
            lastDamageTime: 0
        };
        
        
        // ===== СИСТЕМА АРТЕФАКТОВ =====
        this.artifacts = [];       // Собранные артефакты
        this.artifactTimers = {};  // Таймеры для артефактов с интервалами
        this.rageStacks = 0;       // Стаки для артефакта ярости
        
        // ===== АКТИВНЫЕ СИНЕРГИИ =====
        this.activeSynergies = []; // Активные синергии оружия
        
        // ===== ПУЛЫ ОБЪЕКТОВ (оптимизация - переиспользование объектов) =====
        this.enemyPool = new ObjectPool(
            () => new Enemy(),    // Фабрика создания
            (e) => e.reset(),     // Метод сброса
            500                   // Увеличенный пул для волн
        );
        
        // ===== ОПТИМИЗАЦИЯ: SPATIAL GRID =====
        this.spatialGrid = new SpatialHashGrid(100); // Ячейки 100x100 пикселей
        this.spatialGridUpdateTimer = 0;
        this.spatialGridUpdateInterval = 0.05; // Обновление 20 раз/сек
        
        // ===== ДИНАМИЧЕСКОЕ КАЧЕСТВО =====
        this.performanceMode = 'auto'; // 'high', 'medium', 'low', 'auto'
        this.currentQuality = 'high';
        // ОПТИМИЗАЦИЯ: Кольцевой буфер вместо массива с shift()
        this.fpsHistory = new Float32Array(60);
        this.fpsHistoryIndex = 0;
        this.fpsHistoryCount = 0;
        this.fpsActual = 60; // ОПТИМИЗАЦИЯ #58: Текущий средний FPS для адаптивных настроек
        this.lastFpsCheck = 0;
        this.maxParticles = 1000;
        this.maxGroundDecals = 80;
        this.shouldRenderShadows = true;
        this.shouldRenderWeather = true;
        
        // ===== ОПТИМИЗАЦИЯ: КЭШИ ДЛЯ ТЕКУЩЕГО КАДРА =====
        this._cachedEnemies = null;      // Кэш активных врагов
        this._cachedGems = null;         // Кэш XP кристаллов
        this._cachedCoins = null;        // Кэш золота
        this._cachedParticles = null;    // Кэш частиц
        this._cachedProjectiles = null;  // Кэш снарядов
        
        // ===== ОПТИМИЗАЦИЯ: ПЕРЕИСПОЛЬЗУЕМЫЕ ОБЪЕКТЫ =====
        this._enemyBatches = new Map();    // Для батчинга врагов
        this._particleBatches = new Map(); // Для батчинга частиц по типу
        this._tempEnemyArray = [];          // Для временного хранения
        this._separationForces = [];        // Для расчёта сил разделения
        
        // ===== ОПТИМИЗАЦИЯ: ПУЛ МАССИВОВ для батчинга (избегаем new []) =====
        this._arrayPool = [];
        for (let i = 0; i < 30; i++) this._arrayPool.push([]);
        this._arrayPoolIndex = 0;
        
        // ===== ОПТИМИЗАЦИЯ: PRE-ALLOCATED TEMP VECTORS =====
        this._tempVec = { x: 0, y: 0 };
        this._tempVec2 = { x: 0, y: 0 };
        this._tempRect = { x: 0, y: 0, w: 0, h: 0 };
        
        // ===== ОПТИМИЗАЦИЯ: Переиспользуемый массив для targets (renderLootArrows) =====
        this._lootTargets = [];
        this._lootTargetPool = [];
        for (let i = 0; i < 50; i++) {
            this._lootTargetPool.push({ x: 0, y: 0, type: '' });
        }
        
        // ===== ОПТИМИЗАЦИЯ: КЭШ ГРАДИЕНТОВ =====
        this._gradientCache = new Map();
        this._gradientCacheMax = 100;
        
        // ===== ОПТИМИЗАЦИЯ: КЭШ LOD ДИСТАНЦИЙ (вычисляются один раз) =====
        this._lodDistSq = 0;
        this._lodFarSq = 0;
        
        // ===== ОПТИМИЗАЦИЯ: ПЕРЕИСПОЛЬЗУЕМЫЙ ОБЪЕКТ STATS =====
        this._reusableStats = {
            might: 1, cooldown: 1, area: 1, duration: 1,
            amount: 0, projectileSpeed: 1, luck: 1, recovery: 0, magnet: 1
        };
        this.xpPool = new ObjectPool(
            () => new XPGem(),
            (g) => g.reset(),
            500
        );
        this.goldPool = new ObjectPool(
            () => new GoldCoin(),
            (c) => c.reset(),
            200
        );
        this.chestPool = new ObjectPool(
            () => new Chest(),
            (c) => c.reset(),
            20
        );
        this.particlePool = new ObjectPool(
            () => new Particle(),
            (p) => p.reset(),
            900
        );
        
        // ===== ИНТЕРАКТИВНЫЕ ОБЪЕКТЫ =====
        this.interactiveObjects = [];
        this.interactiveSpawnTimer = 0;
        this.maxInteractiveObjects = 30;
        
        // ===== КАМЕРА =====
        this.cameraX = 0; // Смещение камеры по X (мировые координаты)
        this.cameraY = 0; // Смещение камеры по Y
        this.cameraZoom = 0.825; // Zoom level (0.825 = 17.5% zoom out - closer than before)
        
        // ===== ОПТИМИЗАЦИЯ: CANVAS LAYERS =====
        // Фон рендерится в отдельный буфер и обновляется только при движении
        this.bgCanvas = document.createElement('canvas');
        this.bgCtx = this.bgCanvas.getContext('2d');
        // Размеры устанавливаются в resize(), пока ставим минимальные
        this.bgCanvas.width = 1920;
        this.bgCanvas.height = 1080;
        this.bgCameraX = null; // Позиция камеры при рендере фона
        this.bgCameraY = null;
        this.bgNeedsUpdate = true; // Флаг обновления фона
        
        // ===== ОПТИМИЗАЦИЯ: ENEMY LOD =====
        this.enemyLODDistance = 400; // Расстояние для уменьшенного обновления ИИ
        this.enemyLODFar = 800; // Расстояние для минимального обновления
        this.lodUpdateCounter = 0;
        
        // ===== ОПТИМИЗАЦИЯ: АДАПТИВНЫЙ РЕНДЕРИНГ =====
        this.skipFrameCounter = 0;
        this.targetFPS = 60;
        this.adaptiveSkip = false; // Включается при низком FPS
        
        // ===== ВВОД =====
        this.input = { x: 0, y: 0 }; // Нормализованный вектор движения (-1..1)
        this.keys = {};              // Состояние клавиш
        
        // ===== СПАВН ВРАГОВ =====
        this.spawnTimer = 0;
        this.spawnInterval = 1;
        this.difficultyMultiplier = 1;
        this.bossesSpawned = new Set();
        
        // ===== ЧИСЛА УРОНА (с пулом) =====
        this.damageNumbers = [];
        this.damageNumberPool = [];  // Пул для переиспользования объектов
        this.maxDamageNumbers = 100; // Лимит одновременных чисел
        this.footstepTimer = 0;
        this.hitStopTimer = 0;
        this.screenShake = { x: 0, y: 0, t: 0, intensity: 0 };
        this.hpFlashTimer = 0;
        this.comboCount = 0;
        this.comboTimer = 0;
        this.comboBuff = { might: 1, speed: 1 };
        this.weatherMode = 'none'; // none | fog | drizzle
        
        // Kill Streak система - брызги при 5 и 10 убийствах за 2 сек
        this.killStreak = [];
        this._killStreakPool = []; // ОПТИМИЗАЦИЯ: пул объектов для killStreak
        this.killStreakThreshold1 = 5;  // первый порог - малый брызг
        this.killStreakThreshold2 = 10; // второй порог - МЕГА брызг
        this.killStreakWindow = 2; // секунд
        this.lastKillStreakLevel = 0; // 0 = нет, 1 = малый, 2 = большой
        this.weatherTimer = 0;
        this.groundDecals = []; // следы урона
        this.lightningTimer = 10;
        this.lightningFlash = 0;
        this.lightningIntensity = 0;
        this.fxMode = 'low'; // low | high
        this.maxDecals = 40;
        this.footstepTimer = 0;
        
        // ===== ОЧЕРЕДЬ ПОВЫШЕНИЙ УРОВНЯ =====
        this.pendingLevelUps = 0;
        
        // ===== ПРИВЯЗКА МЕТОДОВ =====
        this.update = this.update.bind(this);
        this.render = this.render.bind(this);
        this.gameLoop = this.gameLoop.bind(this);
        
        // ===== ОБРАБОТКА РЕСАЙЗА =====
        this.resize();
        window.addEventListener('resize', () => this.resize());
    }
    
    resize() {
        const rect = this.canvas.getBoundingClientRect();
        
        // Fallback to window size if canvas has no dimensions
        const width = rect.width || window.innerWidth;
        const height = rect.height || window.innerHeight;
        
        this.canvas.width = width;
        this.canvas.height = height;
        
        this.width = width;
        this.height = height;
        
        // ===== OPTION B: Автоматический zoom камеры =====
        // Цель: на десктопе спрайты должны быть такими же БОЛЬШИМИ как на мобилке
        // 
        // На мобилке 500px экран с zoom 0.825 = спрайты выглядят большими
        // На десктопе 1920px экран с тем же zoom = спрайты выглядят маленькими
        // 
        // Решение: увеличить zoom пропорционально размеру экрана
        
        const isDesktop = width > 800 && width > height;
        
        if (isDesktop) {
            // Базовый zoom для мобилки (500px ширина) = 0.825
            // Масштабируем zoom чтобы спрайты были такого же ВИЗУАЛЬНОГО размера
            const mobileWidth = 500;
            const scaleFactor = width / mobileWidth;
            
            // Zoom увеличивается пропорционально, но не более 2.5x
            this.cameraZoom = Math.min(2.5, 0.825 * scaleFactor * 0.6);
            
            // Примеры:
            // 1280px: 0.825 * 2.56 * 0.6 = 1.27
            // 1920px: 0.825 * 3.84 * 0.6 = 1.90
            // 2560px: 0.825 * 5.12 * 0.6 = 2.50 (ограничено)
        } else {
            // На мобилке: стандартный zoom
            this.cameraZoom = 0.825;
        }
        
        // Обновляем буфер фона при ресайзе
        if (this.bgCanvas) {
            this.bgCanvas.width = width + 200;
            this.bgCanvas.height = height + 200;
            this.bgNeedsUpdate = true;
        }
        
        console.log(`[Game] Resize: ${this.width}x${this.height}, zoom: ${this.cameraZoom.toFixed(2)}`);
    }
    
    /**
     * Запуск новой игры
     * @param {string} characterId - ID выбранного персонажа
     * @param {Object} powerUps - постоянные улучшения игрока
     * @param {Object} options - дополнительные опции (startWave, evolutionMode)
     */
    start(characterId, powerUps = {}, options = {}) {
        // Получаем данные персонажа из GAME_DATA
        const charData = GAME_DATA.characters[characterId];
        if (!charData) return;
        
        this.selectedCharacter = charData;
        
        // ===== ДЕМО-РЕЖИМ =====
        this.demoMode = options.demoMode || false;
        if (this.demoMode) {
            this.demoTargetX = 0;
            this.demoTargetY = 0;
            this.demoMoveTimer = 0;
            // Disable zoom in demo mode to prevent rendering issues
            this.cameraZoom = 1.0;
        }
        
        // Убеждаемся что канвас правильного размера
        this.resize();
        
        // ===== СОЗДАНИЕ ИГРОКА =====
        this.player = new Player(charData, powerUps);
        this.player.x = 0;
        this.player.y = 0;
        this.player.game = this; // Ссылка на игру для доступа к frame
        
        // ===== СБРОС СОСТОЯНИЯ ИГРЫ =====
        this.gameTime = 0;
        this.kills = 0;
        this.goldEarned = 0;
        this.spawnTimer = 0;
        this.spawnInterval = 2;
        this.difficultyMultiplier = 1;
        this.bossesSpawned.clear();
        this.pendingLevelUps = 0;
        this.damageNumbers = [];
        this.frame = 0;
        
        // Сброс роя летучих мышей
        this.batSwarm = [];
        this.batSwarmTimer = 0;
        this.batSwarmActive = false;
        
        // FIX GM26, GM27: Сброс артефактов и стаков ярости между играми
        this.artifacts = [];
        this.artifactTimers = {};
        this.rageStacks = 0;
        
        // ===== СБРОС ПУЛОВ ОБЪЕКТОВ =====
        this.enemyPool.releaseAll();
        this.xpPool.releaseAll();
        this.goldPool.releaseAll();
        this.chestPool.releaseAll();
        this.particlePool.releaseAll();
        this.bloodSystem.clear(); // Очистка луж крови
        this.interactiveObjects = []; // Сброс интерактивных объектов
        this.interactiveSpawnTimer = 0;
        
        // ===== СБРОС ОРУЖИЯ =====
        this.weaponManager.reset();
        
        // Check if character has evolved weapon from the start
        if (charData.evolvedWeapon) {
            this.weaponManager.addWeapon(charData.evolvedWeapon, true); // true = isEvolved
        } else {
        this.weaponManager.addWeapon(charData.weapon);
        }
        
        // Add secondary weapon if character has one (e.g., Tank has both Garlic and Laurel)
        if (charData.secondaryWeapon) {
            this.weaponManager.addWeapon(charData.secondaryWeapon);
        }
        
        // ===== ДЕМО-РЕЖИМ: Много прокаченного оружия =====
        if (this.demoMode) {
            // Делаем игрока бессмертным
            this.player.invincible = true;
            this.player.hp = 9999;
            this.player.maxHp = 9999;
            
            // Прокачиваем стартовое оружие до 8 уровня
            if (this.weaponManager.weapons[0]) {
                this.weaponManager.weapons[0].level = 8;
            }
            
            // Добавляем много оружия (все прокачаны до 8 уровня)
            // ОПТИМИЗИРОВАНО: используем константу DEMO_WEAPONS
            for (let di = 0, dlen = DEMO_WEAPONS.length; di < dlen; di++) {
                const weaponId = DEMO_WEAPONS[di];
                if (GAME_DATA.weapons[weaponId]) {
                    this.weaponManager.addWeapon(weaponId);
                    const weaponsArr = this.weaponManager.weapons;
                    for (let wi = 0, wlen = weaponsArr.length; wi < wlen; wi++) {
                        if (weaponsArr[wi].id === weaponId) {
                            weaponsArr[wi].level = 8;
                            break;
                        }
                    }
                }
            }
            
            // Спавн для демо - умеренный чтобы не нагружать
            this.spawnInterval = 1.0; // Умеренный спавн
            this.demoMaxEnemies = 30;  // Максимум врагов на экране в демо
        }
        
        // ===== ИНИЦИАЛИЗАЦИЯ СИСТЕМЫ ОСВЕЩЕНИЯ =====
        this.lighting = new LightingSystem(this);
        // Use zoomed dimensions for lighting to cover the full visible area
        const lightingWidth = this.width / this.cameraZoom;
        const lightingHeight = this.height / this.cameraZoom;
        this.lighting.init(lightingWidth, lightingHeight);
        this.lighting.generateLanterns(350, 5000); // Генерируем фонари на карте
        
        // ===== ИНИЦИАЛИЗАЦИЯ СИСТЕМЫ ВОЛН =====
        this.waveSystem = new WaveSystem(this);
        this.waveSystem.reset();
        
        // ===== TEST MODE: Начать с определённой волны =====
        if (options.startWave && options.startWave > 1) {
            this.waveSystem.currentWave = options.startWave;
            this.gameTime = (options.startWave - 1) * 30; // ~30 сек на волну
            this.player.level = options.startWave * 3; // Дать уровни
            
            // Прокачать оружие до максимума
            const wmWeapons = this.weaponManager.weapons;
            for (let wi = 0, wlen = wmWeapons.length; wi < wlen; wi++) {
                wmWeapons[wi].level = wmWeapons[wi].maxLevel || 8;
            }
        }
        
        // ===== TEST MODE: Эволюция оружия =====
        if (options.evolutionMode) {
            // Добавить все необходимые пассивные предметы
            const passiveItems = ['hollowHeart', 'emptyTome', 'bracer', 'candelabrador', 
                                  'clover', 'spellbinder', 'spinach', 'pummarola', 'attractorb', 'armor'];
            
            for (let pi = 0, plen = passiveItems.length; pi < plen; pi++) {
                const itemId = passiveItems[pi];
                const item = GAME_DATA.passiveItems[itemId];
                if (item) this.weaponManager.addPassiveItem(itemId);
            }
            
            // Эволюционировать начальное оружие
            const evolvable = this.weaponManager.getEvolvableWeapons();
            if (evolvable.length > 0) {
                this.weaponManager.evolveWeapon(evolvable[0]);
            }
        }
        
        // ===== ЗАПУСК ИГРЫ =====
        this.state = 'playing';
        this.isRunning = true;
        this.lastTime = performance.now();
        
        this.emit('gameStart');
        
        this._animationFrameId = requestAnimationFrame(this.gameLoop);
    }
    
    gameLoop(timestamp) {
        if (!this.isRunning) {
            this._animationFrameId = null;
            return;
        }
        
        const dt = Math.min((timestamp - this.lastTime) / 1000, 0.1);
        this.lastTime = timestamp;
        
        // ===== АДАПТИВНЫЙ FPS (кольцевой буфер) =====
        const fps = dt > 0 ? (1 / dt) : 60;
        this.fpsHistory[this.fpsHistoryIndex] = fps;
        this.fpsHistoryIndex = (this.fpsHistoryIndex + 1) % 60;
        if (this.fpsHistoryCount < 60) this.fpsHistoryCount++;
        
        // Включаем пропуск кадров при низком FPS
        if (this.fpsHistoryCount > 30) {
            // Быстрое вычисление среднего без reduce
            let fpsSum = 0;
            for (let i = 0; i < this.fpsHistoryCount; i++) fpsSum += this.fpsHistory[i];
            const avgFps = fpsSum / this.fpsHistoryCount;
            this.fpsActual = avgFps; // ОПТИМИЗАЦИЯ #58: Сохраняем для использования
            this.adaptiveSkip = avgFps < 35;
            
            // ОПТИМИЗАЦИЯ #58: Автоматическое отключение теней при низком FPS
            if (avgFps < 30 && RENDER_SHADOWS) {
                setRenderShadows(false);
            } else if (avgFps > 45 && !RENDER_SHADOWS) {
                setRenderShadows(true);
            }
            
            // Динамически уменьшаем лимит частиц при низком FPS
            if (avgFps < 25) {
                this.maxParticles = Math.max(100, this.maxParticles - 10);
                
                // КРИТИЧЕСКАЯ ОПТИМИЗАЦИЯ: удаляем далёких врагов при очень низком FPS
                // БЕЗ СОРТИРОВКИ - просто находим далёких за O(n)
                if (avgFps < 15) {
                    const enemies = this._cachedEnemies || this.enemyPool.getActive();
                    if (enemies.length > 100) {
                        const px = this.player.x;
                        const py = this.player.y;
                        const cullDistSq = 1200 * 1200; // Дистанция отсечения
                        let removed = 0;
                        const maxRemove = (enemies.length * 0.2 | 0);
                        
                        // Удаляем врагов дальше cullDist без сортировки
                        for (let i = enemies.length - 1; i >= 0 && removed < maxRemove; i--) {
                            const e = enemies[i];
                            const dx = e.x - px;
                            const dy = e.y - py;
                            if (dx * dx + dy * dy > cullDistSq) {
                                e.active = false;
                                this.enemyPool.release(e);
                                removed++;
                            }
                        }
                    }
                }
            } else if (avgFps > 55 && this.maxParticles < 1000) {
                this.maxParticles = Math.min(1000, this.maxParticles + 10);
            }
        }
        
        this.skipFrameCounter++;
        
        // ВСЕГДА обновляем кровь и частицы (чтобы они исчезали даже на паузе/levelup)
        this.bloodSystem.update(dt);
        
        // Обновляем частицы даже на паузе (чтобы не накапливались)
        const particles = this.particlePool.getActive();
        for (let i = particles.length - 1; i >= 0; i--) {
            const particle = particles[i];
            if (particle) {
                particle.update(dt);
                if (!particle.active) {
                    this.particlePool.release(particle);
                }
            }
        }
        
        // В демо-режиме всегда обновляем (игнорируем паузу и level up)
        if (this.state === 'playing' || this.demoMode) {
            this.update(dt);
        }
        
        // Пропускаем рендер каждый 2-й кадр при низком FPS
        if (this.adaptiveSkip && this.skipFrameCounter % 2 === 0) {
            this._animationFrameId = requestAnimationFrame(this.gameLoop);
            return;
        }
        
        this.render();
        
        this._animationFrameId = requestAnimationFrame(this.gameLoop);
    }
    
    /**
     * Главный метод обновления игрового состояния
     * @param {number} dt - delta time (время с прошлого кадра в секундах)
     */
    update(dt) {
        // ===== ОПТИМИЗАЦИЯ: Кэшируем getActive() в начале кадра =====
        this._cachedEnemies = this.enemyPool.getActive();
        this._cachedGems = this.xpPool.getActive();
        this._cachedCoins = this.goldPool.getActive();
        this._cachedParticles = this.particlePool.getActive();
        this._cachedProjectiles = this.weaponManager.projectilePool.getActive();
        
        // Обновляем счётчик кадров для анимаций
        this.frame++;
        
        // Обновляем игровые таймеры
        const timeScale = this.hitStopTimer > 0 ? 0.35 : 1;
        const scaledDt = dt * timeScale;
        this.gameTime += scaledDt;
        this.hitStopTimer = Math.max(0, this.hitStopTimer - dt);
        this.updateScreenShake(dt);
        
        // ===== ДЕМО-РЕЖИМ: Автоматическое движение =====
        if (this.demoMode) {
            // Таймер смены цели
            this.demoMoveTimer -= dt;
            if (this.demoMoveTimer <= 0) {
                // Новая случайная цель движения
                this.demoTargetX = this.player.x + (fastRandom() - 0.5) * 600;
                this.demoTargetY = this.player.y + (fastRandom() - 0.5) * 600;
                this.demoMoveTimer = 1.5 + fastRandom() * 2; // 1.5-3.5 сек
            }
            
            // Двигаемся к цели
            const dx = this.demoTargetX - this.player.x;
            const dy = this.demoTargetY - this.player.y;
            const distSq = dx * dx + dy * dy;
            if (distSq > 100) { // 10 * 10
                const invDist = Utils.fastInvSqrt(Math.max(1e-6, distSq));
                this.input.x = dx * invDist;
                this.input.y = dy * invDist;
            } else {
                this.input.x = 0;
                this.input.y = 0;
            }
            
            // Бессмертие в демо
            this.player.hp = this.player.maxHp;
        }
        
        // Обновляем сложность (множители врагов)
        this.updateDifficulty();
        
        // ===== ОБНОВЛЕНИЕ ИГРОКА =====
        this.player.update(scaledDt, this.input.x, this.input.y);
        this.updateFootsteps(scaledDt);
        this.updateCombo(dt);
        this.updateInteractiveObjects(scaledDt);
        this.updateWeather(dt);
        this.updateAmbientLightning(dt);
        this.updateMapEvents(scaledDt);
        this.updateAchievementDisplay(dt);
        this.updateArtifacts(dt);
        
        // ОПТИМИЗАЦИЯ: проверять синергии только при изменении оружия
        if (this._synergiesDirty) {
        this.checkSynergies();
            this._synergiesDirty = false;
        }
        
        // Обновляем уведомление о событии
        if (this.eventNotification) {
            this.eventNotification.timer -= dt;
        }
        
        // Сохраняем направление движения для анимаций
        if (this.input.x !== 0) {
            this.lastMoveDir = this.input.x > 0 ? 1 : -1;
        }
        
        // ===== ОБНОВЛЕНИЕ КАМЕРЫ (следует за игроком) =====
        // С учётом zoom - при zoom < 1 показываем больше области
        const viewWidth = this.width / this.cameraZoom;
        const viewHeight = this.height / this.cameraZoom;
        this.cameraX = this.player.x - viewWidth / 2;
        this.cameraY = this.player.y - viewHeight / 2;
        
        // ===== ОБНОВЛЕНИЕ СИСТЕМЫ ВОЛН =====
        if (this.waveSystem && !this.demoMode) {
            // Обычный режим - полная система волн
            this.waveSystem.update(scaledDt);
        } else if (this.demoMode) {
            // ДЕМО РЕЖИМ: простой бесконечный спавн волны 1
            this.demoSpawnTimer = (this.demoSpawnTimer || 0) + scaledDt;
            const currentEnemies = this._cachedEnemies.length;
            
            // Спавним врагов если их меньше лимита
            if (this.demoSpawnTimer >= 1.5 && currentEnemies < this.demoMaxEnemies) {
                this.demoSpawnTimer = 0;
                // Спавним 2-4 врага за раз
                const spawnCount = 2 + ((fastRandom() * 3) | 0);
                for (let i = 0; i < spawnCount && currentEnemies + i < this.demoMaxEnemies; i++) {
                    this.spawnDemoEnemy();
                }
            }
        }
        
        // ===== ОБНОВЛЕНИЕ ВРАГОВ С LOD (ОПТИМИЗИРОВАНО) =====
        const enemies = this._cachedEnemies;
        const enemyCount = enemies.length;
        this.lodUpdateCounter++;
        
        // Кэшируем координаты игрока (избегаем повторного доступа к объекту)
        const px = this.player.x;
        const py = this.player.y;
        const psize = this.player.size;
        // ОПТИМИЗАЦИЯ: Используем pre-computed значения
        const lodDistSq = this._lodDistSq || (this._lodDistSq = this.enemyLODDistance * this.enemyLODDistance);
        const lodFarSq = this._lodFarSq || (this._lodFarSq = this.enemyLODFar * this.enemyLODFar);
        const lodCounter = this.lodUpdateCounter;
        
        for (let i = 0; i < enemyCount; i++) {
            const enemy = enemies[i];
            if (!enemy) continue;
            
            // ===== DYING ANIMATION HANDLING =====
            if (enemy.dying) {
                enemy.update(scaledDt, px, py); // Обновляем dying таймер
                
                // Спавним частицы крови во время dying (каждые 2 кадра)
                if ((this.frame & 1) === 0) {
                    const p = this.particlePool.get();
                    if (!p) continue; // FIX: pool exhausted
                    p.init(
                        enemy.x + fastRandomRange(-enemy.size, enemy.size),
                        enemy.y + fastRandomRange(-enemy.size * 0.5, enemy.size * 0.5),
                        BLOOD_COLORS[(fastRandom() * BLOOD_COLORS_LEN) | 0],
                        2 + fastRandom() * 3,
                        0,
                        0.3 + fastRandom() * 0.2
                    );
                    p.vx = fastRandomRange(-50, 50);
                    p.vy = fastRandomRange(-80, -20);
                }
                
                // Когда анимация закончилась - удаляем врага
                if (enemy.dyingTimer <= 0) {
                    this.enemyPool.release(enemy);
                }
                continue; // Не обрабатываем остальное для dying врагов
            }
            
            // LOD: Вычисляем квадрат дистанции (быстрее чем sqrt)
            const dx = enemy.x - px;
            const dy = enemy.y - py;
            const distSq = dx * dx + dy * dy;
            
            // Близкие враги - полное обновление
            if (distSq < lodDistSq) {
                enemy.update(scaledDt, px, py);
            }
            // Средние враги - обновление каждый 2-й кадр
            else if (distSq < lodFarSq) {
                if ((lodCounter & 1) === 0) { // Быстрее чем % 2
                    enemy.update(scaledDt * 2, px, py);
                }
            }
            // Далёкие враги - обновление каждый 4-й кадр
            else {
                if ((lodCounter & 3) === 0) { // Быстрее чем % 4
                    enemy.update(scaledDt * 4, px, py);
                }
            }
            
            // Проверка столкновения с игроком (только для живых врагов)
            const collisionDistSq = (enemy.size + psize) * (enemy.size + psize);
            if (distSq < collisionDistSq) {
                const died = this.player.takeDamage(enemy.damage);
                this.stats.lastDamageTime = this.gameTime;
                if (died) {
                    this.handleDeath();
                    return;
                }
            }
        }
        
        // ===== РАЗДЕЛЕНИЕ ВРАГОВ (каждые 3 кадра для оптимизации) =====
        if (this.frame % 3 === 0) {
            this.applyEnemySeparation(enemies, scaledDt * 3);
        }
        
        // ===== ОБНОВЛЕНИЕ SPATIAL GRID (оптимизация коллизий) =====
        this.spatialGridUpdateTimer += scaledDt;
        // ОПТИМИЗАЦИЯ: адаптивный интервал - 0.05 при низком FPS, 0.1 при высоком
        const gridInterval = this.fpsActual > 45 ? 0.1 : 0.05;
        if (this.spatialGridUpdateTimer >= gridInterval) {
            this.spatialGrid.rebuild(enemies);
            this.spatialGridUpdateTimer = 0;
        }
        
        // Спавн врагов (обычный, если система волн не активна)
        if (!this.waveSystem || !this.waveSystem.waveActive) {
            this.updateSpawning(scaledDt);
        }
        
        // ===== ОБНОВЛЕНИЕ ОРУЖИЯ =====
        this.weaponManager.update(scaledDt, this.player, enemies, this.width, this.height, this.gameTime);
        
        // ===== ОБНОВЛЕНИЕ ЛАЗЕРНЫХ ЭФФЕКТОВ =====
        this.weaponManager.updateLaserEffects(scaledDt, this.player, enemies, (enemy, damage, isCrit, killed, weaponId) => {
            this.spawnDamageNumber(enemy.x, enemy.y - enemy.size, damage, isCrit);
            if (killed) {
                this.handleEnemyKill(enemy, weaponId);
            }
        });
        
        // ===== ОБНОВЛЕНИЕ СОЮЗНЫХ ПРИЗРАКОВ (НЕКРОМАНТ) =====
        this.updateAllyGhosts(scaledDt, enemies);
        
        // ===== ОБНОВЛЕНИЕ РОЯ ЛЕТУЧИХ МЫШЕЙ =====
        this.updateBatSwarm(scaledDt);
        
        // Проверка попаданий оружия (с оптимизацией через Spatial Grid)
        this.weaponManager.checkCollisions(enemies, this.player, (enemy, damage, isCrit, killed, weaponId) => {
            this.spawnDamageNumber(enemy.x, enemy.y - enemy.size, damage, isCrit);
                this.spawnHitEffect(enemy.x, enemy.y, weaponId, isCrit);
            
            // Анимация каста при критическом ударе
            if (isCrit && !this.castAnimation) {
                const castType = this.getCastType(weaponId);
                this.triggerCastAnimation(castType);
            }
            
            if (killed) {
                this.handleEnemyKill(enemy, weaponId);
            }
        }, this.spatialGrid);
        
        // ===== ОБНОВЛЕНИЕ XP КРИСТАЛЛОВ (обратный цикл для безопасного удаления) =====
        const magnetRange = 50 * this.player.magnet;
        const gems = this._cachedGems;
        
        // После волны 3 герой получает на 50% меньше опыта
        const currentWave = this.waveSystem ? this.waveSystem.currentWave : 0;
        const xpMultiplier = currentWave > 3 ? 0.5 : 1.0;
        
        for (let i = gems.length - 1; i >= 0; i--) {
            const gem = gems[i];
            if (!gem || !gem.active) continue;
            let xpGained = gem.update(scaledDt, px, py, magnetRange);
            if (xpGained > 0) {
                // Применяем модификатор опыта после волны 3
                xpGained = Math.max(1, Math.floor(xpGained * xpMultiplier));
                this.xpPool.release(gem);
                const leveledUp = this.player.addXp(xpGained);
                if (leveledUp) {
                    if (this.demoMode) continue;
                    this.pendingLevelUps++;
                    if (this.state === 'playing') this.showLevelUp();
                }
            }
        }
        
        // ===== ОБНОВЛЕНИЕ ЗОЛОТА (обратный цикл) =====
        const coins = this._cachedCoins;
        for (let i = coins.length - 1; i >= 0; i--) {
            const coin = coins[i];
            if (!coin || !coin.active) continue;
            const goldGained = coin.update(scaledDt, px, py);
            if (goldGained > 0) {
                this.goldPool.release(coin);
                this.goldEarned += goldGained;
            } else if (!coin.active) {
                this.goldPool.release(coin);
            }
        }
        
        // ===== ОБНОВЛЕНИЕ СУНДУКОВ (обратный цикл) =====
        this._cachedChests = this.chestPool.getActive(); // Кэшируем сундуки
        const chests = this._cachedChests;
        for (let i = chests.length - 1; i >= 0; i--) {
            const chest = chests[i];
            if (!chest || !chest.active) continue;
            const opened = chest.update(dt, px, py);
            if (opened) {
                this.handleChestOpen(chest);
                this.chestPool.release(chest);
            }
        }
        
        // ===== ОБНОВЛЕНИЕ ЧАСТИЦ (ОПТИМИЗИРОВАНО - без sort()) =====
        const activeParticles = this._cachedParticles;
        const pLen = activeParticles.length;
        
        // Если превышен лимит - удаляем СТАРЫЕ частицы (с начала массива)
        if (pLen > this.maxParticles) {
            const toRemove = pLen - this.maxParticles;
            for (let i = 0; i < toRemove; i++) {
                // Удаляем самые старые частицы (с начала массива)
                if (activeParticles[i]) {
                activeParticles[i].active = false;
                this.particlePool.release(activeParticles[i]);
                }
            }
        }
        
        // Обновляем оставшиеся (for-i вместо for-of)
        const particles = this._cachedParticles;
        for (let i = particles.length - 1; i >= 0; i--) {
            const particle = particles[i];
            particle.update(dt);
            if (!particle.active) {
                this.particlePool.release(particle);
            }
        }
        
        // FIX #1: Удалён дублирующий вызов bloodSystem.update
        // (bloodSystem обновляется в gameLoop для работы даже на паузе)
        
        // ===== ОБНОВЛЕНИЕ ЭФФЕКТА ПЕНТАГРАММЫ =====
        this.updatePentagram(dt);
            
        // ===== ОБНОВЛЕНИЕ СИСТЕМЫ ОСВЕЩЕНИЯ (каждые 2 кадра) =====
        if (this.lighting && (this.frame & 1) === 0) {
            this.lighting.update(dt * 2); // Компенсируем пропуск
            this.updateProjectileLights();
        }
        
        // ===== ОБНОВЛЕНИЕ ЧИСЕЛ УРОНА (ОПТИМИЗИРОВАНО: in-place + пул) =====
        let dnWriteIndex = 0;
        for (let i = 0; i < this.damageNumbers.length; i++) {
            const dn = this.damageNumbers[i];
            dn.lifetime -= dt;
            dn.offsetY += 60 * dt; // Float upward over time
            
            if (dn.lifetime > 0) {
                if (dnWriteIndex !== i) {
                    this.damageNumbers[dnWriteIndex] = dn;
                }
                dnWriteIndex++;
            } else {
                // Возвращаем в пул для переиспользования
                this.damageNumberPool.push(dn);
            }
        }
        this.damageNumbers.length = dnWriteIndex;
        
        // Отправляем событие обновления для UI (ОПТИМИЗИРОВАНО: реюзабельный объект)
        const ud = this._updateData;
        ud.time = this.gameTime;
        ud.kills = this.kills;
        ud.level = this.player.level;
        ud.hp = this.player.hp;
        ud.maxHp = this.player.maxHp;
        ud.xp = this.player.xp;
        ud.xpToNext = this.player.xpToNext;
        ud.wave = this.waveSystem ? this.waveSystem.currentWave : 0;
        this.emit('update', ud);
    }
    
    /**
     * Обновление света от снарядов
     * Создаёт динамические источники света для активных снарядов
     */
    updateProjectileLights() {
        // Очищаем старые источники света от снарядов
        this.lighting.clearDynamicLights();
        
        // Добавляем свет от каждого активного снаряда (for-i оптимизация)
        const projs = this._cachedProjectiles || this.weaponManager.projectilePool.getActive();
        for (let i = 0, len = projs.length; i < len; i++) {
            const proj = projs[i];
            if (!proj.active) continue;
            
            // Определяем тип света по типу оружия
            // ИСПРАВЛЕНО: используем proj.weaponId вместо proj.weapon.id
            const weaponId = proj.weaponId || '';
            const lightType = this.getWeaponLightType(weaponId);
            
            this.lighting.addDynamicLight(proj.x, proj.y, lightType, proj);
        }
    }
    
    updateDifficulty() {
        // Increase difficulty over time
        const minutes = this.gameTime / 60;
        this.difficultyMultiplier = 1 + minutes * 0.1 + this.player.curse * 0.1;
        
        // Decrease spawn interval over time
        this.spawnInterval = Math.max(0.3, 2 - minutes * 0.05);
    }
    
    updateSpawning(dt) {
        this.spawnTimer -= dt;
        
        if (this.spawnTimer <= 0) {
            this.spawnTimer = this.spawnInterval;
            this.spawnEnemyWave();
        }
        
        // Check for boss spawns
        this.checkBossSpawns();
    }
    
    spawnEnemyWave() {
        const minutes = this.gameTime / 60;
        const enemyCount = (3 + minutes * 0.5 + this.player.curse | 0);
        
        // Determine which enemies can spawn based on time
        const availableEnemies = this.getAvailableEnemies(minutes);
        
        const availableLen = availableEnemies.length;
        for (let i = 0; i < enemyCount; i++) {
            // ОПТИМИЗАЦИЯ: fastRandomElement вместо randomElement
            const enemyType = Utils.fastRandomElement(availableEnemies);
            const enemyData = GAME_DATA.enemies[enemyType];
            
            const pos = Utils.getSpawnPosition(
                this.player.x, this.player.y,
                this.width, this.height
            );
            
            const enemy = this.enemyPool.get();
            if (!enemy) continue; // FIX: pool exhausted check
            enemy.init(enemyData, pos.x, pos.y, this.difficultyMultiplier);
        }
    }
    
    getAvailableEnemies(minutes) {
        // ОПТИМИЗАЦИЯ: переиспользуем массив вместо создания нового
        const enemies = this._availableEnemiesCache || (this._availableEnemiesCache = []);
        enemies.length = 0;
        enemies.push('bat', 'skeleton');
        
        if (minutes >= 2) enemies.push('zombie');
        if (minutes >= 4) enemies.push('ghost');
        if (minutes >= 6) enemies.push('mummy');
        if (minutes >= 8) enemies.push('werewolf', 'witch');
        if (minutes >= 10) enemies.push('giantBat');
        if (minutes >= 12) enemies.push('blueSkeleton');
        
        return enemies;
    }
    
    checkBossSpawns() {
        // ОПТИМИЗАЦИЯ: for-in вместо Object.entries()
        for (const bossId in GAME_DATA.bosses) {
            const bossData = GAME_DATA.bosses[bossId];
            if (this.bossesSpawned.has(bossId)) continue;
            if (this.gameTime < bossData.spawnTime) continue;
            
            // Spawn boss
            this.bossesSpawned.add(bossId);
            
            const pos = Utils.getSpawnPosition(
                this.player.x, this.player.y,
                this.width, this.height,
                200
            );
            
            const boss = this.enemyPool.get();
            if (!boss) return; // FIX: pool exhausted check
            boss.init(bossData, pos.x, pos.y, this.difficultyMultiplier);
            
            this.emit('bossSpawn', bossData.name);
        }
    }
    
    /**
     * Обработка убийства врага с уникальной анимацией смерти
     * @param {Enemy} enemy - убитый враг
     * @param {string} weaponType - тип оружия которым убит
     */
    handleEnemyKill(enemy, weaponType = 'default') {
        this.kills++;
        this.comboCount++;
        this.comboTimer = 3;
        this.recalculateComboBuff();
        
        // ===== KILL STREAK СИСТЕМА (ОПТИМИЗИРОВАНО: in-place + пул) =====
        const now = this.gameTime;
        // ОПТИМИЗАЦИЯ: берём из пула или создаём новый объект
        const ksObj = this._killStreakPool.pop() || { x: 0, y: 0, time: 0 };
        ksObj.x = enemy.x;
        ksObj.y = enemy.y;
        ksObj.time = now;
        this.killStreak.push(ksObj);
        
        // Удаляем убийства старше окна (in-place + возврат в пул)
        let ksWriteIndex = 0;
        for (let i = 0; i < this.killStreak.length; i++) {
            const ks = this.killStreak[i];
            if (now - ks.time <= this.killStreakWindow) {
                if (ksWriteIndex !== i) {
                    this.killStreak[ksWriteIndex] = ks;
                }
                ksWriteIndex++;
            } else {
                // ОПТИМИЗАЦИЯ: возвращаем устаревший объект в пул
                this._killStreakPool.push(ks);
            }
        }
        this.killStreak.length = ksWriteIndex;
        
        // Проверяем достижение порогов (5 и 10 убийств)
        const streakLen = this.killStreak.length;
        if (streakLen >= this.killStreakThreshold2 && this.lastKillStreakLevel < 2) {
            // МЕГА ФАТАЛИТИ - 10+ убийств
            this.triggerMegaBloodBurst();
            this.lastKillStreakLevel = 2;
            // ОПТИМИЗАЦИЯ: возвращаем объекты в пул перед сбросом
            for (let i = 0; i < this.killStreak.length; i++) {
                this._killStreakPool.push(this.killStreak[i]);
            }
            this.killStreak.length = 0; // Сброс после мега-брызга
        } else if (streakLen >= this.killStreakThreshold1 && this.lastKillStreakLevel < 1) {
            // Обычное фаталити - 5+ убийств  
            this.triggerMassiveBloodBurst();
            this.lastKillStreakLevel = 1;
            // НЕ сбрасываем - ждём 10 убийств
        }
        
        // Сброс уровня если прошло время
        if (streakLen === 0) {
            this.lastKillStreakLevel = 0;
        }
        
        // Увеличиваем стаки ярости для артефакта
        this.rageStacks++;
        
        // Шанс выпадения артефакта (только от элитных и боссов)
        if (enemy.elite || enemy.isBoss) {
            this.tryDropArtifact(enemy.x, enemy.y, enemy.isBoss);
        }
        
        // Уведомляем систему волн
        if (this.waveSystem) {
            this.waveSystem.onEnemyKilled();
        }
        
        // Спавн XP кристалла
        const gem = this.xpPool.get();
        if (gem) gem.init(enemy.x, enemy.y, enemy.xp); // FIX: pool exhausted check
        
        // Спавн золота (с шансом)
        if (fastRandom() < 0.3 * this.player.greed) {
            const coin = this.goldPool.get();
            if (coin) coin.init(enemy.x + fastRandomRange(-10, 10), enemy.y + fastRandomRange(-10, 10), 
                (enemy.gold * this.player.greed | 0)); // FIX: pool exhausted check
        }
        
        // Спавн сундука от босса
        if (enemy.isBoss) {
            const chest = this.chestPool.get();
            if (!chest) return; // FIX: pool exhausted
            const isEvolution = !!GAME_DATA.bosses[enemy.type]?.dropsEvolution;
            chest.init(enemy.x, enemy.y, isEvolution);
        }
        
        // ===== УНИКАЛЬНЫЕ АНИМАЦИИ СМЕРТИ ОТ СПОСОБНОСТЕЙ =====
        this.spawnDeathEffect(enemy.x, enemy.y, weaponType);
        
        // Кровавый всплеск (сразу) и лужи (через ~1 секунду)
        this.spawnBloodSpray(enemy.x, enemy.y, enemy.isBoss ? 2.2 : 1.2, weaponType);
        // FIX: Уменьшено количество луж и добавлен троттлинг
        // Лужи появляются с задержкой 0.8-1.2 сек после брызг
        const throttle = this.shouldThrottleFX();
        // При перегрузке - 50% шанс пропустить лужу, иначе 1 лужа вместо 2
        if (!throttle || fastRandom() > 0.5) {
            const poolDelay = 0.8 + fastRandom() * 0.4;
            const poolCount = enemy.isBoss ? 3 : (throttle ? 1 : 2); // FIX: было 6/3, стало 3/2 (или 1 при троттле)
            this.bloodSystem.addDelayedBurst(enemy.x, enemy.y, poolCount, poolDelay);
        }
        
        // ===== SPECIAL CHARACTER ABILITIES ON KILL =====
        if (this.player.character.bonusEffect) {
            const bonuses = this.player.character.bonusEffect(this.player.level);
            
            // Necromancer: chance to summon ally ghost on kill
            if (bonuses.summonChance && fastRandom() < bonuses.summonChance) {
                this.summonAllyGhost(enemy.x, enemy.y);
            }
        }
        
        // НЕ возвращаем врага сразу - он будет удалён после dying анимации в updateEnemies
    }
    
    /**
     * Призывает союзного призрака (для некроманта)
     * @param {number} x - позиция X
     * @param {number} y - позиция Y
     */
    summonAllyGhost(x, y) {
        // Создаем союзного призрака как временный снаряд
        // Map используется для hitCooldowns т.к. ключи - объекты врагов
        const ghost = {
            x: x,
            y: y,
            vx: (fastRandom() - 0.5) * 100,
            vy: (fastRandom() - 0.5) * 100,
            damage: 20 * this.player.getEffectiveMight(),
            lifetime: 5,
            timer: 5,
            size: 25,
            hitCooldowns: new Map(),
            active: true
        };
        
        if (!this.allyGhosts) this.allyGhosts = [];
        this.allyGhosts.push(ghost);
        
        // Визуальный эффект призыва
        for (let i = 0; i < 8; i++) {
            const p = this.particlePool.get();
            if (!p) continue; // FIX: pool exhausted
            p.init(x, y, '#88ff88', 4, 0, 0.5);
            p.vx = (fastRandom() - 0.5) * 100;
            p.vy = (fastRandom() - 0.5) * 100;
        }
    }
    
    /**
     * Обновляет союзных призраков (для некроманта)
     * @param {number} dt - delta time
     * @param {Array} enemies - массив врагов
     */
    updateAllyGhosts(dt, enemies) {
        if (!this.allyGhosts) this.allyGhosts = [];
        
        for (let i = this.allyGhosts.length - 1; i >= 0; i--) {
            const ghost = this.allyGhosts[i];
            
            // Обновляем таймер жизни
            ghost.timer -= dt;
            if (ghost.timer <= 0) {
                // Смерть призрака - эффект
                for (let j = 0; j < 5; j++) {
                    const p = this.particlePool.get();
                    if (!p) continue; // FIX: pool exhausted
                    p.init(ghost.x, ghost.y, '#88ff88', 3, 0, 0.3);
                    p.vx = (fastRandom() - 0.5) * 80;
                    p.vy = (fastRandom() - 0.5) * 80;
                }
                // ОПТИМИЗАЦИЯ: swap-and-pop
                this.allyGhosts[i] = this.allyGhosts[this.allyGhosts.length - 1];
                this.allyGhosts.pop();
                i--; // Перепроверить новый элемент на этой позиции
                continue;
            }
            
            // Ищем ближайшего врага (distanceSq оптимизация)
            let closestEnemy = null;
            let closestDistSq = 90000; // 300² - радиус поиска
            
            for (let i = 0, len = enemies.length; i < len; i++) {
                const enemy = enemies[i];
                const dx = enemy.x - ghost.x;
                const dy = enemy.y - ghost.y;
                const distSq = dx * dx + dy * dy;
                if (distSq < closestDistSq) {
                    closestDistSq = distSq;
                    closestEnemy = enemy;
                }
            }
            
            // Двигаемся к ближайшему врагу
            if (closestEnemy) {
                const dx = closestEnemy.x - ghost.x;
                const dy = closestEnemy.y - ghost.y;
                const distSq = dx * dx + dy * dy;
                if (distSq > 0) {
                    const invDist = Utils.fastInvSqrt(Math.max(1e-6, distSq));
                    const speed = 150;
                    ghost.vx = dx * invDist * speed;
                    ghost.vy = dy * invDist * speed;
                }
                
                // Проверяем столкновение (distSq vs radiusSq)
                const hitRadiusSq = (ghost.size + closestEnemy.size) ** 2;
                if (distSq < hitRadiusSq) {
                    // Проверяем кулдаун для этого врага
                    const lastHit = ghost.hitCooldowns.get(closestEnemy) || 0;
                    if (this.gameTime - lastHit > 0.5) {
                        const killed = closestEnemy.takeDamage(ghost.damage);
                        ghost.hitCooldowns.set(closestEnemy, this.gameTime);
                        this.spawnDamageNumber(closestEnemy.x, closestEnemy.y - closestEnemy.size, ghost.damage, false);
                        
                        if (killed) {
                            this.handleEnemyKill(closestEnemy, 'ghost');
                        }
                    }
                }
            } else {
                // Бродим случайно
                ghost.vx *= 0.95;
                ghost.vy *= 0.95;
            }
            
            // Применяем скорость
            ghost.x += ghost.vx * dt;
            ghost.y += ghost.vy * dt;
        }
    }
    
    /**
     * Рендерит союзных призраков
     * @param {CanvasRenderingContext2D} ctx - контекст канваса
     */
    renderAllyGhosts(ctx) {
        if (!this.allyGhosts || this.allyGhosts.length === 0) return;
        
        // ОПТИМИЗАЦИЯ: for-i + упрощённый рендер
        const ghosts = this.allyGhosts;
        const camX = this.cameraX;
        const camY = this.cameraY;
        
        for (let i = 0, len = ghosts.length; i < len; i++) {
            const ghost = ghosts[i];
            const screenX = ghost.x - camX;
            const screenY = ghost.y - camY;
            
            // Прозрачность зависит от оставшегося времени жизни
            const alpha = Math.min(1, ghost.timer / 1.5);
            ctx.globalAlpha = alpha * 0.8;
            
            // ОПТИМИЗАЦИЯ: простое свечение без градиента
            ctx.fillStyle = 'rgba(80, 200, 80, 0.3)';
            ctx.beginPath();
            ctx.arc(screenX, screenY, ghost.size * 1.5, 0, TWO_PI);
            ctx.fill();
            
            ctx.fillStyle = 'rgba(100, 255, 100, 0.5)';
            ctx.beginPath();
            ctx.arc(screenX, screenY, ghost.size, 0, TWO_PI);
            ctx.fill();
            
            // Тело призрака (координаты относительно screenX, screenY)
            ctx.fillStyle = 'rgba(150, 255, 150, 0.9)';
            ctx.beginPath();
            ctx.arc(screenX, screenY - 5, ghost.size * 0.6, 0, TWO_PI);
            ctx.fill();
            
            // Глаза
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(screenX - 5, screenY - 8, 4, 0, TWO_PI);
            ctx.arc(screenX + 5, screenY - 8, 4, 0, TWO_PI);
            ctx.fill();
            
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(screenX - 5, screenY - 8, 2, 0, TWO_PI);
            ctx.arc(screenX + 5, screenY - 8, 2, 0, TWO_PI);
            ctx.fill();
        }
        ctx.globalAlpha = 1;
    }
    
    // =========================================================================
    // РОЙ ЛЕТУЧИХ МЫШЕЙ - Периодическое событие
    // =========================================================================
    
    /**
     * Обновляет систему роя летучих мышей (НАСТОЯЩИЕ ВРАГИ)
     * С 3 волны, каждые 30 секунд спавнит 40 мышей со скоростью x2
     * @param {number} dt - delta time
     */
    updateBatSwarm(dt) {
        // Не спавним в демо-режиме
        if (this.demoMode) return;
        
        // FIX #37: Безопасная проверка waveSystem
        const currentWave = this.waveSystem?.currentWave || 0;
        
        // FIX #11, #18: Используем константу и логируем ожидание (только один раз)
        const minWave = (typeof GAME_CONSTANTS !== 'undefined') ? GAME_CONSTANTS.BAT_SWARM_MIN_WAVE : 3;
        if (currentWave < minWave) {
            // FIX #18: Логируем первый раз при достижении волны 2
            if (currentWave === 2 && !this._batSwarmLoggedWaiting) {
                console.log(`🦇 [BatSwarm] Waiting for wave ${minWave}...`);
                this._batSwarmLoggedWaiting = true;
            }
            return;
        }
        
        // Обновляем таймер
        this.batSwarmTimer += dt;
        
        // FIX #11: Используем константу для интервала
        const interval = (typeof GAME_CONSTANTS !== 'undefined') ? GAME_CONSTANTS.BAT_SWARM_INTERVAL : 30;
        if (this.batSwarmTimer >= interval) {
            this.spawnBatSwarm();
            this.batSwarmTimer = 0;
        }
    }
    
    /**
     * Спавнит рой летучих мышей с ДВУХ сторон
     * 60 мобов с каждой стороны (120 всего)
     * Каждые 3 волны количество увеличивается на 10
     */
    spawnBatSwarm() {
        // Базовое количество - 60 с каждой стороны
        const baseBatCount = 60;
        
        // Каждые 3 волны добавляем +10 мобов на сторону
        const currentWave = this.waveSystem?.currentWave || 3;
        const waveBonus = Math.floor((currentWave - 3) / 3) * 10;
        const batCountPerSide = baseBatCount + waveBonus;
        
        // Проверяем наличие данных врагов
        if (typeof GAME_DATA === 'undefined' || !GAME_DATA.enemies) {
            console.error('🦇 [BatSwarm] GAME_DATA.enemies not available!');
            return;
        }
        
        const batData = GAME_DATA.enemies.bat;
        if (!batData) {
            console.warn('🦇 [BatSwarm] Bat enemy data not found!');
            return;
        }
        
        // Центр игрока
        const px = this.player ? this.player.x : this.width / 2;
        const py = this.player ? this.player.y : this.height / 2;
        
        // Выбираем ДВА противоположных направления
        // 0=Left+Right, 1=Top+Bottom
        const pairType = fastRandomInt(0, 1);
        const dirPairs = [
            [0, 1],  // Left + Right
            [2, 3]   // Top + Bottom
        ];
        const directions = dirPairs[pairType];
        const dirNames = ['Left', 'Right', 'Top', 'Bottom'];
        
        console.log(`🦇 BAT SWARM! Wave ${currentWave}: Spawning ${batCountPerSide * 2} bats from ${dirNames[directions[0]]} & ${dirNames[directions[1]]}!`);
        
        // Спавним с двух сторон
        for (const direction of directions) {
            this._spawnBatsFromDirection(batData, px, py, direction, batCountPerSide);
        }
    }
    
    /**
     * Спавнит мышей с указанного направления
     * @private
     */
    _spawnBatsFromDirection(batData, px, py, direction, count) {
        const spread = 500;  // Увеличен разброс
        const offset = 350;  // Увеличен отступ
        const hw = this.width / 2;
        const hh = this.height / 2;
        
        for (let i = 0; i < count; i++) {
            const enemy = this.enemyPool.get();
            if (!enemy) continue;
            
            // Модифицированные данные мыши (скорость x2)
            const swarmBatData = {
                ...batData,
                speed: (batData.speed || 80) * 2,
                hp: batData.hp || 5,
                damage: batData.damage || 3,
                xp: batData.xp || 1,
                gold: batData.gold || 1,
                size: batData.size || 15,
                id: batData.id || 'bat',
                icon: batData.icon || '🦇'
            };
            
            const rndSpread = (fastRandom() - 0.5) * spread;
            const rndOffset = (fastRandom() - 0.5) * 150;
            
            // Направления: 0=Left, 1=Right, 2=Top, 3=Bottom
            const dirs = [
                [-hw - offset + rndOffset, rndSpread],  // Left
                [hw + offset + rndOffset, rndSpread],   // Right
                [rndSpread, -hh - offset + rndOffset],  // Top
                [rndSpread, hh + offset + rndOffset]    // Bottom
            ];
            const dir = dirs[direction];
            const spawnX = px + dir[0];
            const spawnY = py + dir[1];
            
            enemy.init(swarmBatData, spawnX, spawnY, 1);
            enemy.game = this;
            enemy.isSwarmBat = true;
        }
    }
    
    /**
     * Рендерит рой летучих мышей (пустая функция - враги рендерятся как обычно)
     */
    renderBatSwarm(ctx) {
        // Враги рендерятся в основном цикле рендера
        // Эта функция оставлена для совместимости
    }
    
    /**
     * Применение разделения врагов чтобы они не накладывались друг на друга
     * ОПТИМИЗИРОВАНО: индексированные циклы, избегаем sqrt где возможно
     * @param {Array} enemies - массив активных врагов
     * @param {number} dt - delta time
     */
    applyEnemySeparation(enemies, dt) {
        const len = enemies.length;
        // Оптимизация: пропускаем если мало врагов
        if (len < 2) return;
        
        // ОПТИМИЗАЦИЯ #151: Ограничиваем до 100 ближайших врагов к игроку
        const maxToProcess = Math.min(len, 100);
        
        // Минимальная дистанция между врагами
        const separationRadius = 24;
        const separationRadiusSq = separationRadius * separationRadius * 4; // для query
        const maxForce = 0.5;
        
        for (let i = 0; i < maxToProcess; i++) {
            const enemy = enemies[i];
            if (!enemy || !enemy.active || enemy.frozen) continue;
            
            // Получаем соседей из spatial grid
            const nearby = this.spatialGrid.query(
                enemy.x - separationRadius * 2,
                enemy.y - separationRadius * 2,
                separationRadius * 4,
                separationRadius * 4
            );
            
            const nearbyLen = nearby.length;
            if (nearbyLen < 2) continue; // только enemy сам
            
            let pushX = 0;
            let pushY = 0;
            let pushCount = 0;
            
            const esize = enemy.size;
            const ex = enemy.x;
            const ey = enemy.y;
            
            for (let j = 0; j < nearbyLen; j++) {
                const other = nearby[j];
                if (other === enemy || !other.active) continue;
                
                const dx = ex - other.x;
                const dy = ey - other.y;
                const distSq = dx * dx + dy * dy;
                
                // Минимальная дистанция - только когда реально накладываются
                const minDist = (esize + other.size) * 0.5;
                const minDistSq = minDist * minDist;
                
                if (distSq < minDistSq && distSq > 0.01) {
                    // Мягкое отталкивание
                    const invDist = Utils.fastInvSqrt(Math.max(1e-6, distSq));
                    const dist = distSq * invDist;
                    const force = Math.min((minDist - dist) / minDist, maxForce);
                    pushX += dx * invDist * force;
                    pushY += dy * invDist * force;
                    pushCount++;
                }
            }
            
            // Применяем слабую силу отталкивания
            if (pushCount > 0) {
                const invCount = 1 / pushCount;
                enemy.applySeparation(pushX * invCount, pushY * invCount, dt);
            }
        }
    }
    
    /**
     * МАССИВНЫЙ БРЫЗГ КРОВИ - при 5+ убийствах за 2 секунды
     */
    triggerMassiveBloodBurst() {
        // Вычисляем центр убийств
        let centerX = 0, centerY = 0;
        for (let i = 0, len = this.killStreak.length; i < len; i++) {
            const kill = this.killStreak[i];
            centerX += kill.x;
            centerY += kill.y;
        }
        centerX /= this.killStreak.length;
        centerY /= this.killStreak.length;
        
        // Компактный всплеск крови
        const burstCount = 20;
        for (let i = 0; i < burstCount; i++) {
            const angle = (i / burstCount) * TWO_PI;
            const speed = 120 + fastRandom() * 100;
            
            const p = this.particlePool.get();
            if (!p) continue; // FIX: pool exhausted
            p.init(
                centerX,
                centerY,
                BLOOD_COLORS[(fastRandom() * BLOOD_COLORS_LEN) | 0],
                5 + fastRandom() * 5,
                0,
                0.8 + fastRandom() * 0.4
            );
            p.vx = Utils.fastCos(angle) * speed;
            p.vy = Utils.fastSin(angle) * speed - 50;
        }
        
        // Лужи крови на месте убийств
        // FIX: Уменьшено количество луж для Kill Streak
        for (let i = 0, len = this.killStreak.length; i < len; i++) {
            const kill = this.killStreak[i];
            this.bloodSystem.addBurst(kill.x, kill.y, 1); // было 2
        }
        
        // Центральная лужа
        this.bloodSystem.addBurst(centerX, centerY, 2); // было 5
        
        // Эффект тряски экрана
        this.addScreenShake(6, 0.3);
        
        // Визуальная вспышка
        this.flashEffect = { color: 'rgba(150, 0, 0, 0.25)', timer: 0.12 };
    }
    
    /**
     * МЕГА БРЫЗГ КРОВИ - при 10+ убийствах за 2 секунды (FATALITY!)
     */
    triggerMegaBloodBurst() {
        // Вычисляем центр убийств
        let centerX = 0, centerY = 0;
        for (let i = 0, len = this.killStreak.length; i < len; i++) {
            const kill = this.killStreak[i];
            centerX += kill.x;
            centerY += kill.y;
        }
        centerX /= this.killStreak.length;
        centerY /= this.killStreak.length;
        
        // ===== МЕГА ВЗРЫВ КРОВИ =====
        
        // Кольцо крови - расходящаяся волна
        const ringCount = 40;
        for (let i = 0; i < ringCount; i++) {
            const angle = (i / ringCount) * TWO_PI;
            const speed = 200 + fastRandom() * 150;
            
            const p = this.particlePool.get();
            if (!p) continue; // FIX: pool exhausted
            p.init(
                centerX,
                centerY,
                BLOOD_COLORS[(fastRandom() * BLOOD_COLORS_LEN) | 0],
                8 + fastRandom() * 8,
                0,
                1.2 + fastRandom() * 0.6
            );
            p.vx = Utils.fastCos(angle) * speed;
            p.vy = Utils.fastSin(angle) * speed - 30;
        }
        
        // Вертикальный фонтан крови вверх
        const fountainCount = 25;
        for (let i = 0; i < fountainCount; i++) {
            const p = this.particlePool.get();
            if (!p) continue; // FIX: pool exhausted
            p.init(
                centerX + fastRandomRange(-20, 20),
                centerY,
                BLOOD_COLORS[(fastRandom() * BLOOD_COLORS_LEN) | 0],
                6 + fastRandom() * 6,
                0,
                1.0 + fastRandom() * 0.5
            );
            p.vx = fastRandomRange(-80, 80);
            p.vy = -200 - fastRandom() * 150; // Вверх!
        }
        
        // Падающие капли крови по краям
        const dropCount = 30;
        for (let i = 0; i < dropCount; i++) {
            const angle = fastRandom() * TWO_PI;
            const dist = 50 + fastRandom() * 100;
            
            const p = this.particlePool.get();
            if (!p) continue; // FIX: pool exhausted
            p.init(
                centerX + Utils.fastCos(angle) * dist,
                centerY + Utils.fastSin(angle) * dist,
                BLOOD_COLORS[(fastRandom() * BLOOD_COLORS_LEN) | 0],
                4 + fastRandom() * 4,
                0,
                0.8 + fastRandom() * 0.4
            );
            p.vx = fastRandomRange(-60, 60);
            p.vy = fastRandomRange(-40, 40);
        }
        
        // Лужи крови на месте КАЖДОГО убийства
        // FIX: Уменьшено количество луж для Mega Kill Streak
        for (let i = 0, len = this.killStreak.length; i < len; i++) {
            const kill = this.killStreak[i];
            this.bloodSystem.addBurst(kill.x, kill.y, 2); // было 4
        }
        
        // ОГРОМНАЯ центральная лужа
        this.bloodSystem.addBurst(centerX, centerY, 5); // было 12
        
        // Мощная тряска экрана
        this.addScreenShake(15, 0.5);
        
        // Только кровавый эффект, без вспышек/текста/тряски
        console.log(`💀 MEGA BLOOD! ${this.killStreak.length} kills in streak!`);
    }
    
    /**
     * Кровавые брызги с разными паттернами
     * FIX: Добавлен троттлинг и уменьшено количество частиц
     */
    spawnBloodSpray(x, y, intensity = 1, weaponType = 'default') {
        // FIX: Применяем троттлинг при перегрузке частицами
        const throttle = this.shouldThrottleFX();
        if (throttle && fastRandom() > 0.3) return; // 70% шанс пропустить при перегрузке
        
        const heavy = '#8a0000';
        const bright = '#ff3030';
        const dark = '#550000';
        
        // FIX: Уменьшено количество частиц (было 10*intensity, стало 4*intensity)
        const baseCount = throttle ? 2 : Math.max(3, (4 * intensity) | 0);
        const baseLifetime = 1.0; // FIX: Уменьшено время жизни (было 1.5)
        
        // Радиальный взрыв крови
                for (let i = 0; i < baseCount; i++) {
            const angle = (i / baseCount) * TWO_PI + fastRandomRange(-0.2, 0.2);
            const speed = 80 + fastRandom() * 100;
            
            const p = this.particlePool.get();
            if (!p) continue;
            p.init(
                x + fastRandomRange(-5, 5),
                y + fastRandomRange(-5, 5),
                i % 3 === 0 ? bright : (i % 2 === 0 ? heavy : dark),
                4 + fastRandom() * 3,
                0,
                baseLifetime + fastRandom() * 0.3
            );
            p.vx = Utils.fastCos(angle) * speed;
            p.vy = Utils.fastSin(angle) * speed - 30;
        }
        
        // Капли вверх - только если не троттлим
        if (!throttle) {
            const drips = Math.max(2, (3 * intensity | 0));
        for (let i = 0; i < drips; i++) {
                const p = this.particlePool.get();
                if (!p) continue;
                p.init(
                    x + fastRandomRange(-8, 8),
                    y,
                    i % 2 === 0 ? bright : dark,
                    3 + fastRandom() * 3,
                    0,
                    baseLifetime + fastRandom() * 0.2
                );
                p.vx = fastRandomRange(-50, 50);
                p.vy = -(80 + fastRandom() * 60);
            }
        }
    }

    /**
     * Вспышка освещения при смерти
     */
    applyDeathFlash(x, y, flashType = 'blood', intensity = 1, radius = 1) {
        if (!this.lighting) return;
        this.lighting.addFlash(
            x,
            y,
            flashType,
            0.4 * intensity,
            radius,
            0.9 + 0.2 * intensity
        );
        this.addScreenShake(4 * intensity, 0.08);
    }
    
    /**
     * Создаёт уникальный эффект смерти в зависимости от типа оружия
     * ОПТИМИЗИРОВАНО: throttle при высокой нагрузке
     */
    spawnDeathEffect(x, y, weaponType) {
        // ОПТИМИЗАЦИЯ: пропускаем каждый 2-й эффект при высокой нагрузке
        const enemies = this._cachedEnemies || this.enemyPool.getActive();
        if (enemies.length > 100 && (this.frame & 1) === 0) return;
        
        const particleCount = enemies.length > 150 ? 5 : 10; // Меньше частиц при высокой нагрузке
        let flashType = 'blood';
        let flashPower = 0.9;
        
        switch(weaponType) {
            case 'fireWand':
            case 'hellfire':
                flashType = 'fire';
                flashPower = weaponType === 'hellfire' ? 1.3 : 1;
                for (let i = 0; i < particleCount + 4; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x + fastRandomRange(-12, 12), y, '#ff6a00', 4 + fastRandom() * 4, 0, 0.7);
                    p.vx = fastRandomRange(-40, 40);
                    p.vy = -120 - fastRandom() * 80;
                }
                for (let i = 0; i < 6; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x, y, '#ffff99', 2.5, 0, 0.35);
                    p.vx = fastRandomRange(-90, 90);
                    p.vy = -140 - fastRandom() * 80;
                }
                break;
                
            case 'lightningRing':
            case 'thunderLoop': {
                flashType = 'lightning';
                flashPower = 1.15;
                for (let i = 0; i < particleCount; i++) {
                    const angle = (i / particleCount) * TWO_PI;
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x, y, '#9cf2ff', 3 + fastRandom() * 3, 0, 0.35);
                    const speed = 190 + fastRandom() * 120;
                    p.vx = Utils.fastCos(angle) * speed;
                    p.vy = Utils.fastSin(angle) * speed;
                }
                const flash = this.particlePool.get();
                if (flash) flash.init(x, y, '#ffffff', 18, 0, 0.18);
                break;
            }
                
            case 'santaWater':
            case 'laBorra':
                flashType = 'ice';
                flashPower = 1;
                for (let i = 0; i < particleCount + 2; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x + fastRandomRange(-16, 16), y + fastRandomRange(-16, 16), 
                        '#5fa8ff', 5 + fastRandom() * 3, 0, 0.85);
                    p.vx = fastRandomRange(-50, 50);
                    p.vy = 40 + fastRandom() * 60;
                }
                break;
                
            case 'garlic':
            case 'soulEater':
                flashType = 'garlic';
                flashPower = 1;
                for (let i = 0; i < particleCount; i++) {
                    const angle = (i / particleCount) * TWO_PI;
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x, y, '#9bff9b', 4, 0, 0.6);
                    p.vx = Utils.fastCos(angle) * 70;
                    p.vy = Utils.fastSin(angle) * 70;
                }
                break;
                
            case 'cross':
            case 'heavenSword':
                flashType = 'holy';
                flashPower = weaponType === 'heavenSword' ? 1.2 : 1;
                for (let i = 0; i < particleCount; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x, y, '#ffd700', 4 + fastRandom() * 3, 0, 0.55);
                    p.vx = fastRandomRange(-110, 110);
                    p.vy = -40 - fastRandom() * 60;
                }
                break;
                
            case 'axe':
            case 'deathSpiral':
                flashType = 'axe';
                flashPower = 1;
                for (let i = 0; i < 14; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x, y, '#aa0000', 5 + fastRandom() * 4, 0, 0.45);
                    p.vx = (i < 7 ? -1 : 1) * (140 + fastRandom() * 110);
                    p.vy = fastRandomRange(-50, 50);
                }
                break;
                
            case 'magicWand':
            case 'holyWand':
                flashType = weaponType === 'holyWand' ? 'holy' : 'magic';
                flashPower = weaponType === 'holyWand' ? 1.2 : 1;
                for (let i = 0; i < particleCount; i++) {
                    const angle = (i / particleCount) * TWO_PI;
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x, y, weaponType === 'holyWand' ? '#ffe175' : '#ff66ff', 
                        3 + fastRandom() * 3, 0, 0.45);
                    const speed = 120 + fastRandom() * 110;
                    p.vx = Utils.fastCos(angle) * speed;
                    p.vy = Utils.fastSin(angle) * speed;
                }
                break;
                
            case 'whip':
            case 'bloodyTear':
                flashType = 'whip';
                flashPower = weaponType === 'bloodyTear' ? 1.1 : 0.9;
                for (let i = 0; i < particleCount; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x, y, weaponType === 'bloodyTear' ? '#ff0000' : '#cc0000', 
                        4 + fastRandom() * 3, 0, 0.4);
                    p.vx = (i % 2 === 0 ? 1 : -1) * (100 + fastRandom() * 80);
                    p.vy = fastRandomRange(-30, 30);
                }
                break;
                
            case 'knife':
            case 'thousandEdge':
                flashType = 'knife';
                flashPower = 0.9;
                for (let i = 0; i < 8; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x, y, '#cc0000', 3 + fastRandom() * 2, 0, 0.3);
                    p.vx = fastRandomRange(-60, 60);
                    p.vy = fastRandomRange(-120, -40);
                }
                break;

            case 'kingBible':
            case 'unholyVespers':
                flashType = 'holy';
                flashPower = weaponType === 'unholyVespers' ? 1.25 : 1.05;
                for (let i = 0; i < 12; i++) {
                    const angle = (i / 12) * TWO_PI + fastRandomRange(-0.2, 0.2);
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x, y, '#ffe699', 4 + fastRandom() * 3, 0, 0.65);
                    p.vx = Utils.fastCos(angle) * (140 + fastRandom() * 70);
                    p.vy = -40 + Utils.fastSin(angle) * 50;
                }
                const halo = this.particlePool.get();
                if (halo) halo.init(x, y, '#fff2c6', 16, 0, 0.35);
                break;

            case 'runetracer':
            case 'noFuture':
                flashType = 'magic';
                flashPower = weaponType === 'noFuture' ? 1.25 : 1.05;
                for (let i = 0; i < 14; i++) {
                    const angle = fastRandomRange(0, TWO_PI);
                    const p = this.particlePool.get();
                    if (!p) continue;
                    p.init(x, y, weaponType === 'noFuture' ? '#66ffea' : '#a46bff', 3 + fastRandom() * 3, 0, 0.6);
                    const speed = 240 + fastRandom() * 220;
                    p.vx = Utils.fastCos(angle) * speed;
                    p.vy = Utils.fastSin(angle) * speed;
                }
                for (let i = 0; i < 3; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue; // FIX: pool exhausted
                    p.init(x, y, '#ffffff', 8, 0, 0.25);
                    p.vx = fastRandomRange(-180, 180);
                    p.vy = fastRandomRange(-180, 180);
                }
                break;

            case 'pentagram':
            case 'gorgeousMoon':
                flashType = 'magic';
                flashPower = 1.4;
                for (let i = 0; i < 5; i++) {
                    const ray = this.particlePool.get();
                    if (!ray) continue; // FIX: pool exhausted
                    const angle = (i / 5) * TWO_PI;
                    ray.init(x, y, '#ff66ff', 10, 0, 0.25);
                    ray.vx = Utils.fastCos(angle) * 260;
                    ray.vy = Utils.fastSin(angle) * 260;
                }
                for (let i = 0; i < 14; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue; // FIX: pool exhausted
                    const angle = fastRandomRange(0, TWO_PI);
                    p.init(x, y, '#d799ff', 4 + fastRandom() * 3, 0, 0.5);
                    const speed = 220 + fastRandom() * 140;
                    p.vx = Utils.fastCos(angle) * speed;
                    p.vy = Utils.fastSin(angle) * speed;
                }
                break;

            case 'peachone':
            case 'ebonyWings':
            case 'vandalier':
                flashType = 'holy';
                flashPower = weaponType === 'vandalier' ? 1.3 : 1.05;
                for (let i = 0; i < 12; i++) {
                    const angle = (i / 12) * TWO_PI + fastRandomRange(-0.2, 0.2);
                    const p = this.particlePool.get();
                    if (!p) continue; // FIX: pool exhausted
                    const color = weaponType === 'ebonyWings' ? '#c7a1ff' : '#e3f7ff';
                    p.init(x, y, color, 3 + fastRandom() * 3, 0, 0.7);
                    p.vx = Utils.fastCos(angle) * (170 + fastRandom() * 90);
                    p.vy = -40 + Utils.fastSin(angle) * 70;
                }
                break;

            case 'clockLancet':
                flashType = 'ice';
                flashPower = 1;
                for (let i = 0; i < 10; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue; // FIX: pool exhausted
                    const angle = fastRandomRange(0, TWO_PI);
                    const speed = 200 + fastRandom() * 160;
                    p.init(x, y, '#99e3ff', 4 + fastRandom() * 3, 0, 0.6);
                    p.vx = Utils.fastCos(angle) * speed;
                    p.vy = Utils.fastSin(angle) * speed;
                }
                break;
            
            // =====================================================================
            // REVIVE PENTAGRAM - эффект воскрешения (отличается от оружия pentagram)
            // =====================================================================
            case 'revivePentagram':
                flashType = 'pentagram';
                flashPower = 1.5;
                // Красно-розовые частицы в форме звезды
                for (let i = 0; i < 16; i++) {
                    const angle = (i / 16) * TWO_PI;
                    const p = this.particlePool.get();
                    if (!p) continue; // FIX: pool exhausted
                    p.init(x, y, '#ff3366', 5 + fastRandom() * 4, 0, 0.8);
                    const speed = 250 + fastRandom() * 150;
                    p.vx = Utils.fastCos(angle) * speed;
                    p.vy = Utils.fastSin(angle) * speed;
                }
                // Золотые искры
                for (let i = 0; i < 8; i++) {
                    const p = this.particlePool.get();
                    if (!p) continue; // FIX: pool exhausted
                    p.init(x, y, '#ffcc00', 3 + fastRandom() * 2, 0, 0.5);
                    p.vx = fastRandomRange(-180, 180);
                    p.vy = fastRandomRange(-180, 180);
                }
                break;
                
            default:
                flashType = 'blood';
                flashPower = 0.85;
                for (let i = 0; i < particleCount + 2; i++) {
                    const angle = (i / (particleCount + 2)) * TWO_PI;
                    const speed = 100 + fastRandom() * 80;
                    const p = this.particlePool.get();
                    if (!p) continue; // FIX: pool exhausted
                    p.init(x, y, '#cc0000', 3 + fastRandom() * 3, speed, 0.5);
                    p.vx = Utils.fastCos(angle) * speed;
                    p.vy = Utils.fastSin(angle) * speed;
                }
        }

        this.applyDeathFlash(x, y, flashType, flashPower, 1);
    }
    
    /**
     * Спавн врага для системы волн
     * @param {string} type - тип врага
     * @param {boolean} isElite - элитный ли
     * @param {number} hpMult - множитель HP
     * @param {number} speedMult - множитель скорости
     * @param {number} damageMult - множитель урона
     * @param {number} knockbackResist - сопротивление отталкиванию (0-1)
     */
    spawnEnemy(type, isElite = false, hpMult = 1, speedMult = 1, damageMult = 1, knockbackResist = 0) {
        const enemyData = GAME_DATA.enemies[type];
        if (!enemyData) return null;
        
        const pos = Utils.getSpawnPosition(
            this.player.x, this.player.y,
            this.width, this.height
        );
        
        const enemy = this.enemyPool.get();
        if (!enemy) return null; // FIX: pool exhausted check
        enemy.init(enemyData, pos.x, pos.y, this.difficultyMultiplier * hpMult);
        enemy.speed *= speedMult;
        enemy.damage = ((enemyData.damage || 10) * damageMult | 0);
        enemy.knockbackResistance = knockbackResist; // Сопротивление отталкиванию
        enemy.elite = isElite;
        enemy.game = this;
        
        if (isElite) {
            enemy.hp *= 3;
            enemy.maxHp *= 3;
            enemy.damage *= 1.5;
            enemy.size *= 1.2;
            enemy.xp *= 3;
            enemy.knockbackResistance = Math.min(0.9, knockbackResist + 0.2); // Элитные +20% сопротивления
        }
        
        return enemy;
    }
    
    /**
     * Спавн врага для демо-режима (простые враги волны 1)
     * Используется для фона главного меню
     */
    spawnDemoEnemy() {
        // Только простые враги для демо
        // ОПТИМИЗИРОВАНО: используем константу DEMO_ENEMY_TYPES
        const type = DEMO_ENEMY_TYPES[(fastRandom() * DEMO_ENEMY_TYPES.length) | 0];
        
        const enemyData = GAME_DATA.enemies[type];
        if (!enemyData) return null;
        
        const pos = Utils.getSpawnPosition(
            this.player.x, this.player.y,
            this.width, this.height
        );
        
        const enemy = this.enemyPool.get();
        if (!enemy) return null; // FIX: pool exhausted check
        enemy.init(enemyData, pos.x, pos.y, 1); // Без множителя сложности
        enemy.game = this;
        
        return enemy;
    }
    
    /**
     * Спавн босса для системы волн
     * @param {Object} bossData - данные босса
     */
    spawnBossEnemy(bossData) {
        const pos = Utils.getSpawnPosition(
            this.player.x, this.player.y,
            this.width, this.height,
            200
        );
        
        const enemy = this.enemyPool.get();
        if (!enemy) return null; // FIX: pool exhausted check
        
        // Создаём данные врага на основе босса
        const enemyCompatibleData = {
            id: bossData.id,
            name: bossData.name,
            hp: bossData.hp,
            damage: bossData.damage,
            speed: bossData.speed,
            size: bossData.size,
            xp: bossData.loot?.xp || 100,
            gold: bossData.loot?.gold || 50,
            isBoss: true,
            type: bossData.spriteType
        };
        
        enemy.init(enemyCompatibleData, pos.x, pos.y, 1);
        enemy.isBoss = true;
        enemy.game = this;
        
        return enemy;
    }
    
    /**
     * Спавн XP для системы волн
     * @param {number} x - позиция X
     * @param {number} y - позиция Y
     * @param {number} value - количество XP
     */
    spawnXP(x, y, value) {
        const gem = this.xpPool.get();
        gem.init(x, y, value);
    }
    
    /**
     * Спавн золота
     * @param {number} x - позиция X
     * @param {number} y - позиция Y
     * @param {number} value - количество золота
     */
    spawnGold(x, y, value) {
        const coin = this.goldPool.get();
        coin.init(x, y, value);
    }
    
    /**
     * Спавн сундука
     * @param {number} x - позиция X
     * @param {number} y - позиция Y
     * @param {boolean} isEvolution - эволюционный ли сундук
     */
    spawnChest(x, y, isEvolution = false) {
        const chest = this.chestPool.get();
        if (!chest) return; // FIX: pool exhausted
        chest.init(x, y, isEvolution);
    }
    
    /**
     * Добавить золото игроку
     * @param {number} amount - количество
     */
    addGold(amount) {
        this.goldEarned += amount;
    }
    
    handleChestOpen(chest) {
        // Check for evolutions first
        if (chest.isEvolution) {
            const evolvable = this.weaponManager.getEvolvableWeapons();
            if (evolvable.length > 0) {
                // FIX: Выбираем случайное оружие для эволюции, а не всегда первое
                const weaponIndex = fastRandomInt(0, evolvable.length - 1);
                const weapon = evolvable[weaponIndex];
                const evolved = this.weaponManager.evolveWeapon(weapon);
                if (evolved) {
                    this.stats.totalEvolutions++; // Для достижения
                    this.emit('chestOpen', [{
                        type: 'evolution',
                        icon: evolved.data.icon,
                        name: evolved.data.name
                    }]);
                    return;
                }
            }
        }
        
        // Normal chest - heal and give gold
        const rewards = [];
        
        // Heal
        const healAmount = (this.player.maxHp * 0.3 | 0);
        this.player.heal(healAmount);
        rewards.push({ type: 'heal', icon: '❤️', name: `+${healAmount} HP` });
        
        // Gold (FIX: English text instead of Russian)
        const goldAmount = (50 + this.gameTime * 2 | 0);
        this.goldEarned += goldAmount;
        rewards.push({ type: 'gold', icon: '💰', name: `+${goldAmount} gold` });
        
        this.emit('chestOpen', rewards);
    }
    
    handleDeath() {
        // В демо-режиме игрок бессмертен
        if (this.demoMode) {
            this.player.hp = this.player.maxHp;
            return;
        }
        
        // Check for revival
        const passiveStats = this.weaponManager.getPassiveStats();
        const totalRevival = this.player.revival + passiveStats.revival;
        
        if (totalRevival > 0) {
            this.player.revival--;
            this.player.hp = this.player.maxHp;
            this.player.setInvincible(3);
            
            // Clear nearby enemies
            const enemies = this._cachedEnemies;
            for (let ei = 0; ei < enemies.length; ei++) {
                const enemy = enemies[ei];
                // ОПТИМИЗАЦИЯ: distanceSq (200^2 = 40000)
                const distSq = Utils.distanceSq(this.player.x, this.player.y, enemy.x, enemy.y);
                if (distSq < 40000) {
                    enemy.takeDamage(9999);
                    if (enemy.hp <= 0) {
                        this.handleEnemyKill(enemy);
                    }
                }
            }
            
            this.emit('revival', totalRevival - 1);
            return;
        }
        
        // Game over
        this.state = 'gameover';
        this.isRunning = false;
        
        this.emit('gameOver', {
            time: this.gameTime,
            level: this.player.level,
            kills: this.kills,
            gold: this.goldEarned
        });
    }
    
    /**
     * Revive player after blockchain purchase
     * Called from UI when player uses purchased revive
     */
    revivePlayer() {
        console.log('✨ revivePlayer called, state:', this.state);
        
        // Разрешаем воскрешение только из gameover
        if (this.state !== 'gameover') {
            console.warn('⚠️ Cannot revive - state is not gameover:', this.state);
            return;
        }
        
        console.log('✨ Starting revive sequence...');
        
        const px = this.player.x;
        const py = this.player.y;
        
        // =====================================================================
        // ЭФФЕКТ ПЕНТАГРАММЫ - убивает ВСЕХ врагов на экране!
        // =====================================================================
        
        // Создаём пентаграмму вокруг игрока
        this._pentagramEffect = {
            active: true,
            x: px,
            y: py,
            radius: 0,
            maxRadius: 800,        // Радиус действия пентаграммы
            growSpeed: 1200,       // Скорость расширения (px/sec)
            rotation: 0,
            alpha: 1,
            phase: 'growing'       // 'growing' -> 'holding' -> 'fading'
        };
        
        // Убиваем ВСЕХ врагов на экране (не только рядом!)
        // FIX: Собираем врагов для убийства в отдельный массив, чтобы не модифицировать
        // массив во время итерации (иначе некоторые враги пропускаются)
        const enemies = this.enemyPool.getActive();
        const killRadius = 800; // Большой радиус
        const killRadiusSq = killRadius * killRadius;
        const enemiesToKill = [];
        
        // Фаза 1: Собираем врагов для убийства
        for (let i = 0, len = enemies.length; i < len; i++) {
            const enemy = enemies[i];
            const dx = enemy.x - px;
            const dy = enemy.y - py;
            const distSq = dx * dx + dy * dy;
            
            if (distSq < killRadiusSq) {
                enemiesToKill.push(enemy);
            }
        }
        
        // Фаза 2: Убиваем собранных врагов (безопасно модифицируем пул)
        const killCount = enemiesToKill.length;
        for (let i = 0; i < killCount; i++) {
            const enemy = enemiesToKill[i];
            
            // Наносим смертельный урон
            enemy.hp = 0;
            
            // НЕ вызываем handleEnemyKill - чтобы НЕ давать XP!
            this.kills++;
            
            // Уведомляем систему волн
            if (this.waveSystem) {
                this.waveSystem.onEnemyKilled();
            }
            
            // Красивый эффект смерти (без XP и золота)
            this.spawnDeathEffect(enemy.x, enemy.y, 'revivePentagram');
            
            // Возвращаем врага в пул (теперь безопасно)
            this.enemyPool.release(enemy);
        }
        
        console.log(`💀 Pentagram killed ${killCount} enemies!`);
        
        // Restore player
        this.player.hp = this.player.maxHp;
        this.player.setInvincible(5); // 5 секунд неуязвимости
        
        // Resume game
        this.state = 'playing';
        this.isRunning = true;
        
        // Принудительно перезапускаем игровой цикл
        // Отменяем предыдущий если был
        if (this._animationFrameId) {
            cancelAnimationFrame(this._animationFrameId);
            this._animationFrameId = null;
        }
        // Запускаем новый
        this.lastTime = performance.now();
        this._animationFrameId = requestAnimationFrame(this.gameLoop);
        
        // Visual effects
        this.triggerCastAnimation('pentagram');
        
        // Мощная вспышка
        if (this.lighting) {
            this.lighting.addFlash(px, py, 'pentagram', 2.0, 5, 3);
        }
        
        // Частицы пентаграммы
        for (let i = 0; i < 30; i++) {
            const angle = (i / 30) * Math.PI * 2;
            const p = this.particlePool.get();
            if (p) {
                p.init(
                    px + Math.cos(angle) * 100,
                    py + Math.sin(angle) * 100,
                    '#ff3366',  // Красно-розовый цвет пентаграммы
                    6 + fastRandom() * 4,
                    0,
                    1.5
                );
                p.vx = Utils.fastCos(angle) * (200 + fastRandom() * 100);
                p.vy = Utils.fastSin(angle) * (200 + fastRandom() * 100);
            }
        }
        
        // Внутреннее кольцо частиц
        for (let i = 0; i < 20; i++) {
            const angle = (i / 20) * Math.PI * 2;
            const p = this.particlePool.get();
            if (p) {
                p.init(
                    px + Math.cos(angle) * 50,
                    py + Math.sin(angle) * 50,
                    '#ffcc00',  // Золотой
                    4 + fastRandom() * 3,
                    0,
                    1.2
                );
                p.vx = Math.cos(angle) * 150;
                p.vy = Math.sin(angle) * 150;
            }
        }
        
        console.log('✨ Player revived with pentagram effect!');
    }
    
    // =========================================================================
    // РЕНДЕР ПЕНТАГРАММЫ
    // =========================================================================
    
    renderPentagram(ctx, cameraX, cameraY) {
        if (!this._pentagramEffect || !this._pentagramEffect.active) return;
        
        const penta = this._pentagramEffect;
        const screenX = penta.x - cameraX;
        const screenY = penta.y - cameraY;
        
        ctx.save();
        ctx.translate(screenX, screenY);
        ctx.rotate(penta.rotation);
        ctx.globalAlpha = penta.alpha;
        
        // Защита от отрицательного радиуса
        const safeRadius = Math.max(0, penta.radius);
        if (safeRadius <= 0) {
            ctx.restore();
            return;
        }
        
        // Внешний круг
        ctx.strokeStyle = '#ff3366';
        ctx.lineWidth = 4;
        ctx.shadowColor = '#ff0044';
        ctx.shadowBlur = 30;
        
        ctx.beginPath();
        ctx.arc(0, 0, safeRadius, 0, Math.PI * 2);
        ctx.stroke();
        
        // Рисуем пентаграмму (5-конечную звезду)
        if (safeRadius > 50) {
            const starRadius = safeRadius * 0.8;
            ctx.strokeStyle = '#ff6699';
            ctx.lineWidth = 3;
            
            ctx.beginPath();
            for (let i = 0; i < 5; i++) {
                const angle1 = (i * 2 * Math.PI / 5) - Math.PI / 2;
                const angle2 = ((i + 2) % 5 * 2 * Math.PI / 5) - Math.PI / 2;
                
                ctx.moveTo(
                    Math.cos(angle1) * starRadius,
                    Math.sin(angle1) * starRadius
                );
                ctx.lineTo(
                    Math.cos(angle2) * starRadius,
                    Math.sin(angle2) * starRadius
                );
            }
            ctx.stroke();
        }
        
        // Внутренний круг
        if (safeRadius > 30) {
            const innerRadius = Math.max(1, safeRadius * 0.3);
            ctx.strokeStyle = '#ffcc00';
            ctx.lineWidth = 2;
            ctx.shadowColor = '#ffaa00';
            ctx.beginPath();
            ctx.arc(0, 0, innerRadius, 0, Math.PI * 2);
            ctx.stroke();
        }
        
        ctx.restore();
    }
    
    // =========================================================================
    // ОБНОВЛЕНИЕ ПЕНТАГРАММЫ
    // =========================================================================
    
    updatePentagram(dt) {
        if (!this._pentagramEffect || !this._pentagramEffect.active) return;
        
        const penta = this._pentagramEffect;
        
        // Защита от невалидных значений
        // FIX: Number.isNaN вместо isNaN для строгой проверки типа
        if (typeof penta.radius !== 'number' || Number.isNaN(penta.radius)) {
            penta.radius = 0;
        }
        if (typeof penta.alpha !== 'number' || Number.isNaN(penta.alpha)) {
            penta.alpha = 1;
        }
        
        // Вращение
        penta.rotation += dt * 2;
        
        switch (penta.phase) {
            case 'growing':
                penta.radius += penta.growSpeed * dt;
                // Защита от переполнения
                penta.radius = Math.max(0, Math.min(penta.radius, penta.maxRadius * 1.5));
                if (penta.radius >= penta.maxRadius) {
                    penta.radius = penta.maxRadius;
                    penta.phase = 'holding';
                    penta._holdTimer = 0.5; // Держим 0.5 сек
                }
                break;
                
            case 'holding':
                penta._holdTimer -= dt;
                if (penta._holdTimer <= 0) {
                    penta.phase = 'fading';
                }
                break;
                
            case 'fading':
                penta.alpha -= dt * 2;
                penta.alpha = Math.max(0, penta.alpha); // Не меньше 0
                if (penta.alpha <= 0) {
                    penta.active = false;
                }
                break;
        }
    }
    
    showLevelUp() {
        // В демо-режиме не показываем окно выбора
        if (this.demoMode) return;
        
        this.state = 'levelup';
        
        const options = this.generateUpgradeOptions();
        this.emit('levelUp', {
            level: this.player.level,
            options: options
        });
    }
    
    generateUpgradeOptions() {
        const options = [];
        const maxOptions = 3;
        
        // Possible weapons (not at max)
        const availableWeapons = [];
        const wmWeapons = this.weaponManager.weapons;
        for (let i = 0, len = wmWeapons.length; i < len; i++) {
            const weapon = wmWeapons[i];
            if (weapon.level < weapon.maxLevel) {
                availableWeapons.push({
                    type: 'weaponUpgrade',
                    id: weapon.id,
                    icon: weapon.data.icon,
                    name: weapon.data.name,
                    level: weapon.level + 1,
                    description: `Level ${weapon.level + 1}/${weapon.maxLevel}`
                });
            }
        }
        
        // New weapons (if space) - ОПТИМИЗАЦИЯ: без создания Set
        const newWeapons = [];
        if (this.weaponManager.weapons.length < 6) {
            const weapons = this.weaponManager.weapons;
            const weaponLen = weapons.length;
            for (const id in GAME_DATA.weapons) {
                // Проверяем наличие через for-i (быстрее для <6 элементов)
                let exists = false;
                for (let i = 0; i < weaponLen; i++) {
                    if (weapons[i].id === id) { exists = true; break; }
                }
                if (!exists) {
                    const data = GAME_DATA.weapons[id];
                    newWeapons.push({
                        type: 'newWeapon',
                        id: id,
                        icon: data.icon,
                        name: data.name,
                        level: 1,
                        description: data.description
                    });
                }
            }
        }
        
        // Passive item upgrades
        const passiveUpgrades = [];
        const wmPassives = this.weaponManager.passiveItems;
        for (let i = 0, len = wmPassives.length; i < len; i++) {
            const item = wmPassives[i];
            if (item.level < item.maxLevel) {
                passiveUpgrades.push({
                    type: 'passiveUpgrade',
                    id: item.id,
                    icon: item.data.icon,
                    name: item.data.name,
                    level: item.level + 1,
                    description: item.data.description
                });
            }
        }
        
        // New passives (if space) - ОПТИМИЗАЦИЯ: без создания Set
        const newPassives = [];
        if (this.weaponManager.passiveItems.length < 6) {
            const passives = this.weaponManager.passiveItems;
            const passiveLen = passives.length;
            for (const id in GAME_DATA.passiveItems) {
                // Проверяем наличие через for-i (быстрее для <6 элементов)
                let exists = false;
                for (let i = 0; i < passiveLen; i++) {
                    if (passives[i].id === id) { exists = true; break; }
                }
                if (!exists) {
                    const data = GAME_DATA.passiveItems[id];
                    newPassives.push({
                        type: 'newPassive',
                        id: id,
                        icon: data.icon,
                        name: data.name,
                        level: 1,
                        description: data.description
                    });
                }
            }
        }
        
        // ОПТИМИЗАЦИЯ: без spread операторов, прямой push в массив
        const all = [];
        
        // Добавляем апгрейды оружия с приоритетом 3
        for (let i = 0, len = availableWeapons.length; i < len; i++) {
            availableWeapons[i].priority = 3;
            all.push(availableWeapons[i]);
        }
        
        // Добавляем апгрейды пассивок с приоритетом 2
        for (let i = 0, len = passiveUpgrades.length; i < len; i++) {
            passiveUpgrades[i].priority = 2;
            all.push(passiveUpgrades[i]);
        }
        
        // Добавляем новое оружие (до 3 штук) с приоритетом 1
        Utils.shuffleInPlace(newWeapons);
        const newWeaponLimit = Math.min(3, newWeapons.length);
        for (let i = 0; i < newWeaponLimit; i++) {
            newWeapons[i].priority = 1;
            all.push(newWeapons[i]);
        }
        
        // Добавляем новые пассивки (до 3 штук) с приоритетом 1
        Utils.shuffleInPlace(newPassives);
        const newPassiveLimit = Math.min(3, newPassives.length);
        for (let i = 0; i < newPassiveLimit; i++) {
            newPassives[i].priority = 1;
            all.push(newPassives[i]);
        }
        
        // Shuffle и сортировка
        Utils.shuffleInPlace(all);
        all.sort((a, b) => b.priority - a.priority);
        
        // Возвращаем первые maxOptions
        if (all.length > maxOptions) all.length = maxOptions;
        return all;
    }
    
    selectUpgrade(option) {
        switch (option.type) {
            case 'weaponUpgrade':
                {
                    const weapons = this.weaponManager.weapons;
                    for (let i = 0, len = weapons.length; i < len; i++) {
                        if (weapons[i].id === option.id) {
                            weapons[i].levelUp();
                            this._synergiesDirty = true; // ОПТИМИЗАЦИЯ: пересчитать синергии
                            break;
                        }
                    }
                }
                break;
                
            case 'newWeapon':
                this.weaponManager.addWeapon(option.id);
                this._synergiesDirty = true; // ОПТИМИЗАЦИЯ: пересчитать синергии
                break;
                
            case 'passiveUpgrade':
                {
                    const items = this.weaponManager.passiveItems;
                    for (let i = 0, len = items.length; i < len; i++) {
                        const item = items[i];
                        if (item.id === option.id) {
                            if (item.level < item.maxLevel) {
                                item.level++;
                                this.weaponManager._passiveStatsDirty = true; // Уровень изменился
                            }
                            break;
                        }
                    }
                }
                break;
                
            case 'newPassive':
                this.weaponManager.addPassiveItem(option.id);
                this._synergiesDirty = true; // ОПТИМИЗАЦИЯ: пересчитать синергии
                break;
        }
        
        this.pendingLevelUps--;
        
        if (this.pendingLevelUps > 0) {
            this.showLevelUp();
        } else {
            this.state = 'playing';
        }
        
        this.emit('upgradeSelected', option);
    }
    
    spawnDamageNumber(x, y, damage, isCrit) {
        // Лимит чисел урона на экране
        if (this.damageNumbers.length >= this.maxDamageNumbers) return;
        
        // Берём из пула или создаём новый объект
        let dn;
        if (this.damageNumberPool.length > 0) {
            dn = this.damageNumberPool.pop();
        } else {
            dn = { worldX: 0, worldY: 0, damage: 0, isCrit: false, lifetime: 0, offsetY: 0 };
        }
        
        // Инициализируем
        dn.worldX = x;
        dn.worldY = y;
        dn.damage = damage | 0;  // Быстрое Math.floor
        dn.isCrit = isCrit;
        dn.lifetime = 0.8;
        dn.offsetY = 0;
        
        this.damageNumbers.push(dn);
    }

    /**
     * Эффекты попаданий (искры + вспышка света)
     * @param {number} x - позиция X
     * @param {number} y - позиция Y
     * @param {string} weaponId - ID оружия
     * @param {boolean} isCrit - критический удар (добавляет скриншейк)
     */
    spawnHitEffect(x, y, weaponId = 'magic', isCrit = false) {
        // ОПТИМИЗИРОВАНО: используем константу HIT_EFFECT_COLORS
        const type = this.getWeaponLightType(weaponId);
        const color = HIT_EFFECT_COLORS[type] || HIT_EFFECT_COLORS.magic;
        const throttle = this.shouldThrottleFX();
        const sparks = throttle ? 2 : 4;

        for (let i = 0; i < sparks; i++) {
            const p = this.particlePool.get();
            if (!p) continue; // FIX: pool exhausted check
            p.init(
                x + fastRandomRange(-4, 4),
                y + fastRandomRange(-4, 4),
                color,
                3,
                0,
                0.35 + fastRandom() * 0.15
            );
            p.vx = fastRandomRange(-140, 140);
            p.vy = fastRandomRange(-140, 40);
        }

        if (this.lighting) {
            this.lighting.addFlash(
                x,
                y,
                type,
                0.25,
                0.5,
                0.7
            );
        }

        // FIX: Используем именованный параметр isCrit вместо arguments
        if (isCrit) {
            this.addScreenShake(6, 0.12);
            this.addHitStop(0.06);
            this.addHitTelegraph(x, y, type);
        }
    }

    shouldThrottleFX() {
        return (this._cachedParticles ? this._cachedParticles.length : this.particlePool.getActive().length) > 300;
    }

    /**
     * Телеграф круга/конуса для опасных ударов (можно вызывать при кастах)
     */
    addTelegraph(x, y, radius = 80, duration = 0.6, color = 'rgba(255,120,80,0.35)', angle = null, arc = null) {
        if (this.groundDecals.length >= this.maxDecals) return;
        // ОПТИМИЗАЦИЯ: парсим RGB один раз при создании, избегаем replace() в hot path
        let r = 255, g = 120, b = 80;
        const rgbaMatch = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
        if (rgbaMatch) {
            r = parseInt(rgbaMatch[1], 10);
            g = parseInt(rgbaMatch[2], 10);
            b = parseInt(rgbaMatch[3], 10);
        }
        this.groundDecals.push({
            x, y, radius, duration, maxDuration: duration,
            r, g, b, angle, arc
        });
    }

    addHitTelegraph(x, y, type = 'magic') {
        // Отключено — убирает лишние визуальные эффекты
        return;
    }

    /**
     * Анимация каста заклинания - УЛУЧШЕННЫЕ ВЕРСИИ
     * ОПТИМИЗИРОВАНО: упрощение при высокой нагрузке
     */
    drawCastAnimation(ctx) {
        if (!this.player || !this.castAnimation) return;
        
        const cast = this.castAnimation;
        cast.timer -= 0.016; // ~60fps
        
        if (cast.timer <= 0) {
            this.castAnimation = null;
            return;
        }
        
        
        const progress = 1 - (cast.timer / cast.duration);
        const px = this.player.x - this.cameraX;
        const py = this.player.y - this.cameraY;
        const time = this.frame * 0.1;
        
        // ОПТИМИЗАЦИЯ: ручное сохранение вместо ctx.save/restore
        const prevGlobalAlpha = ctx.globalAlpha;
        
        switch (cast.type) {
            case 'fire':
                // ОГНЕННЫЙ ВЗРЫВ - многослойный (ОПТИМИЗИРОВАНО)
                const fireAlpha = (1 - progress) * 0.8;
                
                // Внешнее пламя (волнистое) - упрощённо без градиента
                for (let ring = 0; ring < 3; ring++) {
                    const fireRadius = 25 + progress * 50 + ring * 12;
                    const ringAlpha = fireAlpha * (1 - ring * 0.25);
                    
                    ctx.beginPath();
                    for (let i = 0; i <= 32; i++) {
                        const angle = (i / 32) * TWO_PI;
                        const wobble = Utils.fastSin(angle * 8 + time * 3 + ring) * (5 + progress * 8);
                        const r = fireRadius + wobble;
                        const x = px + Utils.fastCos(angle) * r;
                        const y = py + Utils.fastSin(angle) * r;
                        if (i === 0) ctx.moveTo(x, y);
                        else ctx.lineTo(x, y);
                    }
                    ctx.closePath();
                    
                    // Упрощённый огонь без градиента
                    ctx.fillStyle = ring === 0 ? rgba(255, 200, 50, ringAlpha * 0.5) : 
                                   ring === 1 ? rgba(255, 130, 0, ringAlpha * 0.4) :
                                                rgba(255, 80, 0, ringAlpha * 0.3);
                    ctx.fill();
                }
                
                // Языки пламени
                for (let i = 0; i < 8; i++) {
                    const angle = (i / 8) * TWO_PI + time;
                    const flameH = 15 + Utils.fastSin(time * 4 + i) * 10 + progress * 20;
                    const dist = 20 + progress * 35;
                    const fx = px + Utils.fastCos(angle) * dist;
                    const fy = py + Utils.fastSin(angle) * dist;
                    
                    ctx.beginPath();
                    ctx.moveTo(fx - 4, fy);
                    ctx.quadraticCurveTo(fx, fy - flameH, fx + 4, fy);
                    ctx.fillStyle = rgba(255, 180 - i * 15, 0, fireAlpha);
                    ctx.fill();
                }
                
                // Искры
                for (let i = 0; i < 12; i++) {
                    const sparkAngle = (i / 12) * TWO_PI + progress * 4;
                    const sparkDist = 30 + progress * 60 + Utils.fastSin(time * 5 + i * 2) * 10;
                    const sx = px + Utils.fastCos(sparkAngle) * sparkDist;
                    const sy = py + Utils.fastSin(sparkAngle) * sparkDist;
                    const sparkSize = 2 + fastRandom() * 3;
                    
                    ctx.fillStyle = rgba(255, (200 + fastRandom() * 55) | 0, 100, fireAlpha);
                    ctx.fillRect(sx - sparkSize/2, sy - sparkSize/2, sparkSize, sparkSize);
                }
                break;
                
            case 'ice':
                // ЛЕДЯНАЯ БУРЯ - кристаллы и снежинки (ОПТИМИЗИРОВАНО: без градиента)
                const iceAlpha = (1 - progress) * 0.85;
                const iceRadius = 25 + progress * 45;
                
                // Морозное кольцо - упрощённо без градиента
                ctx.globalAlpha = iceAlpha * 0.3;
                ctx.fillStyle = '#64c8ff';
                ctx.beginPath();
                ctx.arc(px, py, iceRadius, 0, TWO_PI);
                ctx.fill();
                ctx.globalAlpha = iceAlpha * 0.15;
                ctx.fillStyle = '#c8f0ff';
                ctx.beginPath();
                ctx.arc(px, py, iceRadius * 0.5, 0, TWO_PI);
                ctx.fill();
                ctx.globalAlpha = 1;
                
                // ОПТИМИЗАЦИЯ #148: Ледяные кристаллы без createLinearGradient
                for (let i = 0; i < 8; i++) {
                    const angle = (i / 8) * TWO_PI + time * 0.5;
                    const dist = 18 + progress * 35;
                    const ix = px + Utils.fastCos(angle) * dist;
                    const iy = py + Utils.fastSin(angle) * dist;
                    const size = 8 + Utils.fastSin(time * 2 + i) * 3;
                    
                    // Кристалл - простой fill вместо градиента
                    ctx.beginPath();
                    ctx.moveTo(ix, iy - size * 1.5);
                    ctx.lineTo(ix + size * 0.6, iy - size * 0.3);
                    ctx.lineTo(ix + size * 0.4, iy + size);
                    ctx.lineTo(ix - size * 0.4, iy + size);
                    ctx.lineTo(ix - size * 0.6, iy - size * 0.3);
                    ctx.closePath();
                    
                    // Простой цвет вместо градиента (убирает 8 createLinearGradient/кадр)
                    ctx.fillStyle = rgba(140, 220, 255, iceAlpha * 0.85);
                    ctx.fill();
                    
                    ctx.strokeStyle = rgba(255, 255, 255, iceAlpha * 0.7);
                    ctx.lineWidth = 1;
                    ctx.stroke();
                }
                
                // Снежинки
                for (let i = 0; i < 16; i++) {
                    const snowAngle = (i / 16) * TWO_PI + time * 0.3 + progress * 2;
                    const snowDist = 15 + progress * 50 + Utils.fastSin(time + i) * 8;
                    const sx = px + Utils.fastCos(snowAngle) * snowDist;
                    const sy = py + Utils.fastSin(snowAngle) * snowDist;
                    
                    ctx.strokeStyle = rgba(255, 255, 255, iceAlpha * 0.8);
                    ctx.lineWidth = 1;
                    // 6-лучевая снежинка
                    for (let j = 0; j < 6; j++) {
                        const sAngle = (j / 6) * TWO_PI;
                        ctx.beginPath();
                        ctx.moveTo(sx, sy);
                        ctx.lineTo(sx + Utils.fastCos(sAngle) * 4, sy + Utils.fastSin(sAngle) * 4);
                        ctx.stroke();
                    }
                }
                break;
                
            case 'lightning':
                // МОЛНИЯ - электрические разряды (ОПТИМИЗИРОВАНО)
                const lightAlpha = (1 - progress) * 0.9;
                
                // Электрическое ядро - упрощённо без градиента
                const coreRadius = 15 + Utils.fastSin(time * 10) * 5;
                ctx.globalAlpha = lightAlpha * 0.6;
                ctx.fillStyle = '#96c8ff';
                ctx.beginPath();
                ctx.arc(px, py, coreRadius, 0, TWO_PI);
                ctx.fill();
                ctx.globalAlpha = lightAlpha;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(px, py, coreRadius * 0.4, 0, TWO_PI);
                ctx.fill();
                ctx.globalAlpha = 1;
                
                // Молнии (8 штук, ветвящиеся)
                for (let i = 0; i < 8; i++) {
                    const baseAngle = (i / 8) * TWO_PI + progress * PI * 0.5;
                    
                    ctx.beginPath();
                    let lx = px;
                    let ly = py;
                    ctx.moveTo(lx, ly);
                    
                    const segments = 6 + (progress * 4 | 0);
                    for (let j = 0; j < segments; j++) {
                        const dist = 8 + j * (6 + progress * 4);
                        const jitter = (fastRandom() - 0.5) * (15 + j * 3);
                        lx = px + Utils.fastCos(baseAngle) * dist + jitter;
                        ly = py + Utils.fastSin(baseAngle) * dist + jitter;
                        ctx.lineTo(lx, ly);
                        
                        // Ветвление
                        if (j > 2 && fastRandom() > 0.6) {
                            ctx.moveTo(lx, ly);
                            const branchAngle = baseAngle + (fastRandom() - 0.5) * 1.5;
                            ctx.lineTo(
                                lx + Utils.fastCos(branchAngle) * 12,
                                ly + Utils.fastSin(branchAngle) * 12
                            );
                            ctx.moveTo(lx, ly);
                        }
                    }
                    
                    ctx.strokeStyle = rgba(200, 230, 255, lightAlpha);
                    ctx.lineWidth = 3 - progress * 2;
                    ctx.stroke();
                    
                    // Свечение молнии
                    ctx.strokeStyle = rgba(100, 180, 255, lightAlpha * 0.4);
                    ctx.lineWidth = 6 - progress * 4;
                    ctx.stroke();
                }
                
                // Электрические искры вокруг
                for (let i = 0; i < 10; i++) {
                    const sparkX = px + (fastRandom() - 0.5) * 80 * (0.5 + progress);
                    const sparkY = py + (fastRandom() - 0.5) * 80 * (0.5 + progress);
                    ctx.fillStyle = rgba(200, 220, 255, lightAlpha * fastRandom());
                    ctx.fillRect(sparkX, sparkY, 2, 2);
                }
                break;
                
            case 'holy':
                // СВЯТОЙ СВЕТ - божественное сияние (ОПТИМИЗИРОВАНО)
                const holyAlpha = (1 - progress) * 0.7;
                
                // Небесные лучи - упрощённо без градиента
                ctx.fillStyle = rgba(255, 230, 150, holyAlpha * 0.5);
                for (let i = 0; i < 6; i++) {
                    const rayAngle = (i / 6) * TWO_PI + time * 0.2;
                    const rayWidth = 15 + Utils.fastSin(time * 3 + i) * 5;
                    
                    ctx.beginPath();
                    ctx.moveTo(px + Utils.fastCos(rayAngle - 0.1) * 20, py - 80);
                    ctx.lineTo(px + Utils.fastCos(rayAngle + 0.1) * 20, py - 80);
                    ctx.lineTo(px + rayWidth/2, py);
                    ctx.lineTo(px - rayWidth/2, py);
                    ctx.closePath();
                    ctx.fill();
                }
                
                // Святой нимб
                ctx.beginPath();
                ctx.ellipse(px, py - 30, 25 + progress * 10, 8, 0, 0, TWO_PI);
                ctx.strokeStyle = rgba(255, 215, 0, holyAlpha);
                ctx.lineWidth = 3;
                ctx.stroke();
                
                // Святые частицы (восходящие)
                for (let i = 0; i < 12; i++) {
                    const pAngle = (i / 12) * TWO_PI;
                    const pDist = 25 + progress * 30;
                    const pY = py - progress * 40 - Utils.fastSin(time * 2 + i) * 10;
                    const pX = px + Utils.fastCos(pAngle) * pDist * (1 - progress * 0.5);
                    
                    ctx.beginPath();
                    ctx.arc(pX, pY, 2 + Utils.fastSin(time + i) * 1, 0, TWO_PI);
                    ctx.fillStyle = rgba(255, 255, 200, holyAlpha);
                    ctx.fill();
                }
                break;
                
            case 'dark':
                // ТЁМНАЯ МАГИЯ - щупальца и тьма (ОПТИМИЗИРОВАНО)
                const darkAlpha = (1 - progress) * 0.75;
                const darkRadius = 30 + progress * 40;
                
                // Тёмное облако - упрощённо без градиента
                ctx.globalAlpha = darkAlpha * 0.35;
                ctx.fillStyle = '#3c0064';
                ctx.beginPath();
                ctx.arc(px, py, darkRadius, 0, TWO_PI);
                ctx.fill();
                ctx.globalAlpha = darkAlpha * 0.5;
                ctx.fillStyle = '#140028';
                ctx.beginPath();
                ctx.arc(px, py, darkRadius * 0.5, 0, TWO_PI);
                ctx.fill();
                ctx.globalAlpha = 1;
                
                // Тёмные тентакли (8 штук)
                for (let i = 0; i < 8; i++) {
                    const angle = (i / 8) * TWO_PI + time * 0.3;
                    const tentLen = 35 + progress * 30 + Utils.fastSin(time * 2 + i) * 10;
                    
                    ctx.beginPath();
                    ctx.moveTo(px, py);
                    
                    // Волнистое щупальце
                    const cp1x = px + Utils.fastCos(angle) * tentLen * 0.3 + Utils.fastSin(time * 3 + i) * 8;
                    const cp1y = py + Utils.fastSin(angle) * tentLen * 0.3 + Utils.fastCos(time * 3 + i) * 8;
                    const cp2x = px + Utils.fastCos(angle) * tentLen * 0.7 + Utils.fastSin(time * 4 + i * 2) * 12;
                    const cp2y = py + Utils.fastSin(angle) * tentLen * 0.7 + Utils.fastCos(time * 4 + i * 2) * 12;
                    const endX = px + Utils.fastCos(angle) * tentLen;
                    const endY = py + Utils.fastSin(angle) * tentLen;
                    
                    ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
                    
                    ctx.strokeStyle = rgba(100, 0, 150, darkAlpha);
                    ctx.lineWidth = 4 - progress * 2;
                    ctx.stroke();
                    
                    // Свечение
                    ctx.strokeStyle = rgba(150, 50, 200, darkAlpha * 0.3);
                    ctx.lineWidth = 8 - progress * 4;
                    ctx.stroke();
                    
                    // Глаз на конце
                    if (progress > 0.3) {
                        ctx.beginPath();
                        ctx.arc(endX, endY, 4, 0, TWO_PI);
                        ctx.fillStyle = rgba(255, 0, 100, darkAlpha);
                        ctx.fill();
                        ctx.beginPath();
                        ctx.arc(endX, endY, 2, 0, TWO_PI);
                        ctx.fillStyle = rgba(0, 0, 0, darkAlpha);
                        ctx.fill();
                    }
                }
                
                // Тёмные частицы
                for (let i = 0; i < 15; i++) {
                    const pAngle = fastRandom() * TWO_PI;
                    const pDist = fastRandom() * darkRadius;
                    ctx.fillStyle = rgba(80, 0, 120, darkAlpha * fastRandom());
                    ctx.fillRect(
                        px + Utils.fastCos(pAngle) * pDist - 1,
                        py + Utils.fastSin(pAngle) * pDist - 1,
                        2, 2
                    );
                }
                break;
                
            case 'slash':
                // СЛЭШ - кровавый удар (ОПТИМИЗИРОВАНО)
                const slashAlpha = (1 - progress) * 0.9;
                const slashDir = this.player.facing > 0 ? 0 : PI;
                
                // Множественные дуги слэша - упрощённо без градиента
                for (let s = 0; s < 4; s++) {
                    const slashOffset = s * 0.15 - 0.2;
                    const slashRadius = 35 + progress * 20 + s * 8;
                    const slashWidth = 5 - progress * 3 - s * 0.8;
                    
                    ctx.beginPath();
                    ctx.arc(px, py, slashRadius, slashDir - 1.0 + slashOffset, slashDir + 1.0 + slashOffset);
                    ctx.strokeStyle = rgba(255, 100 - s * 25, 100 - s * 25, slashAlpha * (1 - s * 0.2));
                    ctx.lineWidth = slashWidth;
                    ctx.stroke();
                }
                
                // След крови
                for (let i = 0; i < 8; i++) {
                    const dropAngle = slashDir + (fastRandom() - 0.5) * 1.5;
                    const dropDist = 30 + progress * 40 + fastRandom() * 20;
                    const dx = px + Utils.fastCos(dropAngle) * dropDist;
                    const dy = py + Utils.fastSin(dropAngle) * dropDist;
                    
                    ctx.fillStyle = rgba(180, 0, 0, slashAlpha * fastRandom());
                    ctx.beginPath();
                    ctx.arc(dx, dy, 1 + fastRandom() * 2, 0, TWO_PI);
                    ctx.fill();
                }
                break;
                
            case 'throw':
                // БРОСОК - веер ножей
                const throwAlpha = (1 - progress) * 0.8;
                const throwDir = this.player.facing > 0 ? 0 : PI;
                
                // Линии траектории
                for (let i = 0; i < 5; i++) {
                    const tAngle = throwDir + (i - 2) * 0.15;
                    const tLen = 50 + progress * 40;
                    
                    ctx.strokeStyle = rgba(200, 200, 200, throwAlpha * 0.5);
                    ctx.lineWidth = 1;
                    ctx.setLineDash([4, 4]);
                    ctx.beginPath();
                    ctx.moveTo(px, py);
                    ctx.lineTo(px + Utils.fastCos(tAngle) * tLen, py + Utils.fastSin(tAngle) * tLen);
                    ctx.stroke();
                }
                ctx.setLineDash([]);
                
                // Блеск металла
                for (let i = 0; i < 8; i++) {
                    const sparkAngle = throwDir + (fastRandom() - 0.5) * 0.8;
                    const sparkDist = 20 + progress * 60;
                    const sx = px + Utils.fastCos(sparkAngle) * sparkDist;
                    const sy = py + Utils.fastSin(sparkAngle) * sparkDist;
                    
                    ctx.fillStyle = rgba(255, 255, 255, throwAlpha * fastRandom());
                    ctx.fillRect(sx - 1, sy - 1, 3, 3);
                }
                
                // Рука с ножом
                const handX = px + this.player.facing * 18;
                const handY = py - 8;
                ctx.fillStyle = rgba(255, 220, 180, throwAlpha);
                ctx.beginPath();
                ctx.ellipse(handX, handY, 8, 6, this.player.facing > 0 ? -0.3 : 0.3, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'swing':
                // ЗАМАХ - мощный удар топором (ОПТИМИЗИРОВАНО)
                const swingAlpha = (1 - progress) * 0.85;
                const swingPhase = progress * PI * 1.5;
                
                // Дуга замаха - упрощённо без градиента
                for (let s = 0; s < 3; s++) {
                    ctx.beginPath();
                    ctx.arc(px, py - 5, 35 + s * 10, 
                        -PI * 0.9 + swingPhase * 0.4, 
                        PI * 0.3 + swingPhase * 0.4);
                    ctx.strokeStyle = rgba(180, 120, 60, swingAlpha * (1 - s * 0.3));
                    ctx.lineWidth = 6 - progress * 3 - s;
                    ctx.stroke();
                }
                
                // Ветровой след
                ctx.strokeStyle = rgba(200, 200, 200, swingAlpha * 0.3);
                ctx.lineWidth = 2;
                for (let i = 0; i < 5; i++) {
                    const windAngle = -HALF_PI + swingPhase * 0.3 + i * 0.2;
                    const windDist = 25 + i * 8;
                    ctx.beginPath();
                    ctx.arc(px, py - 5, windDist, windAngle - 0.3, windAngle + 0.3);
                    ctx.stroke();
                }
                
                // Искры удара
                if (progress > 0.4) {
                    for (let i = 0; i < 10; i++) {
                        const sparkX = px + (fastRandom() - 0.3) * 50;
                        const sparkY = py - 10 + (fastRandom() - 0.5) * 30;
                        const sparkSize = 2 + fastRandom() * 3;
                        
                        ctx.fillStyle = rgba(255, (180 + fastRandom() * 75) | 0, 50, swingAlpha);
                        ctx.fillRect(sparkX, sparkY, sparkSize, sparkSize * 0.5);
                    }
                }
                break;
                
            case 'rune':
                // РУНЫ - магические символы
                const runeAlpha = (1 - progress) * 0.8;
                
                // Внешний и внутренний круги
                for (let r = 0; r < 2; r++) {
                    const ringRadius = 25 + r * 20 + progress * 15;
                    ctx.strokeStyle = rgba(0, 200, 255, runeAlpha * (1 - r * 0.3));
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(px, py, ringRadius, 0, TWO_PI);
                    ctx.stroke();
                }
                
                // Руны на внешнем круге (ОПТИМИЗИРОВАНО: константа RUNE_SYMBOLS)
                ctx.font = 'bold 14px serif';
                for (let i = 0; i < 8; i++) {
                    const rAngle = (i / 8) * TWO_PI + time * 0.15;
                    const rDist = 35 + progress * 12;
                    const rx = px + Utils.fastCos(rAngle) * rDist;
                    const ry = py + Utils.fastSin(rAngle) * rDist;
                    
                    ctx.fillStyle = rgba(100, 255, 255, runeAlpha);
                    ctx.fillText(RUNE_SYMBOLS[i], rx - 5, ry + 5);
                }
                
                // Магические линии между рунами
                ctx.strokeStyle = rgba(0, 180, 255, runeAlpha * 0.5);
                ctx.lineWidth = 1;
                for (let i = 0; i < 8; i++) {
                    const a1 = (i / 8) * TWO_PI + time * 0.15;
                    const a2 = ((i + 3) / 8) * TWO_PI + time * 0.15;
                    const d = 35 + progress * 12;
                    ctx.beginPath();
                    ctx.moveTo(px + Utils.fastCos(a1) * d, py + Utils.fastSin(a1) * d);
                    ctx.lineTo(px + Utils.fastCos(a2) * d, py + Utils.fastSin(a2) * d);
                    ctx.stroke();
                }
                
                // Центральный символ
                ctx.font = 'bold 20px serif';
                ctx.fillStyle = rgba(200, 255, 255, runeAlpha);
                ctx.fillText('✧', px - 8, py + 7);
                break;
                
            case 'shield':
                // ЩИТОВ ЫЙ БАРЬЕР - золотая защита
                const shieldAlpha = (1 - progress) * 0.7;
                const shieldRadius = 35 + Utils.fastSin(time * 3) * 3;
                
                // Множественные кольца
                for (let r = 0; r < 3; r++) {
                    const ringR = shieldRadius - r * 8;
                    ctx.beginPath();
                    ctx.arc(px, py, ringR, 0, TWO_PI);
                    ctx.strokeStyle = rgba(255, 215, 0, shieldAlpha * (1 - r * 0.25));
                    ctx.lineWidth = 4 - r;
                    ctx.stroke();
                }
                
                // Щитовые сегменты
                for (let i = 0; i < 6; i++) {
                    const segAngle = (i / 6) * TWO_PI + time * 0.5;
                    
                    ctx.beginPath();
                    ctx.arc(px, py, shieldRadius, segAngle - 0.4, segAngle + 0.4);
                    ctx.strokeStyle = rgba(255, 255, 200, shieldAlpha);
                    ctx.lineWidth = 6;
                    ctx.stroke();
                }
                
                // Святое свечение - упрощённо без градиента
                ctx.globalAlpha = shieldAlpha * 0.25;
                ctx.fillStyle = '#ffe696';
                ctx.beginPath();
                ctx.arc(px, py, shieldRadius + 10, 0, TWO_PI);
                ctx.fill();
                ctx.globalAlpha = 1;
                ctx.beginPath();
                ctx.arc(px, py, 35 - progress * 10, 0, TWO_PI);
                ctx.strokeStyle = rgba(255, 215, 0, shieldAlpha);
                ctx.lineWidth = 2;
                ctx.stroke();
                
                // Листья лавра
                ctx.fillStyle = rgba(100, 200, 100, shieldAlpha);
                for (let i = 0; i < 8; i++) {
                    const angle = (i / 8) * TWO_PI;
                    const lx = px + Utils.fastCos(angle) * 30;
                    const ly = py + Utils.fastSin(angle) * 30;
                    ctx.beginPath();
                    ctx.ellipse(lx, ly, 4, 8, angle, 0, TWO_PI);
                    ctx.fill();
                }
                break;
                
            default:
                // Магический круг
                const magicAlpha = (1 - progress) * 0.5;
                const radius = 25 + progress * 20;
                
                ctx.beginPath();
                ctx.arc(px, py, radius, 0, TWO_PI);
                ctx.strokeStyle = rgba(150, 100, 255, magicAlpha);
                ctx.lineWidth = 2;
                ctx.stroke();
                
                // Руны
                for (let i = 0; i < 4; i++) {
                    const angle = (i / 4) * TWO_PI - progress * PI;
                    const rx = px + Utils.fastCos(angle) * radius;
                    const ry = py + Utils.fastSin(angle) * radius;
                    
                    ctx.fillStyle = rgba(200, 150, 255, magicAlpha);
                    ctx.fillRect(rx - 3, ry - 3, 6, 6);
                }
        }
        
        // ОПТИМИЗАЦИЯ: ручное восстановление
        ctx.globalAlpha = prevGlobalAlpha;
    }
    
    /**
     * Упрощённая анимация каста для низкого качества / высокой нагрузки
     * ОПТИМИЗИРОВАНО: минимум drawcalls
     */
    drawSimpleCastAnimation(ctx, cast) {
        const progress = 1 - (cast.timer / cast.duration);
        const px = this.player.x - this.cameraX;
        const py = this.player.y - this.cameraY;
        const alpha = (1 - progress) * 0.6;
        const radius = 25 + progress * 40;
        
        // Простой цветной круг без градиентов
        const colors = {
            fire: `rgba(255, 100, 0, ${alpha})`,
            ice: `rgba(100, 200, 255, ${alpha})`,
            lightning: `rgba(255, 255, 100, ${alpha})`,
            holy: `rgba(255, 255, 150, ${alpha})`,
            dark: `rgba(100, 0, 150, ${alpha})`,
            melee: `rgba(200, 100, 50, ${alpha})`,
            magic: `rgba(150, 100, 255, ${alpha})`
        };
        
        ctx.strokeStyle = colors[cast.type] || colors.magic;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, TWO_PI);
        ctx.stroke();
    }
    
    /**
     * Запустить анимацию каста
     */
    triggerCastAnimation(type = 'magic') {
        this.castAnimation = {
            type: type,
            timer: 0.4,
            duration: 0.4
        };
    }
    
    /**
     * Определить тип анимации каста по оружию
     * ОПТИМИЗАЦИЯ: использует lookup table вместо многочисленных includes()
     */
    getCastType(weaponId) {
        if (!weaponId) return 'magic';
        return WEAPON_CAST_TYPES[weaponId] || 'magic';
    }
    
    /**
     * @deprecated Оставлено для совместимости
     */
    _getCastTypeLegacy(weaponId) {
        return 'magic';
    }
    
    /**
     * Аура вокруг игрока (лёгкое свечение)
     */
    drawPlayerAura(ctx) {
        if (!this.player) return;

        const px = this.player.x - this.cameraX;
        const py = this.player.y - this.cameraY;
        const baseRadius = 38;
        const pulsate = 1 + Utils.fastSin(this.frame * 0.08) * 0.05;
        const r = baseRadius * pulsate;
        const invuln = this.player.invincible;

        // ОПТИМИЗАЦИЯ: Рисуем простым способом без gradient каждый кадр
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = invuln ? 'rgba(255,215,90,0.3)' : 'rgba(100,180,255,0.25)';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, TWO_PI);
        ctx.fill();
        
        // Внешнее кольцо
        ctx.globalAlpha = 0.1;
        ctx.fillStyle = invuln ? 'rgba(255,180,60,0.2)' : 'rgba(80,140,220,0.15)';
        ctx.beginPath();
        ctx.arc(px, py, r * 1.3, 0, TWO_PI);
        ctx.fill();
        ctx.globalAlpha = 1;
    }

    /**
     * Рендер частиц с разделением крови и магии
     * @param {boolean} bloodOnly - true = только кровь (под персонажами), false = всё кроме крови (над)
     */
    _renderParticles(ctx, particles, camX, camY, itemLeft, itemRight, itemTop, itemBottom, bloodOnly) {
        const particleBatches = this._particleBatches;
        // ОПТИМИЗАЦИЯ: for-of вместо forEach для очистки
        for (const arr of particleBatches.values()) { arr.length = 0; }
        particleBatches.clear();
        this._arrayPoolIndex = 0;
        
        // ОПТИМИЗАЦИЯ: упрощённый режим при высокой нагрузке
        const highLoad = particles.length > 300;
        
        // Группируем частицы по цвету
        for (let i = 0, len = particles.length; i < len; i++) {
            const p = particles[i];
            // Фильтр: кровь или не-кровь
            if (bloodOnly !== p.isBlood) continue;
            // Frustum culling
            if (p.x < itemLeft - 30 || p.x > itemRight + 30 || 
                p.y < itemTop - 30 || p.y > itemBottom + 30) continue;
            
            let batch = particleBatches.get(p.color);
            if (!batch) {
                batch = this._arrayPool[this._arrayPoolIndex++] || [];
                batch.length = 0;
                particleBatches.set(p.color, batch);
            }
            batch.push(p);
        }
        
        // ОПТИМИЗАЦИЯ: for-of вместо forEach для рендера
        for (const [color, batch] of particleBatches) {
            ctx.fillStyle = color;
            for (let j = 0, bLen = batch.length; j < bLen; j++) {
                const p = batch[j];
                const alpha = p.lifetime / p.maxLifetime;
                if (alpha <= 0) continue;
                const radius = p.size * alpha;
                if (radius < 0.5) continue;
                
                ctx.globalAlpha = alpha;
                const sx = (p.x - camX) | 0;
                const sy = (p.y - camY) | 0;
                
                if (p.isBlood && radius > 1) {
                    // ОПТИМИЗАЦИЯ: упрощённый рендер при высокой нагрузке
                    if (highLoad && radius < 4) {
                        // Простой круг для мелких частиц при высокой нагрузке
                        ctx.beginPath();
                        ctx.arc(sx, sy, radius, 0, TWO_PI);
                        ctx.fill();
        } else {
                        // === ДЕТАЛИЗИРОВАННАЯ КРОВЬ ===
                        const seed = p.splatSeed || 0;
                        
                        // Основной сгусток - неправильная форма
                        ctx.beginPath();
                        const points = 6 + (seed % 4);
                        for (let k = 0; k < points; k++) {
                            const angle = (k / points) * TWO_PI;
                            const wobble = 0.7 + ((seed * (k + 1) * 17) % 60) / 100;
                            const r = radius * wobble;
                            const px = sx + Utils.fastCos(angle) * r;
                            const py = sy + Utils.fastSin(angle) * r;
                            if (k === 0) ctx.moveTo(px, py);
                            else ctx.lineTo(px, py);
                        }
                        ctx.closePath();
                        ctx.fill();
                        
                        // Брызги только при низкой нагрузке
                        if (!highLoad) {
                            const splatCount = 2 + (seed % 4);
                            for (let s = 0; s < splatCount; s++) {
                                const angle = ((seed + s * 137) % 628) / 100;
                                const dist = radius * (0.8 + ((seed + s * 43) % 80) / 100);
                                const splatR = radius * (0.15 + ((seed + s * 17) % 25) / 100);
                                
        ctx.beginPath();
                                ctx.arc(
                                    sx + Utils.fastCos(angle) * dist,
                                    sy + Utils.fastSin(angle) * dist,
                                    splatR, 0, TWO_PI
                                );
        ctx.fill();
                            }
                        }
                        
                        // Тонкие потёки только при низкой нагрузке и большом размере
                        if (!highLoad && radius > 4) {
                            ctx.strokeStyle = color;
                            ctx.lineWidth = 1;
                            ctx.globalAlpha = alpha * 0.6;
                            const streakCount = 1 + (seed % 2);
                            for (let s = 0; s < streakCount; s++) {
                                const angle = ((seed + s * 89) % 628) / 100;
                                const streakLen = radius * (1.5 + ((seed + s) % 100) / 100);
                                ctx.beginPath();
                                ctx.moveTo(sx, sy);
                                ctx.lineTo(
                                    sx + Utils.fastCos(angle) * streakLen,
                                    sy + Utils.fastSin(angle) * streakLen
                                );
                                ctx.stroke();
                            }
                        }
                    }
                } else {
                    // Обычные частицы - простой круг
                    ctx.beginPath();
                    ctx.arc(sx, sy, radius, 0, TWO_PI);
                    ctx.fill();
                }
            }
        }
        ctx.globalAlpha = 1;
    }

    /**
     * Пыль от шагов игрока
     */
    updateFootsteps(dt) {
        if (!this.player) return;
        // ОПТИМИЗАЦИЯ: speedSq для определения движения (избегаем sqrt)
        const vx = this.player.vx;
        const vy = this.player.vy;
        const speedSq = vx * vx + vy * vy;
        if (speedSq < 1600) { // 40 * 40
            this.footstepTimer = 0.05;
            return;
        }

        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
            this.spawnFootstepDust(this.player.x, this.player.y + this.player.size * 0.6);
            // sqrt только когда нужен интервал (редко)
            const speed = speedSq * Utils.fastInvSqrt(Math.max(1e-6, speedSq));
            const interval = Math.max(0.08, 0.18 - speed * 0.0004);
            this.footstepTimer = interval;
        }
    }

    spawnFootstepDust(x, y) {
        const p = this.particlePool.get();
        if (!p) return; // FIX: pool exhausted
        p.init(
            x + fastRandomRange(-6, 6),
            y + fastRandomRange(-2, 2),
            FOOTSTEP_DUST_COLOR, // ОПТИМИЗАЦИЯ #49: константа вместо строки
            2 + fastRandom() * 2,
            0,
            0.35
        );
        p.vx = fastRandomRange(-25, 25);
        p.vy = -40 - fastRandom() * 30;
    }
    
    /**
     * Главный метод рендеринга
     * Отрисовывает всё на канвасе в правильном порядке слоёв
     */
    render() {
        const ctx = this.ctx;
        
        // Очистка канваса тёмным цветом
        ctx.fillStyle = '#0a0a12';
        ctx.fillRect(0, 0, this.width, this.height);
        
        if (!this.player) return;
        
        // ОПТИМИЗАЦИЯ #41: Обновляем анимации спрайтов каждые 2 кадра
        if ((this.frame & 1) === 0) {
            spriteManager.update(1/30); // Компенсируем пропуск - 1/30 вместо 1/60
        }

        // Скриншейк только на мир (не UI)
        ctx.save();
        ctx.translate(this.screenShake.x, this.screenShake.y);
        
        // ===== CAMERA ZOOM =====
        // Apply zoom scale (0.75 = 25% zoom out, shows 33% more area)
        ctx.scale(this.cameraZoom, this.cameraZoom);
        
        // ===== СЛОЙ 1: ФОН (тайлы) =====
        this.drawTiledBackground();
        
        // ===== СЛОЙ 1.4: ДЕКАЛИ ОТ СКИЛЛОВ =====
        this.drawGroundDecals(ctx);

        // ===== СЛОЙ 1.5: ВЫЧИСЛЯЕМ ГРАНИЦЫ ВИДИМОСТИ (frustum culling) =====
        const zoomedWidth = this.width / this.cameraZoom;
        const zoomedHeight = this.height / this.cameraZoom;
        const itemLeft = this.cameraX - 20;
        const itemRight = this.cameraX + zoomedWidth + 20;
        const itemTop = this.cameraY - 20;
        const itemBottom = this.cameraY + zoomedHeight + 20;
        
        // Сундуки (их мало, без culling) - ОПТИМИЗАЦИЯ: используем кэш
        const activeChests = this._cachedChests || this.chestPool.getActive();
        for (let i = 0, len = activeChests.length; i < len; i++) {
            activeChests[i].draw(ctx, this.cameraX, this.cameraY);
        }
        
        // ===== СЛОЙ 2: ДЕКОРАЦИИ (деревья, камни, могилы) =====
        this.drawDecorations();
        
        // ===== СЛОЙ 2.3: ИНТЕРАКТИВНЫЕ ОБЪЕКТЫ (бочки, алтари, надгробия) =====
        this.drawInteractiveObjects();
        
        // ===== СЛОЙ 2.5: ФОНАРИ (спрайты) =====
        this.drawLanterns();
        
        // ===== СЛОЙ 2.7: ЛУЖИ КРОВИ (под предметами) =====
        // FIX #9: Передаём размеры viewport для frustum culling
        this.bloodSystem.render(ctx, this.cameraX, this.cameraY, this.width, this.height);
        
        // ===== СЛОЙ 2.75: ЭФФЕКТ ПЕНТАГРАММЫ (воскрешение) =====
        this.renderPentagram(ctx, this.cameraX, this.cameraY);
        
        // ===== СЛОЙ 2.8: XP КРИСТАЛЛЫ И ЗОЛОТО (ВЫШЕ ЛУЖ КРОВИ) =====
        // XP кристаллы (с frustum culling) - ОПТИМИЗАЦИЯ: используем _cached*
        const activeGems = this._cachedGems;
        for (let i = 0, len = activeGems.length; i < len; i++) {
            const gem = activeGems[i];
            if (gem.x >= itemLeft && gem.x <= itemRight && 
                gem.y >= itemTop && gem.y <= itemBottom) {
            gem.draw(ctx, this.cameraX, this.cameraY);
        }
        }
        // Золото (с frustum culling) - ОПТИМИЗАЦИЯ: используем _cached*
        const activeCoins = this._cachedCoins;
        for (let i = 0, len = activeCoins.length; i < len; i++) {
            const coin = activeCoins[i];
            if (coin.x >= itemLeft && coin.x <= itemRight && 
                coin.y >= itemTop && coin.y <= itemBottom) {
            coin.draw(ctx, this.cameraX, this.cameraY);
        }
        }
        
        // ===== СЛОЙ 3: GROUND EFFECTS (пентаграмма и т.п.) =====
        this.weaponManager.drawGroundEffects(ctx, this.cameraX, this.cameraY, this.frame);
        
        // ===== СЛОЙ 3.3: ЭФФЕКТЫ ПОД ИГРОКОМ =====
        this.drawCastAnimation(ctx);  // Анимация каста под героем
        this.drawPlayerAura(ctx);     // Аура под героем
        
        // ===== СЛОЙ 3.3: ЧАСТИЦЫ КРОВИ / ВСПЛЕСКИ (ПОД СКИЛАМИ) =====
        const activeParticles = this._cachedParticles || this.particlePool.getActive();
        this._renderParticles(ctx, activeParticles, this.cameraX, this.cameraY, itemLeft, itemRight, itemTop, itemBottom, true);
        
        // ===== СЛОЙ 3.5: СНАРЯДЫ И СПОСОБНОСТИ (НАД КРОВЬЮ, ПОД МОБАМИ) =====
        this.weaponManager.draw(ctx, this.cameraX, this.cameraY, this.frame);
        
        // ===== СЛОЙ 4: ВРАГИ (с frustum culling + батчинг, ОПТИМИЗИРОВАНО) =====
        // ОПТИМИЗАЦИЯ: используем _cachedEnemies из update()
        const activeEnemies = this._cachedEnemies;
        const activeEnemyCount = activeEnemies.length;
        const cullMargin = 100;
        // Account for zoom in frustum culling
        const viewLeft = this.cameraX - cullMargin;
        const viewRight = this.cameraX + zoomedWidth + cullMargin;
        const viewTop = this.cameraY - cullMargin;
        const viewBottom = this.cameraY + zoomedHeight + cullMargin;
        
        // ОПТИМИЗАЦИЯ: Батчинг с пулом массивов (избегаем new [])
        const enemyBatches = this._enemyBatches;
        // ОПТИМИЗАЦИЯ: for-of вместо forEach для очистки
        for (const arr of enemyBatches.values()) { arr.length = 0; }
        enemyBatches.clear();
        this._arrayPoolIndex = 0; // Сбрасываем индекс пула
        
        // Индексированный цикл быстрее for-of
        for (let i = 0; i < activeEnemyCount; i++) {
            const enemy = activeEnemies[i];
            
            // Frustum culling
            if (enemy.x < viewLeft || enemy.x > viewRight ||
                enemy.y < viewTop || enemy.y > viewBottom) {
                continue;
            }
            
            enemy.animFrame += 0.1;
            
            // Группируем по типу (используем пул массивов)
            const batchKey = enemy.type || 'default';
            let batch = enemyBatches.get(batchKey);
            if (!batch) {
                // Берём массив из пула вместо создания нового
                batch = this._arrayPool[this._arrayPoolIndex++] || [];
                batch.length = 0;
                enemyBatches.set(batchKey, batch);
            }
            batch.push(enemy);
        }
        
        // Рендерим батчами (враги одного типа рисуются вместе)
        const camX = this.cameraX;
        const camY = this.cameraY;
        for (const [type, batch] of enemyBatches) {
            const batchLen = batch.length;
            for (let j = 0; j < batchLen; j++) {
                batch[j].draw(ctx, camX, camY);
            }
        }
        
        // ===== СЛОЙ 5: ИГРОК (ВСЕГДА СВЕРХУ ВРАГОВ И СКИЛЛОВ) =====
        this.player.draw(ctx, this.cameraX, this.cameraY, this.frame);
        
        // ===== СЛОЙ 7: МАГИЧЕСКИЕ ЧАСТИЦЫ (НАД ВСЕМИ) =====
        this._renderParticles(ctx, activeParticles, this.cameraX, this.cameraY, itemLeft, itemRight, itemTop, itemBottom, false);
        ctx.globalAlpha = 1;
        
        // ===== СЛОЙ 7.3: СОЮЗНЫЕ ПРИЗРАКИ (НЕКРОМАНТ) =====
        this.renderAllyGhosts(ctx);
        
        // ===== СЛОЙ 7.4: РОЙ ЛЕТУЧИХ МЫШЕЙ =====
        this.renderBatSwarm(ctx);
        
        // ===== СЛОЙ 7.5: ЭФФЕКТЫ БОССОВ (телеграфы, снаряды) В МИРОВЫХ КООРДИНАТАХ =====
        if (this.waveSystem && this.waveSystem.renderBossEffects) {
            this.waveSystem.renderBossEffects(ctx, this.cameraX, this.cameraY);
        }
        
        // ===== СЛОЙ 8: ДИНАМИЧЕСКОЕ ОСВЕЩЕНИЕ =====
        if (this.lighting) {
            // Use zoomed dimensions for lighting
            const zoomedW = this.width / this.cameraZoom;
            const zoomedH = this.height / this.cameraZoom;
            this.lighting.render(ctx, this.cameraX, this.cameraY, zoomedW, zoomedH);
        }

        ctx.restore();

        // ===== СЛОЙ 8.5: ПОГОДНЫЙ/АТМОСФЕРНЫЙ СЛОЙ =====
        this.renderWeather(ctx);

        // ===== СЛОЙ 8.7: МОЛНИИ/ФЛЭШЫ ФОНА =====
        this.renderLightningFlash(ctx);
        
        // ===== СЛОЙ 8.8: КРОВАВАЯ ВСПЫШКА (Kill Streak) =====
        this.renderFlashEffect(ctx);
        
        // ===== СЛОЙ 9: ВИНЬЕТКА =====
        this.drawVignette();

        // ===== СЛОЙ 9.5: НИЗКИЙ HP АЛЕРТ =====
        this.drawLowHpAlert();
        
        // ===== СЛОЙ 10: UI ЭЛЕМЕНТЫ (числа урона) — ОПТИМИЗИРОВАНО =====
        // Устанавливаем общие стили один раз
            ctx.strokeStyle = '#000';
        ctx.lineWidth = 3;
            ctx.textAlign = 'center';
        
        // ОПТИМИЗАЦИЯ: батчинг по типу - сначала обычные, потом криты
        const dnLen = this.damageNumbers.length;
        
        // Проход 1: обычные числа (без scale)
            ctx.font = 'bold 18px Cinzel';
        ctx.fillStyle = '#ffd700';
        for (let i = 0; i < dnLen; i++) {
            const dn = this.damageNumbers[i];
            if (dn.isCrit) continue;
            const screenX = ((dn.worldX - this.cameraX) * this.cameraZoom) | 0;
            const screenY = ((dn.worldY - this.cameraY - dn.offsetY) * this.cameraZoom) | 0;
            if (screenX < -50 || screenX > this.width + 50 || screenY < -50 || screenY > this.height + 50) continue;
            ctx.globalAlpha = Math.min(1, dn.lifetime * 2.5);
            const text = getNumberString(dn.damage);
            ctx.strokeText(text, screenX, screenY);
            ctx.fillText(text, screenX, screenY);
        }
        
        // ОПТИМИЗАЦИЯ #72: Проход 2 криты без ctx.save/restore
        ctx.font = 'bold 24px Cinzel';
        ctx.fillStyle = '#ff4444';
        for (let i = 0; i < dnLen; i++) {
            const dn = this.damageNumbers[i];
            if (!dn.isCrit) continue;
            const screenX = ((dn.worldX - this.cameraX) * this.cameraZoom) | 0;
            const screenY = ((dn.worldY - this.cameraY - dn.offsetY) * this.cameraZoom) | 0;
            if (screenX < -50 || screenX > this.width + 50 || screenY < -50 || screenY > this.height + 50) continue;
            ctx.globalAlpha = Math.min(1, dn.lifetime * 2.5);
            const text = getNumberString(dn.damage);
            // Используем setTransform вместо save/translate/scale/restore
            const scale = 1 + (0.8 - dn.lifetime) * 0.3;
            ctx.setTransform(scale, 0, 0, scale, screenX, screenY);
            ctx.strokeText(text, 0, 0);
            ctx.fillText(text, 0, 0);
        }
        // Восстанавливаем transform и alpha
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.globalAlpha = 1;

        // Комбо UI - слева от таймера (не в демо-режиме) — ОПТИМИЗИРОВАНО с кэшем
        if (this.comboCount > 0 && !this.demoMode) {
            const comboText = `x${this.comboCount}`;
            textCache.draw(
                ctx, 
                comboText, 
                this.width / 2 - 80, 
                38,
                'bold 14px "Press Start 2P", monospace',
                '#ff6644',
                '#000',
                3
            );
        }

        // ===== СЛОЙ 10.3: СОБЫТИЯ НА КАРТЕ =====
        this.renderMapEvents(ctx);
        
        // ===== СЛОЙ 10.5: Указатели на лут =====
        this.renderLootArrows(ctx);
        
        // ===== СЛОЙ 11: UI ВОЛН (не в демо-режиме) =====
        if (this.waveSystem && !this.demoMode) {
            this.waveSystem.renderUI(ctx, this.width);
        }
        
        // ===== СЛОЙ 12-13: ДОСТИЖЕНИЯ, АРТЕФАКТЫ, СИНЕРГИИ (НЕ в демо-режиме) =====
        // Полностью скрываем весь UI в demo mode чтобы не мешал главному меню
        if (!this.demoMode) {
        this.renderAchievementDisplay(ctx);
        this.renderArtifactsUI(ctx);
        this.renderSynergiesUI(ctx);
        }
    }
    
    /**
     * Отрисовка спрайтов фонарей
     * ОПТИМИЗИРОВАНО: lightTypeToSprite вынесен в константу класса
     */
    drawLanterns() {
        if (!this.lighting) return;
        
        const ctx = this.ctx;
        const frame = this.frame;
        
        const staticLights = this.lighting.staticLights;
        for (let i = 0, len = staticLights.length; i < len; i++) {
            const light = staticLights[i];
            const screenX = light.x - this.cameraX;
            const screenY = light.y - this.cameraY;
            
            // Пропускаем невидимые
            if (screenX < -100 || screenX > this.width + 100 ||
                screenY < -100 || screenY > this.height + 100) {
                continue;
            }
            
            // Определяем тип спрайта по типу источника света
            const spriteType = LIGHT_TYPE_TO_SPRITE[light.type] || 'lantern';
            
            // Рисуем соответствующий спрайт
            const sprite = spriteManager.getDecoration(spriteType, frame);
            if (sprite) {
                const size = 32;
                const scale = spriteType === 'fireBrazier' || spriteType === 'holyShrine' ? 1.5 : 1;
                ctx.drawImage(sprite, 
                    screenX - size * scale / 2, 
                    screenY - size * scale / 2, 
                    size * scale, 
                    size * scale);
            }
        }
    }
    
    /**
     * Детерминированный хеш для 2D координат (быстрый, для шума биомов)
     */
    hash2D(x, y) {
        let h = (x * 374761393) ^ (y * 668265263);
        h = (h ^ (h >>> 13)) * 1274126177;
        return (h ^ (h >>> 16)) >>> 0;
    }
    
    /**
     * Castle stone floor - разнообразные каменные плитки
     */
    getBiomeAt(worldX, worldY) {
        // Детерминированный выбор плитки на основе координат
        const hash = this.hash2D(worldX, worldY);
        const tileVariant = hash % 100;
        
        // 60% - основная плитка dungeonFloor
        // 15% - stone1 (с трещиной)
        // 10% - stone2 (светлая)
        // 8% - stone3 (тёмная)
        // 5% - stone4 (изношенная)
        // 2% - cobble1/2/3 (брусчатка для разнообразия)
        
        if (tileVariant < 60) return 'dungeonFloor';
        if (tileVariant < 75) return 'stone1';
        if (tileVariant < 85) return 'stone2';
        if (tileVariant < 93) return 'stone3';
        if (tileVariant < 98) return 'stone4';
        
        // Редкая брусчатка
        return COBBLE_TYPES[hash % 3];
    }
    
    /**
     * Diablo-style декали - кости, кровь, трещины
     */
    getDecalAt(worldX, worldY, baseBiome) {
        const seed = this.hash2D(worldX * 3, worldY * 3);
        const chance = seed % 1000;
        
        // 5% шанс декали
        if (chance > 50) return null;
        
        const decalType = seed % 100;
        
        // Diablo style декали
        if (decalType < 30) return 'decalBones';
        if (decalType < 55) return 'decalBlood';
        if (decalType < 80) return 'decalCrack';
        return 'decalRunes';
    }
    
    drawTiledBackground() {
        const ctx = this.ctx;
        const tileSize = SPRITE_SIZE;
        
        // Account for zoom when checking buffer size
        const viewWidth = this.width / this.cameraZoom;
        const viewHeight = this.height / this.cameraZoom;
        
        // ===== ОПТИМИЗАЦИЯ: Проверяем нужно ли перерисовывать фон =====
        const cameraMoved = Math.abs(this.cameraX - (this.bgCameraX || 0)) > tileSize ||
                           Math.abs(this.cameraY - (this.bgCameraY || 0)) > tileSize;
        
        if (this.bgNeedsUpdate || cameraMoved || this.bgCameraX === null) {
            this.renderBackgroundToBuffer();
            this.bgCameraX = this.cameraX;
            this.bgCameraY = this.cameraY;
            this.bgNeedsUpdate = false;
        }
        
        // Рисуем буфер со смещением
        const offsetX = (this.bgCameraX - this.cameraX);
        const offsetY = (this.bgCameraY - this.cameraY);
        ctx.drawImage(this.bgCanvas, offsetX - 400, offsetY - 400);
        
        // Лёгкое затемнение для атмосферы
        ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
        ctx.fillRect(0, 0, viewWidth, viewHeight);
    }
    
    /**
     * Рендерит фон в отдельный буфер (вызывается редко)
     */
    renderBackgroundToBuffer() {
        const ctx = this.bgCtx;
        const tileSize = SPRITE_SIZE;
        const frame = (this.frame / 8) | 0;
        
        // Account for zoom - need larger buffer for zoomed out view
        const zoomedWidth = this.width / this.cameraZoom;
        const zoomedHeight = this.height / this.cameraZoom;
        
        // Buffer padding - larger to prevent black edges
        const bufferPadding = 400;
        
        // Resize buffer if needed
        if (this.bgCanvas.width < zoomedWidth + bufferPadding * 2 || this.bgCanvas.height < zoomedHeight + bufferPadding * 2) {
            this.bgCanvas.width = Math.ceil(zoomedWidth + bufferPadding * 2);
            this.bgCanvas.height = Math.ceil(zoomedHeight + bufferPadding * 2);
        }
        
        // Clear buffer with dark color
        ctx.fillStyle = '#1a1510';
        ctx.fillRect(0, 0, this.bgCanvas.width, this.bgCanvas.height);
        
        // Calculate visible tile area with extra padding
        const extraTiles = Math.ceil(bufferPadding / tileSize) + 2;
        const startTileX = ((this.cameraX / tileSize) | 0) - extraTiles;
        const startTileY = ((this.cameraY / tileSize) | 0) - extraTiles;
        const tilesX = Math.ceil(zoomedWidth / tileSize) + extraTiles * 2;
        const tilesY = Math.ceil(zoomedHeight / tileSize) + extraTiles * 2;
        
        // Рисуем базовые тайлы
        for (let ty = 0; ty < tilesY; ty++) {
            for (let tx = 0; tx < tilesX; tx++) {
                const worldTileX = startTileX + tx;
                const worldTileY = startTileY + ty;
                
                const screenX = (worldTileX * tileSize - this.cameraX) + 400;
                const screenY = (worldTileY * tileSize - this.cameraY) + 400;
                
                // Получаем тип тайла на основе биома
                const tileType = this.getBiomeAt(worldTileX, worldTileY);
                
                // Анимация только для воды (пропускаем в буфере для производительности)
                const tile = spriteManager.getTile(tileType, 0);
                
                if (tile) {
                    ctx.drawImage(tile, screenX, screenY, tileSize, tileSize);
                }
                
                // Рисуем декаль поверх (если есть)
                const decalType = this.getDecalAt(worldTileX, worldTileY, tileType);
                if (decalType) {
                    const decal = spriteManager.getTile(decalType, 0);
                    if (decal) {
                        ctx.globalAlpha = 0.8;
                        ctx.drawImage(decal, screenX, screenY, tileSize, tileSize);
                        ctx.globalAlpha = 1;
                    }
                }
            }
        }
    }

    /**
     * Декали от скиллов (ожоги/лед/трещины)
     * ОПТИМИЗИРОВАНО: без ctx.save/restore
     */
    drawGroundDecals(ctx) {
        if (this.groundDecals.length === 0) return;
        
        // Сохраняем состояние один раз
        const oldLineWidth = ctx.lineWidth;
        ctx.lineWidth = 4;
        
        let writeIdx = 0;
        for (let i = 0, len = this.groundDecals.length; i < len; i++) {
            const d = this.groundDecals[i];
            d.duration -= 0.01667; // 1/60
            if (d.duration <= 0) {
                continue;
            }
            this.groundDecals[writeIdx++] = d;
            
            const alpha = d.duration / d.maxDuration;
            const screenX = (d.x - this.cameraX) | 0;
            const screenY = (d.y - this.cameraY) | 0;
            
            // ОПТИМИЗАЦИЯ: используем предпарсенные RGB вместо replace()
            const colorAlpha = 0.15 + alpha * 0.35;
            ctx.strokeStyle = rgba(d.r, d.g, d.b, colorAlpha);
            
            ctx.beginPath();
            if (d.angle !== null && d.arc !== null) {
                ctx.arc(screenX, screenY, d.radius, d.angle - d.arc * 0.5, d.angle + d.arc * 0.5);
            } else {
                ctx.arc(screenX, screenY, d.radius, 0, TWO_PI);
            }
            ctx.stroke();
        }
        this.groundDecals.length = writeIdx;
        
        // Восстанавливаем lineWidth
        ctx.lineWidth = oldLineWidth;
    }
    
    drawVignette() {
        const ctx = this.ctx;
        const cx = this.width / 2;
        const cy = this.height / 2;
        const radius = Math.max(this.width, this.height) * 0.8;
        const gradKey = `vignette_${this.width}x${this.height}`;
        
        let gradient = this.gradientCache.get(gradKey);
        if (!gradient) {
        // Create radial gradient for vignette (более мягкая виньетка)
            gradient = ctx.createRadialGradient(cx, cy, radius * 0.5, cx, cy, radius);
        gradient.addColorStop(0, 'rgba(0,0,0,0)');
        gradient.addColorStop(0.6, 'rgba(0,0,0,0.1)');
        gradient.addColorStop(0.85, 'rgba(0,0,0,0.25)');
        gradient.addColorStop(1, 'rgba(0,0,0,0.4)');
            this.gradientCache.set(gradKey, gradient);
        }
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, this.width, this.height);
    }
    
    drawDecorations() {
        const ctx = this.ctx;
        
        // ===== СЛОЙ КРУПНЫХ ДЕКОРАЦИЙ (деревья, могилы) =====
        const decorSpacing = 180;
        const startX = ((this.cameraX / decorSpacing) | 0) * decorSpacing - decorSpacing;
        const startY = ((this.cameraY / decorSpacing) | 0) * decorSpacing - decorSpacing;
        const endX = startX + this.width / this.cameraZoom + decorSpacing * 3;
        const endY = startY + this.height / this.cameraZoom + decorSpacing * 3;
        
        for (let x = startX; x < endX; x += decorSpacing) {
            for (let y = startY; y < endY; y += decorSpacing) {
                const seed = (x * 31337 + y * 65537) % 1000;
                
                if (seed > 280) continue; // 28% клеток имеют крупные декорации
                
                const screenX = x - this.cameraX + (seed % 60) - 30;
                const screenY = y - this.cameraY + ((seed * 7) % 60) - 30;
                
                // Расширенный набор декораций
                let decorType;
                const decorSeed = seed % 100;
                if (decorSeed < 15) decorType = 'deadTree';
                else if (decorSeed < 28) decorType = 'grave';
                else if (decorSeed < 38) decorType = 'skull';
                else if (decorSeed < 50) decorType = 'rock';
                else if (decorSeed < 58) decorType = 'candle';
                else if (decorSeed < 68) decorType = 'bloodPool';
                else if (decorSeed < 78) decorType = 'pillar';
                else if (decorSeed < 88) decorType = 'bones';
                else decorType = 'tree';
                
                const sprite = spriteManager.getDecoration(decorType);
                if (sprite) {
                    const scale = 1.4 + (seed % 60) / 100;
                    ctx.globalAlpha = 0.85;
                    ctx.drawImage(sprite, 
                        screenX - SPRITE_SIZE * scale / 2, 
                        screenY - SPRITE_SIZE * scale / 2, 
                        SPRITE_SIZE * scale, 
                        SPRITE_SIZE * scale);
                    ctx.globalAlpha = 1;
                }
            }
        }
        
        // ===== СЛОЙ МЕЛКИХ ДЕТАЛЕЙ (камни, кости, трещины) =====
        const smallSpacing = 90;
        const smallStartX = ((this.cameraX / smallSpacing) | 0) * smallSpacing - smallSpacing;
        const smallStartY = ((this.cameraY / smallSpacing) | 0) * smallSpacing - smallSpacing;
        const smallEndX = smallStartX + this.width / this.cameraZoom + smallSpacing * 3;
        const smallEndY = smallStartY + this.height / this.cameraZoom + smallSpacing * 3;
        
        for (let x = smallStartX; x < smallEndX; x += smallSpacing) {
            for (let y = smallStartY; y < smallEndY; y += smallSpacing) {
                const seed = (x * 12347 + y * 98765) % 1000;
                
                if (seed > 350) continue; // 35% клеток имеют мелкие детали
                
                const screenX = x - this.cameraX + (seed % 40) - 20;
                const screenY = y - this.cameraY + ((seed * 3) % 40) - 20;
                
                // Мелкие детали
                let detailType;
                const detailSeed = seed % 100;
                if (detailSeed < 25) detailType = 'smallRock';
                else if (detailSeed < 50) detailType = 'smallBones';
                else if (detailSeed < 70) detailType = 'crack';
                else if (detailSeed < 85) detailType = 'mushroom';
                else detailType = 'cobweb';
                
                this.drawSmallDetail(ctx, screenX, screenY, detailType, seed);
            }
        }
    }
    
    /**
     * Рисует мелкие детали карты
     * ОПТИМИЗАЦИЯ: без ctx.save/restore - вручную устанавливаем alpha
     */
    drawSmallDetail(ctx, x, y, type, seed) {
        // ОПТИМИЗАЦИЯ: устанавливаем alpha напрямую, сбрасываем в конце
        ctx.globalAlpha = 0.5 + (seed % 30) / 100;
        
        switch (type) {
            case 'smallRock':
                // Маленький камень
                ctx.fillStyle = '#3a3530';
                ctx.beginPath();
                const rockSize = 4 + seed % 6;
                ctx.ellipse(x, y, rockSize, rockSize * 0.7, seed % 3, 0, TWO_PI);
                ctx.fill();
                // Блик
                ctx.fillStyle = 'rgba(255,255,255,0.1)';
                ctx.beginPath();
                ctx.ellipse(x - 1, y - 1, rockSize * 0.4, rockSize * 0.3, 0, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'smallBones':
                // Мелкие косточки
                ctx.strokeStyle = '#c8c0b0';
                ctx.lineWidth = 2;
                ctx.lineCap = 'round';
                const angle = (seed % 360) * DEG_TO_RAD;
                ctx.beginPath();
                ctx.moveTo(x - Utils.fastCos(angle) * 6, y - Utils.fastSin(angle) * 6);
                ctx.lineTo(x + Utils.fastCos(angle) * 6, y + Utils.fastSin(angle) * 6);
                ctx.stroke();
                // Второя кость крест-накрест
                if (seed % 2 === 0) {
                    ctx.beginPath();
                    ctx.moveTo(x - Utils.fastSin(angle) * 4, y + Utils.fastCos(angle) * 4);
                    ctx.lineTo(x + Utils.fastSin(angle) * 4, y - Utils.fastCos(angle) * 4);
                    ctx.stroke();
                }
                break;
                
            case 'crack':
                // Трещина в полу
                ctx.strokeStyle = 'rgba(20, 15, 10, 0.6)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x, y);
                const crackLen = 8 + seed % 12;
                const crackAngle = (seed * 17) % 360 * DEG_TO_RAD;
                ctx.lineTo(x + Utils.fastCos(crackAngle) * crackLen, y + Utils.fastSin(crackAngle) * crackLen);
                // Ответвления
                if (seed % 3 === 0) {
                    const branch = crackLen * 0.5;
                    ctx.moveTo(x + Utils.fastCos(crackAngle) * crackLen * 0.5, y + Utils.fastSin(crackAngle) * crackLen * 0.5);
                    ctx.lineTo(x + Utils.fastCos(crackAngle + 0.5) * branch, y + Utils.fastSin(crackAngle + 0.5) * branch);
                }
                ctx.stroke();
                break;
                
            case 'mushroom':
                // Светящийся гриб (ОПТИМИЗИРОВАНО: без градиента)
                const glowColor = seed % 2 === 0 ? 'rgba(100, 200, 150, 0.25)' : 'rgba(150, 100, 200, 0.25)';
                // Свечение - упрощённый круг
                ctx.fillStyle = glowColor;
                ctx.beginPath();
                ctx.arc(x, y, 10, 0, TWO_PI);
                ctx.fill();
                // Ножка
                ctx.fillStyle = '#8b8070';
                ctx.fillRect(x - 1, y, 3, 5);
                // Шляпка
                ctx.fillStyle = seed % 2 === 0 ? '#4a8060' : '#6a4080';
                ctx.beginPath();
                ctx.ellipse(x, y, 5, 3, 0, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'cobweb':
                // Паутина
                ctx.strokeStyle = 'rgba(200, 200, 200, 0.25)';
                ctx.lineWidth = 0.5;
                const webSize = 10 + seed % 8;
                // Радиальные нити
                for (let i = 0; i < 6; i++) {
                    const a = (i / 6) * TWO_PI;
                    ctx.beginPath();
                    ctx.moveTo(x, y);
                    ctx.lineTo(x + Utils.fastCos(a) * webSize, y + Utils.fastSin(a) * webSize);
                    ctx.stroke();
                }
                // Спиральная нить
                ctx.beginPath();
                for (let r = 3; r < webSize; r += 3) {
                    ctx.arc(x, y, r, 0, TWO_PI);
                }
                ctx.stroke();
                break;
        }
        
        // ОПТИМИЗАЦИЯ: сбрасываем alpha вместо restore
        ctx.globalAlpha = 1;
    }
    
    /**
     * Отрисовка интерактивных объектов
     */
    drawInteractiveObjects() {
        const ctx = this.ctx;
        
        // ОПТИМИЗАЦИЯ: for-i вместо for-of
        const interactiveLen = this.interactiveObjects.length;
        const frame = this.frame;
        for (let i = 0; i < interactiveLen; i++) {
            this.interactiveObjects[i].draw(ctx, this.cameraX, this.cameraY, frame);
        }
    }

    /**
     * Обновление и применение скриншейка
     */
    updateScreenShake(dt) {
        if (this.screenShake.t > 0) {
            this.screenShake.t -= dt;
            const s = this.screenShake.t / (this.screenShake.duration || 1);
            const mag = this.screenShake.intensity * s;
            this.screenShake.x = fastRandomRange(-mag, mag);
            this.screenShake.y = fastRandomRange(-mag, mag);
        } else {
            this.screenShake.x = 0;
            this.screenShake.y = 0;
        }
    }

    addScreenShake(intensity = 5, duration = 0.1) {
        this.screenShake.intensity = intensity;
        this.screenShake.duration = duration;
        this.screenShake.t = duration;
    }

    addHitStop(duration = 0.05) {
        this.hitStopTimer = Math.max(this.hitStopTimer, duration);
    }
    
    /**
     * ОПТИМИЗАЦИЯ: Мониторинг производительности и динамическое качество
     * Использует кольцевой буфер для FPS вместо shift()
     */
    updatePerformanceMonitor(dt) {
        // FPS уже записывается в gameLoop через кольцевой буфер
        
        // Проверяем каждые 0.5 секунд
        this.lastFpsCheck += dt;
        if (this.lastFpsCheck >= 0.5) {
            this.lastFpsCheck = 0;
            
            if (this.performanceMode === 'auto' && this.fpsHistoryCount > 0) {
                // Быстрое среднее из кольцевого буфера
                let fpsSum = 0;
                for (let i = 0; i < this.fpsHistoryCount; i++) fpsSum += this.fpsHistory[i];
                const avgFps = fpsSum / this.fpsHistoryCount;
                const enemyCount = this._cachedEnemies ? this._cachedEnemies.length : this.enemyPool.getActive().length;
                
                // Динамическое переключение качества
                if (avgFps < 25 || enemyCount > 300) {
                    this.currentQuality = 'low';
                } else if (avgFps < 40 || enemyCount > 150) {
                    this.currentQuality = 'medium';
                } else {
                    this.currentQuality = 'high';
                }
            } else {
                this.currentQuality = this.performanceMode;
            }
            
            // Применяем настройки качества
            this.applyQualitySettings();
        }
    }
    
    /**
     * Применить настройки качества графики
     */
    applyQualitySettings() {
        switch (this.currentQuality) {
            case 'low':
                this.maxParticles = 100;
                this.bloodSystem.setMaxPools(30); // FIX: уменьшено с 50 до 30
                this.maxGroundDecals = 20;
                this.shouldRenderShadows = false;
                this.shouldRenderWeather = false;
                // Глобальный флаг для weapons.js
                if (typeof RENDER_SHADOWS !== 'undefined') RENDER_SHADOWS = false;
                break;
            case 'medium':
                this.maxParticles = 300;
                this.bloodSystem.setMaxPools(80); // FIX: уменьшено с 150 до 80
                this.maxGroundDecals = 40;
                this.shouldRenderShadows = true;
                this.shouldRenderWeather = false;
                if (typeof RENDER_SHADOWS !== 'undefined') RENDER_SHADOWS = true;
                break;
            case 'high':
            default:
                this.maxParticles = 600; // FIX: уменьшено с 1000 до 600
                this.bloodSystem.setMaxPools(120); // FIX: уменьшено с 300 до 120
                this.maxGroundDecals = 80;
                this.shouldRenderShadows = true;
                this.shouldRenderWeather = true;
                if (typeof RENDER_SHADOWS !== 'undefined') RENDER_SHADOWS = true;
                break;
        }
    }

    /**
     * Комбо-счётчик и бафы
     */
    updateCombo(dt) {
        if (this.comboTimer > 0) {
            this.comboTimer -= dt;
            if (this.comboTimer <= 0) {
                this.comboCount = 0;
                this.recalculateComboBuff();
            }
        }
    }

    recalculateComboBuff() {
        const mightBonus = Math.min(0.3, this.comboCount * 0.01);
        const speedBonus = Math.min(0.15, this.comboCount * 0.005);
        this.comboBuff.might = 1 + mightBonus;
        this.comboBuff.speed = 1 + speedBonus;
    }
    
    /**
     * Обновление интерактивных объектов
     */
    updateInteractiveObjects(dt) {
        // Спавн новых объектов при движении игрока
        this.interactiveSpawnTimer -= dt;
        
        if (this.interactiveSpawnTimer <= 0 && this.interactiveObjects.length < this.maxInteractiveObjects) {
            this.interactiveSpawnTimer = 2 + fastRandom() * 3; // Каждые 2-5 секунд
            this.trySpawnInteractiveObject();
        }
        
        // Обновление существующих объектов (ОПТИМИЗАЦИЯ: for-i)
        const interactiveLen = this.interactiveObjects.length;
        for (let i = 0; i < interactiveLen; i++) {
            const obj = this.interactiveObjects[i];
            if (obj.active) {
                obj.update(dt, this);
            }
        }
        
        // Проверка столкновений снарядов с объектами (ОПТИМИЗАЦИЯ: for-i + distSq)
        if (this.weaponManager && this.weaponManager.projectilePool) {
            const projectiles = this._cachedProjectiles || this.weaponManager.projectilePool.getActive();
            const projLen = projectiles.length;
            const objLen = this.interactiveObjects.length;
            const hitDistSq = 400; // 20 * 20
            
            for (let p = 0; p < projLen; p++) {
                const proj = projectiles[p];
                if (!proj.active) continue;
                
                const px = proj.x;
                const py = proj.y;
                
                for (let o = 0; o < objLen; o++) {
                    const obj = this.interactiveObjects[o];
                    if (!obj.active || obj.type.startsWith('altar')) continue;
                    
                    const dx = px - obj.x;
                    const dy = py - obj.y;
                    if (dx * dx + dy * dy < hitDistSq) {
                        obj.takeDamage(proj.damage || 10, this);
                    }
                }
            }
        }
        
        // Удаление неактивных объектов (ОПТИМИЗАЦИЯ: in-place вместо filter)
        let writeIdx = 0;
        for (let i = 0; i < this.interactiveObjects.length; i++) {
            const obj = this.interactiveObjects[i];
            if (obj.active || (obj.destroyed && (obj.type === 'gravestone' || obj.type === 'gravestoneCross'))) {
                this.interactiveObjects[writeIdx++] = obj;
            }
        }
        this.interactiveObjects.length = writeIdx;
    }
    
    /**
     * Попытка спавна интерактивного объекта
     */
    trySpawnInteractiveObject() {
        // Спавним на расстоянии 300-600 от игрока
        const angle = fastRandom() * TWO_PI;
        const dist = 300 + fastRandom() * 300;
        const x = this.player.x + Utils.fastCos(angle) * dist;
        const y = this.player.y + Utils.fastSin(angle) * dist;
        
        // Проверяем что не слишком близко к другим объектам (ОПТИМИЗАЦИЯ: for-i + distSq)
        const minDistSq = 6400; // 80 * 80
        const objCount = this.interactiveObjects.length;
        for (let i = 0; i < objCount; i++) {
            const obj = this.interactiveObjects[i];
            const dx = obj.x - x;
            const dy = obj.y - y;
            if (dx * dx + dy * dy < minDistSq) return;
        }
        
        // Выбираем тип объекта
        const roll = fastRandom();
        let type;
        
        if (roll < 0.35) {
            type = 'barrel';
        } else if (roll < 0.55) {
            type = 'crate';
        } else if (roll < 0.70) {
            type = 'vase';
        } else if (roll < 0.80) {
            type = fastRandom() < 0.5 ? 'gravestone' : 'gravestoneCross';
        } else if (roll < 0.88) {
            type = 'altarSacrifice';
        } else if (roll < 0.95) {
            type = 'altarLuck';
        } else {
            type = 'altarDark';
        }
        
        // Проверяем что нет дублирующихся алтарей рядом (ОПТИМИЗАЦИЯ: for-i + distSq)
        if (type.startsWith('altar')) {
            const altarDistSq = 160000; // 400 * 400
            for (let i = 0; i < objCount; i++) {
                const obj = this.interactiveObjects[i];
                if (obj.type === type) {
                    const dx = obj.x - x;
                    const dy = obj.y - y;
                    if (dx * dx + dy * dy < altarDistSq) return;
                }
            }
        }
        
        const obj = new InteractiveObject();
        obj.init(x, y, type);
        this.interactiveObjects.push(obj);
    }

    /**
     * Простая смена погоды
     */
    updateWeather(dt) {
        if (this.fxMode === 'low') {
            this.weatherMode = 'none';
            return;
        }
        this.weatherTimer -= dt;
        if (this.weatherTimer <= 0) {
            // ОПТИМИЗАЦИЯ: используем константу WEATHER_MODES вместо создания массива
            this.weatherMode = WEATHER_MODES[fastRandomInt(0, 2)];
            this.weatherTimer = 25 + fastRandom() * 25;
        }
    }

    renderWeather(ctx) {
        // ВСЕГДА рендерим лёгкую погоду (дождь + облака)
        // Едва заметные эффекты для атмосферы
        
        // ОПТИМИЗАЦИЯ: ручное сохранение вместо 3x ctx.save/restore
        const prevAlpha = ctx.globalAlpha;
        const prevFillStyle = ctx.fillStyle;
        const prevStrokeStyle = ctx.strokeStyle;
        const prevLineWidth = ctx.lineWidth;
        const time = this.gameTime || 0;

        // ===== СЛОЙ 1: ЛЁГКИЕ ОБЛАКА (едва видимые) =====
        // Несколько полупрозрачных облаков, медленно плывущих
        ctx.fillStyle = 'rgba(90, 100, 120, 0.025)';
        for (let i = 0; i < 4; i++) {
            const cloudX = ((time * 8 + i * 400) % (this.width + 600)) - 300;
            const cloudY = 50 + i * 80 + Utils.fastSin(time * 0.3 + i) * 20;
            const cloudSize = 150 + i * 50;
            
            ctx.beginPath();
            ctx.ellipse(cloudX, cloudY, cloudSize, cloudSize * 0.4, 0, 0, TWO_PI);
            ctx.fill();
        }
        
        // ===== СЛОЙ 2: ЛЁГКИЙ ДОЖДЬ (едва видимый) =====
        ctx.globalAlpha = 0.08;
        ctx.strokeStyle = 'rgba(180, 200, 220, 1)';
            ctx.lineWidth = 1;
        
        const drops = this.fxMode === 'high' ? 40 : 20;
        const rainSeed = (time * 15) | 0;
        
            for (let i = 0; i < drops; i++) {
            const seed = (rainSeed + i * 7919) % 10000;
            const x = (seed % this.width);
            const yOffset = ((seed * 31) % 100) / 100;
            const y = ((time * 400 + i * 50 + yOffset * this.height) % (this.height + 40)) - 20;
            const len = 8 + (seed % 12);
            
                ctx.beginPath();
                ctx.moveTo(x, y);
            ctx.lineTo(x + 1, y + len);
                ctx.stroke();
            }
        
        // Восстанавливаем alpha для тумана
        ctx.globalAlpha = 1;
        
        // ===== СЛОЙ 3: ЛЁГКИЙ ТУМАН (всегда) =====
        // ОПТИМИЗАЦИЯ: кэшируем fog gradient
        if (this.shouldRenderWeather) {
            const fogKey = `fog_${this.height}`;
            let fogGradient = this._gradientCache.get(fogKey);
            if (!fogGradient) {
                fogGradient = ctx.createLinearGradient(0, this.height - 150, 0, this.height);
                fogGradient.addColorStop(0, 'rgba(40, 50, 70, 0)');
                fogGradient.addColorStop(1, 'rgba(40, 50, 70, 0.06)');
                this._gradientCache.set(fogKey, fogGradient);
            }
            ctx.fillStyle = fogGradient;
            ctx.fillRect(0, this.height - 150, this.width, 150);
        }
        
        // ОПТИМИЗАЦИЯ: ручное восстановление
        ctx.globalAlpha = prevAlpha;
        ctx.fillStyle = prevFillStyle;
        ctx.strokeStyle = prevStrokeStyle;
        ctx.lineWidth = prevLineWidth;
    }

    updateAmbientLightning(dt) {
        if (this.fxMode === 'low') return;
        this.lightningTimer -= dt;
        if (this.lightningTimer <= 0) {
            // Старт вспышки
            this.lightningFlash = 0.4;
            this.lightningIntensity = 0.5 + fastRandom() * 0.5;
            this.lightningTimer = 12 + fastRandom() * 12;
            this.addScreenShake(5, 0.12);
        }
        if (this.lightningFlash > 0) {
            this.lightningFlash -= dt;
        }
    }

    renderLightningFlash(ctx) {
        if (this.fxMode === 'low') return;
        if (this.lightningFlash <= 0) return;
        const alpha = Math.max(0, this.lightningFlash / 0.4) * this.lightningIntensity * 0.6;
        // ОПТИМИЗАЦИЯ: без save/restore для простого fillRect
        const prevFillStyle = ctx.fillStyle;
        ctx.fillStyle = rgba(180, 220, 255, alpha);
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.fillStyle = prevFillStyle;
    }
    
    /**
     * Кровавая вспышка при Kill Streak
     */
    renderFlashEffect(ctx) {
        if (!this.flashEffect || this.flashEffect.timer <= 0) return;
        
        this.flashEffect.timer -= 0.016;
        const alpha = this.flashEffect.timer / 0.15;
        
        // ОПТИМИЗАЦИЯ: без save/restore
        const prevAlpha = ctx.globalAlpha;
        const prevFillStyle = ctx.fillStyle;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.flashEffect.color;
        ctx.fillRect(0, 0, this.width, this.height);
        ctx.globalAlpha = prevAlpha;
        ctx.fillStyle = prevFillStyle;
        
        if (this.flashEffect.timer <= 0) {
            this.flashEffect = null;
        }
    }

    /**
     * Красный флэш по краям при низком HP (ОТКЛЮЧЕНО)
     */
    drawLowHpAlert() {
        // Отключено по запросу пользователя
        return;
    }

    /**
     * Указатели на редкий лут (сундуки, большие гемы)
     */
    renderLootArrows(ctx) {
        // ОПТИМИЗАЦИЯ: используем пул объектов вместо создания новых каждый кадр
        const player = this.player;
        if (!player) return;

        let targetCount = 0;
        const pool = this._lootTargetPool;

        const cachedChests = this._cachedChests || this.chestPool.getActive();
        for (let ci = 0; ci < cachedChests.length && targetCount < pool.length; ci++) {
            const chest = cachedChests[ci];
            if (chest.active) {
                const t = pool[targetCount++];
                t.x = chest.x;
                t.y = chest.y;
                t.type = 'chest';
            }
        }
        const cachedGems = this._cachedGems;
        for (let gi = 0; gi < cachedGems.length && targetCount < pool.length; gi++) {
            const gem = cachedGems[gi];
            if (gem.active && gem.value >= 20) {
                const t = pool[targetCount++];
                t.x = gem.x;
                t.y = gem.y;
                t.type = 'gem';
            }
        }

        if (targetCount === 0) return;

        // ОПТИМИЗАЦИЯ: distanceSq + for-i
        let best = null;
        let bestDistSq = Infinity;
        for (let ti = 0; ti < targetCount; ti++) {
            const t = pool[ti];
            const distSq = Utils.distanceSq(player.x, player.y, t.x, t.y);
            if (distSq < bestDistSq) {
                bestDistSq = distSq;
                best = t;
            }
        }
        if (!best) return;

        // Account for camera zoom
        const px = (player.x - this.cameraX) * this.cameraZoom;
        const py = (player.y - this.cameraY) * this.cameraZoom;
        const dx = best.x - player.x;
        const dy = best.y - player.y;
        const distSq = dx * dx + dy * dy;
        const invLen = Utils.fastInvSqrt(Math.max(1, distSq));
        const nx = dx * invLen;
        const ny = dy * invLen;
        const arrowX = px + nx * 50 * this.cameraZoom;
        const arrowY = py + ny * 50 * this.cameraZoom;

        // ОПТИМИЗАЦИЯ: setTransform вместо save/translate/rotate/scale/restore
        const angle = Utils.fastAtan2(dy, dx);
        const cosA = Utils.fastCos(angle) * this.cameraZoom;
        const sinA = Utils.fastSin(angle) * this.cameraZoom;
        const savedTransform = ctx.getTransform();
        ctx.setTransform(cosA, sinA, -sinA, cosA, arrowX, arrowY);
        
        ctx.fillStyle = best.type === 'chest' ? '#ffd966' : '#88c6ff';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-8, 8);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, -8);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.setTransform(savedTransform);
    }
    
    drawBackground() {
        // Legacy - now using drawTiledBackground
        this.drawTiledBackground();
    }
    
    pause() {
        if (this.state === 'playing') {
            this.state = 'paused';
            this.emit('pause');
        }
    }
    
    resume() {
        if (this.state === 'paused') {
            this.state = 'playing';
            this.lastTime = performance.now();
            this.emit('resume');
        }
    }
    
    quit() {
        this.isRunning = false;
        this.state = 'menu';
        this.emit('quit');
    }
    
    /**
     * Полное уничтожение игры и освобождение ресурсов
     * Вызывать при создании нового экземпляра Game
     */
    destroy() {
        console.log('[Game] Destroying instance...');
        
        // Останавливаем игровой цикл
        this.isRunning = false;
        
        // Отменяем animation frame если сохранён ID
        if (this._animationFrameId) {
            cancelAnimationFrame(this._animationFrameId);
            this._animationFrameId = null;
        }
        
        // Очищаем глобальный менеджер таймеров если есть
        if (typeof globalTimers !== 'undefined') {
            globalTimers.clearAll();
        }
        
        // Очищаем event listeners
        if (this._eventListeners) {
            this._eventListeners.removeAll();
        }
        
        // Очищаем пулы объектов (releaseAll возвращает объекты в пул)
        if (this.enemyPool) this.enemyPool.releaseAll();
        if (this.xpPool) this.xpPool.releaseAll();
        if (this.goldPool) this.goldPool.releaseAll();
        if (this.particlePool) this.particlePool.releaseAll();
        if (this.weaponManager && this.weaponManager.projectilePool) {
            this.weaponManager.projectilePool.releaseAll();
        }
        
        // Очищаем систему крови
        // FIX #3: Используем метод clear() вместо прямого доступа
        if (this.bloodSystem) {
            this.bloodSystem.clear();
        }
        
        // Очищаем кэши
        if (this.gradientCache) this.gradientCache.clear();
        
        // Убираем ссылку из window
        if (window.game === this) {
            window.game = null;
        }
        
        console.log('[Game] Instance destroyed');
        this.emit('destroyed');
    }
    
    setInput(x, y) {
        this.input.x = x;
        this.input.y = y;
    }
    
    getWeapons() {
        return this.weaponManager.weapons;
    }
    
    getPassiveItems() {
        return this.weaponManager.passiveItems;
    }

    /**
     * Определяет тип света по типу оружия
     * ОПТИМИЗАЦИЯ: использует lookup table вместо includes()
     */
    getWeaponLightType(weaponId) {
        if (!weaponId) return 'magic';
        return WEAPON_LIGHT_TYPES[weaponId] || 'magic';
    }
    
    // ========================================
    // СИСТЕМА СЛУЧАЙНЫХ СОБЫТИЙ НА КАРТЕ
    // ========================================
    
    /**
     * Обновление событий на карте
     */
    updateMapEvents(dt) {
        // Спавн новых событий
        this.eventSpawnTimer -= dt;
        if (this.eventSpawnTimer <= 0) {
            this.spawnRandomEvent();
            this.eventSpawnTimer = 45 + fastRandom() * 30; // 45-75 сек между событиями
        }
        
        // Обновляем активные события (ОПТИМИЗАЦИЯ: swap-and-pop)
        let eventWriteIdx = 0;
        for (let i = 0; i < this.mapEvents.length; i++) {
            const event = this.mapEvents[i];
            event.lifetime -= dt;
            event.pulseTimer = (event.pulseTimer || 0) + dt;
            
            // Проверка взаимодействия с игроком (distanceSq)
            const dx = this.player.x - event.x;
            const dy = this.player.y - event.y;
            const distSq = dx * dx + dy * dy;
            const radiusSq = event.interactRadius * event.interactRadius;
            
            if (distSq < radiusSq && !event.activated) {
                this.activateEvent(event);
            }
            
            // Сохраняем если живо
            if (event.lifetime > 0 && !event.activated) {
                this.mapEvents[eventWriteIdx++] = event;
            }
        }
        this.mapEvents.length = eventWriteIdx;
        
        // Обновляем активные бафы (ОПТИМИЗАЦИЯ: swap-and-pop)
        let buffWriteIdx = 0;
        const prevLen = this.activeBuffs.length;
        for (let i = 0; i < prevLen; i++) {
            const buff = this.activeBuffs[i];
            buff.duration -= dt;
            if (buff.duration > 0) {
                this.activeBuffs[buffWriteIdx++] = buff;
            }
        }
        if (buffWriteIdx !== prevLen) {
            this.activeBuffs.length = buffWriteIdx;
            this._buffsDirty = true; // Баф удалён - пересчитать
        }
    }
    
    /**
     * Спавн случайного события
     */
    spawnRandomEvent() {
        // Не спавним события в демо-режиме
        if (this.demoMode) return;
        
        const eventTypes = [
            { type: 'shrine_might', name: 'Алтарь Силы', icon: '⚔️', color: '#ff6644', buff: { might: 0.5 }, duration: 30 },
            { type: 'shrine_speed', name: 'Алтарь Скорости', icon: '💨', color: '#44aaff', buff: { speed: 0.5 }, duration: 30 },
            { type: 'shrine_armor', name: 'Алтарь Защиты', icon: '🛡️', color: '#88ff88', buff: { armor: 3 }, duration: 30 },
            { type: 'shrine_luck', name: 'Алтарь Удачи', icon: '🍀', color: '#ffdd44', buff: { luck: 0.5 }, duration: 45 },
            { type: 'healing_pool', name: 'Источник Жизни', icon: '💚', color: '#44ff88', heal: 0.5 },
            { type: 'gold_pile', name: 'Куча Золота', icon: '💰', color: '#ffcc00', gold: 100 },
            { type: 'trap_spike', name: 'Шипы', icon: '⚠️', color: '#aa4444', damage: 20, reward: { xp: 50, gold: 30 } },
            { type: 'mystery_box', name: 'Загадочный Ящик', icon: '❓', color: '#aa44ff', mystery: true }
        ];
        
        const eventData = eventTypes[(fastRandom() * eventTypes.length) | 0];
        
        // Спавним около игрока, но не слишком близко
        const angle = fastRandom() * TWO_PI;
        const distance = 400 + fastRandom() * 300;
        
        const event = {
            ...eventData,
            x: this.player.x + Utils.fastCos(angle) * distance,
            y: this.player.y + Utils.fastSin(angle) * distance,
            lifetime: 60, // 60 секунд до исчезновения
            interactRadius: 80, // Increased from 50 for easier pickup
            activated: false,
            pulseTimer: 0
        };
        
        this.mapEvents.push(event);
        
        // Добавляем динамический свет
        if (this.lighting) {
            event.light = this.lighting.addDynamicLight(event.x, event.y, 'magic', event);
        }
    }
    
    /**
     * Активация события
     */
    activateEvent(event) {
        event.activated = true;
        this.stats.totalEvents++; // Для достижения
        
        // Эффект активации
        for (let i = 0; i < 12; i++) {
            const particle = this.particlePool.get();
            if (particle) {
                const angle = (i / 12) * TWO_PI;
                particle.init(
                    event.x, event.y,
                    event.color,
                    8,
                    Utils.fastCos(angle) * 100,
                    Utils.fastSin(angle) * 100 - 50,
                    0.6
                );
            }
        }
        
        // Применяем эффект
        switch (event.type) {
            case 'shrine_might':
            case 'shrine_speed':
            case 'shrine_armor':
            case 'shrine_luck':
                this.activeBuffs.push({
                    type: event.type,
                    buff: event.buff,
                    duration: event.duration,
                    name: event.name,
                    icon: event.icon
                });
                this._buffsDirty = true; // Новый баф - пересчитать
                this.showEventNotification(event.name, `+${Object.keys(event.buff)[0] || 'buff'} for ${event.duration}s`, event.type);
                break;
                
            case 'healing_pool':
                const healAmount = (this.player.maxHp * event.heal | 0);
                this.player.heal(healAmount);
                this.showEventNotification(event.name, `+${healAmount} HP`, 'heal');
                break;
                
            case 'gold_pile':
                this.goldEarned += event.gold;
                this.showEventNotification(event.name, `+${event.gold} gold`, 'goldRain');
                break;
                
            case 'trap_spike':
                this.player.takeDamage(event.damage);
                this.addScreenShake(10, 0.2);
                this.player.addXp(event.reward.xp);
                this.goldEarned += event.reward.gold;
                this.showEventNotification('TRAP!', `${event.reward.xp} XP, ${event.reward.gold} gold`, 'trap');
                break;
                
            case 'mystery_box':
                this.activateMysteryBox(event);
                break;
        }
        
        // Удаляем свет
        if (event.light && this.lighting) {
            this.lighting.removeDynamicLight(event.light);
        }
    }
    
    /**
     * Загадочный ящик — случайный эффект
     */
    activateMysteryBox(event) {
        const outcomes = [
            { type: 'jackpot', weight: 10 },
            { type: 'heal_full', weight: 15 },
            { type: 'mega_buff', weight: 20 },
            { type: 'gold_rain', weight: 25 },
            { type: 'nothing', weight: 15 },
            { type: 'trap', weight: 15 }
        ];
        
        let totalWeight = 0;
        for (let i = 0, len = outcomes.length; i < len; i++) totalWeight += outcomes[i].weight;
        let rand = fastRandom() * totalWeight;
        let outcome = outcomes[0];
        
        for (let i = 0, len = outcomes.length; i < len; i++) {
            const o = outcomes[i];
            rand -= o.weight;
            if (rand <= 0) {
                outcome = o;
                break;
            }
        }
        
        switch (outcome.type) {
            case 'jackpot':
                this.goldEarned += 500;
                this.player.addXp(200);
                this.showEventNotification('JACKPOT!', '+500 gold, +200 XP', 'jackpot');
                break;
            case 'heal_full':
                this.player.hp = this.player.maxHp;
                this.showEventNotification('FULL HEAL!', 'HP restored', 'heal');
                break;
            case 'mega_buff':
                this.activeBuffs.push({ buff: { might: 1, speed: 0.5, armor: 2 }, duration: 20, name: 'Mega Buff', iconType: 'star' });
                this._buffsDirty = true;
                this.showEventNotification('MEGA BUFF!', 'All stats +++ for 20s', 'star');
                break;
            case 'gold_rain':
                for (let i = 0; i < 30; i++) {
                    this.spawnGold(
                        event.x + (fastRandom() - 0.5) * 100,
                        event.y + (fastRandom() - 0.5) * 100,
                        3
                    );
                }
                this.showEventNotification('GOLD RAIN!', 'Coins everywhere!', 'goldRain');
                break;
            case 'nothing':
                this.showEventNotification('Empty...', 'Nothing found', 'empty');
                break;
            case 'trap':
                this.player.takeDamage(30);
                this.addScreenShake(15, 0.3);
                this.showEventNotification('TRAP!', '-30 HP', 'trap');
                break;
        }
    }
    
    /**
     * Показать уведомление о событии
     * @param {string} title - Заголовок (без эмодзи)
     * @param {string} subtitle - Подзаголовок
     * @param {string} iconType - Тип иконки для спрайта
     */
    showEventNotification(title, subtitle, iconType = 'star') {
        this.eventNotification = { title, subtitle, timer: 2.5, iconType };
    }
    
    /**
     * Получить общий баф от активных эффектов
     * ОПТИМИЗИРОВАНО: кэширование с dirty-флагом
     */
    getTotalBuff() {
        if (this._buffsDirty) {
            const total = this._cachedTotalBuff;
            // Сбрасываем значения
            total.might = 0;
            total.speed = 0;
            total.armor = 0;
            total.luck = 0;
            total.cooldown = 0;
            
            const buffs = this.activeBuffs;
            for (let i = 0, len = buffs.length; i < len; i++) {
                const buff = buffs[i];
            for (const key in buff.buff) {
                if (total[key] !== undefined) {
                    total[key] += buff.buff[key];
                }
            }
            }
            this._buffsDirty = false;
        }
        
        return this._cachedTotalBuff;
    }
    
    // ========================================
    // СИСТЕМА ДОСТИЖЕНИЙ
    // ========================================
    
    /**
     * Загрузка достижений из localStorage
     */
    loadAchievements() {
        try {
            const saved = localStorage.getItem('vs_achievements');
            return saved ? JSON.parse(saved) : {};
        } catch (e) {
            return {};
        }
    }
    
    /**
     * Сохранение достижений
     */
    saveAchievements() {
        try {
            localStorage.setItem('vs_achievements', JSON.stringify(this.achievements));
        } catch (e) {
            console.warn('Could not save achievements');
        }
    }
    
    /**
     * Проверка достижений
     */
    checkAchievements() {
        if (!GAME_DATA.achievements) return;
        
        for (const id in GAME_DATA.achievements) {
            if (this.achievements[id]) continue; // Уже получено
            
            const ach = GAME_DATA.achievements[id];
            let completed = false;
            
            switch (ach.condition.type) {
                case 'kills':
                    completed = this.kills >= ach.condition.value;
                    break;
                case 'time':
                    completed = this.gameTime >= ach.condition.value;
                    break;
                case 'level':
                    completed = this.player?.level >= ach.condition.value;
                    break;
                case 'bosses':
                    completed = (this.waveSystem?.bossesKilled || 0) >= ach.condition.value;
                    break;
                case 'gold':
                    completed = this.goldEarned >= ach.condition.value;
                    break;
                case 'weapons':
                    completed = (this.weaponManager?.weapons?.length || 0) >= ach.condition.value;
                    break;
                case 'evolutions':
                    completed = this.stats.totalEvolutions >= ach.condition.value;
                    break;
                case 'waves':
                    completed = (this.waveSystem?.currentWave || 0) >= ach.condition.value;
                    break;
                case 'combo':
                    completed = this.stats.maxCombo >= ach.condition.value;
                    break;
                case 'events':
                    completed = this.stats.totalEvents >= ach.condition.value;
                    break;
                case 'nodamage':
                    completed = this.stats.noDamageTime >= ach.condition.value;
                    break;
            }
            
            if (completed) {
                this.unlockAchievement(id, ach);
            }
        }
    }
    
    /**
     * Разблокировка достижения
     */
    unlockAchievement(id, ach) {
        this.achievements[id] = {
            unlockedAt: Date.now(),
            id: id
        };
        this.saveAchievements();
        
        // Награда
        if (ach.reward) {
            if (ach.reward.gold) {
                // FIX: Добавляем золото и в текущую игру, и в статистику
                this.goldEarned += ach.reward.gold;
                this.stats.totalGold += ach.reward.gold;
                // Сохраняем в постоянное золото
                // FIX #21, #22, #67: try-catch с логированием + защита от недоступного localStorage
                try {
                    const savedGold = parseInt(localStorage.getItem('vs_gold') || '0', 10);
                    localStorage.setItem('vs_gold', String(savedGold + ach.reward.gold));
                } catch (e) {
                    console.warn('[Game] localStorage unavailable:', e.message);
                }
            }
            
            if (ach.reward.unlock) {
                // Разблокируем персонажа
                // FIX #21, #22: JSON.parse с try-catch и логированием
                try {
                    const raw = localStorage.getItem('vs_unlocks') || '{}';
                    const unlocks = JSON.parse(raw);
                    unlocks[ach.reward.unlock] = true;
                    localStorage.setItem('vs_unlocks', JSON.stringify(unlocks));
                } catch (e) {
                    console.warn('[Game] Failed to save unlock:', e.message);
                }
            }
        }
        
        // Добавляем в очередь показа
        this.achievementQueue.push(ach);
    }
    
    /**
     * Обновление отображения достижений
     */
    updateAchievementDisplay(dt) {
        // Проверяем достижения каждую секунду
        if ((this.gameTime | 0) !== (this.gameTime - dt | 0)) {
            this.checkAchievements();
        }
        
        // Показываем достижения из очереди
        if (!this.currentAchievementDisplay && this.achievementQueue.length > 0) {
            this.currentAchievementDisplay = {
                achievement: this.achievementQueue.shift(),
                timer: 3.0, // 3 секунды показа
                slideIn: 0
            };
        }
        
        if (this.currentAchievementDisplay) {
            this.currentAchievementDisplay.timer -= dt;
            this.currentAchievementDisplay.slideIn = Math.min(1, this.currentAchievementDisplay.slideIn + dt * 4);
            
            if (this.currentAchievementDisplay.timer <= 0) {
                this.currentAchievementDisplay = null;
            }
        }
        
        // Обновляем статистику noDamage
        this.stats.noDamageTime = this.gameTime - this.stats.lastDamageTime;
        
        // Обновляем maxCombo
        if (this.comboCount > this.stats.maxCombo) {
            this.stats.maxCombo = this.comboCount;
        }
    }
    
    // ========================================
    // СИСТЕМА АРТЕФАКТОВ
    // ========================================
    
    /**
     * Добавить артефакт
     */
    addArtifact(artifactId) {
        const artifactData = GAME_DATA.artifacts[artifactId];
        if (!artifactData) return;
        
        // Проверяем наличие без .find
        const arts = this.artifacts;
        for (let i = 0, len = arts.length; i < len; i++) {
            if (arts[i].id === artifactId) return;
        }
        
        const artifact = { ...artifactData };
        this.artifacts.push(artifact);
        
        // Применяем эффекты артефакта
        this.applyArtifactEffect(artifact);
        
        // Показываем уведомление
        this.showEventNotification(artifact.name, artifact.description, 'star');
    }
    
    /**
     * Применить эффект артефакта
     */
    applyArtifactEffect(artifact) {
        const effect = artifact.effect;
        
        switch (effect.type) {
            case 'sacrifice':
                this.player.maxHp = (this.player.maxHp * effect.hpMult | 0);
                this.player.hp = Math.min(this.player.hp, this.player.maxHp);
                break;
            case 'dragon':
                this.player.maxHp = (this.player.maxHp * effect.hpMult | 0);
                this.player.hp = this.player.maxHp;
                break;
            case 'greed':
                this.player.speed *= effect.speedMult;
                break;
            case 'chaos':
            case 'lightning':
                this.artifactTimers[artifact.id] = effect.interval;
                break;
            // FIX GM23: phoenixFeather revive effect
            case 'revive':
                artifact.usesRemaining = effect.uses || 1;
                break;
            // FIX GM24: lifesteal effect
            case 'lifesteal':
                this.player.lifesteal = (this.player.lifesteal || 0) + effect.amount;
                break;
            // FIX: slow effect
            case 'slow':
                this._artifactSlowAmount = effect.slowAmount || 0;
                break;
            // FIX: dodge effect
            case 'dodge':
                this.player.dodgeChance = (this.player.dodgeChance || 0) + effect.chance;
                break;
            // FIX: magnet effect
            case 'magnet':
                this.player.magnet *= effect.magnetMult || 1;
                break;
            // FIX: wisdom (xp mult)
            case 'wisdom':
                this.player.growth *= effect.xpMult || 1;
                break;
            // FIX GM26: berserkerRage - track kills
            case 'rage':
                artifact.killBonus = 0;
                artifact.maxBonus = effect.maxBonus || 0.5;
                artifact.damagePerKill = effect.damagePerKill || 0.005;
                break;
        }
    }
    
    /**
     * Обновление артефактов
     */
    updateArtifacts(dt) {
        const arts = this.artifacts;
        for (let i = 0, len = arts.length; i < len; i++) {
            const artifact = arts[i];
            const effect = artifact.effect;
            
            if (this.artifactTimers[artifact.id] !== undefined) {
                this.artifactTimers[artifact.id] -= dt;
                
                if (this.artifactTimers[artifact.id] <= 0) {
                    this.triggerArtifactEffect(artifact);
                    this.artifactTimers[artifact.id] = effect.interval;
                }
            }
        }
    }
    
    /**
     * Триггер эффекта артефакта
     */
    triggerArtifactEffect(artifact) {
        const effect = artifact.effect;
        
        switch (effect.type) {
            case 'chaos':
                // Случайный эффект (ОПТИМИЗИРОВАНО: константа CHAOS_EFFECTS)
                const randomEffect = CHAOS_EFFECTS[(fastRandom() * CHAOS_EFFECTS.length) | 0];
                
                switch (randomEffect) {
                    case 'heal':
                        this.player.heal((this.player.maxHp * 0.2 | 0));
                        this.showEventNotification('Chaos!', '+20% HP', 'chaos');
                        break;
                    case 'damage':
                        this.activeBuffs.push({ buff: { might: 0.5 }, duration: 10, name: 'Chaos', iconType: 'chaos' });
                        this._buffsDirty = true;
                        this.showEventNotification('Chaos!', '+50% damage for 10s', 'chaos');
                        break;
                    case 'speed':
                        this.activeBuffs.push({ buff: { speed: 0.5 }, duration: 10, name: 'Chaos', iconType: 'chaos' });
                        this._buffsDirty = true;
                        this.showEventNotification('Chaos!', '+50% speed for 10s', 'chaos');
                        break;
                    case 'invincible':
                        this.player.setInvincible(3);
                        this.showEventNotification('Chaos!', 'Invincible 3s', 'chaos');
                        break;
                    case 'gold':
                        this.goldEarned += 50;
                        this.showEventNotification('Chaos!', '+50 gold', 'chaos');
                        break;
                }
                break;
                
            case 'lightning':
                // Удар молнии по случайному врагу
                const enemies = this._cachedEnemies;
                if (enemies.length > 0) {
                    const target = enemies[(fastRandom() * enemies.length) | 0];
                    target.takeDamage(effect.damage);
                    
                    // Визуальный эффект молнии
                    if (this.lighting) {
                        this.lighting.addFlash(target.x, target.y, 'lightning', 0.3, 1.5, 1.5);
                    }
                }
                break;
        }
    }
    
    /**
     * Проверить есть ли артефакт
     */
    hasArtifact(artifactId) {
        const arts = this.artifacts;
        for (let i = 0, len = arts.length; i < len; i++) {
            if (arts[i].id === artifactId) return true;
        }
        return false;
    }
    
    /**
     * Получить бонусы от артефактов
     * ОПТИМИЗИРОВАНО: кэшируем объект bonuses
     */
    getArtifactBonuses() {
        // ОПТИМИЗАЦИЯ: переиспользуем объект
        if (!this._artifactBonuses) {
            this._artifactBonuses = {
                damageMult: 1, lifesteal: 0, dodgeChance: 0,
                goldMult: 1, xpMult: 1, magnetMult: 1
            };
        }
        const bonuses = this._artifactBonuses;
        // Reset values
        bonuses.damageMult = 1;
        bonuses.lifesteal = 0;
        bonuses.dodgeChance = 0;
        bonuses.goldMult = 1;
        bonuses.xpMult = 1;
        bonuses.magnetMult = 1;
        
        const arts = this.artifacts;
        for (let i = 0, len = arts.length; i < len; i++) {
            const artifact = arts[i];
            const effect = artifact.effect;
            
            switch (effect.type) {
                case 'sacrifice':
                    bonuses.damageMult *= effect.damageMult;
                    break;
                case 'lifesteal':
                    bonuses.lifesteal += effect.amount;
                    break;
                case 'dodge':
                    bonuses.dodgeChance += effect.chance;
                    break;
                case 'greed':
                    bonuses.goldMult *= effect.goldMult;
                    break;
                case 'wisdom':
                    bonuses.xpMult *= effect.xpMult;
                    break;
                case 'magnet':
                    bonuses.magnetMult *= effect.magnetMult;
                    break;
                case 'rage':
                    bonuses.damageMult *= (1 + Math.min(this.rageStacks * effect.damagePerKill, effect.maxBonus));
                    break;
                case 'dragon':
                    // Бонус к огненному урону применяется отдельно
                    break;
            }
        }
        
        return bonuses;
    }
    
    // ========================================
    // СИСТЕМА СИНЕРГИЙ
    // ========================================
    
    /**
     * Проверить и активировать синергии
     * ОПТИМИЗИРОВАНО: переиспользуем Set
     */
    checkSynergies() {
        if (!GAME_DATA.synergies) return;
        
        // ОПТИМИЗАЦИЯ: переиспользуем Set вместо создания нового
        const playerWeaponSet = this._playerWeaponSet || (this._playerWeaponSet = new Set());
        playerWeaponSet.clear();
        const weapons = this.weaponManager.weapons;
        for (let i = 0, len = weapons.length; i < len; i++) {
            playerWeaponSet.add(weapons[i].id);
        }
        
        for (const id in GAME_DATA.synergies) {
            const synergy = GAME_DATA.synergies[id];
            
            // ОПТИМИЗАЦИЯ: for-i вместо .every()
            let hasAll = true;
            const synWeapons = synergy.weapons;
            for (let i = 0, len = synWeapons.length; i < len; i++) {
                if (!playerWeaponSet.has(synWeapons[i])) {
                    hasAll = false;
                    break;
                }
            }
            
            // ОПТИМИЗАЦИЯ: for-i вместо .some()
            let alreadyActive = false;
            const activeSyn = this.activeSynergies;
            for (let i = 0, len = activeSyn.length; i < len; i++) {
                if (activeSyn[i].id === id) {
                    alreadyActive = true;
                    break;
                }
            }
            
            if (hasAll && !alreadyActive) {
                this.activateSynergy(synergy);
            }
        }
    }
    
    /**
     * Активировать синергию
     */
    activateSynergy(synergy) {
        this.activeSynergies.push(synergy);
        
        // Применяем бонусы синергии к оружиям
        const wmWeapons = this.weaponManager.weapons;
        const synWeapons = synergy.weapons;
        const synLen = synWeapons.length;
        for (let si = 0; si < synLen; si++) {
            const weaponId = synWeapons[si];
            let weapon = null;
            for (let wi = 0, wlen = wmWeapons.length; wi < wlen; wi++) {
                if (wmWeapons[wi].id === weaponId) {
                    weapon = wmWeapons[wi];
                    break;
                }
            }
            if (weapon && synergy.bonus) {
                if (synergy.bonus.might) weapon.might = (weapon.might || 1) + synergy.bonus.might;
                if (synergy.bonus.area) weapon.area = (weapon.area || 1) + synergy.bonus.area;
                if (synergy.bonus.amount) weapon.amount = (weapon.amount || 1) + synergy.bonus.amount;
                if (synergy.bonus.cooldown) weapon.cooldown *= (1 + synergy.bonus.cooldown);
                if (synergy.bonus.lifesteal) weapon.lifesteal = (weapon.lifesteal || 0) + synergy.bonus.lifesteal;
            }
        }
        
        // Автоэволюция
        if (synergy.bonus.autoEvolve) {
            // Эволюционируем в указанное оружие
            const evolvedData = GAME_DATA.evolvedWeapons[synergy.bonus.autoEvolve];
            if (evolvedData) {
                console.log('🦋 Auto-evolving into:', synergy.bonus.autoEvolve);
                
                // Удаляем оба исходных оружия и добавляем эволюцию (swap-and-pop)
                const removalSet = new Set(synergy.weapons);
                for (let i = this.weaponManager.weapons.length - 1; i >= 0; i--) {
                    if (removalSet.has(this.weaponManager.weapons[i].id)) {
                        const last = this.weaponManager.weapons.length - 1;
                        const tmp = this.weaponManager.weapons[i];
                        this.weaponManager.weapons[i] = this.weaponManager.weapons[last];
                        this.weaponManager.weapons[last] = tmp;
                        this.weaponManager.weapons.pop();
                    }
                }
                
                // ИСПРАВЛЕНО: Передаём true для isEvolved (vandalier в evolvedWeapons!)
                this.weaponManager.addWeapon(synergy.bonus.autoEvolve, true);
            }
        }
        
        this.showEventNotification('SYNERGY!', synergy.name, 'synergy');
    }
    
    /**
     * Попытка выпадения артефакта
     */
    tryDropArtifact(x, y, isBoss = false) {
        if (!GAME_DATA.artifacts) return;
        
        // Боссы имеют больший шанс
        const dropMult = isBoss ? 5 : 1;
        
        for (const id in GAME_DATA.artifacts) {
            const artifact = GAME_DATA.artifacts[id];
            
            // Пропускаем если уже есть
            if (this.hasArtifact(id)) continue;
            
            // Проверяем шанс
            if (fastRandom() < artifact.dropChance * dropMult) {
                this.addArtifact(id);
                
                // Спавним визуальный эффект
                for (let i = 0; i < 20; i++) {
                    const particle = this.particlePool.get();
                    if (particle) {
                        const angle = (i / 20) * TWO_PI;
                        particle.init(x, y, '#ffd700', 6,
                            Utils.fastCos(angle) * 80,
                            Utils.fastSin(angle) * 80 - 30,
                            0.8
                        );
                    }
                }
                
                // Вспышка
                if (this.lighting) {
                    this.lighting.addFlash(x, y, 'holy', 0.5, 2, 2);
                }
                
                return; // Только один артефакт за раз
            }
        }
    }
    
    /**
     * Получить бонусы от синергий
     */
    getSynergyBonuses() {
        const bonuses = { might: 0, area: 0, cooldown: 0, amount: 0 };
        
        const syns = this.activeSynergies;
        for (let i = 0, len = syns.length; i < len; i++) {
            const synergy = syns[i];
            if (synergy.bonus) {
                if (synergy.bonus.might) bonuses.might += synergy.bonus.might;
                if (synergy.bonus.area) bonuses.area += synergy.bonus.area;
                if (synergy.bonus.cooldown) bonuses.cooldown += synergy.bonus.cooldown;
                if (synergy.bonus.amount) bonuses.amount += synergy.bonus.amount;
            }
        }
        
        return bonuses;
    }
    
    /**
     * Рендер артефактов в UI
     * ОПТИМИЗИРОВАНО: ручное сохранение + setTransform вместо save/restore
     */
    renderArtifactsUI(ctx) {
        if (this.artifacts.length === 0) return;
        
        // ОПТИМИЗАЦИЯ: ручное сохранение
        const prevFont = ctx.font;
        const prevTextAlign = ctx.textAlign;
        const prevTextBaseline = ctx.textBaseline;
        
        // FIX VIS32: Используем более подходящий шрифт для иконок
        ctx.font = '20px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        // Кэшируем цвета редкости (вынесено из цикла)
        const rarityColors = {
            legendary: '#ffd700',
            epic: '#a855f7',
            rare: '#3b82f6'
        };
        
        // Рисуем артефакты справа сверху
        for (let i = 0; i < this.artifacts.length; i++) {
            const artifact = this.artifacts[i];
            const x = this.width - 30;
            const y = 120 + i * 35;
            
            // Фон
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.beginPath();
            ctx.arc(x, y, 16, 0, TWO_PI);
            ctx.fill();
            
            // Рамка по редкости
            ctx.strokeStyle = rarityColors[artifact.rarity] || '#888';
            ctx.lineWidth = 2;
            ctx.stroke();
            
            // Иконка - используем пиксельный спрайт если есть
            if (typeof ARTIFACT_SPRITES !== 'undefined' && ARTIFACT_SPRITES[artifact.id]) {
                // ОПТИМИЗАЦИЯ: setTransform вместо save/translate/scale/restore
                const prevTransform = ctx.getTransform();
                ctx.translate(x - 14, y - 14);
                ctx.scale(0.875, 0.875);
                ARTIFACT_SPRITES[artifact.id].draw(ctx);
                ctx.setTransform(prevTransform);
            } else {
                // FIX VIS34: Центрируем иконку в круге
                ctx.fillStyle = '#fff';
                ctx.fillText(artifact.icon, x, y);
            }
        }
        
        // ОПТИМИЗАЦИЯ: ручное восстановление
        ctx.font = prevFont;
        ctx.textAlign = prevTextAlign;
        ctx.textBaseline = prevTextBaseline;
    }
    
    /**
     * Рендер синергий в UI (отключено - мешает игровому процессу)
     */
    renderSynergiesUI(ctx) {
        // Синергии работают, но надпись не показываем
        return;
    }
    
    /**
     * Рендер достижения
     * ОПТИМИЗИРОВАНО: ручное сохранение вместо ctx.save/restore
     */
    renderAchievementDisplay(ctx) {
        if (!this.currentAchievementDisplay) return;
        
        const display = this.currentAchievementDisplay;
        const ach = display.achievement;
        const slideIn = display.slideIn;
        
        // ОПТИМИЗАЦИЯ: ручное сохранение
        const prevFont = ctx.font;
        const prevTextAlign = ctx.textAlign;
        const prevFillStyle = ctx.fillStyle;
        const prevStrokeStyle = ctx.strokeStyle;
        const prevLineWidth = ctx.lineWidth;
        
        // Позиция (справа, с анимацией въезда)
        const boxWidth = 280;
        const boxHeight = 70;
        const x = this.width - boxWidth - 20 + (1 - slideIn) * (boxWidth + 40);
        const y = 150;
        
        // Фон
        ctx.fillStyle = 'rgba(20, 20, 30, 0.9)';
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2;
        
        // Скруглённый прямоугольник
        const r = 10;
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + boxWidth - r, y);
        ctx.quadraticCurveTo(x + boxWidth, y, x + boxWidth, y + r);
        ctx.lineTo(x + boxWidth, y + boxHeight - r);
        ctx.quadraticCurveTo(x + boxWidth, y + boxHeight, x + boxWidth - r, y + boxHeight);
        ctx.lineTo(x + r, y + boxHeight);
        ctx.quadraticCurveTo(x, y + boxHeight, x, y + boxHeight - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // Иконка
        ctx.font = '32px serif';
        ctx.textAlign = 'left';
        ctx.fillText(ach.icon, x + 15, y + 45);
        
        // Заголовок - FIX VIS33: добавлен fallback шрифт
        ctx.font = 'bold 14px Cinzel, Georgia, serif';
        ctx.fillStyle = '#ffd700';
        ctx.fillText('🏆 ACHIEVEMENT!', x + 60, y + 22);
        
        // Название
        ctx.font = 'bold 16px Cinzel, Georgia, serif';
        ctx.fillStyle = '#fff';
        ctx.fillText(ach.name, x + 60, y + 42);
        
        // Описание
        ctx.font = '12px Cinzel, Georgia, serif';
        ctx.fillStyle = '#aaa';
        ctx.fillText(ach.description, x + 60, y + 60);
        
        // ОПТИМИЗАЦИЯ: ручное восстановление
        ctx.font = prevFont;
        ctx.textAlign = prevTextAlign;
        ctx.fillStyle = prevFillStyle;
        ctx.strokeStyle = prevStrokeStyle;
        ctx.lineWidth = prevLineWidth;
    }
    
    /**
     * Рендер событий на карте
     */
    renderMapEvents(ctx) {
        const events = this.mapEvents;
        if (events.length === 0) return;
        
        // ОПТИМИЗАЦИЯ: сохраняем состояние один раз для всего цикла
        const prevFillStyle = ctx.fillStyle;
        const prevStrokeStyle = ctx.strokeStyle;
        const prevLineWidth = ctx.lineWidth;
        const prevFont = ctx.font;
        const prevTextAlign = ctx.textAlign;
        const prevTextBaseline = ctx.textBaseline;
        
        for (let ei = 0, elen = events.length; ei < elen; ei++) {
            const event = events[ei];
            // Account for camera zoom since this is called after ctx.restore()
            const screenX = (event.x - this.cameraX) * this.cameraZoom;
            const screenY = (event.y - this.cameraY) * this.cameraZoom;
            
            // Пропускаем если за экраном
            if (screenX < -100 || screenX > this.width + 100 || 
                screenY < -100 || screenY > this.height + 100) continue;
            
            // Пульсирующий эффект
            const pulse = 1 + Utils.fastSin(event.pulseTimer * 3) * 0.15;
            const glowRadius = 40 * pulse * this.cameraZoom;
            
            // Свечение
            const gradKey = `mapEvent_${event.color}_${glowRadius | 0}`;
            const gradient = Utils.getRadialGradient(
                ctx,
                gradKey,
                screenX,
                screenY,
                0,
                glowRadius,
                [
                    [0, event.color + 'aa'],
                    [0.5, event.color + '44'],
                    [1, event.color + '00']
                ]
            );
            
            ctx.beginPath();
            ctx.arc(screenX, screenY, glowRadius, 0, TWO_PI);
            ctx.fillStyle = gradient;
            ctx.fill();
            
            // Иконка - используем пиксельный спрайт если есть
            const iconSize = 32 * this.cameraZoom;
            if (typeof EVENT_SPRITES !== 'undefined' && EVENT_SPRITES[event.type]) {
                const savedTransform = ctx.getTransform();
                ctx.translate(screenX - iconSize / 2 * pulse, screenY - iconSize / 2 * pulse);
                ctx.scale(pulse * this.cameraZoom, pulse * this.cameraZoom);
                EVENT_SPRITES[event.type].draw(ctx, 32);
                ctx.setTransform(savedTransform);
            } else {
                // Фоллбек на эмодзи
                ctx.font = `${24 * pulse * this.cameraZoom}px serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(event.icon, screenX, screenY);
            }
            
            // Индикатор времени
            const timeRatio = event.lifetime / 60;
            ctx.beginPath();
            ctx.arc(screenX, screenY, 30 * this.cameraZoom, -HALF_PI, -HALF_PI + TWO_PI * timeRatio);
            ctx.strokeStyle = event.color;
            ctx.lineWidth = 2;
            ctx.stroke();
        }
        
        // Восстанавливаем
        ctx.fillStyle = prevFillStyle;
        ctx.strokeStyle = prevStrokeStyle;
        ctx.lineWidth = prevLineWidth;
        ctx.font = prevFont;
        ctx.textAlign = prevTextAlign;
        ctx.textBaseline = prevTextBaseline;
        
        // Compact event notification below wave number (no frame, small text)
        // ОПТИМИЗАЦИЯ: ручное сохранение вместо ctx.save/restore
        if (this.eventNotification && this.eventNotification.timer > 0 && !this.demoMode) {
            const notif = this.eventNotification;
            const alpha = Math.min(1, notif.timer / 0.5);
            const cx = this.width / 2;
            const cy = 145; // Below wave number (wave is at 120)
            
            const prevAlpha = ctx.globalAlpha;
            const prevTextAlign = ctx.textAlign;
            const prevFont = ctx.font;
            const prevFillStyle = ctx.fillStyle;
            const prevStrokeStyle = ctx.strokeStyle;
            const prevLineWidth = ctx.lineWidth;
            
            ctx.globalAlpha = alpha;
            ctx.textAlign = 'center';
            
            // Small icon next to text
            const icon = spriteManager.getNotificationIcon(notif.iconType || 'star');
            const textWidth = ctx.measureText(notif.title).width || 100;
            
            // Draw small icon
            if (icon) {
                ctx.drawImage(icon, cx - textWidth / 2 - 24, cy - 10, 20, 20);
            }
            
            // Compact title text
            ctx.font = 'bold 14px Cinzel';
            ctx.fillStyle = '#ffcc00';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.strokeText(notif.title, cx + 4, cy + 4);
            ctx.fillText(notif.title, cx + 4, cy + 4);
            
            // Subtitle (even smaller, below)
            if (notif.subtitle) {
                ctx.font = '11px Cinzel';
                ctx.fillStyle = '#aaa';
                ctx.fillText(notif.subtitle, cx, cy + 18);
            }
            
            ctx.globalAlpha = prevAlpha;
            ctx.textAlign = prevTextAlign;
            ctx.font = prevFont;
            ctx.fillStyle = prevFillStyle;
            ctx.strokeStyle = prevStrokeStyle;
            ctx.lineWidth = prevLineWidth;
        }
        
        // Render active buffs (top right, horizontal row below pause button)
        // ОПТИМИЗАЦИЯ: ручное сохранение вместо ctx.save/restore
        if (this.activeBuffs.length > 0) {
            const prevFillStyle = ctx.fillStyle;
            const prevStrokeStyle = ctx.strokeStyle;
            const prevLineWidth = ctx.lineWidth;
            const prevFont = ctx.font;
            const prevTextAlign = ctx.textAlign;
            
            // Position buffs in a horizontal row at top right
            const iconSize = 36;
            const spacing = 44;
            const startX = this.width - 85; // Start from right
            const startY = 90; // Below pause button
            
            for (let i = 0; i < this.activeBuffs.length; i++) {
                const buff = this.activeBuffs[i];
                const x = startX - i * spacing; // Horizontal, right to left
                const y = startY;
                
                // Background box
                ctx.fillStyle = 'rgba(10, 10, 20, 0.9)';
                ctx.strokeStyle = '#ffcc00';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.roundRect(x - iconSize/2, y - iconSize/2, iconSize, iconSize + 16, 6);
                ctx.fill();
                ctx.stroke();
                
                // Icon (sprite)
                const iconType = buff.iconType || buff.type || 'star';
                const icon = spriteManager.getNotificationIcon(iconType);
                if (icon) {
                    ctx.drawImage(icon, x - 14, y - 14, 28, 28);
                }
                
                // Timer inside box at bottom
                ctx.font = 'bold 11px Arial';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#ffcc00';
                ctx.fillText(Math.ceil(buff.duration) + 's', x, y + iconSize/2 + 6);
            }
            
            ctx.fillStyle = prevFillStyle;
            ctx.strokeStyle = prevStrokeStyle;
            ctx.lineWidth = prevLineWidth;
            ctx.font = prevFont;
            ctx.textAlign = prevTextAlign;
        }
    }
}

// ===== ИНТЕРАКТИВНЫЕ ОБЪЕКТЫ =====
class InteractiveObject {
    constructor() {
        this.reset();
    }
    
    reset() {
        this.x = 0;
        this.y = 0;
        this.type = 'barrel'; // barrel, crate, vase, altarSacrifice, altarLuck, altarDark, gravestone, gravestoneCross
        this.hp = 1;
        this.maxHp = 1;
        this.active = false;
        this.destroyed = false;
        this.cooldown = 0; // Для алтарей
        this.interacted = false;
    }
    
    init(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.active = true;
        this.destroyed = false;
        this.interacted = false;
        this.cooldown = 0;
        
        // Разное HP для разных объектов
        switch (type) {
            case 'barrel': this.hp = this.maxHp = 30; break;
            case 'crate': this.hp = this.maxHp = 50; break;
            case 'vase': this.hp = this.maxHp = 15; break;
            case 'gravestone': this.hp = this.maxHp = 80; break;
            case 'gravestoneCross': this.hp = this.maxHp = 100; break;
            default: this.hp = this.maxHp = 999; // Алтари неразрушаемы
        }
    }
    
    update(dt, game) {
        if (!this.active) return;
        
        if (this.cooldown > 0) {
            this.cooldown -= dt;
        }
        
        // Проверка коллизии с игроком (для алтарей) (ОПТИМИЗАЦИЯ: distSq)
        if (this.type.startsWith('altar') && !this.interacted && this.cooldown <= 0) {
            const dx = this.x - game.player.x;
            const dy = this.y - game.player.y;
            if (dx * dx + dy * dy < 1600) { // 40 * 40
                this.interact(game);
            }
        }
    }
    
    takeDamage(amount, game) {
        if (!this.active || this.type.startsWith('altar')) return false;
        
        this.hp -= amount;
        
        // Частицы при ударе
        for (let i = 0; i < 3; i++) {
            const p = game.particlePool.get();
            if (!p) continue; // FIX: pool exhausted
            const color = this.type === 'vase' ? '#6a4a38' : '#4a3018';
            p.init(
                this.x + fastRandomRange(-10, 10),
                this.y + fastRandomRange(-10, 10),
                color, 3, 0, 0.3
            );
            p.vx = fastRandomRange(-50, 50);
            p.vy = fastRandomRange(-80, -20);
        }
        
        if (this.hp <= 0) {
            this.destroy(game);
            return true;
        }
        return false;
    }
    
    destroy(game) {
        this.destroyed = true;
        this.active = false;
        
        // Эффект разрушения
        for (let i = 0; i < 8; i++) {
            const p = game.particlePool.get();
            if (!p) continue; // FIX: pool exhausted
            const angle = (i / 8) * TWO_PI;
            const color = this.type === 'vase' ? '#6a4a38' : '#4a3018';
            p.init(this.x, this.y, color, 4 + fastRandom() * 3, 0, 0.5);
            p.vx = Utils.fastCos(angle) * (80 + fastRandom() * 60);
            p.vy = Utils.fastSin(angle) * (80 + fastRandom() * 60) - 50;
        }
        
        // Дроп в зависимости от типа
        this.spawnLoot(game);
        
        // Специальные эффекты
        if (this.type === 'gravestone' || this.type === 'gravestoneCross') {
            this.spawnSkeletons(game);
        }
        
        game.addScreenShake(3, 0.1);
    }
    
    spawnLoot(game) {
        const roll = fastRandom();
        
        switch (this.type) {
            case 'barrel':
                // 60% золото, 20% еда, 20% ничего
                if (roll < 0.6) {
                    const coin = game.goldPool.get();
                    coin.init(this.x, this.y, 5 + (fastRandom() * 10 | 0));
                }
                break;
                
            case 'crate':
                // 50% золото (больше), 30% много XP, 20% еда
                if (roll < 0.5) {
                    for (let i = 0; i < 3; i++) {
                        const coin = game.goldPool.get();
                        coin.init(
                            this.x + fastRandomRange(-15, 15),
                            this.y + fastRandomRange(-15, 15),
                            8 + (fastRandom() * 12 | 0)
                        );
                    }
                } else if (roll < 0.8) {
                    for (let i = 0; i < 5; i++) {
                        const gem = game.xpPool.get();
                        gem.init(
                            this.x + fastRandomRange(-20, 20),
                            this.y + fastRandomRange(-20, 20),
                            5 + (fastRandom() * 10 | 0)
                        );
                    }
                }
                break;
                
            case 'vase':
                // 70% XP, 30% золото
                if (roll < 0.7) {
                    const gem = game.xpPool.get();
                    gem.init(this.x, this.y, 3 + (fastRandom() * 5 | 0));
                } else {
                    const coin = game.goldPool.get();
                    coin.init(this.x, this.y, 3 + (fastRandom() * 5 | 0));
                }
                break;
                
            case 'gravestone':
            case 'gravestoneCross':
                // Много XP за надгробия
                for (let i = 0; i < 8; i++) {
                    const gem = game.xpPool.get();
                    gem.init(
                        this.x + fastRandomRange(-25, 25),
                        this.y + fastRandomRange(-25, 25),
                        8 + (fastRandom() * 12 | 0)
                    );
                }
                break;
        }
    }
    
    spawnSkeletons(game) {
        // Спавн 2-4 скелетов из надгробия
        const count = 2 + (fastRandom() * 3 | 0);
        const skeletonData = GAME_DATA.enemies.skeleton;
        if (!skeletonData) return; // FIX: missing enemy data check
        
        for (let i = 0; i < count; i++) {
            const enemy = game.enemyPool.get();
            if (!enemy) continue; // FIX: pool exhausted check
            const angle = (i / count) * TWO_PI;
            const dist = 30 + fastRandom() * 20;
            
            // FIX: Correct enemy.init() signature (data, x, y, diffMult)
            enemy.init(
                skeletonData,
                this.x + Utils.fastCos(angle) * dist,
                this.y + Utils.fastSin(angle) * dist,
                game.difficultyMultiplier || 1
            );
            
            // Эффект появления
            for (let j = 0; j < 5; j++) {
                const p = game.particlePool.get();
                if (!p) continue; // FIX: pool exhausted
                p.init(
                    enemy.x + fastRandomRange(-10, 10),
                    enemy.y,
                    '#4a4540',
                    3 + fastRandom() * 2,
                    0, 0.4
                );
                p.vy = -50 - fastRandom() * 30;
            }
        }
        
        // Уведомление
        game.showEventNotification && game.showEventNotification('UNDEAD RISEN!', `${count} skeletons appeared`, 'undead');
    }
    
    interact(game) {
        if (this.interacted || this.cooldown > 0) return;
        
        switch (this.type) {
            case 'altarSacrifice':
                // Жертвует 20% HP за +30% урона на 30 сек
                const hpCost = (game.player.hp * 0.2 | 0);
                if (game.player.hp > hpCost + 10) {
                    game.player.hp -= hpCost;
                    game.player.addBuff && game.player.addBuff('sacrifice', 30, { might: 1.3, icon: '🩸' });
                    this.interacted = true;
                    this.cooldown = 60; // 60 сек кулдаун
                    
                    // Эффект
                    for (let i = 0; i < 12; i++) {
                        const p = game.particlePool.get();
                        if (!p) continue; // FIX: pool exhausted
                        p.init(this.x, this.y - 10, '#aa2020', 4, 0, 0.6);
                        p.vy = -60 - fastRandom() * 40;
                        p.vx = fastRandomRange(-30, 30);
                    }
                    game.showEventNotification && game.showEventNotification('SACRIFICE', `-${hpCost} HP, +30% Damage`, 'trap');
                }
                break;
                
            case 'altarLuck':
                // Тратит 50 золота за случайную награду
                if (game.goldEarned >= 50) {
                    game.goldEarned -= 50;
                    this.interacted = true;
                    this.cooldown = 45;
                    
                    const reward = fastRandom();
                    if (reward < 0.3) {
                        // Много XP
                        for (let i = 0; i < 10; i++) {
                            const gem = game.xpPool.get();
                            gem.init(
                                this.x + fastRandomRange(-30, 30),
                                this.y + fastRandomRange(-30, 30),
                                15 + (fastRandom() * 10 | 0)
                            );
                        }
                        game.showEventNotification && game.showEventNotification('LUCKY!', 'XP shower!', 'star');
                    } else if (reward < 0.6) {
                        // Золото x3
                        for (let i = 0; i < 6; i++) {
                            const coin = game.goldPool.get();
                            coin.init(
                                this.x + fastRandomRange(-25, 25),
                                this.y + fastRandomRange(-25, 25),
                                25 + (fastRandom() * 25 | 0)
                            );
                        }
                        game.showEventNotification && game.showEventNotification('JACKPOT!', 'Gold x3!', 'jackpot');
                    } else if (reward < 0.85) {
                        // Бафф скорости
                        game.player.addBuff && game.player.addBuff('luck_speed', 45, { moveSpeed: 1.25, iconType: 'star' });
                        game.showEventNotification && game.showEventNotification('SWIFT!', '+25% Speed', 'star');
                    } else {
                        // Ничего
                        game.showEventNotification && game.showEventNotification('Unlucky...', 'Nothing happened', 'empty');
                    }
                    
                    // Эффект
                    for (let i = 0; i < 8; i++) {
                        const p = game.particlePool.get();
                        if (!p) continue; // FIX: pool exhausted
                        p.init(this.x, this.y - 10, '#ffd700', 3, 0, 0.5);
                        p.vy = -50 - fastRandom() * 30;
                        p.vx = fastRandomRange(-40, 40);
                    }
                }
                break;
                
            case 'altarDark':
                // Риск/награда - 50% шанс на +50% урона, 50% на -30% HP
                this.interacted = true;
                this.cooldown = 90;
                
                if (fastRandom() < 0.5) {
                    // Награда
                    game.player.addBuff && game.player.addBuff('dark_power', 60, { might: 1.5, iconType: 'darkBlessing' });
                    game.showEventNotification && game.showEventNotification('DARK BLESSING', '+50% Damage for 60s', 'darkBlessing');
                } else {
                    // Проклятие
                    const dmg = (game.player.maxHp * 0.3 | 0);
                    game.player.hp = Math.max(1, game.player.hp - dmg);
                    game.showEventNotification && game.showEventNotification('👁️ CURSED!', `-${dmg} HP`);
                }
                
                // Эффект
                for (let i = 0; i < 15; i++) {
                    const p = game.particlePool.get();
                    if (!p) continue; // FIX: pool exhausted
                    p.init(this.x, this.y, '#ff00ff', 4, 0, 0.7);
                    const angle = fastRandom() * TWO_PI;
                    p.vx = Utils.fastCos(angle) * (40 + fastRandom() * 40);
                    p.vy = Utils.fastSin(angle) * (40 + fastRandom() * 40);
                }
                game.addScreenShake(5, 0.2);
                break;
        }
    }
    
    draw(ctx, cameraX, cameraY, frame = 0) {
        if (!this.active && !this.destroyed) return;
        
        const screenX = this.x - cameraX;
        const screenY = this.y - cameraY;
        
        // Frustum culling
        if (screenX < -50 || screenX > ctx.canvas.width + 50 ||
            screenY < -50 || screenY > ctx.canvas.height + 50) return;
        
        // ОПТИМИЗАЦИЯ: без ctx.save/restore
        
        // Для разрушенных надгробий рисуем обломки
        if (this.destroyed && (this.type === 'gravestone' || this.type === 'gravestoneCross')) {
            const sprite = this.getCachedSprite(true);
            if (sprite) {
                ctx.drawImage(sprite, screenX - 16, screenY - 16, 32, 32);
            }
            return;
        }
        
        if (!this.active) return;
        
        // Рисуем объект
        const sprite = this.getCachedSprite(false);
        if (sprite) {
            ctx.drawImage(sprite, screenX - 16, screenY - 16, 32, 32);
        }
        
        // Полоска HP для разрушаемых объектов
        if (!this.type.startsWith('altar') && this.hp < this.maxHp) {
            const hpPercent = this.hp / this.maxHp;
            ctx.fillStyle = '#333';
            ctx.fillRect(screenX - 12, screenY - 22, 24, 4);
            ctx.fillStyle = hpPercent > 0.5 ? '#4a4' : hpPercent > 0.25 ? '#aa4' : '#a44';
            ctx.fillRect(screenX - 12, screenY - 22, 24 * hpPercent, 4);
        }
        
        // Glow indicator for ready altars (auto-activate on touch)
        if (this.type.startsWith('altar') && this.cooldown <= 0 && !this.interacted) {
            // ОПТИМИЗАЦИЯ: ручное сохранение globalAlpha
            const savedAlpha = ctx.globalAlpha;
            ctx.globalAlpha = 0.3 + Utils.fastSin(frame * 0.3) * 0.2;
            ctx.fillStyle = this.type === 'altarSacrifice' ? '#ff4444' : 
                           this.type === 'altarLuck' ? '#44ff44' : '#ff44ff';
            ctx.beginPath();
            ctx.arc(screenX, screenY, 25, 0, TWO_PI);
            ctx.fill();
            ctx.globalAlpha = savedAlpha;
        }
    }
    
    getCachedSprite(destroyed = false) {
        const key = `interactive_${this.type}_${destroyed ? 1 : 0}_${(this.hp / this.maxHp * 2 | 0)}`;
        
        if (!InteractiveObject.spriteCache) {
            InteractiveObject.spriteCache = new Map();
        }
        
        if (!InteractiveObject.spriteCache.has(key)) {
            const canvas = document.createElement('canvas');
            canvas.width = 32;
            canvas.height = 32;
            const ctx = canvas.getContext('2d');
            
            // Используем INTERACTIVE_SPRITES если доступен
            if (typeof INTERACTIVE_SPRITES !== 'undefined' && INTERACTIVE_SPRITES[this.type]) {
                const hpRatio = this.hp / this.maxHp;
                const isActive = this.cooldown <= 0 && !this.interacted;
                INTERACTIVE_SPRITES[this.type].draw(ctx, 32, destroyed ? true : (this.type.startsWith('altar') ? isActive : hpRatio));
            } else {
                // Фоллбек
                ctx.fillStyle = this.type.startsWith('altar') ? '#4040a0' : '#5a3820';
                ctx.fillRect(8, 8, 16, 16);
            }
            
            InteractiveObject.spriteCache.set(key, canvas);
        }
        
        return InteractiveObject.spriteCache.get(key);
    }
}
