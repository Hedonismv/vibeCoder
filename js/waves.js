/**
 * ============================================================================
 * WAVE AND BOSS SYSTEM - СИСТЕМА ВОЛН И БОССОВ
 * ============================================================================
 * 
 * Этот модуль управляет прогрессией сложности игры:
 * 
 * ВОЛНЫ ВРАГОВ:
 * - Каждая волна длится ~20 секунд
 * - Со временем увеличиваются: HP (+15%), урон (+10%), количество (+35%)
 * - Разные композиции врагов для ранней/средней/поздней игры
 * 
 * ТИПЫ ВОЛН:
 * - Early (1-5): bat, skeleton, zombie, rat, slime
 * - Mid (6-10): + ghost, wolf, spider
 * - Late (11-15): + witch, cultist
 * - Endgame (16+): + demon, lich, vampire
 * 
 * БОССЫ:
 * - Mini-boss каждые 5 волн (уникальный босс)
 * - Mega-boss каждые 10 волн
 * - Специальные атаки и фазы
 * - Уникальная механика для каждого босса
 * 
 * ЭЛИТНЫЕ ВРАГИ:
 * - Аффиксы: burning (огонь), frost (замедление), storm (молнии)
 * - Шанс появления растёт с волнами
 * - Увеличенные характеристики и награды
 * 
 * SPAWNMANAGER:
 * - Контролирует появление врагов
 * - Ограничение активных врагов на экране
 * - Умный спавн вне поля зрения камеры
 * 
 * @fileoverview Система волн, боссов и спавна врагов
 * @author Magic Baser Team
 */

// ===== WAVE AND BOSS SYSTEM =====
// Enemy wave and boss system
// Controls difficulty progression and boss spawning

/**
 * Wave configuration
 */
const WAVE_CONFIG = {
    // Time between waves (seconds)
    waveInterval: 20,              // Short breaks
    
    // Difficulty multipliers per wave
    hpMultiplierPerWave: 1.15,     // +15% enemy HP per wave
    speedMultiplierPerWave: 1.01,  // +1% speed per wave (было 1.04)
    countMultiplierPerWave: 1.35,  // +35% enemy count per wave!
    damageMultiplierPerWave: 1.10, // +10% enemy damage per wave
    knockbackResistPerWave: 0.01,  // +1% сопротивление отталкиванию per wave
    
    // Boss intervals
    miniBossInterval: 5,  // Mini-boss every 5 waves (unique boss!)
    bossInterval: 10,     // Mega-boss every 10 waves
    
    // Maximum waves (0 = infinite)
    maxWaves: 0,
    
    // Base enemy count per wave (×3)
    baseEnemyCount: 60,
    
    // Additional enemies per wave (×3)
    extraEnemiesPerWave: 15,
    
    // Max enemies on screen at once (increased)
    maxActiveEnemies: 400,
    
    // Base spawn interval (×3 faster = /3)
    baseSpawnInterval: 0.15  // Was ~0.5, now 0.15
};

/**
 * Wave definitions
 * Each wave has its own enemy composition
 */
const WAVE_DEFINITIONS = {
    // Early game (waves 1-5)
    early: {
        enemies: [
            { type: 'bat', weight: 30, minWave: 1 },
            { type: 'skeleton', weight: 30, minWave: 1 },
            { type: 'zombie', weight: 20, minWave: 1 },
            { type: 'rat', weight: 15, minWave: 1 },
            { type: 'slime', weight: 5, minWave: 2 }
        ],
        elite_chance: 0.05
    },
    
    // Mid game (waves 6-10)
    mid: {
        enemies: [
            { type: 'skeleton', weight: 20, minWave: 1 },
            { type: 'zombie', weight: 20, minWave: 1 },
            { type: 'ghost', weight: 15, minWave: 6 },
            { type: 'wolf', weight: 15, minWave: 6 },
            { type: 'mummy', weight: 10, minWave: 8 },
            { type: 'spider', weight: 10, minWave: 6 },
            { type: 'cultist', weight: 10, minWave: 7 }
        ],
        elite_chance: 0.1
    },
    
    // Late game (waves 11-15)
    late: {
        enemies: [
            { type: 'skeleton', weight: 15, minWave: 1 },
            { type: 'ghost', weight: 15, minWave: 1 },
            { type: 'wolf', weight: 15, minWave: 1 },
            { type: 'witch', weight: 12, minWave: 11 },
            { type: 'mummy', weight: 12, minWave: 11 },
            { type: 'demon', weight: 10, minWave: 13 },
            { type: 'golem', weight: 8, minWave: 12 },
            { type: 'wraith', weight: 8, minWave: 11 },
            { type: 'hellhound', weight: 5, minWave: 14 }
        ],
        elite_chance: 0.15
    },
    
    // Endgame (waves 16+)
    endgame: {
        enemies: [
            { type: 'ghost', weight: 10, minWave: 1 },
            { type: 'wolf', weight: 10, minWave: 1 },
            { type: 'witch', weight: 12, minWave: 1 },
            { type: 'mummy', weight: 12, minWave: 1 },
            { type: 'demon', weight: 15, minWave: 16 },
            { type: 'golem', weight: 10, minWave: 16 },
            { type: 'wraith', weight: 10, minWave: 16 },
            { type: 'hellhound', weight: 8, minWave: 16 },
            { type: 'lich', weight: 5, minWave: 18 },
            { type: 'vampireLord', weight: 5, minWave: 20 },
            { type: 'deathKnight', weight: 3, minWave: 22 }
        ],
        elite_chance: 0.25
    }
};

/**
 * Boss definitions - 10 UNIQUE BOSSES
 * Every 5th wave = unique boss!
 */
