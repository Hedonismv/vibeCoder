/**
 * ============================================================================
 * DYNAMIC LIGHTING SYSTEM - ДИНАМИЧЕСКОЕ ОСВЕЩЕНИЕ
 * ============================================================================
 * 
 * Этот модуль создаёт атмосферное освещение в стиле Diablo:
 * 
 * ТИПЫ ИСТОЧНИКОВ СВЕТА:
 * - Игрок: постоянный свет вокруг персонажа
 * - Оружие: временные вспышки от атак (огонь, молния, святой свет)
 * - Декорации: фонари, факелы, свечи, магические кристаллы
 * - Враги: некоторые враги светятся (призраки, огненные мобы)
 * 
 * ЭФФЕКТЫ:
 * - Глобальная темнота (base darkness overlay)
 * - Мерцание (flicker) для свечей и факелов
 * - Пульсация для магических источников
 * - Плавное появление/исчезание
 * 
 * РЕНДЕРИНГ:
 * - Additive blending для наложения света
 * - Радиальные градиенты для мягких краёв
 * - globalCompositeOperation: 'lighter' для смешивания
 * 
 * ОПТИМИЗАЦИИ:
 * - Object Pool для источников света
 * - Кэш hex→rgb конверсий
 * - Frustum culling (не рендерим свет за экраном)
 * - Кэш радиальных градиентов
 * 
 * @fileoverview Система динамического освещения
 * @author Magic Baser Team
 */

// ===== DYNAMIC LIGHTING SYSTEM =====
// Система динамического освещения в стиле Diablo
// Создаёт атмосферу тьмы с источниками света от скиллов, фонарей и игрока

// ===== ОПТИМИЗАЦИЯ: Кэш hex→rgb конверсий =====
const HEX_RGB_CACHE = new Map();
const HEX_RGB_CACHE_MAX = 500; // FIX: Лимит размера кэша

function fastHexToRgb(hex) {
    let cached = HEX_RGB_CACHE.get(hex);
    if (cached) return cached;
    
    // Быстрый парсинг без regex
    const h = hex.charAt(0) === '#' ? hex.slice(1) : hex;
    if (h.length !== 6) return null;
    
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    
    // FIX: Number.isNaN вместо isNaN для строгой проверки
    if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return null;
    
    // FIX: Очищаем кэш если он слишком большой
    if (HEX_RGB_CACHE.size >= HEX_RGB_CACHE_MAX) {
        HEX_RGB_CACHE.clear();
    }
    
    cached = { r, g, b };
    HEX_RGB_CACHE.set(hex, cached);
    return cached;
}

/**
 * Класс источника света
 * @class LightSource
 */
class LightSource {
    /**
     * @param {number} x - позиция X
     * @param {number} y - позиция Y
     * @param {number} radius - радиус света
     * @param {string} color - цвет света (hex или rgb)
     * @param {number} intensity - интенсивность (0-1)
     * @param {boolean} flicker - мерцание
     */
    constructor(x, y, radius, color, intensity = 1, flicker = false) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.baseRadius = radius;
        this.color = color;
        this.intensity = intensity;
        this.baseIntensity = intensity;
        this.flicker = flicker;
        this.flickerOffset = fastRandom() * TWO_PI;
        this.active = true;
    }
    
    /**
     * Обновление источника света
     * @param {number} dt - delta time
     * @param {number} time - общее время
     */
    update(dt, time) {
        if (this.flicker) {
            // Эффект мерцания для фонарей и свечей
            const flicker1 = Utils.fastSin(time * 8 + this.flickerOffset) * 0.1;
            const flicker2 = Utils.fastSin(time * 12 + this.flickerOffset * 2) * 0.05;
            const flicker3 = fastRandom() * 0.05;
            
            this.intensity = this.baseIntensity * (1 + flicker1 + flicker2 + flicker3);
            this.radius = this.baseRadius * (1 + flicker1 * 0.3);
        }
    }
}

/**
 * Предустановки цветов для разных типов света
 */
