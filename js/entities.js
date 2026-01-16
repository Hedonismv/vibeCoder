/**
 * ============================================================================
 * ENTITIES - ИГРОВЫЕ СУЩНОСТИ
 * ============================================================================
 * 
 * Этот модуль содержит все классы игровых объектов:
 * 
 * PLAYER (Игрок):
 * - Управление движением (WASD, стрелки, touch)
 * - Характеристики (HP, скорость, урон, броня)
 * - Система уровней и опыта
 * - Получение урона и неуязвимость
 * - Пассивные бонусы персонажа
 * 
 * ENEMY (Враги):
 * - AI преследования игрока
 * - Типы: skeleton, zombie, bat, ghost, wolf, witch, demon...
 * - Аффиксы: burning, frost, storm (элитные враги)
 * - Масштабирование с уровнем
 * 
 * LOOT (Добыча):
 * - XP кристаллы (синие/зелёные/большие)
 * - Золотые монеты
 * - Еда (лечение)
 * - Сундуки с наградами
 * 
 * PARTICLE (Частицы):
 * - Эффекты смерти врагов
 * - Следы крови
 * - Визуальные эффекты способностей
 * 
 * @fileoverview Классы всех игровых сущностей
 * @author Magic Baser Team
 */

// ===== VAMPIRE SURVIVORS - ENTITIES =====
// Игровые сущности: Игрок, Враги, Предметы, Частицы
// Каждый класс управляет своим состоянием, обновлением и отрисовкой
// Использует глобальную константу TWO_PI из utils.js

// ОПТИМИЗАЦИЯ: константные массивы для избежания создания в циклах
const ENEMY_AFFIXES = ['burning', 'frost', 'storm'];

// ОПТИМИЗАЦИЯ: константа для fallback вместо создания {} каждый раз
const EMPTY_BUFF = { speed: 0, might: 0, armor: 0, luck: 0, cooldown: 0 };
Object.freeze(EMPTY_BUFF); // Защита от случайных изменений

// ОПТИМИЗАЦИЯ: Set для O(1) проверки цвета крови (вместо 20+ сравнений)
const BLOOD_COLOR_SET = new Set([
    '#8a0000', '#ff3030', '#aa0000', '#cc0000', '#ff0000', '#b00000',
    '#550000', '#660000', '#ff2020', '#800000', '#900000', '#a00000',
    '#bb0000', '#dd0000', '#ee0000', '#990000', '#770000', '#880000',
    '#ff4040', '#c00', '#a00', '#900'
]);

// ОПТИМИЗАЦИЯ: lookup table для ICON -> SPRITE (избегаем 20 if/else при каждом рендере)
const ICON_TO_SPRITE = {
    '🦇': 'bat',
    '💀': 'skeleton',
    '🧟': 'zombie',
    '👻': 'ghost',
    '🐺': 'wolf',
    '🧙‍♀️': 'witch',
    '🧌': 'demon',
    '👹': 'demon',
    '🎃': 'mummy',
    '🧟‍♂️': 'mummy',
    '🗿': 'gargoyle',
    '😱': 'banshee',
    '📦': 'mimic',
    '🌑': 'shade',
    '☠️': 'lich',
    '🧛': 'vampireLord',
    '⚔️': 'deathKnight',
    '🕷️': 'spider',
    '🟢': 'slime',
    '🐀': 'rat',
    '🧙': 'cultist',
    '🔥': 'hellhound',
    '👤': 'wraith'
};

/**
 * Класс игрока
 * Управляет движением, характеристиками, получением урона и повышением уровня
 * @class Player
 */
class Player {
    constructor(characterData, powerUps = {}) {
        this.character = characterData;
        this.x = 0;
        this.y = 0;
        
        // Base stats from character
        const stats = characterData.stats;
        this.maxHp = stats.hp;
        this.hp = this.maxHp;
        this.armor = stats.armor || 0;
        this.baseSpeed = 150 * (stats.speed || 1);
        this.speed = this.baseSpeed;
        
        // Multipliers (start at 1 = 100%)
        this.might = stats.might || 1;
        this.cooldown = stats.cooldown || 1;
        this.area = stats.area || 1;
        this.duration = stats.duration || 1;
        this.amount = stats.amount || 0;
        this.projectileSpeed = 1;
        this.luck = stats.luck || 1;
        this.growth = 1;
        this.greed = 1;
        this.curse = 1;
        this.magnet = stats.magnet || 1;
        this.recovery = stats.recovery || 0;
        this.revival = stats.revival || 0;
        this.lifesteal = stats.lifesteal || 0; // Vampira и другие персонажи с вампиризмом
        
        // Apply powerups
        this.applyPowerUps(powerUps);
        
        // State
        this.level = 1;
        this.xp = 0;
        this.xpToNext = GAME_DATA.xpTable[1];
        this.facing = 1; // 1 = right, -1 = left
        this.invincible = false;
        this.invincibleTimer = 0;
        
        // Slow effect (от способностей боссов)
        this.slowMultiplier = 1;
        this.slowTimer = 0;
        
        // Active buffs from events/abilities
        this.buffs = [];
        
        // ОПТИМИЗАЦИЯ: кэш для bonusEffect (избегаем создания объекта каждый кадр)
        this._bonusLevel = -1;
        this._cachedBonuses = null;
        
        // Movement
        this.vx = 0;
        this.vy = 0;
        
        // Visual
        this.size = 20;
        this.flashTimer = 0;
    }
    
