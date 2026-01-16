/**
 * ============================================================================
 * WEAPONS SYSTEM - СИСТЕМА ОРУЖИЯ И СНАРЯДОВ
 * ============================================================================
 * 
 * Этот модуль отвечает за:
 * 
 * ОРУЖИЕ:
 * - Базовое: Magic Wand, Knife, Whip, Axe, Cross, King Bible, Fire Wand, Garlic
 * - Эволюции: Holy Wand, Thousand Edge, Bloody Tear, Death Spiral, Heaven Sword...
 * - Уровни улучшения (1-8)
 * - Кулдауны и автоматическая атака
 * 
 * СНАРЯДЫ (Projectile):
 * - Прямолетящие (Magic Wand, Knife)
 * - Вращающиеся (Axe, Cross)
 * - Орбитальные (King Bible, Peachone)
 * - Зоны урона (Garlic, Santa Water)
 * - Цепные (Lightning Ring)
 * 
 * ВИЗУАЛЬНЫЕ ЭФФЕКТЫ:
 * - Уникальные анимации для каждого типа оружия
 * - Огненные, ледяные, молниевые эффекты
 * - Trail эффекты для движущихся снарядов
 * - Particle системы при попадании
 * 
 * ОПТИМИЗАЦИИ:
 * - Object Pool для снарядов (избегаем new/GC)
 * - Кэш градиентов и цветов
 * - Batch рендеринг однотипных снарядов
 * 
 * @fileoverview Система оружия и боевых механик
 * @author Magic Baser Team
 */

// ===== VAMPIRE SURVIVORS - WEAPONS SYSTEM =====
// Система оружия и снарядов
// Управляет всеми типами оружия, их эволюциями и визуальными эффектами
// Включает уникальные анимации для каждого типа оружия
// Использует глобальные RENDER_SHADOWS и setShadowBlur из utils.js

// Кэш радиальных градиентов для эффектов (огонь, вода, ауры)
const weaponGradientCache = new Map();
const WEAPON_GRADIENT_CACHE_MAX = 200; // FIX: Лимит размера кэша

// ОПТИМИЗАЦИЯ: константы для setLineDash (избегаем создания массивов каждый вызов)
const DASH_EMPTY = [];
const DASH_8_4 = [8, 4];
const DASH_8_12 = [8, 12];
const DASH_6_4 = [6, 4];
const DASH_12_6 = [12, 6];

// ОПТИМИЗАЦИЯ: используем глобальные константы PI, HALF_PI, QUARTER_PI из utils.js

// ОПТИМИЗАЦИЯ: кэш частых цветов
const COLOR_CACHE_WEAPON = new Map();
const COLOR_CACHE_WEAPON_MAX = 500; // FIX: Лимит размера кэша
const cachedRgba = (r, g, b, a) => {
    const key = (r << 24) | (g << 16) | (b << 8) | ((a * 100) | 0);
    let c = COLOR_CACHE_WEAPON.get(key);
    if (!c) {
        c = `rgba(${r},${g},${b},${a})`;
        // FIX: Очищаем кэш если он слишком большой
        if (COLOR_CACHE_WEAPON.size >= COLOR_CACHE_WEAPON_MAX) {
            COLOR_CACHE_WEAPON.clear();
        }
        COLOR_CACHE_WEAPON.set(key, c);
    }
    return c;
};
const getRadialGradientCached = (key, factory) => {
    let g = weaponGradientCache.get(key);
    if (!g) {
        g = factory();
        // FIX: Очищаем кэш если он слишком большой
        if (weaponGradientCache.size >= WEAPON_GRADIENT_CACHE_MAX) {
            weaponGradientCache.clear();
        }
        weaponGradientCache.set(key, g);
    }
    return g;
};

/**
 * Базовый класс снаряда
 * Обрабатывает движение, коллизии и отрисовку снарядов
 * Поддерживает различные типы: обычные, брошенные, орбитальные, зоны урона
 * @class Projectile
 */
class Projectile {
    constructor() {
        this.reset();
    }
    
    reset() {
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.damage = 10;
        this.size = 10;
        this.pierce = 1;
        this.pierceCount = 0;
        this.knockback = 0;
        this.lifetime = 5;
        this.active = false;
        this.type = 'projectile';
        this.icon = '⚪';
        // ОПТИМИЗАЦИЯ: Array вместо Set (быстрее для малых коллекций)
        this._hitEnemyIds = this._hitEnemyIds || [];
        this._hitEnemyIds.length = 0;
        this.weapon = null;
        this.weaponId = ''; // ИСПРАВЛЕНИЕ: очищаем weaponId при reset
        this.angle = 0;
        this.rotationSpeed = 0;
        this.orbitAngle = 0;
        this.orbitRadius = 0;
        this.orbitSpeed = 0;
        this.ownerX = 0;
        this.ownerY = 0;
        this.returning = false;
        this.bounces = 0;
        this.maxBounces = 10;
    }
    
    init(weapon, x, y, angle, playerStats) {
        // ИСПРАВЛЕНИЕ: Копируем weaponId вместо хранения ссылки на переиспользуемый объект
        this.weaponId = weapon.id || '';
        this.weapon = null; // Больше не храним ссылку
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.ownerX = x;
        this.ownerY = y;
        
        const speed = (weapon.speed || 300) * (playerStats.projectileSpeed || 1);
        this.vx = Utils.fastCos(angle) * speed;
        this.vy = Utils.fastSin(angle) * speed;
        
        this.damage = weapon.damage * playerStats.might;
        this.size = (weapon.size || 15) * playerStats.area;
        this.pierce = weapon.pierce || 1;
        this.pierceCount = 0;
        this.knockback = weapon.knockback || 0.15; // Small base knockback
        this.lifetime = (weapon.duration || 3) * playerStats.duration;
        this.type = weapon.type;
        this.icon = weapon.icon;
        this.active = true;
        this._hitEnemyIds.length = 0; // ОПТИМИЗАЦИЯ: очистка массива
        this.returning = false;
        this.bounces = 0;
        this.lifesteal = weapon.lifesteal || 0;
        this.critChance = weapon.critChance || 0;
    }
    
    initOrbit(weapon, ownerX, ownerY, orbitIndex, totalOrbits, playerStats, angleOffset = 0) {
        // ИСПРАВЛЕНИЕ: Копируем weaponId
        this.weaponId = weapon.id || '';
        this.weapon = null;
        this.ownerX = ownerX;
        this.ownerY = ownerY;
        
        // ИСПРАВЛЕНИЕ: добавляем angleOffset для разных птиц
        this.orbitAngle = (TWO_PI / totalOrbits) * orbitIndex + angleOffset;
        this.orbitRadius = 80 * playerStats.area;
        this.orbitSpeed = (weapon.speed || 200) * 0.02;
        
        this.x = ownerX + Utils.fastCos(this.orbitAngle) * this.orbitRadius;
        this.y = ownerY + Utils.fastSin(this.orbitAngle) * this.orbitRadius;
        
        this.damage = weapon.damage * playerStats.might;
        this.size = (weapon.size || 20) * playerStats.area;
        this.pierce = 999;
        this.knockback = weapon.knockback || 0.15; // Small base knockback
        this.lifetime = (weapon.duration || 3) * playerStats.duration;
        this.type = 'orbit';
        this.icon = weapon.icon;
        this.active = true;
        this._hitEnemyIds.length = 0; // ОПТИМИЗАЦИЯ: очистка массива
    }
    
    initZone(weapon, x, y, playerStats, followOwner = false) {
        // ИСПРАВЛЕНИЕ: Копируем weaponId
        this.weaponId = weapon.id || '';
        this.weapon = null;
        this.x = x;
        this.y = y;
        this.vx = 0;
        this.vy = 0;
        
        this.damage = weapon.damage * playerStats.might;
        // Use weapon.size if provided, otherwise default to 50
        this.size = (weapon.size || 50) * playerStats.area;
        this.pierce = 999;
        this.lifetime = (weapon.duration || 2) * playerStats.duration;
        this.type = 'zone';
        this.icon = weapon.icon;
        this.active = true;
        this._hitEnemyIds.length = 0; // ОПТИМИЗАЦИЯ: очистка массива
        this.damageInterval = 0.3;
        this.damageTimer = 0;
        this.followOwner = followOwner; // Следует ли за игроком
    }
    
    update(dt, ownerX, ownerY, canvasWidth, canvasHeight) {
        if (!this.active) return;
        
        this.ownerX = ownerX;
        this.ownerY = ownerY;
        this.lifetime -= dt;
        
        if (this.lifetime <= 0) {
            this.active = false;
            return;
        }
        
        switch (this.type) {
            case 'projectile':
            case 'thrown':
            case 'chaos':  // Chaos axes fly straight in random direction
                this.x += this.vx * dt;
                this.y += this.vy * dt;
                
                // Chaos axes spin continuously
                if (this.type === 'chaos' && this.spin) {
                    this.angle += this.spin * dt;
                }
                
                // Thrown arcs upward then down
                if (this.type === 'thrown') {
                    this.vy += 400 * dt; // Gravity
                }
                
                // Rotation for visual
                this.angle += 10 * dt;
                break;
                
            case 'boomerang':
                if (!this.returning) {
                    this.x += this.vx * dt;
                    this.y += this.vy * dt;
                    
                    // Slow down
                    this.vx *= 0.98;
                    this.vy *= 0.98;
                    
                    // Return when slow enough
                    if (Math.abs(this.vx) < 50 && Math.abs(this.vy) < 50) {
                        this.returning = true;
                        this._hitEnemyIds.length = 0; // ОПТИМИЗАЦИЯ: очистка массива
                    }
                } else {
                    // Return to owner
                    const dx = ownerX - this.x;
                    const dy = ownerY - this.y;
                    const distSq = dx * dx + dy * dy;
                    
                    if (distSq > 0) {
                        const invDist = Utils.fastInvSqrt(Math.max(1e-6, distSq));
                        const speed = 400;
                        this.vx = dx * invDist * speed;
                        this.vy = dy * invDist * speed;
                        this.x += this.vx * dt;
                        this.y += this.vy * dt;
                    }
                    
                    // Deactivate when returned
                    if (distSq < 900) { // 30^2
                        this.active = false;
                    }
                }
                
                this.angle += 15 * dt;
                break;
                
            case 'orbit':
                this.orbitAngle += this.orbitSpeed * dt;
                this.x = ownerX + Utils.fastCos(this.orbitAngle) * this.orbitRadius;
                this.y = ownerY + Utils.fastSin(this.orbitAngle) * this.orbitRadius;
                this.angle = this.orbitAngle;
                break;
                
            case 'bounce':
                this.x += this.vx * dt;
                this.y += this.vy * dt;
                
                // Bounce off screen edges (relative to owner)
                const halfWidth = canvasWidth / 2 + 100;
                const halfHeight = canvasHeight / 2 + 100;
                
                if (this.x < ownerX - halfWidth || this.x > ownerX + halfWidth) {
                    this.vx *= -1;
                    this.x = Utils.clamp(this.x, ownerX - halfWidth, ownerX + halfWidth);
                    this.bounces++;
                }
                if (this.y < ownerY - halfHeight || this.y > ownerY + halfHeight) {
                    this.vy *= -1;
                    this.y = Utils.clamp(this.y, ownerY - halfHeight, ownerY + halfHeight);
                    this.bounces++;
                }
                
                if (this.bounces > this.maxBounces) {
                    this.active = false;
                }
                break;
                
            case 'zone':
                // Zones follow owner if flagged (garlic, aura abilities)
                if (this.followOwner) {
                    this.x = ownerX;
                    this.y = ownerY;
                }
                // Deal periodic damage
                this.damageTimer -= dt;
                if (this.damageTimer <= 0) {
                    this.damageTimer = this.damageInterval;
                    this._hitEnemyIds.length = 0; // ОПТИМИЗАЦИЯ: очистка массива
                }
                break;
        }
    }
    
    canHit(enemy) {
        // ОПТИМИЗАЦИЯ: Array + indexOf вместо Set.has (быстрее для <20 элементов)
        if (this._hitEnemyIds.indexOf(enemy) !== -1) return false;
        if (this.pierceCount >= this.pierce) return false;
        return true;
    }
    
    hit(enemy) {
        this._hitEnemyIds.push(enemy); // ОПТИМИЗАЦИЯ: push вместо Set.add
        this.pierceCount++;
        
        if (this.pierceCount >= this.pierce && this.pierce < 999) {
            this.active = false;
        }
    }
    