const BOSS_DEFINITIONS = {
    // 10 unique bosses for waves 5, 10, 15, 20, 25, 30, 35, 40, 45, 50
    uniqueBosses: [
        // WAVE 5 - Spider Queen
        {
            id: 'spider_queen',
            name: 'Spider Queen',
            wave: 5,
            spriteType: 'spiderQueen',
            baseHp: 800,
            baseDamage: 12,
            speed: 70,
            size: 55,
            color: '#5a1a5a',
            abilities: ['web_trap', 'summon_spiders', 'poison_spray'],
            loot: { gold: 80, xp: 200 }
        },
        // WAVE 10 - Skeleton King
        {
            id: 'skeleton_king',
            name: 'Skeleton King',
            wave: 10,
            spriteType: 'skeletonKing',
            baseHp: 1500,
            baseDamage: 20,
            speed: 55,
            size: 65,
            color: '#d4c896',
            abilities: ['bone_throw', 'summon_skeletons', 'bone_storm', 'raise_dead'],
            loot: { gold: 150, xp: 400, chest: true }
        },
        // WAVE 15 - Vampire Lord
        {
            id: 'vampire_lord',
            name: 'Count Dracula',
            wave: 15,
            spriteType: 'vampireLord',
            baseHp: 2200,
            baseDamage: 28,
            speed: 85,
            size: 60,
            color: '#8b0000',
            abilities: ['blood_drain', 'bat_swarm', 'teleport', 'charm'],
            loot: { gold: 250, xp: 600, chest: true }
        },
        // WAVE 20 - Necromancer
        {
            id: 'necromancer',
            name: 'Arch-Necromancer',
            wave: 20,
            spriteType: 'necromancer',
            baseHp: 3000,
            baseDamage: 35,
            speed: 45,
            size: 55,
            color: '#2d1b4e',
            abilities: ['death_bolt', 'summon_all', 'corpse_explosion', 'dark_ritual'],
            loot: { gold: 350, xp: 800, chest: true, evolution: true }
        },
        // WAVE 25 - Demon Destroyer
        {
            id: 'doom_demon',
            name: 'Demon Destroyer',
            wave: 25,
            spriteType: 'doomDemon',
            baseHp: 4000,
            baseDamage: 45,
            speed: 60,
            size: 80,
            color: '#ff2200',
            abilities: ['fire_breath', 'ground_slam', 'meteor_rain', 'enrage'],
            loot: { gold: 500, xp: 1000, chest: true }
        },
        // WAVE 30 - Death
        {
            id: 'death',
            name: 'Death',
            wave: 30,
            spriteType: 'death',
            baseHp: 5500,
            baseDamage: 55,
            speed: 70,
            size: 70,
            color: '#1a1a2e',
            abilities: ['scythe_swing', 'death_wave', 'soul_harvest', 'time_stop'],
            loot: { gold: 700, xp: 1500, chest: true, evolution: true }
        },
        // WAVE 35 - Ice Titan
        {
            id: 'frost_titan',
            name: 'Ice Titan',
            wave: 35,
            spriteType: 'frostTitan',
            baseHp: 7000,
            baseDamage: 60,
            speed: 40,
            size: 100,
            color: '#87ceeb',
            abilities: ['frost_breath', 'ice_spikes', 'blizzard', 'freeze_time'],
            loot: { gold: 900, xp: 2000, chest: true }
        },
        // WAVE 40 - Lord of Hell
        {
            id: 'hell_lord',
            name: 'Lord of Hell',
            wave: 40,
            spriteType: 'hellLord',
            baseHp: 9000,
            baseDamage: 70,
            speed: 55,
            size: 90,
            color: '#8b0000',
            abilities: ['hellfire', 'summon_demons', 'inferno', 'dark_portal'],
            loot: { gold: 1200, xp: 2500, chest: true, evolution: true }
        },
        // WAVE 45 - Ancient Lich
        {
            id: 'ancient_lich',
            name: 'Ancient Lich',
            wave: 45,
            spriteType: 'ancientLich',
            baseHp: 12000,
            baseDamage: 80,
            speed: 35,
            size: 75,
            color: '#4b0082',
            abilities: ['arcane_barrage', 'summon_all', 'time_stop', 'mega_death', 'phylactery'],
            loot: { gold: 1500, xp: 3000, chest: true }
        },
        // WAVE 50 - Director Mortis (Final Boss)
        {
            id: 'director_mortis',
            name: 'Director Mortis',
            wave: 50,
            spriteType: 'directorMortis',
            baseHp: 20000,
            baseDamage: 100,
            speed: 50,
            size: 120,
            color: '#ff0000',
            abilities: ['laser_eyes', 'summon_all', 'time_stop', 'mega_death', 'reality_tear', 'ultimate_doom'],
            loot: { gold: 3000, xp: 5000, chest: true, evolution: true, victory: true }
        }
    ],
    
    // Mini-bosses for random appearances between boss waves
    miniBosses: [
        {
            id: 'giant_bat',
            name: 'Giant Bat',
            spriteType: 'giantBat',
            baseHp: 400,
            baseDamage: 12,
            speed: 90,
            size: 40,
            color: '#4a3728',
            abilities: ['summon_bats', 'sonic_scream']
        },
        {
            id: 'phantom',
            name: 'Phantom Guard',
            spriteType: 'phantom',
            baseHp: 350,
            baseDamage: 18,
            speed: 100,
            size: 45,
            color: '#6eb5ff',
            abilities: ['teleport', 'fear', 'phase_through']
        },
        {
            id: 'golem_boss',
            name: 'Stone Golem',
            spriteType: 'golemBoss',
            baseHp: 600,
            baseDamage: 25,
            speed: 35,
            size: 60,
            color: '#5a5a5a',
            abilities: ['ground_slam', 'rock_throw', 'armor_up']
        },
        {
            id: 'witch_coven',
            name: 'Coven Leader',
            spriteType: 'witchCoven',
            baseHp: 300,
            baseDamage: 22,
            speed: 50,
            size: 45,
            color: '#9932cc',
            abilities: ['curse', 'summon_witches', 'hex_bolt']
        }
    ]
};

/**
 * Класс системы волн
 * @class WaveSystem
 */
class WaveSystem {
    /**
     * @param {Game} game - ссылка на игру
     */
    constructor(game) {
        this.game = game;
        
        // Wave state
        this.currentWave = 0;
        this.waveTimer = 0;
        this.waveActive = false;
        this.waveEnemiesRemaining = 0;
        this.waveEnemiesSpawned = 0;
        this.waveEnemiesTotal = 0;
        
        // Босс
        this.bossActive = false;
        this.currentBoss = null;
        
        // Statistics
        this.totalKills = 0;
        this.bossesKilled = 0;
        
        // Спавн
        this.spawnTimer = 0;
        this.spawnInterval = 0.5; // Interval between enemy spawns in wave
        
        // Notifications
        this.notification = null;
        this.notificationTimer = 0;
        
        // ===== ОПТИМИЗАЦИЯ: Таймеры вместо setTimeout =====
        this.scheduledActions = [];  // {time, callback}
        this.gameTime = 0;
        
        // ===== ОПТИМИЗАЦИЯ: Кэш градиентов для beam телеграфов =====
        this._beamGradientCache = new Map();
    }
    
    /**
     * Планирует действие через delayMs миллисекунд (без setTimeout)
     */
    scheduleAction(delayMs, callback) {
        this.scheduledActions.push({
            time: this.gameTime + delayMs / 1000,
            callback
        });
    }
    
    /**
     * Обновляет и выполняет запланированные действия
     */
    updateScheduledActions(dt) {
        this.gameTime += dt;
        // Выполняем действия, чьё время пришло
        for (let i = this.scheduledActions.length - 1; i >= 0; i--) {
            if (this.gameTime >= this.scheduledActions[i].time) {
                const action = this.scheduledActions[i];
                // Swap-and-pop удаление
                this.scheduledActions[i] = this.scheduledActions[this.scheduledActions.length - 1];
                this.scheduledActions.pop();
                action.callback();
            }
        }
    }
    
    /**
     * Reset wave system
     */
    reset() {
        this.currentWave = 0;
        this.waveTimer = WAVE_CONFIG.waveInterval * 0.5; // First wave in 15 sec
        this.waveActive = false;
        this.waveEnemiesRemaining = 0;
        this.bossActive = false;
        this.currentBoss = null;
        this.totalKills = 0;
        this.bossesKilled = 0;
        // FIX BUG5: Инициализация waveStartTime
        this.waveStartTime = 0;
        // FIX POT12: Инициализация telegraphs и bossProjectiles
        this.telegraphs = [];
        this.bossProjectiles = [];
    }
    
