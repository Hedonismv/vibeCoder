// ===== DIABLO-STYLE DARK FANTASY SPRITE SYSTEM =====
// Система спрайтов в стиле тёмного фэнтези (Diablo 1)
// Все спрайты генерируются программно с использованием Canvas API
// Включает: героев, врагов, боссов, тайлы карты, декорации, снаряды, предметы

/**
 * Размер базового спрайта в пикселях
 * @constant {number}
 */
const SPRITE_SIZE = 32;

// ОПТИМИЗАЦИЯ: константа цветов свечения героев (избегаем создания объекта каждый кадр)
const HERO_GLOW_COLORS = {
    antonio: 'rgba(200, 100, 255, ',
    imelda: 'rgba(100, 180, 255, ',
    pasqualina: 'rgba(100, 255, 150, ',
    gennaro: 'rgba(255, 200, 100, ',
    arca: 'rgba(255, 150, 100, ',
    porta: 'rgba(150, 200, 150, ',
    poe: 'rgba(100, 100, 200, ',
    suor: 'rgba(255, 255, 200, ',
    dommario: 'rgba(150, 100, 200, ',
    krochi: 'rgba(200, 200, 200, ',
    exdash: 'rgba(255, 100, 255, ',
    red: 'rgba(255, 50, 50, ',
    mortis: 'rgba(100, 50, 150, ',
    vampira: 'rgba(180, 50, 100, ',
    berserk: 'rgba(255, 100, 50, ',
    luna: 'rgba(200, 200, 255, ',
    ironclad: 'rgba(150, 150, 150, ',
    speedster: 'rgba(255, 255, 100, ',
    pyromancer: 'rgba(255, 150, 50, ',
    gambler: 'rgba(200, 170, 100, ',
    // Aliases for full character IDs
    suorClerici: 'rgba(255, 255, 200, ',
    redDeath: 'rgba(255, 50, 50, '
};

// Dark fantasy color palettes (Diablo 1 style)
const PALETTES = {
    // Dark stone and dungeon colors
    dungeon: {
        floor: ['#3d3529', '#322b22', '#28231c', '#1e1a15'],
        wall: ['#4a4035', '#3d352c', '#302a23', '#231f1a'],
        crack: ['#1a1612', '#15120f', '#100e0c'],
        moss: ['#2a3a20', '#1f2d18', '#152010']
    },
    // Character colors
    character: {
        robe: ['#1a1520', '#151018', '#100c12', '#0a080c'],
        skin: ['#c4a882', '#a08868', '#7c6850', '#584838'],
        eyes: ['#ff44ff', '#cc33cc', '#9922aa'],
        magic: ['#8844ff', '#6633cc', '#4422aa', '#331188']
    },
    // Blood and gore
    gore: {
        blood: ['#8b0000', '#6b0000', '#4b0000', '#2b0000'],
        bone: ['#d4c8b0', '#b8a890', '#9c8870', '#806850']
    },
    // Magic effects
    magic: {
        purple: ['#cc66ff', '#aa44dd', '#8822bb', '#661199'],
        green: ['#44ff66', '#33cc55', '#229944', '#116633'],
        fire: ['#ff6600', '#dd4400', '#bb2200', '#990000'],
        ice: ['#66ddff', '#44bbdd', '#2299bb', '#117799']
    }
};

// Sprite cache (not currently used - kept for future optimization)
// const spriteCache = new Map();

// ===== HERO SPRITES - 16-BIT RETRO STYLE (Chrono Trigger / Final Fantasy VI) =====
// Каждый герой имеет чёткий силуэт, яркие цвета, outline и детализацию
const HERO_SPRITES = {
    // ========== ANTONIO - Dark Mage / Warlock ==========
    antonio: {
        draw: (ctx, w, h) => {
            // Тень под персонажем
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (тёмная мантия) ===
            // Outline (чёрный контур - ключ к 16-bit стилю)
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(8, 12, 16, 18);
            // Основа мантии
            ctx.fillStyle = '#2a1830';
            ctx.fillRect(9, 13, 14, 15);
            ctx.fillRect(7, 17, 18, 10);
            // Складки/тени
            ctx.fillStyle = '#1a1020';
            ctx.fillRect(10, 18, 3, 8);
            ctx.fillRect(19, 18, 3, 8);
            // Highlight
            ctx.fillStyle = '#3a2840';
            ctx.fillRect(13, 14, 6, 4);
            
            // === ГОЛОВА (капюшон) ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 4, 14, 12);
            ctx.fillStyle = '#2a1830';
            ctx.fillRect(10, 5, 12, 10);
            ctx.fillRect(11, 3, 10, 4);
            // Лицо в тени
            ctx.fillStyle = '#0c0808';
            ctx.fillRect(11, 7, 10, 7);
            
            // === ГЛАЗА (светящиеся - магия) ===
            ctx.fillStyle = '#ff44ff';
            ctx.fillRect(12, 10, 3, 2);
            ctx.fillRect(17, 10, 3, 2);
            // Блик в глазах
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(13, 10, 1, 1);
            ctx.fillRect(18, 10, 1, 1);
            
            // === МАГИЧЕСКИЙ ШАР ===
            ctx.fillStyle = '#6622aa';
            ctx.beginPath();
            ctx.arc(25, 16, 5, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#9944dd';
            ctx.beginPath();
            ctx.arc(25, 16, 3, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#cc88ff';
            ctx.fillRect(24, 14, 2, 2);
            
            // === НОГИ ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(10, 28, 5, 3);
            ctx.fillRect(17, 28, 5, 3);
            ctx.fillStyle = '#1a1020';
            ctx.fillRect(11, 28, 3, 2);
            ctx.fillRect(18, 28, 3, 2);
        }
    },
    
    // ========== IMELDA - Ice Sorceress ==========
    imelda: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (синяя мантия) ===
            ctx.fillStyle = '#080810';
            ctx.fillRect(8, 12, 16, 18);
            ctx.fillStyle = '#1a2848';
            ctx.fillRect(9, 13, 14, 15);
            ctx.fillRect(7, 17, 18, 10);
            ctx.fillStyle = '#2a3858';
            ctx.fillRect(12, 14, 8, 6);
            ctx.fillStyle = '#0a1828';
            ctx.fillRect(10, 20, 4, 6);
            ctx.fillRect(18, 20, 4, 6);
            
            // === ГОЛОВА ===
            ctx.fillStyle = '#080810';
            ctx.fillRect(9, 3, 14, 12);
            ctx.fillStyle = '#1a2848';
            ctx.fillRect(10, 4, 12, 10);
            // Лицо
            ctx.fillStyle = '#e8d0b8';
            ctx.fillRect(11, 7, 10, 7);
            ctx.fillStyle = '#d4b89c';
            ctx.fillRect(11, 12, 10, 2);
            // Глаза (ледяные)
            ctx.fillStyle = '#44aaff';
            ctx.fillRect(12, 9, 3, 2);
            ctx.fillRect(17, 9, 3, 2);
            ctx.fillStyle = '#88ddff';
            ctx.fillRect(13, 9, 1, 1);
            ctx.fillRect(18, 9, 1, 1);
            
            // === ПОСОХ ===
            ctx.fillStyle = '#2a2020';
            ctx.fillRect(24, 4, 3, 24);
            ctx.fillStyle = '#3a3030';
            ctx.fillRect(25, 6, 1, 20);
            // Кристалл на посохе
            ctx.fillStyle = '#22aadd';
            ctx.fillRect(23, 0, 5, 5);
            ctx.fillStyle = '#44ddff';
            ctx.fillRect(24, 1, 3, 3);
            ctx.fillStyle = '#aaffff';
            ctx.fillRect(25, 2, 1, 1);
            
            // === НОГИ ===
            ctx.fillStyle = '#080810';
            ctx.fillRect(10, 28, 5, 3);
            ctx.fillRect(17, 28, 5, 3);
        }
    },
    
    // ========== PASQUALINA - Rogue / Assassin ==========
    pasqualina: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (кожаная броня) ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 10, 14, 18);
            ctx.fillStyle = '#4a3828';
            ctx.fillRect(10, 11, 12, 15);
            ctx.fillStyle = '#5a4838';
            ctx.fillRect(12, 12, 8, 6);
            ctx.fillStyle = '#3a2818';
            ctx.fillRect(10, 18, 4, 8);
            ctx.fillRect(18, 18, 4, 8);
            // Ремни
            ctx.fillStyle = '#2a1a10';
            ctx.fillRect(10, 16, 12, 2);
            ctx.fillRect(14, 12, 2, 12);
            
            // === ГОЛОВА (капюшон + лицо) ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 2, 14, 12);
            ctx.fillStyle = '#3a2818';
            ctx.fillRect(10, 3, 12, 10);
            // Лицо
            ctx.fillStyle = '#e8d0b8';
            ctx.fillRect(11, 6, 10, 7);
            ctx.fillStyle = '#d4b89c';
            ctx.fillRect(14, 11, 4, 2);
            // Глаза (зелёные)
            ctx.fillStyle = '#44aa44';
            ctx.fillRect(12, 8, 3, 2);
            ctx.fillRect(17, 8, 3, 2);
            ctx.fillStyle = '#88ff88';
            ctx.fillRect(13, 8, 1, 1);
            ctx.fillRect(18, 8, 1, 1);
            
            // === КИНЖАЛЫ ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(2, 12, 8, 4);
            ctx.fillRect(22, 12, 8, 4);
            ctx.fillStyle = '#a0a0b8';
            ctx.fillRect(3, 13, 6, 2);
            ctx.fillRect(23, 13, 6, 2);
            ctx.fillStyle = '#c8c8d8';
            ctx.fillRect(4, 13, 2, 1);
            ctx.fillRect(26, 13, 2, 1);
            
            // === НОГИ ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(10, 26, 5, 4);
            ctx.fillRect(17, 26, 5, 4);
            ctx.fillStyle = '#3a2818';
            ctx.fillRect(11, 27, 3, 2);
            ctx.fillRect(18, 27, 3, 2);
        }
    },
    
    // ========== GENNARO - Knight / Warrior ==========
    gennaro: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 8, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (тяжёлая броня) ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(7, 10, 18, 18);
            ctx.fillStyle = '#505868';
            ctx.fillRect(8, 11, 16, 15);
            ctx.fillStyle = '#606878';
            ctx.fillRect(10, 12, 12, 8);
            ctx.fillStyle = '#404858';
            ctx.fillRect(8, 20, 6, 6);
            ctx.fillRect(18, 20, 6, 6);
            // Наплечники
            ctx.fillStyle = '#606878';
            ctx.fillRect(6, 12, 4, 6);
            ctx.fillRect(22, 12, 4, 6);
            ctx.fillStyle = '#707888';
            ctx.fillRect(7, 13, 2, 4);
            ctx.fillRect(23, 13, 2, 4);
            
            // === ШЛЕМ ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(9, 2, 14, 12);
            ctx.fillStyle = '#505868';
            ctx.fillRect(10, 3, 12, 10);
            ctx.fillStyle = '#606878';
            ctx.fillRect(11, 4, 10, 4);
            // Визор
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(11, 7, 10, 3);
            // Глаза за визором
            ctx.fillStyle = '#ffaa44';
            ctx.fillRect(12, 8, 2, 1);
            ctx.fillRect(18, 8, 2, 1);
            
            // === МЕЧ ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(24, 0, 4, 24);
            ctx.fillStyle = '#a8a8c0';
            ctx.fillRect(25, 1, 2, 18);
            ctx.fillStyle = '#c8c8e0';
            ctx.fillRect(25, 2, 1, 16);
            // Рукоять
            ctx.fillStyle = '#5a4030';
            ctx.fillRect(24, 18, 4, 5);
            ctx.fillStyle = '#d4a020';
            ctx.fillRect(23, 17, 6, 2);
            
            // === НОГИ ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(9, 26, 6, 4);
            ctx.fillRect(17, 26, 6, 4);
            ctx.fillStyle = '#404858';
            ctx.fillRect(10, 27, 4, 2);
            ctx.fillRect(18, 27, 4, 2);
        }
    },
    
    // ========== ARCA - Fire Mage / Pyromancer ==========
    arca: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (красная мантия) ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(8, 12, 16, 18);
            ctx.fillStyle = '#4a1818';
            ctx.fillRect(9, 13, 14, 15);
            ctx.fillRect(7, 17, 18, 10);
            ctx.fillStyle = '#5a2020';
            ctx.fillRect(12, 14, 8, 6);
            ctx.fillStyle = '#3a1010';
            ctx.fillRect(10, 20, 4, 6);
            ctx.fillRect(18, 20, 4, 6);
            
            // === ГОЛОВА ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 3, 14, 12);
            ctx.fillStyle = '#4a1818';
            ctx.fillRect(10, 4, 12, 10);
            ctx.fillStyle = '#0c0505';
            ctx.fillRect(11, 7, 10, 7);
            // Огненные глаза
            ctx.fillStyle = '#ff6600';
            ctx.fillRect(12, 10, 3, 2);
            ctx.fillRect(17, 10, 3, 2);
            ctx.fillStyle = '#ffff44';
            ctx.fillRect(13, 10, 1, 1);
            ctx.fillRect(18, 10, 1, 1);
            
            // === ОГОНЬ В РУКАХ ===
            ctx.fillStyle = '#ff2200';
            ctx.fillRect(3, 14, 6, 8);
            ctx.fillStyle = '#ff6600';
            ctx.fillRect(4, 12, 4, 6);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(5, 14, 2, 3);
            ctx.fillStyle = '#ffff44';
            ctx.fillRect(5, 13, 1, 2);
            
            // === НОГИ ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(10, 28, 5, 3);
            ctx.fillRect(17, 28, 5, 3);
        }
    },
    
    // ========== PORTA - Lightning Mage ==========
    porta: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (фиолетовая мантия) ===
            ctx.fillStyle = '#0a0810';
            ctx.fillRect(8, 12, 16, 18);
            ctx.fillStyle = '#282048';
            ctx.fillRect(9, 13, 14, 15);
            ctx.fillStyle = '#383058';
            ctx.fillRect(12, 14, 8, 6);
            ctx.fillStyle = '#181838';
            ctx.fillRect(10, 20, 4, 6);
            ctx.fillRect(18, 20, 4, 6);
            
            // === ГОЛОВА ===
            ctx.fillStyle = '#0a0810';
            ctx.fillRect(9, 3, 14, 12);
            ctx.fillStyle = '#282048';
            ctx.fillRect(10, 4, 12, 10);
            // Лицо
            ctx.fillStyle = '#e8d0b8';
            ctx.fillRect(11, 7, 10, 7);
            ctx.fillStyle = '#d4b89c';
            ctx.fillRect(14, 12, 4, 2);
            // Глаза (электрические)
            ctx.fillStyle = '#44ddff';
            ctx.fillRect(12, 9, 3, 2);
            ctx.fillRect(17, 9, 3, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(13, 9, 1, 1);
            ctx.fillRect(18, 9, 1, 1);
            
            // === МОЛНИЯ ===
            ctx.fillStyle = '#44ddff';
            ctx.fillRect(24, 4, 4, 3);
            ctx.fillRect(22, 7, 4, 2);
            ctx.fillRect(24, 9, 4, 3);
            ctx.fillRect(22, 12, 4, 2);
            ctx.fillRect(24, 14, 4, 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(25, 5, 1, 12);
            
            ctx.fillStyle = '#0a0810';
            ctx.fillRect(10, 28, 5, 3);
            ctx.fillRect(17, 28, 5, 3);
        }
    },
    
    // ========== POE - Plague Doctor ==========
    poe: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 6, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (чёрный плащ) ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(10, 12, 12, 18);
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(11, 13, 10, 14);
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(12, 18, 8, 8);
            
            // === МАСКА ЧУМНОГО ДОКТОРА ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(10, 4, 12, 12);
            ctx.fillStyle = '#d8d0b8';
            ctx.fillRect(11, 5, 10, 10);
            ctx.fillStyle = '#c8c0a8';
            ctx.fillRect(12, 6, 8, 8);
            // Клюв
            ctx.fillStyle = '#d8d0b8';
            ctx.fillRect(21, 8, 7, 4);
            ctx.fillRect(26, 9, 3, 2);
            ctx.fillStyle = '#c8c0a8';
            ctx.fillRect(22, 9, 4, 2);
            // Глаза (зелёное свечение)
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(12, 8, 4, 3);
            ctx.fillRect(18, 8, 4, 3);
            ctx.fillStyle = '#44ff44';
            ctx.fillRect(13, 9, 2, 1);
            ctx.fillRect(19, 9, 2, 1);
            
            // === ШЛЯПА ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(9, 0, 14, 6);
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(10, 1, 12, 4);
            
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(11, 28, 4, 3);
            ctx.fillRect(17, 28, 4, 3);
        }
    },
    
    // ========== SUOR - Holy Nun ==========
    suor: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (чёрная ряса) ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(8, 14, 16, 16);
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(9, 15, 14, 12);
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(10, 20, 12, 6);
            
            // === ГОЛОВА ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(9, 2, 14, 14);
            // Белый платок
            ctx.fillStyle = '#e8e8e8';
            ctx.fillRect(10, 4, 12, 4);
            ctx.fillStyle = '#d0d0d0';
            ctx.fillRect(11, 5, 10, 2);
            // Лицо
            ctx.fillStyle = '#e8d0b8';
            ctx.fillRect(11, 8, 10, 6);
            ctx.fillStyle = '#d4b89c';
            ctx.fillRect(14, 12, 4, 2);
            // Глаза
            ctx.fillStyle = '#4a3828';
            ctx.fillRect(12, 10, 3, 2);
            ctx.fillRect(17, 10, 3, 2);
            
            // === КРЕСТ (золотой) ===
            ctx.fillStyle = '#b8860b';
            ctx.fillRect(14, 16, 4, 10);
            ctx.fillRect(11, 19, 10, 3);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(15, 17, 2, 8);
            ctx.fillRect(12, 20, 8, 1);
            
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(10, 28, 5, 3);
            ctx.fillRect(17, 28, 5, 3);
        }
    },
    
    // ========== DOMMARIO - Monk ==========
    dommario: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (коричневая ряса) ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(8, 10, 16, 20);
            ctx.fillStyle = '#4a3820';
            ctx.fillRect(9, 11, 14, 16);
            ctx.fillStyle = '#5a4830';
            ctx.fillRect(11, 12, 10, 8);
            ctx.fillStyle = '#3a2818';
            ctx.fillRect(10, 20, 5, 6);
            ctx.fillRect(17, 20, 5, 6);
            // Пояс
            ctx.fillStyle = '#2a1a10';
            ctx.fillRect(9, 18, 14, 2);
            
            // === ГОЛОВА (капюшон + тонзура) ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 2, 14, 12);
            ctx.fillStyle = '#4a3820';
            ctx.fillRect(10, 3, 12, 10);
            // Тонзура (лысина)
            ctx.fillStyle = '#d4b89c';
            ctx.fillRect(12, 4, 8, 3);
            // Лицо
            ctx.fillStyle = '#e8d0b8';
            ctx.fillRect(11, 7, 10, 6);
            ctx.fillStyle = '#d4b89c';
            ctx.fillRect(14, 11, 4, 2);
            // Глаза
            ctx.fillStyle = '#4a3828';
            ctx.fillRect(12, 9, 3, 2);
            ctx.fillRect(17, 9, 3, 2);
            
            // === КНИГА ===
            ctx.fillStyle = '#4a2810';
            ctx.fillRect(22, 12, 7, 10);
            ctx.fillStyle = '#f0e0c0';
            ctx.fillRect(23, 13, 5, 8);
            ctx.fillStyle = '#d0c0a0';
            ctx.fillRect(24, 15, 3, 1);
            ctx.fillRect(24, 17, 3, 1);
            ctx.fillRect(24, 19, 3, 1);
            
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(10, 28, 5, 3);
            ctx.fillRect(17, 28, 5, 3);
        }
    },
    
    // ========== KROCHI - Crusader / Paladin ==========
    krochi: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 8, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (латная броня + табард) ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(7, 10, 18, 18);
            ctx.fillStyle = '#606878';
            ctx.fillRect(8, 11, 16, 15);
            // Белый табард с красным крестом
            ctx.fillStyle = '#e8e8e8';
            ctx.fillRect(11, 13, 10, 12);
            ctx.fillStyle = '#aa2020';
            ctx.fillRect(15, 13, 2, 12);
            ctx.fillRect(11, 18, 10, 2);
            // Наплечники
            ctx.fillStyle = '#707888';
            ctx.fillRect(6, 12, 4, 6);
            ctx.fillRect(22, 12, 4, 6);
            
            // === ШЛЕМ (большой крестоносца) ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(8, 0, 16, 14);
            ctx.fillStyle = '#606878';
            ctx.fillRect(9, 1, 14, 12);
            ctx.fillStyle = '#707888';
            ctx.fillRect(10, 2, 12, 6);
            // Крест на визоре
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(15, 4, 2, 8);
            ctx.fillRect(11, 7, 10, 2);
            // Глаза
            ctx.fillStyle = '#ffffaa';
            ctx.fillRect(12, 8, 2, 1);
            ctx.fillRect(18, 8, 2, 1);
            
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(9, 26, 6, 4);
            ctx.fillRect(17, 26, 6, 4);
        }
    },
    
    // ========== EXDASH - Glitch Entity ==========
    exdash: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(80,0,120,0.5)';
            ctx.beginPath();
            ctx.ellipse(16, 28, 8, 3, 0, 0, TWO_PI);
            ctx.fill();
            
            // Glitchy body (статичный, без random)
            const colors = ['#ff00ff', '#00ffff', '#ff00aa', '#aa00ff', '#00aaff'];
            for (let y = 6; y < 28; y += 2) {
                const offset = Utils.fastSin(y * 0.4) * 3;
                ctx.fillStyle = colors[y % 5];
                ctx.fillRect(10 + offset, y, 12, 2);
            }
            
            // Outline
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(8, 6, 2, 22);
            ctx.fillRect(22, 6, 2, 22);
            ctx.fillRect(8, 6, 16, 2);
            
            // Множество глаз
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(11, 10, 3, 3);
            ctx.fillRect(18, 10, 3, 3);
            ctx.fillRect(14, 16, 4, 4);
            ctx.fillStyle = '#ff00ff';
            ctx.fillRect(12, 11, 1, 1);
            ctx.fillRect(19, 11, 1, 1);
            ctx.fillRect(15, 17, 2, 2);
            
            // Статические пиксели (фиксированные позиции)
            ctx.fillStyle = '#00ffff';
            ctx.fillRect(10, 8, 1, 1);
            ctx.fillRect(20, 14, 1, 1);
            ctx.fillRect(12, 22, 1, 1);
            ctx.fillStyle = '#ff00ff';
            ctx.fillRect(18, 8, 1, 1);
            ctx.fillRect(14, 12, 1, 1);
            ctx.fillRect(20, 24, 1, 1);
        }
    },
    
    // ========== RED - Death / Reaper ==========
    red: {
        draw: (ctx, w, h) => {
            // Тёмная аура
            ctx.fillStyle = 'rgba(60,0,0,0.4)';
            ctx.beginPath();
            ctx.arc(16, 16, 14, 0, TWO_PI);
            ctx.fill();
            
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 8, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ТЕЛО (чёрная мантия смерти) ===
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(7, 8, 18, 22);
            ctx.fillStyle = '#140a0a';
            ctx.fillRect(8, 9, 16, 18);
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(10, 14, 12, 12);
            
            // === КАПЮШОН ===
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(8, 2, 16, 12);
            ctx.fillStyle = '#140a0a';
            ctx.fillRect(9, 3, 14, 10);
            
            // === ЧЕРЕП ===
            ctx.fillStyle = '#d8d8c8';
            ctx.fillRect(10, 6, 12, 10);
            ctx.fillStyle = '#c8c8b8';
            ctx.fillRect(11, 7, 10, 8);
            // Глазницы
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(11, 8, 4, 4);
            ctx.fillRect(17, 8, 4, 4);
            // Красные глаза
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(12, 9, 2, 2);
            ctx.fillRect(18, 9, 2, 2);
            ctx.fillStyle = '#ff4444';
            ctx.fillRect(12, 9, 1, 1);
            ctx.fillRect(18, 9, 1, 1);
            // Нос
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(15, 12, 2, 2);
            // Зубы
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(12, 14, 8, 2);
            ctx.fillStyle = '#d8d8c8';
            ctx.fillRect(13, 14, 1, 1);
            ctx.fillRect(15, 14, 1, 1);
            ctx.fillRect(17, 14, 1, 1);
            ctx.fillRect(19, 14, 1, 1);
            
            // === КОСА ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(24, 0, 3, 30);
            ctx.fillStyle = '#3a3a3a';
            ctx.fillRect(25, 1, 1, 26);
            // Лезвие
            ctx.fillStyle = '#a8a8b8';
            ctx.fillRect(17, 0, 10, 4);
            ctx.fillRect(15, 3, 4, 3);
            ctx.fillRect(13, 5, 3, 2);
            ctx.fillStyle = '#c8c8d8';
            ctx.fillRect(18, 1, 6, 2);
        }
    },
    
    // ========== MORTIS - Necromancer ==========
    mortis: {
        draw: (ctx, w, h) => {
            // Тень
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // Тёмная мантия некроманта
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(8, 12, 16, 18);
            ctx.fillStyle = '#1a1525';
            ctx.fillRect(9, 13, 14, 15);
            ctx.fillRect(6, 17, 20, 12);
            
            // Черепа на мантии
            ctx.fillStyle = '#b8a890';
            ctx.fillRect(10, 20, 3, 3);
            ctx.fillRect(19, 20, 3, 3);
            
            // Капюшон
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 3, 14, 12);
            ctx.fillStyle = '#1a1525';
            ctx.fillRect(10, 4, 12, 10);
            
            // Глаза (зелёные - некромантия)
            ctx.fillStyle = '#44ff66';
            ctx.fillRect(12, 9, 3, 2);
            ctx.fillRect(17, 9, 3, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(13, 9, 1, 1);
            ctx.fillRect(18, 9, 1, 1);
            
            // Посох с черепом
            ctx.fillStyle = '#4a3a30';
            ctx.fillRect(25, 8, 2, 22);
            ctx.fillStyle = '#b8a890';
            ctx.fillRect(24, 5, 4, 4);
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(25, 6, 1, 1);
            ctx.fillRect(27, 6, 1, 1);
        }
    },
    
    // ========== VAMPIRA - Vampire Lady ==========
    vampira: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // Платье
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 14, 14, 16);
            ctx.fillStyle = '#4a1030';
            ctx.fillRect(10, 15, 12, 14);
            ctx.fillRect(8, 22, 16, 8);
            
            // Корсет
            ctx.fillStyle = '#2a0818';
            ctx.fillRect(11, 16, 10, 6);
            ctx.fillStyle = '#5a1838';
            ctx.fillRect(13, 17, 6, 4);
            
            // Голова
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(10, 4, 12, 11);
            ctx.fillStyle = '#d4b8a0';
            ctx.fillRect(11, 6, 10, 8);
            
            // Волосы (чёрные длинные)
            ctx.fillStyle = '#1a1218';
            ctx.fillRect(9, 4, 3, 10);
            ctx.fillRect(20, 4, 3, 10);
            ctx.fillRect(10, 3, 12, 3);
            
            // Глаза (красные)
            ctx.fillStyle = '#ff2244';
            ctx.fillRect(13, 9, 2, 2);
            ctx.fillRect(17, 9, 2, 2);
            
            // Клыки
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(14, 12, 1, 2);
            ctx.fillRect(17, 12, 1, 2);
        }
    },
    
    // ========== BERSERK - Ragnar ==========
    berserk: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 8, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // Тело (мускулистое)
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(7, 12, 18, 17);
            ctx.fillStyle = '#c4a082';
            ctx.fillRect(8, 13, 16, 15);
            
            // Грудь
            ctx.fillStyle = '#b08868';
            ctx.fillRect(10, 14, 5, 4);
            ctx.fillRect(17, 14, 5, 4);
            
            // Пояс с черепами
            ctx.fillStyle = '#3a2820';
            ctx.fillRect(8, 24, 16, 4);
            ctx.fillStyle = '#b8a890';
            ctx.fillRect(14, 24, 4, 3);
            
            // Голова
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(10, 3, 12, 11);
            ctx.fillStyle = '#c4a082';
            ctx.fillRect(11, 5, 10, 8);
            
            // Волосы (длинные рыжие)
            ctx.fillStyle = '#8a4420';
            ctx.fillRect(9, 3, 4, 8);
            ctx.fillRect(19, 3, 4, 8);
            ctx.fillRect(10, 2, 12, 3);
            
            // Глаза (ярость)
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(13, 8, 2, 2);
            ctx.fillRect(17, 8, 2, 2);
            
            // Топор
            ctx.fillStyle = '#4a3a30';
            ctx.fillRect(26, 6, 2, 24);
            ctx.fillStyle = '#888898';
            ctx.fillRect(23, 4, 6, 6);
            ctx.fillStyle = '#666676';
            ctx.fillRect(24, 5, 4, 4);
        }
    },
    
    // ========== LUNA - Starweaver ==========
    luna: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // Платье (звёздное)
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 13, 14, 16);
            ctx.fillStyle = '#1a1848';
            ctx.fillRect(10, 14, 12, 14);
            ctx.fillRect(7, 20, 18, 10);
            
            // Звёзды на платье
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(12, 18, 1, 1);
            ctx.fillRect(18, 22, 1, 1);
            ctx.fillRect(14, 25, 1, 1);
            
            // Голова
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(10, 4, 12, 10);
            ctx.fillStyle = '#d4c8e0';
            ctx.fillRect(11, 5, 10, 8);
            
            // Волосы (серебряные)
            ctx.fillStyle = '#c0c8d8';
            ctx.fillRect(9, 4, 3, 9);
            ctx.fillRect(20, 4, 3, 9);
            ctx.fillRect(10, 3, 12, 2);
            
            // Глаза (лунные)
            ctx.fillStyle = '#aaccff';
            ctx.fillRect(13, 8, 2, 2);
            ctx.fillRect(17, 8, 2, 2);
            
            // Лунный посох
            ctx.fillStyle = '#c0c8e8';
            ctx.fillRect(25, 10, 2, 20);
            ctx.fillStyle = '#ffd700';
            ctx.beginPath();
            ctx.arc(26, 7, 4, 0.3, Math.PI - 0.3);
            ctx.fill();
        }
    },
    
    // ========== TANK - Ironclad ==========
    tank: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 9, 3, 0, 0, TWO_PI);
            ctx.fill();
            
            // Тяжёлая броня
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(5, 10, 22, 20);
            ctx.fillStyle = '#5a5a68';
            ctx.fillRect(6, 11, 20, 18);
            
            // Детали брони
            ctx.fillStyle = '#4a4a58';
            ctx.fillRect(8, 13, 6, 8);
            ctx.fillRect(18, 13, 6, 8);
            ctx.fillStyle = '#6a6a78';
            ctx.fillRect(12, 12, 8, 10);
            
            // Шлем
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(8, 2, 16, 12);
            ctx.fillStyle = '#5a5a68';
            ctx.fillRect(9, 3, 14, 10);
            
            // Визор
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(10, 7, 12, 3);
            ctx.fillStyle = '#3388ff';
            ctx.fillRect(11, 8, 4, 1);
            ctx.fillRect(17, 8, 4, 1);
            
            // Щит
            ctx.fillStyle = '#4a4a58';
            ctx.fillRect(0, 12, 6, 14);
            ctx.fillStyle = '#5a5a68';
            ctx.fillRect(1, 13, 4, 12);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(2, 17, 2, 4);
        }
    },
    
    // ========== SPEEDSTER - Flash ==========
    speedster: {
        draw: (ctx, w, h) => {
            // Размытая тень (скорость)
            ctx.fillStyle = 'rgba(255,200,0,0.2)';
            ctx.beginPath();
            ctx.ellipse(10, 20, 5, 10, -0.3, 0, TWO_PI);
            ctx.fill();
            
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 6, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // Костюм (жёлтый/чёрный)
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 12, 14, 17);
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(10, 13, 12, 14);
            
            // Молния на груди
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(14, 15, 2, 3);
            ctx.fillRect(15, 17, 2, 3);
            ctx.fillRect(14, 19, 2, 3);
            
            // Голова/шлем
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 4, 14, 10);
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(10, 5, 12, 8);
            
            // Глаза (белые линзы)
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(12, 8, 3, 2);
            ctx.fillRect(17, 8, 3, 2);
            
            // Молнии-крылья на шлеме
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(6, 6, 4, 2);
            ctx.fillRect(22, 6, 4, 2);
        }
    },
    
    // ========== PYROMANCER - Ignis ==========
    pyromancer: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // Огненная мантия
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(8, 12, 16, 18);
            ctx.fillStyle = '#8a2000';
            ctx.fillRect(9, 13, 14, 16);
            ctx.fillRect(6, 18, 20, 12);
            
            // Огненные узоры
            ctx.fillStyle = '#ff6600';
            ctx.fillRect(10, 20, 2, 6);
            ctx.fillRect(20, 20, 2, 6);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(11, 22, 1, 3);
            ctx.fillRect(21, 22, 1, 3);
            
            // Голова
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(10, 4, 12, 10);
            ctx.fillStyle = '#d4a880';
            ctx.fillRect(11, 5, 10, 8);
            
            // Огненные волосы
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(9, 2, 4, 6);
            ctx.fillRect(19, 2, 4, 6);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(12, 1, 3, 4);
            ctx.fillRect(17, 1, 3, 4);
            
            // Глаза (огненные)
            ctx.fillStyle = '#ff8800';
            ctx.fillRect(13, 8, 2, 2);
            ctx.fillRect(17, 8, 2, 2);
            
            // Огненный шар в руке
            ctx.fillStyle = '#ff4400';
            ctx.beginPath();
            ctx.arc(26, 18, 5, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
            ctx.arc(26, 18, 3, 0, TWO_PI);
            ctx.fill();
        }
    },
    
    // ========== GAMBLER - Lucky Jack ==========
    gambler: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // Костюм (элегантный)
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 13, 14, 16);
            ctx.fillStyle = '#2a1838';
            ctx.fillRect(10, 14, 12, 14);
            
            // Жилет
            ctx.fillStyle = '#8a2040';
            ctx.fillRect(12, 15, 8, 8);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(15, 16, 2, 1);
            ctx.fillRect(15, 18, 2, 1);
            ctx.fillRect(15, 20, 2, 1);
            
            // Голова
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(10, 5, 12, 10);
            ctx.fillStyle = '#d4a880';
            ctx.fillRect(11, 6, 10, 8);
            
            // Шляпа
            ctx.fillStyle = '#1a1020';
            ctx.fillRect(8, 2, 16, 5);
            ctx.fillRect(10, 0, 12, 3);
            
            // Улыбка
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(13, 11, 6, 1);
            
            // Глаза (хитрые)
            ctx.fillStyle = '#44aa44';
            ctx.fillRect(13, 8, 2, 2);
            ctx.fillRect(17, 8, 2, 2);
            
            // Карты в руке
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(24, 16, 5, 7);
            ctx.fillRect(26, 14, 5, 7);
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(25, 17, 2, 2);
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(28, 15, 2, 2);
        }
    }
};