    /**
     * Отрисовка снаряда с уникальной анимацией
     * @param {CanvasRenderingContext2D} ctx - контекст рисования
     * @param {number} cameraX - смещение камеры X
     * @param {number} cameraY - смещение камеры Y
     * @param {number} frame - номер кадра для анимации
     * @param {boolean} simplified - упрощённый режим при высокой нагрузке
     */
    draw(ctx, cameraX, cameraY, frame = 0, simplified = false) {
        if (!this.active) return;
        
        const screenX = this.x - cameraX;
        const screenY = this.y - cameraY;
        
        // ОПТИМИЗАЦИЯ: упрощённый рендер при высокой нагрузке
        if (simplified) {
            // Простой круг с цветом оружия
            ctx.fillStyle = this.color || '#fff';
            ctx.globalAlpha = 0.8;
            ctx.beginPath();
            ctx.arc(screenX, screenY, this.size * 0.5, 0, TWO_PI);
            ctx.fill();
            ctx.globalAlpha = 1;
            return;
        }
        
        // Нужен save/restore для сохранения трансформации камеры
        ctx.save();
        ctx.translate(screenX, screenY);
        
        // Получаем ID оружия для определения анимации
        // ИСПРАВЛЕНИЕ: Используем сохранённый weaponId вместо ссылки на переиспользуемый объект
        const weaponId = this.weaponId || '';
        
        // ===== УНИКАЛЬНЫЕ АНИМАЦИИ ДЛЯ КАЖДОГО ТИПА ОРУЖИЯ =====
        
        // ПЛЕТЬ - волнообразное движение
        if (weaponId === 'whip' || weaponId === 'bloodyTear') {
            this.drawWhipAnimation(ctx, frame, weaponId === 'bloodyTear');
        }
        // НОЖ - вращающийся нож с шлейфом
        else if (weaponId === 'knife' || weaponId === 'thousandEdge') {
            this.drawKnifeAnimation(ctx, frame);
        }
        // ОГНЕННЫЙ ШАР - пульсирующее пламя с частицами
        else if (weaponId === 'fireWand' || weaponId === 'hellfire') {
            this.drawFireballAnimation(ctx, frame, weaponId === 'hellfire');
        }
        // СВЯТАЯ ВОДА - капли с брызгами
        else if (weaponId === 'santaWater' || weaponId === 'laBorra') {
            this.drawHolyWaterAnimation(ctx, frame);
        }
        // КРЕСТ - вращающийся крест со свечением
        else if (weaponId === 'cross' || weaponId === 'heavenSword') {
            this.drawCrossAnimation(ctx, frame, weaponId === 'heavenSword');
        }
        // ТОПОР - дуговое вращение
        else if (weaponId === 'axe' || weaponId === 'deathSpiral') {
            this.drawAxeAnimation(ctx, frame);
        }
        // CHAOS AXE - красные топоры Red Death
        else if (weaponId === 'chaosAxe') {
            this.drawChaosAxeAnimation(ctx, frame);
        }
        // МАГИЯ - спиральные орбы
        else if (weaponId === 'magicWand' || weaponId === 'holyWand') {
            this.drawMagicAnimation(ctx, frame, weaponId === 'holyWand');
        }
        // МОЛНИЯ - электрические разряды
        else if (weaponId === 'lightningRing' || weaponId === 'thunderLoop') {
            this.drawLightningAnimation(ctx, frame);
        }
        // КНИГИ - вращающиеся страницы
        else if (weaponId === 'kingBible' || weaponId === 'unholyVespers') {
            this.drawBibleAnimation(ctx, frame, weaponId === 'unholyVespers');
        }
        // РУНЫ - неоновые осколки
        else if (weaponId === 'runetracer' || weaponId === 'noFuture') {
            this.drawRunetracerAnimation(ctx, frame, weaponId === 'noFuture');
        }
        // ПТИЦЫ - перья/орбы
        else if (weaponId === 'peachone' || weaponId === 'ebonyWings' || weaponId === 'vandalier') {
            this.drawBirdAnimation(ctx, frame, weaponId);
        }
        // Пентаграмма - взрыв звезды
        else if (weaponId === 'pentagram' || weaponId === 'gorgeousMoon') {
            this.drawPentagramAnimation(ctx, frame, weaponId === 'gorgeousMoon');
        }
        // ЧЕСНОК - пульсирующая аура
        else if (weaponId === 'garlic' || weaponId === 'soulEater') {
            this.drawGarlicAnimation(ctx, frame, weaponId === 'soulEater');
        }
        // ОРБИТЫ - светящиеся сферы
        else if (this.type === 'orbit') {
            this.drawOrbitAnimation(ctx, frame);
        }
        // ЗОНЫ - эффекты области
        else if (this.type === 'zone') {
            this.drawZoneAnimation(ctx, frame);
        }
        // ПО УМОЛЧАНИЮ - базовый снаряд
        else {
            this.drawDefaultProjectile(ctx, frame);
        }
        
        ctx.restore();
    }
    
    /**
     * Анимация плети - волнообразные сегменты с трейлом и частицами
     */
    drawWhipAnimation(ctx, frame, isBloody) {
        // ОПТИМИЗАЦИЯ: уменьшено количество сегментов и эффектов
        const segments = 8; // Уменьшено с 12
        const size = Math.min(this.size, 80); // Ограничение размера плети
        const segmentLength = size / segments;
        const waveAmplitude = 8 + Utils.fastSin(frame * 0.15) * 3;
        const color = isBloody ? '#cc0000' : '#8b4513';
        const glowColor = isBloody ? '#ff0000' : '#ffaa00';
        
        // ===== ТРЕЙЛ (1 вместо 3) =====
        ctx.globalAlpha = 0.25;
        ctx.strokeStyle = isBloody ? '#ff3333' : '#d4a56a';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-size / 2, 0);
        for (let i = 1; i <= segments; i++) {
            const x = -size / 2 + i * segmentLength;
            const wave = Utils.fastSin((frame - 4) * 0.5 + i * 0.9) * waveAmplitude * (i / segments);
            ctx.lineTo(x, wave);
        }
        ctx.stroke();
        
        // ===== ОСНОВНАЯ ПЛЕТЬ =====
        ctx.globalAlpha = 1;
        ctx.shadowColor = glowColor;
        setShadowBlur(ctx, 10); // Уменьшено с 18
        
