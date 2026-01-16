/**
 * ============================================================================
 * MAGIC BASER SHOP CONTRACT INTEGRATION
 * ============================================================================
 * 
 * Этот модуль отвечает за:
 * - Взаимодействие со смарт-контрактом MagicBaserShopV2
 * - Покупку персонажей за ETH
 * - Минт бесплатного персонажа (Imelda)
 * - Покупку и использование воскрешений
 * - Кэширование данных игрока
 * 
 * Контракт развёрнут на Base Mainnet
 */

// =============================================================================
// КОНФИГУРАЦИЯ КОНТРАКТА
// =============================================================================

/**
 * Настройки смарт-контракта
 * Использует глобальные константы из constants.js если доступны
 * @type {Object}
 */
const SHOP_CONFIG = {
    // Адрес развёрнутого контракта на Base Mainnet
    contractAddress: '0x083002EF3CB83df3c2C09511D8c60a182B8CbdcF',
    
    // Цены - используем глобальные константы если доступны
    get characterPrice() {
        return (typeof PRICES !== 'undefined') ? PRICES.CHARACTER : '0.00030';
    },
    get revivePrice() {
        return (typeof PRICES !== 'undefined') ? PRICES.REVIVE : '0.00030';
    },
    
    // ID бесплатного персонажа - используем константу если доступна
    get freeCharacter() {
        return (typeof FREE_CHARACTER_ID !== 'undefined') ? FREE_CHARACTER_ID : 'imelda';
    },
    
    // Chain ID сети Base Mainnet
    chainId: 8453,
    
    // RPC URL - используем fallback если доступен
    get rpcUrl() {
        return (typeof getCurrentRpc !== 'undefined') ? getCurrentRpc() : 'https://mainnet.base.org';
    }
};

// Rate limiting для blockchain вызовов
let _lastBlockchainCall = 0;
const BLOCKCHAIN_CALL_COOLDOWN = 1000; // 1 секунда между вызовами

/**
 * Проверить можно ли делать blockchain вызов (rate limiting)
 * @returns {boolean}
 */
function canMakeBlockchainCall() {
    const now = Date.now();
    if (now - _lastBlockchainCall < BLOCKCHAIN_CALL_COOLDOWN) {
        console.log('[ShopContract] Rate limited, wait', BLOCKCHAIN_CALL_COOLDOWN - (now - _lastBlockchainCall), 'ms');
        return false;
    }
    _lastBlockchainCall = now;
    return true;
}

// =============================================================================
// ABI КОНТРАКТА (Application Binary Interface)
// =============================================================================

/**
 * ABI - описание функций контракта для взаимодействия
 * Каждый объект описывает одну функцию или событие
 * 
 * @type {Array}
 */