// ===== CHARACTER ID ALIASES =====
// FIX #45: Используем геттеры для предотвращения проблем при изменении оригинала
// Маппинг полных ID персонажей на короткие имена спрайтов
Object.defineProperty(HERO_SPRITES, 'suorClerici', {
    get: function() { return this.suor; },
    enumerable: true,
    configurable: true
});
Object.defineProperty(HERO_SPRITES, 'redDeath', {
    get: function() { return this.red; },
    enumerable: true,
    configurable: true
});

// ===== ENEMY SPRITES - 16-BIT RETRO STYLE =====
const ENEMY_SPRITES = {
    // ========== SKELETON - Classic undead ==========
    skeleton: {
        draw: (ctx, w, h, frame = 0) => {
            const bob = Utils.fastSin(frame * 0.3) * 1;
            
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 6, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === OUTLINE (ключ к 16-bit) ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(10, 3 + bob, 12, 26);
            
            // === ЧЕРЕП ===
            ctx.fillStyle = '#e8e0d0';
            ctx.fillRect(11, 4 + bob, 10, 9);
            ctx.fillStyle = '#d8d0c0';
            ctx.fillRect(12, 5 + bob, 8, 7);
            // Глазницы
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(12, 6 + bob, 3, 3);
            ctx.fillRect(17, 6 + bob, 3, 3);
            // Красные глаза
            ctx.fillStyle = '#ff4444';
            ctx.fillRect(13, 7 + bob, 1, 1);
            ctx.fillRect(18, 7 + bob, 1, 1);
            // Нос и рот
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(15, 9 + bob, 2, 2);
            ctx.fillRect(13, 11 + bob, 6, 1);
            
            // === ПОЗВОНОЧНИК ===
            ctx.fillStyle = '#d8d0c0';
            ctx.fillRect(14, 13 + bob, 4, 8);
            ctx.fillStyle = '#c8c0b0';
            ctx.fillRect(15, 14 + bob, 2, 6);
            
            // === РЁБРА ===
            ctx.fillStyle = '#e8e0d0';
            ctx.fillRect(10, 14 + bob, 4, 2);
            ctx.fillRect(18, 14 + bob, 4, 2);
            ctx.fillRect(11, 17 + bob, 3, 2);
            ctx.fillRect(18, 17 + bob, 3, 2);
            
            // === РУКИ ===
            ctx.fillStyle = '#d8d0c0';
            ctx.fillRect(6, 14 + bob, 4, 2);
            ctx.fillRect(22, 14 + bob, 4, 2);
            ctx.fillRect(4, 15 + bob, 3, 6);
            ctx.fillRect(25, 15 + bob, 3, 6);
            
            // === НОГИ ===
            ctx.fillStyle = '#e8e0d0';
            ctx.fillRect(12, 21, 3, 8);
            ctx.fillRect(17, 21, 3, 8);
            ctx.fillStyle = '#d8d0c0';
            ctx.fillRect(13, 22, 1, 6);
            ctx.fillRect(18, 22, 1, 6);
        }
    },
    
    // ========== BAT - Flying demon ==========
    bat: {
        draw: (ctx, w, h, frame = 0) => {
            const wingUp = (frame | 0) % 2 === 0;
            const hover = Utils.fastSin(frame * 0.5) * 2;
            
            // === OUTLINE ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(11, 7 + hover, 10, 10);
            
            // === ТЕЛО ===
            ctx.fillStyle = '#3a2030';
            ctx.fillRect(12, 10 + hover, 8, 8);
            ctx.fillStyle = '#4a2840';
            ctx.fillRect(13, 11 + hover, 6, 5);
            
            // === ГОЛОВА ===
            ctx.fillStyle = '#3a2030';
            ctx.fillRect(12, 8 + hover, 8, 5);
            // Уши
            ctx.fillStyle = '#4a2840';
            ctx.fillRect(11, 4 + hover, 3, 5);
            ctx.fillRect(18, 4 + hover, 3, 5);
            ctx.fillStyle = '#5a3850';
            ctx.fillRect(12, 5 + hover, 1, 3);
            ctx.fillRect(19, 5 + hover, 1, 3);
            
            // Красные глаза
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(13, 9 + hover, 2, 2);
            ctx.fillRect(17, 9 + hover, 2, 2);
            ctx.fillStyle = '#ff6666';
            ctx.fillRect(13, 9 + hover, 1, 1);
            ctx.fillRect(17, 9 + hover, 1, 1);
            
            // Клыки
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(14, 12 + hover, 1, 2);
            ctx.fillRect(17, 12 + hover, 1, 2);
            
            // === КРЫЛЬЯ ===
            ctx.fillStyle = '#2a1020';
            if (wingUp) {
                ctx.fillRect(2, 6 + hover, 10, 10);
                ctx.fillRect(20, 6 + hover, 10, 10);
                // Прожилки
                ctx.fillStyle = '#3a2030';
                ctx.fillRect(4, 8 + hover, 1, 6);
                ctx.fillRect(7, 7 + hover, 1, 7);
                ctx.fillRect(24, 8 + hover, 1, 6);
                ctx.fillRect(27, 7 + hover, 1, 7);
            } else {
                ctx.fillRect(4, 14 + hover, 8, 8);
                ctx.fillRect(20, 14 + hover, 8, 8);
            }
        }
    },
    
    // ========== ZOMBIE - Shambling corpse ==========
    zombie: {
        draw: (ctx, w, h, frame = 0) => {
            const stumble = Utils.fastSin(frame * 0.2) * 1;
            
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === OUTLINE ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 3 + stumble, 14, 26);
            
            // === ТЕЛО (гниющее) ===
            ctx.fillStyle = '#4a5840';
            ctx.fillRect(10, 12, 12, 14);
            ctx.fillStyle = '#5a6850';
            ctx.fillRect(11, 13, 10, 8);
            ctx.fillStyle = '#3a4830';
            ctx.fillRect(11, 20, 4, 6);
            ctx.fillRect(17, 20, 4, 6);
            
            // === ГОЛОВА ===
            ctx.fillStyle = '#5a6850';
            ctx.fillRect(10, 4 + stumble, 12, 10);
            ctx.fillStyle = '#4a5840';
            ctx.fillRect(11, 5 + stumble, 10, 8);
            // Гниющее лицо
            ctx.fillStyle = '#3a4830';
            ctx.fillRect(12, 6 + stumble, 8, 6);
            // Запавшие глаза
            ctx.fillStyle = '#1a1a10';
            ctx.fillRect(12, 7 + stumble, 3, 3);
            ctx.fillRect(17, 7 + stumble, 3, 3);
            ctx.fillStyle = '#aaff00';
            ctx.fillRect(13, 8 + stumble, 1, 1);
            ctx.fillRect(18, 8 + stumble, 1, 1);
            // Рот
            ctx.fillStyle = '#2a0a0a';
            ctx.fillRect(13, 11 + stumble, 6, 2);
            
            // === РУКИ (тянутся вперёд) ===
            ctx.fillStyle = '#4a5840';
            ctx.fillRect(4, 12, 6, 3);
            ctx.fillRect(22, 14, 6, 3);
            ctx.fillRect(2, 10, 4, 5);
            ctx.fillRect(26, 12, 4, 5);
            
            // === НОГИ ===
            ctx.fillStyle = '#3a4830';
            ctx.fillRect(11, 26, 4, 4);
            ctx.fillRect(17, 26, 4, 4);
        }
    },
    
    // ========== GHOST - Spectral being ==========
    ghost: {
        draw: (ctx, w, h, frame = 0) => {
            const float = Utils.fastSin(frame * 0.3) * 3;
            const pulse = 0.5 + Utils.fastSin(frame * 0.2) * 0.2;
            
            ctx.globalAlpha = pulse;
            
            // === ТЕЛО (призрачное) ===
            ctx.fillStyle = '#8898a8';
            ctx.fillRect(10, 6 + float, 12, 18);
            ctx.fillStyle = '#98a8b8';
            ctx.fillRect(11, 8 + float, 10, 12);
            
            // Волнистый низ
            ctx.fillStyle = '#7888a0';
            ctx.fillRect(8, 20 + float, 4, 8);
            ctx.fillRect(14, 22 + float, 4, 8);
            ctx.fillRect(20, 20 + float, 4, 8);
            
            // === ЛИЦО ===
            ctx.fillStyle = '#1a2030';
            ctx.fillRect(12, 10 + float, 3, 4);
            ctx.fillRect(17, 10 + float, 3, 4);
            // Глаза светятся
            ctx.fillStyle = '#aabbcc';
            ctx.fillRect(12, 11 + float, 2, 2);
            ctx.fillRect(17, 11 + float, 2, 2);
            // Рот
            ctx.fillStyle = '#1a2030';
            ctx.fillRect(14, 16 + float, 4, 3);
            
            ctx.globalAlpha = 1;
        }
    },
    
    // ========== DEMON - Hellspawn ==========
    demon: {
        draw: (ctx, w, h, frame = 0) => {
            // Огненная аура
            ctx.fillStyle = 'rgba(255,80,0,0.25)';
            ctx.beginPath();
            ctx.arc(16, 16, 14, 0, TWO_PI);
            ctx.fill();
            
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 8, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === OUTLINE ===
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(7, 0, 18, 28);
            
            // === РОГА ===
            ctx.fillStyle = '#3a1010';
            ctx.fillRect(8, 1, 4, 8);
            ctx.fillRect(20, 1, 4, 8);
            ctx.fillStyle = '#2a0808';
            ctx.fillRect(9, 2, 2, 6);
            ctx.fillRect(21, 2, 2, 6);
            
            // === ГОЛОВА ===
            ctx.fillStyle = '#7a2020';
            ctx.fillRect(10, 6, 12, 10);
            ctx.fillStyle = '#8a2828';
            ctx.fillRect(11, 7, 10, 8);
            // Жёлтые глаза
            ctx.fillStyle = '#ffff00';
            ctx.fillRect(12, 9, 3, 3);
            ctx.fillRect(17, 9, 3, 3);
            ctx.fillStyle = '#1a0a0a';
            ctx.fillRect(13, 10, 1, 1);
            ctx.fillRect(18, 10, 1, 1);
            // Пасть с клыками
            ctx.fillStyle = '#1a0505';
            ctx.fillRect(12, 13, 8, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(13, 12, 1, 2);
            ctx.fillRect(15, 12, 1, 2);
            ctx.fillRect(17, 12, 1, 2);
            ctx.fillRect(19, 12, 1, 2);
            
            // === ТЕЛО ===
            ctx.fillStyle = '#6a1818';
            ctx.fillRect(9, 16, 14, 10);
            ctx.fillStyle = '#7a2020';
            ctx.fillRect(10, 17, 12, 7);
            
            // === КРЫЛЬЯ ===
            ctx.fillStyle = '#4a0a0a';
            ctx.fillRect(2, 14, 7, 12);
            ctx.fillRect(23, 14, 7, 12);
            ctx.fillStyle = '#5a1010';
            ctx.fillRect(3, 15, 5, 10);
            ctx.fillRect(24, 15, 5, 10);
            
            // === КОГТИСТЫЕ НОГИ ===
            ctx.fillStyle = '#5a1010';
            ctx.fillRect(10, 26, 5, 4);
            ctx.fillRect(17, 26, 5, 4);
        }
    },
    
    // ========== WOLF - Hell hound ==========
    wolf: {
        draw: (ctx, w, h, frame = 0) => {
            const run = (frame | 0) % 4;
            
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(16, 28, 10, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === OUTLINE ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(4, 10, 26, 16);
            
            // === ТЕЛО ===
            ctx.fillStyle = '#404040';
            ctx.fillRect(6, 12, 18, 10);
            ctx.fillStyle = '#505050';
            ctx.fillRect(8, 13, 14, 7);
            
            // === ГОЛОВА ===
            ctx.fillStyle = '#484848';
            ctx.fillRect(22, 8, 8, 10);
            ctx.fillStyle = '#585858';
            ctx.fillRect(23, 9, 6, 8);
            // Морда
            ctx.fillStyle = '#606060';
            ctx.fillRect(28, 11, 4, 4);
            // Глаза
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(24, 11, 2, 2);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(24, 11, 1, 1);
            // Уши
            ctx.fillStyle = '#404040';
            ctx.fillRect(23, 5, 3, 5);
            ctx.fillRect(27, 5, 3, 5);
            
            // === НОГИ (анимированные) ===
            ctx.fillStyle = '#303030';
            const fo = run < 2 ? 2 : 0;
            const bo = run >= 2 ? 2 : 0;
            ctx.fillRect(8, 22 - bo, 3, 6 + bo);
            ctx.fillRect(13, 22 - fo, 3, 6 + fo);
            ctx.fillRect(18, 22 - bo, 3, 6 + bo);
            
            // === ХВОСТ ===
            ctx.fillStyle = '#404040';
            ctx.fillRect(2, 11, 5, 3);
        }
    },
    
    // ========== WITCH - Dark sorceress ==========
    witch: {
        draw: (ctx, w, h, frame = 0) => {
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === OUTLINE ===
            ctx.fillStyle = '#0a0810';
            ctx.fillRect(9, 0, 14, 28);
            
            // === ШЛЯПА ===
            ctx.fillStyle = '#201838';
            ctx.fillRect(11, 8, 10, 3);
            ctx.fillRect(12, 5, 8, 4);
            ctx.fillRect(13, 2, 6, 4);
            ctx.fillRect(14, 0, 4, 3);
            ctx.fillStyle = '#2a2048';
            ctx.fillRect(15, 1, 2, 8);
            
            // === ЛИЦО (зелёное) ===
            ctx.fillStyle = '#5a9a50';
            ctx.fillRect(11, 10, 10, 9);
            ctx.fillStyle = '#4a8a40';
            ctx.fillRect(12, 11, 8, 7);
            // Глаза
            ctx.fillStyle = '#ffff00';
            ctx.fillRect(12, 12, 3, 2);
            ctx.fillRect(17, 12, 3, 2);
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(13, 12, 1, 1);
            ctx.fillRect(18, 12, 1, 1);
            // Нос (крючком)
            ctx.fillStyle = '#4a7a40';
            ctx.fillRect(15, 14, 2, 3);
            ctx.fillRect(16, 16, 2, 1);
            
            // === МАНТИЯ ===
            ctx.fillStyle = '#100820';
            ctx.fillRect(9, 18, 14, 10);
            ctx.fillStyle = '#181030';
            ctx.fillRect(10, 19, 12, 7);
            
            // === МАГИЧЕСКИЙ ШАР ===
            ctx.fillStyle = '#8800aa';
            ctx.beginPath();
            ctx.arc(25, 18, 5, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#aa44cc';
            ctx.beginPath();
            ctx.arc(25, 18, 3, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#ff88ff';
            ctx.fillRect(24, 16, 2, 2);
        }
    },
    
    // ========== MUMMY - Ancient undead ==========
    mummy: {
        draw: (ctx, w, h, frame = 0) => {
            const sway = Utils.fastSin(frame * 0.2) * 1;
            
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 7, 2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === OUTLINE ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(8, 3 + sway, 16, 26);
            
            // === ТЕЛО (обмотанное) ===
            ctx.fillStyle = '#a89878';
            ctx.fillRect(9, 4 + sway, 14, 10);
            ctx.fillRect(9, 14, 14, 14);
            ctx.fillStyle = '#b8a888';
            ctx.fillRect(10, 5 + sway, 12, 8);
            ctx.fillRect(10, 15, 12, 10);
            
            // Бинты (полоски)
            ctx.fillStyle = '#887858';
            for (let i = 0; i < 9; i++) {
                ctx.fillRect(9, 5 + i * 3, 14, 1);
            }
            
            // === ГЛАЗА (светящиеся) ===
            ctx.fillStyle = '#1a1a10';
            ctx.fillRect(11, 7 + sway, 4, 3);
            ctx.fillRect(17, 7 + sway, 4, 3);
            ctx.fillStyle = '#44ff44';
            ctx.fillRect(12, 8 + sway, 2, 1);
            ctx.fillRect(18, 8 + sway, 2, 1);
            
            // === РУКИ (тянутся) ===
            ctx.fillStyle = '#a89878';
            ctx.fillRect(4, 14, 5, 3);
            ctx.fillRect(23, 14, 5, 3);
            ctx.fillRect(2, 12, 4, 6);
            ctx.fillRect(26, 12, 4, 6);
            ctx.fillStyle = '#b8a888';
            ctx.fillRect(3, 13, 2, 4);
            ctx.fillRect(27, 13, 2, 4);
        }
    },
    
    // ========== GARGOYLE - Stone Guardian ==========
    gargoyle: {
        draw: (ctx, w, h, frame = 0) => {
            const wingFlap = Utils.fastSin(frame * 0.3) * 2;
            
            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 29, 10, 3, 0, 0, TWO_PI);
            ctx.fill();
            
            // === WINGS ===
            ctx.fillStyle = '#4a4a5a';
            // Left wing
            ctx.fillRect(2, 8 - wingFlap, 6, 12);
            ctx.fillRect(0, 10 - wingFlap, 4, 8);
            // Right wing
            ctx.fillRect(24, 8 + wingFlap, 6, 12);
            ctx.fillRect(28, 10 + wingFlap, 4, 8);
            
            // Wing details
            ctx.fillStyle = '#5a5a6a';
            ctx.fillRect(3, 10 - wingFlap, 2, 8);
            ctx.fillRect(25, 10 + wingFlap, 2, 8);
            
            // === BODY ===
            ctx.fillStyle = '#3a3a4a';
            ctx.fillRect(10, 8, 12, 16);
            ctx.fillStyle = '#4a4a5a';
            ctx.fillRect(11, 9, 10, 14);
            
            // === HEAD ===
            ctx.fillStyle = '#3a3a4a';
            ctx.fillRect(10, 2, 12, 10);
            ctx.fillStyle = '#4a4a5a';
            ctx.fillRect(11, 3, 10, 8);
            
            // Horns
            ctx.fillStyle = '#2a2a3a';
            ctx.fillRect(9, 0, 3, 5);
            ctx.fillRect(20, 0, 3, 5);
            
            // Red eyes
            ctx.fillStyle = '#ff4444';
            ctx.fillRect(12, 6, 3, 2);
            ctx.fillRect(17, 6, 3, 2);
            ctx.fillStyle = '#ffaaaa';
            ctx.fillRect(13, 6, 1, 1);
            ctx.fillRect(18, 6, 1, 1);
            
            // Mouth
            ctx.fillStyle = '#1a1a2a';
            ctx.fillRect(13, 9, 6, 2);
            
            // === CLAWS ===
            ctx.fillStyle = '#3a3a4a';
            ctx.fillRect(10, 24, 4, 4);
            ctx.fillRect(18, 24, 4, 4);
            ctx.fillStyle = '#2a2a3a';
            ctx.fillRect(10, 27, 2, 2);
            ctx.fillRect(13, 27, 2, 2);
            ctx.fillRect(18, 27, 2, 2);
            ctx.fillRect(21, 27, 2, 2);
        }
    },
    
    // ========== BANSHEE - Screaming Spirit ==========
    banshee: {
        draw: (ctx, w, h, frame = 0) => {
            const float = Utils.fastSin(frame * 0.25) * 3;
            const scream = (frame | 0) % 20 < 5;
            
            // Ghostly glow
            ctx.fillStyle = 'rgba(128,128,255,0.2)';
            ctx.beginPath();
            ctx.arc(16, 14 + float, 12, 0, TWO_PI);
            ctx.fill();
            
            // === ETHEREAL BODY ===
            ctx.globalAlpha = 0.85;
            ctx.fillStyle = '#8080ff';
            ctx.fillRect(10, 6 + float, 12, 14);
            ctx.fillStyle = '#9090ff';
            ctx.fillRect(11, 7 + float, 10, 12);
            
            // Flowing bottom
            ctx.fillStyle = '#7070ee';
            ctx.fillRect(8, 18 + float, 4, 10);
            ctx.fillRect(14, 20 + float, 4, 10);
            ctx.fillRect(20, 18 + float, 4, 10);
            
            // === FACE ===
            // Hollow eyes
            ctx.fillStyle = '#000000';
            ctx.fillRect(11, 9 + float, 4, 4);
            ctx.fillRect(17, 9 + float, 4, 4);
            // White glow in eyes
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(12, 10 + float, 2, 2);
            ctx.fillRect(18, 10 + float, 2, 2);
            
            // Screaming mouth
            if (scream) {
                ctx.fillStyle = '#000000';
                ctx.fillRect(12, 14 + float, 8, 6);
                ctx.fillStyle = '#4040aa';
                ctx.fillRect(13, 15 + float, 6, 4);
            } else {
                ctx.fillStyle = '#000000';
                ctx.fillRect(13, 15 + float, 6, 3);
            }
            
            // === HAIR (floating) ===
            ctx.fillStyle = '#6060cc';
            ctx.fillRect(8, 2 + float, 4, 8);
            ctx.fillRect(20, 2 + float, 4, 8);
            ctx.fillRect(12, 0 + float, 8, 4);
            
            ctx.globalAlpha = 1;
        }
    },
    
    // ========== MIMIC - Treasure Chest Monster ==========
    mimic: {
        draw: (ctx, w, h, frame = 0) => {
            const chomp = Math.abs(Utils.fastSin(frame * 0.4)) * 6;
            
            // Shadow
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(16, 28, 10, 3, 0, 0, TWO_PI);
            ctx.fill();
            
            // === CHEST BASE ===
            ctx.fillStyle = '#5a3a1a';
            ctx.fillRect(6, 16, 20, 12);
            ctx.fillStyle = '#7a4a2a';
            ctx.fillRect(7, 17, 18, 10);
            
            // Metal bands
            ctx.fillStyle = '#c0a060';
            ctx.fillRect(6, 16, 20, 2);
            ctx.fillRect(6, 26, 20, 2);
            ctx.fillRect(14, 16, 4, 12);
            
            // === CHEST LID (mouth) ===
            ctx.fillStyle = '#5a3a1a';
            ctx.fillRect(6, 6 - chomp, 20, 10);
            ctx.fillStyle = '#7a4a2a';
            ctx.fillRect(7, 7 - chomp, 18, 8);
            
            // Lid band
            ctx.fillStyle = '#c0a060';
            ctx.fillRect(6, 14 - chomp, 20, 2);
            
            // === TEETH ===
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 5; i++) {
                // Top teeth
                ctx.fillRect(8 + i * 4, 14 - chomp, 2, 4);
                // Bottom teeth
                ctx.fillRect(8 + i * 4, 16, 2, 4);
            }
            
            // === TONGUE ===
            ctx.fillStyle = '#cc4444';
            ctx.fillRect(12, 18, 8, 4);
            ctx.fillRect(14, 22, 4, 4);
            
            // === EYE ===
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(16, 10 - chomp, 4, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(16, 10 - chomp, 2, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(15, 9 - chomp, 2, 2);
        }
    },
    
    // ========== SHADE - Shadow Assassin ==========
    shade: {
        draw: (ctx, w, h, frame = 0) => {
            const flicker = fastRandom() * 0.3;
            const sway = Utils.fastSin(frame * 0.4) * 2;
            
            ctx.globalAlpha = 0.7 + flicker;
            
            // Dark aura
            ctx.fillStyle = 'rgba(10,5,20,0.5)';
            ctx.beginPath();
            ctx.arc(16, 16, 14, 0, TWO_PI);
            ctx.fill();
            
            // === BODY (shadowy) ===
            ctx.fillStyle = '#1a0a2a';
            ctx.fillRect(10, 6 + sway, 12, 18);
            ctx.fillStyle = '#2a1a3a';
            ctx.fillRect(11, 8 + sway, 10, 14);
            
            // Wisps at bottom
            ctx.fillStyle = '#1a0a2a';
            ctx.fillRect(8, 22 + sway, 4, 8);
            ctx.fillRect(14, 24 + sway, 4, 6);
            ctx.fillRect(20, 22 + sway, 4, 8);
            
            // === HOOD ===
            ctx.fillStyle = '#0a0510';
            ctx.fillRect(8, 4 + sway, 16, 12);
            ctx.fillStyle = '#1a0a2a';
            ctx.fillRect(10, 6 + sway, 12, 8);
            
            // === EYES (glowing purple) ===
            ctx.fillStyle = '#aa44ff';
            ctx.fillRect(11, 9 + sway, 3, 2);
            ctx.fillRect(18, 9 + sway, 3, 2);
            // Glow
            ctx.fillStyle = '#cc88ff';
            ctx.fillRect(12, 9 + sway, 1, 1);
            ctx.fillRect(19, 9 + sway, 1, 1);
            
            // === BLADE ===
            ctx.fillStyle = '#2a2a4a';
            ctx.fillRect(22, 12, 4, 14);
            ctx.fillStyle = '#4a4a6a';
            ctx.fillRect(23, 14, 2, 10);
            // Blade tip
            ctx.fillRect(23, 10, 2, 4);
            
            ctx.globalAlpha = 1;
        }
    },
    
    // ========== SPECTRE - Vengeful Spirit ==========
    spectre: {
        draw: (ctx, w, h, frame = 0) => {
            const pulse = 1 + Utils.fastSin(frame * 0.3) * 0.1;
            const float = Utils.fastSin(frame * 0.2) * 3;
            
            // Blue glow
            ctx.fillStyle = 'rgba(64,160,255,0.25)';
            ctx.beginPath();
            ctx.arc(16, 14 + float, 14 * pulse, 0, TWO_PI);
            ctx.fill();
            
            ctx.globalAlpha = 0.8;
            
            // === ETHEREAL BODY ===
            ctx.fillStyle = '#40a0ff';
            ctx.fillRect(10, 6 + float, 12, 16);
            ctx.fillStyle = '#60b0ff';
            ctx.fillRect(11, 8 + float, 10, 12);
            
            // Trails
            ctx.fillStyle = '#3080dd';
            ctx.fillRect(8, 20 + float, 4, 10);
            ctx.fillRect(14, 22 + float, 4, 8);
            ctx.fillRect(20, 20 + float, 4, 10);
            
            // === SKULL FACE ===
            ctx.fillStyle = '#d0e0ff';
            ctx.fillRect(11, 8 + float, 10, 8);
            
            // Eye sockets
            ctx.fillStyle = '#1a3050';
            ctx.fillRect(12, 10 + float, 3, 3);
            ctx.fillRect(17, 10 + float, 3, 3);
            // Glowing pupils
            ctx.fillStyle = '#00ffff';
            ctx.fillRect(13, 11 + float, 1, 1);
            ctx.fillRect(18, 11 + float, 1, 1);
            
            // Nose hole
            ctx.fillStyle = '#1a3050';
            ctx.fillRect(15, 13 + float, 2, 2);
            
            // Teeth
            ctx.fillStyle = '#1a3050';
            ctx.fillRect(12, 16 + float, 8, 2);
            ctx.fillStyle = '#d0e0ff';
            ctx.fillRect(13, 16 + float, 1, 1);
            ctx.fillRect(15, 16 + float, 1, 1);
            ctx.fillRect(17, 16 + float, 1, 1);
            
            // === CHAINS ===
            ctx.fillStyle = '#6080a0';
            ctx.fillRect(6, 10 + float, 3, 2);
            ctx.fillRect(4, 12 + float, 3, 2);
            ctx.fillRect(6, 14 + float, 3, 2);
            ctx.fillRect(23, 10 + float, 3, 2);
            ctx.fillRect(25, 12 + float, 3, 2);
            ctx.fillRect(23, 14 + float, 3, 2);
            
            ctx.globalAlpha = 1;
        }
    }
};

// ===== BOSS SPRITES - 16-BIT RETRO STYLE =====
const BOSS_SPRITES = {
    // ========== GIANT BAT - Vampiric lord ==========
    giantBat: {
        draw: (ctx, w, h, frame = 0) => {
            const wingUp = (frame | 0) % 2 === 0;
            const hover = Utils.fastSin(frame * 0.4) * 3;
            
            // === OUTLINE ===
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(6, 8 + hover, 52, 28);
            
            // === ТЕЛО ===
            ctx.fillStyle = '#4a2840';
            ctx.fillRect(22, 14 + hover, 20, 18);
            ctx.fillStyle = '#5a3850';
            ctx.fillRect(24, 16 + hover, 16, 14);
            
            // === ГОЛОВА ===
            ctx.fillStyle = '#4a2840';
            ctx.fillRect(20, 8 + hover, 24, 12);
            ctx.fillStyle = '#5a3850';
            ctx.fillRect(22, 10 + hover, 20, 8);
            // Уши
            ctx.fillStyle = '#5a3850';
            ctx.fillRect(18, 0 + hover, 6, 12);
            ctx.fillRect(40, 0 + hover, 6, 12);
            ctx.fillStyle = '#6a4860';
            ctx.fillRect(20, 2 + hover, 2, 8);
            ctx.fillRect(42, 2 + hover, 2, 8);
            // Глаза
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(24, 12 + hover, 5, 4);
            ctx.fillRect(35, 12 + hover, 5, 4);
            ctx.fillStyle = '#ff6666';
            ctx.fillRect(25, 13 + hover, 2, 2);
            ctx.fillRect(36, 13 + hover, 2, 2);
            // Клыки
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(27, 18 + hover, 2, 4);
            ctx.fillRect(35, 18 + hover, 2, 4);
            
            // === КОРОНА ===
            ctx.fillStyle = '#b8860b';
            ctx.fillRect(24, 6 + hover, 16, 4);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(25, 7 + hover, 14, 2);
            ctx.fillRect(26, 4 + hover, 3, 4);
            ctx.fillRect(32, 3 + hover, 3, 5);
            ctx.fillRect(38, 4 + hover, 3, 4);
            
            // === КРЫЛЬЯ ===
            ctx.fillStyle = '#3a1830';
            if (wingUp) {
                ctx.fillRect(2, 6 + hover, 20, 22);
                ctx.fillRect(42, 6 + hover, 20, 22);
                ctx.fillStyle = '#4a2840';
                ctx.fillRect(6, 10 + hover, 2, 14);
                ctx.fillRect(12, 8 + hover, 2, 16);
                ctx.fillRect(50, 10 + hover, 2, 14);
                ctx.fillRect(56, 8 + hover, 2, 16);
            } else {
                ctx.fillRect(4, 26 + hover, 18, 16);
                ctx.fillRect(42, 26 + hover, 18, 16);
            }
        }
    },
    
    // ========== GIANT SKELETON - Bone Lord ==========
    giantSkeleton: {
        draw: (ctx, w, h, frame = 0) => {
            const bob = Utils.fastSin(frame * 0.3) * 2;
            
            // === OUTLINE ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(14, 2 + bob, 36, 58);
            
            // === ЧЕРЕП ===
            ctx.fillStyle = '#e8e0d0';
            ctx.fillRect(16, 4 + bob, 32, 22);
            ctx.fillStyle = '#d8d0c0';
            ctx.fillRect(18, 6 + bob, 28, 18);
            // Глазницы
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(20, 10 + bob, 10, 8);
            ctx.fillRect(34, 10 + bob, 10, 8);
            // Огненные глаза
            ctx.fillStyle = '#ff4444';
            ctx.fillRect(22, 12 + bob, 6, 4);
            ctx.fillRect(36, 12 + bob, 6, 4);
            ctx.fillStyle = '#ff8866';
            ctx.fillRect(24, 13 + bob, 2, 2);
            ctx.fillRect(38, 13 + bob, 2, 2);
            // Нос и рот
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(30, 18 + bob, 4, 4);
            ctx.fillRect(22, 24 + bob, 20, 2);
            
            // === ПОЗВОНОЧНИК ===
            ctx.fillStyle = '#d8d0c0';
            ctx.fillRect(28, 26, 8, 18);
            ctx.fillStyle = '#c8c0b0';
            ctx.fillRect(30, 28, 4, 14);
            
            // === РЁБРА ===
            ctx.fillStyle = '#e8e0d0';
            ctx.fillRect(12, 28, 16, 4);
            ctx.fillRect(36, 28, 16, 4);
            ctx.fillRect(14, 34, 14, 4);
            ctx.fillRect(36, 34, 14, 4);
            ctx.fillRect(16, 40, 12, 4);
            ctx.fillRect(36, 40, 12, 4);
            
            // === РУКИ ===
            ctx.fillStyle = '#d8d0c0';
            ctx.fillRect(4, 28, 8, 4);
            ctx.fillRect(52, 28, 8, 4);
            ctx.fillRect(0, 30, 6, 14);
            ctx.fillRect(58, 30, 6, 14);
            
            // === НОГИ ===
            ctx.fillStyle = '#e8e0d0';
            ctx.fillRect(20, 44, 8, 18);
            ctx.fillRect(36, 44, 8, 18);
        }
    },
    
    // ========== DEATH - The Reaper ==========
    death: {
        draw: (ctx, w, h, frame = 0) => {
            const hover = Utils.fastSin(frame * 0.2) * 2;
            
            // Тёмная аура
            ctx.fillStyle = 'rgba(40,0,0,0.4)';
            ctx.beginPath();
            ctx.arc(32, 32, 32, 0, TWO_PI);
            ctx.fill();
            
            // === OUTLINE ===
            ctx.fillStyle = '#050202';
            ctx.fillRect(10, 4 + hover, 44, 56);
            
            // === КАПЮШОН ===
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(14, 6 + hover, 36, 28);
            ctx.fillStyle = '#140a0a';
            ctx.fillRect(16, 8 + hover, 32, 24);
            
            // === ЧЕРЕП ===
            ctx.fillStyle = '#d8d8c8';
            ctx.fillRect(18, 12 + hover, 28, 20);
            ctx.fillStyle = '#c8c8b8';
            ctx.fillRect(20, 14 + hover, 24, 16);
            // Глазницы
            ctx.fillStyle = '#050202';
            ctx.fillRect(22, 18 + hover, 8, 8);
            ctx.fillRect(34, 18 + hover, 8, 8);
            // Красные глаза
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(24, 20 + hover, 4, 4);
            ctx.fillRect(36, 20 + hover, 4, 4);
            ctx.fillStyle = '#ff4444';
            ctx.fillRect(25, 21 + hover, 2, 2);
            ctx.fillRect(37, 21 + hover, 2, 2);
            // Нос
            ctx.fillStyle = '#050202';
            ctx.fillRect(30, 26 + hover, 4, 4);
            // Зубы
            ctx.fillStyle = '#050202';
            ctx.fillRect(24, 30 + hover, 16, 3);
            ctx.fillStyle = '#d8d8c8';
            ctx.fillRect(26, 30 + hover, 2, 2);
            ctx.fillRect(30, 30 + hover, 2, 2);
            ctx.fillRect(34, 30 + hover, 2, 2);
            ctx.fillRect(38, 30 + hover, 2, 2);
            
            // === МАНТИЯ ===
            ctx.fillStyle = '#050202';
            ctx.fillRect(12, 34, 40, 26);
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(16, 36, 32, 20);
            
            // === КОСА ===
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(52, 0, 8, 62);
            ctx.fillStyle = '#3a3a3a';
            ctx.fillRect(54, 2, 4, 56);
            // Лезвие
            ctx.fillStyle = '#a8a8c0';
            ctx.fillRect(36, 0, 22, 8);
            ctx.fillRect(30, 6, 10, 6);
            ctx.fillRect(24, 10, 8, 4);
            ctx.fillStyle = '#c8c8e0';
            ctx.fillRect(38, 2, 16, 4);
        }
    },
    
    // ========== DIRECTOR MORTIS - Lich King ==========
    directorMortis: {
        draw: (ctx, w, h, frame = 0) => {
            // Фиолетовая аура
            ctx.fillStyle = 'rgba(100,0,150,0.35)';
            ctx.beginPath();
            ctx.arc(32, 32, 34, 0, TWO_PI);
            ctx.fill();
            
            // === OUTLINE ===
            ctx.fillStyle = '#0a0810';
            ctx.fillRect(10, 0, 44, 60);
            
            // === КОРОНА ===
            ctx.fillStyle = '#b8860b';
            ctx.fillRect(14, 2, 36, 10);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(16, 3, 32, 8);
            ctx.fillRect(12, 8, 6, 8);
            ctx.fillRect(22, 0, 6, 6);
            ctx.fillRect(36, 0, 6, 6);
            ctx.fillRect(46, 8, 6, 8);
            // Рубины
            ctx.fillStyle = '#ff00aa';
            ctx.fillRect(24, 1, 2, 2);
            ctx.fillRect(38, 1, 2, 2);
            
            // === ЧЕРЕП ===
            ctx.fillStyle = '#d8d8c8';
            ctx.fillRect(14, 12, 36, 30);
            ctx.fillStyle = '#c8c8b8';
            ctx.fillRect(16, 14, 32, 26);
            // Глаза
            ctx.fillStyle = '#0a0810';
            ctx.fillRect(18, 20, 12, 10);
            ctx.fillRect(34, 20, 12, 10);
            ctx.fillStyle = '#ff00ff';
            ctx.fillRect(20, 22, 8, 6);
            ctx.fillRect(36, 22, 8, 6);
            ctx.fillStyle = '#ff88ff';
            ctx.fillRect(22, 24, 4, 2);
            ctx.fillRect(38, 24, 4, 2);
            // Рот
            ctx.fillStyle = '#0a0810';
            ctx.fillRect(20, 36, 24, 6);
            ctx.fillStyle = '#c8c8b8';
            ctx.fillRect(22, 36, 2, 4);
            ctx.fillRect(27, 36, 2, 4);
            ctx.fillRect(32, 36, 2, 4);
            ctx.fillRect(37, 36, 2, 4);
            ctx.fillRect(42, 36, 2, 4);
            
            // === МАНТИЯ ===
            ctx.fillStyle = '#201830';
            ctx.fillRect(12, 42, 40, 18);
            ctx.fillStyle = '#2a2040';
            ctx.fillRect(16, 44, 32, 12);
        }
    },
    
    // ========== SPIDER QUEEN - Wave 5 Boss ==========
    spiderQueen: {
        draw: (ctx, w, h, frame = 0) => {
            // Тёмно-фиолетовая аура
            ctx.fillStyle = 'rgba(80,0,80,0.3)';
            ctx.beginPath();
            ctx.arc(32, 32, 32, 0, TWO_PI);
            ctx.fill();
            
            // Тело паука
            ctx.fillStyle = '#2a1a30';
            ctx.beginPath();
            ctx.ellipse(32, 35, 20, 15, 0, 0, TWO_PI);
            ctx.fill();
            
            // Головогрудь
            ctx.fillStyle = '#3a2a40';
            ctx.beginPath();
            ctx.ellipse(32, 22, 14, 10, 0, 0, TWO_PI);
            ctx.fill();
            
            // Ноги (8 штук)
            ctx.strokeStyle = '#1a0a20';
            ctx.lineWidth = 3;
            for (let i = 0; i < 4; i++) {
                const angle = (i * 0.3) - 0.45;
                ctx.beginPath();
                ctx.moveTo(32 - 15, 30);
                ctx.lineTo(32 - 30 - i * 2, 45 + Utils.fastSin(frame + i) * 3);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(32 + 15, 30);
                ctx.lineTo(32 + 30 + i * 2, 45 + Utils.fastSin(frame + i) * 3);
                ctx.stroke();
            }
            
            // Глаза (8 красных)
            ctx.fillStyle = '#ff0000';
            for (let i = 0; i < 4; i++) {
                ctx.fillRect(24 + i * 4, 18, 2, 2);
                ctx.fillRect(24 + i * 4, 22, 2, 2);
            }
            
            // Клыки
            ctx.fillStyle = '#ffe0a0';
            ctx.fillRect(26, 28, 3, 6);
            ctx.fillRect(35, 28, 3, 6);
        }
    },
    
    // ========== SKELETON KING - Wave 10 Boss ==========
    skeletonKing: {
        draw: (ctx, w, h, frame = 0) => {
            // Золотая аура
            ctx.fillStyle = 'rgba(255,215,0,0.2)';
            ctx.beginPath();
            ctx.arc(32, 32, 30, 0, TWO_PI);
            ctx.fill();
            
            // Корона
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(18, 4, 28, 8);
            ctx.fillRect(16, 8, 4, 6);
            ctx.fillRect(24, 0, 4, 8);
            ctx.fillRect(36, 0, 4, 8);
            ctx.fillRect(44, 8, 4, 6);
            
            // Рубины в короне
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(26, 2, 2, 2);
            ctx.fillRect(38, 2, 2, 2);
            
            // Череп
            ctx.fillStyle = '#e8e8d8';
            ctx.fillRect(18, 12, 28, 24);
            ctx.fillStyle = '#d8d8c8';
            ctx.fillRect(20, 14, 24, 20);
            
            // Глаза
            ctx.fillStyle = '#000';
            ctx.fillRect(22, 18, 8, 8);
            ctx.fillRect(34, 18, 8, 8);
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(24, 20, 4, 4);
            ctx.fillRect(36, 20, 4, 4);
            
            // Рот с зубами
            ctx.fillStyle = '#000';
            ctx.fillRect(24, 30, 16, 4);
            ctx.fillStyle = '#d8d8c8';
            for (let i = 0; i < 4; i++) {
                ctx.fillRect(26 + i * 4, 30, 2, 3);
            }
            
            // Мантия
            ctx.fillStyle = '#4a0000';
            ctx.fillRect(14, 36, 36, 20);
            ctx.fillStyle = '#6a1010';
            ctx.fillRect(18, 38, 28, 16);
            
            // Посох
            ctx.fillStyle = '#8b4513';
            ctx.fillRect(48, 10, 4, 48);
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(46, 6, 8, 8);
        }
    },
    
    // ========== VAMPIRE LORD - Wave 15 Boss ==========
    vampireLord: {
        draw: (ctx, w, h, frame = 0) => {
            // Кровавая аура
            ctx.fillStyle = 'rgba(139,0,0,0.25)';
            ctx.beginPath();
            ctx.arc(32, 32, 32, 0, TWO_PI);
            ctx.fill();
            
            // Плащ
            ctx.fillStyle = '#1a0000';
            ctx.fillRect(10, 20, 44, 40);
            ctx.fillStyle = '#3a0000';
            ctx.fillRect(14, 24, 36, 34);
            
            // Внутренняя подкладка плаща (красная)
            ctx.fillStyle = '#8b0000';
            ctx.fillRect(18, 28, 28, 28);
            
            // Лицо
            ctx.fillStyle = '#d8c8b8';
            ctx.fillRect(20, 8, 24, 22);
            ctx.fillStyle = '#c8b8a8';
            ctx.fillRect(22, 10, 20, 18);
            
            // Волосы
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(18, 4, 28, 10);
            ctx.fillRect(16, 8, 4, 8);
            ctx.fillRect(44, 8, 4, 8);
            
            // Глаза
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(24, 14, 6, 4);
            ctx.fillRect(34, 14, 6, 4);
            ctx.fillStyle = '#ffff00';
            ctx.fillRect(26, 15, 2, 2);
            ctx.fillRect(36, 15, 2, 2);
            
            // Клыки
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(26, 24, 2, 6);
            ctx.fillRect(36, 24, 2, 6);
            
            // Медальон
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(30, 32, 4, 4);
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(31, 33, 2, 2);
        }
    },
    
    // ========== NECROMANCER - Wave 20 Boss ==========
    necromancer: {
        draw: (ctx, w, h, frame = 0) => {
            // Тёмная аура
            ctx.fillStyle = 'rgba(45,27,78,0.35)';
            ctx.beginPath();
            ctx.arc(32, 32, 30, 0, TWO_PI);
            ctx.fill();
            
            // Мантия
            ctx.fillStyle = '#1a1030';
            ctx.fillRect(14, 18, 36, 42);
            ctx.fillStyle = '#2a1a40';
            ctx.fillRect(18, 22, 28, 36);
            
            // Капюшон
            ctx.fillStyle = '#1a1030';
            ctx.beginPath();
            ctx.arc(32, 16, 18, Math.PI, 0);
            ctx.fill();
            
            // Лицо в тени
            ctx.fillStyle = '#0a0010';
            ctx.fillRect(22, 14, 20, 16);
            
            // Глаза (зелёное свечение)
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(26, 20, 4, 4);
            ctx.fillRect(34, 20, 4, 4);
            
            // Посох с черепом
            ctx.fillStyle = '#4a3020';
            ctx.fillRect(46, 8, 4, 52);
            ctx.fillStyle = '#d8d8c8';
            ctx.fillRect(44, 4, 8, 8);
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(46, 6, 4, 4);
            
            // Руки
            ctx.fillStyle = '#3a2a20';
            ctx.fillRect(12, 30, 8, 4);
            ctx.fillRect(44, 30, 8, 4);
        }
    },
    
    // ========== DOOM DEMON - Wave 25 Boss ==========
    doomDemon: {
        draw: (ctx, w, h, frame = 0) => {
            // Огненная аура
            ctx.fillStyle = 'rgba(255,69,0,0.3)';
            ctx.beginPath();
            ctx.arc(32, 32, 34, 0, TWO_PI);
            ctx.fill();
            
            // Тело
            ctx.fillStyle = '#4a0000';
            ctx.fillRect(12, 20, 40, 40);
            ctx.fillStyle = '#6a1010';
            ctx.fillRect(16, 24, 32, 34);
            
            // Рога
            ctx.fillStyle = '#2a0000';
            ctx.fillRect(10, 4, 6, 20);
            ctx.fillRect(48, 4, 6, 20);
            ctx.fillStyle = '#4a1010';
            ctx.fillRect(12, 6, 4, 16);
            ctx.fillRect(48, 6, 4, 16);
            
            // Голова
            ctx.fillStyle = '#5a1a1a';
            ctx.fillRect(18, 12, 28, 20);
            
            // Глаза (огненные)
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(22, 18, 8, 6);
            ctx.fillRect(34, 18, 8, 6);
            ctx.fillStyle = '#ffff00';
            ctx.fillRect(24, 20, 4, 2);
            ctx.fillRect(36, 20, 4, 2);
            
            // Рот с клыками
            ctx.fillStyle = '#000';
            ctx.fillRect(24, 28, 16, 4);
            ctx.fillStyle = '#fff';
            ctx.fillRect(26, 26, 3, 6);
            ctx.fillRect(35, 26, 3, 6);
            
            // Крылья
            ctx.fillStyle = '#3a0000';
            ctx.fillRect(0, 24, 14, 20);
            ctx.fillRect(50, 24, 14, 20);
        }
    },
    
    // ========== FROST TITAN - Wave 30 Boss ==========
    frostTitan: {
        draw: (ctx, w, h, frame = 0) => {
            // Ледяная аура
            ctx.fillStyle = 'rgba(100,200,255,0.3)';
            ctx.beginPath();
            ctx.arc(32, 32, 34, 0, TWO_PI);
            ctx.fill();
            
            // Тело (ледяное)
            ctx.fillStyle = '#a0d0e0';
            ctx.fillRect(14, 16, 36, 44);
            ctx.fillStyle = '#c0e8f8';
            ctx.fillRect(18, 20, 28, 38);
            
            // Голова
            ctx.fillStyle = '#b0e0f0';
            ctx.fillRect(20, 4, 24, 20);
            
            // Ледяные кристаллы на голове
            ctx.fillStyle = '#80c0e0';
            ctx.fillRect(18, 0, 4, 10);
            ctx.fillRect(28, 0, 4, 8);
            ctx.fillRect(34, 0, 4, 8);
            ctx.fillRect(42, 0, 4, 10);
            
            // Глаза
            ctx.fillStyle = '#0080ff';
            ctx.fillRect(24, 10, 6, 6);
            ctx.fillRect(34, 10, 6, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(26, 12, 2, 2);
            ctx.fillRect(36, 12, 2, 2);
            
            // Руки
            ctx.fillStyle = '#90c8e0';
            ctx.fillRect(6, 24, 10, 24);
            ctx.fillRect(48, 24, 10, 24);
        }
    },
    
    // ========== HELL LORD - Wave 35 Boss ==========
    hellLord: {
        draw: (ctx, w, h, frame = 0) => {
            // Инфернальная аура
            ctx.fillStyle = 'rgba(255,50,0,0.35)';
            ctx.beginPath();
            ctx.arc(32, 32, 36, 0, TWO_PI);
            ctx.fill();
            
            // Тело
            ctx.fillStyle = '#300000';
            ctx.fillRect(10, 18, 44, 42);
            ctx.fillStyle = '#500a0a';
            ctx.fillRect(14, 22, 36, 36);
            
            // Большие рога
            ctx.fillStyle = '#200000';
            ctx.fillRect(4, 0, 8, 26);
            ctx.fillRect(52, 0, 8, 26);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(6, 2, 4, 4);
            ctx.fillRect(54, 2, 4, 4);
            
            // Голова
            ctx.fillStyle = '#400808';
            ctx.fillRect(16, 8, 32, 24);
            
            // Корона из огня
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(20, 4, 4, 8);
            ctx.fillRect(28, 2, 4, 10);
            ctx.fillRect(36, 4, 4, 8);
            
            // Глаза
            ctx.fillStyle = '#ffff00';
            ctx.fillRect(20, 14, 10, 8);
            ctx.fillRect(34, 14, 10, 8);
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(24, 16, 4, 4);
            ctx.fillRect(38, 16, 4, 4);
            
            // Трезубец
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(56, 20, 4, 40);
            ctx.fillRect(52, 16, 12, 4);
            ctx.fillRect(50, 12, 4, 8);
            ctx.fillRect(58, 12, 4, 8);
            ctx.fillRect(56, 12, 4, 8);
        }
    },
    
    // ========== ANCIENT LICH - Wave 40 Boss ==========
    ancientLich: {
        draw: (ctx, w, h, frame = 0) => {
            // Некро-аура
            ctx.fillStyle = 'rgba(0,100,0,0.3)';
            ctx.beginPath();
            ctx.arc(32, 32, 32, 0, TWO_PI);
            ctx.fill();
            
            // Мантия
            ctx.fillStyle = '#0a1a10';
            ctx.fillRect(12, 20, 40, 40);
            ctx.fillStyle = '#1a2a20';
            ctx.fillRect(16, 24, 32, 34);
            
            // Корона
            ctx.fillStyle = '#2a4a30';
            ctx.fillRect(16, 6, 32, 8);
            ctx.fillRect(14, 10, 4, 6);
            ctx.fillRect(22, 2, 4, 8);
            ctx.fillRect(30, 0, 4, 10);
            ctx.fillRect(38, 2, 4, 8);
            ctx.fillRect(46, 10, 4, 6);
            
            // Череп
            ctx.fillStyle = '#c8d8c0';
            ctx.fillRect(18, 14, 28, 22);
            ctx.fillStyle = '#b8c8b0';
            ctx.fillRect(20, 16, 24, 18);
            
            // Глаза (зелёный огонь)
            ctx.fillStyle = '#000';
            ctx.fillRect(22, 20, 8, 6);
            ctx.fillRect(34, 20, 8, 6);
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(24, 22, 4, 2);
            ctx.fillRect(36, 22, 4, 2);
            
            // Посох
            ctx.fillStyle = '#4a3a20';
            ctx.fillRect(50, 10, 4, 50);
            ctx.fillStyle = '#00ff00';
            ctx.fillRect(48, 4, 8, 8);
        }
    },
    
    // ========== PHANTOM - Mini Boss ==========
    phantom: {
        draw: (ctx, w, h, frame = 0) => {
            // Призрачная аура
            ctx.fillStyle = 'rgba(100,100,255,0.2)';
            ctx.beginPath();
            ctx.arc(32, 32, 28, 0, TWO_PI);
            ctx.fill();
            
            // Тело (полупрозрачное)
            ctx.fillStyle = 'rgba(150,150,200,0.7)';
            ctx.beginPath();
            ctx.ellipse(32, 36, 18, 22, 0, 0, TWO_PI);
            ctx.fill();
            
            // Хвост
            ctx.fillStyle = 'rgba(130,130,180,0.5)';
            ctx.beginPath();
            ctx.moveTo(20, 50);
            ctx.lineTo(32, 58);
            ctx.lineTo(44, 50);
            ctx.fill();
            
            // Глаза
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(24, 28, 6, 6);
            ctx.fillRect(34, 28, 6, 6);
            ctx.fillStyle = '#ffff00';
            ctx.fillRect(26, 30, 2, 2);
            ctx.fillRect(36, 30, 2, 2);
            
            // Рот
            ctx.fillStyle = '#000';
            ctx.fillRect(28, 40, 8, 4);
        }
    },
    
    // ========== GOLEM BOSS - Mini Boss ==========
    golemBoss: {
        draw: (ctx, w, h, frame = 0) => {
            // Каменная аура
            ctx.fillStyle = 'rgba(100,80,60,0.25)';
            ctx.beginPath();
            ctx.arc(32, 32, 32, 0, TWO_PI);
            ctx.fill();
            
            // Тело (камень)
            ctx.fillStyle = '#4a4030';
            ctx.fillRect(12, 18, 40, 42);
            ctx.fillStyle = '#5a5040';
            ctx.fillRect(16, 22, 32, 36);
            
            // Голова
            ctx.fillStyle = '#5a5040';
            ctx.fillRect(18, 6, 28, 20);
            ctx.fillStyle = '#6a6050';
            ctx.fillRect(20, 8, 24, 16);
            
            // Глаза (магические)
            ctx.fillStyle = '#ff8800';
            ctx.fillRect(24, 12, 6, 6);
            ctx.fillRect(34, 12, 6, 6);
            
            // Трещины
            ctx.strokeStyle = '#3a3020';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(20, 30);
            ctx.lineTo(28, 45);
            ctx.moveTo(44, 32);
            ctx.lineTo(36, 50);
            ctx.stroke();
            
            // Руны
            ctx.fillStyle = '#ff8800';
            ctx.fillRect(30, 28, 4, 4);
            ctx.fillRect(28, 40, 8, 2);
        }
    },
    
    // ========== WITCH COVEN - Mini Boss ==========
    witchCoven: {
        draw: (ctx, w, h, frame = 0) => {
            // Магическая аура
            ctx.fillStyle = 'rgba(200,100,200,0.25)';
            ctx.beginPath();
            ctx.arc(32, 32, 30, 0, TWO_PI);
            ctx.fill();
            
            // Мантия
            ctx.fillStyle = '#2a1a30';
            ctx.fillRect(14, 24, 36, 36);
            ctx.fillStyle = '#3a2a40';
            ctx.fillRect(18, 28, 28, 30);
            
            // Шляпа
            ctx.fillStyle = '#1a0a20';
            ctx.fillRect(20, 0, 24, 20);
            ctx.fillRect(12, 16, 40, 8);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(18, 18, 4, 4);
            
            // Лицо
            ctx.fillStyle = '#a0c0a0';
            ctx.fillRect(22, 18, 20, 16);
            
            // Глаза
            ctx.fillStyle = '#ff00ff';
            ctx.fillRect(26, 22, 4, 4);
            ctx.fillRect(34, 22, 4, 4);
            
            // Нос
            ctx.fillStyle = '#80a080';
            ctx.fillRect(30, 28, 4, 6);
            
            // Посох
            ctx.fillStyle = '#4a3a30';
            ctx.fillRect(48, 16, 4, 44);
            ctx.fillStyle = '#ff00ff';
            ctx.fillRect(46, 10, 8, 8);
        }
    },
    
    // ========== NECROMANCER - Wave 20 Boss ==========
    necromancer: {
        draw: (ctx, w, h, frame = 0) => {
            const float = Utils.fastSin(frame * 0.3) * 3;
            
            // Тёмная аура некроманта
            ctx.fillStyle = 'rgba(45, 27, 78, 0.4)';
            ctx.beginPath();
            ctx.arc(32, 32 + float, 35, 0, TWO_PI);
            ctx.fill();
            
            // Внутренняя аура (фиолетовая)
            ctx.fillStyle = 'rgba(100, 50, 150, 0.3)';
            ctx.beginPath();
            ctx.arc(32, 32 + float, 25, 0, TWO_PI);
            ctx.fill();
            
            // Мантия (тёмная)
            ctx.fillStyle = '#1a0a2e';
            ctx.beginPath();
            ctx.moveTo(16, 20 + float);
            ctx.lineTo(10, 58 + float);
            ctx.lineTo(54, 58 + float);
            ctx.lineTo(48, 20 + float);
            ctx.closePath();
            ctx.fill();
            
            // Внутренняя часть мантии
            ctx.fillStyle = '#2d1b4e';
            ctx.beginPath();
            ctx.moveTo(20, 24 + float);
            ctx.lineTo(16, 54 + float);
            ctx.lineTo(48, 54 + float);
            ctx.lineTo(44, 24 + float);
            ctx.closePath();
            ctx.fill();
            
            // Капюшон
            ctx.fillStyle = '#1a0a2e';
            ctx.beginPath();
            ctx.arc(32, 18 + float, 14, Math.PI, 0);
            ctx.lineTo(46, 30 + float);
            ctx.lineTo(18, 30 + float);
            ctx.closePath();
            ctx.fill();
            
            // Лицо (скелетообразное)
            ctx.fillStyle = '#3a2a4a';
            ctx.fillRect(24, 16 + float, 16, 16);
            
            // Глаза (горящие зелёные)
            ctx.fillStyle = '#00ff88';
            ctx.shadowColor = '#00ff88';
            setShadowBlur(ctx, 8);
            ctx.fillRect(26, 20 + float, 4, 5);
            ctx.fillRect(34, 20 + float, 4, 5);
            ctx.shadowBlur = 0; // Reset always
            
            // Посох с черепом
            ctx.fillStyle = '#3a2a2a';
            ctx.fillRect(50, 8 + float, 4, 50);
            
            // Череп на посохе
            ctx.fillStyle = '#e8dcc8';
            ctx.beginPath();
            ctx.arc(52, 10 + float, 6, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#1a0a2e';
            ctx.fillRect(49, 8 + float, 3, 3);
            ctx.fillRect(52, 8 + float, 3, 3);
            
            // Магические руны вокруг
            ctx.strokeStyle = '#aa44ff';
            ctx.lineWidth = 1;
            const runeAngle = frame * 0.5;
            for (let i = 0; i < 4; i++) {
                const a = runeAngle + i * Math.PI / 2;
                const rx = 32 + Utils.fastCos(a) * 28;
                const ry = 32 + float + Utils.fastSin(a) * 28;
                ctx.beginPath();
                ctx.arc(rx, ry, 3, 0, TWO_PI);
                ctx.stroke();
            }
        }
    },
    
    // ========== DOOM DEMON - Wave 25 Boss ==========
    doomDemon: {
        draw: (ctx, w, h, frame = 0) => {
            const breathe = Utils.fastSin(frame * 0.2) * 2;
            
            // Огненная аура
            ctx.fillStyle = 'rgba(255, 34, 0, 0.35)';
            ctx.beginPath();
            ctx.arc(32, 32, 38 + breathe, 0, TWO_PI);
            ctx.fill();
            
            // Внутренняя аура (жёлтая)
            ctx.fillStyle = 'rgba(255, 150, 0, 0.25)';
            ctx.beginPath();
            ctx.arc(32, 32, 28 + breathe, 0, TWO_PI);
            ctx.fill();
            
            // Массивное тело
            ctx.fillStyle = '#4a1010';
            ctx.fillRect(10, 20, 44, 40);
            ctx.fillStyle = '#6a1515';
            ctx.fillRect(14, 24, 36, 32);
            
            // Грудь с мышцами
            ctx.fillStyle = '#7a2020';
            ctx.fillRect(18, 28, 12, 16);
            ctx.fillRect(34, 28, 12, 16);
            
            // Голова демона
            ctx.fillStyle = '#5a1010';
            ctx.fillRect(18, 4, 28, 22);
            ctx.fillStyle = '#6a1515';
            ctx.fillRect(20, 6, 24, 18);
            
            // Рога (большие, изогнутые)
            ctx.fillStyle = '#2a0808';
            // Левый рог
            ctx.beginPath();
            ctx.moveTo(18, 8);
            ctx.lineTo(6, 0);
            ctx.lineTo(8, 12);
            ctx.closePath();
            ctx.fill();
            // Правый рог
            ctx.beginPath();
            ctx.moveTo(46, 8);
            ctx.lineTo(58, 0);
            ctx.lineTo(56, 12);
            ctx.closePath();
            ctx.fill();
            
            // Глаза (горящие жёлто-красные)
            ctx.fillStyle = '#ffaa00';
            ctx.shadowColor = '#ff4400';
            setShadowBlur(ctx, 10);
            ctx.fillRect(24, 10, 6, 6);
            ctx.fillRect(34, 10, 6, 6);
            ctx.shadowBlur = 0; // Reset always
            
            // Рот с клыками
            ctx.fillStyle = '#1a0505';
            ctx.fillRect(24, 18, 16, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(26, 18, 3, 4);
            ctx.fillRect(35, 18, 3, 4);
            
            // Когти на руках
            ctx.fillStyle = '#2a0808';
            ctx.fillRect(6, 38, 6, 14);
            ctx.fillRect(52, 38, 6, 14);
            ctx.fillStyle = '#ffffff';
            for (let i = 0; i < 3; i++) {
                ctx.fillRect(6 + i * 2, 50, 2, 6);
                ctx.fillRect(52 + i * 2, 50, 2, 6);
            }
            
            // Огненные частицы
            if (frame % 4 < 2) {
                ctx.fillStyle = '#ff6600';
                ctx.fillRect(16 + (frame % 8) * 2, 58, 3, 5);
                ctx.fillRect(40 - (frame % 8) * 2, 58, 3, 5);
            }
        }
    },
    
    // ========== DEATH - Wave 30 Boss ==========
    death: {
        draw: (ctx, w, h, frame = 0) => {
            const hover = Utils.fastSin(frame * 0.25) * 4;
            
            // Тёмная аура смерти
            ctx.fillStyle = 'rgba(26, 26, 46, 0.5)';
            ctx.beginPath();
            ctx.arc(32, 32 + hover, 36, 0, TWO_PI);
            ctx.fill();
            
            // Мантия смерти (волнистая)
            ctx.fillStyle = '#0a0a15';
            ctx.beginPath();
            ctx.moveTo(16, 16 + hover);
            ctx.quadraticCurveTo(8, 40 + hover, 12, 60 + hover);
            ctx.lineTo(52, 60 + hover);
            ctx.quadraticCurveTo(56, 40 + hover, 48, 16 + hover);
            ctx.closePath();
            ctx.fill();
            
            // Внутренняя мантия
            ctx.fillStyle = '#151525';
            ctx.beginPath();
            ctx.moveTo(20, 20 + hover);
            ctx.quadraticCurveTo(14, 40 + hover, 18, 56 + hover);
            ctx.lineTo(46, 56 + hover);
            ctx.quadraticCurveTo(50, 40 + hover, 44, 20 + hover);
            ctx.closePath();
            ctx.fill();
            
            // Капюшон
            ctx.fillStyle = '#0a0a15';
            ctx.beginPath();
            ctx.ellipse(32, 14 + hover, 16, 12, 0, Math.PI, 0);
            ctx.fill();
            
            // Череп
            ctx.fillStyle = '#e8dcc8';
            ctx.beginPath();
            ctx.ellipse(32, 20 + hover, 10, 12, 0, 0, TWO_PI);
            ctx.fill();
            
            // Глазницы (пустые с красным свечением)
            ctx.fillStyle = '#0a0a15';
            ctx.beginPath();
            ctx.ellipse(27, 18 + hover, 4, 5, 0, 0, TWO_PI);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(37, 18 + hover, 4, 5, 0, 0, TWO_PI);
            ctx.fill();
            
            // Красное свечение в глазницах
            ctx.fillStyle = '#ff0000';
            ctx.shadowColor = '#ff0000';
            setShadowBlur(ctx, 8);
            ctx.fillRect(26, 17 + hover, 2, 2);
            ctx.fillRect(36, 17 + hover, 2, 2);
            ctx.shadowBlur = 0; // Reset always
            
            // Нос (треугольная дыра)
            ctx.fillStyle = '#0a0a15';
            ctx.beginPath();
            ctx.moveTo(32, 22 + hover);
            ctx.lineTo(29, 26 + hover);
            ctx.lineTo(35, 26 + hover);
            ctx.closePath();
            ctx.fill();
            
            // Зубы
            ctx.fillStyle = '#d8ccc0';
            for (let i = 0; i < 5; i++) {
                ctx.fillRect(26 + i * 2.5, 28 + hover, 2, 3);
            }
            
            // Коса
            ctx.fillStyle = '#3a3030';
            ctx.fillRect(48, 4 + hover, 4, 52);
            
            // Лезвие косы
            ctx.fillStyle = '#c0c0d0';
            ctx.beginPath();
            ctx.moveTo(52, 6 + hover);
            ctx.quadraticCurveTo(70, 10 + hover, 64, 30 + hover);
            ctx.lineTo(52, 20 + hover);
            ctx.closePath();
            ctx.fill();
            
            // Блик на лезвии
            ctx.fillStyle = 'rgba(255,255,255,0.3)';
            ctx.beginPath();
            ctx.moveTo(54, 8 + hover);
            ctx.lineTo(62, 12 + hover);
            ctx.lineTo(56, 18 + hover);
            ctx.closePath();
            ctx.fill();
            
            // Души вокруг (анимированные)
            ctx.fillStyle = 'rgba(150, 200, 255, 0.4)';
            for (let i = 0; i < 3; i++) {
                const a = frame * 0.3 + i * TWO_PI / 3;
                const sx = 32 + Utils.fastCos(a) * 30;
                const sy = 32 + hover + Utils.fastSin(a) * 25;
                ctx.beginPath();
                ctx.ellipse(sx, sy, 4, 6, 0, 0, TWO_PI);
                ctx.fill();
            }
        }
    },
    
    // ========== FROST TITAN - Wave 35 Boss ==========
    frostTitan: {
        draw: (ctx, w, h, frame = 0) => {
            const pulse = Utils.fastSin(frame * 0.15) * 2;
            
            // Ледяная аура
            ctx.fillStyle = 'rgba(135, 206, 235, 0.3)';
            ctx.beginPath();
            ctx.arc(32, 32, 40 + pulse, 0, TWO_PI);
            ctx.fill();
            
            // Внутренняя аура (белая)
            ctx.fillStyle = 'rgba(220, 240, 255, 0.2)';
            ctx.beginPath();
            ctx.arc(32, 32, 30 + pulse, 0, TWO_PI);
            ctx.fill();
            
            // Массивное тело (лёд)
            ctx.fillStyle = '#4a7090';
            ctx.fillRect(8, 18, 48, 46);
            ctx.fillStyle = '#6090b0';
            ctx.fillRect(12, 22, 40, 38);
            
            // Ледяные кристаллы на теле
            ctx.fillStyle = '#a0d0f0';
            ctx.beginPath();
            ctx.moveTo(18, 30);
            ctx.lineTo(14, 45);
            ctx.lineTo(22, 45);
            ctx.closePath();
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(46, 30);
            ctx.lineTo(42, 45);
            ctx.lineTo(50, 45);
            ctx.closePath();
            ctx.fill();
            
            // Голова
            ctx.fillStyle = '#5a8aaa';
            ctx.fillRect(16, 2, 32, 22);
            ctx.fillStyle = '#6a9aba';
            ctx.fillRect(18, 4, 28, 18);
            
            // Ледяная корона
            ctx.fillStyle = '#a0d0f0';
            ctx.beginPath();
            ctx.moveTo(20, 4);
            ctx.lineTo(16, -6);
            ctx.lineTo(24, 4);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(32, 4);
            ctx.lineTo(32, -10);
            ctx.lineTo(36, 4);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(44, 4);
            ctx.lineTo(48, -6);
            ctx.lineTo(40, 4);
            ctx.fill();
            
            // Глаза (ледяное свечение)
            ctx.fillStyle = '#00ddff';
            ctx.shadowColor = '#00ddff';
            setShadowBlur(ctx, 10);
            ctx.fillRect(22, 10, 6, 6);
            ctx.fillRect(36, 10, 6, 6);
            ctx.shadowBlur = 0; // Reset always
            
            // Руки (ледяные)
            ctx.fillStyle = '#5a8aaa';
            ctx.fillRect(2, 26, 8, 30);
            ctx.fillRect(54, 26, 8, 30);
            
            // Кулаки с шипами
            ctx.fillStyle = '#a0d0f0';
            ctx.beginPath();
            ctx.moveTo(4, 54);
            ctx.lineTo(0, 62);
            ctx.lineTo(10, 54);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(58, 54);
            ctx.lineTo(54, 62);
            ctx.lineTo(64, 54);
            ctx.fill();
            
            // Снежинки вокруг
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 4; i++) {
                const a = frame * 0.2 + i * Math.PI / 2;
                const sx = 32 + Utils.fastCos(a) * 35;
                const sy = 32 + Utils.fastSin(a) * 35;
                // Снежинка
                for (let j = 0; j < 6; j++) {
                    const sa = j * Math.PI / 3;
                    ctx.beginPath();
                    ctx.moveTo(sx, sy);
                    ctx.lineTo(sx + Utils.fastCos(sa) * 4, sy + Utils.fastSin(sa) * 4);
                    ctx.stroke();
                }
            }
        }
    },
    
    // ========== HELL LORD - Wave 40 Boss ==========
    hellLord: {
        draw: (ctx, w, h, frame = 0) => {
            const pulse = Utils.fastSin(frame * 0.2) * 3;
            
            // Инфернальная аура
            ctx.fillStyle = 'rgba(139, 0, 0, 0.4)';
            ctx.beginPath();
            ctx.arc(32, 32, 42 + pulse, 0, TWO_PI);
            ctx.fill();
            
            // Внутренняя аура (оранжевая)
            ctx.fillStyle = 'rgba(255, 100, 0, 0.3)';
            ctx.beginPath();
            ctx.arc(32, 32, 32 + pulse, 0, TWO_PI);
            ctx.fill();
            
            // Броня (тёмная с красным)
            ctx.fillStyle = '#2a0a0a';
            ctx.fillRect(8, 16, 48, 48);
            ctx.fillStyle = '#3a1010';
            ctx.fillRect(12, 20, 40, 40);
            
            // Адские руны на броне
            ctx.strokeStyle = '#ff4400';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(22, 30);
            ctx.lineTo(22, 50);
            ctx.lineTo(32, 40);
            ctx.lineTo(42, 50);
            ctx.lineTo(42, 30);
            ctx.stroke();
            
            // Плечевая броня с шипами
            ctx.fillStyle = '#2a0a0a';
            ctx.fillRect(2, 20, 10, 20);
            ctx.fillRect(52, 20, 10, 20);
            // Шипы
            ctx.fillStyle = '#4a1a1a';
            ctx.beginPath();
            ctx.moveTo(4, 20);
            ctx.lineTo(0, 10);
            ctx.lineTo(10, 20);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(58, 20);
            ctx.lineTo(54, 10);
            ctx.lineTo(64, 20);
            ctx.fill();
            
            // Шлем
            ctx.fillStyle = '#2a0a0a';
            ctx.fillRect(14, 0, 36, 22);
            ctx.fillStyle = '#3a1010';
            ctx.fillRect(18, 4, 28, 16);
            
            // Корона из огня
            ctx.fillStyle = '#ff6600';
            for (let i = 0; i < 5; i++) {
                const fx = 20 + i * 6;
                const fy = 2 - Math.abs(i - 2) * 3;
                ctx.beginPath();
                ctx.moveTo(fx, 4);
                ctx.lineTo(fx - 2, fy - 6 - Utils.fastSin(frame * 0.5 + i) * 2);
                ctx.lineTo(fx + 2, 4);
                ctx.fill();
            }
            
            // Визор шлема
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(20, 8, 24, 8);
            
            // Горящие глаза
            ctx.fillStyle = '#ff0000';
            ctx.shadowColor = '#ff0000';
            setShadowBlur(ctx, 12);
            ctx.fillRect(24, 10, 5, 4);
            ctx.fillRect(35, 10, 5, 4);
            ctx.shadowBlur = 0; // Reset always
            
            // Огненный меч
            ctx.fillStyle = '#4a3030';
            ctx.fillRect(56, 10, 6, 50);
            // Лезвие (огненное)
            ctx.fillStyle = '#ff4400';
            ctx.beginPath();
            ctx.moveTo(59, 10);
            ctx.lineTo(59, -8);
            ctx.lineTo(64, 10);
            ctx.fill();
            // Блики на мече
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(58, 0, 2, 8);
            
            // Огненные частицы от меча
            if (frame % 3 < 2) {
                ctx.fillStyle = 'rgba(255, 150, 0, 0.6)';
                for (let i = 0; i < 3; i++) {
                    ctx.fillRect(
                        56 + fastRandom() * 10,
                        -5 + fastRandom() * 20,
                        2, 3
                    );
                }
            }
        }
    }
};

// ===== MAP TILES - CASTLE STONE FLOOR =====
const MAP_TILES = {
    // Основная каменная плитка замка - вариант 1
    dungeonFloor: {
        draw: (ctx, size) => {
            // Базовый тёмно-серый камень
            ctx.fillStyle = '#2a2520';
            ctx.fillRect(0, 0, size, size);
            
            // Швы между плитками (тёмные линии)
            ctx.fillStyle = '#151210';
            // Горизонтальный шов внизу
            ctx.fillRect(0, size - 2, size, 2);
            // Вертикальный шов справа
            ctx.fillRect(size - 2, 0, 2, size);
            
            // Внутренняя текстура камня
            ctx.fillStyle = '#322c26';
            ctx.fillRect(3, 3, size - 7, size - 7);
            
            // Светлые блики (выпуклость камня)
            ctx.fillStyle = '#3a342c';
            ctx.fillRect(4, 4, size - 10, 2);
            ctx.fillRect(4, 4, 2, size - 10);
            
            // Тёмные тени (глубина)
            ctx.fillStyle = '#201c18';
            ctx.fillRect(size - 5, 5, 1, size - 10);
            ctx.fillRect(5, size - 5, size - 10, 1);
            
            // Случайные вкрапления текстуры
            ctx.fillStyle = '#282420';
            ctx.fillRect(8, 10, 3, 2);
            ctx.fillRect(18, 6, 2, 3);
            ctx.fillRect(12, 20, 4, 2);
            
            // Мелкие детали
            ctx.fillStyle = '#3e3830';
            ctx.fillRect(6, 8, 1, 1);
            ctx.fillRect(22, 14, 1, 1);
            ctx.fillRect(14, 22, 1, 1);
        }
    },
    
    // Каменная плитка - вариант 2 (с трещиной)
    stone1: {
        draw: (ctx, size) => {
            // Базовый камень
            ctx.fillStyle = '#2c2722';
            ctx.fillRect(0, 0, size, size);
            
            // Швы
            ctx.fillStyle = '#141210';
            ctx.fillRect(0, size - 2, size, 2);
            ctx.fillRect(size - 2, 0, 2, size);
            
            // Текстура
            ctx.fillStyle = '#342e28';
            ctx.fillRect(3, 3, size - 7, size - 7);
            
            // Блики
            ctx.fillStyle = '#3c3630';
            ctx.fillRect(4, 4, size - 10, 2);
            ctx.fillRect(4, 4, 2, size - 10);
            
            // Трещина
            ctx.fillStyle = '#1a1614';
            ctx.fillRect(10, 8, 1, 4);
            ctx.fillRect(11, 11, 1, 3);
            ctx.fillRect(12, 13, 1, 5);
            ctx.fillRect(13, 17, 1, 3);
            
            // Тень
            ctx.fillStyle = '#221e1a';
            ctx.fillRect(size - 5, 5, 1, size - 10);
        }
    },
    
    // Каменная плитка - вариант 3 (более светлая)
    stone2: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#302a24';
            ctx.fillRect(0, 0, size, size);
            
            // Швы
            ctx.fillStyle = '#161412';
            ctx.fillRect(0, size - 2, size, 2);
            ctx.fillRect(size - 2, 0, 2, size);
            
            // Текстура
            ctx.fillStyle = '#38322c';
            ctx.fillRect(3, 3, size - 7, size - 7);
            
            // Блики
            ctx.fillStyle = '#423c34';
            ctx.fillRect(4, 4, size - 10, 2);
            ctx.fillRect(4, 4, 2, size - 10);
            
            // Пятна
            ctx.fillStyle = '#2a2620';
            ctx.fillRect(14, 8, 4, 3);
            ctx.fillRect(6, 16, 3, 4);
        }
    },
    
    // Каменная плитка - вариант 4 (тёмная)
    stone3: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#242018';
            ctx.fillRect(0, 0, size, size);
            
            // Швы
            ctx.fillStyle = '#100e0c';
            ctx.fillRect(0, size - 2, size, 2);
            ctx.fillRect(size - 2, 0, 2, size);
            
            // Текстура
            ctx.fillStyle = '#2c2620';
            ctx.fillRect(3, 3, size - 7, size - 7);
            
            // Блики слабые
            ctx.fillStyle = '#322c26';
            ctx.fillRect(4, 4, size - 10, 1);
            ctx.fillRect(4, 4, 1, size - 10);
            
            // Мох/грязь
            ctx.fillStyle = '#1c2018';
            ctx.fillRect(6, 6, 2, 2);
            ctx.fillRect(20, 18, 3, 2);
        }
    },
    
    // Каменная плитка - вариант 5 (изношенная)
    stone4: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#282420';
            ctx.fillRect(0, 0, size, size);
            
            // Швы
            ctx.fillStyle = '#121010';
            ctx.fillRect(0, size - 2, size, 2);
            ctx.fillRect(size - 2, 0, 2, size);
            
            // Текстура
            ctx.fillStyle = '#302c26';
            ctx.fillRect(3, 3, size - 7, size - 7);
            
            // Выбоина
            ctx.fillStyle = '#1e1a16';
            ctx.fillRect(12, 10, 6, 5);
            ctx.fillStyle = '#262220';
            ctx.fillRect(13, 11, 4, 3);
            
            // Трещины
            ctx.fillStyle = '#181614';
            ctx.fillRect(8, 18, 1, 4);
            ctx.fillRect(20, 6, 1, 3);
        }
    },
    
    // Брусчатка - вариант 1
    cobble1: {
        draw: (ctx, size) => {
            // Фон
            ctx.fillStyle = '#1e1a16';
            ctx.fillRect(0, 0, size, size);
            
            // Камни брусчатки (разного размера)
            ctx.fillStyle = '#2a2620';
            ctx.fillRect(2, 2, 12, 10);
            ctx.fillRect(16, 2, 12, 8);
            ctx.fillRect(2, 14, 10, 12);
            ctx.fillRect(14, 12, 14, 10);
            ctx.fillRect(2, 28, 14, 4);
            ctx.fillRect(18, 24, 10, 8);
            
            // Блики на камнях
            ctx.fillStyle = '#343028';
            ctx.fillRect(3, 3, 10, 2);
            ctx.fillRect(17, 3, 10, 1);
            ctx.fillRect(3, 15, 8, 2);
            ctx.fillRect(15, 13, 12, 1);
        }
    },
    
    // Брусчатка - вариант 2
    cobble2: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#1c1814';
            ctx.fillRect(0, 0, size, size);
            
            ctx.fillStyle = '#282420';
            ctx.fillRect(1, 1, 14, 12);
            ctx.fillRect(17, 1, 13, 10);
            ctx.fillRect(1, 15, 12, 10);
            ctx.fillRect(15, 13, 15, 12);
            ctx.fillRect(1, 27, 10, 5);
            ctx.fillRect(13, 27, 17, 5);
            
            ctx.fillStyle = '#322e28';
            ctx.fillRect(2, 2, 12, 2);
            ctx.fillRect(18, 2, 11, 1);
        }
    },
    
    // Брусчатка - вариант 3 (старая)
    cobble3: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#201c18';
            ctx.fillRect(0, 0, size, size);
            
            ctx.fillStyle = '#2c2824';
            ctx.fillRect(2, 2, 10, 8);
            ctx.fillRect(14, 1, 16, 9);
            ctx.fillRect(1, 12, 13, 9);
            ctx.fillRect(16, 12, 14, 10);
            ctx.fillRect(2, 23, 8, 9);
            ctx.fillRect(12, 24, 18, 8);
            
            // Мох
            ctx.fillStyle = '#1e2418';
            ctx.fillRect(4, 4, 2, 2);
            ctx.fillRect(18, 14, 3, 2);
        }
    },

    // Земля/грязь
    dirt1: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#1a1612';
            ctx.fillRect(0, 0, size, size);
            
            // Текстура земли
            ctx.fillStyle = '#221e18';
            ctx.fillRect(4, 6, 5, 3);
            ctx.fillRect(14, 4, 6, 4);
            ctx.fillRect(8, 16, 7, 4);
            ctx.fillRect(20, 20, 5, 3);
            ctx.fillRect(2, 24, 4, 3);
            
            // Камешки
            ctx.fillStyle = '#2a2620';
            ctx.fillRect(10, 8, 2, 2);
            ctx.fillRect(22, 12, 2, 1);
            ctx.fillRect(6, 22, 1, 2);
        }
    },
    
    dirt2: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#181410';
            ctx.fillRect(0, 0, size, size);
            
            ctx.fillStyle = '#201c16';
            ctx.fillRect(2, 4, 6, 4);
            ctx.fillRect(12, 2, 8, 5);
            ctx.fillRect(6, 14, 5, 3);
            ctx.fillRect(18, 18, 6, 4);
            
            ctx.fillStyle = '#282420';
            ctx.fillRect(8, 6, 2, 1);
            ctx.fillRect(24, 10, 1, 2);
        }
    },

    // Травянистые плитки (для внешних областей)
    grass1: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#141a12';
            ctx.fillRect(0, 0, size, size);
            
            // Травинки
            ctx.fillStyle = '#1c2418';
            for (let i = 0; i < 8; i++) {
                const x = (i * 4 + 2) % size;
                const y = (i * 5 + 3) % size;
                ctx.fillRect(x, y, 1, 3);
            }
            
            ctx.fillStyle = '#222c1e';
            ctx.fillRect(8, 10, 2, 4);
            ctx.fillRect(20, 6, 2, 3);
            ctx.fillRect(14, 22, 1, 4);
        }
    },
    
    grass2: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#121810';
            ctx.fillRect(0, 0, size, size);
            
            ctx.fillStyle = '#1a2216';
            for (let i = 0; i < 6; i++) {
                const x = (i * 5 + 1) % size;
                const y = (i * 4 + 5) % size;
                ctx.fillRect(x, y, 1, 2);
            }
        }
    },
    
    grass3: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#101610';
            ctx.fillRect(0, 0, size, size);
            
            ctx.fillStyle = '#182014';
            ctx.fillRect(6, 8, 3, 2);
            ctx.fillRect(18, 14, 2, 3);
            ctx.fillRect(10, 24, 4, 2);
        }
    },
    
    // Песок
    sand1: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#2a2418';
            ctx.fillRect(0, 0, size, size);
            
            ctx.fillStyle = '#322c1e';
            ctx.fillRect(4, 6, 4, 2);
            ctx.fillRect(16, 10, 5, 3);
            ctx.fillRect(8, 20, 6, 2);
            
            ctx.fillStyle = '#242014';
            ctx.fillRect(12, 4, 3, 2);
            ctx.fillRect(22, 22, 4, 3);
        }
    },

    // ========== WATER TILES (вода - тёмная, подземная) ==========
    water1: {
        draw: (ctx, size, frame = 0) => {
            ctx.fillStyle = '#0a1418';
            ctx.fillRect(0, 0, size, size);
            const off = (frame * 2) % 16;
            ctx.fillStyle = '#101c22';
            ctx.fillRect(off, 6, 12, 3);
            ctx.fillRect((off + 16) % size, 16, 10, 3);
            ctx.fillRect((off + 8) % size, 26, 14, 3);
            ctx.fillStyle = '#182428';
            ctx.fillRect((off + 4) % size, 8, 4, 1);
            ctx.fillRect((off + 20) % size, 18, 4, 1);
        }
    },
    water2: {
        draw: (ctx, size, frame = 0) => {
            ctx.fillStyle = '#1a3848';
            ctx.fillRect(0, 0, size, size);
            const off = ((frame + 4) * 2) % 16;
            ctx.fillStyle = '#2a4858';
            ctx.fillRect((off + 6) % size, 4, 14, 4);
            ctx.fillRect(off, 14, 10, 3);
            ctx.fillRect((off + 12) % size, 24, 12, 4);
            ctx.fillStyle = '#3a5868';
            ctx.fillRect((off + 8) % size, 6, 6, 1);
        }
    },
    // Край воды (для переходов)
    waterEdge: {
        draw: (ctx, size) => {
            // Грязь снизу
            ctx.fillStyle = '#4a3a2a';
            ctx.fillRect(0, 16, size, 16);
            // Вода сверху
            ctx.fillStyle = '#1a3a4a';
            ctx.fillRect(0, 0, size, 18);
            // Пена/край
            ctx.fillStyle = '#6a8a9a';
            ctx.fillRect(0, 14, size, 2);
            ctx.fillRect(4, 16, 4, 2);
            ctx.fillRect(14, 15, 6, 2);
            ctx.fillRect(24, 16, 6, 2);
        }
    },

    // ========== STONE/ROCK TILES (камень/скалы) ==========
    stone1: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#3a3632';
            ctx.fillRect(0, 0, size, size);
            ctx.fillStyle = '#4a4642';
            ctx.fillRect(2, 2, 14, 14); ctx.fillRect(18, 18, 12, 12);
            ctx.fillStyle = '#2a2622';
            ctx.fillRect(16, 2, 14, 14); ctx.fillRect(2, 18, 14, 12);
            // Трещины
            ctx.fillStyle = '#1a1612';
            ctx.fillRect(8, 4, 1, 10); ctx.fillRect(22, 20, 1, 8);
        }
    },
    stone2: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#444038';
            ctx.fillRect(0, 0, size, size);
            ctx.fillStyle = '#3a3630';
            ctx.fillRect(4, 4, 10, 10); ctx.fillRect(20, 6, 10, 12);
            ctx.fillRect(6, 18, 14, 10);
            ctx.fillStyle = '#545048';
            ctx.fillRect(8, 8, 4, 4); ctx.fillRect(24, 24, 4, 4);
        }
    },

    // ========== SAND TILES (песок) ==========
    sand1: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#8a7a5a';
            ctx.fillRect(0, 0, size, size);
            ctx.fillStyle = '#9a8a68';
            ctx.fillRect(4, 4, 12, 10); ctx.fillRect(18, 16, 12, 10);
            ctx.fillStyle = '#7a6a4a';
            ctx.fillRect(10, 18, 8, 8);
            // Рябь на песке
            ctx.fillStyle = '#6a5a3a';
            ctx.fillRect(2, 8, 8, 1); ctx.fillRect(14, 22, 10, 1);
        }
    },

    // ========== DECALS (декали поверх тайлов) ==========
    decalBones: {
        draw: (ctx, size) => {
            // Кости на земле
            ctx.fillStyle = '#c8c0a8';
            ctx.fillRect(8, 14, 16, 3);
            ctx.fillRect(10, 11, 3, 8);
            ctx.fillRect(19, 11, 3, 8);
            // Череп
            ctx.fillStyle = '#d0c8b0';
            ctx.fillRect(4, 18, 6, 6);
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(5, 20, 2, 2); ctx.fillRect(8, 20, 2, 2);
        }
    },
    decalBlood: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#5a1515';
            ctx.beginPath();
            ctx.ellipse(16, 18, 10, 6, 0, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#7a2020';
            ctx.beginPath();
            ctx.ellipse(14, 16, 5, 3, 0, 0, TWO_PI);
            ctx.fill();
        }
    },
    decalCrack: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#1a1612';
            // Большая трещина
            ctx.fillRect(4, 4, 2, 8);
            ctx.fillRect(6, 10, 2, 6);
            ctx.fillRect(8, 14, 2, 8);
            ctx.fillRect(10, 20, 2, 6);
            ctx.fillRect(12, 24, 2, 6);
            // Ответвления
            ctx.fillRect(6, 8, 6, 1);
            ctx.fillRect(10, 18, 8, 1);
        }
    },
    decalRunes: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#6a2a4a';
            // Руны
            ctx.fillRect(8, 8, 2, 16);
            ctx.fillRect(6, 10, 6, 2);
            ctx.fillRect(6, 18, 6, 2);
            ctx.fillRect(16, 6, 2, 12);
            ctx.fillRect(20, 10, 2, 14);
            ctx.fillRect(16, 16, 8, 2);
            // Свечение
            ctx.fillStyle = 'rgba(150,50,100,0.3)';
            ctx.beginPath();
            ctx.arc(16, 16, 10, 0, TWO_PI);
            ctx.fill();
        }
    },
    decalMushrooms: {
        draw: (ctx, size) => {
            // Грибы
            ctx.fillStyle = '#8a6a5a';
            ctx.fillRect(6, 22, 4, 6);
            ctx.fillRect(20, 20, 3, 8);
            // Шляпки
            ctx.fillStyle = '#aa4444';
            ctx.fillRect(4, 18, 8, 5);
            ctx.fillRect(18, 16, 7, 5);
            // Пятна
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(6, 19, 2, 2);
            ctx.fillRect(20, 17, 2, 2);
        }
    },
    decalFlowers: {
        draw: (ctx, size) => {
            // Цветы
            const colors = ['#dd6688', '#88aadd', '#dddd66', '#aa66aa'];
            for (let i = 0; i < 6; i++) {
                const x = 4 + (i * 5) % 24;
                const y = 8 + (i * 7) % 16;
                ctx.fillStyle = colors[i % 4];
                ctx.fillRect(x, y, 3, 3);
                ctx.fillStyle = '#ffff88';
                ctx.fillRect(x + 1, y + 1, 1, 1);
            }
            // Стебли
            ctx.fillStyle = '#4a6a40';
            for (let i = 0; i < 6; i++) {
                const x = 5 + (i * 5) % 24;
                const y = 11 + (i * 7) % 16;
                ctx.fillRect(x, y, 1, 4);
            }
        }
    },

    // ========== LARGE OBJECTS (крупные объекты 2x2 тайла) ==========
    ruinWall: {
        draw: (ctx, size) => {
            // Разрушенная стена
            ctx.fillStyle = '#4a4540';
            ctx.fillRect(4, 8, 24, 20);
            ctx.fillRect(8, 4, 16, 6);
            // Кирпичи
            ctx.fillStyle = '#5a5550';
            ctx.fillRect(6, 10, 10, 6);
            ctx.fillRect(18, 12, 8, 8);
            ctx.fillRect(10, 20, 12, 6);
            // Разрушения
            ctx.fillStyle = '#3a3530';
            ctx.fillRect(16, 6, 8, 4);
            ctx.fillRect(4, 18, 6, 6);
            // Трещины
            ctx.fillStyle = '#2a2520';
            ctx.fillRect(14, 10, 1, 12);
            ctx.fillRect(8, 16, 8, 1);
        }
    },
    altarPentagram: {
        draw: (ctx, size, frame = 0) => {
            // Каменная платформа
            ctx.fillStyle = '#3a3632';
            ctx.fillRect(2, 2, 28, 28);
            ctx.fillStyle = '#4a4642';
            ctx.fillRect(4, 4, 24, 24);
            // Пентаграмма (красная, светящаяся)
            const glow = 0.5 + Utils.fastSin(frame * 0.2) * 0.3;
            ctx.fillStyle = rgba(200, 50, 50, glow);
            // Звезда (упрощённая)
            ctx.fillRect(14, 6, 4, 20);
            ctx.fillRect(6, 12, 20, 4);
            ctx.fillRect(8, 8, 4, 4);
            ctx.fillRect(20, 8, 4, 4);
            ctx.fillRect(8, 20, 4, 4);
            ctx.fillRect(20, 20, 4, 4);
            // Круг
            ctx.strokeStyle = rgba(200, 50, 50, glow);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(16, 16, 12, 0, TWO_PI);
            ctx.stroke();
        }
    },
    pillar: {
        draw: (ctx, size) => {
            // Основание
            ctx.fillStyle = '#4a4844';
            ctx.fillRect(8, 24, 16, 6);
            // Колонна
            ctx.fillStyle = '#5a5854';
            ctx.fillRect(10, 6, 12, 20);
            // Капитель
            ctx.fillStyle = '#6a6864';
            ctx.fillRect(8, 4, 16, 4);
            // Тень/объём
            ctx.fillStyle = '#3a3834';
            ctx.fillRect(10, 6, 3, 20);
            // Трещины
            ctx.fillStyle = '#2a2824';
            ctx.fillRect(14, 10, 1, 8);
        }
    },
    bridge: {
        draw: (ctx, size) => {
            // Вода под мостом
            ctx.fillStyle = '#1a3a4a';
            ctx.fillRect(0, 0, size, size);
            // Деревянные доски
            ctx.fillStyle = '#5a4a3a';
            ctx.fillRect(2, 4, 28, 24);
            // Доски
            ctx.fillStyle = '#6a5a4a';
            ctx.fillRect(4, 4, 6, 24);
            ctx.fillRect(12, 4, 6, 24);
            ctx.fillRect(20, 4, 8, 24);
            // Щели
            ctx.fillStyle = '#1a3a4a';
            ctx.fillRect(10, 4, 2, 24);
            ctx.fillRect(18, 4, 2, 24);
            // Гвозди
            ctx.fillStyle = '#3a3a3a';
            ctx.fillRect(6, 8, 2, 2);
            ctx.fillRect(14, 16, 2, 2);
            ctx.fillRect(22, 12, 2, 2);
        }
    },

    // ========== LEGACY TILES (для совместимости) ==========
    grass: {
        draw: (ctx, size) => MAP_TILES.grass1.draw(ctx, size)
    },
    dirt: {
        draw: (ctx, size) => MAP_TILES.dirt1.draw(ctx, size)
    },
    stone: {
        draw: (ctx, size) => MAP_TILES.stone1.draw(ctx, size)
    },
    darkStone: {
        draw: (ctx, size) => MAP_TILES.stone2.draw(ctx, size)
    },
    water: {
        draw: (ctx, size, frame) => MAP_TILES.water1.draw(ctx, size, frame)
    },
    
    // Для совместимости со старым кодом
    cryptFloorA: {
        draw: (ctx, size) => MAP_TILES.cobble1.draw(ctx, size)
    },
    cryptFloorB: {
        draw: (ctx, size) => MAP_TILES.cobble2.draw(ctx, size)
    },
    cryptFloorC: {
        draw: (ctx, size) => MAP_TILES.cobble3.draw(ctx, size)
    },
    cryptFloorD: {
        draw: (ctx, size) => MAP_TILES.stone1.draw(ctx, size)
    },
    cryptDecalBones: {
        draw: (ctx, size) => {
            MAP_TILES.dirt1.draw(ctx, size);
            MAP_TILES.decalBones.draw(ctx, size);
            ctx.fillRect(8, 17, 2, 4);
            ctx.fillRect(22, 17, 2, 4);

            // Череп
            ctx.fillRect(6, 10, 7, 6);
            ctx.fillStyle = '#1a1a15';
            ctx.fillRect(7, 12, 2, 2);
            ctx.fillRect(10, 12, 2, 2);
            ctx.fillStyle = '#b8b098';
            ctx.fillRect(8, 15, 3, 1);
        }
    },

    /**
     * Декаль: кровь (редко)
     */
    cryptDecalBlood: {
        draw: (ctx, size) => {
            MAP_TILES.cryptFloorB.draw(ctx, size);

            // Пятно крови
            ctx.fillStyle = '#3a0f10';
            ctx.fillRect(8, 18, 14, 8);
            ctx.fillRect(12, 14, 10, 6);
            ctx.fillStyle = '#5a1012';
            ctx.fillRect(10, 19, 8, 5);
            ctx.fillRect(18, 20, 3, 3);

            // Потёки
            ctx.fillStyle = '#2a0a0b';
            ctx.fillRect(22, 24, 2, 6);
            ctx.fillRect(20, 25, 1, 4);
        }
    },

    /**
     * Декаль: руны (редко) — даёт визуальный "интерес" в темноте.
     */
    cryptDecalRunes: {
        draw: (ctx, size) => {
            MAP_TILES.cryptFloorC.draw(ctx, size);

            // Каменный круг
            ctx.fillStyle = '#1b1714';
            ctx.beginPath();
            ctx.arc(16, 16, 12, 0, TWO_PI);
            ctx.fill();

            // Светящиеся руны
            ctx.fillStyle = '#aa66ff';
            ctx.fillRect(15, 8, 2, 4);
            ctx.fillRect(10, 14, 4, 2);
            ctx.fillRect(20, 14, 4, 2);
            ctx.fillRect(15, 20, 2, 4);
            ctx.fillRect(14, 14, 4, 4);

            // Слабое свечение
            ctx.fillStyle = 'rgba(170,100,255,0.18)';
            ctx.beginPath();
            ctx.arc(16, 16, 14, 0, TWO_PI);
            ctx.fill();
        }
    },

    /**
     * Лужа/сырость (может быть анимированной по frame)
     */
    cryptPuddle: {
        draw: (ctx, size, frame = 0) => {
            MAP_TILES.cryptFloorD.draw(ctx, size);

            // Тёмная вода
            ctx.fillStyle = '#0b141c';
            ctx.fillRect(6, 18, 20, 10);
            ctx.fillRect(10, 16, 12, 6);

            // Рябь (кадры 0..3)
            const f = frame % 4;
            ctx.fillStyle = 'rgba(80,140,180,0.18)';
            if (f === 0) {
                ctx.fillRect(10, 20, 8, 1);
                ctx.fillRect(14, 24, 10, 1);
            } else if (f === 1) {
                ctx.fillRect(12, 19, 10, 1);
                ctx.fillRect(8, 25, 8, 1);
            } else if (f === 2) {
                ctx.fillRect(11, 22, 12, 1);
                ctx.fillRect(16, 26, 6, 1);
            } else {
                ctx.fillRect(9, 21, 9, 1);
                ctx.fillRect(18, 23, 7, 1);
            }

            // Блик
            ctx.fillStyle = 'rgba(160,210,230,0.10)';
            ctx.fillRect(12, 18, 6, 2);
        }
    },

    /**
     * Оставляем воду как отдельный тайл (на будущее), но карта теперь использует cryptPuddle.
     */
    water: {
        draw: (ctx, size, frame = 0) => {
            ctx.fillStyle = '#0a1520';
            ctx.fillRect(0, 0, size, size);

            // Ripples
            ctx.fillStyle = '#152530';
            const offset = (frame * 2) % size;
            ctx.fillRect(offset, 8, 10, 2);
            ctx.fillRect((offset + 14) % size, 18, 8, 2);
            ctx.fillRect((offset + 8) % size, 26, 12, 2);
        }
    }
};