        ctx.strokeStyle = color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-size / 2, 0);
        for (let i = 1; i <= segments; i++) {
            const x = -size / 2 + i * segmentLength;
            const wave = Utils.fastSin(frame * 0.5 + i * 0.9) * waveAmplitude * (i / segments);
            ctx.lineTo(x, wave);
        }
        ctx.stroke();
        
        // ===== СВЕЧЕНИЕ НА КОНЧИКЕ =====
        const endX = size / 2;
        const endWave = Utils.fastSin(frame * 0.5 + segments * 0.9) * waveAmplitude;
        
        ctx.fillStyle = isBloody ? '#ff4444' : '#ffcc44';
        ctx.beginPath();
        ctx.arc(endX, endWave, 5, 0, TWO_PI);
        ctx.fill();
        
        // ===== ИСКРЫ (3 вместо 4-6) =====
        ctx.fillStyle = isBloody ? '#ff8888' : '#ffdd88';
            for (let i = 0; i < 3; i++) {
            const sparkAngle = frame * 0.3 + i * (TWO_PI / 3);
            const sparkDist = 8;
            ctx.globalAlpha = 0.7;
                ctx.beginPath();
            ctx.arc(endX + Utils.fastCos(sparkAngle) * sparkDist, endWave + Utils.fastSin(sparkAngle) * sparkDist, 2, 0, TWO_PI);
                ctx.fill();
            }
        
        ctx.globalAlpha = 1;
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация ножа - вращение с шлейфом
     */
    drawKnifeAnimation(ctx, frame) {
        // ОПТИМИЗАЦИЯ: уменьшен шлейф и shadowBlur
        ctx.rotate(this.angle + frame * 0.32);
        const size = Math.min(this.size, 50); // Ограничение размера ножа

        // Шлейф (2 вместо 4)
        ctx.fillStyle = '#bbbbbb';
        for (let i = 2; i > 0; i--) {
            ctx.globalAlpha = 0.15 - i * 0.05;
            ctx.beginPath();
            ctx.moveTo(-size / 2 - i * 5, 0);
            ctx.lineTo(size / 2 - i * 4, -4);
            ctx.lineTo(size / 2 - i * 4, 4);
            ctx.closePath();
            ctx.fill();
        }

        ctx.globalAlpha = 1;
        ctx.shadowColor = '#d8f3ff';
        setShadowBlur(ctx, 6); // Уменьшено с 10

        // Клинок
        ctx.fillStyle = '#e8e8e8';
        ctx.beginPath();
        ctx.moveTo(-size / 2, 0);
        ctx.lineTo(size / 2 + 3, -5);
        ctx.lineTo(size / 2 + 8, 0);
        ctx.lineTo(size / 2 + 3, 5);
        ctx.closePath();
        ctx.fill();

        // Блик
        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-size / 3, -1);
        ctx.lineTo(size / 2 + 6, -2);
        ctx.stroke();

        // Рукоять
        ctx.fillStyle = '#3b2a1c';
        ctx.fillRect(-size / 2 - 9, -3.5, 9, 7);
        
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация огненного шара - пульсация, языки пламени и частицы
     */
    drawFireballAnimation(ctx, frame, isHellfire) {
        // ОПТИМИЗАЦИЯ: уменьшены элементы для производительности
        const pulse = 1 + Utils.fastSin(frame * 0.25) * 0.22;
        const size = Math.min(this.size, 50); // Ограничение размера огненного шара
        const baseColor = isHellfire ? '#9b00c8' : '#ff5a00';
        const midColor = isHellfire ? '#ff33ff' : '#ffb200';
        const coreColor = isHellfire ? '#ffe6ff' : '#fff6c2';

        // ===== ВНЕШНЕЕ СВЕЧЕНИЕ (уменьшено с 35 до 15) =====
        ctx.shadowColor = midColor;
        setShadowBlur(ctx, 15);
        
        // ===== ЯЗЫКИ ПЛАМЕНИ (4 вместо 8) =====
        for (let flame = 0; flame < 4; flame++) {
            const flamePhase = (frame * 0.15 + flame * 0.8) % TWO_PI;
            const flameLen = size * (1.3 + Utils.fastSin(flamePhase) * 0.4);
            const flameWidth = size * (0.25 - flame * 0.04);
            const flameY = Utils.fastSin(frame * 0.4 + flame * 1.6) * 5;
            
            ctx.globalAlpha = 0.5 - flame * 0.1;
            ctx.fillStyle = flame % 2 === 0 ? baseColor : midColor;
            
            ctx.beginPath();
            ctx.moveTo(0, flameY);
            ctx.quadraticCurveTo(-flameLen * 0.5, flameY + flameWidth, -flameLen, flameY);
            ctx.quadraticCurveTo(-flameLen * 0.5, flameY - flameWidth, 0, flameY);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // ===== ПУЛЬСИРУЮЩЕЕ ЯДРО (без дополнительного ореола) =====
        const sizePulse = size * pulse;
        const gradKey = `fireball_core_${isHellfire}_${Math.round(sizePulse)}`;
        const gradient = getRadialGradientCached(gradKey, () => {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * pulse);
            g.addColorStop(0, coreColor);
            g.addColorStop(0.3, midColor);
            g.addColorStop(0.7, baseColor);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            return g;
        });
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, sizePulse, 0, TWO_PI);
        ctx.fill();

        // ===== БЕЛОЕ ГОРЯЧЕЕ ЯДРО =====
            ctx.fillStyle = coreColor;
            ctx.beginPath();
        ctx.arc(0, 0, sizePulse * 0.25, 0, TWO_PI);
            ctx.fill();

        // ===== ВРАЩАЮЩИЕСЯ ИСКРЫ (БАТЧИНГ: один path для всех) =====
        ctx.fillStyle = coreColor;
        ctx.globalAlpha = 0.8;
        const sparkDist = sizePulse * 0.6;
        const frameAngle = frame * 0.25;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            const sparkAngle = frameAngle + i * HALF_PI; // TWO_PI/4 = HALF_PI
            ctx.moveTo(Utils.fastCos(sparkAngle) * sparkDist + 2.5, Utils.fastSin(sparkAngle) * sparkDist);
            ctx.arc(Utils.fastCos(sparkAngle) * sparkDist, Utils.fastSin(sparkAngle) * sparkDist, 2.5, 0, TWO_PI);
        }
        ctx.fill();
        ctx.globalAlpha = 1;
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация святой воды - лужа с волнами, брызгами и паром
     */
    drawHolyWaterAnimation(ctx, frame) {
        // ОПТИМИЗАЦИЯ: сильно уменьшено количество элементов
        const pulse = 1 + Utils.fastSin(frame * 0.2) * 0.08;
        const size = Math.min(this.size, 60); // Ограничение размера святой воды
        
        ctx.shadowColor = '#66ccff';
        setShadowBlur(ctx, 12); // Уменьшено с 30

        // ===== РАСШИРЯЮЩИЕСЯ ВОЛНЫ (2 вместо 4) =====
        for (let wave = 0; wave < 2; wave++) {
            const wavePhase = ((frame * 0.02 + wave * 0.5) % 1);
            const waveRadius = size * (0.5 + wavePhase * 0.7);
            const waveAlpha = 0.35 * (1 - wavePhase);
            
            ctx.strokeStyle = rgba(100, 200, 255, waveAlpha);
            ctx.lineWidth = 2.5 * (1 - wavePhase);
            ctx.beginPath();
            ctx.arc(0, 0, waveRadius, 0, TWO_PI);
            ctx.stroke();
        }

        // ===== ОСНОВНАЯ ЛУЖА =====
        const poolGradKey = `holyWater_pool_${Math.round(size * pulse)}`;
        const poolGrad = getRadialGradientCached(poolGradKey, () => {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * pulse);
            g.addColorStop(0, 'rgba(200, 240, 255, 0.85)');
            g.addColorStop(0.4, 'rgba(100, 180, 255, 0.5)');
            g.addColorStop(1, 'rgba(30, 100, 255, 0)');
            return g;
        });
        ctx.fillStyle = poolGrad;
            ctx.beginPath();
        ctx.arc(0, 0, size * pulse, 0, TWO_PI);
            ctx.fill();

        // ===== БРЫЗГИ ВОКРУГ (БАТЧИНГ: один path) =====
        ctx.fillStyle = 'rgba(180, 230, 255, 0.7)';
        const dist = size * 0.65;
        const frameAngleH = frame * 0.05;
        const stepH = TWO_PI / 6;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = i * stepH + frameAngleH;
            const sx = Utils.fastCos(angle) * dist;
            const sy = Utils.fastSin(angle) * dist;
            ctx.moveTo(sx + 3, sy);
            ctx.arc(sx, sy, 3, 0, TWO_PI);
        }
        ctx.fill();

        // ===== СВЯЩЕННЫЙ КРЕСТ =====
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        const crossSize = size * 0.3 * pulse;
        ctx.beginPath();
        ctx.moveTo(-crossSize, 0);
        ctx.lineTo(crossSize, 0);
        ctx.moveTo(0, -crossSize);
        ctx.lineTo(0, crossSize);
        ctx.stroke();
        
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация креста - вращение со святым светом и божественными лучами
     */
    drawCrossAnimation(ctx, frame, isEvolved) {
        // ОПТИМИЗАЦИЯ: упрощённая версия с меньшим количеством элементов
        const rotSpeed = frame * 0.18;
        const pulse = 1 + Utils.fastSin(frame * 0.2) * 0.08;

        const color = isEvolved ? '#ffd700' : '#ffee88';
        const edge = isEvolved ? '#fff6d5' : '#fffce6';
        // ИСПРАВЛЕНИЕ: ограничиваем максимальный размер креста
        const rawSize = this.size * (isEvolved ? 1.15 : 1) * pulse;
        const size = Math.min(rawSize, 40); // Максимум 40px

        // ===== ВНЕШНЕЕ СВЕЧЕНИЕ (уменьшено с 35-50 до 15-20) =====
        ctx.shadowColor = isEvolved ? '#ffaa00' : '#ffdd66';
        setShadowBlur(ctx, isEvolved ? 20 : 15);
        
        // Свечение - простой круг вместо градиента
        ctx.globalAlpha = 0.25;
        ctx.fillStyle = isEvolved ? '#ffd700' : '#ffee88';
            ctx.beginPath();
        ctx.arc(0, 0, size * 1.5, 0, TWO_PI);
        ctx.fill();
        ctx.globalAlpha = 1;

        // ===== ЛУЧИ СВЕТА (6-8 вместо 12-16) =====
        const rayCount = isEvolved ? 8 : 6;
        const rayRotOffset = rotSpeed * 0.3;
        ctx.fillStyle = 'rgba(255, 215, 0, 0.25)';
        for (let i = 0; i < rayCount; i++) {
            const rayAngle = (i / rayCount) * TWO_PI + rayRotOffset;
            const rayLength = size * 1.4;
            const cosA = Utils.fastCos(rayAngle);
            const sinA = Utils.fastSin(rayAngle);
            
            ctx.beginPath();
            ctx.moveTo(cosA * size * 0.3, sinA * size * 0.3);
            ctx.lineTo(cosA * rayLength + sinA * 3, sinA * rayLength - cosA * 3);
            ctx.lineTo(cosA * (rayLength + 4), sinA * (rayLength + 4));
            ctx.lineTo(cosA * rayLength - sinA * 3, sinA * rayLength + cosA * 3);
            ctx.closePath();
            ctx.fill();
        }

        // ===== КРЕСТ (ВРАЩАЮЩИЙСЯ) =====
        // ОПТИМИЗАЦИЯ: setTransform вместо save/rotate/restore
        const cosR = Utils.fastCos(rotSpeed);
        const sinR = Utils.fastSin(rotSpeed);
        const savedTransform = ctx.getTransform();
        ctx.transform(cosR, sinR, -sinR, cosR, 0, 0);

        // Крест с обводкой (без roundRect для совместимости)
        ctx.fillStyle = color;
        ctx.strokeStyle = edge;
        ctx.lineWidth = 2;
        
        // Горизонтальная часть
        ctx.fillRect(-size / 2, -5, size, 10);
        ctx.strokeRect(-size / 2, -5, size, 10);
        
        // Вертикальная часть
        ctx.fillRect(-5, -size / 2, 10, size);
        ctx.strokeRect(-5, -size / 2, 10, size);

        // Центральный круг
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, 5, 0, TWO_PI);
        ctx.fill();
        
        ctx.setTransform(savedTransform);
        
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация топора - дуговое вращение с шлейфом и искрами
     */
    drawAxeAnimation(ctx, frame) {
        // ОПТИМИЗАЦИЯ: убраны save/restore из цикла, кэшированы градиенты
        const rotation = this.angle + frame * 0.45;
        
        // ===== ШЛЕЙФ ВРАЩЕНИЯ (2 вместо 4, без save/restore) =====
        ctx.fillStyle = 'rgba(102, 119, 170, 0.15)';
        for (let trail = 2; trail >= 1; trail--) {
            const trailAngle = rotation - trail * 0.2;
            const cosT = Utils.fastCos(trailAngle);
            const sinT = Utils.fastSin(trailAngle);
            const halfSize = this.size / 2;
            
            ctx.globalAlpha = 0.15 - trail * 0.05;
        ctx.beginPath();
            // Упрощённая форма лезвия без quadraticCurveTo
            ctx.moveTo(-sinT * halfSize, cosT * halfSize);
            ctx.lineTo(cosT * halfSize * 0.5 - sinT * halfSize * 0.3, sinT * halfSize * 0.5 + cosT * halfSize * 0.3);
            ctx.lineTo(sinT * halfSize, -cosT * halfSize);
            ctx.closePath();
        ctx.fill();
        }
        ctx.globalAlpha = 1;

        // ===== ОСНОВНОЙ ТОПОР =====
        // ОПТИМИЗАЦИЯ: setTransform вместо save/rotate/restore
        const cosA = Utils.fastCos(rotation);
        const sinA = Utils.fastSin(rotation);
        const savedTransform = ctx.getTransform();
        ctx.transform(cosA, sinA, -sinA, cosA, 0, 0);
        
        ctx.shadowColor = '#aabbff';
        setShadowBlur(ctx, 12); // Уменьшено с 25

        // Рукоять - простой прямоугольник без градиента
        const axeSize = Math.min(this.size, 45);
        ctx.fillStyle = '#5c4033';
        ctx.fillRect(-4, -axeSize / 2, 8, axeSize);

        // Лезвие - кэшированный градиент
        const bladeGradKey = `axe_blade_${Math.round(axeSize)}`;
        let bladeGrad = weaponGradientCache.get(bladeGradKey);
        if (!bladeGrad) {
            bladeGrad = ctx.createLinearGradient(0, -axeSize / 2, 0, 0);
            bladeGrad.addColorStop(0, '#d0d8e8');
            bladeGrad.addColorStop(0.5, '#9ca4c9');
            bladeGrad.addColorStop(1, '#6677aa');
            weaponGradientCache.set(bladeGradKey, bladeGrad);
        }
        ctx.fillStyle = bladeGrad;
        
        // ОПТИМИЗАЦИЯ: развёрнутый цикл вместо for...of [1,-1]
        const hs = axeSize * 0.6;
        const hy = -axeSize / 6;
        const top = -axeSize / 2;
        
            ctx.beginPath();
        ctx.moveTo(0, top - 3);
        ctx.quadraticCurveTo(hs, -axeSize / 3, hs, hy);
        ctx.lineTo(6, hy + 2);
        ctx.lineTo(0, top + 5);
            ctx.fill();

        ctx.beginPath();
        ctx.moveTo(0, top - 3);
        ctx.quadraticCurveTo(-hs, -axeSize / 3, -hs, hy);
        ctx.lineTo(-6, hy + 2);
        ctx.lineTo(0, top + 5);
        ctx.fill();

        // Острая кромка лезвия
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(0, -axeSize / 3 - 2, axeSize / 2.8, PI * 0.8, PI * 1.2);
        ctx.stroke();

        ctx.setTransform(savedTransform);
        
        // ===== ИСКРЫ ПРИ ВРАЩЕНИИ (БАТЧИНГ: один path) =====
        ctx.fillStyle = 'rgba(255, 255, 220, 0.7)';
        const sparkDistA = this.size * 0.5;
        const sparkOffsetY = -this.size / 3;
        const sparkStepA = TWO_PI / 3;
        ctx.beginPath();
        for (let s = 0; s < 3; s++) {
            const sparkAngle = rotation + s * sparkStepA;
            const ax = Utils.fastCos(sparkAngle) * sparkDistA;
            const ay = Utils.fastSin(sparkAngle) * sparkDistA + sparkOffsetY;
            ctx.moveTo(ax + 2, ay);
            ctx.arc(ax, ay, 2, 0, TWO_PI);
        }
        ctx.fill();
        
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация Chaos Axe - красные топоры Red Death
     */
    drawChaosAxeAnimation(ctx, frame) {
        const rotation = this.angle;
        const axeSize = Math.min(this.size, 40);
        
        // Красное свечение
        ctx.shadowColor = '#ff3333';
        setShadowBlur(ctx, 15);
        
        // Основной топор
        const cosA = Utils.fastCos(rotation);
        const sinA = Utils.fastSin(rotation);
        const savedTransform = ctx.getTransform();
        ctx.transform(cosA, sinA, -sinA, cosA, 0, 0);
        
        // Рукоять - тёмная
        ctx.fillStyle = '#2a1515';
        ctx.fillRect(-3, -axeSize / 2, 6, axeSize);
        
        // Лезвие - красный градиент
        const halfSize = axeSize / 2;
        const bladeGrad = ctx.createLinearGradient(0, -halfSize, 0, halfSize / 2);
        bladeGrad.addColorStop(0, '#ff2222');
        bladeGrad.addColorStop(0.5, '#cc0000');
        bladeGrad.addColorStop(1, '#880000');
        ctx.fillStyle = bladeGrad;
        
        // Форма лезвия
            ctx.beginPath();
        ctx.moveTo(0, -halfSize - 5);
        ctx.quadraticCurveTo(-halfSize * 0.8, -halfSize * 0.5, -halfSize * 0.7, 0);
        ctx.lineTo(-5, 5);
        ctx.lineTo(0, -halfSize + 5);
            ctx.fill();

        // Зеркальная половина
        ctx.beginPath();
        ctx.moveTo(0, -halfSize - 5);
        ctx.quadraticCurveTo(halfSize * 0.8, -halfSize * 0.5, halfSize * 0.7, 0);
        ctx.lineTo(5, 5);
        ctx.lineTo(0, -halfSize + 5);
        ctx.fill();
        
        // Острая кромка
        ctx.strokeStyle = '#ff6666';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -halfSize * 0.3, halfSize * 0.5, PI * 0.7, PI * 1.3);
        ctx.stroke();
        
        ctx.setTransform(savedTransform);
        
        // Искры хаоса - красные
        ctx.fillStyle = 'rgba(255, 100, 100, 0.8)';
        const sparkDist = this.size * 0.6;
        ctx.beginPath();
        for (let s = 0; s < 4; s++) {
            const sparkAngle = rotation * 2 + s * HALF_PI + frame * 0.1;
            const sx = Utils.fastCos(sparkAngle) * sparkDist;
            const sy = Utils.fastSin(sparkAngle) * sparkDist;
            ctx.moveTo(sx + 3, sy);
            ctx.arc(sx, sy, 3, 0, TWO_PI);
        }
        ctx.fill();
        
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация магии - спиральные орбы с магическими рунами
     */
    drawMagicAnimation(ctx, frame, isHoly) {
        // ОПТИМИЗАЦИЯ: сильно упрощённая версия
        const size = Math.min(this.size, 45); // Ограничение размера магии
        const color = isHoly ? '#ffdf66' : '#bf6bff';
        const coreColor = isHoly ? '#ffffff' : '#ff99ff';
        const pulse = 1 + Utils.fastSin(frame * 0.2) * 0.1;

        ctx.shadowColor = isHoly ? '#ffcc00' : '#9933ff';
        setShadowBlur(ctx, 15); // Уменьшено с 35

        // ===== СПИРАЛЬНЫЙ ШЛЕЙФ (2 спирали × 4 точки вместо 3×8) =====
        ctx.fillStyle = color;
        for (let arm = 0; arm < 2; arm++) {
            for (let i = 0; i < 4; i++) {
                const t = frame * 0.16 + i * 0.7 + arm * PI;
                const dist = 6 + i * 3;
                const tx = Utils.fastCos(t) * dist;
                const ty = Utils.fastSin(t) * dist;
                
                ctx.globalAlpha = 0.5 - i * 0.1;
                ctx.beginPath();
                ctx.arc(tx, ty, 3.5 - i * 0.5, 0, TWO_PI);
                ctx.fill();
            }
        }
        ctx.globalAlpha = 1;

        // ===== ОСНОВНОЙ ОРБ =====
        const magicKey = `magic_core_${isHoly}_${Math.round(size * pulse)}`;
        const gradient = getRadialGradientCached(magicKey, () => {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * pulse);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.3, coreColor);
            g.addColorStop(0.7, color);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            return g;
        });
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, size * pulse, 0, TWO_PI);
        ctx.fill();

        // ===== ВРАЩАЮЩЕЕСЯ КОЛЬЦО =====
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash(DASH_6_4);
            ctx.beginPath();
        ctx.arc(0, 0, size * 0.7 * pulse, 0, TWO_PI);
            ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);

        // ===== ИСКРЫ (БАТЧИНГ: один path) =====
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.8;
        const sparkDistM = size * 0.4;
        const frameAngleM = frame * 0.15;
        ctx.beginPath();
        for (let s = 0; s < 4; s++) {
            const sparkAngle = frameAngleM + s * HALF_PI;
            const sx = Utils.fastCos(sparkAngle) * sparkDistM;
            const sy = Utils.fastSin(sparkAngle) * sparkDistM;
            ctx.moveTo(sx + 2, sy);
            ctx.arc(sx, sy, 2, 0, TWO_PI);
        }
        ctx.fill();
        ctx.globalAlpha = 1;

        // ===== ЦЕНТРАЛЬНАЯ ЗВЕЗДА =====
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        for (let p = 0; p < 4; p++) {
            const pAngle = p * HALF_PI;
            const outerDist = 5;
            const innerDist = 2;
            
            if (p === 0) ctx.moveTo(outerDist, 0);
            else ctx.lineTo(Utils.fastCos(pAngle) * outerDist, Utils.fastSin(pAngle) * outerDist);
            ctx.lineTo(Utils.fastCos(pAngle + QUARTER_PI) * innerDist, Utils.fastSin(pAngle + QUARTER_PI) * innerDist);
        }
        ctx.closePath();
        ctx.fill();
        
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация молнии - ОПТИМИЗИРОВАННАЯ версия
     * При высокой нагрузке рисуем упрощённую версию
     */
    drawLightningAnimation(ctx, frame) {
        // ОПТИМИЗАЦИЯ: Упрощённая версия при высокой нагрузке (без веток, искр, дуг)
        const simplified = !RENDER_SHADOWS;
        
        // ===== ИНИЦИАЛИЗАЦИЯ ОФСЕТОВ =====
        if (!this._lightningOffsets) {
            this._lightningOffsets = [];
            for (let i = 0; i < 8; i++) {
                this._lightningOffsets.push((fastRandom() - 0.5) * 30);
            }
            if (!simplified) {
                this._lightningBranches = [];
                for (let b = 0; b < 3; b++) { // Уменьшено с 6 до 3
                    const branch = [];
                    for (let i = 0; i < 3; i++) { // Уменьшено с 4 до 3
                        branch.push((fastRandom() - 0.5) * 40);
                    }
                    this._lightningBranches.push({
                        startY: -this.size + (fastRandom() * this.size * 1.5),
                        startX: (fastRandom() - 0.5) * 25,
                        offsets: branch
                    });
                }
            }
        }
        
        // Динамически обновляем офсеты каждые 4 кадра (было 3)
        if ((frame % 4) === 0) {
            for (let i = 0; i < this._lightningOffsets.length; i++) {
                this._lightningOffsets[i] += (fastRandom() - 0.5) * 8;
                this._lightningOffsets[i] *= 0.9;
            }
        }

        // ===== ВНЕШНЕЕ СВЕЧЕНИЕ (только при полном рендере) =====
        if (!simplified) {
            ctx.shadowColor = '#66ddff';
            setShadowBlur(ctx, 20); // Уменьшено с 40 до 20
        }
        
        // ===== ЭЛЕКТРИЧЕСКОЕ ПОЛЕ (упрощено - без градиента) =====
        ctx.globalAlpha = 0.3;
        ctx.fillStyle = '#88ddff';
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 1.3, 0, TWO_PI);
        ctx.fill();
        ctx.globalAlpha = 1;

        // ===== ОСНОВНОЙ РАЗРЯД =====
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        let x = 0, y = -this.size;
        ctx.moveTo(x, y);
        for (let i = 0; i < 8; i++) {
            const jitter = Utils.fastSin(frame * 0.5 + i * 2) * 5;
            x += this._lightningOffsets[i] + jitter;
            y += this.size * 2.5 / 8;
            ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Второй слой (синий core)
        ctx.strokeStyle = '#88ddff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // ===== ВЕТВЛЕНИЯ (только при полном рендере, 3 вместо 6) =====
        if (!simplified && this._lightningBranches) {
            ctx.strokeStyle = 'rgba(136, 221, 255, 0.7)';
            ctx.lineWidth = 1.8;
            for (let b = 0; b < 3; b++) {
                const branch = this._lightningBranches[b];
                const startY = branch.startY + Utils.fastSin(frame * 0.4 + b) * 5;
                const offsets = branch.offsets;
                
            ctx.beginPath();
                ctx.moveTo(branch.startX, startY);
                let bx = branch.startX, by = startY;
            for (let i = 0; i < 3; i++) {
                    bx += offsets[i] * 0.6;
                    by += 12 + i * 6;
                    ctx.lineTo(bx, by);
            }
            ctx.stroke();
            }
        }

        // ===== ВРАЩАЮЩИЕСЯ ИСКРЫ (БАТЧИНГ: один path) =====
        const sparkCount = simplified ? 3 : 4;
        const sparkDistL = this.size * 0.5;
        const frameAngleL = frame * 0.2;
        const sparkStep = TWO_PI / sparkCount;
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 0.8;
        ctx.beginPath();
        for (let i = 0; i < sparkCount; i++) {
            const sparkAngle = frameAngleL + i * sparkStep;
            const lx = Utils.fastCos(sparkAngle) * sparkDistL;
            const ly = Utils.fastSin(sparkAngle) * sparkDistL;
            ctx.moveTo(lx + 2, ly);
            ctx.arc(lx, ly, 2, 0, TWO_PI);
        }
        ctx.fill();
        ctx.globalAlpha = 1;
        
        // ===== ЦЕНТРАЛЬНОЕ ЯДРО (упрощено - без градиента) =====
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 0.25, 0, TWO_PI);
        ctx.fill();
        
        ctx.fillStyle = '#88ddff';
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 0.35, 0, TWO_PI);
        ctx.fill();
        ctx.globalAlpha = 1;
        
        setShadowBlur(ctx, 0);
    }

    /**
     * Анимация книг - вращающиеся страницы
     */
    drawBibleAnimation(ctx, frame, isEvolved) {
        // ОПТИМИЗАЦИЯ: уменьшен shadowBlur, объединены stroke
        ctx.rotate(frame * 0.12);
        
        // ИСПРАВЛЕНИЕ: ограничиваем максимальный размер книги
        const size = Math.min(this.size, 35);
        
        ctx.shadowColor = isEvolved ? '#ffeebb' : '#fff2c6';
        setShadowBlur(ctx, isEvolved ? 10 : 6);

        // Книга
        ctx.fillStyle = isEvolved ? '#ffe6a1' : '#f6d77c';
        ctx.fillRect(-size / 2, -size / 3, size, size * 0.66);

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-size / 2 + 3, -size / 3 + 3, size - 6, size * 0.66 - 6);

        // Крест - объединён в один path
        ctx.strokeStyle = '#c28b2c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-size / 2 + 5, 0);
        ctx.lineTo(size / 2 - 5, 0);
        ctx.moveTo(0, -size / 3 + 4);
        ctx.lineTo(0, size / 3 - 4);
        ctx.stroke();

        // Центр
        ctx.fillStyle = isEvolved ? '#fff5cc' : '#fff8dd';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, TWO_PI);
        ctx.fill();
        
        setShadowBlur(ctx, 0);
    }

    /**
     * Анимация рунных трассеров
     */
    drawRunetracerAnimation(ctx, frame, isEvolved) {
        // ОПТИМИЗАЦИЯ: уменьшен shadowBlur, объединены stroke
        ctx.rotate(this.angle + frame * 0.24);
        const size = Math.min(this.size, 40); // Ограничение размера руны

        ctx.shadowColor = isEvolved ? '#66ffea' : '#b296ff';
        setShadowBlur(ctx, isEvolved ? 10 : 6);

        // Неоновый ромб
        ctx.fillStyle = isEvolved ? '#66ffea' : '#a46bff';
        ctx.beginPath();
        ctx.moveTo(-size * 0.6, 0);
        ctx.lineTo(0, -size * 0.55);
        ctx.lineTo(size * 0.55, 0);
        ctx.lineTo(0, size * 0.55);
        ctx.closePath();
        ctx.fill();

        // Все штрихи в одном path
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-size * 0.5, 0);
        ctx.lineTo(size * 0.5, 0);
        ctx.moveTo(0, -size * 0.5);
        ctx.lineTo(0, size * 0.5);
        ctx.stroke();

        setShadowBlur(ctx, 0);
    }

    /**
     * Анимация птиц (Peachone/Ebony/Vandalier)
     */
    drawBirdAnimation(ctx, frame, weaponId) {
        // ОПТИМИЗАЦИЯ: уменьшен shadowBlur и перья
        ctx.rotate(this.angle + frame * 0.15);
        const size = Math.min(this.size, 40); // Ограничение размера птицы

        let wingColor = '#e8f5ff';
        let accent = '#b3e1ff';
        if (weaponId === 'ebonyWings') {
            wingColor = '#ceb2ff';
            accent = '#9a7cff';
        } else if (weaponId === 'vandalier') {
            wingColor = '#ffe6ff';
            accent = '#cba7ff';
        }

        ctx.shadowColor = wingColor;
        setShadowBlur(ctx, 6);

        // Крыло
        ctx.fillStyle = wingColor;
        ctx.beginPath();
        ctx.moveTo(-size / 2, 0);
        ctx.quadraticCurveTo(-size / 4, -size / 2, size / 3, 0);
        ctx.quadraticCurveTo(-size / 4, size / 2, -size / 2, 0);
        ctx.fill();

        // Тело
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(-size / 4, 0, size / 6, 0, TWO_PI);
        ctx.fill();

        // Перо позади (1 вместо 3)
        ctx.globalAlpha = 0.3;
            ctx.beginPath();
        ctx.ellipse(-size / 2 - 4, 0, size * 0.18, size * 0.07, 0, 0, TWO_PI);
            ctx.fill();
        ctx.globalAlpha = 1;
        
        setShadowBlur(ctx, 0);
    }

    /**
     * Анимация пентаграммы - ОПТИМИЗИРОВАННАЯ
     */
    drawPentagramAnimation(ctx, frame, isEvolved) {
        const radius = Math.min(this.size, 80); // Ограничение размера пентаграммы
        const pulse = 1 + Utils.fastSin(frame * 0.15) * 0.1;
        const rotSpeed = frame * 0.02;
        
        const mainColor = isEvolved ? '#ffcc00' : '#ff66ff';

        // ===== СВЕЧЕНИЕ (уменьшено с 35-50 до 15-20) =====
        ctx.shadowColor = isEvolved ? '#ffaa00' : '#ff00ff';
        setShadowBlur(ctx, isEvolved ? 20 : 15);

        // ===== ВОЛНА ЭНЕРГИИ (1 вместо 4) =====
        const wavePhase = (frame * 0.025) % 1;
        const waveRadius = radius * (0.6 + wavePhase * 0.6);
        ctx.strokeStyle = rgba(255, 102, 255, 0.3 * (1 - wavePhase));
        ctx.lineWidth = 3 * (1 - wavePhase);
        ctx.beginPath();
        ctx.arc(0, 0, waveRadius, 0, TWO_PI);
        ctx.stroke();

        // ===== ФОНОВОЕ СВЕЧЕНИЕ =====
        const bgGradKey = `pentagram_bg_${isEvolved}_${Math.round(radius * pulse)}`;
        const bgGradient = getRadialGradientCached(bgGradKey, () => {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * pulse);
            g.addColorStop(0, isEvolved ? 'rgba(255, 220, 100, 0.5)' : 'rgba(255, 200, 255, 0.4)');
            g.addColorStop(0.6, isEvolved ? 'rgba(255, 170, 0, 0.15)' : 'rgba(255, 100, 255, 0.12)');
            g.addColorStop(1, 'rgba(255, 0, 255, 0)');
            return g;
        });
        ctx.fillStyle = bgGradient;
        ctx.beginPath();
        ctx.arc(0, 0, radius * pulse, 0, TWO_PI);
        ctx.fill();

        // ===== ПЕНТАГРАММА =====
        ctx.strokeStyle = mainColor;
        ctx.lineWidth = isEvolved ? 3 : 2.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const ang = -HALF_PI + i * (TWO_PI / 5) + rotSpeed;
            const nextAng = -HALF_PI + ((i + 2) % 5) * (TWO_PI / 5) + rotSpeed;
            const r = radius * 0.8;
            if (i === 0) ctx.moveTo(Utils.fastCos(ang) * r, Utils.fastSin(ang) * r);
            ctx.lineTo(Utils.fastCos(nextAng) * r, Utils.fastSin(nextAng) * r);
        }
        ctx.stroke();

        // Вершины - точки (БАТЧИНГ: один path)
        ctx.fillStyle = '#ffffff';
        const vertexR = radius * 0.8;
        const angleStep = TWO_PI / 5;
        ctx.beginPath();
        for (let i = 0; i < 5; i++) {
            const ang = -HALF_PI + i * angleStep + rotSpeed;
            const vx = Utils.fastCos(ang) * vertexR;
            const vy = Utils.fastSin(ang) * vertexR;
            ctx.moveTo(vx + 4, vy);
            ctx.arc(vx, vy, 4, 0, TWO_PI);
        }
        ctx.fill();

        // ===== ЧАСТИЦЫ (БАТЧИНГ: один path) =====
        ctx.fillStyle = 'rgba(255, 150, 255, 0.7)';
        const pDist = radius * 0.4;
        const frameOffset = frame * 0.08;
        ctx.beginPath();
        for (let p = 0; p < 4; p++) {
            const pAngle = frameOffset + p * HALF_PI;
            const px = Utils.fastCos(pAngle) * pDist;
            const py = Utils.fastSin(pAngle) * pDist;
            ctx.moveTo(px + 2.5, py);
            ctx.arc(px, py, 2.5, 0, TWO_PI);
        }
        ctx.fill();

        // ===== ЦЕНТРАЛЬНОЕ ЯДРО =====
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.1 * pulse, 0, TWO_PI);
        ctx.fill();
        
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация чеснока - СИЛЬНО ОПТИМИЗИРОВАННАЯ
     */
    drawGarlicAnimation(ctx, frame, isSoulEater) {
        const pulse = 1 + Utils.fastSin(frame * 0.18) * 0.12;
        const size = Math.min(this.size, 70); // Ограничение размера чеснока
        
        // Кэшированная цветовая схема
        const colors = isSoulEater 
            ? Projectile._garlicSoulEater || (Projectile._garlicSoulEater = { mid: [200, 50, 255], inner: [255, 150, 255] })
            : Projectile._garlicNormal || (Projectile._garlicNormal = { mid: [100, 220, 120], inner: [150, 255, 170] });
        
        // ===== ПУЛЬСИРУЮЩАЯ ВОЛНА (1 вместо 3) =====
        const wavePhase = (frame * 0.03) % 1;
        const waveRadius = size * (0.4 + wavePhase * 0.7);
        ctx.strokeStyle = rgba(colors.mid[0], colors.mid[1], colors.mid[2], 0.25 * (1 - wavePhase));
        ctx.lineWidth = 2.5 * (1 - wavePhase);
        ctx.beginPath();
        ctx.arc(0, 0, waveRadius, 0, TWO_PI);
        ctx.stroke();
        
        // ===== СВЕЧЕНИЕ =====
        ctx.shadowColor = `rgb(${colors.mid[0]}, ${colors.mid[1]}, ${colors.mid[2]})`;
        setShadowBlur(ctx, 15); // Уменьшено с 40
        
        // ===== АУРА (1 слой вместо 4) =====
        const auraSize = size * pulse;
        const auraGradKey = `garlic_aura_${isSoulEater}_${Math.round(auraSize)}`;
        const auraGrad = getRadialGradientCached(auraGradKey, () => {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, auraSize);
            g.addColorStop(0, `rgba(${colors.inner[0]}, ${colors.inner[1]}, ${colors.inner[2]}, 0.35)`);
            g.addColorStop(0.5, `rgba(${colors.mid[0]}, ${colors.mid[1]}, ${colors.mid[2]}, 0.2)`);
            g.addColorStop(1, `rgba(${colors.mid[0]}, ${colors.mid[1]}, ${colors.mid[2]}, 0)`);
            return g;
        });
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 0, auraSize, 0, TWO_PI);
        ctx.fill();

        // ===== КОЛЬЦО (1 вместо 2) =====
        ctx.strokeStyle = rgba(colors.inner[0], colors.inner[1], colors.inner[2], 0.4);
            ctx.lineWidth = 2;
        ctx.setLineDash(DASH_12_6);
            ctx.beginPath();
        ctx.arc(0, 0, size * 0.6 * pulse, 0, TWO_PI);
            ctx.stroke();
        ctx.setLineDash(DASH_EMPTY);

        // ===== ЧАСТИЦЫ (БАТЧИНГ: один path) =====
        const particleCount = isSoulEater ? 6 : 4;
        const rotationSpeed = frame * 0.04;
        const orbitRadius = size * 0.5 * pulse;
        const angleStep = TWO_PI / particleCount;
        ctx.fillStyle = rgba(colors.inner[0], colors.inner[1], colors.inner[2], 0.8);
        ctx.beginPath();
        for (let i = 0; i < particleCount; i++) {
            const angle = i * angleStep + rotationSpeed;
            const px = Utils.fastCos(angle) * orbitRadius;
            const py = Utils.fastSin(angle) * orbitRadius;
            ctx.moveTo(px + 3, py);
            ctx.arc(px, py, 3, 0, TWO_PI);
        }
        ctx.fill();
        
        // ===== ЦЕНТРАЛЬНОЕ ЯДРО =====
        ctx.fillStyle = `rgba(${colors.inner[0]}, ${colors.inner[1]}, ${colors.inner[2]}, 0.9)`;
            ctx.beginPath();
        ctx.arc(0, 0, size * 0.15 * pulse, 0, TWO_PI);
            ctx.fill();
        
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация орбитальных снарядов
     */
    drawOrbitAnimation(ctx, frame) {
        // ОПТИМИЗАЦИЯ: уменьшен шлейф
        const size = Math.min(this.size, 35); // Ограничение размера орбиты
        ctx.shadowColor = '#ffaa00';
        setShadowBlur(ctx, 8); // Уменьшено с 12
        
        // Шлейф (1 вместо 3)
        ctx.globalAlpha = 0.2;
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
        ctx.arc(-3, -3, size * 0.7, 0, TWO_PI);
            ctx.fill();
        ctx.globalAlpha = 1;
        
        // Основной орб
        const orbGradKey = `orbit_main_${Math.round(size)}`;
        const gradient = getRadialGradientCached(orbGradKey, () => {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.4, '#ffdd44');
            g.addColorStop(1, '#ff8800');
            return g;
        });
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(0, 0, size, 0, TWO_PI);
        ctx.fill();
        
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Анимация зон урона - ОПТИМИЗИРОВАННАЯ
     */
    drawZoneAnimation(ctx, frame) {
        const alpha = Math.min(1, this.lifetime) * 0.65;
        const pulse = 1 + Utils.fastSin(frame * 0.2) * 0.08;
        const size = Math.min(this.size, 100); // Ограничение размера зоны
        
        // === ВНЕШНЕЕ СВЕЧЕНИЕ ===
        ctx.shadowColor = 'rgba(100, 180, 255, 0.7)';
        setShadowBlur(ctx, 12); // Уменьшено с 25
        
        // Аура
        const auraSize = size * pulse * 1.1;
        const zoneGradKey = `zone_aura_${Math.round(auraSize)}`;
        const auraGrad = getRadialGradientCached(zoneGradKey, () => {
            const g = ctx.createRadialGradient(0, 0, 0, 0, 0, auraSize);
            g.addColorStop(0, 'rgba(180, 220, 255, 0.3)');
            g.addColorStop(0.5, 'rgba(80, 150, 220, 0.15)');
            g.addColorStop(1, 'rgba(20, 60, 120, 0)');
            return g;
        });
        
        ctx.globalAlpha = alpha;
        ctx.fillStyle = auraGrad;
        ctx.beginPath();
        ctx.arc(0, 0, auraSize, 0, TWO_PI);
        ctx.fill();
        
        // === КОЛЬЦА (только 1) ===
        ctx.strokeStyle = rgba(150, 200, 255, alpha * 0.5);
            ctx.lineWidth = 2;
            ctx.beginPath();
        ctx.arc(0, 0, size * 0.8 * pulse, 0, TWO_PI);
        ctx.stroke();
        
        // === РАСХОДЯЩИЕСЯ ВОЛНЫ (2 вместо 4) ===
        for (let i = 0; i < 2; i++) {
            const waveProgress = ((frame * 1.5 + i * 50) % 100) / 100;
            const waveRadius = size * 0.3 + waveProgress * size * 0.7;
            const waveAlpha = (1 - waveProgress) * alpha * 0.4;
            
            ctx.strokeStyle = rgba(150, 210, 255, waveAlpha);
            ctx.lineWidth = 2.5 * (1 - waveProgress);
            ctx.beginPath();
            ctx.arc(0, 0, waveRadius, 0, TWO_PI);
            ctx.stroke();
        }
        
        // === ПЛАВАЮЩИЕ ЧАСТИЦЫ (БАТЧИНГ: один path) ===
        ctx.fillStyle = 'rgba(220, 240, 255, 0.7)';
        const particleDist = this.size * 0.45 * pulse;
        const frameAngleZ = frame * 0.03;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
            const particleAngle = i * HALF_PI + frameAngleZ;
            const zx = Utils.fastCos(particleAngle) * particleDist;
            const zy = Utils.fastSin(particleAngle) * particleDist;
            ctx.moveTo(zx + 3, zy);
            ctx.arc(zx, zy, 3, 0, TWO_PI);
        }
        ctx.fill();
        
        ctx.globalAlpha = 1;
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Базовая отрисовка снаряда (fallback)
     */
    drawDefaultProjectile(ctx, frame) {
        // ОПТИМИЗАЦИЯ: уменьшен shadowBlur
        if (this.type !== 'zone') {
            ctx.rotate(this.angle);
        }
        
        ctx.shadowColor = '#ffdd88';
        setShadowBlur(ctx, 8);

        // Светящийся ромб
        ctx.fillStyle = '#ffefc6';
        ctx.beginPath();
        ctx.moveTo(0, -this.size * 0.85);
        ctx.lineTo(this.size * 0.85, 0);
        ctx.lineTo(0, this.size * 0.85);
        ctx.lineTo(-this.size * 0.85, 0);
        ctx.closePath();
        ctx.fill();

        // Блик в центре
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, this.size * 0.3, 0, TWO_PI);
        ctx.fill();
        
        setShadowBlur(ctx, 0);
    }
}