const LIGHT_PRESETS = {
    // Скиллы и оружие
    fire: { color: '#ff6600', radius: 80, intensity: 0.9 },
    lightning: { color: '#88ddff', radius: 70, intensity: 0.95 },
    magic: { color: '#aa44ff', radius: 60, intensity: 0.8 },
    holy: { color: '#ffffaa', radius: 70, intensity: 0.85 },
    ice: { color: '#44aaff', radius: 50, intensity: 0.7 },
    blood: { color: '#ff2222', radius: 40, intensity: 0.6 },
    pentagram: { color: '#ff3366', radius: 200, intensity: 1.2 },  // Эффект воскрешения
    garlic: { color: '#aaffaa', radius: 100, intensity: 0.4 },
    whip: { color: '#ffaa44', radius: 30, intensity: 0.5 },
    knife: { color: '#cccccc', radius: 20, intensity: 0.3 },
    axe: { color: '#aaaacc', radius: 25, intensity: 0.4 },
    cross: { color: '#ffdd44', radius: 60, intensity: 0.8 },
    
    // Окружение - увеличенные радиусы и интенсивность
    lantern: { color: '#ff8844', radius: 220, intensity: 0.95, flicker: true },
    candle: { color: '#ffaa66', radius: 120, intensity: 0.8, flicker: true },
    torch: { color: '#ff6622', radius: 200, intensity: 1.0, flicker: true },
    player: { color: '#9988ff', radius: 350, intensity: 0.95 },
    
    // Новые источники света
    magicCrystal: { color: '#aa66ff', radius: 180, intensity: 0.85, flicker: true },
    blueCrystal: { color: '#44aaff', radius: 160, intensity: 0.8, flicker: true },
    greenCrystal: { color: '#44ff88', radius: 150, intensity: 0.75, flicker: true },
    fireBrazier: { color: '#ff4400', radius: 250, intensity: 1.0, flicker: true },
    soulFlame: { color: '#00ffaa', radius: 140, intensity: 0.7, flicker: true },
    runicStone: { color: '#ff44aa', radius: 130, intensity: 0.65, flicker: true },
    holyShrine: { color: '#ffffaa', radius: 200, intensity: 0.9, flicker: true },
    mushroom: { color: '#88ff44', radius: 80, intensity: 0.5, flicker: false },
    
    // Боссы
    boss: { color: '#ff0000', radius: 200, intensity: 0.8 },
    death: { color: '#440044', radius: 250, intensity: 0.7 }
};

/**
 * Главный класс системы освещения
 * @class LightingSystem
 */
class LightingSystem {
    /**
     * @param {Game} game - ссылка на игру
     */
    constructor(game) {
        this.game = game;
        this.lights = [];
        this.staticLights = []; // Фонари, свечи - не меняются
        this.dynamicLights = []; // Снаряды, скиллы
        this.flashLights = [];   // Короткие вспышки от смертей/ультов
        this.ambientLight = 0.45; // Базовое освещение (0 = полная тьма, 1 = полный свет)
        this.time = 0;
        
        // Создаём offscreen canvas для рендера освещения
        this.lightCanvas = document.createElement('canvas');
        this.lightCtx = this.lightCanvas.getContext('2d');
        
        // Для оптимизации - рендерим свет в меньшем разрешении
        this.lightScale = 0.5;
        
        // ОПТИМИЗАЦИЯ: переиспользуемый массив для всех источников света
        this._allLights = [];
        
        // ОПТИМИЗАЦИЯ: реюзабельный объект для света игрока (избегаем создания каждый кадр)
        this._playerLight = { x: 0, y: 0, radius: 0, color: '', intensity: 0 };
        
        // ОПТИМИЗАЦИЯ: кэш градиентов освещения (ключ = radius_intensity)
        this._gradientCache = new Map();
        this._gradientCacheMax = 50; // Максимум кэшированных градиентов
        
        // ОПТИМИЗАЦИЯ: кэш glow текстур для renderGlowEffects
        this._glowCache = new Map();
        
        // ОПТИМИЗАЦИЯ: Пул для динамических источников света (избегаем new LightSource каждый кадр)
        this._dynamicLightPool = [];
        this._dynamicLightPoolSize = 100;
        for (let i = 0; i < this._dynamicLightPoolSize; i++) {
            this._dynamicLightPool.push({
                x: 0, y: 0, radius: 0, baseRadius: 0,
                color: '', intensity: 0, baseIntensity: 0,
                flicker: false, flickerOffset: 0, active: false, owner: null
            });
        }
        this._dynamicLightIndex = 0;
        
        // ОПТИМИЗАЦИЯ: Лимит динамических источников света
        this._maxDynamicLights = 50;
    }
    
