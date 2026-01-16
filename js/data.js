// ===== VAMPIRE SURVIVORS - GAME DATA =====
// Game database - all static data
// Includes: characters, weapons, evolutions, passive items, enemies, bosses
// All stats are balanced here

/**
 * Main game data object
 * @constant {Object}
 */
const GAME_DATA = {
    // Game settings
    GAME_DURATION: 30 * 60, // 30 minutes in seconds
    BOSS_TIMES: [10 * 60, 20 * 60, 30 * 60], // 10, 20, 30 minutes
    
    // Characters
    characters: {
        antonio: {
            id: 'antonio',
            name: 'Antonio Belpaese',
            icon: '🧔',
            weapon: 'whip',
            bonus: '+10% damage every 10 levels (max +50%)',
            stats: { hp: 120, armor: 0, speed: 1, might: 1, cooldown: 1 },
            bonusEffect: (level) => ({ might: 1 + Math.min(5, Math.floor(level / 10)) * 0.1 }),
            cost: 0,
            unlocked: true
        },
        imelda: {
            id: 'imelda',
            name: 'Imelda Belpaese',
            icon: '👩',
            weapon: 'magicWand',
            bonus: '+10% XP every 5 levels (max +30%)',
            stats: { hp: 100, armor: 0, speed: 1, might: 1, cooldown: 1 },
            bonusEffect: (level) => ({ growth: 1 + Math.min(3, Math.floor(level / 5)) * 0.1 }),
            cost: 10,
            unlocked: true
        },
        pasqualina: {
            id: 'pasqualina',
            name: 'Pasqualina Belpaese',
            icon: '👧',
            weapon: 'runetracer',
            bonus: '+10% projectile speed every 5 levels (max +30%)',
            stats: { hp: 100, armor: 0, speed: 1, might: 1, cooldown: 1 },
            bonusEffect: (level) => ({ projectileSpeed: 1 + Math.min(3, Math.floor(level / 5)) * 0.1 }),
            cost: 100,
            unlocked: true
        },
        gennaro: {
            id: 'gennaro',
            name: 'Gennaro Belpaese',
            icon: '🧑',
            weapon: 'knife',
            bonus: 'Permanent +1 projectile for all weapons',
            stats: { hp: 100, armor: 0, speed: 1, might: 1, cooldown: 1, amount: 1 },
            bonusEffect: () => ({ amount: 1 }),
            cost: 500,
            unlocked: false,
            unlockCondition: 'Survive 20 minutes'
        },
        arca: {
            id: 'arca',
            name: 'Arca Ladonna',
            icon: '🧙‍♀️',
            weapon: 'fireWand',
            bonus: '-5% cooldown every 10 levels (max -15%)',
            stats: { hp: 100, armor: 0, speed: 1, might: 1, cooldown: 0.95 },
            bonusEffect: (level) => ({ cooldown: 1 - Math.min(3, Math.floor(level / 10)) * 0.05 }),
            cost: 500,
            unlocked: false,
            unlockCondition: 'Level up Fire Wand to Lv. 4'
        },
        porta: {
            id: 'porta',
            name: 'Porta Ladonna',
            icon: '⚡',
            weapon: 'lightningRing',
            bonus: '+30% area, -70% cooldown for first 30 seconds',
            stats: { hp: 100, armor: 0, speed: 1, might: 1, cooldown: 1, area: 1.3 },
            bonusEffect: (level, time) => ({ area: 1.3, cooldown: time < 30 ? 0.3 : 1 }),
            cost: 500,
            unlocked: false,
            unlockCondition: 'Level up Lightning Ring to Lv. 4'
        },
        poe: {
            id: 'poe',
            name: 'Poe Ratcho',
            icon: '🐀',
            weapon: 'garlic',
            bonus: '+25% pickup radius',
            stats: { hp: 100, armor: 0, speed: 1, might: 1, cooldown: 1, magnet: 1.25 },
            bonusEffect: () => ({ magnet: 1.25 }),
            cost: 500,
            unlocked: false,
            unlockCondition: 'Destroy 3000 skeletons'
        },
        suorClerici: {
            id: 'suorClerici',
            name: 'Suor Clerici',
            icon: '👼',
            weapon: 'santaWater',
            bonus: '+0.5 HP/s, +50% duration',
            stats: { hp: 100, armor: 0, speed: 1, might: 1, cooldown: 1, recovery: 0.5, duration: 1.5 },
            bonusEffect: () => ({ recovery: 0.5, duration: 1.5 }),
            cost: 500,
            unlocked: false,
            unlockCondition: 'Recover 1000 HP'
        },
        dommario: {
            id: 'dommario',
            name: 'Dommario',
            icon: '📖',
            weapon: 'kingBible',
            bonus: '+40% duration, +40% speed, -40% movement',
            stats: { hp: 100, armor: 0, speed: 0.6, might: 1, cooldown: 1, duration: 1.4 },
            bonusEffect: () => ({ duration: 1.4, speed: 0.6 }),
            cost: 500,
            unlocked: false,
            unlockCondition: 'Collect 5000 gold'
        },
        krochi: {
            id: 'krochi',
            name: 'Krochi Freetto',
            icon: '✝️',
            weapon: 'cross',
            bonus: '+1 revival, +30% speed',
            stats: { hp: 100, armor: 0, speed: 1.3, might: 1, cooldown: 1, revival: 1 },
            bonusEffect: () => ({ speed: 1.3, revival: 1 }),
            cost: 500,
            unlocked: false,
            unlockCondition: 'Die 100 times'
        },
        exdash: {
            id: 'exdash',
            name: 'Exdash Exiviiq',
            icon: '👾',
            weapon: 'ebonyWings',
            bonus: 'All stats reduced, but +100% luck',
            stats: { hp: 50, armor: -1, speed: 0.7, might: 0.5, cooldown: 1.5, luck: 2 },
            bonusEffect: () => ({ luck: 2 }),
            cost: 0,
            unlocked: false,
            unlockCondition: 'Code: x-x1viiq',
            secret: true
        },
        redDeath: {
            id: 'redDeath',
            name: 'Red Death',
            icon: '💀',
            weapon: 'chaosAxe',  // Специальное оружие - топоры в случайных направлениях
            bonus: '-25% Speed, Low HP, Chaos Axes fly randomly',
            stats: { hp: 50, armor: 0, speed: 0.75, might: 2, cooldown: 1.0, area: 1.5, duration: 1 },
            bonusEffect: () => ({ might: 2, area: 1.5, chaosMode: true }),
            cost: 666,
            unlocked: false,
            unlockCondition: 'Defeat Death',
            secret: true
        },
        
        // ===== NEW CHARACTERS =====
        mortis: {
            id: 'mortis',
            name: 'Mortis the Necromancer',
            icon: '🧙‍♂️',
            weapon: 'pentagram',
            bonus: 'Enemies sometimes resurrect as allies for 5 sec',
            stats: { hp: 80, armor: 0, speed: 0.9, might: 1.2, cooldown: 1, area: 1.2 },
            bonusEffect: (level) => ({ might: 1 + level * 0.02, summonChance: 0.05 + level * 0.01 }),
            cost: 300,
            unlocked: true,
            special: 'necromancer'
        },
        vampira: {
            id: 'vampira',
            name: 'Vampira',
            icon: '🧛‍♀️',
            weapon: 'garlic',
            bonus: '+15% lifesteal from damage, -50% HP',
            stats: { hp: 50, armor: 0, speed: 1.2, might: 1.1, cooldown: 0.9, lifesteal: 0.15 },
            bonusEffect: (level) => ({ lifesteal: 0.15 + level * 0.01 }),
            cost: 400,
            unlocked: true,
            special: 'vampire'
        },
        berserk: {
            id: 'berserk',
            name: 'Ragnar the Berserker',
            icon: '🪓',
            weapon: 'axe',
            bonus: 'Damage increases at low HP (up to +100% at 10% HP)',
            stats: { hp: 150, armor: 1, speed: 1.1, might: 1, cooldown: 1, area: 1.1 },
            bonusEffect: function(level) {
                return { 
                    might: 1,
                    berserkMight: true // Special flag
                };
            },
            cost: 350,
            unlocked: true,
            special: 'berserker'
        },
        luna: {
            id: 'luna',
            name: 'Luna Starweaver',
            icon: '🌙',
            weapon: 'runetracer',
            bonus: 'Projectiles bounce +2 times, +20% projectile speed',
            stats: { hp: 90, armor: 0, speed: 1, might: 0.9, cooldown: 1, projectileSpeed: 1.2, bounce: 2 },
            bonusEffect: (level) => ({ projectileSpeed: 1.2 + level * 0.02, bounce: 2 }),
            cost: 450,
            unlocked: true
        },
        tank: {
            id: 'tank',
            name: 'Ironclad',
            icon: '🛡️',
            weapon: 'garlic',
            secondaryWeapon: 'laurel',
            bonus: '+5 armor, -30% speed, shield + aura damage',
            stats: { hp: 200, armor: 5, speed: 0.7, might: 0.8, cooldown: 1.2 },
            bonusEffect: () => ({ armor: 5 }),
            cost: 500,
            unlocked: true,
            special: 'tank'
        },
        speedster: {
            id: 'speedster',
            name: 'Flash',
            icon: '⚡',
            weapon: 'knife',
            bonus: '+80% speed, -40% HP, leaves lightning trails',
            stats: { hp: 60, armor: 0, speed: 1.8, might: 0.9, cooldown: 0.8 },
            bonusEffect: (level) => ({ speed: 1.8 + level * 0.05 }),
            cost: 400,
            unlocked: true,
            special: 'speedster'
        },
        pyromancer: {
            id: 'pyromancer',
            name: 'Ignis',
            icon: '🔥',
            weapon: 'fireWand',
            bonus: 'All attacks ignite enemies (5 damage/sec)',
            stats: { hp: 85, armor: 0, speed: 1, might: 1.15, cooldown: 1, area: 1.1 },
            bonusEffect: (level) => ({ burnDamage: 5 + level }),
            cost: 350,
            unlocked: true,
            special: 'pyromancer'
        },
        gambler: {
            id: 'gambler',
            name: 'Lucky Jack',
            icon: '🎲',
            weapon: 'cross',
            bonus: '+50% luck, random bonuses every 30 sec',
            stats: { hp: 100, armor: 0, speed: 1, might: 1, cooldown: 1, luck: 1.5 },
            bonusEffect: (level) => ({ luck: 1.5 + level * 0.1 }),
            cost: 300,
            unlocked: true,
            special: 'gambler'
        }
    },

    // Weapons
    weapons: {
        whip: {
            id: 'whip',
            name: 'Whip',
            icon: '🔗',
            type: 'melee',
            damage: 20,
            cooldown: 1.15,
            area: 1,
            amount: 1,
            knockback: 0,
            pierce: 999,
            duration: 0.3,
            description: 'Horizontal attack',
            evolution: 'bloodyTear',
            evolutionItem: 'hollowHeart'
        },
        magicWand: {
            id: 'magicWand',
            name: 'Magic Wand',
            icon: '🪄',
            type: 'projectile',
            damage: 10,
            cooldown: 1.0,
            area: 1,
            amount: 1,
            knockback: 0,
            pierce: 1,
            speed: 300,
            description: 'Projectiles to nearest enemy',
            evolution: 'holyWand',
            evolutionItem: 'emptyTome'
        },
        knife: {
            id: 'knife',
            name: 'Knife',
            icon: '🗡️',
            type: 'projectile',
            damage: 8,
            cooldown: 1.0,
            area: 1,
            amount: 1,
            knockback: 0,
            pierce: 1,
            speed: 400,
            description: 'Fast projectiles forward',
            evolution: 'thousandEdge',
            evolutionItem: 'bracer'
        },
        axe: {
            id: 'axe',
            name: 'Axe',
            icon: '🪓',
            type: 'thrown',
            damage: 25,
            cooldown: 1.0,
            area: 1.2,
            amount: 1,
            knockback: 0.3,
            pierce: 999,
            speed: 250,
            description: 'Arc projectiles upward',
            evolution: 'deathSpiral',
            evolutionItem: 'candelabrador'
        },
        chaosAxe: {
            id: 'chaosAxe',
            name: 'Chaos Axes',
            icon: '🪓',
            type: 'chaos',  // Новый тип - случайные направления
            damage: 60,     // Высокий урон за редкие атаки
            cooldown: 3.0,  // Атака каждые 3 секунды
            area: 1.5,
            amount: 1,      // Начинает с 1 топора, увеличивается с прокачкой
            knockback: 0.5,
            pierce: 5,
            speed: 350,
            description: 'Axes fly in random directions',
            evolution: 'deathSpiral',
            evolutionItem: 'candelabrador'
        },
        cross: {
            id: 'cross',
            name: 'Cross',
            icon: '✝️',
            type: 'boomerang',
            damage: 15,
            cooldown: 1.0,
            area: 1.15,
            amount: 1,
            knockback: 0.2,
            pierce: 999,
            speed: 250,
            description: 'Boomerang',
            evolution: 'heavenSword',
            evolutionItem: 'clover'
        },
        kingBible: {
            id: 'kingBible',
            name: 'King Bible',
            icon: '📕',
            type: 'orbit',
            damage: 12,
            cooldown: 2.5,
            area: 1.5,
            amount: 1,
            knockback: 0,
            pierce: 999,
            speed: 200,
            duration: 3,
            description: 'Orbits around character',
            evolution: 'unholyVespers',
            evolutionItem: 'spellbinder'
        },
        fireWand: {
            id: 'fireWand',
            name: 'Fire Wand',
            icon: '🔥',
            type: 'projectile',
            damage: 20,
            cooldown: 1.0,
            area: 1.3,
            amount: 1,
            knockback: 0,
            pierce: 1,
            speed: 300,
            description: 'Fire projectiles to random enemy',
            evolution: 'hellfire',
            evolutionItem: 'spinach'
        },
        garlic: {
            id: 'garlic',
            name: 'Garlic',
            icon: '🧄',
            type: 'aura',
            damage: 5,
            cooldown: 0.5,
            area: 1,
            amount: 1,
            knockback: 0.5,
            pierce: 999,
            description: 'Aura around character',
            evolution: 'soulEater',
            evolutionItem: 'pummarola'
        },
        santaWater: {
            id: 'santaWater',
            name: 'Holy Water',
            icon: '💧',
            type: 'zone',
            damage: 8,
            cooldown: 3,
            area: 1.2,
            amount: 1,
            knockback: 0,
            pierce: 999,
            duration: 2,
            description: 'Damage zones on ground',
            evolution: 'laBorra',
            evolutionItem: 'attractorb'
        },
        runetracer: {
            id: 'runetracer',
            name: 'Runetracer',
            icon: '💠',
            type: 'bounce',
            damage: 10,
            cooldown: 1.0,
            area: 1,
            amount: 1,
            knockback: 0,
            pierce: 999,
            speed: 350,
            duration: 5,
            description: 'Bouncing projectiles',
            evolution: 'noFuture',
            evolutionItem: 'armor'
        },
        lightningRing: {
            id: 'lightningRing',
            name: 'Lightning Ring',
            icon: '⚡',
            type: 'lightning',
            damage: 20,
            cooldown: 1.0,
            area: 0.8,  // Уменьшенный радиус
            amount: 1,
            knockback: 0,
            pierce: 1,
            description: 'Random lightning strikes',
            evolution: 'thunderLoop',
            evolutionItem: 'duplicator'
        },
        pentagram: {
            id: 'pentagram',
            name: 'Pentagram',
            icon: '⭐',
            type: 'screen',
            damage: 9999,
            cooldown: 25,
            area: 0.5,
            amount: 1,
            knockback: 0,
            pierce: 999,
            description: 'Destroys all enemies on screen',
            evolution: 'gorgeousMoon',
            evolutionItem: 'crown'
        },
        peachone: {
            id: 'peachone',
            name: 'Peachone',
            icon: '🕊️',
            type: 'orbit',
            damage: 15,
            cooldown: 3,
            area: 1.2,
            amount: 1,
            knockback: 0,
            pierce: 999,
            speed: 150,
            duration: 4,
            description: 'Dove orbits around',
            evolution: 'vandalier',
            evolutionItem: 'ebonyWings'
        },
        ebonyWings: {
            id: 'ebonyWings',
            name: 'Ebony Wings',
            icon: '🦅',
            type: 'orbit',
            damage: 15,
            cooldown: 3,
            area: 1.2,
            amount: 1,
            knockback: 0,
            pierce: 999,
            speed: 150,
            duration: 4,
            description: 'Black dove',
            evolution: 'vandalier',
            evolutionItem: 'peachone'
        },
        clockLancet: {
            id: 'clockLancet',
            name: 'Clock Lancet',
            icon: '🕐',
            type: 'freeze',
            damage: 0,
            cooldown: 1.5,
            area: 2,
            amount: 1,
            knockback: 0,
            pierce: 999,
            duration: 0.3,
            description: 'Freezes enemies',
            evolution: 'infiniteCorridor',
            evolutionItem: 'rings'
        },
        laurel: {
            id: 'laurel',
            name: 'Laurel',
            icon: '🌿',
            type: 'shield',
            damage: 0,
            cooldown: 15,
            area: 1,
            amount: 1,
            duration: 3,
            description: 'Temporary invincibility',
            evolution: 'crimsonShroud',
            evolutionItem: 'metaglio'
        },
        deathRay: {
            id: 'deathRay',
            name: 'Death Ray',
            icon: '☢️',
            type: 'laser',
            damage: 25,
            cooldown: 15,
            area: 1,
            amount: 4,
            duration: 2.5,
            pierce: 999,
            description: 'Blood-red laser beams from force field',
            evolution: 'voidBeam',
            evolutionItem: 'emptyTome'
        }
    },

    // Evolved weapons
    evolvedWeapons: {
        bloodyTear: {
            id: 'bloodyTear',
            name: 'Bloody Tear',
            icon: '💉',
            baseWeapon: 'whip',
            type: 'melee',
            damage: 40,
            cooldown: 0.8,
            area: 1.3,
            amount: 1,
            knockback: 0.2,
            pierce: 999,
            duration: 0.4,
            lifesteal: 0.1,
            description: 'Restores HP on attack'
        },
        holyWand: {
            id: 'holyWand',
            name: 'Holy Wand',
            icon: '✨',
            baseWeapon: 'magicWand',
            type: 'projectile',
            damage: 25,
            cooldown: 0.3,
            area: 1.2,
            amount: 2,
            pierce: 3,
            speed: 400,
            description: 'Faster, more projectiles'
        },
        thousandEdge: {
            id: 'thousandEdge',
            name: 'Thousand Edge',
            icon: '⚔️',
            baseWeapon: 'knife',
            type: 'projectile',
            damage: 15,
            cooldown: 0.15,
            area: 1,
            amount: 3,
            pierce: 2,
            speed: 500,
            description: 'Massive amount of knives'
        },
        deathSpiral: {
            id: 'deathSpiral',
            name: 'Death Spiral',
            icon: '💫',
            baseWeapon: 'axe',
            type: 'thrown',
            damage: 50,
            cooldown: 1.2,
            area: 1.5,
            amount: 2,
            pierce: 999,
            speed: 200,
            description: 'More axes, more damage'
        },
        heavenSword: {
            id: 'heavenSword',
            name: 'Heaven Sword',
            icon: '🗡️',
            baseWeapon: 'cross',
            type: 'boomerang',
            damage: 35,
            cooldown: 0.7,
            area: 1.3,
            amount: 2,
            pierce: 999,
            speed: 300,
            critChance: 0.3,
            description: 'Critical damage'
        },
        unholyVespers: {
            id: 'unholyVespers',
            name: 'Unholy Vespers',
            icon: '📘',
            baseWeapon: 'kingBible',
            type: 'orbit',
            damage: 25,
            cooldown: 1.5,
            area: 2,
            amount: 2,
            pierce: 999,
            speed: 250,
            duration: 999,
            description: 'Orbits permanently'
        },
        hellfire: {
            id: 'hellfire',
            name: 'Hellfire',
            icon: '🔥',
            baseWeapon: 'fireWand',
            type: 'projectile',
            damage: 45,
            cooldown: 0.7,
            area: 1.5,
            amount: 2,
            pierce: 2,
            speed: 350,
            description: 'Powerful fire projectiles'
        },
        soulEater: {
            id: 'soulEater',
            name: 'Soul Eater',
            icon: '👻',
            baseWeapon: 'garlic',
            type: 'aura',
            damage: 12,
            cooldown: 0.3,
            area: 1.5,
            amount: 1,
            pierce: 999,
            lifesteal: 0.05,
            slowEffect: 0.3,
            description: 'HP on hit, slows enemies'
        },
        laBorra: {
            id: 'laBorra',
            name: 'La Borra',
            icon: '🌊',
            baseWeapon: 'santaWater',
            type: 'zone',
            damage: 20,
            cooldown: 2,
            area: 2,
            amount: 2,
            pierce: 999,
            duration: 4,
            description: 'Huge damage zones'
        },
        noFuture: {
            id: 'noFuture',
            name: 'NO FUTURE',
            icon: '🔮',
            baseWeapon: 'runetracer',
            type: 'bounce',
            damage: 30,
            cooldown: 1.5,
            area: 1.3,
            amount: 2,
            pierce: 999,
            speed: 400,
            duration: 8,
            description: 'Powerful bouncing projectiles'
        },
        thunderLoop: {
            id: 'thunderLoop',
            name: 'Thunder Loop',
            icon: '🌩️',
            baseWeapon: 'lightningRing',
            type: 'lightning',
            damage: 40,
            cooldown: 1.0,
            area: 1.2,  // Уменьшенный радиус
            amount: 3,
            pierce: 2,
            description: 'More lightning'
        },
        gorgeousMoon: {
            id: 'gorgeousMoon',
            name: 'Gorgeous Moon',
            icon: '🌕',
            baseWeapon: 'pentagram',
            type: 'screen',
            damage: 9999,
            cooldown: 90,
            area: 1,
            amount: 1,
            pierce: 999,
            preserveXP: true,
            description: 'Does not destroy items'
        },
        vandalier: {
            id: 'vandalier',
            name: 'Vandalier',
            icon: '🦋',
            baseWeapon: 'peachone',
            type: 'orbit',
            damage: 40,
            cooldown: 2,
            area: 2,
            amount: 2,
            pierce: 999,
            speed: 200,
            duration: 6,
            description: 'United doves'
        },
        voidBeam: {
            id: 'voidBeam',
            name: 'Void Beam',
            icon: '🌀',
            baseWeapon: 'deathRay',
            type: 'laser',
            damage: 60,
            cooldown: 10,
            area: 1.5,
            amount: 8,
            duration: 3.5,
            pierce: 999,
            description: 'Devastating void lasers from dark energy field'
        },
        infiniteCorridor: {
            id: 'infiniteCorridor',
            name: 'Infinite Corridor',
            icon: '⏳',
            baseWeapon: 'clockLancet',
            type: 'freeze',
            damage: 0,
            cooldown: 0.8,
            area: 3,
            amount: 1,
            knockback: 0,
            pierce: 999,
            duration: 0.5,
            description: 'Freezes enemies longer and more often'
        },
        crimsonShroud: {
            id: 'crimsonShroud',
            name: 'Crimson Shroud',
            icon: '🛡️',
            baseWeapon: 'laurel',
            type: 'shield',
            damage: 50,
            cooldown: 8,
            area: 1.5,
            amount: 1,
            duration: 5,
            description: 'Longer invincibility, damages enemies on contact'
        }
    },

    // Passive items
    passiveItems: {
        spinach: {
            id: 'spinach',
            name: 'Spinach',
            icon: '🥬',
            effect: 'might',
            perLevel: 0.1,
            maxLevel: 5,
            description: '+10% damage per level'
        },
        armor: {
            id: 'armor',
            name: 'Armor',
            icon: '🛡️',
            effect: 'armor',
            perLevel: 1,
            maxLevel: 5,
            description: '+1 armor per level'
        },
        hollowHeart: {
            id: 'hollowHeart',
            name: 'Hollow Heart',
            icon: '💔',
            effect: 'maxHp',
            perLevel: 0.2,
            maxLevel: 5,
            description: '+20% max HP per level'
        },
        pummarola: {
            id: 'pummarola',
            name: 'Pummarola',
            icon: '🍅',
            effect: 'recovery',
            perLevel: 0.2,
            maxLevel: 5,
            description: '+0.2 HP/s per level'
        },
        emptyTome: {
            id: 'emptyTome',
            name: 'Empty Tome',
            icon: '📒',
            effect: 'cooldown',
            perLevel: -0.08,
            maxLevel: 5,
            description: '-8% cooldown per level'
        },
        candelabrador: {
            id: 'candelabrador',
            name: 'Candelabrador',
            icon: '🕯️',
            effect: 'area',
            perLevel: 0.1,
            maxLevel: 5,
            description: '+10% area per level'
        },
        bracer: {
            id: 'bracer',
            name: 'Bracer',
            icon: '🦾',
            effect: 'projectileSpeed',
            perLevel: 0.1,
            maxLevel: 5,
            description: '+10% projectile speed'
        },
        spellbinder: {
            id: 'spellbinder',
            name: 'Spellbinder',
            icon: '📿',
            effect: 'duration',
            perLevel: 0.1,
            maxLevel: 5,
            description: '+10% duration per level'
        },
        duplicator: {
            id: 'duplicator',
            name: 'Duplicator',
            icon: '👯',
            effect: 'amount',
            perLevel: 1,
            maxLevel: 2,
            description: '+1 projectile per level'
        },
        wings: {
            id: 'wings',
            name: 'Wings',
            icon: '🪽',
            effect: 'speed',
            perLevel: 0.1,
            maxLevel: 5,
            description: '+10% speed per level'
        },
        attractorb: {
            id: 'attractorb',
            name: 'Attractorb',
            icon: '🧲',
            effect: 'magnet',
            perLevel: 0.5,
            maxLevel: 5,
            description: '+50% pickup radius'
        },
        clover: {
            id: 'clover',
            name: 'Clover',
            icon: '🍀',
            effect: 'luck',
            perLevel: 0.1,
            maxLevel: 5,
            description: '+10% luck per level'
        },
        crown: {
            id: 'crown',
            name: 'Crown',
            icon: '👑',
            effect: 'growth',
            perLevel: 0.08,
            maxLevel: 5,
            description: '+8% XP growth per level'
        },
        rings: {
            id: 'rings',
            name: 'Silver Ring',
            icon: '💍',
            effect: 'area',
            perLevel: 0.05,
            maxLevel: 5,
            description: '+5% area per level'
        },
        metaglio: {
            id: 'metaglio',
            name: 'Metaglio Left',
            icon: '🏅',
            effect: 'armor',
            perLevel: 1,
            maxLevel: 3,
            description: '+1 armor per level'
        },
        stoneMask: {
            id: 'stoneMask',
            name: 'Stone Mask',
            icon: '🎭',
            effect: 'greed',
            perLevel: 0.1,
            maxLevel: 5,
            description: '+10% greed per level'
        },
        skullOManic: {
            id: 'skullOManic',
            name: 'Skull O\'Maniac',
            icon: '💀',
            effect: 'curse',
            perLevel: 0.1,
            maxLevel: 5,
            description: '+10% curse per level'
        },
        tiragisu: {
            id: 'tiragisu',
            name: 'Tiragisu',
            icon: '🍰',
            effect: 'revival',
            perLevel: 1,
            maxLevel: 2,
            description: '+1 revival per level'
        }
    },

    // Enemies
    enemies: {
        bat: {
            id: 'bat',
            name: 'Bat',
            icon: '🦇',
            hp: 5,
            damage: 5,
            speed: 80,
            xp: 1,
            gold: 1,
            size: 15
        },
        skeleton: {
            id: 'skeleton',
            name: 'Skeleton',
            icon: '💀',
            hp: 15,
            damage: 8,
            speed: 40,
            xp: 3,
            gold: 2,
            size: 18
        },
        zombie: {
            id: 'zombie',
            name: 'Zombie',
            icon: '🧟',
            hp: 30,
            damage: 10,
            speed: 25,
            xp: 5,
            gold: 3,
            size: 20
        },
        ghost: {
            id: 'ghost',
            name: 'Ghost',
            icon: '👻',
            hp: 10,
            damage: 8,
            speed: 60,
            xp: 4,
            gold: 2,
            size: 16
        },
        mummy: {
            id: 'mummy',
            name: 'Mummy',
            icon: '🧟‍♂️',
            hp: 60,
            damage: 12,
            speed: 20,
            xp: 8,
            gold: 5,
            size: 22
        },
        werewolf: {
            id: 'werewolf',
            name: 'Werewolf',
            icon: '🐺',
            hp: 50,
            damage: 15,
            speed: 90,
            xp: 10,
            gold: 5,
            size: 24
        },
        witch: {
            id: 'witch',
            name: 'Witch',
            icon: '🧙‍♀️',
            hp: 25,
            damage: 12,
            speed: 35,
            xp: 8,
            gold: 4,
            size: 18
        },
        giantBat: {
            id: 'giantBat',
            name: 'Giant Bat',
            icon: '🦇',
            hp: 100,
            damage: 15,
            speed: 50,
            xp: 20,
            gold: 10,
            size: 35,
            elite: true
        },
        blueSkeleton: {
            id: 'blueSkeleton',
            name: 'Blue Skeleton',
            icon: '💀',
            hp: 80,
            damage: 15,
            speed: 70,
            xp: 15,
            gold: 8,
            size: 22,
            elite: true
        },
        // ===== NEW ENEMIES =====
        rat: {
            id: 'rat',
            name: 'Rat',
            icon: '🐀',
            hp: 3,
            damage: 3,
            speed: 100,
            xp: 1,
            gold: 1,
            size: 10,
            color: '#5a4a3a'
        },
        slime: {
            id: 'slime',
            name: 'Slime',
            icon: '🟢',
            hp: 20,
            damage: 4,
            speed: 30,
            xp: 2,
            gold: 2,
            size: 16,
            color: '#32cd32'
        },
        spider: {
            id: 'spider',
            name: 'Spider',
            icon: '🕷️',
            hp: 12,
            damage: 8,
            speed: 70,
            xp: 4,
            gold: 2,
            size: 14,
            color: '#2a1a2a'
        },
        cultist: {
            id: 'cultist',
            name: 'Cultist',
            icon: '🧙',
            hp: 25,
            damage: 10,
            speed: 45,
            xp: 6,
            gold: 4,
            size: 18,
            color: '#4a0080'
        },
        wolf: {
            id: 'wolf',
            name: 'Wolf',
            icon: '🐺',
            hp: 35,
            damage: 12,
            speed: 85,
            xp: 7,
            gold: 4,
            size: 20,
            color: '#505050'
        },
        golem: {
            id: 'golem',
            name: 'Stone Golem',
            icon: '🗿',
            hp: 120,
            damage: 18,
            speed: 20,
            xp: 15,
            gold: 8,
            size: 30,
            color: '#6a6a6a'
        },
        wraith: {
            id: 'wraith',
            name: 'Phantom Guard',
            icon: '👤',
            hp: 40,
            damage: 15,
            speed: 55,
            xp: 10,
            gold: 6,
            size: 22,
            color: '#4080ff'
        },
        hellhound: {
            id: 'hellhound',
            name: 'Hellhound',
            icon: '🔥',
            hp: 60,
            damage: 18,
            speed: 95,
            xp: 12,
            gold: 7,
            size: 24,
            color: '#ff4400'
        },
        demon: {
            id: 'demon',
            name: 'Demon',
            icon: '👹',
            hp: 100,
            damage: 22,
            speed: 50,
            xp: 18,
            gold: 10,
            size: 28,
            color: '#aa0000'
        },
        lich: {
            id: 'lich',
            name: 'Lich',
            icon: '☠️',
            hp: 80,
            damage: 25,
            speed: 35,
            xp: 25,
            gold: 15,
            size: 24,
            color: '#4b0082'
        },
        vampireLord: {
            id: 'vampireLord',
            name: 'Vampire',
            icon: '🧛',
            hp: 90,
            damage: 20,
            speed: 60,
            xp: 22,
            gold: 12,
            size: 22,
            color: '#8b0000'
        },
        deathKnight: {
            id: 'deathKnight',
            name: 'Death Knight',
            icon: '⚔️',
            hp: 150,
            damage: 28,
            speed: 45,
            xp: 30,
            gold: 18,
            size: 28,
            color: '#1a1a2e'
        },
        // ===== 5 NEW UNIQUE ENEMIES =====
        gargoyle: {
            id: 'gargoyle',
            name: 'Gargoyle',
            icon: '🗿',
            hp: 80,
            damage: 16,
            speed: 65,
            xp: 12,
            gold: 8,
            size: 26,
            color: '#4a4a5a'
        },
        banshee: {
            id: 'banshee',
            name: 'Banshee',
            icon: '😱',
            hp: 35,
            damage: 20,
            speed: 75,
            xp: 14,
            gold: 9,
            size: 20,
            color: '#8080ff'
        },
        mimic: {
            id: 'mimic',
            name: 'Mimic',
            icon: '📦',
            hp: 100,
            damage: 25,
            speed: 40,
            xp: 20,
            gold: 25,
            size: 24,
            color: '#8b4513'
        },
        shade: {
            id: 'shade',
            name: 'Shade',
            icon: '🌑',
            hp: 25,
            damage: 12,
            speed: 90,
            xp: 8,
            gold: 5,
            size: 18,
            color: '#1a0a2a'
        },
        spectre: {
            id: 'spectre',
            name: 'Spectre',
            icon: '💀',
            hp: 45,
            damage: 18,
            speed: 55,
            xp: 11,
            gold: 7,
            size: 22,
            color: '#40a0ff'
        }
    },

    // Bosses
    bosses: {
        giantBlueVenus: {
            id: 'giantBlueVenus',
            name: 'Giant Blue Venus',
            icon: '🌸',
            hp: 5000,
            damage: 20,
            speed: 30,
            xp: 500,
            gold: 100,
            size: 60,
            spawnTime: 10 * 60
        },
        stalker: {
            id: 'stalker',
            name: 'Stalker',
            icon: '👁️',
            hp: 10000,
            damage: 25,
            speed: 45,
            xp: 800,
            gold: 200,
            size: 50,
            spawnTime: 15 * 60
        },
        giantCrab: {
            id: 'giantCrab',
            name: 'Giant Enemy Crab',
            icon: '🦀',
            hp: 50000,
            damage: 30,
            speed: 25,
            xp: 1500,
            gold: 500,
            size: 80,
            spawnTime: 20 * 60,
            dropsEvolution: true
        },
        death: {
            id: 'death',
            name: 'The Reaper',
            icon: '💀',
            hp: 655350,
            damage: 65535,
            speed: 100,
            xp: 10000,
            gold: 6666,
            size: 100,
            spawnTime: 30 * 60
        }
    },

    // PowerUps (permanent upgrades)
    powerUps: {
        might: { name: 'Might', icon: '⚔️', perLevel: 0.05, maxLevel: 5, cost: 200 },
        armor: { name: 'Armor', icon: '🛡️', perLevel: 1, maxLevel: 3, cost: 600 },
        maxHealth: { name: 'Max Health', icon: '❤️', perLevel: 0.1, maxLevel: 3, cost: 200 },
        recovery: { name: 'Recovery', icon: '💚', perLevel: 0.1, maxLevel: 5, cost: 200 },
        cooldown: { name: 'Cooldown', icon: '⏱️', perLevel: -0.03, maxLevel: 5, cost: 900 },
        area: { name: 'Area', icon: '🔵', perLevel: 0.05, maxLevel: 5, cost: 300 },
        speed: { name: 'Speed', icon: '👟', perLevel: 0.05, maxLevel: 5, cost: 300 },
        duration: { name: 'Duration', icon: '⏳', perLevel: 0.05, maxLevel: 5, cost: 300 },
        amount: { name: 'Amount', icon: '🎯', perLevel: 1, maxLevel: 1, cost: 5000 },
        luck: { name: 'Luck', icon: '🍀', perLevel: 0.1, maxLevel: 5, cost: 600 },
        growth: { name: 'Growth', icon: '📈', perLevel: 0.05, maxLevel: 5, cost: 300 },
        greed: { name: 'Greed', icon: '💰', perLevel: 0.1, maxLevel: 5, cost: 200 },
        magnet: { name: 'Magnet', icon: '🧲', perLevel: 0.25, maxLevel: 5, cost: 300 },
        revival: { name: 'Revival', icon: '✨', perLevel: 1, maxLevel: 1, cost: 10000 },
        reroll: { name: 'Reroll', icon: '🎲', perLevel: 1, maxLevel: 5, cost: 1000 },
        skip: { name: 'Skip', icon: '⏭️', perLevel: 1, maxLevel: 5, cost: 500 },
        banish: { name: 'Banish', icon: '🚫', perLevel: 1, maxLevel: 5, cost: 500 }
    },

    // XP requirements per level
    // После 5 уровня требуется x2 опыта для каждого следующего уровня
    xpTable: (function() {
        const table = [0];
        for (let i = 1; i <= 200; i++) {
            const baseXp = Math.floor(5 + i * 10 + Math.pow(i, 1.5) * 2);
            // После 5 уровня - двойной опыт
            table.push(i > 5 ? baseXp * 2 : baseXp);
        }
        return table;
    })(),

    // Secret codes
    secretCodes: {
        'x-x1viiq': { type: 'character', unlock: 'exdash' },
        'pinociara': { type: 'music', message: 'Music unlocked!' },
        'leadmetothetreasure': { type: 'map', message: 'Relic map revealed!' },
        'wave10': { type: 'testWave', wave: 10, message: 'Starting at Wave 10!' },
        'evolution': { type: 'testEvolution', message: 'Evolution mode enabled!' },
        'godmode': { type: 'testGodmode', wave: 10, evolution: true, message: 'GOD MODE: Wave 10 + Evolution!' }
    },
    
    // ===== ARTIFACTS =====
    // Rare items with unique effects
    artifacts: {
        chaosOrb: {
            id: 'chaosOrb',
            name: 'Chaos Orb',
            icon: '🔮',
            description: 'Random effect every 15 sec',
            rarity: 'legendary',
            effect: { type: 'chaos', interval: 15 },
            dropChance: 0.02
        },
        skullOfSacrifice: {
            id: 'skullOfSacrifice',
            name: 'Skull of Sacrifice',
            icon: '💀',
            description: '-50% HP, +100% damage',
            rarity: 'legendary',
            effect: { type: 'sacrifice', hpMult: 0.5, damageMult: 2 },
            dropChance: 0.02
        },
        timeWatch: {
            id: 'timeWatch',
            name: 'Time Watch',
            icon: '⏰',
            description: 'Enemies slowed by 25%',
            rarity: 'epic',
            effect: { type: 'slow', slowAmount: 0.25 },
            dropChance: 0.03
        },
        vampireFang: {
            id: 'vampireFang',
            name: 'Vampire Fang',
            icon: '🦷',
            description: '+15% lifesteal from damage',
            rarity: 'epic',
            effect: { type: 'lifesteal', amount: 0.15 },
            dropChance: 0.03
        },
        phoenixFeather: {
            id: 'phoenixFeather',
            name: 'Phoenix Feather',
            icon: '🪶',
            description: 'Revive with 50% HP (once)',
            rarity: 'legendary',
            effect: { type: 'revive', hpPercent: 0.5, uses: 1 },
            dropChance: 0.01
        },
        dragonHeart: {
            id: 'dragonHeart',
            name: 'Dragon Heart',
            icon: '❤️‍🔥',
            description: '+50% HP, +25% fire damage',
            rarity: 'legendary',
            effect: { type: 'dragon', hpMult: 1.5, fireDamageMult: 1.25 },
            dropChance: 0.02
        },
        shadowCloak: {
            id: 'shadowCloak',
            name: 'Shadow Cloak',
            icon: '🌑',
            description: '20% chance to dodge damage',
            rarity: 'epic',
            effect: { type: 'dodge', chance: 0.2 },
            dropChance: 0.03
        },
        thunderstone: {
            id: 'thunderstone',
            name: 'Thunder Stone',
            icon: '⚡',
            description: 'Lightning strikes random enemy every 3 sec',
            rarity: 'rare',
            effect: { type: 'lightning', interval: 3, damage: 50 },
            dropChance: 0.05
        },
        magneticCore: {
            id: 'magneticCore',
            name: 'Magnetic Core',
            icon: '🧲',
            description: '+100% pickup radius',
            rarity: 'rare',
            effect: { type: 'magnet', magnetMult: 2 },
            dropChance: 0.05
        },
        goldenIdol: {
            id: 'goldenIdol',
            name: 'Golden Idol',
            icon: '🗿',
            description: '+50% gold, but -20% speed',
            rarity: 'rare',
            effect: { type: 'greed', goldMult: 1.5, speedMult: 0.8 },
            dropChance: 0.04
        },
        crystalBall: {
            id: 'crystalBall',
            name: 'Crystal Ball',
            icon: '🔵',
            description: '+30% XP, see all events',
            rarity: 'epic',
            effect: { type: 'wisdom', xpMult: 1.3, revealEvents: true },
            dropChance: 0.03
        },
        berserkerRage: {
            id: 'berserkerRage',
            name: 'Berserker Rage',
            icon: '😡',
            description: 'Damage increases with each kill (max +50%)',
            rarity: 'epic',
            effect: { type: 'rage', damagePerKill: 0.005, maxBonus: 0.5 },
            dropChance: 0.03
        }
    },
    
    // ===== WEAPON SYNERGIES =====
    // Weapon combinations grant bonuses
    synergies: {
        fireAndIce: {
            id: 'fireAndIce',
            name: 'Fire and Ice',
            icon: '🔥❄️',
            weapons: ['fireWand', 'santaWater'],
            description: 'Steam burst: +40% damage to both',
            bonus: { might: 0.4 }
        },
        lightningWater: {
            id: 'lightningWater', 
            name: 'Electroshock',
            icon: '⚡💧',
            weapons: ['lightningRing', 'santaWater'],
            description: 'Water zones strike with lightning',
            bonus: { area: 0.3, chainLightning: true }
        },
        holyWrath: {
            id: 'holyWrath',
            name: 'Holy Wrath',
            icon: '✝️📕',
            weapons: ['cross', 'kingBible'],
            description: '+30% damage, +20% area',
            bonus: { might: 0.3, area: 0.2 }
        },
        bladeStorm: {
            id: 'bladeStorm',
            name: 'Blade Storm',
            icon: '🗡️🪓',
            weapons: ['knife', 'axe'],
            description: '+2 projectiles for both',
            bonus: { amount: 2 }
        },
        darkMagic: {
            id: 'darkMagic',
            name: 'Dark Magic',
            icon: '🪄⭐',
            weapons: ['magicWand', 'pentagram'],
            description: 'Pentagram recharges 30% faster',
            bonus: { cooldown: -0.3 }
        },
        vampireWhip: {
            id: 'vampireWhip',
            name: 'Vampire Whip',
            icon: '🔗🧄',
            weapons: ['whip', 'garlic'],
            description: 'Whip steals 10% HP',
            bonus: { lifesteal: 0.1 }
        },
        runeStorm: {
            id: 'runeStorm',
            name: 'Rune Storm',
            icon: '💠⚡',
            weapons: ['runetracer', 'lightningRing'],
            description: 'Runes home in on enemies',
            bonus: { homing: 0.3, duration: 0.2 }
        },
        birdSong: {
            id: 'birdSong',
            name: 'Bird Song',
            icon: '🕊️🦅',
            weapons: ['peachone', 'ebonyWings'],
            description: 'Auto-evolves into Vandalier!',
            bonus: { autoEvolve: 'vandalier' }
        }
    },
    
    // ===== ACHIEVEMENT SYSTEM =====
    achievements: {
        // Kills
        first_blood: {
            id: 'first_blood',
            name: 'First Blood',
            description: 'Kill your first enemy',
            icon: '🩸',
            condition: { type: 'kills', value: 1 },
            reward: { gold: 10 }
        },
        slayer: {
            id: 'slayer',
            name: 'Slayer',
            description: 'Kill 100 enemies',
            icon: '⚔️',
            condition: { type: 'kills', value: 100 },
            reward: { gold: 50 }
        },
        massacre: {
            id: 'massacre',
            name: 'Massacre',
            description: 'Kill 1000 enemies',
            icon: '💀',
            condition: { type: 'kills', value: 1000 },
            reward: { gold: 200, unlock: 'gennaro' }
        },
        genocide: {
            id: 'genocide',
            name: 'Genocide',
            description: 'Kill 10000 enemies',
            icon: '☠️',
            condition: { type: 'kills', value: 10000 },
            reward: { gold: 1000 }
        },
        
        // Survival
        survivor_5: {
            id: 'survivor_5',
            name: 'Survivor',
            description: 'Survive 5 minutes',
            icon: '⏱️',
            condition: { type: 'time', value: 300 },
            reward: { gold: 30 }
        },
        survivor_15: {
            id: 'survivor_15',
            name: 'Resilient',
            description: 'Survive 15 minutes',
            icon: '🏆',
            condition: { type: 'time', value: 900 },
            reward: { gold: 150, unlock: 'arca' }
        },
        survivor_30: {
            id: 'survivor_30',
            name: 'Legend',
            description: 'Survive 30 minutes',
            icon: '👑',
            condition: { type: 'time', value: 1800 },
            reward: { gold: 500 }
        },
        
        // Levels
        level_10: {
            id: 'level_10',
            name: 'Apprentice',
            description: 'Reach level 10',
            icon: '📈',
            condition: { type: 'level', value: 10 },
            reward: { gold: 25 }
        },
        level_30: {
            id: 'level_30',
            name: 'Master',
            description: 'Reach level 30',
            icon: '🎓',
            condition: { type: 'level', value: 30 },
            reward: { gold: 100 }
        },
        level_50: {
            id: 'level_50',
            name: 'Grandmaster',
            description: 'Reach level 50',
            icon: '🌟',
            condition: { type: 'level', value: 50 },
            reward: { gold: 300 }
        },
        
        // Bosses
        boss_slayer: {
            id: 'boss_slayer',
            name: 'Boss Slayer',
            description: 'Defeat your first boss',
            icon: '🐉',
            condition: { type: 'bosses', value: 1 },
            reward: { gold: 100 }
        },
        boss_hunter: {
            id: 'boss_hunter',
            name: 'Boss Hunter',
            description: 'Defeat 5 bosses',
            icon: '🏹',
            condition: { type: 'bosses', value: 5 },
            reward: { gold: 300 }
        },
        
        // Gold
        rich: {
            id: 'rich',
            name: 'Rich',
            description: 'Collect 1000 gold in one game',
            icon: '💰',
            condition: { type: 'gold', value: 1000 },
            reward: { gold: 100 }
        },
        millionaire: {
            id: 'millionaire',
            name: 'Millionaire',
            description: 'Collect 10000 gold in one game',
            icon: '🤑',
            condition: { type: 'gold', value: 10000 },
            reward: { gold: 500 }
        },
        
        // Weapons
        weapon_master: {
            id: 'weapon_master',
            name: 'Weapon Master',
            description: 'Have 6 weapons at once',
            icon: '🗡️',
            condition: { type: 'weapons', value: 6 },
            reward: { gold: 150 }
        },
        evolver: {
            id: 'evolver',
            name: 'Evolver',
            description: 'Evolve a weapon',
            icon: '✨',
            condition: { type: 'evolutions', value: 1 },
            reward: { gold: 200, unlock: 'porta' }
        },
        
        // Waves
        wave_5: {
            id: 'wave_5',
            name: 'Wave Breaker',
            description: 'Survive 5 waves',
            icon: '🌊',
            condition: { type: 'waves', value: 5 },
            reward: { gold: 40 }
        },
        wave_15: {
            id: 'wave_15',
            name: 'Unbreakable',
            description: 'Survive 15 waves',
            icon: '🏔️',
            condition: { type: 'waves', value: 15 },
            reward: { gold: 200 }
        },
        
        // Special
        perfect_run: {
            id: 'perfect_run',
            name: 'Perfect Run',
            description: 'Survive 5 minutes without damage',
            icon: '💎',
            condition: { type: 'nodamage', value: 300 },
            reward: { gold: 500 }
        },
        combo_master: {
            id: 'combo_master',
            name: 'Combo Master',
            description: 'Reach combo 50',
            icon: '🔥',
            condition: { type: 'combo', value: 50 },
            reward: { gold: 100 }
        },
        event_hunter: {
            id: 'event_hunter',
            name: 'Event Hunter',
            description: 'Activate 10 map events',
            icon: '🎯',
            condition: { type: 'events', value: 10 },
            reward: { gold: 150 }
        }
    }
};

// Export for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GAME_DATA;
}