// Weapon Instance class - manages a weapon's state
class WeaponInstance {
    constructor(weaponData, isEvolved = false) {
        this.data = weaponData;
        this.id = weaponData.id;
        this.level = 1;
        // FIX POT5: Используем maxLevel из данных оружия, если есть
        this.maxLevel = weaponData.maxLevel || 8;
        this.cooldownTimer = 0;
        this.isEvolved = isEvolved;
        
        // Copy weapon stats
        this.damage = weaponData.damage;
        this.cooldown = weaponData.cooldown;
        this.area = weaponData.area || 1;
        this.amount = weaponData.amount || 1;
        this.pierce = weaponData.pierce || 1;
        this.speed = weaponData.speed || 300;
        this.duration = weaponData.duration || 1;
        this.knockback = weaponData.knockback || 0;
        
        // ОПТИМИЗАЦИЯ: реюзабельный объект для getEffectiveStats
        this._cachedStats = {
            damage: 0, cooldown: 0, area: 0, amount: 0, pierce: 0,
            speed: 0, duration: 0, knockback: 0, lifesteal: 0, critChance: 0
        };
    }
    
    levelUp() {
        if (this.level >= this.maxLevel) return false;
        
        this.level++;
        
        // Improve stats based on weapon type
        this.damage *= 1.1;
        this.area *= 1.10; // +10% radius per level (hitbox and visual)
        
        // Every 2 levels, improve specific stats
        if (this.level % 2 === 0) {
            this.amount += 1;
            this.cooldown *= 0.95;
        }
        
        if (this.level % 3 === 0) {
            this.pierce = Math.min(999, this.pierce + 1);
        }
        
        return true;
    }
    