    applyPowerUps(powerUps) {
        // ОПТИМИЗАЦИЯ: for-in вместо Object.entries()
        for (const key in powerUps) {
            const level = powerUps[key];
            const powerUp = GAME_DATA.powerUps[key];
            if (powerUp && level > 0) {
                const value = powerUp.perLevel * level;
                switch (key) {
                    case 'might': this.might += value; break;
                    case 'armor': this.armor += value; break;
                    case 'maxHealth': this.maxHp *= (1 + value); this.hp = this.maxHp; break;
                    case 'recovery': this.recovery += value; break;
                    case 'cooldown': this.cooldown += value; break;
                    case 'area': this.area += value; break;
                    case 'speed': this.baseSpeed *= (1 + value); break;
                    case 'duration': this.duration += value; break;
                    case 'amount': this.amount += value; break;
                    case 'luck': this.luck += value; break;
                    case 'growth': this.growth += value; break;
                    case 'greed': this.greed += value; break;
                    case 'magnet': this.magnet += value; break;
                    case 'revival': this.revival += value; break;
                }
            }
        }
    }
    
    /**
     * ОПТИМИЗАЦИЯ: Кэшированный доступ к bonusEffect
     * Пересчитывает только при изменении уровня
     */
    _getBonuses() {
        if (this._bonusLevel !== this.level) {
            this._cachedBonuses = this.character.bonusEffect?.(this.level, this.game?.gameTime) || null;
            this._bonusLevel = this.level;
        }
        return this._cachedBonuses;
    }
    
    update(dt, inputX, inputY) {
        // Update active buffs timers
        this.updateBuffs(dt);
        
        // Calculate actual speed with modifiers
        const comboSpeed = this.game?.comboBuff?.speed || 1;
        const eventBuff = this.game?.getTotalBuff?.() || EMPTY_BUFF;
        this.speed = this.baseSpeed * comboSpeed * (1 + eventBuff.speed);
        
        // Apply character bonus effects (ОПТИМИЗИРОВАНО: кэшированный доступ)
        const bonuses = this._getBonuses();
        if (bonuses) {
            if (bonuses.speed) this.speed *= bonuses.speed;
        }
        
        // Apply buff speed bonuses
        this.speed *= this.getBuffSpeed();
        
        // Apply slow effect from boss abilities
        if (this.slowTimer > 0) {
            this.speed *= this.slowMultiplier;
            this.slowTimer -= dt;
            if (this.slowTimer <= 0) {
                this.slowMultiplier = 1;
            }
        }
        
        // Move
        const lenSq = inputX * inputX + inputY * inputY;
        if (lenSq > 0) {
            const invLen = Utils.fastInvSqrt(Math.max(1e-6, lenSq));
            this.vx = inputX * invLen * this.speed;
            this.vy = inputY * invLen * this.speed;
            
            if (inputX !== 0) {
                this.facing = inputX > 0 ? 1 : -1;
            }
        } else {
            this.vx = 0;
            this.vy = 0;
        }
        
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        
        // Recovery
        if (this.recovery > 0) {
            this.hp = Math.min(this.maxHp, this.hp + this.recovery * dt);
        }
        
        // Invincibility timer
        if (this.invincible) {
            this.invincibleTimer -= dt;
            if (this.invincibleTimer <= 0) {
                this.invincible = false;
            }
        }
        
        // Flash timer
        if (this.flashTimer > 0) {
            this.flashTimer -= dt;
        }
    }
    
    takeDamage(damage) {
        if (this.invincible) return false;
        
        // Броня + бафы от событий
        const eventBuff = this.game?.getTotalBuff?.() || EMPTY_BUFF;
        const totalArmor = this.armor + eventBuff.armor;
        const actualDamage = Math.max(1, damage - totalArmor);
        this.hp -= actualDamage;
        this.flashTimer = 0.1;
        
        // Brief invincibility after hit
        this.invincible = true;
        this.invincibleTimer = 0.5;
        
        return this.hp <= 0;
    }
    
    heal(amount) {
        this.hp = Math.min(this.maxHp, this.hp + amount);
    }
    
    addXp(amount) {
        // FIX #49: Убрано дублирование × 0.5 (уменьшение XP теперь ТОЛЬКО в game.js после волны 3)
        // Теперь: 100% XP до волны 3, 50% после волны 3
        this.xp += amount * this.growth;
        
        // Check for level up
        // FIX #52: Добавлена защита от xpToNext <= 0 (бесконечный цикл)
        while (this.xp >= this.xpToNext && this.level < 200 && this.xpToNext > 0) {
            this.xp -= this.xpToNext;
            this.level++;
            this.xpToNext = GAME_DATA.xpTable[this.level] || Math.max(10, this.xpToNext * 1.5); // Fallback с минимумом
            return true; // Level up!
        }
        return false;
    }
    