    /**
     * Update wave system
     * @param {number} dt - delta time
     */
    update(dt) {
        // Выполняем запланированные действия
        this.updateScheduledActions(dt);
        
        // Обновляем таймер уведомления
        if (this.notificationTimer > 0) {
            this.notificationTimer -= dt;
            if (this.notificationTimer <= 0) {
                this.notification = null;
            }
        }
        
        // Если волна активна - спавним врагов
        if (this.waveActive && this.waveEnemiesSpawned < this.waveEnemiesTotal) {
            this.spawnTimer -= dt;
            if (this.spawnTimer <= 0) {
                this.spawnWaveEnemy();
                this.spawnTimer = this.spawnInterval;
            }
        }
        
        // Проверяем завершение волны
        if (this.waveActive) {
            // ОПТИМИЗАЦИЯ: используем кэшированный массив вместо getActive()
            const activeEnemies = this.game._cachedEnemies ? this.game._cachedEnemies.length : this.game.enemyPool.getActive().length;
            const allSpawned = this.waveEnemiesSpawned >= this.waveEnemiesTotal;
            const progressPercent = 1 - (this.waveEnemiesRemaining / this.waveEnemiesTotal);
            const isBossWave = this.currentWave % 5 === 0;
            
            // Track wave time
            if (!this.waveStartTime) this.waveStartTime = 0;
            this.waveStartTime += dt;
            
            // For boss waves: complete when boss is dead OR timeout
            if (isBossWave) {
                if (!this.bossActive && (progressPercent >= 0.7 || this.waveEnemiesRemaining <= 0)) {
                    // DEBUG: console.log('Boss wave completed - boss dead');
                    this.completeWave();
                }
                // FIX POT10: Boss wave timeout reduced (90 seconds, no progress requirement)
                else if (this.waveStartTime > 90) {
                    // DEBUG: console.log('Boss wave timeout - forcing completion');
                    if (this.bossActive && this.currentBoss) {
                        this.onBossKilled();
                    }
                    this.completeWave();
                }
            }
            // For normal waves
            else {
                // Condition 1: all enemies spawned AND all killed
                if (allSpawned && activeEnemies === 0) {
                    this.completeWave();
                }
                // Condition 2: 90%+ enemies killed OR negative remaining (killed more than spawned from gravestones)
                else if (progressPercent >= 0.9 || this.waveEnemiesRemaining <= 0) {
                    this.completeWave();
                }
                // Condition 3: wave timeout (60 seconds, no progress requirement)
                else if (this.waveStartTime > 60) {
                    // DEBUG: console.log('Wave timeout - forcing completion');
                    this.completeWave();
                }
            }
        }
        
        // Если волна не активна - отсчёт до следующей
        if (!this.waveActive) {
            this.waveTimer -= dt;
            if (this.waveTimer <= 0) {
                this.startNextWave();
            }
        }
        
        // Обновляем босса
        if (this.bossActive && this.currentBoss) {
            this.updateBoss(dt);
        }
        
        // Обновляем телеграфы атак
        this.updateTelegraphs(dt);
        
        // Обновляем снаряды босса
        this.updateBossProjectiles(dt);
    }
    
    /**
     * Обновление телеграфов
     * ОПТИМИЗИРОВАНО: in-place удаление без splice
     */
    updateTelegraphs(dt) {
        if (!this.telegraphs) this.telegraphs = [];
        
        let writeIdx = 0;
        for (let i = 0, len = this.telegraphs.length; i < len; i++) {
            const t = this.telegraphs[i];
            t.timer -= dt;
            
            if (t.timer <= 0) {
                // Выполняем атаку
                if (t.onComplete) t.onComplete();
            } else {
                this.telegraphs[writeIdx++] = t;
            }
        }
        this.telegraphs.length = writeIdx;
    }
    
    /**
     * Обновление снарядов босса
     * ОПТИМИЗИРОВАНО: in-place удаление без splice
     */
    updateBossProjectiles(dt) {
        if (!this.bossProjectiles) this.bossProjectiles = [];
        const player = this.game.player;
        
        let writeIdx = 0;
        for (let i = 0, len = this.bossProjectiles.length; i < len; i++) {
            const p = this.bossProjectiles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.lifetime -= dt;
            
            // Проверяем столкновение с игроком (distanceSq оптимизация)
            if (player) {
                const dx = player.x - p.x;
                const dy = player.y - p.y;
                const distSq = dx*dx + dy*dy;
                const hitRadiusSq = (p.radius + 20) * (p.radius + 20);
                if (distSq < hitRadiusSq) {
                    player.takeDamage(p.damage);
                    p.active = false;
                }
            }
            
            if (p.lifetime > 0 && p.active !== false) {
                this.bossProjectiles[writeIdx++] = p;
            }
        }
        this.bossProjectiles.length = writeIdx;
    }
    
    /**
     * Начать следующую волну
     */
    startNextWave() {
        this.currentWave++;
        this.waveActive = true;
        this.waveEnemiesSpawned = 0;
        this.spawnTimer = 0;
        this.waveStartTime = 0; // Сброс таймера волны
        
        // Вычисляем количество врагов (экспоненциальный + линейный рост)
        const baseCount = WAVE_CONFIG.baseEnemyCount;
        const exponentialMult = Math.pow(WAVE_CONFIG.countMultiplierPerWave, this.currentWave - 1);
        const linearBonus = WAVE_CONFIG.extraEnemiesPerWave * (this.currentWave - 1);
        
        // Формула: base * exp^wave + linear*wave
        this.waveEnemiesTotal = (baseCount * exponentialMult + linearBonus) | 0;
        
        // Бонус за каждые 5 волн — волна хаоса!
        if (this.currentWave % 5 === 0 && this.currentWave > 0) {
            this.waveEnemiesTotal = (this.waveEnemiesTotal * 1.5) | 0;
        }
        
        this.waveEnemiesRemaining = this.waveEnemiesTotal;
        
        // Ускоряем спавн с волнами (враги появляются В 3 РАЗА БЫСТРЕЕ)
        const baseInterval = WAVE_CONFIG.baseSpawnInterval || 0.15;
        this.spawnInterval = Math.max(0.05, baseInterval - this.currentWave * 0.005);
        
        // Проверяем уникального босса для каждой 5-й волны
        const isUniqueBossWave = this.currentWave % 5 === 0 && this.currentWave > 0;
        
        if (isUniqueBossWave) {
            const bossData = this.getUniqueBossForWave(this.currentWave);
            if (bossData) {
                this.showNotification(`⚔️ WAVE ${this.currentWave} - ${bossData.name.toUpperCase()}! ⚔️`, 4);
                this.spawnUniqueBoss(bossData);
            } else {
                // Случайный мини-босс если нет уникального
            this.showNotification(`WAVE ${this.currentWave} - MINI-BOSS!`, 3);
            this.spawnBoss(false);
            }
        } else {
            this.showNotification(`WAVE ${this.currentWave}`, 2);
        }
        
        // DEBUG: console.log(`Wave ${this.currentWave} started: ${this.waveEnemiesTotal} enemies`);
    }
    
    /**
     * Заспавнить одного врага волны
     */
    spawnWaveEnemy() {
        if (this.waveEnemiesSpawned >= this.waveEnemiesTotal) return;
        
        // ОПТИМИЗАЦИЯ: используем кэшированный массив
        const activeEnemies = this.game._cachedEnemies ? this.game._cachedEnemies.length : this.game.enemyPool.getActive().length;
        if (activeEnemies >= WAVE_CONFIG.maxActiveEnemies) return;
        
        // Определяем стадию игры
        let stage;
        if (this.currentWave <= 3) stage = 'early';
        else if (this.currentWave <= 7) stage = 'mid';
        else if (this.currentWave <= 12) stage = 'late';
        else stage = 'endgame';
        
        const definition = WAVE_DEFINITIONS[stage];
        
        // Выбираем тип врага
        const enemyType = this.selectEnemyType(definition.enemies);
        
        // Шанс элитного врага растёт с волнами
        const eliteChance = definition.elite_chance + (this.currentWave * 0.01);
        const isElite = fastRandom() < eliteChance;
        
        // Вычисляем множители (всё растёт с волнами)
        const hpMult = Math.pow(WAVE_CONFIG.hpMultiplierPerWave, this.currentWave - 1);
        const speedMult = Math.pow(WAVE_CONFIG.speedMultiplierPerWave, this.currentWave - 1);
        const damageMult = Math.pow(WAVE_CONFIG.damageMultiplierPerWave, this.currentWave - 1);
        // +1% сопротивление отталкиванию за волну (линейный рост)
        const knockbackResist = Math.min(0.8, (this.currentWave - 1) * WAVE_CONFIG.knockbackResistPerWave);
        
        // Спавним врага с увеличенными статами
        this.game.spawnEnemy(enemyType, isElite, hpMult, speedMult, damageMult, knockbackResist);
        this.waveEnemiesSpawned++;
    }
    