    canEvolve(passiveItems) {
        if (this.isEvolved) return false;
        if (this.level < this.maxLevel) return false;
        if (!this.data.evolution) return false;
        
        const requiredItem = this.data.evolutionItem;
        
        // ИСПРАВЛЕНИЕ: Union weapons (птицы) - это ОРУЖИЯ, не пассивки!
        // Нужно проверять наличие другой птицы в weapons, а не passiveItems
        if (requiredItem === 'ebonyWings' || requiredItem === 'peachone') {
            // Получаем weapons из WeaponManager (передаётся через passiveItems для совместимости)
            // Но на самом деле нужно проверить глобально
            if (window.game && window.game.weaponManager) {
                const weapons = window.game.weaponManager.weapons;
                for (let i = 0, len = weapons.length; i < len; i++) {
                    if (weapons[i].id === requiredItem) return true;
                }
            }
            return false;
        }
        
        // Normal case
        for (let i = 0, len = passiveItems.length; i < len; i++) {
            const p = passiveItems[i];
            if (p.id === requiredItem && p.level >= p.maxLevel) return true;
        }
        return false;
    }
    
    /**
     * ОПТИМИЗИРОВАНО: реюзабельный объект вместо создания нового каждый раз
     */
    getEffectiveStats(playerStats) {
        const s = this._cachedStats;
        s.damage = this.damage * playerStats.might;
        s.cooldown = this.cooldown * playerStats.cooldown;
        s.area = this.area * playerStats.area;
        s.amount = (this.amount + playerStats.amount) | 0;
        s.pierce = this.pierce;
        s.speed = this.speed * playerStats.projectileSpeed;
        s.duration = this.duration * playerStats.duration;
        s.knockback = this.knockback;
        s.lifesteal = this.data.lifesteal || 0;
        s.critChance = this.data.critChance || 0;
        return s;
    }
    