    setInvincible(duration) {
        this.invincible = true;
        this.invincibleTimer = duration;
    }
    
    /**
     * Замедляет игрока на указанное время
     * @param {number} amount - множитель скорости (0.1 = очень медленно, 1 = нормально)
     * @param {number} duration - длительность в секундах
     */
    slow(amount, duration) {
        this.slowMultiplier = amount;
        this.slowTimer = duration;
    }
    
    /**
     * Добавляет временный баф игроку
     * @param {string} id - уникальный идентификатор бафа
     * @param {number} duration - длительность в секундах
     * @param {Object} effects - эффекты бафа (might, speed, etc.)
     */
    addBuff(id, duration, effects) {
        // Удаляем старый баф с таким же id если есть (без аллокации)
        for (let i = this.buffs.length - 1; i >= 0; i--) {
            if (this.buffs[i].id === id) {
                this.buffs[i] = this.buffs[this.buffs.length - 1];
                this.buffs.pop();
            }
        }
        
        this.buffs.push({
            id: id,
            duration: duration,
            timer: duration,
            effects: effects
        });
    }
    
    /**
     * Получает активный баф по id
     * @param {string} id - идентификатор бафа
     * @returns {Object|null} - баф или null
     */
    getBuff(id) {
        const buffs = this.buffs;
        for (let i = 0, len = buffs.length; i < len; i++) {
            if (buffs[i].id === id) return buffs[i];
        }
        return null;
    }
    
    /**
     * Обновляет таймеры всех активных бафов
     * ОПТИМИЗИРОВАНО: swap-and-pop вместо splice
     * @param {number} dt - delta time
     */
    updateBuffs(dt) {
        let writeIdx = 0;
        for (let i = 0, len = this.buffs.length; i < len; i++) {
            const buff = this.buffs[i];
            buff.timer -= dt;
            if (buff.timer > 0) {
                this.buffs[writeIdx++] = buff;
            }
        }
        this.buffs.length = writeIdx;
    }
    
    /**
     * Получает суммарный множитель урона от всех бафов
     * @returns {number} - множитель might
     */
    getBuffMight() {
        let might = 1;
        const buffs = this.buffs;
        for (let i = 0, len = buffs.length; i < len; i++) {
            const buff = buffs[i];
            if (buff.effects.might) might *= buff.effects.might;
        }
        return might;
    }
    
    /**
     * Получает суммарный множитель скорости от всех бафов
     * @returns {number} - множитель speed
     */
    getBuffSpeed() {
        let speed = 1;
        const buffs = this.buffs;
        for (let i = 0, len = buffs.length; i < len; i++) {
            const buff = buffs[i];
            if (buff.effects.moveSpeed) speed *= buff.effects.moveSpeed;
        }
        return speed;
    }
    
    getEffectiveMight() {
        let might = this.might;
        // ОПТИМИЗИРОВАНО: используем кэшированный _getBonuses()
        const bonuses = this._getBonuses();
        if (bonuses) {
            if (bonuses.might) might *= bonuses.might;
            
            // Berserker: +100% damage at 10% HP, linear scale
            if (bonuses.berserkMight) {
                const hpPercent = this.hp / this.maxHp;
                const berserkBonus = Math.max(0, (1 - hpPercent) * 1.11); // До +100% при 10% HP
                might *= (1 + berserkBonus);
            }
        }
        if (this.game?.comboBuff?.might) {
            might *= this.game.comboBuff.might;
        }
        // Бафы от событий
        const eventBuff = this.game?.getTotalBuff?.() || EMPTY_BUFF;
        might *= (1 + eventBuff.might);
        
        // Временные бафы от player.addBuff()
        might *= this.getBuffMight();
        
        return might;
    }
    
    getEffectiveCooldown() {
        let cooldown = this.cooldown;
        // ОПТИМИЗИРОВАНО: используем кэшированный _getBonuses()
        const bonuses = this._getBonuses();
        if (bonuses && bonuses.cooldown) {
            cooldown *= bonuses.cooldown;
        }
        return Math.max(0.1, cooldown);
    }
    
    /**
     * Получить эффективный вампиризм (lifesteal) с бонусами персонажа
     */
    getEffectiveLifesteal() {
        let lifesteal = this.lifesteal;
        // ОПТИМИЗИРОВАНО: используем кэшированный _getBonuses()
        const bonuses = this._getBonuses();
        if (bonuses && bonuses.lifesteal) {
            lifesteal = bonuses.lifesteal; // bonusEffect возвращает итоговое значение
        }
        return lifesteal;
    }
    