const SHOP_ABI = [
    // =========================================================================
    // ФУНКЦИЯ: mintFreeCharacter
    // =========================================================================
    // Бесплатный минт стартового персонажа (Imelda)
    // Можно вызвать только один раз на адрес
    // Не требует оплаты (только газ)
    {
        "inputs": [],                    // Нет входных параметров
        "name": "mintFreeCharacter",     // Имя функции
        "outputs": [],                   // Нет возвращаемых значений
        "stateMutability": "nonpayable", // Не принимает ETH
        "type": "function"
    },
    
    // =========================================================================
    // ФУНКЦИЯ: hasMintedFree
    // =========================================================================
    // Проверяет, заминтил ли игрок бесплатного персонажа
    {
        "inputs": [
            {"name": "player", "type": "address"}  // Адрес игрока для проверки
        ],
        "name": "hasMintedFree",
        "outputs": [
            {"name": "", "type": "bool"}  // true если заминтил
        ],
        "stateMutability": "view",  // Только чтение, не меняет состояние
        "type": "function"
    },
    
    // =========================================================================
    // ФУНКЦИЯ: buyCharacter
    // =========================================================================
    // Покупка персонажа за ETH
    // Требует отправки value = CHARACTER_PRICE
    {
        "inputs": [
            {"name": "characterId", "type": "string"}  // ID персонажа (например "antonio")
        ],
        "name": "buyCharacter",
        "outputs": [],
        "stateMutability": "payable",  // Принимает ETH
        "type": "function"
    },
    
    // =========================================================================
    // ФУНКЦИЯ: buyRevive
    // =========================================================================
    // Покупка одного воскрешения
    {
        "inputs": [],
        "name": "buyRevive",
        "outputs": [],
        "stateMutability": "payable",  // Принимает ETH
        "type": "function"
    },
    
    // =========================================================================
    // ФУНКЦИЯ: buyRevives
    // =========================================================================
    // Покупка нескольких воскрешений за раз
    {
        "inputs": [
            {"name": "amount", "type": "uint256"}  // Количество воскрешений
        ],
        "name": "buyRevives",
        "outputs": [],
        "stateMutability": "payable",
        "type": "function"
    },
    
    // =========================================================================
    // ФУНКЦИЯ: useRevive
    // =========================================================================
    // Использование воскрешения при смерти персонажа
    // Уменьшает баланс воскрешений игрока на 1
    {
        "inputs": [],
        "name": "useRevive",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function"
    },
    
    // =========================================================================
    // ФУНКЦИЯ: hasCharacter
    // =========================================================================
    // Проверка владения конкретным персонажем
    {
        "inputs": [
            {"name": "player", "type": "address"},    // Адрес игрока
            {"name": "characterId", "type": "string"} // ID персонажа
        ],
        "name": "hasCharacter",
        "outputs": [
            {"name": "", "type": "bool"}  // true если владеет
        ],
        "stateMutability": "view",
        "type": "function"
    },
    
    // =========================================================================
    // ФУНКЦИЯ: getRevives
    // =========================================================================
    // Получение количества воскрешений игрока
    {
        "inputs": [
            {"name": "player", "type": "address"}
        ],
        "name": "getRevives",
        "outputs": [
            {"name": "", "type": "uint256"}  // Количество воскрешений
        ],
        "stateMutability": "view",
        "type": "function"
    },
    
    // =========================================================================
    // ФУНКЦИЯ: getOwnedCharacters
    // =========================================================================
    // Проверка владения списком персонажей (batch запрос)
    {
        "inputs": [
            {"name": "player", "type": "address"},
            {"name": "characterIds", "type": "string[]"}  // Массив ID персонажей
        ],
        "name": "getOwnedCharacters",
        "outputs": [
            {"name": "", "type": "bool[]"}  // Массив true/false для каждого
        ],
        "stateMutability": "view",
        "type": "function"
    },
    
    // =========================================================================
    // КОНСТАНТЫ
    // =========================================================================
    
    // Цена персонажа в wei
    {
        "inputs": [],
        "name": "CHARACTER_PRICE",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function"
    },
    
    // Цена воскрешения в wei
    {
        "inputs": [],
        "name": "REVIVE_PRICE",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function"
    },
    
    // =========================================================================
    // СОБЫТИЯ (Events)
    // =========================================================================
    // События записываются в блокчейн и могут отслеживаться
    
    // Событие: бесплатный персонаж заминчен
    {
        "anonymous": false,
        "inputs": [
            {"indexed": true, "name": "player", "type": "address"},
            {"indexed": false, "name": "characterId", "type": "string"},
            {"indexed": false, "name": "timestamp", "type": "uint256"}
        ],
        "name": "FreeCharacterMinted",
        "type": "event"
    },
    
    // Событие: персонаж куплен
    {
        "anonymous": false,
        "inputs": [
            {"indexed": true, "name": "buyer", "type": "address"},
            {"indexed": false, "name": "characterId", "type": "string"},
            {"indexed": false, "name": "price", "type": "uint256"},
            {"indexed": false, "name": "timestamp", "type": "uint256"}
        ],
        "name": "CharacterPurchased",
        "type": "event"
    },
    
    // Событие: воскрешение куплено
    {
        "anonymous": false,
        "inputs": [
            {"indexed": true, "name": "buyer", "type": "address"},
            {"indexed": false, "name": "amount", "type": "uint256"},
            {"indexed": false, "name": "totalPrice", "type": "uint256"},
            {"indexed": false, "name": "timestamp", "type": "uint256"}
        ],
        "name": "RevivePurchased",
        "type": "event"
    },
    
    // Событие: воскрешение использовано
    {
        "anonymous": false,
        "inputs": [
            {"indexed": true, "name": "player", "type": "address"},
            {"indexed": false, "name": "revivesRemaining", "type": "uint256"},
            {"indexed": false, "name": "timestamp", "type": "uint256"}
        ],
        "name": "ReviveUsed",
        "type": "event"
    }
];

// =============================================================================
// КЛАСС SHOPCONTRACT
// =============================================================================

/**
 * Класс для работы с контрактом магазина
 * Предоставляет методы для всех операций с блокчейном
 */
class ShopContract {
    
    // =========================================================================
    // КОНСТРУКТОР
    // =========================================================================
    
    /**
     * Создаёт экземпляр ShopContract
     * Инициализирует все свойства как null/пустые
     */
    constructor() {
        // ethers.Contract - экземпляр контракта для вызова функций
        this.contract = null;
        
        // ethers.BrowserProvider - провайдер для взаимодействия с блокчейном
        this.provider = null;
        
        // ethers.Signer - объект для подписи транзакций
        // ВАЖНО: контракт должен быть создан с signer для отправки транзакций!
        this.signer = null;
        
        // Адрес кошелька пользователя (0x...)
        this.userAddress = null;
        
        // =====================================================================
        // ЛОКАЛЬНЫЙ КЭШ ДАННЫХ ИГРОКА
        // =====================================================================
        // Кэшируем данные чтобы не делать запросы к блокчейну каждый раз
        
        // Set с ID купленных персонажей
        this._ownedCharacters = new Set();
        
        // ! DEV MODE: auto-unlock imelda without wallet connection
        const isDevMode = window.location.search.includes('dev');
        if (isDevMode) {
            this._ownedCharacters.add('imelda');
            console.log('[ShopContract] 🔧 DEV MODE - imelda auto-unlocked');
        }
        
        // Количество доступных воскрешений
        this._revivesAvailable = 0;
        
        // Флаг: заминтил ли бесплатного персонажа
        this._hasMintedFree = false;
    }
    