    update(dt) {
        if (this.cooldownTimer > 0) {
            this.cooldownTimer -= dt;
        }
    }
    
    canFire() {
        return this.cooldownTimer <= 0;
    }
    
    fire(playerStats) {
        this.cooldownTimer = this.cooldown * playerStats.cooldown;
    }
}

// Weapon Manager - handles all weapon logic
class WeaponManager {
    constructor() {
        this.weapons = [];
        this.passiveItems = [];
        // FIX POT8: Увеличен пул снарядов для поздней игры
        this.projectilePool = new ObjectPool(
            () => new Projectile(),
            (p) => p.reset(),
            500
        );
        
        // ОПТИМИЗАЦИЯ: кэш для getPassiveStats (избегаем создания объекта каждый кадр)
        this._cachedPassiveStats = {
            might: 1, armor: 0, maxHp: 1, recovery: 0, cooldown: 1,
            area: 1, speed: 1, duration: 1, amount: 0, projectileSpeed: 1,
            luck: 1, growth: 1, greed: 1, curse: 1, magnet: 1, revival: 0
        };
        this._passiveStatsDirty = true;
        
        // ОПТИМИЗАЦИЯ: кэш для getCombinedStats
        this._cachedCombinedStats = {
            might: 1, cooldown: 1, area: 1, duration: 1, amount: 0,
            projectileSpeed: 1, luck: 1, recovery: 0, magnet: 1,
            damage: 0, pierce: 0, speed: 0, critChance: 0, lifesteal: 0
        };
        
        // ОПТИМИЗАЦИЯ: реюзабельный объект для параметров projectile (избегаем spread operators)
        this._projParams = {
            id: '', type: '', icon: '', damage: 0, size: 0, pierce: 0,
            speed: 0, duration: 0, knockback: 0, critChance: 0, lifesteal: 0
        };
        this._defaultPlayerStats = { might: 1, projectileSpeed: 1, area: 1, duration: 1 };
        
        // ОПТИМИЗАЦИЯ: кэш closestEnemy на 0.1 сек (избегаем O(n) для каждого снаряда)
        this._closestEnemy = null;
        this._closestEnemyTime = 0;
    }
    
    /**
     * ОПТИМИЗАЦИЯ: кэшированный getClosestEnemy
     * Пересчитывается не чаще чем раз в 0.1 сек
     */
    getClosestEnemyCached(playerX, playerY, enemies, gameTime) {
        if (gameTime - this._closestEnemyTime > 0.1 || !this._closestEnemy || !this._closestEnemy.active) {
            this._closestEnemy = Utils.getClosestEnemy(playerX, playerY, enemies);
            this._closestEnemyTime = gameTime;
        }
        return this._closestEnemy;
    }
    
    addWeapon(weaponId, isEvolved = false) {
        const weaponData = isEvolved ? 
            GAME_DATA.evolvedWeapons[weaponId] : 
            GAME_DATA.weapons[weaponId];
        
        if (!weaponData) return null;
        
        // Check if already have this weapon (for-i to avoid find allocation)
        const weaponsArr = this.weapons;
        for (let i = 0, len = weaponsArr.length; i < len; i++) {
            if (weaponsArr[i].id === weaponId) {
                weaponsArr[i].levelUp();
                return weaponsArr[i];
            }
        }
        
        // Max 6 weapons
        if (this.weapons.length >= 6) return null;
        
        const weapon = new WeaponInstance(weaponData, isEvolved);
        this.weapons.push(weapon);
        return weapon;
    }
    
    addPassiveItem(itemId) {
        const itemData = GAME_DATA.passiveItems[itemId];
        if (!itemData) return null;
        
        // Check if already have this item (for-i)
        const passives = this.passiveItems;
        for (let i = 0, len = passives.length; i < len; i++) {
            const existing = passives[i];
            if (existing.id === itemId) {
            if (existing.level < existing.maxLevel) {
                existing.level++;
                    this._passiveStatsDirty = true; // Уровень изменился
                return existing;
            }
            return null; // Already maxed
            }
        }
        
        // Max 6 passive items
        if (this.passiveItems.length >= 6) return null;
        
        const item = {
            id: itemId,
            data: itemData,
            level: 1,
            maxLevel: itemData.maxLevel
        };
        this.passiveItems.push(item);
        this._passiveStatsDirty = true; // Новый предмет - пересчитать
        return item;
    }
    
    /**
     * ОПТИМИЗИРОВАНО: кэширование с dirty-флагом
     */
    getPassiveStats() {
        if (this._passiveStatsDirty) {
            const stats = this._cachedPassiveStats;
            // Сбрасываем значения к базовым
            stats.might = 1; stats.armor = 0; stats.maxHp = 1; stats.recovery = 0;
            stats.cooldown = 1; stats.area = 1; stats.speed = 1; stats.duration = 1;
            stats.amount = 0; stats.projectileSpeed = 1; stats.luck = 1;
            stats.growth = 1; stats.greed = 1; stats.curse = 1; stats.magnet = 1;
            stats.revival = 0;
            
            const passives = this.passiveItems;
            for (let i = 0, len = passives.length; i < len; i++) {
                const item = passives[i];
            const value = item.data.perLevel * item.level;
            switch (item.data.effect) {
                case 'might': stats.might += value; break;
                case 'armor': stats.armor += value; break;
                case 'maxHp': stats.maxHp += value; break;
                case 'recovery': stats.recovery += value; break;
                case 'cooldown': stats.cooldown = Math.max(0.1, stats.cooldown + value); break;
                case 'area': stats.area += value; break;
                case 'speed': stats.speed += value; break;
                case 'duration': stats.duration += value; break;
                case 'amount': stats.amount += value; break;
                case 'projectileSpeed': stats.projectileSpeed += value; break;
                case 'luck': stats.luck += value; break;
                case 'growth': stats.growth += value; break;
                case 'greed': stats.greed += value; break;
                case 'curse': stats.curse += value; break;
                case 'magnet': stats.magnet += value; break;
                case 'revival': stats.revival += value; break;
            }
            }
            this._passiveStatsDirty = false;
        }
        
        return this._cachedPassiveStats;
    }
    
    update(dt, player, enemies, canvasWidth, canvasHeight, gameTime = 0) {
        this._gameTime = gameTime; // Сохраняем для getClosestEnemyCached
        const playerStats = this.getCombinedStats(player);
        
        // Update all weapons
        const weaponsArr = this.weapons;
        for (let i = 0, len = weaponsArr.length; i < len; i++) {
            const weapon = weaponsArr[i];
            weapon.update(dt);
            
            if (weapon.canFire()) {
                this.fireWeapon(weapon, player, enemies, playerStats, canvasWidth, canvasHeight);
            }
        }
        
        // Update all projectiles (ОПТИМИЗАЦИЯ: for-i + кэш)
        this._cachedProjectiles = this.projectilePool.getActive();
        const activeProjs = this._cachedProjectiles;
        const px = player.x, py = player.y;
        for (let i = activeProjs.length - 1; i >= 0; i--) {
            const proj = activeProjs[i];
            proj.update(dt, px, py, canvasWidth, canvasHeight);
            
            if (!proj.active) {
                this.projectilePool.release(proj);
            }
        }
    }
    
    /**
     * ОПТИМИЗИРОВАНО: реюзабельный объект вместо создания нового каждый кадр
     */
    getCombinedStats(player) {
        const passiveStats = this.getPassiveStats();
        const s = this._cachedCombinedStats;
        
        s.might = player.getEffectiveMight() * passiveStats.might;
        s.cooldown = player.getEffectiveCooldown() * passiveStats.cooldown;
        s.area = player.area * passiveStats.area;
        s.duration = player.duration * passiveStats.duration;
        s.amount = (player.amount + passiveStats.amount) | 0; // Убедимся что целое
        s.projectileSpeed = player.projectileSpeed * passiveStats.projectileSpeed;
        s.luck = player.luck * passiveStats.luck;
        s.recovery = player.recovery + passiveStats.recovery;
        s.magnet = player.magnet * passiveStats.magnet;
        
        return s;
    }
    
    fireWeapon(weapon, player, enemies, playerStats, canvasWidth, canvasHeight) {
        weapon.fire(playerStats);
        
        // Триггер анимации каста
        if (this.onWeaponFire) {
            this.onWeaponFire(weapon.data.id, weapon.data.type, player.x, player.y);
        }
        
        const stats = weapon.getEffectiveStats(playerStats);
        const amount = stats.amount;
        
        switch (weapon.data.type) {
            case 'melee':
                this.fireMelee(weapon, player, stats);
                break;
                
            case 'projectile':
                this.fireProjectile(weapon, player, enemies, stats, amount);
                break;
                
            case 'thrown':
                this.fireThrown(weapon, player, stats, amount);
                break;
            
            case 'chaos':
                this.fireChaos(weapon, player, stats, amount);
                break;
                
            case 'boomerang':
                this.fireBoomerang(weapon, player, stats, amount);
                break;
                
            case 'orbit':
                this.fireOrbit(weapon, player, stats, amount);
                break;
                
            case 'aura':
                this.fireAura(weapon, player, stats);
                break;
                
            case 'zone':
                this.fireZone(weapon, player, stats, amount, canvasWidth, canvasHeight);
                break;
                
            case 'bounce':
                this.fireBounce(weapon, player, stats, amount);
                break;
                
            case 'lightning':
                this.fireLightning(weapon, player, enemies, stats, amount);
                break;
                
            case 'screen':
                this.fireScreen(weapon, player, enemies, stats);
                break;
                
            case 'freeze':
                this.fireFreeze(weapon, player, enemies, stats);
                break;
                
            case 'shield':
                this.fireShield(player, stats);
                break;
                
            case 'laser':
                this.fireLaser(weapon, player, enemies, stats);
                break;
        }
    }
    
    /**
     * ОПТИМИЗАЦИЯ: Заполняет реюзабельный объект параметров вместо spread
     */
    _fillProjParams(weaponData, damage, size, pierce, speed, duration, knockback, critChance, lifesteal) {
        const p = this._projParams;
        p.id = weaponData.id;
        p.type = weaponData.type;
        p.icon = weaponData.icon;
        p.damage = damage;
        p.size = size;
        p.pierce = pierce;
        p.speed = speed || weaponData.speed || 300;
        p.duration = duration;
        p.knockback = knockback || weaponData.knockback || 0.15;
        p.critChance = critChance || 0;
        p.lifesteal = lifesteal || 0;
        return p;
    }
    
    fireMelee(weapon, player, stats) {
        const proj = this.projectilePool.get();
        if (!proj) return; // FIX: pool exhausted check
        const angle = player.facing > 0 ? 0 : PI;
        
        // ОПТИМИЗИРОВАНО: реюзабельный объект вместо spread
        const params = this._fillProjParams(
            weapon.data, stats.damage, 40 * stats.area, 999,
            weapon.data.speed, 0.3, weapon.data.knockback, 0, stats.lifesteal
        );
        proj.init(params, player.x + player.facing * 30, player.y, angle, this._defaultPlayerStats);
        
        proj.vx = 0;
        proj.vy = 0;
    }
    