    draw(ctx, cameraX, cameraY, frame = 0) {
        const screenX = this.x - cameraX;
        const screenY = this.y - cameraY;
        
        // ОПТИМИЗАЦИЯ #40: Ручное сохранение вместо ctx.save/restore
        const prevAlpha = ctx.globalAlpha;
        const prevShadowBlur = ctx.shadowBlur;
        
        // Flash effect when hit
        if (this.flashTimer > 0) {
            ctx.globalAlpha = 0.5;
        }
        
        // Invincibility glow (ОПТИМИЗАЦИЯ: используем setShadowBlur)
        if (this.invincible) {
            ctx.shadowColor = '#ffff00';
            setShadowBlur(ctx, 20);
        }
        
        // Draw 16-bit sprite with animation frame (тень и свечение уже внутри drawHero)
        const spriteScale = this.size / 16;
        spriteManager.drawHero(ctx, this.character.id, screenX, screenY, spriteScale, frame);
        
        // Health bar above sprite - ОТКЛЮЧЕНО (здоровье показывается в HUD)
        // const barWidth = this.size * 2;
        // const barHeight = 4;
        // const barY = screenY - this.size - 10;
        // ctx.fillStyle = '#400';
        // ctx.fillRect(screenX - barWidth/2, barY, barWidth, barHeight);
        // ctx.fillStyle = '#0f0';
        // ctx.fillRect(screenX - barWidth/2, barY, barWidth * (this.hp / this.maxHp), barHeight);
        
        // ОПТИМИЗАЦИЯ #40: Ручное восстановление
        ctx.globalAlpha = prevAlpha;
        ctx.shadowBlur = 0;
    }
}

// Enemy class
class Enemy {
    constructor() {
        this.reset();
    }
    
    reset() {
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.hp = 10;
        this.maxHp = 10;
        this.damage = 5;
        this.speed = 50;
        this.xp = 1;
        this.gold = 1;
        this.size = 15;
        this.active = false;
        this.type = 'bat';
        this.icon = '🦇';
        this.isBoss = false;
        this.elite = false;
        this.slowEffect = 0;
        this.slowTimer = 0;
        this.frozen = false;
        this.frozenTimer = 0;
        this.flashTimer = 0;
        this.knockbackX = 0;
        this.knockbackY = 0;
        this.affix = null;
        // Burn effect (Pyromancer)
        this.burning = false;
        this.burnDamage = 0;
        this.burnTimer = 0;
        // ОПТИМИЗАЦИЯ: инициализируем animFrame чтобы избежать || 0
        this.animFrame = 0;
        // Dying animation
        this.dying = false;
        this.dyingTimer = 0;
        this.dyingDuration = 0.25; // 250ms анимация смерти
        // Сопротивление отталкиванию (0 = нет, 1 = полное)
        this.knockbackResistance = 0;
    }
    
    init(data, x, y, curseMultiplier = 1) {
        this.x = x;
        this.y = y;
        this.type = data.id;
        this.icon = data.icon;
        this.maxHp = data.hp * curseMultiplier;
        this.hp = this.maxHp;
        this.damage = data.damage * curseMultiplier;
        this.speed = data.speed;
        this.xp = data.xp;
        this.gold = data.gold;
        this.size = data.size;
        this.isBoss = !!data.spawnTime;
        this.elite = !!data.elite;
        this.active = true;
        // Присваиваем декоративный аффикс для FX
        // ОПТИМИЗАЦИЯ: константный массив вместо создания каждый раз
        if (this.isBoss || this.elite) {
            this.affix = ENEMY_AFFIXES[fastRandomInt(0, 2)];
        }
    }
    
    update(dt, playerX, playerY) {
        if (!this.active) return;
        
        // Dying animation - только тикаем таймер, не двигаемся
        if (this.dying) {
            this.dyingTimer -= dt;
            // Продолжаем применять knockback во время dying
            if (this.knockbackX !== 0 || this.knockbackY !== 0) {
                this.x += this.knockbackX * dt;
                this.y += this.knockbackY * dt;
                this.knockbackX *= 0.85;
                this.knockbackY *= 0.85;
                if (Math.abs(this.knockbackX) < 1) this.knockbackX = 0;
                if (Math.abs(this.knockbackY) < 1) this.knockbackY = 0;
            }
            return; // Не делаем ничего больше пока dying
        }
        
        // Update status effects
        if (this.frozenTimer > 0) {
            this.frozenTimer -= dt;
            if (this.frozenTimer <= 0) {
                this.frozen = false;
            }
        }
        
        if (this.slowTimer > 0) {
            this.slowTimer -= dt;
            if (this.slowTimer <= 0) {
                this.slowEffect = 0;
            }
        }
        
        // Update burn effect (Pyromancer)
        if (this.burning && this.burnTimer > 0) {
            this.burnTimer -= dt;
            this.hp -= this.burnDamage * dt;
            if (this.burnTimer <= 0) {
                this.burning = false;
                this.burnDamage = 0;
            }
        }
        
        // Apply knockback
        if (Math.abs(this.knockbackX) > 0.1 || Math.abs(this.knockbackY) > 0.1) {
            this.x += this.knockbackX * dt * 5;
            this.y += this.knockbackY * dt * 5;
            this.knockbackX *= 0.9;
            this.knockbackY *= 0.9;
        }
        
        // Don't move if frozen
        if (this.frozen) return;
        
        // Move towards player
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const distSq = dx * dx + dy * dy;
        
        if (distSq > 0) {
            const actualSpeed = this.speed * (1 - this.slowEffect);
            const invDist = Utils.fastInvSqrt(Math.max(1e-6, distSq));
            this.vx = dx * invDist * actualSpeed;
            this.vy = dy * invDist * actualSpeed;
            
            this.x += this.vx * dt;
            this.y += this.vy * dt;
        }
        
        // Flash timer
        if (this.flashTimer > 0) {
            this.flashTimer -= dt;
        }
    }
    