    // =========================================================================
    // МЕТОД: isInitialized
    // =========================================================================
    
    /**
     * Проверяет, инициализирован ли контракт
     * Возвращает true только если все необходимые компоненты готовы
     * 
     * @returns {boolean} true если контракт готов к работе
     */
    isInitialized() {
        // Проверяем наличие всех трёх компонентов:
        // 1. contract - экземпляр контракта
        // 2. signer - объект для подписи (нужен для транзакций)
        // 3. userAddress - адрес пользователя
        return !!(this.contract && this.signer && this.userAddress);
    }
    
    // =========================================================================
    // МЕТОД: init
    // =========================================================================
    
    /**
     * Инициализация контракта
     * Создаёт провайдер, получает signer и создаёт экземпляр контракта
     * 
     * @async
     * @param {Object} [ethProvider] - Опциональный провайдер (если не передан - определит автоматически)
     * @returns {Promise<boolean>} true если инициализация успешна
     */
    async init(ethProvider) {
        // Проверяем что адрес контракта установлен
        if (SHOP_CONFIG.contractAddress === '0x0000000000000000000000000000000000000000') {
            console.warn('⚠️ Shop contract address not set!');
            return false;
        }
        
        // =====================================================================
        // ОПРЕДЕЛЕНИЕ ПРОВАЙДЕРА
        // =====================================================================
        
        // Используем переданный провайдер или ищем автоматически
        let provider = ethProvider;
        
        if (!provider) {
            // Приоритет 1: Base.app SDK wallet (Smart Wallet)
            if (window.miniAppSdk && window.miniAppSdk.wallet && window.miniAppSdk.wallet.ethProvider) {
                provider = window.miniAppSdk.wallet.ethProvider;
                console.log('[ShopContract] Using Base.app SDK wallet');
            } 
            // Приоритет 2: MetaMask / browser wallet
            else if (window.ethereum) {
                provider = window.ethereum;
                console.log('[ShopContract] Using MetaMask');
            } 
            // Нет провайдера - ошибка
            else {
                console.error('[ShopContract] No wallet provider!');
                return false;
            }
        }
        
        try {
            // =================================================================
            // ЗАПРОС АККАУНТОВ
            // =================================================================
            
            // eth_requestAccounts показывает popup подключения в кошельке
            const accounts = await provider.request({ method: 'eth_requestAccounts' });
            
            // Проверяем что получили аккаунт
            if (!accounts || !accounts[0]) {
                console.error('[ShopContract] No accounts returned');
                return false;
            }
            
            // Сохраняем адрес пользователя
            this.userAddress = accounts[0];
            console.log('[ShopContract] User address:', this.userAddress);
            
            // =================================================================
            // СОЗДАНИЕ ETHERS ПРОВАЙДЕРА И SIGNER
            // =================================================================
            
            // Проверяем что ethers.js загружен
            if (typeof ethers === 'undefined') {
                console.error('[ShopContract] ethers.js not loaded!');
                return false;
            }
            
            // BrowserProvider - обёртка ethers.js над window.ethereum / SDK provider
            // Позволяет использовать удобный API ethers.js
            const ethersProvider = new ethers.BrowserProvider(provider);
            
            // getSigner() - получает Signer для подписи транзакций
            // Signer связан с аккаунтом пользователя в кошельке
            this.signer = await ethersProvider.getSigner();
            this.provider = ethersProvider;
            
            console.log('[ShopContract] Signer address:', await this.signer.getAddress());
            
            // =================================================================
            // СОЗДАНИЕ ЭКЗЕМПЛЯРА КОНТРАКТА
            // =================================================================
            
            // ethers.Contract - объект для взаимодействия со смарт-контрактом
            // ВАЖНО: передаём SIGNER, не provider!
            // С provider можно только читать, с signer - отправлять транзакции
            this.contract = new ethers.Contract(
                SHOP_CONFIG.contractAddress,  // Адрес контракта
                SHOP_ABI,                      // ABI контракта
                this.signer                    // Signer для подписи транзакций!
            );
            
            console.log('[ShopContract] ✅ Contract created with signer');
            
            // =================================================================
            // ЗАГРУЗКА ДАННЫХ ИГРОКА
            // =================================================================
            
            // Загружаем текущие данные из контракта в кэш
            await this.refreshPlayerData();
            
            console.log('[ShopContract] ✅ Initialized for', this.userAddress);
            return true;
            
        } catch (error) {
            console.error('[ShopContract] ❌ Init failed:', error);
            return false;
        }
    }
    