    fireProjectile(weapon, player, enemies, stats, amount) {
        // ОПТИМИЗАЦИЯ: заполняем params один раз для всех снарядов
        const params = this._fillProjParams(
            weapon.data, stats.damage, 15 * stats.area, stats.pierce,
            stats.speed, 2, weapon.data.knockback, stats.critChance, 0
        );
        
        // ОПТИМИЗАЦИЯ: кэшированный поиск ближайшего врага
        let target = null;
        const needsTarget = weapon.id === 'magicWand' || weapon.id === 'holyWand' || weapon.id === 'fireWand' || weapon.id === 'hellfire';
        if (needsTarget) {
            target = this.getClosestEnemyCached(player.x, player.y, enemies, this._gameTime);
        }
        
        for (let i = 0; i < amount; i++) {
            const proj = this.projectilePool.get();
            if (!proj) continue; // FIX: pool exhausted check
            
            // Find target
            let angle;
            if (needsTarget) {
                if (target) {
                    angle = Utils.angle(player.x, player.y, target.x, target.y);
                } else {
                    angle = player.facing > 0 ? 0 : PI;
                }
                angle += fastRandomRange(-0.2, 0.2) * i;
            } else {
                angle = player.facing > 0 ? 0 : PI;
                angle += fastRandomRange(-0.3, 0.3);
            }
            
            proj.init(params, player.x, player.y, angle, this._defaultPlayerStats);
        }
    }
    
    fireThrown(weapon, player, stats, amount) {
        // ОПТИМИЗАЦИЯ: заполняем params один раз
        const params = this._fillProjParams(
            weapon.data, stats.damage, 20 * stats.area, stats.pierce,
            stats.speed, 3, weapon.data.knockback, 0, 0
        );
        
        for (let i = 0; i < amount; i++) {
            const proj = this.projectilePool.get();
            if (!proj) continue; // FIX: pool exhausted check
            const angle = -HALF_PI + fastRandomRange(-0.5, 0.5); // Upward
            
            proj.init(params, player.x + fastRandomRange(-20, 20), player.y, angle, this._defaultPlayerStats);
        }
    }
    
    // =========================================================================
    // CHAOS AXES - топоры летят в случайных направлениях (Red Death)
    // =========================================================================
    fireChaos(weapon, player, stats, amount) {
        const params = this._fillProjParams(
            weapon.data, stats.damage, 25 * stats.area, stats.pierce,
            stats.speed, 4, weapon.data.knockback, 0, 0
        );
        
        for (let i = 0; i < amount; i++) {
            const proj = this.projectilePool.get();
            if (!proj) continue; // FIX: pool exhausted check
            // Случайное направление (360 градусов)
            const angle = fastRandomRange(0, TWO_PI);
            
            // Небольшое смещение от игрока
            const offsetX = fastRandomRange(-15, 15);
            const offsetY = fastRandomRange(-15, 15);
            
            proj.init(params, player.x + offsetX, player.y + offsetY, angle, this._defaultPlayerStats);
            
            // Добавляем вращение для визуального эффекта
            proj.spin = fastRandomRange(8, 15) * (fastRandom() > 0.5 ? 1 : -1);
        }
    }
    
    fireBoomerang(weapon, player, stats, amount) {
        // ОПТИМИЗАЦИЯ: заполняем params один раз
        const params = this._fillProjParams(
            weapon.data, stats.damage, 20 * stats.area, 999,
            stats.speed, 5, weapon.data.knockback, stats.critChance, 0
        );
        
        for (let i = 0; i < amount; i++) {
            const proj = this.projectilePool.get();
            if (!proj) continue; // FIX: pool exhausted check
            const baseAngle = player.facing > 0 ? 0 : PI;
            const spreadAngle = (i - (amount - 1) / 2) * 0.3;
            
            proj.init(params, player.x, player.y, baseAngle + spreadAngle, this._defaultPlayerStats);
        }
    }
    
    fireOrbit(weapon, player, stats, amount) {
        // ОПТИМИЗАЦИЯ: заполняем params один раз
        const params = this._fillProjParams(
            weapon.data, stats.damage, 25 * stats.area, 999,
            stats.speed, stats.duration, weapon.data.knockback, 0, 0
        );
        
        // ИСПРАВЛЕНИЕ: Разные птицы имеют разное смещение угла
        // чтобы не накладываться друг на друга
        let angleOffset = 0;
        if (weapon.id === 'ebonyWings') {
            angleOffset = PI; // Ebony Wings - противоположная сторона от Peachone
        } else if (weapon.id === 'vandalier') {
            angleOffset = 0; // Vandalier - стандартно
        }
        
        for (let i = 0; i < amount; i++) {
            const proj = this.projectilePool.get();
            if (!proj) continue; // FIX: pool exhausted check
            proj.initOrbit(params, player.x, player.y, i, amount, this._defaultPlayerStats, angleOffset);
        }
    }
    
    fireAura(weapon, player, stats) {
        // ОПТИМИЗАЦИЯ: заполняем params напрямую
        const params = this._fillProjParams(
            weapon.data, stats.damage, 50 * stats.area, 999,
            weapon.data.speed, 0.3, weapon.data.knockback, 0, stats.lifesteal
        );
        params.slowEffect = weapon.data.slowEffect;
        
        const proj = this.projectilePool.get();
        if (!proj) return; // FIX: pool exhausted check
        proj.initZone(params, player.x, player.y, this._defaultPlayerStats, true); // followOwner = true
    }
    
    fireZone(weapon, player, stats, amount, canvasWidth, canvasHeight) {
        // ОПТИМИЗАЦИЯ: заполняем params один раз
        const params = this._fillProjParams(
            weapon.data, stats.damage, 60 * stats.area, 999,
            weapon.data.speed, stats.duration, weapon.data.knockback, 0, 0
        );
        
        for (let i = 0; i < amount; i++) {
            const proj = this.projectilePool.get();
            if (!proj) continue; // FIX: pool exhausted check
            const x = player.x + fastRandomRange(-canvasWidth / 3, canvasWidth / 3);
            const y = player.y + fastRandomRange(-canvasHeight / 3, canvasHeight / 3);
            
            proj.initZone(params, x, y, this._defaultPlayerStats);
        }
    }
    
    fireBounce(weapon, player, stats, amount) {
        // ОПТИМИЗАЦИЯ: заполняем params один раз
        const params = this._fillProjParams(
            weapon.data, stats.damage, 15 * stats.area, 999,
            stats.speed, stats.duration, weapon.data.knockback, 0, 0
        );
        
        for (let i = 0; i < amount; i++) {
            const proj = this.projectilePool.get();
            if (!proj) continue; // FIX: pool exhausted check
            const angle = fastRandomRange(0, TWO_PI);
            
            proj.init(params, player.x, player.y, angle, this._defaultPlayerStats);
            
            proj.maxBounces = 20;
        }
    }
    
    fireLightning(weapon, player, enemies, stats, amount) {
        const range = 400 * stats.area;
        
        // ОПТИМИЗАЦИЯ: заполняем params один раз
        const params = this._fillProjParams(
            weapon.data, stats.damage, 30 * stats.area, stats.pierce,
            weapon.data.speed, 0.2, weapon.data.knockback, 0, 0
        );
        
        for (let i = 0; i < amount; i++) {
            const target = Utils.getRandomEnemyInRange(player.x, player.y, enemies, range);
            if (target) {
                const proj = this.projectilePool.get();
                proj.init(params, target.x, target.y, 0, this._defaultPlayerStats);
                proj.vx = 0;
                proj.vy = 0;
            }
        }
    }
    
    fireScreen(weapon, player, enemies, stats) {
        // Создаём визуальный эффект пентаграммы
        const proj = this.projectilePool.get();
        proj.init({
            id: weapon.id,
            type: 'screen',
            damage: 0, // Урон наносится отдельно
            size: 400 * stats.area, // Size already includes area scaling
            pierce: 999,
            duration: 1.5,
            lifesteal: 0
        }, player.x, player.y, 0, { might: 1, projectileSpeed: 1, area: 1, duration: 1 }); // area: 1 to avoid double scaling
        proj.vx = 0;
        proj.vy = 0;
        
        // Damage all enemies on screen with knockback from center
        for (let ei = 0, elen = enemies.length; ei < elen; ei++) {
            const enemy = enemies[ei];
            if (!enemy || !enemy.active) continue;
            const angle = fastAtan2(enemy.y - player.y, enemy.x - player.x);
            // +2% урона от maxHp врага
            const totalDamage = stats.damage + enemy.maxHp * 0.02;
            enemy.takeDamage(totalDamage, 0.5, angle);
            
            // Lifesteal от персонажа с бонусами
            const playerLifesteal = player.getEffectiveLifesteal ? player.getEffectiveLifesteal() : (player.lifesteal || 0);
            if (playerLifesteal > 0) {
                player.heal(stats.damage * playerLifesteal);
            }
        }
        
        // Вызываем callback для визуального эффекта
        if (this.onScreenClear) {
            this.onScreenClear(player.x, player.y, weapon.id);
        }
    }
    
    fireFreeze(weapon, player, enemies, stats) {
        const range = 200 * stats.area;
        
        // ОПТИМИЗАЦИЯ: for-i + distanceSq
        const rangeSq = range * range;
        for (let ei = 0; ei < enemies.length; ei++) {
            const enemy = enemies[ei];
            if (!enemy || !enemy.active) continue;
            const distSq = Utils.distanceSq(player.x, player.y, enemy.x, enemy.y);
            if (distSq < rangeSq) {
                enemy.freeze(stats.duration);
            }
        }
    }
    
    fireShield(player, stats) {
        player.setInvincible(stats.duration);
        
        // Визуальный эффект щита
        if (this.onShieldActivate) {
            this.onShieldActivate(player.x, player.y, stats.duration);
        }
    }
    
    /**
     * Fire Death Ray - creates force field and shoots laser beams
     * @param {Object} weapon - Weapon instance
     * @param {Object} player - Player object
     * @param {Array} enemies - Array of enemies
     * @param {Object} stats - Calculated weapon stats
     */
    fireLaser(weapon, player, enemies, stats) {
        const numBeams = stats.amount || 4;
        const beamLength = 600 * stats.area;
        const duration = stats.duration || 2.5;
        
        // Create laser effect entry for ground effects
        if (!this.laserEffects) {
            this.laserEffects = [];
        }
        
        // Create new laser effect
        const effect = {
            x: player.x,
            y: player.y,
            numBeams: numBeams,
            beamLength: beamLength,
            rotation: fastRandom() * TWO_PI,
            rotationSpeed: 0.5 + fastRandom() * 0.5,
            timer: duration,
            maxTimer: duration,
            damage: stats.damage,
            damageTimer: 0,
            damageInterval: 0.2, // Damage every 0.2 seconds
            hitEnemyIds: [] // ОПТИМИЗАЦИЯ: Array вместо Set
        };
        
        this.laserEffects.push(effect);
        
        // Trigger visual callback if exists
        if (this.onLaserActivate) {
            this.onLaserActivate(player.x, player.y, duration);
        }
    }
    
    /**
     * Update laser effects and deal damage
     * ОПТИМИЗИРОВАНО: in-place удаление без splice
     */
    updateLaserEffects(dt, player, enemies, onHit) {
        if (!this.laserEffects) return;
        
        let writeIdx = 0;
        for (let i = 0, len = this.laserEffects.length; i < len; i++) {
            const effect = this.laserEffects[i];
            
            // Update timer
            effect.timer -= dt;
            if (effect.timer <= 0) {
                continue; // Не сохраняем
            }
            
            // Сохраняем активный эффект
            this.laserEffects[writeIdx++] = effect;
            
            // Rotate beams
            effect.rotation += effect.rotationSpeed * dt;
            
            // Damage timer
            effect.damageTimer -= dt;
            if (effect.damageTimer <= 0) {
                effect.damageTimer = effect.damageInterval;
                effect.hitEnemyIds.length = 0; // ОПТИМИЗАЦИЯ: очистка массива
            }
            
            // Check collisions with enemies along each beam
            for (let b = 0; b < effect.numBeams; b++) {
                const angle = effect.rotation + (b / effect.numBeams) * TWO_PI;
                const endX = effect.x + Utils.fastCos(angle) * effect.beamLength;
                const endY = effect.y + Utils.fastSin(angle) * effect.beamLength;
                
                for (let ei = 0, elen = enemies.length; ei < elen; ei++) {
                    const enemy = enemies[ei];
                    if (!enemy || !enemy.active) continue;
                    // ОПТИМИЗАЦИЯ: indexOf вместо Set.has
                    if (effect.hitEnemyIds.indexOf(enemy.id) !== -1) continue;
                    
                    const distSq = this.pointToLineDistanceSq(
                        enemy.x, enemy.y,
                        effect.x, effect.y,
                        endX, endY
                    );
                    
                    const radius = enemy.size + 15;
                    if (distSq < radius * radius) {
                        effect.hitEnemyIds.push(enemy.id); // ОПТИМИЗАЦИЯ: push вместо Set.add
                        const isCrit = fastRandom() < 0.1;
                        // +2% урона от maxHp врага
                        const baseDamage = effect.damage + enemy.maxHp * 0.02;
                        const damage = baseDamage * (isCrit ? 2 : 1);
                        const killed = enemy.takeDamage(damage);
                        
                        const playerLifesteal = player.getEffectiveLifesteal ? player.getEffectiveLifesteal() : (player.lifesteal || 0);
                        if (playerLifesteal > 0) {
                            player.heal(damage * playerLifesteal);
                        }
                        
                        if (onHit) {
                            onHit(enemy, damage, isCrit, killed, 'deathRay');
                        }
                    }
                }
            }
        }
        this.laserEffects.length = writeIdx;
    }
    