    /**
     * ОПТИМИЗАЦИЯ: Получить предрисованную текстуру света
     * Вместо создания градиента каждый кадр - используем offscreen canvas
     * @param {number} radius - радиус света
     * @param {number} intensity - интенсивность
     * @returns {HTMLCanvasElement} - текстура света
     */
    _getLightTexture(radius, intensity) {
        // Округляем для лучшего кэширования (шаг 10px для радиуса)
        const rKey = Math.max(10, Math.round(radius / 10) * 10); // Минимум 10px
        const iKey = Math.round(intensity * 5) / 5; // 0.0, 0.2, 0.4, 0.6, 0.8, 1.0
        const key = `${rKey}_${iKey}`;
        
        if (this._gradientCache.has(key)) {
            return this._gradientCache.get(key);
        }
        
        // Создаём offscreen canvas с предрисованным светом
        const size = Math.max(20, rKey * 2); // Минимум 20px
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        
        // Рисуем градиент один раз
        const gradient = ctx.createRadialGradient(rKey, rKey, 0, rKey, rKey, rKey);
        gradient.addColorStop(0, rgba(255, 255, 255, iKey));
        gradient.addColorStop(0.4, rgba(255, 255, 255, iKey * 0.6));
        gradient.addColorStop(0.7, rgba(255, 255, 255, iKey * 0.3));
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);
        
        // LRU: если кэш переполнен, удаляем старые
        if (this._gradientCache.size >= this._gradientCacheMax) {
            const firstKey = this._gradientCache.keys().next().value;
            this._gradientCache.delete(firstKey);
        }
        