    /**
     * Применение силы разделения от других врагов
     * @param {number} pushX - сила отталкивания по X
     * @param {number} pushY - сила отталкивания по Y
     * @param {number} dt - delta time
     */
    applySeparation(pushX, pushY, dt) {
        if (!this.active || this.frozen) return;
        
        // Мягкое отталкивание - не мешает движению к игроку
        const separationStrength = 40;
        this.x += pushX * separationStrength * dt;
        this.y += pushY * separationStrength * dt;
    }
    
    /**
     * Оптимизированное обновление - только движение (для AI throttling)
     */
    updateMovementOnly(dt, playerX, playerY) {
        if (!this.active || this.frozen) return;
        
        // Только базовое движение к игроку
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const distSq = dx * dx + dy * dy;
        
        if (distSq > 0) {
            const actualSpeed = this.speed * (1 - this.slowEffect);
            const invDist = Utils.fastInvSqrt(Math.max(1e-6, distSq));
            this.x += dx * invDist * actualSpeed * dt;
            this.y += dy * invDist * actualSpeed * dt;
        }
    }
    
    takeDamage(damage, knockback = 0.2, knockbackAngle = 0) {
        if (this.dying) return false; // Уже умирает
        
        this.hp -= damage;
        this.flashTimer = 0.1;
        
        // Применяем knockback с учётом сопротивления
        // knockbackResistance: 0 = нет сопротивления, 1 = полное сопротивление
        const resistanceMult = 1 - Math.min(0.9, this.knockbackResistance); // Максимум 90% сопротивления
        const actualKnockback = Math.max(knockback, 0.15) * resistanceMult;
        this.knockbackX = Utils.fastCos(knockbackAngle) * actualKnockback * 320;
        this.knockbackY = Utils.fastSin(knockbackAngle) * actualKnockback * 320;
        
        // Начинаем анимацию смерти
        if (this.hp <= 0 && !this.dying) {
            this.dying = true;
            this.dyingTimer = this.dyingDuration;
            return true; // Сигнал что враг убит (для handleEnemyKill)
        }
        
        return false;
    }
    
    freeze(duration) {
        this.frozen = true;
        this.frozenTimer = duration;
    }
    
    slow(amount, duration) {
        this.slowEffect = Math.max(this.slowEffect, amount);
        this.slowTimer = Math.max(this.slowTimer, duration);
    }
    
    /**
     * Применяет эффект горения к врагу (Пиромант)
     * @param {number} damagePerSecond - урон в секунду
     * @param {number} duration - длительность в секундах
     */
    applyBurn(damagePerSecond, duration) {
        this.burning = true;
        this.burnDamage = Math.max(this.burnDamage || 0, damagePerSecond);
        this.burnTimer = Math.max(this.burnTimer || 0, duration);
    }
    
    draw(ctx, cameraX, cameraY) {
        if (!this.active) return;
        
        const screenX = this.x - cameraX;
        const screenY = this.y - cameraY;
        
        // ОПТИМИЗАЦИЯ #39: Ручное сохранение вместо ctx.save/restore
        const prevAlpha = ctx.globalAlpha;
        const prevShadowBlur = ctx.shadowBlur;
        const prevShadowColor = ctx.shadowColor;
        let prevTransform = null; // Сохраняем трансформацию камеры
        
        // ОПТИМИЗАЦИЯ #48: Кэшируем isBoss || elite в начале draw
        const isBossOrElite = this.isBoss || this.elite;
        
        // ===== DYING ANIMATION =====
        let dyingFlash = false; // ОПТИМИЗАЦИЯ: флаг вместо ctx.filter
        if (this.dying) {
            const progress = 1 - (this.dyingTimer / this.dyingDuration);
            // Сжатие: от 1.0 до 0.3
            const scale = 1 - progress * 0.7;
            // Прозрачность: от 1.0 до 0.0
            ctx.globalAlpha = 1 - progress;
            // Мигание красным (ОПТИМИЗИРОВАНО: без ctx.filter - рисуем оверлей после)
            dyingFlash = (progress * 10 | 0) % 2 === 0;
            // Применяем сжатие - СОХРАНЯЕМ трансформацию камеры перед изменением
            prevTransform = ctx.getTransform();
            ctx.translate(screenX, screenY);
            ctx.scale(scale, scale);
            ctx.translate(-screenX, -screenY);
        }
        
        // Frozen effect - ОПТИМИЗАЦИЯ: убрали ctx.filter (очень медленно!)
        // Вместо hue-rotate используем синюю тонировку
        const isFrozen = this.frozen;
        
        // Burn effect (Pyromancer) - ОПТИМИЗАЦИЯ: упрощённый эффект
        if (this.burning && RENDER_SHADOWS) {
            ctx.shadowColor = '#ff6600';
            ctx.shadowBlur = 15;
        }
        
        // Flash effect
        if (this.flashTimer > 0) {
            ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.5);
        }
        