    /**
     * Выбор типа врага по весам
     * @param {Array} enemies - массив врагов с весами
     * @returns {string} тип врага
     */
    selectEnemyType(enemies) {
        const validEnemies = [];
        for (let i = 0, len = enemies.length; i < len; i++) {
            const e = enemies[i];
            if (e.minWave <= this.currentWave) validEnemies.push(e);
        }
        let totalWeight = 0;
        for (let i = 0, len = validEnemies.length; i < len; i++) totalWeight += validEnemies[i].weight;
        
        let random = fastRandom() * totalWeight;
        for (let i = 0, len = validEnemies.length; i < len; i++) {
            random -= validEnemies[i].weight;
            if (random <= 0) {
                return validEnemies[i].type;
            }
        }
        
        return validEnemies[0]?.type || 'skeleton';
    }
    
    /**
     * Получить уникального босса для волны
     * @param {number} wave - номер волны
     * @returns {object|null} данные босса
     */
    getUniqueBossForWave(wave) {
        // Находим босса для этой волны
        const uniqueList = BOSS_DEFINITIONS.uniqueBosses;
        for (let i = 0, len = uniqueList.length; i < len; i++) {
            if (uniqueList[i].wave === wave) return uniqueList[i];
        }
        
        // Если волна > 50, цикл боссов с увеличенной сложностью
        if (wave > 50) {
            const cycleWave = ((wave - 1) % 50) + 1;
            const targetWave = (((cycleWave / 5) | 0) * 5) || 5;
            for (let i = 0, len = uniqueList.length; i < len; i++) {
                const candidate = uniqueList[i];
                if (candidate.wave === targetWave || candidate.wave === 5) {
                    return {
                        ...candidate,
                        name: candidate.name + ' (Reborn)',
                        baseHp: candidate.baseHp * Math.pow(2, (wave / 50 | 0)),
                        baseDamage: candidate.baseDamage * Math.pow(1.5, (wave / 50 | 0))
                    };
                }
            }
        }
        
        return null;
    }
    
    /**
     * Заспавнить уникального босса
     * @param {object} bossData - данные босса
     */
    spawnUniqueBoss(bossData) {
        // Вычисляем статы с учётом волны
        const waveMult = 1 + (this.currentWave * 0.1);
        
        this.currentBoss = {
            ...bossData,
            hp: (bossData.baseHp * waveMult) | 0,
            maxHp: (bossData.baseHp * waveMult) | 0,
            damage: (bossData.baseDamage * waveMult) | 0,
            x: 0,
            y: 0,
            abilityTimer: 3,
            active: true,
            isUnique: true
        };
        
        const enemy = this.game.spawnBossEnemy(this.currentBoss);
        if (enemy) {
            this.currentBoss.entity = enemy;
            this.bossActive = true;
            
            // Мощный свет от уникального босса
            if (this.game.lighting) {
                this.currentBoss.light = this.game.lighting.addDynamicLight(
                    enemy.x, enemy.y, 'boss', enemy
                );
            }
            
            // Эффект тряски экрана при появлении
            if (this.game.addScreenShake) {
                this.game.addScreenShake(15, 0.5);
            }
        }
    }
    
    /**
     * Заспавнить мини-босса
     * @param {boolean} isMainBoss - не используется (для совместимости)
     */
    spawnBoss(isMainBoss) {
        const bossList = BOSS_DEFINITIONS.miniBosses;
        const bossIndex = (fastRandom() * bossList.length) | 0;
        const bossData = bossList[bossIndex];
        
        const waveMult = 1 + (this.currentWave * 0.08);
        
        this.currentBoss = {
            ...bossData,
            hp: (bossData.baseHp * waveMult) | 0,
            maxHp: (bossData.baseHp * waveMult) | 0,
            damage: (bossData.baseDamage * waveMult) | 0,
            x: 0,
            y: 0,
            abilityTimer: 4,
            active: true
        };
        
        const enemy = this.game.spawnBossEnemy(this.currentBoss);
        if (enemy) {
            this.currentBoss.entity = enemy;
            this.bossActive = true;
            
            if (this.game.lighting) {
                this.currentBoss.light = this.game.lighting.addDynamicLight(
                    enemy.x, enemy.y, 'fire', enemy
                );
            }
        }
    }
    
    /**
     * Обновление босса
     * @param {number} dt - delta time
     */
    updateBoss(dt) {
        if (!this.currentBoss || !this.currentBoss.entity) return;
        
        const boss = this.currentBoss;
        const entity = boss.entity;
        
        // Проверяем, жив ли босс
        if (!entity.active || entity.hp <= 0) {
            this.onBossKilled();
            return;
        }
        
        // Обновляем HP босса
        boss.hp = entity.hp;
        
        // Способности босса
        boss.abilityTimer -= dt;
        if (boss.abilityTimer <= 0) {
            this.useBossAbility();
            boss.abilityTimer = 3 + fastRandom() * 2;
        }
    }
    