    // =========================================================================
    // МЕТОД: refreshPlayerData
    // =========================================================================
    
    /**
     * Обновляет кэш данных игрока из контракта
     * Загружает: воскрешения, статус минта, купленных персонажей
     * 
     * @async
     */
    async refreshPlayerData() {
        // ! DEV MODE: skip blockchain calls, imelda already added in constructor
        const isDevMode = window.location.search.includes('dev');
        if (isDevMode) {
            if (!this._ownedCharacters.has('imelda')) {
                this._ownedCharacters.add('imelda');
            }
            console.log('[ShopContract] 🔧 DEV MODE - skipping blockchain refresh');
            return;
        }
        
        // Проверяем что контракт и адрес доступны
        if (!this.contract || !this.userAddress) return;
        
        try {
            // =================================================================
            // ПОЛУЧЕНИЕ ВОСКРЕШЕНИЙ
            // =================================================================
            
            // getRevives(address) - view функция, возвращает uint256
            const revives = await this.contract.getRevives(this.userAddress);
            // Number() конвертирует BigInt в обычное число
            this._revivesAvailable = Number(revives);
            
            // =================================================================
            // ПРОВЕРКА МИНТА БЕСПЛАТНОГО ПЕРСОНАЖА
            // =================================================================
            
            // hasMintedFree(address) - view функция, возвращает bool
            this._hasMintedFree = await this.contract.hasMintedFree(this.userAddress);
            
            // =================================================================
            // ПРОВЕРКА ВЛАДЕНИЯ ПЕРСОНАЖАМИ
            // =================================================================
            
            // Получаем список всех ID персонажей из игры
            const characterIds = this.getAllCharacterIds();
            
            // Очищаем кэш и проверяем каждого персонажа
            this._ownedCharacters = new Set();
            
            // FIX: Если уже заминтил бесплатного персонажа - добавляем Imelda
            if (this._hasMintedFree) {
                this._ownedCharacters.add('imelda');
                console.log('[ShopContract] ✅ Imelda added (hasMintedFree=true)');
            }
            
            // Проверяем каждого персонажа отдельно
            // Это надёжнее чем batch запрос который может упасть
            for (const charId of characterIds) {
                try {
                    // hasCharacter(address, string) - view функция
                    const hasChar = await this.contract.hasCharacter(this.userAddress, charId);
                    if (hasChar) {
                        this._ownedCharacters.add(charId);
                        console.log('[ShopContract] ✅ Owned:', charId);
                    }
                } catch (e) {
                    // Логируем ошибку для отладки
                    console.warn('[ShopContract] Error checking', charId, ':', e.message);
                }
            }
            
            console.log('📦 Player data from contract:', {
                revives: this._revivesAvailable,
                hasMintedFree: this._hasMintedFree,
                ownedFromContract: [...this._ownedCharacters]
            });
            
            // =================================================================
            // ОБНОВЛЕНИЕ UI
            // =================================================================
            
            // Перерендериваем экран персонажей если он открыт
            if (typeof window.ui !== 'undefined' && window.ui.renderCharacterSelect) {
                window.ui.renderCharacterSelect();
            }
            
        } catch (error) {
            console.error('Failed to refresh player data:', error);
        }
    }
    
    // =========================================================================
    // МЕТОД: getAllCharacterIds
    // =========================================================================
    
    /**
     * Возвращает список всех ID персонажей в игре
     * Пытается взять из GAME_DATA, иначе использует fallback список
     * 
     * @returns {string[]} Массив ID персонажей
     */
    getAllCharacterIds() {
        // Пытаемся получить из глобальных данных игры
        if (typeof GAME_DATA !== 'undefined' && GAME_DATA.characters) {
            return Object.keys(GAME_DATA.characters);
        }
        
        // Fallback список если GAME_DATA недоступен
        // ВАЖНО: ID должны совпадать с GAME_DATA.characters
        return [
            'antonio', 'imelda', 'pasqualina', 'gennaro', 'arca', 'porta', 
            'poe', 'suorClerici', 'dommario', 'krochi', 'exdash', 'redDeath', 'mortis',
            'vampira', 'ragnar', 'luna', 'ironclad', 'flash', 'ignis', 'lucky'
        ];
    }
    
    // =========================================================================
    // МЕТОД: mintFreeCharacter
    // =========================================================================
    