        this._gradientCache.set(key, canvas);
        return canvas;
    }
    
    /**
     * ОПТИМИЗАЦИЯ: Получить предрисованную цветную текстуру света
     * @param {number} radius - радиус
     * @param {string} color - hex цвет
     * @returns {HTMLCanvasElement} - текстура
     */
    _getColoredLightTexture(radius, color) {
        const rKey = Math.max(10, Math.round(radius / 10) * 10); // Минимум 10px
        const key = `color_${rKey}_${color}`;
        
        if (this._gradientCache.has(key)) {
            return this._gradientCache.get(key);
        }
        
        const rgb = fastHexToRgb(color);
        if (!rgb) return null;
        
        const size = Math.max(20, rKey * 2); // Минимум 20px
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        
        const gradient = ctx.createRadialGradient(rKey, rKey, 0, rKey, rKey, rKey);
        gradient.addColorStop(0, rgba(rgb.r, rgb.g, rgb.b, 0.3));
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, size, size);
        
        if (this._gradientCache.size >= this._gradientCacheMax) {
            const firstKey = this._gradientCache.keys().next().value;
            this._gradientCache.delete(firstKey);
        }
        
        this._gradientCache.set(key, canvas);
        return canvas;
    }
    
    /**
     * Инициализация канваса освещения
     * @param {number} width - ширина
     * @param {number} height - высота
     */
    init(width, height) {
        this.lightCanvas.width = (width * this.lightScale) | 0;
        this.lightCanvas.height = (height * this.lightScale) | 0;
    }
    
    /**
     * Добавить статический источник света (фонарь)
     * @param {number} x - мировая позиция X
     * @param {number} y - мировая позиция Y
     * @param {string} type - тип света из LIGHT_PRESETS
     */
    addStaticLight(x, y, type = 'lantern') {
        const preset = LIGHT_PRESETS[type] || LIGHT_PRESETS.lantern;
        const light = new LightSource(
            x, y,
            preset.radius,
            preset.color,
            preset.intensity,
            preset.flicker || false
        );
        light.type = type; // Сохраняем тип для отрисовки спрайта
        this.staticLights.push(light);
        return light;
    }
    
    /**
     * Добавить динамический источник света (снаряд)
     * ОПТИМИЗАЦИЯ: использует пул объектов вместо new LightSource
     * @param {number} x - позиция X
     * @param {number} y - позиция Y
     * @param {string} type - тип света
     * @param {Object} owner - владелец (для отслеживания позиции)
     */
    addDynamicLight(x, y, type, owner = null) {
        // ОПТИМИЗАЦИЯ: Лимит динамических источников света
        if (this._dynamicLightIndex >= this._maxDynamicLights) return null;
        
        const preset = LIGHT_PRESETS[type] || LIGHT_PRESETS.magic;
        
        // ОПТИМИЗАЦИЯ: берём из пула вместо new
        const light = this._dynamicLightPool[this._dynamicLightIndex++];
        light.x = x;
        light.y = y;
        light.radius = preset.radius;
        light.baseRadius = preset.radius;
        light.color = preset.color;
        light.intensity = preset.intensity;
        light.baseIntensity = preset.intensity;
        light.flicker = preset.flicker || false;
        light.flickerOffset = fastRandom() * TWO_PI;
        light.active = true;
        light.owner = owner;
        
        this.dynamicLights.push(light);
        return light;
    }

    /**
     * Короткая вспышка света (умирающие огни, ульты)
     * @param {number} x
     * @param {number} y
     * @param {string} type - тип из LIGHT_PRESETS
     * @param {number} lifetime - длительность в секундах
     * @param {number} radiusMult - множитель радиуса
     * @param {number} intensityMult - множитель яркости
     */
    addFlash(x, y, type = 'magic', lifetime = 0.35, radiusMult = 1, intensityMult = 1) {
        
        const preset = LIGHT_PRESETS[type] || LIGHT_PRESETS.magic;
        const flash = {
            x,
            y,
            radius: preset.radius * radiusMult,
            baseRadius: preset.radius * radiusMult,
            color: preset.color,
            intensity: preset.intensity * intensityMult,
            baseIntensity: preset.intensity * intensityMult,
            lifetime,
            maxLifetime: lifetime,
            flicker: false
        };
        this.flashLights.push(flash);
        return flash;
    }
    
    /**
     * Удалить динамический свет
     * @param {LightSource} light - источник света
     */
    removeDynamicLight(light) {
        // ОПТИМИЗАЦИЯ: swap-and-pop вместо indexOf + splice
        const arr = this.dynamicLights;
        const index = arr.indexOf(light);
        if (index !== -1) {
            const lastIdx = arr.length - 1;
            if (index !== lastIdx) {
                arr[index] = arr[lastIdx];
            }
            arr.pop();
        }
    }
    
    /**
     * Очистить все динамические источники
     * ОПТИМИЗАЦИЯ: не создаём новый массив, сбрасываем индекс пула
     */
    clearDynamicLights() {
        this.dynamicLights.length = 0;  // Очищаем без создания нового массива
        this._dynamicLightIndex = 0;     // Сбрасываем индекс пула
    }
    
    /**
     * Обновление системы освещения
     * ОПТИМИЗАЦИЯ: swap-and-pop вместо splice
     * @param {number} dt - delta time
     */
    update(dt) {
        this.time += dt;
        
        // Обновляем статические источники (мерцание) - for-i оптимизация
        const stLen = this.staticLights.length;
        for (let i = 0; i < stLen; i++) {
            this.staticLights[i].update(dt, this.time);
        }
        
        // Обновляем динамические источники (ОПТИМИЗИРОВАНО)
        let dlWriteIndex = 0;
        for (let i = 0; i < this.dynamicLights.length; i++) {
            const light = this.dynamicLights[i];
            let shouldKeep = true;
            
            // Если есть владелец, следуем за ним
            if (light.owner) {
                if (!light.owner.active) {
                    // Владелец неактивен - помечаем на удаление
                    shouldKeep = false;
                } else {
                    light.x = light.owner.x;
                    light.y = light.owner.y;
                }
            }
            
            if (shouldKeep) {
                // Inline update logic (objects in pool don't have update method)
                if (light.flicker) {
                    const flicker1 = Utils.fastSin(this.time * 8 + light.flickerOffset) * 0.1;
                    const flicker2 = Utils.fastSin(this.time * 12 + light.flickerOffset * 2) * 0.05;
                    const flicker3 = fastRandom() * 0.05;
                    light.intensity = light.baseIntensity * (1 + flicker1 + flicker2 + flicker3);
                    light.radius = light.baseRadius * (1 + flicker1 * 0.3);
                }
                if (dlWriteIndex !== i) {
                    this.dynamicLights[dlWriteIndex] = light;
                }
                dlWriteIndex++;
            }
        }
        this.dynamicLights.length = dlWriteIndex;

        // Обновляем вспышки и удаляем затухшие (ОПТИМИЗИРОВАНО)
        let flWriteIndex = 0;
        for (let i = 0; i < this.flashLights.length; i++) {
            const flash = this.flashLights[i];
            flash.lifetime -= dt;
            
            if (flash.lifetime > 0) {
                const fade = flash.lifetime / flash.maxLifetime;
                flash.intensity = flash.baseIntensity * fade;
                flash.radius = flash.baseRadius * (0.8 + fade * 0.4);
                
                if (flWriteIndex !== i) {
                    this.flashLights[flWriteIndex] = flash;
                }
                flWriteIndex++;
            }
        }
        this.flashLights.length = flWriteIndex;
    }
    
    /**
     * Рендер освещения
     * @param {CanvasRenderingContext2D} ctx - контекст основного канваса
     * @param {number} cameraX - позиция камеры X
     * @param {number} cameraY - позиция камеры Y
     * @param {number} screenWidth - ширина экрана
     * @param {number} screenHeight - высота экрана
     */
    render(ctx, cameraX, cameraY, screenWidth, screenHeight) {
        const lctx = this.lightCtx;
        const scale = this.lightScale;
        const w = this.lightCanvas.width;
        const h = this.lightCanvas.height;
        
        // Заполняем тёмным цветом (ambient)
        lctx.fillStyle = rgba(0, 0, 0, 1 - this.ambientLight);
        lctx.fillRect(0, 0, w, h);
        
        // Режим наложения для добавления света
        lctx.globalCompositeOperation = 'destination-out';
        
        // ОПТИМИЗАЦИЯ: используем переиспользуемый массив вместо spread
        const allLights = this._allLights;
        allLights.length = 0; // Очищаем без создания нового массива
        
        // Добавляем источники света (избегаем spread operator)
        for (let i = 0; i < this.staticLights.length; i++) {
            allLights.push(this.staticLights[i]);
        }
        for (let i = 0; i < this.dynamicLights.length; i++) {
            allLights.push(this.dynamicLights[i]);
        }
        for (let i = 0; i < this.flashLights.length; i++) {
            allLights.push(this.flashLights[i]);
        }
        
        // Добавляем свет от игрока - большой радиус для хорошей видимости
        // ОПТИМИЗИРОВАНО: реюзабельный объект
        if (this.game.player) {
            const preset = LIGHT_PRESETS.player;
            const pl = this._playerLight;
            pl.x = this.game.player.x;
            pl.y = this.game.player.y;
            pl.radius = preset.radius;
            pl.color = preset.color;
            pl.intensity = preset.intensity;
            allLights.push(pl);
        }
        
        // Рендерим каждый источник света (for-i оптимизация)
        const allLen = allLights.length;
        for (let i = 0; i < allLen; i++) {
            const light = allLights[i];
            // Конвертируем мировые координаты в экранные
            const screenX = (light.x - cameraX) * scale;
            const screenY = (light.y - cameraY) * scale;
            const radius = light.radius * scale;
            
            // Проверяем видимость (frustum culling)
            if (screenX + radius < 0 || screenX - radius > w ||
                screenY + radius < 0 || screenY - radius > h) {
                continue;
            }
            
            // Проверка на валидность значений
            if (!isFinite(screenX) || !isFinite(screenY) || !isFinite(radius) || radius <= 0) continue;
            
            // ОПТИМИЗАЦИЯ: используем предрисованную текстуру света
            const lightTex = this._getLightTexture(radius, light.intensity);
            if (lightTex) {
                const size = lightTex.width;
                lctx.drawImage(lightTex, screenX - size/2, screenY - size/2);
            }
        }
        
        // Сбрасываем режим наложения
        lctx.globalCompositeOperation = 'source-over';
        
        // Добавляем цветные ореолы от источников света
        lctx.globalCompositeOperation = 'source-atop';
        
        // ОПТИМИЗАЦИЯ: for-i вместо for-of, кэш цветных текстур
        const lightsLen = allLights.length;
        for (let i = 0; i < lightsLen; i++) {
            const light = allLights[i];
            if (!light.color) continue;
            
            const screenX = (light.x - cameraX) * scale;
            const screenY = (light.y - cameraY) * scale;
            const radius = light.radius * scale * 0.5;
            
            // Frustum culling
            if (screenX + radius < 0 || screenX - radius > w ||
                screenY + radius < 0 || screenY - radius > h) {
                continue;
            }
            
            if (!isFinite(screenX) || !isFinite(screenY) || radius <= 0) continue;
            
            // ОПТИМИЗАЦИЯ: используем кэшированную цветную текстуру
            const colorTex = this._getColoredLightTexture(radius, light.color);
            if (colorTex) {
                const size = colorTex.width;
                lctx.drawImage(colorTex, screenX - size/2, screenY - size/2);
            }
        }
        
        lctx.globalCompositeOperation = 'source-over';
        
        // ОПТИМИЗАЦИЯ: ручное сохранение вместо ctx.save/restore
        const prevCompositeOp = ctx.globalCompositeOperation;
        const prevAlpha = ctx.globalAlpha;
        
        // Накладываем на основной канвас
        ctx.globalCompositeOperation = 'multiply';
        ctx.drawImage(this.lightCanvas, 0, 0, screenWidth, screenHeight);
        
        // Добавляем glow эффекты поверх
        this.renderGlowEffects(ctx, cameraX, cameraY, allLights);
        
        // Восстанавливаем
        ctx.globalCompositeOperation = prevCompositeOp;
        ctx.globalAlpha = prevAlpha;
    }
    
    /**
     * Рендер glow эффектов поверх всего
     * ОПТИМИЗАЦИЯ: без ctx.save/restore
     * @param {CanvasRenderingContext2D} ctx - контекст
     * @param {number} cameraX - камера X
     * @param {number} cameraY - камера Y
     * @param {Array} lights - массив источников
     */
    renderGlowEffects(ctx, cameraX, cameraY, lights) {
        ctx.globalCompositeOperation = 'screen';
        
        // ОПТИМИЗАЦИЯ: for-i вместо for-of
        const len = lights.length;
        for (let i = 0; i < len; i++) {
            const light = lights[i];
            if (!light.color || light.intensity < 0.5) continue;
            
            const screenX = light.x - cameraX;
            const screenY = light.y - cameraY;
            const radius = light.radius * 0.3;
            
            // Проверка на валидность значений
            if (radius <= 0) continue;
            
            const rgb = fastHexToRgb(light.color);
            if (!rgb) continue;
            
            // ОПТИМИЗАЦИЯ: Используем кэшированную текстуру glow вместо gradient каждый кадр
            const glowKey = `glow_${light.color}_${Math.round(radius)}`;
            let glowCanvas = this._glowCache.get(glowKey);
            
            if (!glowCanvas) {
                const size = Math.ceil(radius * 2);
                glowCanvas = document.createElement('canvas');
                glowCanvas.width = Math.max(4, size);
                glowCanvas.height = Math.max(4, size);
                const gctx = glowCanvas.getContext('2d');
                
                const gradient = gctx.createRadialGradient(
                    radius, radius, 0,
                    radius, radius, radius
                );
                gradient.addColorStop(0, rgba(rgb.r, rgb.g, rgb.b, 0.2));
                gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
                
                gctx.fillStyle = gradient;
                gctx.fillRect(0, 0, size, size);
                
                this._glowCache.set(glowKey, glowCanvas);
                // Лимит кэша
                if (this._glowCache.size > 100) {
                    const firstKey = this._glowCache.keys().next().value;
                    this._glowCache.delete(firstKey);
                }
            }
            
            ctx.globalAlpha = light.intensity;
            ctx.drawImage(glowCanvas, (screenX - radius) | 0, (screenY - radius) | 0);
        }
    }
    
    /**
     * Конвертация HEX в RGB
     * @param {string} hex - цвет в формате #rrggbb
     * @returns {Object|null} {r, g, b}
     */
    hexToRgb(hex) {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16)
        } : null;
    }
    
    /**
     * Генерация разнообразных источников света на карте
     * @param {number} spacing - расстояние между источниками
     * @param {number} mapSize - размер карты
     */
    generateLanterns(spacing = 250, mapSize = 5000) {
        this.staticLights = [];
        
        const halfMap = mapSize / 2;
        
        // Типы источников света с весами
        const lightTypes = [
            { type: 'lantern', weight: 20 },
            { type: 'torch', weight: 18 },
            { type: 'candle', weight: 15 },
            { type: 'fireBrazier', weight: 10 },
            { type: 'magicCrystal', weight: 12 },
            { type: 'blueCrystal', weight: 10 },
            { type: 'greenCrystal', weight: 8 },
            { type: 'soulFlame', weight: 6 },
            { type: 'runicStone', weight: 5 },
            { type: 'holyShrine', weight: 3 },
            { type: 'mushroom', weight: 8 }
        ];
        
        let totalWeight = 0;
        for (let i = 0, len = lightTypes.length; i < len; i++) totalWeight += lightTypes[i].weight;
        
        for (let x = -halfMap; x < halfMap; x += spacing) {
            for (let y = -halfMap; y < halfMap; y += spacing) {
                // Добавляем случайное смещение
                const seed = (x * 7919 + y * 104729) % 1000;
                
                // 60% точек имеют источники света
                if (seed > 600) continue;
                
                const offsetX = (seed % 80) - 40;
                const offsetY = ((seed * 7) % 80) - 40;
                
                // Выбираем тип источника по весу - используем несколько seed для разнообразия
                const typeSeed = ((x * 31337) ^ (y * 65537) ^ (seed * 17)) >>> 0;
                const normalizedRoll = (typeSeed % 1000) / 1000; // 0.0 - 0.999
                let roll = normalizedRoll * totalWeight;
                let selectedType = 'lantern';
                
                for (let li = 0, llen = lightTypes.length; li < llen; li++) {
                    const lt = lightTypes[li];
                    if (roll < lt.weight) {
                        selectedType = lt.type;
                        break;
                    }
                    roll -= lt.weight;
                }
                
                this.addStaticLight(x + offsetX, y + offsetY, selectedType);
            }
        }
        
        // Подсчёт типов для статистики
        const typeCounts = {};
        const staticLights = this.staticLights;
        for (let i = 0, len = staticLights.length; i < len; i++) {
            const light = staticLights[i];
            typeCounts[light.type] = (typeCounts[light.type] || 0) + 1;
        }
        // DEBUG: console.warn(`Generated ${this.staticLights.length} diverse light sources: ${JSON.stringify(typeCounts)}`);
    }
}