    /**
     * Использовать способность босса
     */
    useBossAbility() {
        if (!this.currentBoss || !this.currentBoss.abilities) return;
        
        const abilities = this.currentBoss.abilities;
        const ability = abilities[(fastRandom() * abilities.length) | 0];
        const boss = this.currentBoss.entity;
        const player = this.game.player;
        
        switch (ability) {
            case 'summon_bats':
                this.summonMinions('bat', 5);
                break;
            case 'summon_skeletons':
                this.summonMinions('skeleton', 4);
                break;
            case 'summon_souls':
                this.summonMinions('ghost', 3);
                break;
            case 'summon_all':
                this.summonMinions('demon', 2);
                this.summonMinions('skeleton', 3);
                this.summonMinions('ghost', 2);
                break;
            case 'teleport':
                this.bossTeleport();
                break;
            case 'scythe_swing':
                // Широкий удар косой с телеграфом
                this.telegraphAttack(boss.x, boss.y, 150, 'rgba(200,0,50,0.4)', () => {
                    this.dealAreaDamage(boss.x, boss.y, 150, this.currentBoss.damage);
                });
                break;
            case 'death_wave':
                // Волна смерти во всех направлениях
                for (let i = 0; i < 8; i++) {
                    const angle = (i / 8) * TWO_PI;
                    const dist = 200;
                    const tx = boss.x + Utils.fastCos(angle) * dist;
                    const ty = boss.y + Utils.fastSin(angle) * dist;
                    this.telegraphAttack(tx, ty, 80, 'rgba(100,0,100,0.5)', () => {
                        this.dealAreaDamage(tx, ty, 80, this.currentBoss.damage * 0.5);
                    });
                }
                break;
            case 'laser_eyes':
                // Лазерный луч к игроку с телеграфом
                if (player) {
                    const dx = player.x - boss.x;
                    const dy = player.y - boss.y;
                    const angle = fastAtan2(dy, dx);
                    this.telegraphBeam(boss.x, boss.y, angle, 400, 'rgba(255,50,50,0.5)', () => {
                        this.dealBeamDamage(boss.x, boss.y, angle, 400, 40, this.currentBoss.damage);
                    });
                }
                break;
            case 'bone_throw':
                // Бросок костей в направлении игрока
                if (player) {
                    for (let i = 0; i < 5; i++) {
                        const spread = (i - 2) * 0.2;
                        const dx = player.x - boss.x;
                        const dy = player.y - boss.y;
                        const angle = fastAtan2(dy, dx) + spread;
                        this.spawnBossProjectile(boss.x, boss.y, angle, 300, 15);
                    }
                }
                break;
            case 'fear':
                // Зона страха — отталкивает игрока
                this.telegraphAttack(boss.x, boss.y, 200, 'rgba(80,0,120,0.4)', () => {
                    if (player) {
                        const dx = player.x - boss.x;
                        const dy = player.y - boss.y;
                        const distSq = dx*dx + dy*dy;
                        if (distSq < 40000 && distSq > 0) { // 200^2
                            const invDist = Utils.fastInvSqrt(Math.max(1e-6, distSq));
                            const pushForce = 300 * 0.016;
                            player.x += dx * invDist * pushForce;
                            player.y += dy * invDist * pushForce;
                        }
                    }
                });
                break;
            case 'time_stop':
                // Временная остановка — замедляет игрока
                this.game.addScreenShake(10, 0.3);
                if (player) player.slow(0.5, 2);
                this.showNotification('TIME SLOWED!', 1.5);
                break;
            case 'mega_death':
                // Мега-атака: несколько взрывов (без setTimeout)
                for (let i = 0; i < 5; i++) {
                    this.scheduleAction(i * 400, () => {
                        const p = this.game.player;
                        if (!p) return;
                        const ox = (fastRandom() - 0.5) * 300;
                        const oy = (fastRandom() - 0.5) * 300;
                        this.telegraphAttack(p.x + ox, p.y + oy, 100, 'rgba(255,0,0,0.6)', () => {
                            this.dealAreaDamage(p.x + ox, p.y + oy, 100, this.currentBoss.damage * 1.5);
                        });
                    });
                }
                break;
                
            // ===== НОВЫЕ СПОСОБНОСТИ БОССОВ =====
            
            case 'web_trap':
                // Паутина замедляет игрока (distanceSq оптимизация)
                if (player) {
                    this.telegraphAttack(player.x, player.y, 120, 'rgba(200,200,200,0.5)', () => {
                        const dx = player.x - boss.x;
                        const dy = player.y - boss.y;
                        if (dx*dx + dy*dy < 14400) { // 120² = 14400
                            player.slow(0.3, 3);
                        }
                    });
                }
                break;
                
            case 'summon_spiders':
                this.summonMinions('spider', 8);
                break;
                
            case 'poison_spray':
                // Ядовитый спрей веером
                for (let i = 0; i < 7; i++) {
                        const angle = (player ? fastAtan2(player.y - boss.y, player.x - boss.x) : 0) + (i - 3) * 0.25;
                    this.spawnBossProjectile(boss.x, boss.y, angle, 200, 8);
                }
                break;
                
            case 'bone_storm':
                // Вихрь костей вокруг босса
                for (let i = 0; i < 12; i++) {
                    const angle = (i / 12) * TWO_PI;
                    this.spawnBossProjectile(boss.x, boss.y, angle, 250, 12);
                }
                break;
                
            case 'raise_dead':
                // Поднять мёртвых — много скелетов
                this.summonMinions('skeleton', 10);
                this.game.addScreenShake(8, 0.3);
                break;
                
            case 'blood_drain':
                // Вампирское исцеление от урона игроку (distanceSq оптимизация)
                if (player) {
                    this.telegraphAttack(boss.x, boss.y, 180, 'rgba(139,0,0,0.4)', () => {
                        const dx = player.x - boss.x;
                        const dy = player.y - boss.y;
                        if (dx*dx + dy*dy < 32400) { // 180² = 32400
                            const dmg = this.currentBoss.damage * 0.8;
                            player.takeDamage(dmg);
                            this.currentBoss.hp = Math.min(this.currentBoss.maxHp, this.currentBoss.hp + dmg * 2);
                            if (this.currentBoss.entity) this.currentBoss.entity.hp = this.currentBoss.hp;
                        }
                    });
                }
                break;
                
            case 'bat_swarm':
                this.summonMinions('bat', 15);
                break;
                
            case 'charm':
                // Очарование — игрок теряет контроль на секунду
                this.showNotification('YOU ARE CHARMED!', 1.5);
                if (player) player.slow(0.2, 1.5);
                break;
                
            case 'death_bolt':
                // Смертельный снаряд к игроку
                if (player) {
                    const angle = fastAtan2(player.y - boss.y, player.x - boss.x);
                    this.spawnBossProjectile(boss.x, boss.y, angle, 400, 30);
                }
                break;
                
            case 'corpse_explosion':
                // Взрывает всех мёртвых врагов (урон игроку)
                this.telegraphAttack(boss.x, boss.y, 250, 'rgba(100,50,0,0.5)', () => {
                    this.dealAreaDamage(boss.x, boss.y, 250, this.currentBoss.damage * 0.7);
                });
                break;
                
            case 'dark_ritual':
                // Усиливает всех врагов
                this.summonMinions('demon', 3);
                this.summonMinions('ghost', 3);
                break;
                
            case 'fire_breath':
                // Огненное дыхание конусом
                if (player) {
                    const angle = fastAtan2(player.y - boss.y, player.x - boss.x);
                    for (let i = -2; i <= 2; i++) {
                        this.spawnBossProjectile(boss.x, boss.y, angle + i * 0.15, 350, 18);
                    }
                }
                break;
                
            case 'ground_slam':
                // Удар по земле — волна урона
                this.game.addScreenShake(20, 0.4);
                this.telegraphAttack(boss.x, boss.y, 200, 'rgba(100,50,0,0.6)', () => {
                    this.dealAreaDamage(boss.x, boss.y, 200, this.currentBoss.damage * 1.2);
                });
                break;
                
            case 'meteor_rain':
                // Дождь метеоритов (без setTimeout)
                for (let i = 0; i < 8; i++) {
                    this.scheduleAction(i * 250, () => {
                        const p = this.game.player;
                        if (!p) return;
                        const tx = p.x + (fastRandom() - 0.5) * 400;
                        const ty = p.y + (fastRandom() - 0.5) * 400;
                        this.telegraphAttack(tx, ty, 80, 'rgba(255,100,0,0.6)', () => {
                            this.dealAreaDamage(tx, ty, 80, this.currentBoss.damage);
                            this.game.addScreenShake(5, 0.1);
                        });
                    });
                }
                break;
                
            case 'enrage':
                // Босс ускоряется
                if (this.currentBoss.entity) {
                    this.currentBoss.entity.speed *= 1.5;
                    this.showNotification('BOSS ENRAGED!', 2);
                }
                break;
                
            case 'soul_harvest':
                // Собирает души — массивный урон
                this.telegraphAttack(boss.x, boss.y, 300, 'rgba(50,0,80,0.5)', () => {
                    this.dealAreaDamage(boss.x, boss.y, 300, this.currentBoss.damage * 2);
                });
                break;
                
            case 'frost_breath':
                // Ледяное дыхание — замедление
                if (player) {
                    const angle = fastAtan2(player.y - boss.y, player.x - boss.x);
                    this.telegraphBeam(boss.x, boss.y, angle, 350, 'rgba(135,206,235,0.6)', () => {
                        this.dealBeamDamage(boss.x, boss.y, angle, 350, 50, this.currentBoss.damage);
                        player.slow(0.4, 2);
                    });
                }
                break;
                
            case 'ice_spikes':
                // Ледяные шипы из земли
                for (let i = 0; i < 6; i++) {
                    const angle = (i / 6) * TWO_PI;
                    const dist = 150;
                    const tx = boss.x + Utils.fastCos(angle) * dist;
                    const ty = boss.y + Utils.fastSin(angle) * dist;
                    this.telegraphAttack(tx, ty, 60, 'rgba(135,206,235,0.5)', () => {
                        this.dealAreaDamage(tx, ty, 60, this.currentBoss.damage * 0.8);
                    });
                }
                break;
                
            case 'blizzard':
                // Метель — много мелкого урона (без setTimeout)
                for (let i = 0; i < 15; i++) {
                    this.scheduleAction(i * 150, () => {
                        const p = this.game.player;
                        if (!p) return;
                        const tx = p.x + (fastRandom() - 0.5) * 300;
                        const ty = p.y + (fastRandom() - 0.5) * 300;
                        this.telegraphAttack(tx, ty, 40, 'rgba(200,230,255,0.4)', () => {
                            this.dealAreaDamage(tx, ty, 40, this.currentBoss.damage * 0.3);
                        });
                    });
                }
                break;
                
            case 'freeze_time':
                // Замораживает время — игрок очень медленный
                this.showNotification('TIME FROZEN!', 2);
                if (player) player.slow(0.1, 3);
                this.game.addScreenShake(15, 0.3);
                break;
                
            case 'hellfire':
                // Адское пламя — огненный круг
                for (let i = 0; i < 16; i++) {
                    const angle = (i / 16) * TWO_PI;
                    this.spawnBossProjectile(boss.x, boss.y, angle, 200, 15);
                }
                break;
                
            case 'summon_demons':
                this.summonMinions('demon', 5);
                this.summonMinions('hellhound', 3);
                break;
                
            case 'inferno':
                // Инферно — огромная зона урона
                this.telegraphAttack(boss.x, boss.y, 350, 'rgba(255,50,0,0.5)', () => {
                    this.dealAreaDamage(boss.x, boss.y, 350, this.currentBoss.damage * 1.5);
                    this.game.addScreenShake(25, 0.5);
                });
                break;
                
            case 'dark_portal':
                // Тёмный портал — телепорт + призыв
                this.bossTeleport();
                this.summonMinions('wraith', 4);
                break;
                
            case 'arcane_barrage':
                // Аркановый обстрел — много снарядов (без setTimeout)
                for (let i = 0; i < 20; i++) {
                    const bx = boss.x, by = boss.y; // Capture current position
                    this.scheduleAction(i * 100, () => {
                        const p = this.game.player;
                        if (!p) return;
                        const angle = fastAtan2(p.y - by, p.x - bx) + (fastRandom() - 0.5) * 0.5;
                        this.spawnBossProjectile(bx, by, angle, 350, 12);
                    });
                }
                break;
                
            case 'phylactery':
                // Филактерия — босс восстанавливает HP
                this.currentBoss.hp = Math.min(this.currentBoss.maxHp, this.currentBoss.hp + this.currentBoss.maxHp * 0.2);
                if (this.currentBoss.entity) this.currentBoss.entity.hp = this.currentBoss.hp;
                this.showNotification('LICH REGENERATING!', 2);
                break;
                
            case 'reality_tear':
                // Разрыв реальности — хаотичные взрывы везде (без setTimeout)
                for (let i = 0; i < 12; i++) {
                    const bx = boss.x, by = boss.y;
                    this.scheduleAction(i * 200, () => {
                        const tx = bx + (fastRandom() - 0.5) * 600;
                        const ty = by + (fastRandom() - 0.5) * 600;
                        this.telegraphAttack(tx, ty, 120, 'rgba(128,0,128,0.6)', () => {
                            this.dealAreaDamage(tx, ty, 120, this.currentBoss.damage);
                        });
                    });
                }
                break;
                
            case 'ultimate_doom':
                // Финальная атака — всё вместе
                this.game.addScreenShake(30, 1);
                this.showNotification('FINAL STRIKE!', 2);
                // Волна во все стороны
                for (let i = 0; i < 24; i++) {
                    const angle = (i / 24) * TWO_PI;
                    this.spawnBossProjectile(boss.x, boss.y, angle, 300, 25);
                }
                // Взрывы вокруг игрока (без setTimeout)
                for (let i = 0; i < 6; i++) {
                    this.scheduleAction(i * 300, () => {
                        const p = this.game.player;
                        if (!p) return;
                        const ox = (fastRandom() - 0.5) * 200;
                        const oy = (fastRandom() - 0.5) * 200;
                        this.telegraphAttack(p.x + ox, p.y + oy, 100, 'rgba(255,0,0,0.7)', () => {
                            this.dealAreaDamage(p.x + ox, p.y + oy, 100, this.currentBoss.damage * 2);
                        });
                    });
                }
                break;
                
            // Способности мини-боссов
            case 'sonic_scream':
                this.telegraphAttack(boss.x, boss.y, 150, 'rgba(255,255,100,0.4)', () => {
                    this.dealAreaDamage(boss.x, boss.y, 150, this.currentBoss.damage);
                });
                break;
                
            case 'phase_through':
                this.bossTeleport();
                this.bossTeleport();
                break;
                
            case 'rock_throw':
                if (player) {
                    const angle = fastAtan2(player.y - boss.y, player.x - boss.x);
                    this.spawnBossProjectile(boss.x, boss.y, angle, 180, 20);
                }
                break;
                
            case 'armor_up':
                // Усиление защиты (увеличение HP)
                this.currentBoss.hp = Math.min(this.currentBoss.maxHp * 1.5, this.currentBoss.hp + 100);
                if (this.currentBoss.entity) this.currentBoss.entity.hp = this.currentBoss.hp;
                break;
                
            case 'curse':
                if (player) player.slow(0.6, 4);
                this.showNotification('YOU ARE CURSED!', 2);
                break;
                
            case 'summon_witches':
                this.summonMinions('witch', 4);
                break;
                
            case 'hex_bolt':
                if (player) {
                    for (let i = 0; i < 3; i++) {
                        const angle = fastAtan2(player.y - boss.y, player.x - boss.x) + (i - 1) * 0.3;
                        this.spawnBossProjectile(boss.x, boss.y, angle, 280, 15);
                    }
                }
                break;
        }
    }
    