    /**
     * Минтит бесплатного стартового персонажа (Imelda)
     * Можно вызвать только один раз на адрес
     * 
     * @async
     * @returns {Promise<boolean>} true если минт успешен
     */
    async mintFreeCharacter() {
        // Rate limiting - предотвращаем спам
        if (!canMakeBlockchainCall()) {
            if (typeof showToast !== 'undefined') showToast('Please wait a moment...', 'info');
            return false;
        }
        
        // Проверка: контракт инициализирован?
        if (!this.contract) {
            console.error('[ShopContract] Contract not initialized!');
            
            // Пытаемся автоматически инициализировать
            const success = await this.init();
            if (!success) {
                if (typeof showToast !== 'undefined') showToast('Please connect your wallet first!', 'warning');
                return false;
            }
        }
        
        // Проверка: уже заминтил?
        if (this._hasMintedFree) {
            console.log('Free character already minted!');
            return true;  // Возвращаем true - персонаж уже есть
        }
        
        try {
            // Показываем индикатор загрузки
            this._showLoading('Minting character...');
            
            // =================================================================
            // ВЫЗОВ ФУНКЦИИ КОНТРАКТА
            // =================================================================
            
            // contract.mintFreeCharacter() - вызывает функцию контракта
            // Возвращает TransactionResponse (pending транзакция)
            const tx = await this.contract.mintFreeCharacter();
            
            console.log('📤 Transaction sent:', tx.hash);
            
            // Показываем что ждём подтверждения
            this._showLoading('Waiting for confirmation...');
            
            // FIX #26: tx.wait() с timeout (60 секунд)
            // FIX #29: Проверка receipt.status
            const receipt = await Promise.race([
                tx.wait(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Transaction timeout (60s)')), 60000))
            ]);
            
            // Проверяем статус транзакции
            if (receipt.status !== 1) {
                throw new Error('Transaction reverted');
            }
            
            console.log('✅ Free character minted!');
            
            // =================================================================
            // ОБНОВЛЕНИЕ КЭША
            // =================================================================
            
            this._hasMintedFree = true;
            this._ownedCharacters.add('imelda');
            
            // Скрываем загрузку и показываем успех
            this._hideLoading();
            this._showSuccess('Imelda unlocked!');
            
            // Обновляем UI
            if (typeof window.ui !== 'undefined' && window.ui.renderCharacterSelect) {
                window.ui.renderCharacterSelect();
            }
            
            return true;
            
        } catch (error) {
            this._hideLoading();
            console.error('❌ Mint failed:', error);
            
            // =================================================================
            // ОБРАБОТКА ОШИБОК
            // =================================================================
            
            // ACTION_REJECTED - пользователь отменил в кошельке
            if (error.code === 'ACTION_REJECTED') {
                this._showError('Transaction cancelled');
            } 
            // FreeCharacterAlreadyMinted - уже заминтил (ошибка контракта)
            else if (error.message?.includes('FreeCharacterAlreadyMinted')) {
                this._showError('You already have the free character');
                this._hasMintedFree = true;  // Обновляем кэш
            } 
            // Другая ошибка
            else {
                this._showError('Mint error: ' + (error.reason || error.message));
            }
            
            return false;
        }
    }
    
    // =========================================================================
    // МЕТОД: buyCharacter
    // =========================================================================
    
    /**
     * Покупка персонажа за ETH
     * 
     * @async
     * @param {string} characterId - ID персонажа для покупки
     * @returns {Promise<boolean>} true если покупка успешна
     */
    async buyCharacter(characterId) {
        // FIX #75: Race condition prevention
        if (this._isPurchasing) {
            if (typeof showToast !== 'undefined') showToast('Purchase in progress...', 'info');
            return false;
        }
        
        // Rate limiting - предотвращаем спам
        if (!canMakeBlockchainCall()) {
            if (typeof showToast !== 'undefined') showToast('Please wait a moment...', 'info');
            return false;
        }
        
        // FIX #57: Валидация characterId
        if (!characterId || typeof characterId !== 'string') {
            console.error('[ShopContract] Invalid characterId:', characterId);
            return false;
        }
        
        // FIX #57: Проверка что персонаж существует в данных игры
        if (typeof GAME_DATA !== 'undefined' && GAME_DATA.characters) {
            if (!GAME_DATA.characters[characterId]) {
                console.error('[ShopContract] Character not found:', characterId);
                if (typeof showToast !== 'undefined') showToast('Invalid character!', 'error');
                return false;
            }
        }
        
        // Проверка инициализации
        if (!this.contract) {
            console.error('[ShopContract] Contract not initialized!');
            const success = await this.init();
            if (!success) {
                if (typeof showToast !== 'undefined') showToast('Please connect your wallet first!', 'warning');
                return false;
            }
        }
        
        // Если это бесплатный персонаж - используем mintFreeCharacter
        if (characterId.toLowerCase() === SHOP_CONFIG.freeCharacter) {
            console.log('Use mintFreeCharacter() for Imelda!');
            return this.mintFreeCharacter();
        }
        
        // Проверка: уже владеет?
        if (this._ownedCharacters.has(characterId.toLowerCase())) {
            console.log('Character already owned!');
            return true;
        }
        
        // FIX #75: Устанавливаем флаг покупки
        this._isPurchasing = true;
        
        try {
            this._showLoading('Buying character...');
            
            // =================================================================
            // ВЫЗОВ PAYABLE ФУНКЦИИ
            // =================================================================
            
            // buyCharacter - payable функция, требует отправки ETH
            // value: ethers.parseEther() конвертирует строку ETH в wei
            const tx = await this.contract.buyCharacter(characterId, {
                value: ethers.parseEther(SHOP_CONFIG.characterPrice)
            });
            
            console.log('📤 Transaction sent:', tx.hash);
            
            this._showLoading('Waiting for confirmation...');
            
            // FIX #26: tx.wait() с timeout (60 секунд)
            // FIX #29: Проверка receipt.status
            const receipt = await Promise.race([
                tx.wait(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Transaction timeout (60s)')), 60000))
            ]);
            
            if (receipt.status !== 1) {
                throw new Error('Transaction reverted');
            }
            
            console.log('✅ Character purchased!');
            
            // Обновляем кэш
            this._ownedCharacters.add(characterId.toLowerCase());
            
            this._hideLoading();
            this._isPurchasing = false;  // FIX #75: сброс флага
            this._showSuccess(`${characterId} purchased!`);
            
            // Обновляем UI
            if (typeof window.ui !== 'undefined' && window.ui.renderCharacterSelect) {
                window.ui.renderCharacterSelect();
            }
            
            return true;
            
        } catch (error) {
            this._hideLoading();
            this._isPurchasing = false;  // FIX #75: сброс флага при ошибке
            console.error('❌ Buy character failed:', error);
            console.log('Error code:', error.code);
            console.log('Error message:', error.message);
            
            // Проверяем все возможные варианты insufficient funds
            const isInsufficientFunds = 
                error.code === 'INSUFFICIENT_FUNDS' ||
                error.message?.toLowerCase().includes('insufficient funds') ||
                error.message?.includes('INSUFFICIENT_FUNDS') ||
                error.info?.error?.message?.includes('insufficient funds');
            
            console.log('Is insufficient funds:', isInsufficientFunds);
            
            if (error.code === 'ACTION_REJECTED') {
                this._showError('Transaction cancelled');
            } else if (isInsufficientFunds) {
                this._showInsufficientFunds();
            } else {
                this._showError('Purchase error: ' + (error.reason || error.message));
            }
            
            return false;
        }
    }
    
    // =========================================================================
    // МЕТОД: buyRevive
    // =========================================================================
    
    /**
     * Покупка воскрешений
     * 
     * @async
     * @param {number} [amount=1] - Количество воскрешений
     * @returns {Promise<boolean>} true если покупка успешна
     */
    async buyRevive(amount = 1) {
        // Rate limiting - предотвращаем спам
        if (!canMakeBlockchainCall()) {
            if (typeof showToast !== 'undefined') showToast('Please wait a moment...', 'info');
            return false;
        }
        
        if (!this.contract) {
            console.error('[ShopContract] Contract not initialized!');
            const success = await this.init();
            if (!success) {
                if (typeof showToast !== 'undefined') showToast('Please connect your wallet first!', 'warning');
                return false;
            }
        }
        
        try {
            this._showLoading('Buying revive...');
            
            // Вычисляем общую цену
            const totalPrice = (parseFloat(SHOP_CONFIG.revivePrice) * amount).toFixed(5);
            
            let tx;
            
            // Для одного воскрешения используем buyRevive()
            // Для нескольких - buyRevives(amount)
            if (amount === 1) {
                tx = await this.contract.buyRevive({
                    value: ethers.parseEther(SHOP_CONFIG.revivePrice)
                });
            } else {
                tx = await this.contract.buyRevives(amount, {
                    value: ethers.parseEther(totalPrice)
                });
            }
            
            console.log('📤 Transaction sent:', tx.hash);
            
            this._showLoading('Waiting for confirmation...');
            
            // FIX #26: tx.wait() с timeout (60 секунд)
            // FIX #29: Проверка receipt.status
            const receipt = await Promise.race([
                tx.wait(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Transaction timeout (60s)')), 60000))
            ]);
            
            if (receipt.status !== 1) {
                throw new Error('Transaction reverted');
            }
            
            console.log('✅ Revive purchased!');
            
            // Обновляем кэш
            this._revivesAvailable += amount;
            
            this._hideLoading();
            // НЕ показываем модалку успеха - игрок сразу воскреснет
            // this._showSuccess(`Purchased ${amount} revive(s)!`);
            
            return true;
            
        } catch (error) {
            this._hideLoading();
            console.error('❌ Buy revive failed:', error);
            
            if (error.code === 'ACTION_REJECTED') {
                this._showError('Transaction cancelled');
            } else if (error.code === 'INSUFFICIENT_FUNDS' || error.message?.includes('insufficient funds') || error.message?.includes('INSUFFICIENT_FUNDS')) {
                this._showInsufficientFunds();
            } else {
                this._showError('Purchase error: ' + (error.reason || error.message));
            }
            
            return false;
        }
    }
    
    // =========================================================================
    // МЕТОД: useRevive
    // =========================================================================
    
    /**
     * Использование воскрешения (при смерти персонажа)
     * 
     * @async
     * @returns {Promise<boolean>} true если воскрешение успешно
     */
    async useRevive() {
        if (!this.contract) {
            console.error('Contract not initialized');
            return false;
        }
        
        // Проверяем кэш - есть ли воскрешения
        if (this._revivesAvailable <= 0) {
            console.log('No revives available');
            return false;
        }
        
        try {
            this._showLoading('Reviving...');
            
            // useRevive() - nonpayable функция
            const tx = await this.contract.useRevive();
            await tx.wait();
            
            // Уменьшаем кэш
            this._revivesAvailable--;
            
            this._hideLoading();
            console.log('✅ Revive used! Remaining:', this._revivesAvailable);
            
            return true;
            
        } catch (error) {
            this._hideLoading();
            console.error('❌ Use revive failed:', error);
            return false;
        }
    }
    
    // =========================================================================
    // ГЕТТЕРЫ ДЛЯ КЭШИРОВАННЫХ ДАННЫХ
    // =========================================================================
    
    /**
     * Проверяет владение персонажем (из кэша)
     * @param {string} characterId - ID персонажа
     * @returns {boolean} true если владеет
     */
    hasCharacter(characterId) {
        return this._ownedCharacters.has(characterId.toLowerCase());
    }
    
    /**
     * Возвращает количество воскрешений (из кэша)
     * @returns {number} Количество воскрешений
     */
    getRevives() {
        return this._revivesAvailable;
    }
    
    /**
     * Проверяет можно ли воскреснуть
     * @returns {boolean} true если есть воскрешения
     */
    canRevive() {
        return this._revivesAvailable > 0;
    }
    
    /**
     * Проверяет заминтил ли бесплатного персонажа (из кэша)
     * @returns {boolean} true если заминтил
     */
    hasMintedFree() {
        return this._hasMintedFree;
    }
    
    /**
     * Проверяет нужно ли показывать кнопку MINT для Imelda
     * @returns {boolean} true если нужно показать MINT
     */
    needsMintFree() {
        return !this._hasMintedFree;
    }
    
    // =========================================================================
    // UI HELPER МЕТОДЫ
    // =========================================================================
    
    /**
     * Показывает индикатор загрузки
     * @param {string} message - Текст для отображения
     */
    _showLoading(message) {
        console.log('⏳', message);
        
        // Удаляем предыдущий
        const existing = document.getElementById('shop-loading');
        if (existing) existing.remove();
        
        const loader = document.createElement('div');
        loader.id = 'shop-loading';
        loader.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0, 0, 0, 0.95);
            border: 3px solid #ffd700;
            padding: 25px 40px;
            z-index: 999999;
            text-align: center;
            box-shadow: 0 0 30px rgba(255, 215, 0, 0.3);
        `;
        loader.innerHTML = `
            <div style="
                width: 30px;
                height: 30px;
                border: 3px solid #333;
                border-top-color: #ffd700;
                border-radius: 50%;
                margin: 0 auto 15px;
                animation: spin 1s linear infinite;
            "></div>
            <p style="
                font-family: 'Press Start 2P', monospace;
                font-size: 10px;
                color: #ffd700;
                margin: 0;
            ">${message}</p>
        `;
        
        // Добавляем анимацию вращения
        if (!document.getElementById('shop-spinner-style')) {
            const style = document.createElement('style');
            style.id = 'shop-spinner-style';
            style.textContent = '@keyframes spin { to { transform: rotate(360deg); } }';
            document.head.appendChild(style);
        }
        
        document.body.appendChild(loader);
    }
    
    /**
     * Скрывает индикатор загрузки
     */
    _hideLoading() {
        const loader = document.getElementById('shop-loading');
        if (loader) loader.remove();
    }
    
    /**
     * Показывает сообщение об успехе
     * @param {string} message - Текст сообщения
     */
    _showSuccess(message) {
        console.log('✅', message);
        
        // Удаляем предыдущий
        const existing = document.getElementById('shop-success');
        if (existing) existing.remove();
        
        const toast = document.createElement('div');
        toast.id = 'shop-success';
        toast.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) scale(0);
            background: linear-gradient(180deg, #1a2a1a 0%, #0f1a0f 100%);
            border: 4px solid #22c55e;
            padding: 30px 50px;
            z-index: 999999;
            text-align: center;
            box-shadow: 0 0 40px rgba(34, 197, 94, 0.5);
            animation: popIn 0.3s ease forwards;
        `;
        toast.innerHTML = `
            <div style="font-size: 40px; margin-bottom: 15px;">✅</div>
            <p style="
                font-family: 'Press Start 2P', monospace;
                font-size: 12px;
                color: #22c55e;
                margin: 0;
                text-shadow: 0 0 10px rgba(34, 197, 94, 0.5);
            ">${message}</p>
        `;
        
        // Добавляем анимацию
        if (!document.getElementById('shop-popup-style')) {
            const style = document.createElement('style');
            style.id = 'shop-popup-style';
            style.textContent = `
                @keyframes popIn { 
                    0% { transform: translate(-50%, -50%) scale(0); }
                    50% { transform: translate(-50%, -50%) scale(1.1); }
                    100% { transform: translate(-50%, -50%) scale(1); }
                }
                @keyframes popOut { 
                    0% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
                    100% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(toast);
        
        // Автоматически скрыть через 2.5 секунды (используем globalTimers если доступен)
        const timerFn = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
        timerFn(() => {
            toast.style.animation = 'popOut 0.3s ease forwards';
            timerFn(() => toast.remove(), 300);
        }, 2500);
    }
    
    /**
     * Показывает сообщение об ошибке
     * @param {string} message - Текст ошибки
     */
    _showError(message) {
        console.error('❌', message);
        
        // Удаляем предыдущий
        const existing = document.getElementById('shop-error');
        if (existing) existing.remove();
        
        const toast = document.createElement('div');
        toast.id = 'shop-error';
        toast.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) scale(0);
            background: linear-gradient(180deg, #2a1a1a 0%, #1a0f0f 100%);
            border: 4px solid #ef4444;
            padding: 30px 50px;
            z-index: 999999;
            text-align: center;
            box-shadow: 0 0 40px rgba(239, 68, 68, 0.5);
            animation: popIn 0.3s ease forwards;
        `;
        toast.innerHTML = `
            <div style="font-size: 40px; margin-bottom: 15px;">❌</div>
            <p style="
                font-family: 'Press Start 2P', monospace;
                font-size: 10px;
                color: #ef4444;
                margin: 0;
                text-shadow: 0 0 10px rgba(239, 68, 68, 0.5);
            ">${message}</p>
        `;
        
        document.body.appendChild(toast);
        
        // Автоматически скрыть через 3 секунды (используем globalTimers если доступен)
        const hideTimer = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
        hideTimer(() => {
            toast.style.animation = 'popOut 0.3s ease forwards';
            hideTimer(() => toast.remove(), 300);
        }, 3000);
    }
    
    /**
     * Показывает специальное уведомление о недостаточных средствах
     */
    _showInsufficientFunds() {
        console.log('🔶 Showing insufficient funds modal');
        
        // Удаляем все предыдущие модальные окна
        // FIX: for-i вместо forEach
        const modalIds = ['shop-insufficient', 'shop-loading', 'shop-error', 'shop-success'];
        for (let i = 0; i < modalIds.length; i++) {
            const el = document.getElementById(modalIds[i]);
            if (el) el.remove();
        }
        
        const toast = document.createElement('div');
        toast.id = 'shop-insufficient';
        toast.style.cssText = `
            position: fixed !important;
            top: 50% !important;
            left: 50% !important;
            transform: translate(-50%, -50%) !important;
            background: linear-gradient(180deg, #2a2a1a 0%, #1a1a0f 100%) !important;
            border: 4px solid #f59e0b !important;
            padding: 30px 40px !important;
            z-index: 9999999 !important;
            text-align: center !important;
            box-shadow: 0 0 40px rgba(245, 158, 11, 0.5) !important;
            max-width: 320px !important;
            display: block !important;
            visibility: visible !important;
            opacity: 1 !important;
        `;
        toast.innerHTML = `
            <div style="font-size: 50px; margin-bottom: 15px;">💸</div>
            <p style="
                font-family: 'Press Start 2P', monospace;
                font-size: 12px;
                color: #f59e0b;
                margin: 0 0 10px 0;
                text-shadow: 0 0 10px rgba(245, 158, 11, 0.5);
            ">Insufficient Funds!</p>
            <p style="
                font-family: 'Press Start 2P', monospace;
                font-size: 8px;
                color: #888;
                margin: 0;
            ">Add more ETH to your wallet</p>
            <button onclick="this.parentElement.remove()" style="
                margin-top: 20px;
                padding: 10px 25px;
                font-family: 'Press Start 2P', monospace;
                font-size: 9px;
                background: #f59e0b;
                border: none;
                color: #000;
                cursor: pointer;
            ">OK</button>
        `;
        
        document.body.appendChild(toast);
        console.log('🔶 Modal added to DOM:', toast);
        
        // Автоматически скрыть через 5 секунд (используем globalTimers если доступен)
        const autoHideTimer = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
        autoHideTimer(() => {
            if (toast.parentElement) {
                toast.remove();
            }
        }, 5000);
    }
}

// =============================================================================
// СОЗДАНИЕ ГЛОБАЛЬНОГО ЭКЗЕМПЛЯРА
// =============================================================================

/**
 * Глобальный экземпляр ShopContract
 * Используется во всём приложении
 * @type {ShopContract}
 */
const shopContract = new ShopContract();

// =============================================================================
// ЭКСПОРТ
// =============================================================================

// Делаем доступными глобально для использования в других модулях
if (typeof window !== 'undefined') {
    window.shopContract = shopContract;      // Экземпляр контракта
    window.SHOP_CONFIG = SHOP_CONFIG;        // Конфигурация
}