        // ОПТИМИЗАЦИЯ: Упрощённая аура для elite/boss (без bezier, меньше частиц)
        if (isBossOrElite) {
            const frame = this.animFrame;
            const pulse = 1 + Utils.fastSin(frame * 0.15) * 0.08;
            const size = this.size * pulse;
            
            // Цвет: красный для боссов, синий для элит
            const r = this.isBoss ? 255 : 60;
            const g = this.isBoss ? 60 : 160;
            const b = this.isBoss ? 60 : 255;
            
            // Внешнее свечение (2 слоя вместо 4) - ОПТИМИЗАЦИЯ: rgba()
            ctx.fillStyle = rgba(r, g, b, 0.08);
            ctx.beginPath();
            ctx.arc(screenX, screenY, size * 1.6, 0, TWO_PI);
            ctx.fill();
            
            ctx.fillStyle = rgba(r, g, b, 0.12);
            ctx.beginPath();
            ctx.arc(screenX, screenY, size * 1.25, 0, TWO_PI);
            ctx.fill();
            
            // Частицы (только 4, без glow)
            const particleCount = this.isBoss ? 4 : 3;
            ctx.fillStyle = rgba(r, g, b, 0.5);
            for (let i = 0; i < particleCount; i++) {
                const angle = frame * 0.03 + i * (TWO_PI / particleCount);
                const dist = size * 1.3;
                const px = screenX + Utils.fastCos(angle) * dist;
                const py = screenY + Utils.fastSin(angle) * dist * 0.7;
                ctx.beginPath();
                ctx.arc(px, py, 2, 0, TWO_PI);
                ctx.fill();
            }
        }

        // ОПТИМИЗАЦИЯ: Elemental affix аура (упрощено - 3 частицы, без glow)
        if (this.affix) {
            const frame = this.animFrame;
            const size = this.size * 1.2;
            
            // Определяем цвет по типу аффикса
            let pColor;
            if (this.affix === 'burning') pColor = 'rgba(255,120,40,0.7)';
            else if (this.affix === 'frost') pColor = 'rgba(140,200,255,0.7)';
            else pColor = 'rgba(200,220,255,0.8)';
            
            // 3 частицы вместо 6
            ctx.fillStyle = pColor;
            for (let i = 0; i < 3; i++) {
                const angle = frame * 0.05 + i * (TWO_PI / 3);
                const dist = size;
                const px = screenX + Utils.fastCos(angle) * dist;
                const py = screenY + Utils.fastSin(angle) * dist * 0.6;
                ctx.beginPath();
                ctx.arc(px, py, 3, 0, TWO_PI);
                ctx.fill();
            }
        }

        // Статусы: заморозка/замедление — ОПТИМИЗИРОВАНО: без save/restore
        if (this.frozen) {
            ctx.strokeStyle = 'rgba(140,200,255,0.6)';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(screenX, screenY, this.size * 1.2, 0, TWO_PI);
            ctx.stroke();
        } else if (this.slowEffect > 0) {
            ctx.strokeStyle = 'rgba(180,120,255,0.45)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(screenX, screenY, this.size * 1.1, 0, TWO_PI);
            ctx.stroke();
        }

        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
        ctx.beginPath();
        ctx.ellipse(screenX, screenY + this.size, this.size * 0.6, this.size * 0.2, 0, 0, TWO_PI);
        ctx.fill();
        
        // Boss/Elite glow (ОПТИМИЗАЦИЯ: используем setShadowBlur)
        if (this.isBoss) {
            ctx.shadowColor = '#ff0000';
            setShadowBlur(ctx, 30);
        } else if (this.elite) {
            ctx.shadowColor = '#0088ff';
            setShadowBlur(ctx, 15);
        }
        
        // Determine sprite type based on enemy icon
        const spriteScale = this.size / 14;
        const frame = this.animFrame;
        
        // ОПТИМИЗИРОВАНО: lookup table вместо 20 if/else (360k сравнений/сек -> 1 lookup)
        // Приоритет: type > icon lookup > skeleton
        let spriteType = this.type || ICON_TO_SPRITE[this.icon] || 'skeleton';
        
        // Особые случаи с дополнительными условиями
        if (this.icon === '🗿' && this.type !== 'golem') spriteType = 'gargoyle';
        
        // Draw sprite
        if (this.isBoss) {
            // Определяем тип босса по ID, имени или иконке
            let bossType = 'giantSkeleton'; // default
            
            // По ID типа
            if (this.type === 'giantBlueVenus' || this.icon === '🌸') bossType = 'giantBlueVenus';
            else if (this.type === 'stalker' || this.icon === '👁️') bossType = 'stalker';
            else if (this.type === 'giantCrab' || this.icon === '🦀') bossType = 'giantCrab';
            else if (this.type === 'death' || this.icon === '💀' || this.name?.includes('Death') || this.name?.includes('Reaper')) bossType = 'death';
            else if (this.icon === '🦇') bossType = 'giantBat';
            else if (this.type === 'directorMortis') bossType = 'directorMortis';
            
            spriteManager.drawBoss(ctx, bossType, screenX, screenY, spriteScale, frame);
        } else {
            // Используем атлас для врагов для ускорения отрисовки
            spriteManager.drawEnemyFromAtlas(ctx, spriteType, screenX, screenY, spriteScale, frame);
        }
        