    /**
     * Телеграф круговой атаки
     */
    telegraphAttack(x, y, radius, color, onComplete) {
        // Показываем предупреждение
        const telegraph = {
            x, y, radius,
            color,
            timer: 1.0, // 1 секунда предупреждения
            maxTimer: 1.0,
            onComplete
        };
        
        if (!this.telegraphs) this.telegraphs = [];
        this.telegraphs.push(telegraph);
    }
    
    /**
     * Телеграф лучевой атаки
     */
    telegraphBeam(x, y, angle, length, color, onComplete) {
        const telegraph = {
            x, y, angle, length,
            color,
            isBeam: true,
            timer: 0.8,
            maxTimer: 0.8,
            onComplete
        };
        
        if (!this.telegraphs) this.telegraphs = [];
        this.telegraphs.push(telegraph);
    }
    
    /**
     * Урон по области
     */
    dealAreaDamage(x, y, radius, damage) {
        const player = this.game.player;
        if (!player) return;
        
        const dx = player.x - x;
        const dy = player.y - y;
        const distSq = dx*dx + dy*dy;
        if (distSq < radius * radius) {
            player.takeDamage(damage);
            this.game.addScreenShake(8, 0.15);
        }
    }
    
    /**
     * Урон лучом
     */
    dealBeamDamage(x, y, angle, length, width, damage) {
        const player = this.game.player;
        if (!player) return;
        
        // Проверяем, попал ли игрок в луч
        const dx = player.x - x;
        const dy = player.y - y;
        const projLength = dx * Utils.fastCos(angle) + dy * Utils.fastSin(angle);
        const perpDist = Math.abs(-dx * Utils.fastSin(angle) + dy * Utils.fastCos(angle));
        
        if (projLength > 0 && projLength < length && perpDist < width) {
            player.takeDamage(damage);
            this.game.addScreenShake(10, 0.2);
        }
    }
    