    /**
     * Calculate squared distance from point to line segment
     */
    pointToLineDistanceSq(px, py, x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const lengthSq = dx * dx + dy * dy;
        
        if (lengthSq === 0) {
            const dxp = px - x1;
            const dyp = py - y1;
            return dxp * dxp + dyp * dyp;
        }
        
        let t = ((px - x1) * dx + (py - y1) * dy) / lengthSq;
        t = Math.max(0, Math.min(1, t));
        
        const nearestX = x1 + t * dx;
        const nearestY = y1 + t * dy;
        
        const ddx = px - nearestX;
        const ddy = py - nearestY;
        return ddx * ddx + ddy * ddy;
    }
    
    /**
     * ОПТИМИЗИРОВАННАЯ проверка коллизий с использованием Spatial Grid
     * Сложность: O(n * k) вместо O(n * m), где k << m
     */
    checkCollisions(enemies, player, onHit, spatialGrid = null) {
        const projectiles = this._cachedProjectiles || this.projectilePool.getActive();
        
        // Если есть spatial grid - используем оптимизированный путь
        if (spatialGrid && projectiles.length > 5 && enemies.length > 50) {
            this.checkCollisionsOptimized(projectiles, spatialGrid, player, onHit);
            return;
        }
        
        // Fallback на обычный метод для малого количества объектов (ОПТИМИЗАЦИЯ: for-i)
        const projLen = projectiles.length;
        const enemyLen = enemies.length;
        for (let pi = 0; pi < projLen; pi++) {
            const proj = projectiles[pi];
            if (!proj.active) continue;
            
            const projX = proj.x, projY = proj.y, projSize = proj.size;
            
            for (let ei = 0; ei < enemyLen; ei++) {
                const enemy = enemies[ei];
                if (!enemy || !enemy.active) continue;
                if (!proj.canHit(enemy)) continue;
                
                const dx = projX - enemy.x;
                const dy = projY - enemy.y;
                const distSq = dx * dx + dy * dy;
                const radiusSum = projSize + enemy.size;
                
                if (distSq < radiusSum * radiusSum) {
                    this.processHit(proj, enemy, player, onHit);
                }
            }
        }
    }
    
    /**
     * Оптимизированная проверка коллизий через Spatial Grid (for-i)
     */
    checkCollisionsOptimized(projectiles, spatialGrid, player, onHit) {
        const projLen = projectiles.length;
        for (let pi = 0; pi < projLen; pi++) {
            const proj = projectiles[pi];
            if (!proj.active) continue;
            
            const projX = proj.x, projY = proj.y, projSize = proj.size;
            
            // Получаем только ближайших врагов из spatial grid
            const nearbyEnemies = spatialGrid.query(projX, projY, projSize + 50);
            const nearbyLen = nearbyEnemies.length;
            
            for (let ei = 0; ei < nearbyLen; ei++) {
                const enemy = nearbyEnemies[ei];
                if (!enemy || !enemy.active) continue;
                if (!proj.canHit(enemy)) continue;
                
                const dx = projX - enemy.x;
                const dy = projY - enemy.y;
                const distSq = dx * dx + dy * dy;
                const radiusSum = projSize + enemy.size;
                
                if (distSq < radiusSum * radiusSum) {
                    this.processHit(proj, enemy, player, onHit);
                }
            }
        }
    }
    
    /**
     * Обработка попадания (выделено для переиспользования)
     */
    processHit(proj, enemy, player, onHit) {
        let damage = proj.damage;
        let isCrit = false;
        
        // === ПРОЦЕНТНЫЙ УРОН: +2% от максимального HP врага ===
        const percentDamage = enemy.maxHp * 0.02;
        damage += percentDamage;
        
        // Critical hit
        if (proj.critChance > 0 && fastRandom() < proj.critChance) {
            damage *= 2;
            isCrit = true;
        }
        
        const angle = fastAtan2(enemy.y - proj.y, enemy.x - proj.x);
        const killed = enemy.takeDamage(damage, proj.knockback, angle);
        
        proj.hit(enemy);
        
        // Lifesteal (от оружия + от персонажа с бонусами)
        const playerLifesteal = player.getEffectiveLifesteal ? player.getEffectiveLifesteal() : (player.lifesteal || 0);
        const totalLifesteal = (proj.lifesteal || 0) + playerLifesteal;
        if (totalLifesteal > 0) {
            player.heal(damage * totalLifesteal);
        }
        
        // Slow effect
        if (proj.weapon && proj.weapon.slowEffect) {
            enemy.slow(proj.weapon.slowEffect, 1);
        }
        
        // Pyromancer burn effect
        if (player.character?.bonusEffect) {
            const bonuses = player.character.bonusEffect(player.level);
            if (bonuses.burnDamage && bonuses.burnDamage > 0) {
                enemy.applyBurn(bonuses.burnDamage, 3); // 3 секунды горения
            }
        }
        
        onHit(enemy, damage, isCrit, killed, proj.weapon?.id || 'default');
    }
    
    getEvolvableWeapons() {
        const evolvable = [];
        
        const weaponsArr = this.weapons;
        for (let i = 0, len = weaponsArr.length; i < len; i++) {
            const weapon = weaponsArr[i];
            if (weapon.canEvolve(this.passiveItems)) {
                evolvable.push(weapon);
            }
        }
        
        return evolvable;
    }
    
    evolveWeapon(weapon) {
        if (!weapon.canEvolve(this.passiveItems)) return null;
        
        const evolvedData = GAME_DATA.evolvedWeapons[weapon.data.evolution];
        if (!evolvedData) return null;
        
        // Replace weapon with evolved version
        const index = this.weapons.indexOf(weapon);
        if (index === -1) return null;
        
        const evolvedWeapon = new WeaponInstance(evolvedData, true);
        evolvedWeapon.level = 8;
        this.weapons[index] = evolvedWeapon;
        
        return evolvedWeapon;
    }
    
    /**
     * Отрисовка ground-эффектов (пентаграмма, лазеры и т.п.) - рисуется ПОД врагами и игроком
     */
    drawGroundEffects(ctx, cameraX, cameraY, frame = 0) {
        // Pentagram effects (ОПТИМИЗАЦИЯ: используем кэш + for-i)
        const projs = this._cachedProjectiles || this.projectilePool.getActive();
        for (let i = 0, len = projs.length; i < len; i++) {
            const proj = projs[i];
            // Только screen-type снаряды (пентаграмма)
            if (proj.weapon && proj.weapon.type === 'screen') {
            proj.draw(ctx, cameraX, cameraY, frame);
        }
    }
    
        // Laser beam effects
        this.drawLaserEffects(ctx, cameraX, cameraY, frame);
    }
    
    /**
     * Draw Death Ray laser effects - СИЛЬНО ОПТИМИЗИРОВАННАЯ версия
     */
    drawLaserEffects(ctx, cameraX, cameraY, frame) {
        if (!this.laserEffects || this.laserEffects.length === 0) return;
        
        const effects = this.laserEffects;
        for (let i = 0, len = effects.length; i < len; i++) {
            const effect = effects[i];
            const screenX = effect.x - cameraX;
            const screenY = effect.y - cameraY;
            const progress = effect.timer / effect.maxTimer;
            const pulse = 0.85 + Utils.fastSin(frame * 0.3) * 0.15;
            
            // ===== СВЕЧЕНИЕ (уменьшено с 40 до 15) =====
            ctx.shadowColor = 'rgba(255, 0, 50, 0.7)';
            setShadowBlur(ctx, 15);
            
            // ===== FORCE FIELD (1 кольцо вместо 4) =====
            const fieldRadius = 55 * pulse;
            
            // Одно свечение вместо 4 колец с градиентами
            ctx.globalAlpha = 0.25 * progress;
            ctx.fillStyle = 'rgba(255, 50, 80, 0.3)';
            ctx.beginPath();
            ctx.arc(screenX, screenY, fieldRadius * 1.5, 0, TWO_PI);
            ctx.fill();
            ctx.globalAlpha = 1;
            
            // Основное кольцо
            ctx.strokeStyle = rgba(255, 100, 100, 0.6 * progress);
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(screenX, screenY, fieldRadius, 0, TWO_PI);
            ctx.stroke();
            
            // === ЧАСТИЦЫ (БАТЧИНГ: один path) ===
            ctx.fillStyle = rgba(255, 200, 200, 0.8);
            const pDist = fieldRadius * 0.9;
            const rotOffset = effect.rotation * 2.5;
            const pStep = TWO_PI / 6;
            ctx.beginPath();
            for (let p = 0; p < 6; p++) {
                const pAngle = rotOffset + p * pStep;
                const px = screenX + Utils.fastCos(pAngle) * pDist;
                const py = screenY + Utils.fastSin(pAngle) * pDist;
                ctx.moveTo(px + 2.5, py);
                ctx.arc(px, py, 2.5, 0, TWO_PI);
            }
            ctx.fill();
            
            // ===== ЛАЗЕРНЫЕ ЛУЧИ (упрощённые) =====
            ctx.lineCap = 'round';
            for (let b = 0; b < effect.numBeams; b++) {
                const angle = effect.rotation + (b / effect.numBeams) * TWO_PI;
                const beamStartX = screenX + Utils.fastCos(angle) * fieldRadius;
                const beamStartY = screenY + Utils.fastSin(angle) * fieldRadius;
                const endX = screenX + Utils.fastCos(angle) * effect.beamLength;
                const endY = screenY + Utils.fastSin(angle) * effect.beamLength;
                
                // Свечение луча (1 вместо 2)
                ctx.strokeStyle = rgba(180, 20, 20, 0.35 * progress);
                ctx.lineWidth = 18;
                ctx.beginPath();
                ctx.moveTo(beamStartX, beamStartY);
                ctx.lineTo(endX, endY);
                ctx.stroke();
                
                // Ядро луча
                ctx.strokeStyle = rgba(255, 150, 150, 0.9 * progress);
                ctx.lineWidth = 5;
                ctx.beginPath();
                ctx.moveTo(beamStartX, beamStartY);
                ctx.lineTo(endX, endY);
                ctx.stroke();
                
                // Белое ядро
                ctx.strokeStyle = rgba(255, 230, 230, 0.8 * progress);
                ctx.lineWidth = 2;
                ctx.stroke();
            }
            
            // === ЦЕНТРАЛЬНОЕ ЯДРО (простой круг) ===
            ctx.fillStyle = rgba(255, 200, 200, 0.5 * progress);
            ctx.beginPath();
            ctx.arc(screenX, screenY, fieldRadius * 0.25, 0, TWO_PI);
            ctx.fill();
            
            ctx.fillStyle = '#ffffff';
            ctx.globalAlpha = 0.7 * progress;
            ctx.beginPath();
            ctx.arc(screenX, screenY, fieldRadius * 0.12, 0, TWO_PI);
            ctx.fill();
            ctx.globalAlpha = 1;
        }
        
        setShadowBlur(ctx, 0);
    }
    
    /**
     * Отрисовка всех снарядов с анимациями (кроме ground effects)
     * @param {CanvasRenderingContext2D} ctx - контекст рисования
     * @param {number} cameraX - смещение камеры X
     * @param {number} cameraY - смещение камеры Y
     * @param {number} frame - номер кадра для анимаций
     */
    draw(ctx, cameraX, cameraY, frame = 0) {
        // ОПТИМИЗАЦИЯ: for-i + кэш
        const activeProjs = this._cachedProjectiles || this.projectilePool.getActive();
        const len = activeProjs.length;
        
        // ОТКЛЮЧЕНО: LOD режим убран для сохранения качества визуальных эффектов
        // Белые круги вместо анимаций - неприемлемо для игрока
        const simplifiedMode = false; // Всегда полное качество
        
        for (let i = 0; i < len; i++) {
            const proj = activeProjs[i];
            // Пропускаем screen-type снаряды (они рисуются в drawGroundEffects)
            if (proj.weapon && proj.weapon.type === 'screen') continue;
            proj.draw(ctx, cameraX, cameraY, frame, simplifiedMode);
        }
    }
    
    reset() {
        this.weapons = [];
        this.passiveItems = [];
        this.projectilePool.releaseAll();
        this._passiveStatsDirty = true; // Сбросить кэш
}
}