        // ОПТИМИЗАЦИЯ: Frozen эффект без ctx.filter (синяя тонировка поверх)
        if (isFrozen) {
            ctx.globalAlpha = 0.4;
            ctx.fillStyle = '#80d0ff';
            ctx.beginPath();
            ctx.arc(screenX, screenY, this.size * 0.9, 0, TWO_PI);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        
        // ОПТИМИЗАЦИЯ: Dying flash без ctx.filter (красный оверлей поверх)
        if (dyingFlash) {
            ctx.globalAlpha = 0.4;
            ctx.fillStyle = '#ff4444';
            ctx.beginPath();
            ctx.arc(screenX, screenY, this.size * 0.9, 0, TWO_PI);
            ctx.fill();
        }
        
        // ОПТИМИЗАЦИЯ #39: Ручное восстановление вместо ctx.restore()
        ctx.globalAlpha = prevAlpha;
        ctx.shadowBlur = 0;
        ctx.shadowColor = 'transparent';
        // ИСПРАВЛЕНО: восстанавливаем СОХРАНЁННУЮ трансформацию камеры, а не сбрасываем в identity
        if (prevTransform) {
            ctx.setTransform(prevTransform);
        }
        
        // HP бары боссов и элитных мобов - ОТКЛЮЧЕНЫ по запросу
        // if (isBossOrElite && this.hp < this.maxHp) {
        //     const barWidth = this.size * 2;
        //     const barHeight = 4;
        //     const barX = screenX - barWidth / 2;
        //     const barY = screenY - this.size - 10;
        //     ctx.fillStyle = '#333';
        //     ctx.fillRect(barX, barY, barWidth, barHeight);
        //     ctx.fillStyle = this.isBoss ? '#ff0000' : '#0088ff';
        //     ctx.fillRect(barX, barY, barWidth * (this.hp / this.maxHp), barHeight);
        // }
    }
}

// XP Gem class
class XPGem {
    constructor() {
        this.reset();
    }
    
    reset() {
        this.x = 0;
        this.y = 0;
        this.value = 1;
        this.size = 8;
        this.active = false;
        this.attracting = false;
        this.color = '#44aaff';
    }
    
    init(x, y, value) {
        this.x = x;
        this.y = y;
        this.value = value;
        this.active = true;
        
        // Color based on value
        if (value >= 50) {
            this.color = '#ff4444';
            this.size = 14;
        } else if (value >= 20) {
            this.color = '#44ff44';
            this.size = 12;
        } else if (value >= 5) {
            this.color = '#44aaff';
            this.size = 10;
        } else {
            this.color = '#8888ff';
            this.size = 8;
        }
    }
    
    update(dt, playerX, playerY, magnetRange) {
        if (!this.active) return 0;
        
        // ОПТИМИЗАЦИЯ: distanceSq для сравнения
        const dx = playerX - this.x;
        const dy = playerY - this.y;
        const distSq = dx * dx + dy * dy;
        const magnetRangeSq = magnetRange * magnetRange;
        
        // Check pickup FIRST (20^2 = 400)
        if (distSq < 400) {
            this.active = false;
            return this.value;
        }
        
        // Attract to player
        if (distSq < magnetRangeSq || this.attracting) {
            this.attracting = true;
            const speed = 400;
            const invLen = Utils.fastInvSqrt(Math.max(1e-6, distSq));
            
            this.x += dx * invLen * speed * dt;
            this.y += dy * invLen * speed * dt;
        }
        
        return 0;
    }
    
    draw(ctx, cameraX, cameraY, showBeam = true) {
        if (!this.active) return;
        
        // Integer координаты
        const screenX = (this.x - cameraX) | 0;
        const screenY = (this.y - cameraY) | 0;
        
        // Use sprite system
        const sprite = spriteManager.getPickupSprite('xpGem', this.value);
        if (sprite) {
            const scale = this.size / 12;
            const size = (SPRITE_SIZE * scale) | 0;
            ctx.drawImage(sprite, screenX - (size >> 1), screenY - (size >> 1), size, size);

            // Луч редкости — ОПТИМИЗИРОВАНО: простая линия вместо градиента
            if (showBeam && this.value >= 20) {
                const beamColor = this.value >= 50 ? '#ff6666' : '#66aaff';
                ctx.globalAlpha = 0.4;
                ctx.strokeStyle = beamColor;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(screenX, screenY - 25);
                ctx.lineTo(screenX, screenY + 5);
                ctx.stroke();
                ctx.globalAlpha = 1;
            }
        }
    }
}