    /**
     * Снаряд босса
     */
    spawnBossProjectile(x, y, angle, speed, damage) {
        // Создаём простой снаряд через систему частиц
        const proj = {
            x, y,
            vx: Utils.fastCos(angle) * speed,
            vy: Utils.fastSin(angle) * speed,
            damage,
            radius: 10,
            lifetime: 3,
            active: true
        };
        
        if (!this.bossProjectiles) this.bossProjectiles = [];
        this.bossProjectiles.push(proj);
    }
    
    /**
     * Призыв миньонов
     * @param {string} type - тип врага
     * @param {number} count - количество
     */
    summonMinions(type, count) {
        for (let i = 0; i < count; i++) {
            this.game.spawnEnemy(type, false, 1, 1);
        }
    }
    
    /**
     * Телепортация босса
     */
    bossTeleport() {
        if (!this.currentBoss || !this.currentBoss.entity) return;
        
        const player = this.game.player;
        if (!player) return;
        
        // Телепортируемся к случайной позиции вокруг игрока
        const angle = fastRandom() * TWO_PI;
        const distance = 200 + fastRandom() * 100;
        
        this.currentBoss.entity.x = player.x + Utils.fastCos(angle) * distance;
        this.currentBoss.entity.y = player.y + Utils.fastSin(angle) * distance;
    }
    
    /**
     * Босс убит
     */
    onBossKilled() {
        if (!this.currentBoss) return;
        
        const boss = this.currentBoss;
        
        // Выпадает лут
        if (boss.loot) {
            // Золото
            for (let i = 0; i < boss.loot.gold; i++) {
                this.game.spawnGold(
                    boss.entity.x + (fastRandom() - 0.5) * 50,
                    boss.entity.y + (fastRandom() - 0.5) * 50,
                    1
                );
            }
            
            // XP
            this.game.spawnXP(boss.entity.x, boss.entity.y, boss.loot.xp);
            
            // Сундук
            if (boss.loot.chest) {
                this.game.spawnChest(boss.entity.x, boss.entity.y, boss.loot.evolution);
            }
        }
        
        // Удаляем свет
        if (boss.light && this.game.lighting) {
            this.game.lighting.removeDynamicLight(boss.light);
        }
        
        this.bossActive = false;
        this.currentBoss = null;
        this.bossesKilled++;
        
        this.showNotification('BOSS DEFEATED!', 3);
    }
    
    /**
     * Волна завершена
     */
    completeWave() {
        this.waveActive = false;
        this.waveTimer = WAVE_CONFIG.waveInterval;
        
        // Бонусы за волну
        const goldBonus = this.currentWave * 5;
        this.game.addGold(goldBonus);
        
        // DEBUG: console.log(`Wave ${this.currentWave} completed!`);
    }
    
    /**
     * Враг убит (вызывается из Game)
     */
    onEnemyKilled() {
        this.totalKills++;
        if (this.waveActive) {
            this.waveEnemiesRemaining--;
        }
    }
    
    /**
     * Показать уведомление
     * @param {string} text - текст
     * @param {number} duration - длительность
     */
    showNotification(text, duration = 2) {
        this.notification = text;
        this.notificationTimer = duration;
    }
    
    /**
     * Рендер UI волн
     * @param {CanvasRenderingContext2D} ctx - контекст
     * @param {number} screenWidth - ширина экрана
     */
    renderUI(ctx, screenWidth) {
        // ОПТИМИЗАЦИЯ: ручное сохранение вместо ctx.save/restore
        const prevFont = ctx.font;
        const prevTextAlign = ctx.textAlign;
        const prevFillStyle = ctx.fillStyle;
        const prevStrokeStyle = ctx.strokeStyle;
        const prevLineWidth = ctx.lineWidth;
        
        // Индикатор волны
        ctx.font = 'bold 16px Cinzel';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffd700';
        ctx.fillText(`Wave ${this.currentWave}`, screenWidth / 2, 120);
        
        // Таймер до следующей волны
        if (!this.waveActive && this.waveTimer > 0) {
            ctx.font = '14px Cinzel';
            ctx.fillStyle = '#aaaaaa';
            ctx.fillText(`Next in ${Math.ceil(this.waveTimer)}s`, screenWidth / 2, 140);
        }
        
        // Прогресс волны
        if (this.waveActive) {
            const progress = 1 - (this.waveEnemiesRemaining / this.waveEnemiesTotal);
            const barWidth = 150;
            const barX = screenWidth / 2 - barWidth / 2;
            
            ctx.fillStyle = '#333';
            ctx.fillRect(barX, 130, barWidth, 8);
            ctx.fillStyle = '#ff4444';
            ctx.fillRect(barX, 130, barWidth * progress, 8);
            ctx.strokeStyle = '#666';
            ctx.strokeRect(barX, 130, barWidth, 8);
        }
        
        // HP босса
        if (this.bossActive && this.currentBoss) {
            const boss = this.currentBoss;
            const barWidth = 300;
            const barX = screenWidth / 2 - barWidth / 2;
            const barY = 160;
            
            // Фон
            ctx.fillStyle = '#220000';
            ctx.fillRect(barX - 2, barY - 2, barWidth + 4, 24);
            
            // HP бар
            ctx.fillStyle = '#440000';
            ctx.fillRect(barX, barY, barWidth, 20);
            ctx.fillStyle = '#cc0000';
            ctx.fillRect(barX, barY, barWidth * (boss.hp / boss.maxHp), 20);
            
            // Рамка
            ctx.strokeStyle = '#ff4444';
            ctx.lineWidth = 2;
            ctx.strokeRect(barX, barY, barWidth, 20);
            
            // Имя босса
            ctx.font = 'bold 14px Cinzel';
            ctx.fillStyle = '#ff4444';
            ctx.fillText(boss.name, screenWidth / 2, barY + 15);
        }
        
        // Уведомление
        if (this.notification) {
            ctx.font = 'bold 32px Cinzel';
            ctx.fillStyle = '#ff4444';
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 3;
            ctx.strokeText(this.notification, screenWidth / 2, 220);
            ctx.fillText(this.notification, screenWidth / 2, 220);
        }
        
        // Восстанавливаем
        ctx.font = prevFont;
        ctx.textAlign = prevTextAlign;
        ctx.fillStyle = prevFillStyle;
        ctx.strokeStyle = prevStrokeStyle;
        ctx.lineWidth = prevLineWidth;
    }
    