// ===== INTERACTIVE OBJECTS - DESTRUCTIBLES, ALTARS, GRAVESTONES =====
const INTERACTIVE_SPRITES = {
    // ========== BARREL (бочка) ==========
    barrel: {
        draw: (ctx, size, hp = 1) => {
            // Тень
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(8, 26, 16, 4);
            
            // Обод снизу
            ctx.fillStyle = '#2a1810';
            ctx.fillRect(7, 22, 18, 4);
            
            // Основа бочки
            ctx.fillStyle = '#5a3820';
            ctx.fillRect(8, 6, 16, 18);
            
            // Обод сверху
            ctx.fillStyle = '#2a1810';
            ctx.fillRect(7, 4, 18, 4);
            
            // Обод посередине
            ctx.fillStyle = '#3a2815';
            ctx.fillRect(7, 12, 18, 3);
            
            // Доски (вертикальные линии)
            ctx.fillStyle = '#4a2818';
            ctx.fillRect(11, 6, 1, 18);
            ctx.fillRect(16, 6, 1, 18);
            ctx.fillRect(21, 6, 1, 18);
            
            // Блик
            ctx.fillStyle = '#6a4830';
            ctx.fillRect(9, 7, 2, 4);
            
            // Повреждения если hp < 1
            if (hp < 0.5) {
                ctx.fillStyle = '#1a0808';
                ctx.fillRect(14, 10, 3, 5);
                ctx.fillRect(18, 15, 2, 4);
            }
        }
    },
    
    // ========== CRATE (ящик) ==========
    crate: {
        draw: (ctx, size, hp = 1) => {
            // Тень
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(6, 26, 20, 4);
            
            // Основа
            ctx.fillStyle = '#4a3018';
            ctx.fillRect(6, 6, 20, 20);
            
            // Рамка
            ctx.fillStyle = '#2a1808';
            ctx.fillRect(6, 6, 20, 2);
            ctx.fillRect(6, 24, 20, 2);
            ctx.fillRect(6, 6, 2, 20);
            ctx.fillRect(24, 6, 2, 20);
            
            // Крест на ящике
            ctx.fillStyle = '#3a2010';
            ctx.fillRect(14, 8, 4, 16);
            ctx.fillRect(8, 14, 16, 4);
            
            // Блик
            ctx.fillStyle = '#5a4028';
            ctx.fillRect(8, 8, 4, 2);
            
            // Повреждения
            if (hp < 0.5) {
                ctx.fillStyle = '#1a0808';
                ctx.fillRect(18, 10, 4, 3);
            }
        }
    },
    
    // ========== VASE (ваза) ==========
    vase: {
        draw: (ctx, size, hp = 1) => {
            // Тень
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(10, 27, 12, 3);
            
            // Основание
            ctx.fillStyle = '#3a2a20';
            ctx.fillRect(11, 24, 10, 4);
            
            // Тело вазы
            ctx.fillStyle = '#6a4a38';
            ctx.fillRect(9, 14, 14, 10);
            
            // Верхняя часть (сужение)
            ctx.fillStyle = '#5a3a28';
            ctx.fillRect(11, 8, 10, 6);
            
            // Горлышко
            ctx.fillStyle = '#4a2a18';
            ctx.fillRect(12, 4, 8, 4);
            
            // Узор
            ctx.fillStyle = '#8a6a50';
            ctx.fillRect(10, 16, 12, 2);
            ctx.fillRect(10, 20, 12, 2);
            
            // Блик
            ctx.fillStyle = '#9a7a60';
            ctx.fillRect(10, 10, 2, 8);
            
            // Трещина
            if (hp < 0.5) {
                ctx.fillStyle = '#2a1a10';
                ctx.fillRect(16, 12, 1, 8);
            }
        }
    },
    
    // ========== ALTAR - SACRIFICE (жертвенный алтарь) ==========
    altarSacrifice: {
        draw: (ctx, size, active = false) => {
            // Платформа
            ctx.fillStyle = '#2a2020';
            ctx.fillRect(4, 22, 24, 6);
            
            // Ступенька
            ctx.fillStyle = '#3a2828';
            ctx.fillRect(6, 18, 20, 4);
            
            // Алтарь
            ctx.fillStyle = '#4a3030';
            ctx.fillRect(8, 8, 16, 10);
            
            // Верх алтаря
            ctx.fillStyle = '#3a2020';
            ctx.fillRect(6, 6, 20, 4);
            
            // Чаша с кровью
            ctx.fillStyle = active ? '#aa2020' : '#602020';
            ctx.fillRect(12, 2, 8, 4);
            ctx.fillRect(10, 4, 12, 2);
            
            // Кровь (если активен)
            if (active) {
                ctx.fillStyle = '#cc3030';
                ctx.fillRect(13, 3, 6, 2);
                // Капли
                ctx.fillRect(15, 6, 2, 2);
            }
            
            // Символы на алтаре
            ctx.fillStyle = '#602020';
            ctx.fillRect(10, 10, 2, 6);
            ctx.fillRect(14, 10, 4, 2);
            ctx.fillRect(20, 10, 2, 6);
        }
    },
    
    // ========== ALTAR - LUCK (алтарь удачи) ==========
    altarLuck: {
        draw: (ctx, size, active = false) => {
            // Платформа
            ctx.fillStyle = '#202a20';
            ctx.fillRect(4, 22, 24, 6);
            
            // Ступенька
            ctx.fillStyle = '#283828';
            ctx.fillRect(6, 18, 20, 4);
            
            // Алтарь
            ctx.fillStyle = '#304830';
            ctx.fillRect(8, 8, 16, 10);
            
            // Верх
            ctx.fillStyle = '#203020';
            ctx.fillRect(6, 6, 20, 4);
            
            // Монеты
            ctx.fillStyle = active ? '#ffd700' : '#8a7020';
            ctx.fillRect(10, 2, 4, 4);
            ctx.fillRect(14, 3, 4, 3);
            ctx.fillRect(18, 2, 4, 4);
            
            // Блеск
            if (active) {
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(11, 3, 1, 1);
                ctx.fillRect(19, 3, 1, 1);
            }
            
            // Символ клевера
            ctx.fillStyle = '#40a040';
            ctx.fillRect(14, 10, 4, 4);
            ctx.fillRect(12, 12, 2, 2);
            ctx.fillRect(18, 12, 2, 2);
            ctx.fillRect(15, 14, 2, 4);
        }
    },
    
    // ========== ALTAR - DARK (тёмный алтарь) ==========
    altarDark: {
        draw: (ctx, size, active = false) => {
            // Платформа
            ctx.fillStyle = '#18101a';
            ctx.fillRect(4, 22, 24, 6);
            
            // Алтарь
            ctx.fillStyle = '#281828';
            ctx.fillRect(6, 8, 20, 14);
            
            // Верх с рогами
            ctx.fillStyle = '#201020';
            ctx.fillRect(6, 4, 20, 6);
            ctx.fillRect(4, 2, 4, 6);
            ctx.fillRect(24, 2, 4, 6);
            
            // Глаз в центре
            ctx.fillStyle = active ? '#ff00ff' : '#602060';
            ctx.fillRect(13, 10, 6, 6);
            
            // Зрачок
            ctx.fillStyle = active ? '#000000' : '#301030';
            ctx.fillRect(15, 12, 2, 2);
            
            // Свечение
            if (active) {
                ctx.fillStyle = 'rgba(255, 0, 255, 0.3)';
                ctx.fillRect(8, 6, 16, 14);
            }
            
            // Руны
            ctx.fillStyle = '#8040a0';
            ctx.fillRect(8, 18, 2, 2);
            ctx.fillRect(14, 18, 4, 2);
            ctx.fillRect(22, 18, 2, 2);
        }
    },
    
    // ========== GRAVESTONE (надгробие) ==========
    gravestone: {
        draw: (ctx, size, destroyed = false) => {
            if (destroyed) {
                // Разрушенное надгробие
                ctx.fillStyle = '#3a3530';
                ctx.fillRect(6, 20, 8, 8);
                ctx.fillRect(18, 22, 6, 6);
                ctx.fillRect(10, 24, 4, 4);
                return;
            }
            
            // Тень
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(6, 26, 20, 4);
            
            // Основание
            ctx.fillStyle = '#2a2520';
            ctx.fillRect(6, 22, 20, 6);
            
            // Камень
            ctx.fillStyle = '#4a4540';
            ctx.fillRect(8, 6, 16, 16);
            
            // Верх (закруглённый)
            ctx.fillStyle = '#4a4540';
            ctx.fillRect(10, 2, 12, 6);
            ctx.fillRect(12, 0, 8, 4);
            
            // Текстура камня
            ctx.fillStyle = '#5a5550';
            ctx.fillRect(10, 4, 2, 2);
            ctx.fillRect(20, 8, 2, 2);
            
            // RIP текст
            ctx.fillStyle = '#2a2520';
            ctx.fillRect(11, 10, 2, 4);
            ctx.fillRect(14, 10, 1, 4);
            ctx.fillRect(14, 10, 3, 1);
            ctx.fillRect(14, 12, 2, 1);
            ctx.fillRect(18, 10, 2, 4);
            
            // Крест сверху
            ctx.fillStyle = '#3a3530';
            ctx.fillRect(15, 2, 2, 4);
            ctx.fillRect(13, 3, 6, 2);
            
            // Трещина
            ctx.fillStyle = '#2a2520';
            ctx.fillRect(12, 16, 1, 4);
        }
    },
    
    // ========== GRAVESTONE CROSS (надгробие-крест) ==========
    gravestoneCross: {
        draw: (ctx, size, destroyed = false) => {
            if (destroyed) {
                ctx.fillStyle = '#3a3530';
                ctx.fillRect(8, 22, 6, 6);
                ctx.fillRect(16, 24, 8, 4);
                return;
            }
            
            // Тень
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.fillRect(8, 26, 16, 4);
            
            // Основание
            ctx.fillStyle = '#2a2520';
            ctx.fillRect(8, 24, 16, 4);
            
            // Вертикальная часть креста
            ctx.fillStyle = '#4a4540';
            ctx.fillRect(13, 4, 6, 22);
            
            // Горизонтальная часть
            ctx.fillStyle = '#4a4540';
            ctx.fillRect(6, 8, 20, 5);
            
            // Блик
            ctx.fillStyle = '#5a5550';
            ctx.fillRect(14, 5, 2, 18);
            ctx.fillRect(7, 9, 18, 2);
        }
    },
    
    // ========== GIANT BLUE VENUS - Carnivorous Flower Monster ==========
    giantBlueVenus: {
        draw: (ctx, w, h, frame = 0) => {
            const sway = Utils.fastSin(frame * 0.2) * 3;
            const mouthOpen = Math.abs(Utils.fastSin(frame * 0.3)) * 8;
            
            // === СТЕБЕЛЬ ===
            ctx.fillStyle = '#1a4020';
            ctx.fillRect(28, 40, 8, 24);
            ctx.fillStyle = '#2a5530';
            ctx.fillRect(30, 42, 4, 20);
            
            // === ЛИСТЬЯ ===
            ctx.fillStyle = '#1a5020';
            // Левый лист
            ctx.beginPath();
            ctx.moveTo(28, 50);
            ctx.lineTo(8, 55);
            ctx.lineTo(12, 48);
            ctx.lineTo(28, 45);
            ctx.fill();
            // Правый лист
            ctx.beginPath();
            ctx.moveTo(36, 50);
            ctx.lineTo(56, 55);
            ctx.lineTo(52, 48);
            ctx.lineTo(36, 45);
            ctx.fill();
            ctx.fillStyle = '#2a6030';
            ctx.fillRect(10, 50, 16, 3);
            ctx.fillRect(38, 50, 16, 3);
            
            // === ГОЛОВА ЦВЕТКА (пасть) ===
            // Нижняя челюсть
            ctx.fillStyle = '#3060a0';
            ctx.beginPath();
            ctx.ellipse(32 + sway, 30, 24, 18, 0, 0, Math.PI);
            ctx.fill();
            ctx.fillStyle = '#4080c0';
            ctx.beginPath();
            ctx.ellipse(32 + sway, 32, 20, 14, 0, 0, Math.PI);
            ctx.fill();
            
            // Верхняя челюсть
            ctx.fillStyle = '#3060a0';
            ctx.beginPath();
            ctx.ellipse(32 + sway, 30 - mouthOpen, 24, 18, 0, Math.PI, 0);
            ctx.fill();
            ctx.fillStyle = '#4080c0';
            ctx.beginPath();
            ctx.ellipse(32 + sway, 28 - mouthOpen, 20, 14, 0, Math.PI, 0);
            ctx.fill();
            
            // === ЗУБЫ ===
            ctx.fillStyle = '#ffffff';
            // Верхние зубы
            for (let i = 0; i < 6; i++) {
                const tx = 14 + i * 7 + sway;
                ctx.fillRect(tx, 18 - mouthOpen, 4, 8);
            }
            // Нижние зубы
            for (let i = 0; i < 6; i++) {
                const tx = 14 + i * 7 + sway;
                ctx.fillRect(tx, 30, 4, 8);
            }
            
            // === ВНУТРЕННОСТЬ ПАСТИ ===
            ctx.fillStyle = '#800040';
            ctx.beginPath();
            ctx.ellipse(32 + sway, 28, 14, 8 + mouthOpen/2, 0, 0, TWO_PI);
            ctx.fill();
            
            // === ГЛАЗА (на стебельках) ===
            // Левый глаз
            ctx.fillStyle = '#1a4020';
            ctx.fillRect(18 + sway, 4, 4, 14);
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(20 + sway, 4, 6, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(20 + sway, 4, 3, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#ff0000';
            ctx.beginPath();
            ctx.arc(20 + sway, 4, 1, 0, TWO_PI);
            ctx.fill();
            
            // Правый глаз
            ctx.fillStyle = '#1a4020';
            ctx.fillRect(42 + sway, 4, 4, 14);
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(44 + sway, 4, 6, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(44 + sway, 4, 3, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#ff0000';
            ctx.beginPath();
            ctx.arc(44 + sway, 4, 1, 0, TWO_PI);
            ctx.fill();
            
            // === СЛИЗЬ ===
            ctx.fillStyle = '#40ff80';
            ctx.globalAlpha = 0.6;
            ctx.fillRect(26 + sway, 36, 4, 8);
            ctx.fillRect(34 + sway, 38, 3, 10);
            ctx.globalAlpha = 1;
        }
    },
    
    // ========== STALKER - The All-Seeing Eye ==========
    stalker: {
        draw: (ctx, w, h, frame = 0) => {
            const pulse = 1 + Utils.fastSin(frame * 0.3) * 0.1;
            const blink = (frame | 0) % 60 < 3 ? 0 : 1;
            const tentacleWave = frame * 0.2;
            
            // === ТЁМНАЯ АУРА ===
            ctx.fillStyle = 'rgba(80,0,80,0.3)';
            ctx.beginPath();
            ctx.arc(32, 32, 30 * pulse, 0, TWO_PI);
            ctx.fill();
            
            // === ЩУПАЛЬЦА ===
            ctx.fillStyle = '#4a2050';
            for (let i = 0; i < 8; i++) {
                const angle = (i / 8) * TWO_PI + tentacleWave;
                const len = 20 + Utils.fastSin(frame * 0.4 + i) * 5;
                ctx.save();
                ctx.translate(32, 32);
                ctx.rotate(angle);
                ctx.fillRect(-3, 16, 6, len);
                ctx.fillStyle = '#6a3070';
                ctx.fillRect(-2, 18, 4, len - 4);
                ctx.fillStyle = '#4a2050';
                ctx.restore();
            }
            
            // === ГЛАЗНОЕ ЯБЛОКО ===
            ctx.fillStyle = '#e0d0d0';
            ctx.beginPath();
            ctx.arc(32, 32, 20 * pulse, 0, TWO_PI);
            ctx.fill();
            
            // Кровеносные сосуды
            ctx.strokeStyle = '#cc4040';
            ctx.lineWidth = 1;
            for (let i = 0; i < 6; i++) {
                const angle = i * Math.PI / 3;
                ctx.beginPath();
                ctx.moveTo(32 + Utils.fastCos(angle) * 8, 32 + Utils.fastSin(angle) * 8);
                ctx.lineTo(32 + Utils.fastCos(angle) * 18, 32 + Utils.fastSin(angle) * 18);
                ctx.stroke();
            }
            
            // === РАДУЖКА ===
            ctx.fillStyle = '#800080';
            ctx.beginPath();
            ctx.arc(32, 32, 12 * pulse, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#aa40aa';
            ctx.beginPath();
            ctx.arc(32, 32, 10 * pulse, 0, TWO_PI);
            ctx.fill();
            
            // === ЗРАЧОК ===
            if (blink) {
                ctx.fillStyle = '#000000';
                ctx.beginPath();
                ctx.ellipse(32, 32, 4 * pulse, 8 * pulse, 0, 0, TWO_PI);
                ctx.fill();
                // Блик
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(28, 28, 3, 0, TWO_PI);
                ctx.fill();
            }
            
            // === ВЕКО (при моргании) ===
            if (!blink) {
                ctx.fillStyle = '#6a3060';
                ctx.beginPath();
                ctx.arc(32, 32, 20, 0, TWO_PI);
                ctx.fill();
            }
        }
    },
    
    // ========== GIANT CRAB - Crustacean Titan ==========
    giantCrab: {
        draw: (ctx, w, h, frame = 0) => {
            const walk = Utils.fastSin(frame * 0.3) * 2;
            const clawSnap = Math.abs(Utils.fastSin(frame * 0.4)) * 10;
            
            // === НОГИ (4 пары) ===
            ctx.fillStyle = '#b04020';
            // Левые ноги
            for (let i = 0; i < 4; i++) {
                const legY = 32 + i * 6;
                const legWave = Utils.fastSin(frame * 0.3 + i) * 3;
                ctx.fillRect(4 + legWave, legY, 12, 4);
                ctx.fillRect(2 + legWave, legY + 2, 4, 8);
            }
            // Правые ноги
            for (let i = 0; i < 4; i++) {
                const legY = 32 + i * 6;
                const legWave = Utils.fastSin(frame * 0.3 + i + Math.PI) * 3;
                ctx.fillRect(48 - legWave, legY, 12, 4);
                ctx.fillRect(58 - legWave, legY + 2, 4, 8);
            }
            
            // === ПАНЦИРЬ ===
            ctx.fillStyle = '#c05030';
            ctx.beginPath();
            ctx.ellipse(32, 40 + walk, 24, 18, 0, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#d06040';
            ctx.beginPath();
            ctx.ellipse(32, 38 + walk, 20, 14, 0, 0, Math.PI);
            ctx.fill();
            // Узор панциря
            ctx.fillStyle = '#a04020';
            ctx.fillRect(24, 34 + walk, 4, 8);
            ctx.fillRect(36, 34 + walk, 4, 8);
            ctx.fillRect(30, 32 + walk, 4, 12);
            
            // === ГЛАЗА НА СТЕБЕЛЬКАХ ===
            ctx.fillStyle = '#c05030';
            ctx.fillRect(22, 20 + walk, 4, 12);
            ctx.fillRect(38, 20 + walk, 4, 12);
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(24, 18 + walk, 5, 0, TWO_PI);
            ctx.arc(40, 18 + walk, 5, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(24, 18 + walk, 3, 0, TWO_PI);
            ctx.arc(40, 18 + walk, 3, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#000000';
            ctx.beginPath();
            ctx.arc(24, 18 + walk, 1, 0, TWO_PI);
            ctx.arc(40, 18 + walk, 1, 0, TWO_PI);
            ctx.fill();
            
            // === ЛЕВАЯ КЛЕШНЯ ===
            ctx.fillStyle = '#c05030';
            ctx.fillRect(0, 24 + walk, 14, 10);
            ctx.fillStyle = '#d06040';
            // Верхняя часть клешни
            ctx.save();
            ctx.translate(7, 24 + walk);
            ctx.rotate(-clawSnap * Math.PI / 180);
            ctx.fillRect(-10, -6, 14, 6);
            ctx.restore();
            // Нижняя часть клешни
            ctx.save();
            ctx.translate(7, 34 + walk);
            ctx.rotate(clawSnap * Math.PI / 180);
            ctx.fillRect(-10, 0, 14, 6);
            ctx.restore();
            
            // === ПРАВАЯ КЛЕШНЯ ===
            ctx.fillStyle = '#c05030';
            ctx.fillRect(50, 24 + walk, 14, 10);
            ctx.fillStyle = '#d06040';
            // Верхняя часть клешни
            ctx.save();
            ctx.translate(57, 24 + walk);
            ctx.rotate(clawSnap * Math.PI / 180);
            ctx.fillRect(-4, -6, 14, 6);
            ctx.restore();
            // Нижняя часть клешни
            ctx.save();
            ctx.translate(57, 34 + walk);
            ctx.rotate(-clawSnap * Math.PI / 180);
            ctx.fillRect(-4, 0, 14, 6);
            ctx.restore();
            
            // === РОТ ===
            ctx.fillStyle = '#600000';
            ctx.fillRect(28, 44 + walk, 8, 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(29, 44 + walk, 2, 2);
            ctx.fillRect(33, 44 + walk, 2, 2);
            
            // === ПУЗЫРЬКИ ===
            ctx.fillStyle = 'rgba(255,255,255,0.5)';
            ctx.beginPath();
            ctx.arc(26 + Utils.fastSin(frame * 0.5) * 2, 48 + walk, 2, 0, TWO_PI);
            ctx.arc(38 + Utils.fastSin(frame * 0.5 + 1) * 2, 50 + walk, 3, 0, TWO_PI);
            ctx.fill();
        }
    }
};

// ===== DECORATIONS - 16-BIT RETRO STYLE =====
const DECORATIONS = {
    // ========== TREE (живое дерево) ==========
    tree: {
        draw: (ctx, w, h) => {
            // Outline
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(11, 14, 10, 18);
            ctx.fillRect(5, 4, 22, 14);
            
            // Ствол
            ctx.fillStyle = '#4a3020';
            ctx.fillRect(12, 15, 8, 16);
            ctx.fillStyle = '#5a4030';
            ctx.fillRect(13, 16, 6, 14);
            ctx.fillStyle = '#3a2818';
            ctx.fillRect(12, 20, 2, 10);
            
            // Крона
            ctx.fillStyle = '#2a5020';
            ctx.fillRect(6, 5, 20, 12);
            ctx.fillRect(8, 3, 16, 4);
            ctx.fillStyle = '#3a6830';
            ctx.fillRect(8, 6, 16, 9);
            ctx.fillRect(10, 4, 12, 4);
            ctx.fillStyle = '#4a7840';
            ctx.fillRect(10, 7, 12, 6);
            // Highlight
            ctx.fillStyle = '#5a8850';
            ctx.fillRect(11, 8, 4, 4);
        }
    },
    
    // ========== DEAD TREE ==========
    deadTree: {
        draw: (ctx, w, h) => {
            // Outline
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(12, 8, 8, 24);
            ctx.fillRect(2, 4, 28, 8);
            
            // Ствол
            ctx.fillStyle = '#3a2818';
            ctx.fillRect(13, 9, 6, 22);
            ctx.fillStyle = '#2a1a10';
            ctx.fillRect(14, 10, 4, 20);
            
            // Ветки
            ctx.fillStyle = '#3a2818';
            ctx.fillRect(3, 5, 10, 4);
            ctx.fillRect(0, 2, 5, 5);
            ctx.fillRect(19, 6, 10, 4);
            ctx.fillRect(26, 3, 5, 5);
            ctx.fillRect(5, 12, 8, 3);
            ctx.fillRect(19, 14, 8, 3);
            ctx.fillStyle = '#2a1a10';
            ctx.fillRect(4, 6, 8, 2);
            ctx.fillRect(20, 7, 8, 2);
        }
    },
    
    // ========== ROCK ==========
    rock: {
        draw: (ctx, w, h) => {
            // Outline
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(5, 13, 22, 18);
            
            // Камень
            ctx.fillStyle = '#484040';
            ctx.fillRect(6, 16, 20, 14);
            ctx.fillRect(8, 14, 16, 4);
            ctx.fillStyle = '#585050';
            ctx.fillRect(8, 17, 16, 10);
            ctx.fillRect(10, 15, 12, 4);
            ctx.fillStyle = '#686060';
            ctx.fillRect(10, 18, 12, 6);
            // Highlight
            ctx.fillStyle = '#787070';
            ctx.fillRect(11, 19, 6, 4);
            // Shadow
            ctx.fillStyle = '#383030';
            ctx.fillRect(6, 26, 6, 4);
            ctx.fillRect(20, 24, 5, 4);
        }
    },
    
    // ========== GRAVE ==========
    grave: {
        draw: (ctx, w, h) => {
            // Outline
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(9, 3, 14, 24);
            
            // Надгробие
            ctx.fillStyle = '#505048';
            ctx.fillRect(10, 6, 12, 18);
            ctx.fillRect(11, 4, 10, 4);
            ctx.fillStyle = '#606058';
            ctx.fillRect(11, 7, 10, 14);
            ctx.fillRect(12, 5, 8, 4);
            ctx.fillStyle = '#707068';
            ctx.fillRect(12, 8, 8, 10);
            
            // Крест
            ctx.fillStyle = '#303028';
            ctx.fillRect(15, 8, 2, 12);
            ctx.fillRect(11, 12, 10, 2);
            
            // Трещина
            ctx.fillStyle = '#404038';
            ctx.fillRect(18, 10, 1, 8);
            
            // Земля
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(5, 24, 22, 6);
            ctx.fillStyle = '#382820';
            ctx.fillRect(6, 25, 20, 4);
            ctx.fillStyle = '#483830';
            ctx.fillRect(8, 26, 16, 2);
        }
    },
    
    // ========== CANDLE ==========
    candle: {
        draw: (ctx, w, h, frame = 0) => {
            const flicker = Utils.fastSin(frame * 0.8) * 1;
            
            // Outline
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(9, 27, 14, 4);
            ctx.fillRect(13, 12, 6, 16);
            
            // Подсвечник
            ctx.fillStyle = '#5a4830';
            ctx.fillRect(10, 28, 12, 3);
            ctx.fillStyle = '#6a5840';
            ctx.fillRect(11, 28, 10, 2);
            
            // Свеча
            ctx.fillStyle = '#d0c8b0';
            ctx.fillRect(14, 14, 4, 14);
            ctx.fillStyle = '#e0d8c0';
            ctx.fillRect(14, 15, 3, 12);
            
            // Пламя
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(14, 8 + flicker, 4, 6);
            ctx.fillStyle = '#ff7700';
            ctx.fillRect(14, 9 + flicker, 3, 4);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(15, 10 + flicker, 2, 3);
            ctx.fillStyle = '#ffff88';
            ctx.fillRect(15, 11 + flicker, 1, 1);
        }
    },
    
    // ========== SKULL ==========
    skull: {
        draw: (ctx, w, h) => {
            // Outline
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(9, 13, 14, 14);
            ctx.fillRect(1, 24, 30, 6);
            
            // Череп
            ctx.fillStyle = '#d0c8b0';
            ctx.fillRect(10, 14, 12, 12);
            ctx.fillRect(12, 13, 8, 2);
            ctx.fillStyle = '#e0d8c0';
            ctx.fillRect(11, 15, 10, 9);
            
            // Глазницы
            ctx.fillStyle = '#1a1a15';
            ctx.fillRect(11, 17, 4, 4);
            ctx.fillRect(17, 17, 4, 4);
            
            // Нос
            ctx.fillRect(15, 21, 2, 2);
            
            // Зубы
            ctx.fillStyle = '#1a1a15';
            ctx.fillRect(12, 23, 8, 2);
            ctx.fillStyle = '#c0b8a0';
            ctx.fillRect(13, 23, 1, 2);
            ctx.fillRect(15, 23, 1, 2);
            ctx.fillRect(17, 23, 1, 2);
            ctx.fillRect(19, 23, 1, 2);
            
            // Кости
            ctx.fillStyle = '#c0b8a0';
            ctx.fillRect(2, 25, 12, 4);
            ctx.fillRect(18, 25, 12, 4);
            ctx.fillStyle = '#d0c8b0';
            ctx.fillRect(3, 26, 10, 2);
            ctx.fillRect(19, 26, 10, 2);
        }
    },
    
    // ========== BLOOD POOL ==========
    bloodPool: {
        draw: (ctx, w, h) => {
            // Outline
            ctx.fillStyle = '#2a0505';
            ctx.fillRect(4, 20, 24, 10);
            ctx.fillRect(8, 18, 16, 4);
            
            // Лужа
            ctx.fillStyle = '#4a0a0a';
            ctx.fillRect(6, 21, 20, 8);
            ctx.fillRect(10, 19, 12, 4);
            ctx.fillStyle = '#5a1010';
            ctx.fillRect(8, 22, 16, 5);
            ctx.fillRect(12, 20, 8, 4);
            
            // Блик
            ctx.fillStyle = '#6a1818';
            ctx.fillRect(10, 23, 6, 2);
        }
    },
    
    // ========== BONES (scattered bones) ==========
    bones: {
        draw: (ctx, w, h) => {
            ctx.fillStyle = '#d8ccc0';
            ctx.strokeStyle = '#a8988a';
            ctx.lineWidth = 1;
            
            // Бедренная кость
            ctx.beginPath();
            ctx.moveTo(6, 16);
            ctx.lineTo(26, 22);
            ctx.lineTo(26, 24);
            ctx.lineTo(6, 18);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            // Эпифизы (утолщения на концах)
            ctx.beginPath();
            ctx.arc(6, 17, 3, 0, TWO_PI);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(26, 23, 3, 0, TWO_PI);
            ctx.fill();
            
            // Маленькая кость поперёк
            ctx.fillStyle = '#c8bcb0';
            ctx.beginPath();
            ctx.moveTo(12, 12);
            ctx.lineTo(20, 26);
            ctx.lineTo(21, 25);
            ctx.lineTo(13, 11);
            ctx.closePath();
            ctx.fill();
            
            // Рёбра
            ctx.strokeStyle = '#d8ccc0';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(16, 28, 8, Math.PI * 0.2, Math.PI * 0.8);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(16, 30, 6, Math.PI * 0.2, Math.PI * 0.8);
            ctx.stroke();
        }
    },
    
    // ========== LANTERN ==========
    lantern: {
        draw: (ctx, w, h, frame = 0) => {
            const flicker = Utils.fastSin(frame * 0.6) * 1;
            
            // Outline
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(13, 0, 6, 32);
            ctx.fillRect(9, 5, 14, 14);
            
            // Столб
            ctx.fillStyle = '#4a3828';
            ctx.fillRect(14, 17, 4, 14);
            ctx.fillStyle = '#5a4838';
            ctx.fillRect(14, 18, 3, 12);
            
            // Основание
            ctx.fillStyle = '#5a4838';
            ctx.fillRect(10, 30, 12, 2);
            
            // Корпус фонаря
            ctx.fillStyle = '#5a4838';
            ctx.fillRect(10, 6, 12, 12);
            ctx.fillRect(12, 4, 8, 4);
            ctx.fillStyle = '#6a5848';
            ctx.fillRect(11, 7, 10, 10);
            
            // Крышка
            ctx.fillStyle = '#4a3828';
            ctx.fillRect(11, 2, 10, 3);
            ctx.fillRect(13, 0, 6, 3);
            ctx.fillStyle = '#5a4838';
            ctx.fillRect(14, 1, 4, 2);
            
            // Стекло
            ctx.fillStyle = '#aa8860';
            ctx.fillRect(12, 8, 8, 8);
            ctx.fillStyle = '#bb9970';
            ctx.fillRect(13, 9, 6, 6);
            
            // Огонь
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(13 + flicker * 0.2, 9, 5, 5);
            ctx.fillStyle = '#ff7700';
            ctx.fillRect(14, 10, 3, 3);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(14, 10, 2, 2);
            ctx.fillStyle = '#ffff88';
            ctx.fillRect(15, 11, 1, 1);
        }
    },
    
    // ========== TORCH ==========
    torch: {
        draw: (ctx, w, h, frame = 0) => {
            const flicker = Utils.fastSin(frame * 0.8) * 1;
            
            // Outline
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(13, 0, 6, 32);
            ctx.fillRect(10, 11, 12, 6);
            
            // Рукоять
            ctx.fillStyle = '#4a3020';
            ctx.fillRect(14, 13, 4, 18);
            ctx.fillStyle = '#5a4030';
            ctx.fillRect(14, 14, 3, 16);
            
            // Обмотка
            ctx.fillStyle = '#6a5040';
            ctx.fillRect(12, 11, 8, 4);
            ctx.fillStyle = '#7a6050';
            ctx.fillRect(13, 12, 6, 2);
            
            // Огонь
            ctx.fillStyle = '#ff2200';
            ctx.fillRect(11 + flicker * 0.2, 0, 10, 12);
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(12, 1, 8, 10);
            ctx.fillStyle = '#ff6600';
            ctx.fillRect(13, 2 + flicker * 0.2, 6, 8);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(14, 4, 4, 5);
            ctx.fillStyle = '#ffff44';
            ctx.fillRect(14, 5, 3, 3);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(15, 6, 1, 1);
            
            // Искры (фиксированные позиции)
            ctx.fillStyle = '#ffcc00';
            const s1 = Utils.fastSin(frame * 0.5) * 2;
            const s2 = Utils.fastCos(frame * 0.4) * 2;
            ctx.fillRect(10 + s1, 1, 2, 2);
            ctx.fillRect(20 + s2, 3, 2, 2);
        }
    },
    
    // ========== MAGIC CRYSTAL (purple) ==========
    magicCrystal: {
        draw: (ctx, w, h, frame = 0) => {
            const pulse = Utils.fastSin(frame * 0.5) * 0.15;
            
            // Outline
            ctx.fillStyle = '#0a0810';
            ctx.fillRect(9, 25, 14, 6);
            ctx.fillRect(13, 4, 6, 22);
            ctx.fillRect(11, 10, 10, 16);
            
            // Основание
            ctx.fillStyle = '#2a1838';
            ctx.fillRect(10, 26, 12, 4);
            ctx.fillStyle = '#3a2848';
            ctx.fillRect(11, 27, 10, 2);
            
            // Кристалл (пиксельный)
            ctx.fillStyle = '#5533aa';
            ctx.fillRect(14, 5, 4, 20);
            ctx.fillRect(12, 10, 8, 14);
            ctx.fillStyle = '#6644bb';
            ctx.fillRect(14, 6, 3, 18);
            ctx.fillRect(13, 11, 6, 12);
            ctx.fillStyle = '#7755cc';
            ctx.fillRect(14, 8, 2, 14);
            ctx.fillRect(13, 12, 4, 8);
            
            // Highlight
            ctx.fillStyle = '#9977dd';
            ctx.fillRect(14, 10, 1, 8);
            ctx.fillStyle = '#bb99ff';
            ctx.fillRect(14, 12, 1, 4);
            
            // Грани
            ctx.fillStyle = '#8866cc';
            ctx.beginPath();
            ctx.moveTo(16, 4);
            ctx.lineTo(18, 16);
            ctx.lineTo(16, 26);
            ctx.lineTo(13, 16);
            ctx.closePath();
            ctx.fill();
            
            // Блики
            ctx.fillStyle = '#aa88ff';
            ctx.fillRect(14, 8, 2, 6);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(14, 10, 1, 2);
            
            // Свечение
            ctx.fillStyle = rgba(170, 100, 255, 0.3 + pulse);
            ctx.beginPath();
            ctx.arc(16, 16, 12, 0, TWO_PI);
            ctx.fill();
        }
    },
    
    // Синий кристалл
    blueCrystal: {
        draw: (ctx, w, h, frame = 0) => {
            const pulse = Utils.fastSin(frame * 0.5) * 0.15;
            
            // Основание
            ctx.fillStyle = '#1a2a3a';
            ctx.fillRect(10, 26, 12, 4);
            
            // Кристалл
            ctx.fillStyle = '#3366aa';
            ctx.beginPath();
            ctx.moveTo(16, 6);
            ctx.lineTo(24, 26);
            ctx.lineTo(8, 26);
            ctx.closePath();
            ctx.fill();
            
            // Грани
            ctx.fillStyle = '#4488cc';
            ctx.beginPath();
            ctx.moveTo(16, 6);
            ctx.lineTo(19, 18);
            ctx.lineTo(16, 26);
            ctx.lineTo(12, 18);
            ctx.closePath();
            ctx.fill();
            
            // Блики
            ctx.fillStyle = '#66aaff';
            ctx.fillRect(13, 10, 3, 8);
            ctx.fillStyle = '#aaddff';
            ctx.fillRect(14, 12, 1, 3);
            
            // Свечение
            ctx.fillStyle = rgba(100, 180, 255, 0.25 + pulse);
            ctx.beginPath();
            ctx.arc(16, 16, 11, 0, TWO_PI);
            ctx.fill();
        }
    },
    
    // Зелёный кристалл
    greenCrystal: {
        draw: (ctx, w, h, frame = 0) => {
            const pulse = Utils.fastSin(frame * 0.6) * 0.12;
            
            // Основание
            ctx.fillStyle = '#1a3a2a';
            ctx.fillRect(11, 26, 10, 4);
            
            // Кристалл
            ctx.fillStyle = '#339966';
            ctx.beginPath();
            ctx.moveTo(16, 8);
            ctx.lineTo(21, 26);
            ctx.lineTo(11, 26);
            ctx.closePath();
            ctx.fill();
            
            // Грани
            ctx.fillStyle = '#44bb77';
            ctx.fillRect(14, 12, 4, 10);
            
            // Блики
            ctx.fillStyle = '#66ffaa';
            ctx.fillRect(15, 14, 2, 4);
            
            // Свечение
            ctx.fillStyle = rgba(100, 255, 150, 0.2 + pulse);
            ctx.beginPath();
            ctx.arc(16, 18, 10, 0, TWO_PI);
            ctx.fill();
        }
    },
    
    // Огненная жаровня
    fireBrazier: {
        draw: (ctx, w, h, frame = 0) => {
            const flicker = Utils.fastSin(frame * 0.7) * 2;
            
            // Ножки жаровни
            ctx.fillStyle = '#3a2a1a';
            ctx.fillRect(8, 26, 3, 6);
            ctx.fillRect(21, 26, 3, 6);
            
            // Чаша
            ctx.fillStyle = '#4a3a2a';
            ctx.fillRect(6, 20, 20, 8);
            ctx.fillRect(8, 18, 16, 4);
            
            // Угли
            ctx.fillStyle = '#aa2200';
            ctx.fillRect(9, 19, 14, 3);
            
            // Большое пламя
            ctx.fillStyle = '#ff3300';
            ctx.fillRect(8 + flicker * 0.3, 4, 16, 16);
            ctx.fillStyle = '#ff6600';
            ctx.fillRect(10, 6 + flicker * 0.2, 12, 12);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(12, 8, 8, 8);
            ctx.fillStyle = '#ffff44';
            ctx.fillRect(14, 10, 4, 5);
            
            // Искры
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(6 + Utils.fastSin(frame * 1.2) * 4, 2, 2, 2);
            ctx.fillRect(22 + Utils.fastCos(frame * 0.8) * 3, 4, 2, 2);
            ctx.fillRect(14 + Utils.fastSin(frame * 1.5) * 3, 0, 2, 2);
            
            // Свечение
            ctx.fillStyle = rgba(255, 80, 0, 0.35 + Utils.fastSin(frame * 0.4) * 0.1);
            ctx.beginPath();
            ctx.arc(16, 12, 16, 0, TWO_PI);
            ctx.fill();
        }
    },
    
    // Пламя души (призрачный огонь)
    soulFlame: {
        draw: (ctx, w, h, frame = 0) => {
            const sway = Utils.fastSin(frame * 0.5) * 3;
            
            // Основание (череп)
            ctx.fillStyle = '#a0a090';
            ctx.fillRect(11, 22, 10, 8);
            ctx.fillStyle = '#1a1a15';
            ctx.fillRect(12, 24, 3, 3);
            ctx.fillRect(17, 24, 3, 3);
            ctx.fillRect(14, 27, 4, 2);
            
            // Призрачное пламя
            ctx.fillStyle = '#00aa88';
            ctx.fillRect(10 + sway * 0.3, 6, 12, 18);
            ctx.fillStyle = '#00ddaa';
            ctx.fillRect(12 + sway * 0.2, 8, 8, 14);
            ctx.fillStyle = '#44ffcc';
            ctx.fillRect(14 + sway * 0.1, 10, 4, 10);
            ctx.fillStyle = '#aaffee';
            ctx.fillRect(15, 12, 2, 6);
            
            // Свечение
            ctx.fillStyle = rgba(0, 255, 180, 0.25 + Utils.fastSin(frame * 0.6) * 0.1);
            ctx.beginPath();
            ctx.arc(16, 14, 12, 0, TWO_PI);
            ctx.fill();
        }
    },
    
    // Рунический камень
    runicStone: {
        draw: (ctx, w, h, frame = 0) => {
            const glow = Utils.fastSin(frame * 0.3) * 0.15;
            
            // Камень
            ctx.fillStyle = '#3a3540';
            ctx.fillRect(8, 12, 16, 18);
            ctx.fillRect(10, 10, 12, 4);
            
            // Руны (светящиеся)
            ctx.fillStyle = '#ff44aa';
            ctx.fillRect(12, 14, 2, 6);
            ctx.fillRect(10, 16, 6, 2);
            ctx.fillRect(18, 14, 2, 6);
            ctx.fillRect(16, 18, 4, 2);
            ctx.fillRect(14, 22, 4, 2);
            
            // Свечение рун
            ctx.fillStyle = rgba(255, 100, 180, 0.3 + glow);
            ctx.beginPath();
            ctx.arc(16, 18, 10, 0, TWO_PI);
            ctx.fill();
        }
    },
    
    // Святилище
    holyShrine: {
        draw: (ctx, w, h, frame = 0) => {
            const pulse = Utils.fastSin(frame * 0.25) * 0.1;
            
            // Основание
            ctx.fillStyle = '#5a5a60';
            ctx.fillRect(6, 26, 20, 4);
            ctx.fillRect(8, 22, 16, 6);
            
            // Колонны
            ctx.fillStyle = '#7a7a80';
            ctx.fillRect(8, 10, 4, 14);
            ctx.fillRect(20, 10, 4, 14);
            
            // Крыша
            ctx.fillStyle = '#6a6a70';
            ctx.fillRect(6, 6, 20, 6);
            ctx.fillRect(10, 4, 12, 4);
            
            // Святой символ (крест)
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(15, 8, 2, 12);
            ctx.fillRect(12, 12, 8, 2);
            
            // Свечение
            ctx.fillStyle = rgba(255, 255, 180, 0.35 + pulse);
            ctx.beginPath();
            ctx.arc(16, 14, 14, 0, TWO_PI);
            ctx.fill();
        }
    },
    
    // Светящийся гриб
    mushroom: {
        draw: (ctx, w, h, frame = 0) => {
            const pulse = Utils.fastSin(frame * 0.4) * 0.1;
            
            // Ножка
            ctx.fillStyle = '#a0a080';
            ctx.fillRect(14, 20, 4, 10);
            
            // Шляпка
            ctx.fillStyle = '#66aa44';
            ctx.beginPath();
            ctx.arc(16, 18, 8, Math.PI, 0);
            ctx.fill();
            ctx.fillRect(8, 16, 16, 4);
            
            // Светящиеся пятна
            ctx.fillStyle = '#88ff66';
            ctx.fillRect(10, 14, 3, 3);
            ctx.fillRect(17, 13, 4, 3);
            ctx.fillRect(13, 16, 2, 2);
            ctx.fillStyle = '#aaffaa';
            ctx.fillRect(11, 15, 1, 1);
            ctx.fillRect(18, 14, 1, 1);
            
            // Свечение
            ctx.fillStyle = rgba(150, 255, 100, 0.2 + pulse);
            ctx.beginPath();
            ctx.arc(16, 16, 8, 0, TWO_PI);
            ctx.fill();
        }
    }
};

// ===== PROJECTILE SPRITES - УНИКАЛЬНЫЕ 16-BIT СНАРЯДЫ =====
const PROJECTILE_SPRITES = {
    // ========== WHIP - Кожаная плеть с шипами ==========
    whip: {
        draw: (ctx, w, h, frame = 0) => {
            const wave = Utils.fastSin(frame * 0.3) * 3;
            // Рукоять
            ctx.fillStyle = '#3a2515';
            ctx.fillRect(0, 14, 6, 4);
            ctx.fillStyle = '#4a3525';
            ctx.fillRect(1, 15, 4, 2);
            // Ремень плети - сегменты
            for (let i = 0; i < 5; i++) {
                const x = 6 + i * 5;
                const y = 14 + Utils.fastSin(i + frame * 0.5) * wave;
                ctx.fillStyle = '#2a1a0a';
                ctx.fillRect(x, y, 6, 5);
                ctx.fillStyle = '#5a4030';
                ctx.fillRect(x + 1, y + 1, 4, 3);
            }
            // Металлический кончик с шипом
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(28, 12, 4, 8);
            ctx.fillStyle = '#888898';
            ctx.fillRect(29, 13, 2, 6);
            ctx.fillStyle = '#aaaabc';
            ctx.fillRect(29, 14, 1, 4);
        }
    },
    
    // ========== KNIFE - Метательный кинжал ==========
    knife: {
        draw: (ctx, w, h, angle = 0) => {
            ctx.save();
            ctx.translate(16, 16);
            ctx.rotate(angle);
            // Острое лезвие - треугольной формы
            ctx.fillStyle = '#0a0a0a';
            ctx.beginPath();
            ctx.moveTo(-12, 0);
            ctx.lineTo(12, -4);
            ctx.lineTo(12, 4);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#b8b8d8';
            ctx.beginPath();
            ctx.moveTo(-10, 0);
            ctx.lineTo(10, -3);
            ctx.lineTo(10, 3);
            ctx.closePath();
            ctx.fill();
            // Острие
            ctx.fillStyle = '#e8e8f8';
            ctx.fillRect(8, -1, 4, 2);
            // Рукоять обмотанная
            ctx.fillStyle = '#3a2515';
            ctx.fillRect(-14, -3, 5, 6);
            ctx.fillStyle = '#5a4535';
            ctx.fillRect(-13, -2, 3, 4);
            ctx.fillStyle = '#3a2515';
            ctx.fillRect(-12, -1, 1, 2);
            ctx.restore();
        }
    },
    
    // ========== FIREBALL - Огненный шар с хвостом ==========
    fireball: {
        draw: (ctx, w, h, frame = 0) => {
            // Огненный хвост
            ctx.fillStyle = '#ff2200';
            ctx.fillRect(2, 12, 4, 8);
            ctx.fillRect(4, 10, 4, 12);
            ctx.fillRect(6, 8, 4, 16);
            // Основной шар
            ctx.fillStyle = '#ff4400';
            ctx.fillRect(10, 8, 14, 16);
            ctx.fillStyle = '#ff6600';
            ctx.fillRect(12, 10, 10, 12);
            ctx.fillStyle = '#ff8800';
            ctx.fillRect(14, 11, 6, 10);
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(15, 13, 4, 6);
            // Яркое ядро
            ctx.fillStyle = '#ffff44';
            ctx.fillRect(16, 14, 2, 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(17, 15, 1, 2);
            // Искры
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(26, 10, 2, 2);
            ctx.fillRect(28, 16, 2, 2);
            ctx.fillRect(24, 20, 2, 2);
        }
    },
    
    // ========== HOLY WATER - Бутылка со святой водой ==========
    holyWater: {
        draw: (ctx, w, h, frame = 0) => {
            // Бутылка - вытянутая форма
            ctx.fillStyle = '#0a0a15';
            ctx.fillRect(10, 4, 12, 24);
            // Стекло
            ctx.fillStyle = '#1a3355';
            ctx.fillRect(11, 10, 10, 16);
            ctx.fillStyle = '#2a4466';
            ctx.fillRect(12, 11, 8, 14);
            // Вода внутри
            ctx.fillStyle = '#3388cc';
            ctx.fillRect(13, 14, 6, 10);
            ctx.fillStyle = '#55aaee';
            ctx.fillRect(14, 15, 4, 8);
            // Горлышко
            ctx.fillStyle = '#1a3355';
            ctx.fillRect(13, 6, 6, 5);
            // Пробка
            ctx.fillStyle = '#6a5535';
            ctx.fillRect(12, 4, 8, 4);
            ctx.fillStyle = '#8a7555';
            ctx.fillRect(13, 5, 6, 2);
            // Блик
            ctx.fillStyle = '#88ddff';
            ctx.fillRect(14, 16, 2, 4);
            // Капли вокруг
            ctx.fillStyle = '#55aaee';
            ctx.fillRect(8, 22, 2, 3);
            ctx.fillRect(22, 18, 2, 3);
        }
    },
    
    // ========== CROSS - Святой крест ==========
    cross: {
        draw: (ctx, w, h, angle = 0) => {
            ctx.save();
            ctx.translate(16, 16);
            ctx.rotate(angle);
            // Outline с свечением
            ctx.fillStyle = '#8a6600';
            ctx.fillRect(-4, -14, 8, 28);
            ctx.fillRect(-10, -6, 20, 8);
            // Золотой крест
            ctx.fillStyle = '#cc9900';
            ctx.fillRect(-3, -13, 6, 26);
            ctx.fillRect(-9, -5, 18, 6);
            // Яркий центр
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(-2, -12, 4, 24);
            ctx.fillRect(-8, -4, 16, 4);
            // Белое сияние
            ctx.fillStyle = '#ffee88';
            ctx.fillRect(-1, -11, 2, 22);
            ctx.fillRect(-7, -3, 14, 2);
            // Драгоценный камень в центре
            ctx.fillStyle = '#ff0000';
            ctx.fillRect(-2, -3, 4, 4);
            ctx.fillStyle = '#ff4444';
            ctx.fillRect(-1, -2, 2, 2);
            ctx.restore();
        }
    },
    
    // ========== AXE - Боевой топор ==========
    axe: {
        draw: (ctx, w, h, angle = 0) => {
            ctx.save();
            ctx.translate(16, 16);
            ctx.rotate(angle);
            // Деревянная рукоять
            ctx.fillStyle = '#2a1a0a';
            ctx.fillRect(-2, -14, 4, 28);
            ctx.fillStyle = '#4a3020';
            ctx.fillRect(-1, -13, 2, 26);
            // Обмотка
            ctx.fillStyle = '#5a4535';
            ctx.fillRect(-2, 6, 4, 3);
            ctx.fillRect(-2, 10, 4, 3);
            // Лезвие топора - двустороннее
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(-14, -12, 12, 10);
            ctx.fillRect(2, -12, 12, 10);
            ctx.fillStyle = '#6a6a8a';
            ctx.fillRect(-13, -11, 10, 8);
            ctx.fillRect(3, -11, 10, 8);
            ctx.fillStyle = '#8a8aaa';
            ctx.fillRect(-12, -10, 8, 6);
            ctx.fillRect(4, -10, 8, 6);
            // Острие
            ctx.fillStyle = '#aaaacc';
            ctx.fillRect(-13, -9, 2, 4);
            ctx.fillRect(11, -9, 2, 4);
            ctx.restore();
        }
    },
    
    // ========== MAGIC ORB - Магическая сфера со спиралью ==========
    magic: {
        draw: (ctx, w, h, frame = 0) => {
            // Внешнее свечение
            ctx.fillStyle = '#4411aa';
            ctx.fillRect(4, 4, 24, 24);
            ctx.fillStyle = '#5522bb';
            ctx.fillRect(6, 6, 20, 20);
            // Основная сфера
            ctx.fillStyle = '#6633cc';
            ctx.fillRect(8, 8, 16, 16);
            ctx.fillStyle = '#7744dd';
            ctx.fillRect(10, 10, 12, 12);
            // Магическая спираль внутри
            const spin = (frame | 0) % 4;
            ctx.fillStyle = '#aa66ff';
            if (spin === 0) {
                ctx.fillRect(12, 14, 8, 2);
            } else if (spin === 1) {
                ctx.fillRect(15, 10, 2, 12);
            } else if (spin === 2) {
                ctx.fillRect(12, 16, 8, 2);
            } else {
                ctx.fillRect(15, 10, 2, 12);
            }
            // Ядро
            ctx.fillStyle = '#cc88ff';
            ctx.fillRect(14, 14, 4, 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(15, 15, 2, 2);
            // Звёздочки вокруг
            ctx.fillStyle = '#ff88ff';
            ctx.fillRect(4 + spin * 2, 6, 2, 2);
            ctx.fillRect(24 - spin * 2, 24, 2, 2);
        }
    },
    
    // ========== LIGHTNING - Молния ==========
    lightning: {
        draw: (ctx, w, h, frame = 0) => {
            const flicker = fastRandom() > 0.5 ? 0 : 1;
            // Зигзаг молнии
            ctx.fillStyle = '#0044aa';
            ctx.fillRect(12 + flicker, 0, 8, 6);
            ctx.fillRect(8 + flicker, 5, 8, 5);
            ctx.fillRect(14 + flicker, 9, 8, 5);
            ctx.fillRect(10 + flicker, 13, 8, 5);
            ctx.fillRect(14 + flicker, 17, 8, 6);
            ctx.fillRect(10 + flicker, 22, 8, 5);
            ctx.fillRect(14 + flicker, 26, 6, 6);
            // Яркое ядро
            ctx.fillStyle = '#4488ff';
            ctx.fillRect(14, 2, 4, 4);
            ctx.fillRect(10, 6, 4, 3);
            ctx.fillRect(16, 10, 4, 3);
            ctx.fillRect(12, 14, 4, 3);
            ctx.fillRect(16, 18, 4, 4);
            ctx.fillRect(12, 23, 4, 3);
            ctx.fillRect(16, 27, 3, 4);
            // Белый центр
            ctx.fillStyle = '#aaddff';
            ctx.fillRect(15, 3, 2, 2);
            ctx.fillRect(11, 7, 2, 2);
            ctx.fillRect(17, 11, 2, 2);
            ctx.fillRect(13, 15, 2, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(17, 19, 2, 2);
            // Core
            ctx.fillStyle = '#88ddff';
            ctx.fillRect(15, 1, 2, 6);
            ctx.fillRect(11, 8, 4, 2);
            ctx.fillRect(15, 11, 2, 6);
            ctx.fillRect(11, 18, 4, 2);
            ctx.fillRect(15, 21, 2, 10);
            // Bright center
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(15, 2, 1, 28);
        }
    },
    
    // ========== GARLIC - Токсичная аура ==========
    garlic: {
        draw: (ctx, w, h, frame = 0) => {
            // Токсичное облако вокруг
            ctx.fillStyle = 'rgba(100,200,100,0.15)';
            ctx.fillRect(2, 2, 28, 28);
            ctx.fillRect(0, 8, 32, 16);
            ctx.fillRect(8, 0, 16, 32);
            
            // Головка чеснока
            ctx.fillStyle = '#1a1810';
            ctx.fillRect(10, 8, 12, 16);
            ctx.fillStyle = '#e8e8d8';
            ctx.fillRect(11, 9, 10, 14);
            ctx.fillStyle = '#f4f4e8';
            ctx.fillRect(12, 10, 8, 12);
            
            // Дольки (детализация)
            ctx.fillStyle = '#d8d8c8';
            ctx.fillRect(13, 11, 2, 10);
            ctx.fillRect(17, 11, 2, 10);
            ctx.fillRect(15, 11, 2, 8);
            
            // Стебель
            ctx.fillStyle = '#2a5a20';
            ctx.fillRect(14, 4, 4, 6);
            ctx.fillStyle = '#3a7a30';
            ctx.fillRect(15, 5, 2, 4);
            
            // Зелёные токсичные частицы
            ctx.fillStyle = '#88ff88';
            const pulse = Utils.fastSin(frame * 0.2) * 2;
            ctx.fillRect(4 + pulse, 14, 3, 3);
            ctx.fillRect(26 - pulse, 12, 3, 3);
            ctx.fillRect(16, 2 + pulse, 2, 2);
            ctx.fillRect(8, 24 - pulse, 2, 2);
            ctx.fillRect(22, 22 + pulse, 2, 2);
        }
    },
    
    // ========== BIBLE - Орбитальная книга ==========
    bible: {
        draw: (ctx, w, h, frame = 0) => {
            // Книга с обложкой
            ctx.fillStyle = '#0a0505';
            ctx.fillRect(8, 6, 16, 20);
            ctx.fillStyle = '#6a1010';
            ctx.fillRect(9, 7, 14, 18);
            ctx.fillStyle = '#8a2020';
            ctx.fillRect(10, 8, 12, 16);
            // Золотой крест на обложке
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(15, 10, 2, 10);
            ctx.fillRect(12, 14, 8, 2);
            // Страницы
            ctx.fillStyle = '#f0f0e0';
            ctx.fillRect(22, 8, 2, 16);
            ctx.fillStyle = '#d0d0c0';
            ctx.fillRect(23, 9, 1, 14);
            // Свечение
            ctx.fillStyle = 'rgba(255,200,100,0.2)';
            ctx.fillRect(6, 4, 20, 24);
        }
    },
    
    // ========== RUNETRACER - Магическая руна ==========
    runetracer: {
        draw: (ctx, w, h, frame = 0) => {
            const spin = frame * 0.1;
            // Внешнее кольцо
            ctx.fillStyle = '#0066cc';
            ctx.fillRect(4, 12, 24, 8);
            ctx.fillRect(12, 4, 8, 24);
            ctx.fillStyle = '#0088ff';
            ctx.fillRect(6, 13, 20, 6);
            ctx.fillRect(13, 6, 6, 20);
            // Руническая форма - ромб
            ctx.fillStyle = '#00aaff';
            ctx.fillRect(14, 8, 4, 16);
            ctx.fillRect(8, 14, 16, 4);
            // Ядро
            ctx.fillStyle = '#88ddff';
            ctx.fillRect(14, 14, 4, 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(15, 15, 2, 2);
            // Руны вокруг
            ctx.fillStyle = '#00ffff';
            ctx.fillRect(4, 10, 2, 2);
            ctx.fillRect(26, 10, 2, 2);
            ctx.fillRect(4, 20, 2, 2);
            ctx.fillRect(26, 20, 2, 2);
        }
    },
    
    // ========== PENTAGRAM - Звезда смерти ==========
    pentagram: {
        draw: (ctx, w, h, frame = 0) => {
            // Тёмная аура
            ctx.fillStyle = 'rgba(100,0,100,0.3)';
            ctx.fillRect(0, 0, 32, 32);
            // Внешний круг
            ctx.fillStyle = '#660066';
            ctx.fillRect(6, 12, 20, 8);
            ctx.fillRect(12, 6, 8, 20);
            ctx.fillRect(8, 8, 16, 16);
            // Звезда (пиксельная)
            ctx.fillStyle = '#ff00ff';
            // Верхний луч
            ctx.fillRect(15, 4, 2, 8);
            // Нижние лучи
            ctx.fillRect(6, 18, 8, 2);
            ctx.fillRect(18, 18, 8, 2);
            // Боковые лучи
            ctx.fillRect(8, 10, 4, 2);
            ctx.fillRect(20, 10, 4, 2);
            // Ядро
            ctx.fillStyle = '#ff88ff';
            ctx.fillRect(14, 14, 4, 4);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(15, 15, 2, 2);
            // Пульсация
            const pulse = Utils.fastSin(frame * 0.3) > 0;
            if (pulse) {
                ctx.fillStyle = 'rgba(255,0,255,0.5)';
                ctx.fillRect(4, 4, 24, 24);
            }
        }
    },
    
    // ========== CLOCK LANCET - Замораживающие часы ==========
    clockLancet: {
        draw: (ctx, w, h, frame = 0) => {
            // Внешний обод
            ctx.fillStyle = '#0a0a0a';
            ctx.fillRect(6, 6, 20, 20);
            ctx.fillStyle = '#4488aa';
            ctx.fillRect(7, 7, 18, 18);
            ctx.fillStyle = '#66aacc';
            ctx.fillRect(8, 8, 16, 16);
            // Циферблат
            ctx.fillStyle = '#aaddee';
            ctx.fillRect(10, 10, 12, 12);
            // Стрелки
            const hourAngle = frame * 0.02;
            const minuteAngle = frame * 0.1;
            ctx.fillStyle = '#0a0a0a';
            // Часовая стрелка
            ctx.fillRect(15, 10, 2, 6);
            // Минутная стрелка
            ctx.fillRect(15, 16, 6, 2);
            // Центр
            ctx.fillStyle = '#88ddff';
            ctx.fillRect(15, 15, 2, 2);
            // Ледяные частицы
            ctx.fillStyle = '#aaeeff';
            ctx.fillRect(4, 16, 3, 2);
            ctx.fillRect(25, 14, 3, 2);
            ctx.fillRect(14, 2, 2, 3);
            ctx.fillRect(16, 27, 2, 3);
        }
    },
    
    // ========== PEACHONE - Белый голубь ==========
    peachone: {
        draw: (ctx, w, h, frame = 0) => {
            const wing = Utils.fastSin(frame * 0.4) * 3;
            // Крылья
            ctx.fillStyle = '#cccccc';
            ctx.fillRect(4, 14 - wing, 10, 6);
            ctx.fillRect(18, 14 + wing, 10, 6);
            ctx.fillStyle = '#eeeeee';
            ctx.fillRect(5, 15 - wing, 8, 4);
            ctx.fillRect(19, 15 + wing, 8, 4);
            // Тело
            ctx.fillStyle = '#dddddd';
            ctx.fillRect(12, 10, 8, 14);
            ctx.fillStyle = '#f0f0f0';
            ctx.fillRect(13, 11, 6, 12);
            // Голова
            ctx.fillStyle = '#f0f0f0';
            ctx.fillRect(14, 6, 4, 6);
            // Клюв
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(15, 6, 2, 2);
            // Глаз
            ctx.fillStyle = '#000000';
            ctx.fillRect(15, 8, 1, 1);
            // Хвост
            ctx.fillStyle = '#cccccc';
            ctx.fillRect(14, 22, 4, 4);
        }
    }
};

// ===== PICKUP SPRITES - 16-BIT RETRO STYLE =====
const PICKUP_SPRITES = {
    // ========== XP GEM (BLUE) ==========
    xpGem: {
        draw: (ctx, w, h, value = 1) => {
            let outline, dark, main, light, shine, glow;
            if (value >= 25) {
                // Purple (legendary)
                outline = '#2a084a'; dark = '#6622aa'; main = '#9944ee'; light = '#cc88ff'; shine = '#ffffff'; glow = '#8844ff';
            } else if (value >= 10) {
                // Cyan (rare)
                outline = '#083848'; dark = '#22889a'; main = '#44ccee'; light = '#88eeff'; shine = '#ffffff'; glow = '#44ddff';
            } else {
                // Blue (common) - изменено с зелёного
                outline = '#081848'; dark = '#2244aa'; main = '#4488ff'; light = '#88bbff'; shine = '#ffffff'; glow = '#4488ff';
            }
            
            // Glow effect (под кристаллом)
            ctx.fillStyle = glow;
            ctx.globalAlpha = 0.3;
            ctx.beginPath();
            ctx.arc(16, 16, 12, 0, TWO_PI);
            ctx.fill();
            ctx.globalAlpha = 1;
            
            // Diamond shape (16-bit gem) - улучшенная форма
            // Outline
            ctx.fillStyle = outline;
            ctx.fillRect(14, 3, 4, 4);
            ctx.fillRect(10, 7, 12, 4);
            ctx.fillRect(6, 11, 20, 10);
            ctx.fillRect(10, 21, 12, 4);
            ctx.fillRect(14, 25, 4, 4);
            
            // Dark facet (правая сторона)
            ctx.fillStyle = dark;
            ctx.fillRect(15, 4, 2, 3);
            ctx.fillRect(17, 8, 4, 3);
            ctx.fillRect(19, 12, 6, 8);
            ctx.fillRect(17, 21, 4, 3);
            ctx.fillRect(15, 25, 2, 3);
            
            // Main color (центр)
            ctx.fillStyle = main;
            ctx.fillRect(13, 5, 3, 2);
            ctx.fillRect(11, 8, 7, 3);
            ctx.fillRect(8, 12, 12, 8);
            ctx.fillRect(11, 21, 7, 3);
            ctx.fillRect(13, 25, 3, 2);
            
            // Light facet (левая сторона - блик)
            ctx.fillStyle = light;
            ctx.fillRect(12, 6, 2, 1);
            ctx.fillRect(9, 9, 4, 2);
            ctx.fillRect(7, 13, 4, 6);
            
            // Inner shine (яркий блик)
            ctx.fillStyle = shine;
            ctx.fillRect(9, 14, 3, 3);
            ctx.fillRect(11, 12, 2, 2);
            ctx.fillRect(13, 10, 1, 1);
            
            // Sparkle (искорка сверху)
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(15, 5, 1, 1);
        }
    },
    
    // ========== GOLD COIN ==========
    goldCoin: {
        draw: (ctx, w, h, frame = 0) => {
            // Outline
            ctx.fillStyle = '#3b2a12';
            ctx.fillRect(8, 6, 16, 20);
            ctx.fillRect(6, 8, 20, 16);
            
            // Gold base
            ctx.fillStyle = '#9c6a28';
            ctx.fillRect(9, 7, 14, 18);
            ctx.fillRect(7, 9, 18, 14);
            
            // Bright gold
            ctx.fillStyle = '#c4903b';
            ctx.fillRect(10, 8, 12, 16);
            ctx.fillRect(8, 10, 16, 12);
            
            // Highlight
            ctx.fillStyle = '#e1c07a';
            ctx.fillRect(11, 9, 10, 14);
            ctx.fillRect(9, 11, 14, 10);
            
            // $ symbol
            ctx.fillStyle = '#5a3a15';
            ctx.fillRect(14, 10, 4, 2);
            ctx.fillRect(12, 12, 3, 2);
            ctx.fillRect(14, 14, 4, 2);
            ctx.fillRect(17, 16, 3, 2);
            ctx.fillRect(14, 18, 4, 2);
            ctx.fillRect(15, 9, 2, 12);
            
            // Shine
            ctx.fillStyle = '#f0e2b2';
            ctx.fillRect(10, 10, 2, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(11, 10, 1, 1);
        }
    },
    
    // ========== CHEST ==========
    chest: {
        draw: (ctx, w, h, isEvolution = false) => {
            const outline = isEvolution ? '#1a0828' : '#2a1808';
            const mainDark = isEvolution ? '#4a2060' : '#5a3018';
            const main = isEvolution ? '#6a3080' : '#7a4028';
            const light = isEvolution ? '#8a40a0' : '#9a5038';
            const metal = isEvolution ? '#ffd700' : '#aa8040';
            const metalLight = isEvolution ? '#ffee88' : '#ccaa60';
            
            // Outline
            ctx.fillStyle = outline;
            ctx.fillRect(4, 6, 24, 22);
            
            // Lid
            ctx.fillStyle = mainDark;
            ctx.fillRect(5, 7, 22, 9);
            ctx.fillStyle = main;
            ctx.fillRect(6, 8, 20, 6);
            ctx.fillStyle = light;
            ctx.fillRect(7, 9, 18, 3);
            
            // Body
            ctx.fillStyle = mainDark;
            ctx.fillRect(5, 16, 22, 11);
            ctx.fillStyle = main;
            ctx.fillRect(6, 17, 20, 8);
            
            // Metal bands
            ctx.fillStyle = metal;
            ctx.fillRect(5, 11, 22, 2);
            ctx.fillRect(5, 20, 22, 2);
            ctx.fillStyle = metalLight;
            ctx.fillRect(6, 11, 20, 1);
            ctx.fillRect(6, 20, 20, 1);
            
            // Lock
            ctx.fillStyle = '#b8860b';
            ctx.fillRect(13, 13, 6, 8);
            ctx.fillStyle = '#ffd700';
            ctx.fillRect(14, 14, 4, 6);
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(15, 16, 2, 3);
            
            if (isEvolution) {
                // Magic aura
                ctx.fillStyle = 'rgba(255,0,255,0.25)';
                ctx.fillRect(0, 4, 32, 24);
            }
        }
    },
    
    // ========== HEART ==========
    heart: {
        draw: (ctx, w, h) => {
            // Compact blue heart (smaller footprint)
            // Outline
            ctx.fillStyle = '#0b1c3d';
            ctx.fillRect(10, 10, 4, 3);
            ctx.fillRect(18, 10, 4, 3);
            ctx.fillRect(8, 12, 4, 6);
            ctx.fillRect(20, 12, 4, 6);
            ctx.fillRect(10, 16, 4, 5);
            ctx.fillRect(18, 16, 4, 5);
            ctx.fillRect(12, 20, 4, 4);
            ctx.fillRect(16, 20, 4, 4);
            ctx.fillRect(14, 22, 4, 4);
            
            // Dark blue
            ctx.fillStyle = '#0f3d78';
            ctx.fillRect(11, 11, 3, 2);
            ctx.fillRect(19, 11, 3, 2);
            ctx.fillRect(9, 13, 3, 5);
            ctx.fillRect(20, 13, 3, 5);
            ctx.fillRect(11, 17, 3, 4);
            ctx.fillRect(19, 17, 3, 4);
            ctx.fillRect(13, 21, 3, 3);
            ctx.fillRect(17, 21, 3, 3);
            ctx.fillRect(14, 11, 6, 3);
            
            // Main blue
            ctx.fillStyle = '#1f6fb8';
            ctx.fillRect(12, 12, 3, 5);
            ctx.fillRect(19, 12, 3, 5);
            ctx.fillRect(10, 14, 4, 5);
            ctx.fillRect(18, 14, 4, 5);
            ctx.fillRect(12, 17, 4, 4);
            ctx.fillRect(17, 17, 4, 4);
            ctx.fillRect(14, 12, 6, 8);
            ctx.fillRect(15, 20, 4, 3);
            
            // Light blue highlight
            ctx.fillStyle = '#4da4ff';
            ctx.fillRect(12, 13, 3, 3);
            ctx.fillRect(10, 15, 3, 2);
            ctx.fillRect(14, 13, 5, 3);
            
            // Shine
            ctx.fillStyle = '#9cd1ff';
            ctx.fillRect(12, 14, 2, 2);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(13, 14, 1, 1);
        }
    },
    
    // ========== MAGNET ==========
    magnet: {
        draw: (ctx, w, h) => {
            // Outline
            ctx.fillStyle = '#0a0808';
            ctx.fillRect(7, 7, 8, 20);
            ctx.fillRect(17, 7, 8, 20);
            ctx.fillRect(7, 19, 18, 8);
            
            // Red parts
            ctx.fillStyle = '#aa2222';
            ctx.fillRect(8, 12, 6, 14);
            ctx.fillRect(18, 12, 6, 14);
            ctx.fillRect(8, 20, 16, 6);
            ctx.fillStyle = '#cc3333';
            ctx.fillRect(9, 13, 4, 12);
            ctx.fillRect(19, 13, 4, 12);
            ctx.fillRect(9, 21, 14, 4);
            
            // Silver tips
            ctx.fillStyle = '#a0a0a0';
            ctx.fillRect(8, 8, 6, 5);
            ctx.fillRect(18, 8, 6, 5);
            ctx.fillStyle = '#c8c8c8';
            ctx.fillRect(9, 9, 4, 3);
            ctx.fillRect(19, 9, 4, 3);
            ctx.fillStyle = '#e8e8e8';
            ctx.fillRect(10, 9, 2, 2);
            ctx.fillRect(20, 9, 2, 2);
        }
    }
};

// ===== SPRITE MANAGER =====
class SpriteManager {
    constructor() {
        this.cache = new Map();
        this.animationFrame = 0;
        // Atlas caches
        this.enemyAtlas = new Map(); // type -> {canvas, frameSize, cols, rows}
    }
    
    update(dt) {
        this.animationFrame += dt * 10;
    }
    
    getHeroSprite(heroId) {
        const key = `hero_${heroId}`;
        if (!this.cache.has(key)) {
            const sprite = HERO_SPRITES[heroId];
            if (sprite) {
                const canvas = document.createElement('canvas');
                canvas.width = SPRITE_SIZE;
                canvas.height = SPRITE_SIZE;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                sprite.draw(ctx, SPRITE_SIZE, SPRITE_SIZE);
                this.cache.set(key, canvas);
            }
        }
        return this.cache.get(key);
    }
    
    getEnemySprite(enemyType, frame = 0) {
        const frameKey = (frame | 0) % 4;
        const key = `enemy_${enemyType}_${frameKey}`;
        if (!this.cache.has(key)) {
            const sprite = ENEMY_SPRITES[enemyType];
            if (sprite) {
                const canvas = document.createElement('canvas');
                canvas.width = SPRITE_SIZE;
                canvas.height = SPRITE_SIZE;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                sprite.draw(ctx, SPRITE_SIZE, SPRITE_SIZE, frameKey);
                this.cache.set(key, canvas);
            }
        }
        return this.cache.get(key);
    }

    /**
     * Построить и получить атлас врага (4 кадра в виде 2x2)
     */
    getEnemyAtlas(enemyType) {
        if (this.enemyAtlas.has(enemyType)) return this.enemyAtlas.get(enemyType);

        const sprite = ENEMY_SPRITES[enemyType];
        if (!sprite) return null;

        const frameSize = SPRITE_SIZE;
        const cols = 2;
        const rows = 2;
        const atlas = document.createElement('canvas');
        atlas.width = frameSize * cols;
        atlas.height = frameSize * rows;
        const ctx = atlas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        for (let f = 0; f < 4; f++) {
            const cx = (f % cols) * frameSize;
            const cy = (f / cols | 0) * frameSize;
            ctx.save();
            ctx.translate(cx, cy);
            sprite.draw(ctx, frameSize, frameSize, f);
            ctx.restore();
        }

        const atlasInfo = { canvas: atlas, frameSize, cols, rows };
        this.enemyAtlas.set(enemyType, atlasInfo);
        return atlasInfo;
    }

    /**
     * Отрисовать врага из атласа (быстрее, чем создавать спрайт каждый раз)
     */
    drawEnemyFromAtlas(ctx, enemyType, x, y, scale = 1, frame = 0) {
        const atlas = this.getEnemyAtlas(enemyType);
        if (!atlas) return;

        const { canvas, frameSize, cols } = atlas;
        const frameKey = (frame | 0) % 4;
        const sx = (frameKey % cols) * frameSize;
        const sy = (frameKey / cols | 0) * frameSize;
        const size = frameSize * scale;
        ctx.drawImage(canvas, sx, sy, frameSize, frameSize, x - size / 2, y - size / 2, size, size);
    }
    
    getBossSprite(bossType, frame = 0) {
        const frameKey = (frame | 0) % 4;
        const key = `boss_${bossType}_${frameKey}`;
        if (!this.cache.has(key)) {
            const sprite = BOSS_SPRITES[bossType];
            if (sprite) {
                const canvas = document.createElement('canvas');
                canvas.width = SPRITE_SIZE * 2;
                canvas.height = SPRITE_SIZE * 2;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                sprite.draw(ctx, SPRITE_SIZE * 2, SPRITE_SIZE * 2, frameKey);
                this.cache.set(key, canvas);
            }
        }
        return this.cache.get(key);
    }
    
    getPickupSprite(type, value = 1) {
        const key = `pickup_${type}_${value}`;
        if (!this.cache.has(key)) {
            const sprite = PICKUP_SPRITES[type];
            if (sprite) {
                const canvas = document.createElement('canvas');
                canvas.width = SPRITE_SIZE;
                canvas.height = SPRITE_SIZE;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                sprite.draw(ctx, SPRITE_SIZE, SPRITE_SIZE, value);
                this.cache.set(key, canvas);
            }
        }
        return this.cache.get(key);
    }
    
    getTile(tileType, frame = 0) {
        // Ключ должен учитывать кадр, иначе анимированные тайлы (лужи/вода) "заморозятся"
        const frameKey = (frame | 0) % 4;
        const key = `tile_${tileType}_${frameKey}`;
        if (!this.cache.has(key)) {
            const tile = MAP_TILES[tileType];
            if (tile) {
                const canvas = document.createElement('canvas');
                canvas.width = SPRITE_SIZE;
                canvas.height = SPRITE_SIZE;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                tile.draw(ctx, SPRITE_SIZE, frameKey);
                this.cache.set(key, canvas);
            }
        }
        return this.cache.get(key);
    }
    
    getDecoration(decorType, frame = 0) {
        const key = `decor_${decorType}_${(frame | 0) % 4}`;
        if (!this.cache.has(key)) {
            const decor = DECORATIONS[decorType];
            if (decor) {
                const canvas = document.createElement('canvas');
                canvas.width = SPRITE_SIZE;
                canvas.height = SPRITE_SIZE;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                decor.draw(ctx, SPRITE_SIZE, SPRITE_SIZE, frame | 0);
                this.cache.set(key, canvas);
            }
        }
        return this.cache.get(key);
    }
    
    drawHero(ctx, heroId, x, y, scale = 1, frame = 0) {
        const sprite = this.getHeroSprite(heroId);
        if (!sprite) return;
        
        const size = SPRITE_SIZE * scale;
        const drawX = x - size / 2;
        const drawY = y - size / 2;
        
        // === ДИНАМИЧЕСКАЯ АНИМАЦИЯ ===
        const breathe = Utils.fastSin(frame * 0.15) * 1.5; // Лёгкое "дыхание"
        const bobY = Utils.fastSin(frame * 0.2) * 0.8;     // Покачивание вверх-вниз
        
        // === СВЕЧЕНИЕ ПОД ПЕРСОНАЖЕМ (магическая аура) ===
        const glowIntensity = 0.15 + Utils.fastSin(frame * 0.1) * 0.05;
        // ОПТИМИЗИРОВАНО: используем константу HERO_GLOW_COLORS
        const glowColor = HERO_GLOW_COLORS[heroId] || 'rgba(255, 255, 255, ';
        
        // Внешнее свечение (несколько слоёв)
        ctx.save();
        for (let i = 3; i >= 0; i--) {
            const glowSize = size * (1.3 + i * 0.15);
            const gradient = ctx.createRadialGradient(
                x, y + bobY, size * 0.3,
                x, y + bobY, glowSize / 2
            );
            gradient.addColorStop(0, glowColor + (glowIntensity - i * 0.03) + ')');
            gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(x, y + bobY, glowSize / 2, 0, TWO_PI);
            ctx.fill();
        }
        ctx.restore();
        
        // === ТЕНЬ ПОД ПЕРСОНАЖЕМ (динамическая) ===
        ctx.save();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        const shadowScale = 0.9 + Utils.fastSin(frame * 0.2) * 0.05;
        ctx.beginPath();
        ctx.ellipse(x, y + size * 0.45, size * 0.4 * shadowScale, size * 0.12, 0, 0, TWO_PI);
        ctx.fill();
        ctx.restore();
        
        // === ОСНОВНОЙ СПРАЙТ ===
        ctx.save();
        // Применяем анимацию дыхания (небольшое масштабирование)
        const animScale = 1 + breathe * 0.01;
        ctx.translate(x, y + bobY);
        ctx.scale(animScale, animScale);
        ctx.drawImage(sprite, -size / 2, -size / 2, size, size);
        ctx.restore();
        
        // === БЛИКИ НА ПЕРСОНАЖЕ (динамические) ===
        ctx.save();
        const highlightAlpha = 0.1 + Utils.fastSin(frame * 0.12) * 0.05;
        const highlightGrad = ctx.createLinearGradient(
            drawX, drawY + bobY,
            drawX + size, drawY + size + bobY
        );
        highlightGrad.addColorStop(0, rgba(255, 255, 255, highlightAlpha));
        highlightGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
        highlightGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = highlightGrad;
        ctx.fillRect(drawX, drawY + bobY, size, size);
        ctx.restore();
    }
    
    drawEnemy(ctx, enemyType, x, y, scale = 1, frame = 0) {
        const sprite = this.getEnemySprite(enemyType, frame);
        if (sprite) {
            const size = SPRITE_SIZE * scale;
            // Integer координаты для чёткого рендера
            ctx.drawImage(sprite, (x - size / 2) | 0, (y - size / 2) | 0, size | 0, size | 0);
        }
    }
    
    drawBoss(ctx, bossType, x, y, scale = 1, frame = 0) {
        const sprite = this.getBossSprite(bossType, frame);
        if (sprite) {
            const size = (SPRITE_SIZE * 2 * scale) | 0;
            // Integer координаты для чёткого рендера
            ctx.drawImage(sprite, (x - size / 2) | 0, (y - size / 2) | 0, size, size);
        }
    }
    
    /**
     * Получить пиксельную иконку оружия для UI
     */
    getWeaponIcon(weaponId) {
        const key = `weaponIcon_${weaponId}`;
        if (!this.cache.has(key)) {
            const canvas = document.createElement('canvas');
            canvas.width = 32;
            canvas.height = 32;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            
            this.drawWeaponIcon(ctx, weaponId);
            this.cache.set(key, canvas);
        }
        return this.cache.get(key);
    }
    
    /**
     * Рисует пиксельную иконку оружия
     */
    drawWeaponIcon(ctx, weaponId) {
        const s = 32; // размер
        ctx.fillStyle = '#1a1a2a';
        ctx.fillRect(0, 0, s, s);
        
        // Рамка
        ctx.strokeStyle = '#4a4a5a';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, s-2, s-2);
        
        switch(weaponId) {
            case 'whip':
            case 'bloodyTear':
                // Плеть
                ctx.strokeStyle = weaponId === 'bloodyTear' ? '#cc0000' : '#8b4513';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(6, 26);
                ctx.quadraticCurveTo(16, 10, 26, 16);
                ctx.stroke();
                ctx.fillStyle = '#654321';
                ctx.fillRect(4, 24, 6, 6);
                break;
                
            case 'knife':
            case 'thousandEdge':
                // Нож
                ctx.fillStyle = '#aaaacc';
                ctx.beginPath();
                ctx.moveTo(16, 4);
                ctx.lineTo(22, 24);
                ctx.lineTo(16, 22);
                ctx.lineTo(10, 24);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#654321';
                ctx.fillRect(13, 22, 6, 8);
                break;
                
            case 'axe':
            case 'deathSpiral':
                // Топор
                ctx.fillStyle = '#888888';
                ctx.beginPath();
                ctx.arc(20, 12, 10, -0.5, 1.5);
                ctx.lineTo(14, 16);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#654321';
                ctx.fillRect(8, 10, 4, 18);
                break;
                
            case 'cross':
            case 'heavenSword':
                // Крест
                ctx.fillStyle = weaponId === 'heavenSword' ? '#ffd700' : '#dddddd';
                ctx.fillRect(14, 4, 4, 24);
                ctx.fillRect(8, 10, 16, 4);
                break;
                
            case 'kingBible':
            case 'unholyVespers':
                // Библия
                ctx.fillStyle = '#8b0000';
                ctx.fillRect(8, 6, 16, 20);
                ctx.fillStyle = '#ffd700';
                ctx.fillRect(14, 10, 4, 12);
                ctx.fillRect(10, 14, 12, 4);
                break;
                
            case 'fireWand':
            case 'hellfire':
                // Огненная палочка
                ctx.fillStyle = '#654321';
                ctx.fillRect(14, 12, 4, 18);
                ctx.fillStyle = '#ff6600';
                ctx.beginPath();
                ctx.arc(16, 8, 6, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#ffff00';
                ctx.beginPath();
                ctx.arc(16, 8, 3, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'garlic':
            case 'soulEater':
                // Чеснок
                ctx.fillStyle = '#f0f0e0';
                ctx.beginPath();
                ctx.arc(16, 18, 8, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#88aa88';
                ctx.fillRect(14, 6, 4, 8);
                break;
                
            case 'santaWater':
            case 'laBorra':
                // Святая вода
                ctx.fillStyle = '#4488ff';
                ctx.beginPath();
                ctx.arc(16, 18, 8, 0, Math.PI);
                ctx.lineTo(8, 18);
                ctx.lineTo(10, 10);
                ctx.lineTo(22, 10);
                ctx.lineTo(24, 18);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#aaccff';
                ctx.fillRect(14, 6, 4, 6);
                break;
                
            case 'magicWand':
            case 'holyWand':
                // Волшебная палочка
                ctx.fillStyle = '#654321';
                ctx.fillRect(6, 6, 4, 22);
                ctx.fillStyle = weaponId === 'holyWand' ? '#ffd700' : '#ff44ff';
                ctx.beginPath();
                ctx.arc(8, 8, 5, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'lightningRing':
            case 'thunderLoop':
                // Молния
                ctx.fillStyle = '#ffff00';
                ctx.beginPath();
                ctx.moveTo(12, 4);
                ctx.lineTo(20, 14);
                ctx.lineTo(14, 14);
                ctx.lineTo(20, 28);
                ctx.lineTo(12, 18);
                ctx.lineTo(18, 18);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'runetracer':
            case 'noFuture':
                // Руна
                ctx.fillStyle = '#00ccff';
                ctx.beginPath();
                ctx.moveTo(16, 4);
                ctx.lineTo(28, 24);
                ctx.lineTo(4, 24);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#1a1a2a';
                ctx.beginPath();
                ctx.moveTo(16, 10);
                ctx.lineTo(22, 20);
                ctx.lineTo(10, 20);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'pentagram':
            case 'gorgeousMoon':
                // Пентаграмма
                ctx.strokeStyle = '#ff00ff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                for (let i = 0; i < 5; i++) {
                    const angle = (i * 4 * Math.PI / 5) - Math.PI / 2;
                    const x = 16 + Utils.fastCos(angle) * 12;
                    const y = 16 + Utils.fastSin(angle) * 12;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.stroke();
                break;
                
            case 'clockLancet':
            case 'infiniteCorridor':
                // Часы
                ctx.strokeStyle = '#aaaacc';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(16, 16, 10, 0, TWO_PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(16, 16);
                ctx.lineTo(16, 8);
                ctx.moveTo(16, 16);
                ctx.lineTo(22, 16);
                ctx.stroke();
                break;
                
            case 'laurel':
            case 'crimsonShroud':
                // Лавровый венок / щит
                ctx.strokeStyle = '#228822';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(16, 16, 10, 0.3, Math.PI - 0.3);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(16, 16, 10, Math.PI + 0.3, -0.3);
                ctx.stroke();
                // Ягоды
                ctx.fillStyle = '#ff4444';
                ctx.beginPath();
                ctx.arc(16, 6, 3, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'peachone':
                // Белый голубь
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.ellipse(16, 16, 8, 6, 0, 0, TWO_PI);
                ctx.fill();
                // Крыло
                ctx.fillStyle = '#dddddd';
                ctx.beginPath();
                ctx.ellipse(20, 14, 6, 4, -0.3, 0, TWO_PI);
                ctx.fill();
                // Голова
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(10, 14, 4, 0, TWO_PI);
                ctx.fill();
                // Клюв
                ctx.fillStyle = '#ffaa00';
                ctx.fillRect(5, 13, 4, 2);
                // Глаз
                ctx.fillStyle = '#000000';
                ctx.fillRect(8, 13, 2, 2);
                break;
                
            case 'ebonyWings':
                // Чёрная птица
                ctx.fillStyle = '#2a2a3a';
                ctx.beginPath();
                ctx.ellipse(16, 16, 8, 6, 0, 0, TWO_PI);
                ctx.fill();
                // Крыло
                ctx.fillStyle = '#1a1a2a';
                ctx.beginPath();
                ctx.ellipse(20, 14, 6, 4, -0.3, 0, TWO_PI);
                ctx.fill();
                // Голова
                ctx.fillStyle = '#2a2a3a';
                ctx.beginPath();
                ctx.arc(10, 14, 4, 0, TWO_PI);
                ctx.fill();
                // Клюв
                ctx.fillStyle = '#444444';
                ctx.fillRect(5, 13, 4, 2);
                // Глаз красный
                ctx.fillStyle = '#ff0000';
                ctx.fillRect(8, 13, 2, 2);
                break;
                
            case 'vandalier':
                // Две птицы вместе
                // Белая птица
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.ellipse(10, 12, 5, 4, 0, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#000000';
                ctx.fillRect(6, 11, 1, 1);
                // Чёрная птица
                ctx.fillStyle = '#2a2a3a';
                ctx.beginPath();
                ctx.ellipse(22, 20, 5, 4, 0, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#ff0000';
                ctx.fillRect(18, 19, 1, 1);
                // Связь между ними
                ctx.strokeStyle = '#8844ff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(14, 14);
                ctx.lineTo(18, 18);
                ctx.stroke();
                break;
                
            case 'deathRay':
            case 'voidBeam':
                // Death Ray / Void Beam - force field with laser beams
                // Force field circle
                ctx.strokeStyle = weaponId === 'voidBeam' ? '#8800ff' : '#cc0000';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(16, 16, 10, 0, TWO_PI);
                ctx.stroke();
                
                // Laser beams radiating outward
                ctx.strokeStyle = weaponId === 'voidBeam' ? '#aa44ff' : '#ff4444';
                ctx.lineWidth = 2;
                for (let i = 0; i < 4; i++) {
                    const angle = (i / 4) * TWO_PI - Math.PI / 4;
                    ctx.beginPath();
                    ctx.moveTo(16 + Utils.fastCos(angle) * 10, 16 + Utils.fastSin(angle) * 10);
                    ctx.lineTo(16 + Utils.fastCos(angle) * 15, 16 + Utils.fastSin(angle) * 15);
                    ctx.stroke();
                }
                
                // Center glow
                ctx.fillStyle = weaponId === 'voidBeam' ? '#cc88ff' : '#ff8888';
                ctx.beginPath();
                ctx.arc(16, 16, 4, 0, TWO_PI);
                ctx.fill();
                break;
                
            default:
                // Default orb
                ctx.fillStyle = '#666666';
                ctx.beginPath();
                ctx.arc(16, 16, 8, 0, TWO_PI);
                ctx.fill();
        }
    }
    
    /**
     * Get passive item icon
     */
    getItemIcon(itemId) {
        const key = `itemIcon_${itemId}`;
        if (!this.cache.has(key)) {
            const canvas = document.createElement('canvas');
            canvas.width = 32;
            canvas.height = 32;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            this.drawItemIcon(ctx, itemId);
            this.cache.set(key, canvas);
        }
        return this.cache.get(key);
    }
    
    /**
     * Draw passive item icon
     */
    drawItemIcon(ctx, itemId) {
        const s = 32;
        ctx.fillStyle = '#1a1a2a';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#3a5a4a';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, s-2, s-2);
        
        switch(itemId) {
            case 'spinach':
                // Green leaf
                ctx.fillStyle = '#22aa22';
                ctx.beginPath();
                ctx.ellipse(16, 14, 8, 10, 0, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#115511';
                ctx.fillRect(15, 20, 2, 8);
                ctx.fillStyle = '#33cc33';
                ctx.fillRect(12, 12, 4, 4);
                break;
                
            case 'armor':
                // Shield
                ctx.fillStyle = '#888899';
                ctx.beginPath();
                ctx.moveTo(16, 6);
                ctx.lineTo(26, 10);
                ctx.lineTo(24, 24);
                ctx.lineTo(16, 28);
                ctx.lineTo(8, 24);
                ctx.lineTo(6, 10);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#aaaacc';
                ctx.fillRect(14, 10, 4, 10);
                ctx.fillRect(10, 14, 12, 4);
                break;
                
            case 'hollowHeart':
                // Broken heart
                ctx.fillStyle = '#880044';
                ctx.beginPath();
                ctx.arc(11, 12, 6, 0, TWO_PI);
                ctx.arc(21, 12, 6, 0, TWO_PI);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(5, 14);
                ctx.lineTo(16, 28);
                ctx.lineTo(27, 14);
                ctx.fill();
                ctx.fillStyle = '#1a1a2a';
                ctx.fillRect(14, 10, 4, 14);
                break;
                
            case 'pummarola':
                // Tomato
                ctx.fillStyle = '#cc3322';
                ctx.beginPath();
                ctx.arc(16, 18, 10, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#44aa44';
                ctx.fillRect(14, 6, 4, 6);
                ctx.fillRect(10, 8, 4, 3);
                ctx.fillRect(18, 8, 4, 3);
                break;
                
            case 'emptyTome':
                // Book
                ctx.fillStyle = '#8b4513';
                ctx.fillRect(8, 8, 16, 18);
                ctx.fillStyle = '#d4c4a8';
                ctx.fillRect(10, 10, 12, 14);
                ctx.fillStyle = '#654321';
                ctx.fillRect(15, 8, 2, 18);
                break;
                
            case 'candelabrador':
                // Candle
                ctx.fillStyle = '#ffd700';
                ctx.fillRect(14, 8, 4, 4);
                ctx.fillStyle = '#ff6600';
                ctx.beginPath();
                ctx.arc(16, 6, 3, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#c8a870';
                ctx.fillRect(12, 12, 8, 14);
                ctx.fillStyle = '#a08050';
                ctx.fillRect(10, 24, 12, 4);
                break;
                
            case 'bracer':
                // Arm guard
                ctx.fillStyle = '#8b4513';
                ctx.fillRect(10, 10, 12, 16);
                ctx.fillStyle = '#c8a870';
                ctx.fillRect(12, 12, 8, 12);
                ctx.fillStyle = '#ffd700';
                ctx.fillRect(10, 18, 12, 4);
                break;
                
            case 'spellbinder':
                // Magic beads
                ctx.fillStyle = '#4422aa';
                for (let i = 0; i < 8; i++) {
                    const angle = i * Math.PI / 4;
                    ctx.beginPath();
                    ctx.arc(16 + Utils.fastCos(angle) * 8, 16 + Utils.fastSin(angle) * 8, 3, 0, TWO_PI);
                    ctx.fill();
                }
                ctx.fillStyle = '#8844ff';
                ctx.beginPath();
                ctx.arc(16, 16, 4, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'duplicator':
                // Double circles
                ctx.fillStyle = '#4488cc';
                ctx.beginPath();
                ctx.arc(12, 16, 6, 0, TWO_PI);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(20, 16, 6, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#66aaee';
                ctx.beginPath();
                ctx.arc(12, 14, 2, 0, TWO_PI);
                ctx.arc(20, 14, 2, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'wings':
                // Wings
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(16, 16);
                ctx.lineTo(4, 8);
                ctx.lineTo(6, 20);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(16, 16);
                ctx.lineTo(28, 8);
                ctx.lineTo(26, 20);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#cccccc';
                ctx.fillRect(14, 12, 4, 12);
                break;
                
            case 'attractorb':
                // Magnet
                ctx.fillStyle = '#cc2222';
                ctx.fillRect(6, 10, 8, 16);
                ctx.fillStyle = '#2222cc';
                ctx.fillRect(18, 10, 8, 16);
                ctx.fillStyle = '#888888';
                ctx.fillRect(8, 8, 4, 4);
                ctx.fillRect(20, 8, 4, 4);
                ctx.fillRect(12, 10, 8, 4);
                break;
                
            case 'clover':
                // Four leaf clover
                ctx.fillStyle = '#22aa22';
                ctx.beginPath();
                ctx.arc(12, 12, 5, 0, TWO_PI);
                ctx.arc(20, 12, 5, 0, TWO_PI);
                ctx.arc(12, 20, 5, 0, TWO_PI);
                ctx.arc(20, 20, 5, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#115511';
                ctx.fillRect(15, 22, 2, 8);
                break;
                
            case 'crown':
                // Crown
                ctx.fillStyle = '#ffd700';
                ctx.fillRect(6, 18, 20, 8);
                ctx.fillRect(6, 12, 4, 8);
                ctx.fillRect(14, 8, 4, 12);
                ctx.fillRect(22, 12, 4, 8);
                ctx.fillStyle = '#ff0000';
                ctx.beginPath();
                ctx.arc(8, 10, 3, 0, TWO_PI);
                ctx.arc(16, 6, 3, 0, TWO_PI);
                ctx.arc(24, 10, 3, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'stoneMask':
                // Mask
                ctx.fillStyle = '#888888';
                ctx.beginPath();
                ctx.ellipse(16, 16, 10, 12, 0, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#1a1a2a';
                ctx.beginPath();
                ctx.ellipse(11, 14, 3, 4, 0, 0, TWO_PI);
                ctx.ellipse(21, 14, 3, 4, 0, 0, TWO_PI);
                ctx.fill();
                ctx.fillRect(12, 22, 8, 2);
                break;
                
            case 'skullOManic':
                // Skull
                ctx.fillStyle = '#e8e0d0';
                ctx.beginPath();
                ctx.arc(16, 14, 10, 0, TWO_PI);
                ctx.fill();
                ctx.fillRect(12, 20, 8, 6);
                ctx.fillStyle = '#1a1a2a';
                ctx.beginPath();
                ctx.ellipse(12, 12, 3, 4, 0, 0, TWO_PI);
                ctx.ellipse(20, 12, 3, 4, 0, 0, TWO_PI);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(16, 16);
                ctx.lineTo(14, 20);
                ctx.lineTo(18, 20);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'tiragisu':
                // Cake
                ctx.fillStyle = '#d4a870';
                ctx.fillRect(8, 16, 16, 10);
                ctx.fillStyle = '#f0e0c0';
                ctx.fillRect(8, 12, 16, 6);
                ctx.fillStyle = '#8b4513';
                ctx.fillRect(10, 8, 12, 6);
                ctx.fillStyle = '#ff6600';
                ctx.fillRect(15, 4, 2, 6);
                ctx.fillStyle = '#ffff00';
                ctx.fillRect(14, 2, 4, 3);
                break;
            
            // ===== POWERUPS =====
            case 'might':
                // Sword/power
                ctx.fillStyle = '#cc4444';
                ctx.beginPath();
                ctx.moveTo(16, 4);
                ctx.lineTo(22, 16);
                ctx.lineTo(16, 14);
                ctx.lineTo(10, 16);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#8b4513';
                ctx.fillRect(14, 14, 4, 12);
                ctx.fillStyle = '#ffd700';
                ctx.fillRect(10, 14, 12, 4);
                break;
                
            case 'maxHealth':
                // Red heart
                ctx.fillStyle = '#ff2222';
                ctx.beginPath();
                ctx.arc(11, 14, 6, 0, TWO_PI);
                ctx.arc(21, 14, 6, 0, TWO_PI);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(5, 16);
                ctx.lineTo(16, 28);
                ctx.lineTo(27, 16);
                ctx.fill();
                break;
                
            case 'recovery':
                // Green cross
                ctx.fillStyle = '#22cc44';
                ctx.fillRect(12, 6, 8, 20);
                ctx.fillRect(6, 12, 20, 8);
                ctx.fillStyle = '#88ff88';
                ctx.fillRect(14, 8, 4, 4);
                break;
                
            case 'cooldown':
                // Clock
                ctx.fillStyle = '#4488cc';
                ctx.beginPath();
                ctx.arc(16, 16, 12, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(16, 16, 10, 0, TWO_PI);
                ctx.fill();
                ctx.strokeStyle = '#1a1a2a';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(16, 16);
                ctx.lineTo(16, 8);
                ctx.moveTo(16, 16);
                ctx.lineTo(22, 16);
                ctx.stroke();
                break;
                
            case 'area':
                // Expanding circle
                ctx.strokeStyle = '#4488ff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(16, 16, 6, 0, TWO_PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(16, 16, 10, 0, TWO_PI);
                ctx.stroke();
                ctx.fillStyle = '#4488ff';
                ctx.beginPath();
                ctx.arc(16, 16, 3, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'speed':
                // Running shoe
                ctx.fillStyle = '#cc6633';
                ctx.fillRect(6, 16, 20, 8);
                ctx.fillRect(4, 20, 6, 6);
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(8, 14, 12, 4);
                ctx.fillStyle = '#44aaff';
                ctx.beginPath();
                ctx.moveTo(22, 12);
                ctx.lineTo(28, 16);
                ctx.lineTo(22, 20);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'duration':
                // Hourglass
                ctx.fillStyle = '#ffd700';
                ctx.fillRect(8, 4, 16, 4);
                ctx.fillRect(8, 24, 16, 4);
                ctx.fillStyle = '#cc9900';
                ctx.beginPath();
                ctx.moveTo(10, 8);
                ctx.lineTo(16, 16);
                ctx.lineTo(22, 8);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(10, 24);
                ctx.lineTo(16, 16);
                ctx.lineTo(22, 24);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#ffeeaa';
                ctx.fillRect(14, 20, 4, 4);
                break;
                
            case 'amount':
                // Multiple projectiles
                ctx.fillStyle = '#ff6600';
                ctx.beginPath();
                ctx.arc(10, 12, 4, 0, TWO_PI);
                ctx.arc(22, 12, 4, 0, TWO_PI);
                ctx.arc(16, 22, 4, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#ffaa00';
                ctx.beginPath();
                ctx.arc(10, 11, 2, 0, TWO_PI);
                ctx.arc(22, 11, 2, 0, TWO_PI);
                ctx.arc(16, 21, 2, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'luck':
                // Four-leaf clover
                ctx.fillStyle = '#22aa22';
                ctx.beginPath();
                ctx.arc(12, 12, 5, 0, TWO_PI);
                ctx.arc(20, 12, 5, 0, TWO_PI);
                ctx.arc(12, 20, 5, 0, TWO_PI);
                ctx.arc(20, 20, 5, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#115511';
                ctx.fillRect(15, 22, 2, 8);
                break;
                
            case 'growth':
                // Arrow up
                ctx.fillStyle = '#22cc44';
                ctx.beginPath();
                ctx.moveTo(16, 4);
                ctx.lineTo(26, 16);
                ctx.lineTo(20, 16);
                ctx.lineTo(20, 28);
                ctx.lineTo(12, 28);
                ctx.lineTo(12, 16);
                ctx.lineTo(6, 16);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'greed':
                // Gold coin
                ctx.fillStyle = '#ffd700';
                ctx.beginPath();
                ctx.arc(16, 16, 12, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#cc9900';
                ctx.beginPath();
                ctx.arc(16, 16, 8, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#ffee00';
                ctx.fillRect(14, 10, 4, 12);
                break;
                
            case 'magnet':
                // Magnet
                ctx.fillStyle = '#cc2222';
                ctx.fillRect(6, 8, 8, 18);
                ctx.fillStyle = '#2222cc';
                ctx.fillRect(18, 8, 8, 18);
                ctx.fillStyle = '#888888';
                ctx.fillRect(8, 6, 4, 4);
                ctx.fillRect(20, 6, 4, 4);
                ctx.fillRect(12, 8, 8, 4);
                break;
                
            case 'revival':
                // Star/sparkle
                ctx.fillStyle = '#ffdd44';
                ctx.beginPath();
                for (let i = 0; i < 5; i++) {
                    const angle = (i * 4 * Math.PI / 5) - Math.PI / 2;
                    const x = 16 + Utils.fastCos(angle) * 12;
                    const y = 16 + Utils.fastSin(angle) * 12;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(16, 16, 4, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'reroll':
                // Dice
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(6, 6, 20, 20);
                ctx.fillStyle = '#1a1a2a';
                ctx.strokeStyle = '#1a1a2a';
                ctx.lineWidth = 1;
                ctx.strokeRect(6, 6, 20, 20);
                ctx.beginPath();
                ctx.arc(11, 11, 2, 0, TWO_PI);
                ctx.arc(21, 11, 2, 0, TWO_PI);
                ctx.arc(16, 16, 2, 0, TWO_PI);
                ctx.arc(11, 21, 2, 0, TWO_PI);
                ctx.arc(21, 21, 2, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'skip':
                // Fast forward arrows
                ctx.fillStyle = '#4488ff';
                ctx.beginPath();
                ctx.moveTo(6, 8);
                ctx.lineTo(18, 16);
                ctx.lineTo(6, 24);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(14, 8);
                ctx.lineTo(26, 16);
                ctx.lineTo(14, 24);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'banish':
                // X / ban symbol
                ctx.strokeStyle = '#cc2222';
                ctx.lineWidth = 4;
                ctx.beginPath();
                ctx.arc(16, 16, 10, 0, TWO_PI);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(10, 10);
                ctx.lineTo(22, 22);
                ctx.stroke();
                break;
                
            default:
                // Default gem
                ctx.fillStyle = '#8844ff';
                ctx.beginPath();
                ctx.moveTo(16, 4);
                ctx.lineTo(26, 16);
                ctx.lineTo(16, 28);
                ctx.lineTo(6, 16);
                ctx.closePath();
                ctx.fill();
        }
    }
    
    /**
     * Get character icon for UI
     */
    getCharacterIcon(charId) {
        const key = `charIcon_${charId}`;
        if (!this.cache.has(key)) {
            const canvas = document.createElement('canvas');
            canvas.width = 48;
            canvas.height = 48;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            
            // Draw hero sprite scaled up
            const heroSprite = this.getHeroSprite(charId);
            if (heroSprite) {
                ctx.drawImage(heroSprite, 0, 0, 48, 48);
            } else {
                // Default
                ctx.fillStyle = '#4a3060';
                ctx.beginPath();
                ctx.arc(24, 20, 12, 0, TWO_PI);
                ctx.fill();
                ctx.fillRect(16, 28, 16, 16);
            }
            
            this.cache.set(key, canvas);
        }
        return this.cache.get(key);
    }
    
    /**
     * Get UI icon (generic icons like gold, hp, etc)
     */
    getUIIcon(iconType) {
        const key = `uiIcon_${iconType}`;
        if (!this.cache.has(key)) {
            const canvas = document.createElement('canvas');
            canvas.width = 24;
            canvas.height = 24;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            this.drawUIIcon(ctx, iconType);
            this.cache.set(key, canvas);
        }
        return this.cache.get(key);
    }
    
    /**
     * Draw UI icons
     */
    drawUIIcon(ctx, iconType) {
        switch(iconType) {
            case 'gold':
                // Gold coin
                ctx.fillStyle = '#ffd700';
                ctx.beginPath();
                ctx.arc(12, 12, 10, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#cc9900';
                ctx.beginPath();
                ctx.arc(12, 12, 6, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#ffee00';
                ctx.fillRect(10, 8, 4, 8);
                break;
                
            case 'skull':
                // Skull for kills
                ctx.fillStyle = '#e8e0d0';
                ctx.beginPath();
                ctx.arc(12, 10, 8, 0, TWO_PI);
                ctx.fill();
                ctx.fillRect(8, 16, 8, 6);
                ctx.fillStyle = '#1a1a2a';
                ctx.beginPath();
                ctx.arc(9, 9, 2, 0, TWO_PI);
                ctx.arc(15, 9, 2, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'heart':
                // Health heart
                ctx.fillStyle = '#ff2222';
                ctx.beginPath();
                ctx.arc(8, 10, 5, 0, TWO_PI);
                ctx.arc(16, 10, 5, 0, TWO_PI);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(3, 12);
                ctx.lineTo(12, 22);
                ctx.lineTo(21, 12);
                ctx.fill();
                break;
                
            case 'star':
                // XP star
                ctx.fillStyle = '#44aaff';
                ctx.beginPath();
                for (let i = 0; i < 5; i++) {
                    const angle = (i * 4 * Math.PI / 5) - Math.PI / 2;
                    const x = 12 + Utils.fastCos(angle) * 10;
                    const y = 12 + Utils.fastSin(angle) * 10;
                    if (i === 0) ctx.moveTo(x, y);
                    else ctx.lineTo(x, y);
                }
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'pause':
                // Pause icon
                ctx.fillStyle = '#ffffff';
                ctx.fillRect(6, 4, 4, 16);
                ctx.fillRect(14, 4, 4, 16);
                break;
                
            case 'play':
                // Play icon
                ctx.fillStyle = '#22cc22';
                ctx.beginPath();
                ctx.moveTo(6, 4);
                ctx.lineTo(20, 12);
                ctx.lineTo(6, 20);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'home':
                // Home icon
                ctx.fillStyle = '#8b4513';
                ctx.fillRect(6, 12, 12, 10);
                ctx.fillStyle = '#cc6633';
                ctx.beginPath();
                ctx.moveTo(12, 4);
                ctx.lineTo(22, 12);
                ctx.lineTo(2, 12);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#1a1a2a';
                ctx.fillRect(10, 16, 4, 6);
                break;
                
            case 'retry':
                // Retry arrow
                ctx.strokeStyle = '#44aaff';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(12, 12, 8, 0.5, Math.PI * 1.5);
                ctx.stroke();
                ctx.fillStyle = '#44aaff';
                ctx.beginPath();
                ctx.moveTo(16, 4);
                ctx.lineTo(22, 8);
                ctx.lineTo(16, 12);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'chest':
                // Chest
                ctx.fillStyle = '#8b4513';
                ctx.fillRect(4, 10, 16, 12);
                ctx.fillStyle = '#654321';
                ctx.fillRect(4, 8, 16, 4);
                ctx.fillStyle = '#ffd700';
                ctx.fillRect(10, 14, 4, 4);
                break;
                
            case 'level':
                // Level up arrow
                ctx.fillStyle = '#ffd700';
                ctx.beginPath();
                ctx.moveTo(12, 2);
                ctx.lineTo(20, 12);
                ctx.lineTo(16, 12);
                ctx.lineTo(16, 22);
                ctx.lineTo(8, 22);
                ctx.lineTo(8, 12);
                ctx.lineTo(4, 12);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'wave':
                // Wave icon
                ctx.strokeStyle = '#ff6600';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(4, 16);
                ctx.quadraticCurveTo(8, 8, 12, 16);
                ctx.quadraticCurveTo(16, 24, 20, 16);
                ctx.stroke();
                break;
                
            case 'boss':
                // Boss skull with crown
                ctx.fillStyle = '#ffd700';
                ctx.fillRect(6, 2, 12, 4);
                ctx.fillRect(6, 2, 2, 6);
                ctx.fillRect(11, 2, 2, 6);
                ctx.fillRect(16, 2, 2, 6);
                ctx.fillStyle = '#880000';
                ctx.beginPath();
                ctx.arc(12, 14, 8, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#ffff00';
                ctx.beginPath();
                ctx.arc(9, 12, 2, 0, TWO_PI);
                ctx.arc(15, 12, 2, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'achievement':
                // Trophy
                ctx.fillStyle = '#ffd700';
                ctx.beginPath();
                ctx.arc(12, 10, 8, Math.PI, 0);
                ctx.fill();
                ctx.fillRect(8, 10, 8, 6);
                ctx.fillStyle = '#cc9900';
                ctx.fillRect(10, 16, 4, 4);
                ctx.fillRect(6, 20, 12, 2);
                break;
                
            default:
                // Default circle
                ctx.fillStyle = '#888888';
                ctx.beginPath();
                ctx.arc(12, 12, 8, 0, TWO_PI);
                ctx.fill();
        }
    }
    
    /**
     * Get artifact icon
     */
    getArtifactIcon(artifactId) {
        const key = `artifactIcon_${artifactId}`;
        if (!this.cache.has(key)) {
            const canvas = document.createElement('canvas');
            canvas.width = 32;
            canvas.height = 32;
            const ctx = canvas.getContext('2d');
            ctx.imageSmoothingEnabled = false;
            this.drawArtifactIcon(ctx, artifactId);
            this.cache.set(key, canvas);
        }
        return this.cache.get(key);
    }
    
    /**
     * Draw artifact icons
     */
    drawArtifactIcon(ctx, artifactId) {
        const s = 32;
        // Gold border for artifacts
        ctx.fillStyle = '#1a1520';
        ctx.fillRect(0, 0, s, s);
        ctx.strokeStyle = '#ffd700';
        ctx.lineWidth = 2;
        ctx.strokeRect(1, 1, s-2, s-2);
        
        switch(artifactId) {
            case 'chaosOrb':
                // Swirling orb
                ctx.fillStyle = '#8844ff';
                ctx.beginPath();
                ctx.arc(16, 16, 10, 0, TWO_PI);
                ctx.fill();
                ctx.strokeStyle = '#ff44ff';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(16, 16, 6, 0, Math.PI);
                ctx.arc(16, 16, 6, Math.PI, TWO_PI);
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(14, 14, 2, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'skullOfSacrifice':
                // Red skull
                ctx.fillStyle = '#cc0000';
                ctx.beginPath();
                ctx.arc(16, 14, 10, 0, TWO_PI);
                ctx.fill();
                ctx.fillRect(12, 20, 8, 6);
                ctx.fillStyle = '#1a1a2a';
                ctx.beginPath();
                ctx.ellipse(12, 12, 3, 4, 0, 0, TWO_PI);
                ctx.ellipse(20, 12, 3, 4, 0, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'timeWatch':
                // Pocket watch
                ctx.fillStyle = '#ffd700';
                ctx.beginPath();
                ctx.arc(16, 16, 12, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#fffff0';
                ctx.beginPath();
                ctx.arc(16, 16, 10, 0, TWO_PI);
                ctx.fill();
                ctx.strokeStyle = '#1a1a2a';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(16, 16);
                ctx.lineTo(16, 8);
                ctx.moveTo(16, 16);
                ctx.lineTo(22, 16);
                ctx.stroke();
                break;
                
            case 'vampireFang':
                // Fang
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.moveTo(16, 6);
                ctx.lineTo(22, 26);
                ctx.lineTo(16, 22);
                ctx.lineTo(10, 26);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#cc0000';
                ctx.fillRect(14, 22, 4, 4);
                break;
                
            case 'phoenixFeather':
                // Orange feather
                ctx.fillStyle = '#ff6600';
                ctx.beginPath();
                ctx.moveTo(16, 4);
                ctx.quadraticCurveTo(26, 12, 20, 28);
                ctx.lineTo(16, 24);
                ctx.lineTo(12, 28);
                ctx.quadraticCurveTo(6, 12, 16, 4);
                ctx.fill();
                ctx.fillStyle = '#ffff00';
                ctx.fillRect(15, 8, 2, 16);
                break;
                
            case 'dragonHeart':
                // Flaming heart
                ctx.fillStyle = '#ff4400';
                ctx.beginPath();
                ctx.arc(11, 14, 6, 0, TWO_PI);
                ctx.arc(21, 14, 6, 0, TWO_PI);
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(5, 16);
                ctx.lineTo(16, 28);
                ctx.lineTo(27, 16);
                ctx.fill();
                ctx.fillStyle = '#ffff00';
                ctx.beginPath();
                ctx.arc(16, 16, 4, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'shadowCloak':
                // Dark cloak
                ctx.fillStyle = '#2a1a30';
                ctx.beginPath();
                ctx.moveTo(16, 4);
                ctx.lineTo(26, 10);
                ctx.lineTo(24, 28);
                ctx.lineTo(8, 28);
                ctx.lineTo(6, 10);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#ff44ff';
                ctx.beginPath();
                ctx.arc(12, 14, 2, 0, TWO_PI);
                ctx.arc(20, 14, 2, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'thunderStone':
                // Lightning stone
                ctx.fillStyle = '#888899';
                ctx.beginPath();
                ctx.moveTo(16, 4);
                ctx.lineTo(26, 20);
                ctx.lineTo(16, 16);
                ctx.lineTo(6, 20);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#ffff00';
                ctx.beginPath();
                ctx.moveTo(14, 10);
                ctx.lineTo(18, 16);
                ctx.lineTo(14, 16);
                ctx.lineTo(18, 24);
                ctx.lineTo(16, 18);
                ctx.lineTo(12, 18);
                ctx.closePath();
                ctx.fill();
                break;
                
            case 'magneticCore':
                // Magnet core
                ctx.fillStyle = '#cc2222';
                ctx.beginPath();
                ctx.arc(16, 16, 12, 0, Math.PI);
                ctx.fill();
                ctx.fillStyle = '#2222cc';
                ctx.beginPath();
                ctx.arc(16, 16, 12, Math.PI, 0);
                ctx.fill();
                ctx.fillStyle = '#888888';
                ctx.beginPath();
                ctx.arc(16, 16, 6, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'goldenIdol':
                // Idol statue
                ctx.fillStyle = '#ffd700';
                ctx.fillRect(10, 10, 12, 18);
                ctx.beginPath();
                ctx.arc(16, 10, 6, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#cc9900';
                ctx.beginPath();
                ctx.arc(13, 9, 2, 0, TWO_PI);
                ctx.arc(19, 9, 2, 0, TWO_PI);
                ctx.fill();
                break;
                
            case 'crystalBall':
                // Crystal ball
                ctx.fillStyle = '#4488ff';
                ctx.beginPath();
                ctx.arc(16, 14, 10, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#88ccff';
                ctx.beginPath();
                ctx.arc(12, 10, 4, 0, TWO_PI);
                ctx.fill();
                ctx.fillStyle = '#8b4513';
                ctx.fillRect(10, 22, 12, 6);
                break;
                
            case 'berserkerRage':
                // Rage fist
                ctx.fillStyle = '#cc4422';
                ctx.fillRect(10, 8, 12, 16);
                ctx.fillRect(8, 12, 4, 8);
                ctx.fillRect(20, 12, 4, 8);
                ctx.fillStyle = '#ffff00';
                ctx.beginPath();
                ctx.arc(13, 6, 2, 0, TWO_PI);
                ctx.arc(19, 6, 2, 0, TWO_PI);
                ctx.fill();
                break;
                
            default:
                // Default artifact orb
                ctx.fillStyle = '#aa66ff';
                ctx.beginPath();
                ctx.arc(16, 16, 10, 0, TWO_PI);
                ctx.fill();
        }
    }
    
    /**
     * Получение спрайта интерактивного объекта
     */
    getInteractiveSprite(type, state = 0) {
        const key = `interactive_${type}_${state}`;
        if (!this.cache.has(key)) {
            const sprite = INTERACTIVE_SPRITES[type];
            if (sprite) {
                const canvas = document.createElement('canvas');
                canvas.width = SPRITE_SIZE;
                canvas.height = SPRITE_SIZE;
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingEnabled = false;
                sprite.draw(ctx, SPRITE_SIZE, state);
                this.cache.set(key, canvas);
            }
        }
        return this.cache.get(key);
    }
}

// ===== EVENT SPRITES - 16-BIT PIXEL ART =====
const EVENT_SPRITES = {
    // Алтарь Силы - меч
    shrine_might: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#444';
            ctx.fillRect(14, 4, 4, 20);
            ctx.fillStyle = '#888';
            ctx.fillRect(15, 5, 2, 18);
            ctx.fillStyle = '#666';
            ctx.fillRect(8, 20, 16, 4);
            ctx.fillRect(10, 24, 12, 4);
            ctx.fillStyle = '#ff6644';
            ctx.fillRect(15, 6, 2, 4);
        }
    },
    // Алтарь Скорости - крыло
    shrine_speed: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#44aaff';
            ctx.beginPath();
            ctx.moveTo(8, 24);
            ctx.lineTo(24, 8);
            ctx.lineTo(28, 12);
            ctx.lineTo(16, 28);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#88ddff';
            ctx.fillRect(12, 16, 8, 4);
        }
    },
    // Алтарь Защиты - щит
    shrine_armor: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#555';
            ctx.fillRect(8, 6, 16, 20);
            ctx.fillStyle = '#88ff88';
            ctx.fillRect(10, 8, 12, 16);
            ctx.fillStyle = '#44aa44';
            ctx.fillRect(14, 10, 4, 12);
            ctx.fillRect(12, 14, 8, 4);
        }
    },
    // Алтарь Удачи - клевер
    shrine_luck: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#228822';
            ctx.beginPath();
            ctx.arc(12, 12, 5, 0, TWO_PI);
            ctx.arc(20, 12, 5, 0, TWO_PI);
            ctx.arc(16, 8, 5, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#44aa44';
            ctx.fillRect(15, 16, 2, 10);
        }
    },
    // Источник жизни - сердце
    healing_pool: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#44ff88';
            ctx.beginPath();
            ctx.arc(11, 12, 5, 0, TWO_PI);
            ctx.arc(21, 12, 5, 0, TWO_PI);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(6, 14);
            ctx.lineTo(16, 28);
            ctx.lineTo(26, 14);
            ctx.fill();
            ctx.fillStyle = '#88ffaa';
            ctx.fillRect(13, 10, 2, 2);
        }
    },
    // Куча золота - монеты
    gold_pile: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#aa7722';
            ctx.beginPath();
            ctx.arc(12, 20, 6, 0, TWO_PI);
            ctx.arc(20, 20, 6, 0, TWO_PI);
            ctx.arc(16, 14, 6, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#ffcc00';
            ctx.beginPath();
            ctx.arc(12, 19, 4, 0, TWO_PI);
            ctx.arc(20, 19, 4, 0, TWO_PI);
            ctx.arc(16, 13, 4, 0, TWO_PI);
            ctx.fill();
        }
    },
    // Ловушка - шипы
    trap_spike: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#aa4444';
            for (let i = 0; i < 3; i++) {
                const x = 8 + i * 8;
                ctx.beginPath();
                ctx.moveTo(x, 24);
                ctx.lineTo(x + 4, 8);
                ctx.lineTo(x + 8, 24);
                ctx.closePath();
                ctx.fill();
            }
            ctx.fillStyle = '#ff6666';
            ctx.fillRect(10, 10, 2, 4);
            ctx.fillRect(18, 10, 2, 4);
        }
    },
    // Загадочный ящик - коробка с "?"
    mystery_box: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#3a1848';
            ctx.fillRect(6, 8, 20, 18);
            ctx.fillStyle = '#6a3080';
            ctx.fillRect(8, 10, 16, 14);
            ctx.fillStyle = '#9a50b0';
            ctx.fillRect(10, 12, 12, 4);
            // Вопросительный знак пиксельный
            ctx.fillStyle = '#ffcc00';
            ctx.fillRect(13, 14, 6, 2);
            ctx.fillRect(17, 16, 2, 4);
            ctx.fillRect(13, 18, 6, 2);
            ctx.fillRect(13, 20, 2, 2);
            ctx.fillRect(15, 24, 2, 2);
        }
    }
};

// ===== HUD ICONS - PIXEL ART =====
const HUD_ICONS = {
    skull: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#f0f0e0';
            ctx.fillRect(8, 6, 16, 14);
            ctx.fillRect(6, 10, 4, 8);
            ctx.fillRect(22, 10, 4, 8);
            ctx.fillRect(10, 20, 12, 6);
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(10, 10, 4, 5);
            ctx.fillRect(18, 10, 4, 5);
            ctx.fillRect(15, 16, 2, 3);
            ctx.fillRect(12, 22, 2, 4);
            ctx.fillRect(16, 22, 2, 4);
            ctx.fillRect(20, 22, 2, 4);
        }
    },
    lightning: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#ffdd00';
            ctx.beginPath();
            ctx.moveTo(18, 4);
            ctx.lineTo(10, 16);
            ctx.lineTo(16, 16);
            ctx.lineTo(12, 28);
            ctx.lineTo(24, 14);
            ctx.lineTo(18, 14);
            ctx.lineTo(22, 4);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#ffff88';
            ctx.fillRect(16, 8, 2, 4);
        }
    }
};

// ===== ARTIFACT SPRITES - PIXEL ART =====
const ARTIFACT_SPRITES = {
    chaosOrb: { draw: (ctx) => { ctx.fillStyle = '#9944ff'; ctx.beginPath(); ctx.arc(16, 16, 10, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#cc88ff'; ctx.beginPath(); ctx.arc(14, 14, 4, 0, Math.PI*2); ctx.fill(); }},
    skullOfSacrifice: { draw: (ctx) => { ctx.fillStyle = '#e0d0c0'; ctx.fillRect(9, 8, 14, 12); ctx.fillRect(7, 12, 4, 6); ctx.fillRect(21, 12, 4, 6); ctx.fillRect(11, 20, 10, 5); ctx.fillStyle = '#1a1a1a'; ctx.fillRect(11, 11, 3, 4); ctx.fillRect(18, 11, 3, 4); ctx.fillRect(13, 22, 2, 3); ctx.fillRect(17, 22, 2, 3); }},
    timeWatch: { draw: (ctx) => { ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.arc(16, 16, 11, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#f5f5dc'; ctx.beginPath(); ctx.arc(16, 16, 8, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#1a1a1a'; ctx.fillRect(15, 10, 2, 7); ctx.fillRect(15, 15, 6, 2); }},
    vampireFang: { draw: (ctx) => { ctx.fillStyle = '#e8e0d0'; ctx.beginPath(); ctx.moveTo(12, 8); ctx.lineTo(16, 26); ctx.lineTo(20, 8); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#aa2020'; ctx.fillRect(15, 22, 2, 4); }},
    phoenixFeather: { draw: (ctx) => { ctx.fillStyle = '#ff4400'; ctx.beginPath(); ctx.moveTo(16, 6); ctx.bezierCurveTo(8, 12, 10, 26, 16, 28); ctx.bezierCurveTo(22, 26, 24, 12, 16, 6); ctx.fill(); ctx.fillStyle = '#ffaa00'; ctx.fillRect(14, 10, 4, 10); }},
    dragonHeart: { draw: (ctx) => { ctx.fillStyle = '#cc2200'; ctx.beginPath(); ctx.arc(12, 12, 6, 0, Math.PI*2); ctx.arc(20, 12, 6, 0, Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.moveTo(6, 14); ctx.lineTo(16, 28); ctx.lineTo(26, 14); ctx.fill(); ctx.fillStyle = '#ff6600'; ctx.fillRect(14, 16, 4, 4); }},
    shadowCloak: { draw: (ctx) => { ctx.fillStyle = '#1a1a2a'; ctx.fillRect(8, 6, 16, 20); ctx.fillStyle = '#333344'; ctx.fillRect(10, 8, 12, 16); ctx.fillStyle = '#444466'; ctx.fillRect(12, 10, 8, 4); }},
    thunderstone: { draw: (ctx) => { ctx.fillStyle = '#444455'; ctx.fillRect(8, 12, 16, 14); ctx.fillRect(10, 10, 12, 4); ctx.fillStyle = '#ffdd00'; ctx.beginPath(); ctx.moveTo(18, 10); ctx.lineTo(14, 18); ctx.lineTo(17, 18); ctx.lineTo(14, 26); ctx.lineTo(20, 16); ctx.lineTo(17, 16); ctx.closePath(); ctx.fill(); }},
    magneticCore: { draw: (ctx) => { ctx.fillStyle = '#cc3333'; ctx.fillRect(8, 10, 6, 12); ctx.fillStyle = '#3333cc'; ctx.fillRect(18, 10, 6, 12); ctx.fillStyle = '#888888'; ctx.fillRect(14, 12, 4, 8); }},
    goldenIdol: { draw: (ctx) => { ctx.fillStyle = '#b8860b'; ctx.fillRect(10, 6, 12, 8); ctx.fillRect(8, 14, 16, 12); ctx.fillStyle = '#ffd700'; ctx.fillRect(12, 8, 8, 4); ctx.fillRect(10, 16, 12, 8); }},
    crystalBall: { draw: (ctx) => { ctx.fillStyle = '#3366ff'; ctx.beginPath(); ctx.arc(16, 14, 10, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#88aaff'; ctx.beginPath(); ctx.arc(13, 11, 4, 0, Math.PI*2); ctx.fill(); ctx.fillStyle = '#444'; ctx.fillRect(10, 24, 12, 4); }},
    berserkerRage: { draw: (ctx) => { ctx.fillStyle = '#cc2200'; ctx.fillRect(8, 8, 16, 16); ctx.fillStyle = '#ff4400'; ctx.fillRect(10, 10, 12, 12); ctx.fillStyle = '#ffff00'; ctx.fillRect(12, 14, 3, 6); ctx.fillRect(17, 14, 3, 6); ctx.fillRect(14, 18, 4, 2); }}
};

// ===== NOTIFICATION ICONS - 32x32 PIXEL ART =====
const NOTIFICATION_ICONS = {
    // Хрустальный шар (Chaos)
    chaos: {
        draw: (ctx, size) => {
            // Подставка
            ctx.fillStyle = '#8B4513';
            ctx.fillRect(10, 26, 12, 4);
            ctx.fillStyle = '#A0522D';
            ctx.fillRect(12, 24, 8, 4);
            
            // Шар
            const gradient = ctx.createRadialGradient(16, 14, 2, 16, 14, 12);
            gradient.addColorStop(0, '#cc88ff');
            gradient.addColorStop(0.5, '#9944cc');
            gradient.addColorStop(1, '#551188');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(16, 14, 11, 0, TWO_PI);
            ctx.fill();
            
            // Блик
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.beginPath();
            ctx.arc(12, 10, 3, 0, TWO_PI);
            ctx.fill();
        }
    },
    // Джекпот (слот машина)
    jackpot: {
        draw: (ctx, size) => {
            // Корпус
            ctx.fillStyle = '#aa2222';
            ctx.fillRect(6, 6, 20, 20);
            ctx.fillStyle = '#cc4444';
            ctx.fillRect(8, 8, 16, 16);
            
            // Символы 777
            ctx.fillStyle = '#ffd700';
            ctx.font = 'bold 10px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('777', 16, 19);
            
            // Рамка
            ctx.strokeStyle = '#ffd700';
            ctx.lineWidth = 2;
            ctx.strokeRect(8, 8, 16, 16);
        }
    },
    // Полное здоровье (сердце)
    heal: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#ff2266';
            ctx.beginPath();
            ctx.arc(11, 12, 6, 0, TWO_PI);
            ctx.arc(21, 12, 6, 0, TWO_PI);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(5, 14);
            ctx.lineTo(16, 28);
            ctx.lineTo(27, 14);
            ctx.fill();
            
            // Блик
            ctx.fillStyle = '#ff88aa';
            ctx.beginPath();
            ctx.arc(10, 10, 2, 0, TWO_PI);
            ctx.fill();
        }
    },
    // Мега бафф (звезда)
    star: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#ffd700';
            ctx.beginPath();
            ctx.moveTo(16, 4);
            ctx.lineTo(19, 12);
            ctx.lineTo(28, 12);
            ctx.lineTo(21, 18);
            ctx.lineTo(24, 26);
            ctx.lineTo(16, 21);
            ctx.lineTo(8, 26);
            ctx.lineTo(11, 18);
            ctx.lineTo(4, 12);
            ctx.lineTo(13, 12);
            ctx.closePath();
            ctx.fill();
            
            // Внутренний блик
            ctx.fillStyle = '#ffee88';
            ctx.beginPath();
            ctx.arc(16, 14, 4, 0, TWO_PI);
            ctx.fill();
        }
    },
    // Золотой дождь (монеты)
    goldRain: {
        draw: (ctx, size) => {
            // Облако золота
            ctx.fillStyle = '#ffd700';
            ctx.beginPath();
            ctx.arc(10, 10, 6, 0, TWO_PI);
            ctx.arc(22, 10, 6, 0, TWO_PI);
            ctx.arc(16, 8, 7, 0, TWO_PI);
            ctx.fill();
            
            // Падающие монеты
            ctx.fillStyle = '#ffaa00';
            ctx.beginPath();
            ctx.arc(10, 20, 4, 0, TWO_PI);
            ctx.arc(16, 24, 4, 0, TWO_PI);
            ctx.arc(22, 20, 4, 0, TWO_PI);
            ctx.fill();
        }
    },
    // Пустая коробка
    empty: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#665544';
            ctx.fillRect(6, 10, 20, 16);
            ctx.fillStyle = '#887766';
            ctx.fillRect(8, 12, 16, 12);
            
            // Крышка
            ctx.fillStyle = '#554433';
            ctx.fillRect(4, 6, 24, 6);
            
            // Грустный смайл
            ctx.fillStyle = '#333';
            ctx.fillRect(12, 16, 2, 2);
            ctx.fillRect(18, 16, 2, 2);
            ctx.fillRect(12, 22, 8, 2);
        }
    },
    // Ловушка (взрыв)
    trap: {
        draw: (ctx, size) => {
            // Взрыв
            ctx.fillStyle = '#ff4400';
            ctx.beginPath();
            ctx.moveTo(16, 2);
            ctx.lineTo(20, 10);
            ctx.lineTo(28, 8);
            ctx.lineTo(22, 16);
            ctx.lineTo(30, 20);
            ctx.lineTo(22, 22);
            ctx.lineTo(24, 30);
            ctx.lineTo(16, 24);
            ctx.lineTo(8, 30);
            ctx.lineTo(10, 22);
            ctx.lineTo(2, 20);
            ctx.lineTo(10, 16);
            ctx.lineTo(4, 8);
            ctx.lineTo(12, 10);
            ctx.closePath();
            ctx.fill();
            
            // Центр
            ctx.fillStyle = '#ffff00';
            ctx.beginPath();
            ctx.arc(16, 16, 6, 0, TWO_PI);
            ctx.fill();
        }
    },
    // Синергия (шестеренки)
    synergy: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#44aaff';
            // Первая шестеренка
            ctx.beginPath();
            ctx.arc(12, 14, 8, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#2288cc';
            ctx.beginPath();
            ctx.arc(12, 14, 4, 0, TWO_PI);
            ctx.fill();
            
            // Вторая шестеренка
            ctx.fillStyle = '#ffaa00';
            ctx.beginPath();
            ctx.arc(22, 18, 6, 0, TWO_PI);
            ctx.fill();
            ctx.fillStyle = '#cc8800';
            ctx.beginPath();
            ctx.arc(22, 18, 3, 0, TWO_PI);
            ctx.fill();
        }
    },
    // Undead (череп)
    undead: {
        draw: (ctx, size) => {
            ctx.fillStyle = '#88aa88';
            ctx.fillRect(8, 6, 16, 14);
            ctx.fillRect(6, 10, 4, 8);
            ctx.fillRect(22, 10, 4, 8);
            ctx.fillRect(10, 20, 12, 6);
            ctx.fillStyle = '#1a1a1a';
            ctx.fillRect(10, 10, 4, 5);
            ctx.fillRect(18, 10, 4, 5);
            ctx.fillRect(15, 16, 2, 3);
            ctx.fillRect(12, 22, 2, 4);
            ctx.fillRect(16, 22, 2, 4);
            ctx.fillRect(20, 22, 2, 4);
            // Зеленое свечение
            ctx.fillStyle = '#44ff44';
            ctx.globalAlpha = 0.5;
            ctx.fillRect(10, 10, 4, 5);
            ctx.fillRect(18, 10, 4, 5);
            ctx.globalAlpha = 1;
        }
    },
    // Темное благословение (глаз)
    darkBlessing: {
        draw: (ctx, size) => {
            // Глаз
            ctx.fillStyle = '#220022';
            ctx.beginPath();
            ctx.ellipse(16, 16, 12, 8, 0, 0, TWO_PI);
            ctx.fill();
            
            ctx.fillStyle = '#aa0044';
            ctx.beginPath();
            ctx.arc(16, 16, 6, 0, TWO_PI);
            ctx.fill();
            
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(16, 16, 3, 0, TWO_PI);
            ctx.fill();
            
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(14, 14, 1, 0, TWO_PI);
            ctx.fill();
        }
    }
};

// Add notification icon method to SpriteManager
SpriteManager.prototype.getNotificationIcon = function(iconType) {
    const key = `notifIcon_${iconType}`;
    if (!this.cache.has(key)) {
        const canvas = document.createElement('canvas');
        canvas.width = 32;
        canvas.height = 32;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        
        const sprite = NOTIFICATION_ICONS[iconType];
        if (sprite) {
            sprite.draw(ctx, 32);
        } else {
            // Default star
            NOTIFICATION_ICONS.star.draw(ctx, 32);
        }
        this.cache.set(key, canvas);
    }
    return this.cache.get(key);
};

// Create global sprite manager
const spriteManager = new SpriteManager();