// Gold Coin class
class GoldCoin {
    constructor() {
        this.reset();
    }
    
    reset() {
        this.x = 0;
        this.y = 0;
        this.value = 1;
        this.size = 10;
        this.active = false;
        this.lifetime = 30;
    }
    
    init(x, y, value) {
        this.x = x;
        this.y = y;
        this.value = value;
        this.active = true;
        this.lifetime = 30;
    }
    
    update(dt, playerX, playerY) {
        if (!this.active) return 0;
        
        this.lifetime -= dt;
        if (this.lifetime <= 0) {
            this.active = false;
            return 0;
        }
        
        // ОПТИМИЗАЦИЯ: distanceSq (30^2 = 900)
        const distSq = Utils.distanceSq(this.x, this.y, playerX, playerY);
        if (distSq < 900) {
            this.active = false;
            return this.value;
        }
        
        return 0;
    }
    
    draw(ctx, cameraX, cameraY) {
        if (!this.active) return;
        
        // Integer координаты
        const screenX = (this.x - cameraX) | 0;
        const screenY = (this.y - cameraY) | 0;
        
        // Blinking when about to expire — оптимизировано
        if (this.lifetime < 5 && ((this.lifetime * 4) | 0) & 1) {
            return;
        }
        
        // Use sprite system
        const sprite = spriteManager.getPickupSprite('goldCoin');
        if (sprite) {
            const scale = this.size / 10;
            const size = (SPRITE_SIZE * scale) | 0;
            ctx.drawImage(sprite, screenX - (size >> 1), screenY - (size >> 1), size, size);
            // Убрали градиентный луч — экономия CPU
        }
    }
}

// Chest class
class Chest {
    // Static sprite cache for chest sprites
    static spriteCache = new Map();
    
    constructor() {
        this.reset();
    }
    
    reset() {
        this.x = 0;
        this.y = 0;
        this.active = false;
        this.isEvolution = false;
        this.size = 25;
    }
    
    init(x, y, isEvolution = false) {
        this.x = x;
        this.y = y;
        this.active = true;
        this.isEvolution = isEvolution;
    }
    
    update(dt, playerX, playerY) {
        if (!this.active) return false;
        
        // ОПТИМИЗАЦИЯ: distanceSq (40^2 = 1600)
        const distSq = Utils.distanceSq(this.x, this.y, playerX, playerY);
        if (distSq < 1600) {
            this.active = false;
            return true;
        }
        
        return false;
    }
    
    draw(ctx, cameraX, cameraY) {
        if (!this.active) return;
        
        const screenX = this.x - cameraX;
        const screenY = this.y - cameraY;
        
        // Use sprite for chest (static cache)
        const key = this.isEvolution ? 'chest_evo' : 'chest';
        let sprite = Chest.spriteCache.get(key);
        
        if (!sprite) {
            sprite = document.createElement('canvas');
            sprite.width = SPRITE_SIZE;
            sprite.height = SPRITE_SIZE;
            const sctx = sprite.getContext('2d');
            if (!sctx) return; // FIX: null check for canvas context
            sctx.imageSmoothingEnabled = false;
            PICKUP_SPRITES.chest.draw(sctx, SPRITE_SIZE, SPRITE_SIZE, this.isEvolution);
            Chest.spriteCache.set(key, sprite);
        }
        
        const scale = this.size / 14;
        ctx.drawImage(sprite, 
            screenX - SPRITE_SIZE * scale / 2, 
            screenY - SPRITE_SIZE * scale / 2, 
            SPRITE_SIZE * scale, 
            SPRITE_SIZE * scale);
    }
}

// Particle class
class Particle {
    constructor() {
        this.reset();
    }
    
    reset() {
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.color = '#fff';
        this.size = 3;
        this.lifetime = 0.5;
        this.maxLifetime = 0.5;
        this.active = false;
        this.isBlood = false;
        this.splatSeed = 0; // Для уникальности splat формы
    }
    
    init(x, y, color, size, speed, lifetime) {
        this.x = x;
        this.y = y;
        const angle = Utils.random(0, TWO_PI);
        this.vx = Utils.fastCos(angle) * speed;
        this.vy = Utils.fastSin(angle) * speed;
        this.color = color;
        this.size = size;
        this.lifetime = lifetime;
        this.maxLifetime = lifetime;
        this.active = true;
        // ОПТИМИЗИРОВАНО: O(1) проверка через Set вместо 20+ сравнений
        this.isBlood = BLOOD_COLOR_SET.has(color);
        this.splatSeed = (fastRandom() * 1000) | 0;
    }
    
    update(dt) {
        if (!this.active) return;
        
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        this.vy += 200 * dt; // Gravity
        this.lifetime -= dt;
        
        if (this.lifetime <= 0) {
            this.active = false;
        }
    }
    
    draw(ctx, cameraX, cameraY) {
        if (!this.active) return;
        
        const screenX = this.x - cameraX;
        const screenY = this.y - cameraY;
        const alpha = this.lifetime / this.maxLifetime;
        
        ctx.globalAlpha = alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(screenX, screenY, this.size * alpha, 0, TWO_PI);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}