    /**
     * Рендер телеграфов и снарядов босса (вызывается из Game.render)
     * Улучшенные эффекты с частицами и свечением
     */
    renderBossEffects(ctx, cameraX, cameraY) {
        // ОПТИМИЗАЦИЯ: используем gameTime вместо Date.now()
        const time = this.game.gameTime;
        
        // Рендер телеграфов (предупреждения об атаке)
        // ОПТИМИЗАЦИЯ #70: Сохраняем transform один раз перед циклом
        if (this.telegraphs && this.telegraphs.length > 0) {
            const savedTransform = ctx.getTransform();
            const savedShadowBlur = ctx.shadowBlur;
            
            for (let ti = 0, tlen = this.telegraphs.length; ti < tlen; ti++) {
                const t = this.telegraphs[ti];
                const progress = 1 - (t.timer / t.maxTimer);
                const alpha = 0.2 + progress * 0.5;
                const screenX = t.x - cameraX;
                const screenY = t.y - cameraY;
                
                if (t.isBeam) {
                    // === УЛУЧШЕННЫЙ РЕНДЕР ЛУЧА ===
                    // ОПТИМИЗАЦИЯ #70: setTransform для translate+rotate
                    const cos = Utils.fastCos(t.angle);
                    const sin = Utils.fastSin(t.angle);
                    ctx.setTransform(cos, sin, -sin, cos, screenX, screenY);
                    
                    // Внешнее свечение - ОПТИМИЗАЦИЯ: используем setShadowBlur
                    ctx.shadowColor = 'rgba(255,50,50,0.8)';
                    setShadowBlur(ctx, 20 + progress * 30);
                    
                    // Градиент луча - ОПТИМИЗАЦИЯ: упрощённый рендер без градиентов
                    const beamWidth = 30 + Utils.fastSin(time * 8) * 5;
                    
                    // Внешний луч (простой цвет вместо градиента)
                    ctx.globalAlpha = alpha * 0.6;
                    ctx.fillStyle = rgba(255, 80, 50, 1);
                    ctx.fillRect(0, -beamWidth/2, t.length * 0.9, beamWidth);
                    
                    // Внутренний яркий луч (простой цвет)
                    ctx.globalAlpha = alpha;
                    ctx.fillStyle = rgba(255, 180, 120, 1);
                    ctx.fillRect(0, -beamWidth/4, t.length * 0.7, beamWidth/2);
                    ctx.globalAlpha = 1;
                    
                    // Пульсирующие полосы
                    ctx.strokeStyle = rgba(255, 255, 200, alpha * 0.5);
                    ctx.lineWidth = 1;
                    for (let i = 0; i < 5; i++) {
                        const offset = (time * 200 + i * 50) % t.length;
                        ctx.beginPath();
                        ctx.moveTo(offset, -beamWidth/2);
                        ctx.lineTo(offset, beamWidth/2);
                        ctx.stroke();
                    }
                } else {
                    // === УЛУЧШЕННЫЙ РЕНДЕР КРУГА ===
                    const pulse = Utils.fastSin(time * 6) * 0.1;
                    const pulseRadius = t.radius * (0.9 + pulse + progress * 0.1);
                    
                    // Множественные кольца свечения
                    for (let ring = 3; ring >= 0; ring--) {
                        const ringRadius = pulseRadius * (1 + ring * 0.15);
                        const ringAlpha = alpha * (0.3 - ring * 0.08);
                        
                        ctx.beginPath();
                        ctx.arc(screenX, screenY, ringRadius, 0, TWO_PI);
                        ctx.fillStyle = rgba(255, 50, 50, ringAlpha);
                        ctx.fill();
                    }
                    
                    // Основной круг (ОПТИМИЗИРОВАНО: без градиента)
                    ctx.beginPath();
                    ctx.arc(screenX, screenY, pulseRadius, 0, TWO_PI);
                    ctx.fillStyle = rgba(255, 80, 60, alpha * 0.45);
                    ctx.fill();
                    ctx.beginPath();
                    ctx.arc(screenX, screenY, pulseRadius * 0.5, 0, TWO_PI);
                    ctx.fillStyle = rgba(255, 150, 100, alpha * 0.5);
                    ctx.fill();
                    
                    // Сжимающееся кольцо-индикатор
                    ctx.beginPath();
                    ctx.arc(screenX, screenY, t.radius * (1 - progress), 0, TWO_PI);
                    ctx.strokeStyle = rgba(255, 255, 255, alpha * 1.5);
                    ctx.lineWidth = 3 + progress * 2;
                    ctx.stroke();
                    
                    // Магические руны/символы по кругу
                    ctx.strokeStyle = rgba(255, 200, 100, alpha);
                    ctx.lineWidth = 2;
                    const segments = 8;
                    for (let i = 0; i < segments; i++) {
                        const angle = (i / segments) * TWO_PI + time * 2;
                        const x1 = screenX + Utils.fastCos(angle) * t.radius * 0.7;
                        const y1 = screenY + Utils.fastSin(angle) * t.radius * 0.7;
                        const x2 = screenX + Utils.fastCos(angle) * t.radius * 0.9;
                        const y2 = screenY + Utils.fastSin(angle) * t.radius * 0.9;
                        ctx.beginPath();
                        ctx.moveTo(x1, y1);
                        ctx.lineTo(x2, y2);
                        ctx.stroke();
                    }
                }
                
                // ОПТИМИЗАЦИЯ #70: Сбрасываем transform после isBeam
                if (t.isBeam) {
                    ctx.setTransform(savedTransform);
                }
            }
            
            // Восстанавливаем состояние после цикла
            ctx.shadowBlur = savedShadowBlur;
        }
        
        // === УЛУЧШЕННЫЙ РЕНДЕР СНАРЯДОВ БОССА ===
        // ОПТИМИЗАЦИЯ: ручное сохранение вместо ctx.save/restore в цикле
        if (this.bossProjectiles && this.bossProjectiles.length > 0) {
            const prevShadowColor = ctx.shadowColor;
            const prevShadowBlur = ctx.shadowBlur;
            
            // Устанавливаем общие стили один раз
            ctx.shadowColor = 'rgba(255,100,50,0.8)';
            setShadowBlur(ctx, 25);
            
            for (let pi = 0, plen = this.bossProjectiles.length; pi < plen; pi++) {
                const p = this.bossProjectiles[pi];
                const screenX = p.x - cameraX;
                const screenY = p.y - cameraY;
                
                // Огненный хвост
                const tailLength = 5;
                for (let i = tailLength; i >= 0; i--) {
                    const tailX = screenX - (p.vx || 0) * 0.01 * i;
                    const tailY = screenY - (p.vy || 0) * 0.01 * i;
                    const tailRadius = p.radius * (1 - i * 0.15);
                    const tailAlpha = 0.6 - i * 0.1;
                    
                    ctx.beginPath();
                    ctx.arc(tailX, tailY, tailRadius, 0, TWO_PI);
                    ctx.fillStyle = rgba(255, 100 - i * 15, 50 - i * 10, tailAlpha);
                    ctx.fill();
                }
                
                // Основной снаряд (ОПТИМИЗИРОВАНО: без градиента)
                ctx.fillStyle = 'rgba(255,80,50,0.8)';
                ctx.beginPath();
                ctx.arc(screenX, screenY, p.radius, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = 'rgba(255,180,100,0.9)';
                ctx.beginPath();
                ctx.arc(screenX, screenY, p.radius * 0.5, 0, TWO_PI);
                ctx.fill();
                
                // Яркое ядро
                ctx.beginPath();
                ctx.arc(screenX, screenY, p.radius * 0.3, 0, TWO_PI);
                ctx.fillStyle = '#fff';
                ctx.fill();
                
                // Искры вокруг
                ctx.fillStyle = 'rgba(255,200,100,0.8)';
                for (let i = 0; i < 4; i++) {
                    const sparkAngle = time * 10 + i * 1.5708; // PI/2
                    const sparkDist = p.radius * (1.2 + Utils.fastSin(time * 15 + i) * 0.3);
                    const sparkX = screenX + Utils.fastCos(sparkAngle) * sparkDist;
                    const sparkY = screenY + Utils.fastSin(sparkAngle) * sparkDist;
                    ctx.beginPath();
                    ctx.arc(sparkX, sparkY, 2, 0, TWO_PI);
                    ctx.fill();
                }
            }
            
            // Восстанавливаем
            ctx.shadowColor = prevShadowColor;
            ctx.shadowBlur = prevShadowBlur;
        }
    }
}
