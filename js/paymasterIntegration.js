/**
 * ============================================================================
 * COINBASE PAYMASTER INTEGRATION
 * ============================================================================
 * 
 * Этот модуль отвечает за:
 * - GASLESS (бесплатные) транзакции через Coinbase Paymaster
 * - Интеграцию с EIP-5792 (wallet_sendCalls)
 * - Отправку транзакций через Base.app Smart Wallet или MetaMask
 * - Кэширование данных игрока
 * 
 * Paymaster оплачивает gas за пользователя - пользователь платит только
 * за товар (персонаж, воскрешение), но не за комиссию сети!
 * 
 * ВАЖНО: Paymaster работает только с ERC-4337 Smart Wallets (Coinbase Wallet)
 * Для обычных EOA кошельков (MetaMask) используется стандартная транзакция
 */

// =============================================================================
// КОНФИГУРАЦИЯ PAYMASTER
// =============================================================================

/**
 * Настройки Paymaster и контракта
 * @type {Object}
 */
const PAYMASTER_CONFIG = {
    // =========================================================================
    // API KEY COINBASE DEVELOPER PORTAL
    // =========================================================================
    // Получен на https://portal.cdp.coinbase.com/
    // Этот ключ авторизует наше приложение для использования Paymaster
    apiKey: 'de70d25b-aa54-43d3-b048-47f13159051c',
    
    // =========================================================================
    // СЕТЬ BASE
    // =========================================================================
    // Chain ID в десятичном и hex формате
    chainId: 8453,           // Base Mainnet в десятичной системе
    chainIdHex: '0x2105',    // Base Mainnet в hex (для RPC вызовов)
    
    // =========================================================================
    // PAYMASTER ENDPOINT
    // =========================================================================
    // URL для отправки gasless транзакций
    // Coinbase предоставляет этот endpoint для спонсирования gas
    paymasterUrl: 'https://api.developer.coinbase.com/rpc/v1/base/de70d25b-aa54-43d3-b048-47f13159051c',
    
    // =========================================================================
    // АДРЕС КОНТРАКТА
    // =========================================================================
    // MagicBaserShopV2 развёрнутый на Base Mainnet
    contractAddress: '0x083002EF3CB83df3c2C09511D8c60a182B8CbdcF',
    
    // =========================================================================
    // ЦЕНЫ - используем глобальные константы если доступны
    // =========================================================================
    get characterPrice() {
        return (typeof PRICES !== 'undefined') ? PRICES.CHARACTER : '0.00030';
    },
    get revivePrice() {
        return (typeof PRICES !== 'undefined') ? PRICES.REVIVE : '0.00030';
    }
};

// =============================================================================
// ИНТЕРФЕЙС КОНТРАКТА (ABI)
// =============================================================================

/**
 * Ethers Interface для кодирования вызовов функций контракта
 * Инициализируется лениво когда ethers.js загружен
 * @type {ethers.Interface|null}
 */
let SHOP_INTERFACE = null;

/**
 * Получает или создаёт ethers.Interface для контракта
 * Interface используется для кодирования/декодирования данных транзакций
 * 
 * @returns {ethers.Interface|null} Интерфейс контракта или null
 */
function getShopInterface() {
    // Ленивая инициализация - создаём только когда нужно
    if (!SHOP_INTERFACE && typeof ethers !== 'undefined') {
        // Создаём Interface из массива сигнатур функций
        // Это компактный формат ABI
        SHOP_INTERFACE = new ethers.Interface([
            // Минт бесплатного персонажа (без оплаты)
            "function mintFreeCharacter() external",
            
            // Покупка персонажа (payable - требует ETH)
            "function buyCharacter(string characterId) external payable",
            
            // Покупка одного воскрешения
            "function buyRevive() external payable",
            
            // Покупка нескольких воскрешений
            "function buyRevives(uint256 amount) external payable",
            
            // Использование воскрешения
            "function useRevive() external",
            
            // View функции (только чтение, без газа)
            "function hasCharacter(address player, string characterId) view returns (bool)",
            "function hasMintedFree(address player) view returns (bool)",
            "function getRevives(address player) view returns (uint256)",
            "function getOwnedCharacters(address player, string[] characterIds) view returns (bool[])"
        ]);
    }
    return SHOP_INTERFACE;
}

// =============================================================================
// КЛАСС PAYMASTERMANAGER
// =============================================================================

/**
 * Менеджер для работы с Paymaster и транзакциями
 * Поддерживает как gasless транзакции (Smart Wallet) так и обычные (MetaMask)
 */
class PaymasterManager {
    
    // =========================================================================
    // КОНСТРУКТОР
    // =========================================================================
    
    /**
     * Создаёт экземпляр PaymasterManager
     * Инициализирует все свойства как null/false
     */
    constructor() {
        // Провайдер кошелька (SDK или MetaMask)
        this.ethProvider = null;
        
        // Адрес пользователя (0x...)
        this.userAddress = null;
        
        // ethers.Signer для подписи транзакций
        this.signer = null;
        
        // ethers.Contract для вызова функций контракта
        this.contract = null;
        
        // Флаг инициализации
        this.isInitialized = false;
        
        // Флаг: поддерживает ли кошелёк Paymaster (EIP-5792)
        // true только для Smart Wallets (Coinbase)
        this.supportsPaymaster = false;
        
        // =====================================================================
        // КЭШ ДАННЫХ ИГРОКА
        // =====================================================================
        
        // Set с ID купленных персонажей
        this.ownedCharacters = new Set();
        
        // Флаг: заминтил ли бесплатного персонажа
        this.hasMintedFreeChar = false;
        
        // Количество воскрешений
        this.revivesCount = 0;
    }
    
    // =========================================================================
    // МЕТОД: ИНИЦИАЛИЗАЦИЯ
    // =========================================================================
    
    /**
     * Инициализация менеджера
     * Определяет провайдер, получает аккаунты, создаёт контракт
     * 
     * @async
     * @param {Object} [ethProvider] - Опциональный провайдер кошелька
     * @returns {Promise<boolean>} true если инициализация успешна
     */
    async init(ethProvider = null) {
        try {
            // =================================================================
            // ОПРЕДЕЛЕНИЕ ПРОВАЙДЕРА КОШЕЛЬКА
            // =================================================================
            
            let provider = null;
            
            // Приоритет 1: Base.app SDK Smart Wallet
            // Это кошелёк внутри Base.app, поддерживает EIP-5792
            if (window.miniAppSdk && window.miniAppSdk.wallet && window.miniAppSdk.wallet.ethProvider) {
                provider = window.miniAppSdk.wallet.ethProvider;
                console.log('[Paymaster] Using Base.app Smart Wallet');
            } 
            // Приоритет 2: Переданный провайдер
            else if (ethProvider) {
                provider = ethProvider;
                console.log('[Paymaster] Using provided ethProvider');
            } 
            // Приоритет 3: MetaMask / Browser Wallet
            else if (window.ethereum) {
                provider = window.ethereum;
                console.log('[Paymaster] Using MetaMask');
            }
            
            // Если провайдер не найден - выходим
            if (!provider) {
                console.warn('[Paymaster] No wallet provider found');
                return false;
            }
            
            // Сохраняем провайдер
            this.ethProvider = provider;
            
            // =================================================================
            // ЗАПРОС АККАУНТОВ
            // =================================================================
            
            console.log('[Paymaster] Requesting accounts...');
            
            // eth_requestAccounts - стандартный метод EIP-1102
            // Показывает popup для подключения аккаунта
            const accounts = await provider.request({
                method: 'eth_requestAccounts'
            });
            
            // Проверяем что получили аккаунт
            if (!accounts || !accounts[0]) {
                console.warn('[Paymaster] No accounts returned');
                return false;
            }
            
            // Сохраняем адрес
            this.userAddress = accounts[0];
            console.log('[Paymaster] User address:', this.userAddress);
            
            // =================================================================
            // СОЗДАНИЕ ETHERS КОНТРАКТА
            // =================================================================
            
            if (typeof ethers !== 'undefined') {
                try {
                    // BrowserProvider - обёртка ethers.js над провайдером
                    const ethersProvider = new ethers.BrowserProvider(provider);
                    
                    // Получаем Signer для подписи транзакций
                    this.signer = await ethersProvider.getSigner();
                    console.log('[Paymaster] Signer obtained:', await this.signer.getAddress());
                    
                    // Создаём экземпляр контракта С SIGNER
                    // ВАЖНО: нужен signer для отправки транзакций!
                    this.contract = new ethers.Contract(
                        PAYMASTER_CONFIG.contractAddress,  // Адрес контракта
                        [
                            // ABI функций контракта
                            "function mintFreeCharacter() external",
                            "function buyCharacter(string characterId) external payable",
                            "function buyRevive() external payable",
                            "function buyRevives(uint256 amount) external payable",
                            "function useRevive() external",
                            "function hasCharacter(address player, string characterId) view returns (bool)",
                            "function hasMintedFree(address player) view returns (bool)",
                            "function getRevives(address player) view returns (uint256)",
                            "function getOwnedCharacters(address player, string[] characterIds) view returns (bool[])"
                        ],
                        this.signer  // SIGNER для транзакций!
                    );
                    console.log('[Paymaster] ✅ Contract created with signer');
                    
                } catch (e) {
                    console.error('[Paymaster] ❌ Cannot create ethers contract:', e.message);
                    console.error('[Paymaster] Full error:', e);
                }
            } else {
                console.error('[Paymaster] ❌ ethers.js not loaded!');
            }
            
            // =================================================================
            // ПРОВЕРКА ПОДДЕРЖКИ PAYMASTER
            // =================================================================
            
            // Проверяем поддерживает ли кошелёк EIP-5792
            await this.checkPaymasterSupport();
            
            // =================================================================
            // ЗАГРУЗКА ДАННЫХ ИГРОКА
            // =================================================================
            
            // Загружаем данные из контракта
            await this.refreshPlayerData();
            
            // Устанавливаем флаг инициализации
            this.isInitialized = true;
            
            console.log('[Paymaster] Initialized:', {
                address: this.userAddress,
                supportsPaymaster: this.supportsPaymaster,
                hasContract: !!this.contract,
                isSmartWallet: !!(window.miniAppSdk && window.miniAppSdk.wallet)
            });
            
            return true;
            
        } catch (error) {
            console.error('[Paymaster] Init error:', error);
            return false;
        }
    }
    
    // =========================================================================
    // МЕТОД: ПРОВЕРКА ПОДДЕРЖКИ PAYMASTER
    // =========================================================================
    
    /**
     * Проверяет поддерживает ли кошелёк EIP-5792 Paymaster
     * Smart Wallets (Coinbase) поддерживают, EOA (MetaMask) - нет
     * 
     * @async
     */
    async checkPaymasterSupport() {
        try {
            // wallet_getCapabilities - метод EIP-5792
            // Возвращает объект с возможностями кошелька для каждой сети
            const capabilities = await this.ethProvider.request({
                method: 'wallet_getCapabilities',
                params: [this.userAddress]
            });
            
            // Проверяем capabilities для Base сети
            if (capabilities && capabilities[PAYMASTER_CONFIG.chainIdHex]) {
                const baseCapabilities = capabilities[PAYMASTER_CONFIG.chainIdHex];
                
                // paymasterService.supported = true означает поддержку Paymaster
                this.supportsPaymaster = baseCapabilities.paymasterService?.supported === true;
            }
            
            console.log('[Paymaster] Capabilities:', capabilities);
            console.log('[Paymaster] Supports paymaster:', this.supportsPaymaster);
            
        } catch (e) {
            // MetaMask и другие EOA кошельки не поддерживают этот метод
            console.log('[Paymaster] wallet_getCapabilities not supported:', e.message);
            this.supportsPaymaster = false;
        }
    }
    
    // =========================================================================
    // МЕТОД: ОТПРАВКА GASLESS ТРАНЗАКЦИИ
    // =========================================================================
    
    /**
     * Отправляет транзакцию с опциональной оплатой gas через Paymaster
     * Если Paymaster поддерживается - использует wallet_sendCalls (EIP-5792)
     * Иначе - fallback на обычную eth_sendTransaction
     * 
     * @async
     * @param {string} to - Адрес контракта
     * @param {string} data - Закодированные данные вызова функции
     * @param {string} [value='0x0'] - Количество ETH в hex (для payable функций)
     * @returns {Promise<string>} Hash транзакции или ID batch
     */
    async sendGaslessTransaction(to, data, value = '0x0') {
        // Проверка что кошелёк подключён
        if (!this.ethProvider || !this.userAddress) {
            throw new Error('Wallet not connected');
        }
        
        // Формируем объект вызова
        const call = {
            to: to,      // Адрес получателя (контракт)
            data: data,  // Данные транзакции
            value: value // ETH для payable функций
        };
        
        // =====================================================================
        // ВАРИАНТ 1: PAYMASTER (GASLESS)
        // =====================================================================
        
        if (this.supportsPaymaster) {
            console.log('[Paymaster] Sending gasless transaction via paymaster...');
            
            // wallet_sendCalls - метод EIP-5792
            // Отправляет batch транзакций с возможностью использования Paymaster
            const result = await this.ethProvider.request({
                method: 'wallet_sendCalls',
                params: [{
                    version: '1.0',                           // Версия протокола
                    chainId: PAYMASTER_CONFIG.chainIdHex,     // Сеть
                    from: this.userAddress,                   // Отправитель
                    calls: [call],                            // Массив вызовов
                    capabilities: {
                        // Указываем URL Paymaster для оплаты gas
                        paymasterService: {
                            url: PAYMASTER_CONFIG.paymasterUrl
                        }
                    }
                }]
            });
            
            console.log('[Paymaster] Transaction sent:', result);
            
            // Ждём подтверждения транзакции
            await this.waitForTransaction(result);
            
            return result;
        } 
        
        // =====================================================================
        // ВАРИАНТ 2: ОБЫЧНАЯ ТРАНЗАКЦИЯ (GAS ПЛАТИТ ПОЛЬЗОВАТЕЛЬ)
        // =====================================================================
        
        else {
            console.log('[Paymaster] Fallback to regular transaction (gas paid by user)');
            
            try {
                // eth_sendTransaction - стандартный метод отправки транзакции
                const txHash = await this.ethProvider.request({
                    method: 'eth_sendTransaction',
                    params: [{
                        from: this.userAddress,  // Отправитель
                        to: to,                  // Получатель (контракт)
                        data: data,              // Данные вызова
                        value: value             // ETH (для payable)
                    }]
                });
                
                console.log('[Paymaster] Transaction hash:', txHash);
                
                // Ждём receipt транзакции
                await this.waitForReceipt(txHash);
                
                return txHash;
                
            } catch (sendError) {
                // Если eth_sendTransaction не сработал - пробуем через ethers
                console.log('[Paymaster] eth_sendTransaction failed, trying ethers signer...');
                
                if (typeof ethers !== 'undefined') {
                    // Создаём provider и signer
                    const provider = new ethers.BrowserProvider(this.ethProvider);
                    const signer = await provider.getSigner();
                    
                    // Отправляем через signer
                    const tx = await signer.sendTransaction({
                        to: to,
                        data: data,
                        value: value === '0x0' ? 0n : BigInt(value)
                    });
                    
                    console.log('[Paymaster] Transaction sent via signer:', tx.hash);
                    
                    // Ждём майнинга
                    await tx.wait();
                    
                    return tx.hash;
                } else {
                    throw sendError;
                }
            }
        }
    }
    
    // =========================================================================
    // МЕТОД: ОЖИДАНИЕ WALLET_SENDCALLS
    // =========================================================================
    
    /**
     * Ожидает завершения wallet_sendCalls транзакции
     * Использует polling с wallet_getCallsStatus
     * 
     * @async
     * @param {string} callsId - ID batch транзакций от wallet_sendCalls
     * @returns {Promise<Object>} Статус транзакции
     */
    async waitForTransaction(callsId) {
        // Polling - проверяем статус каждые 2 секунды, максимум 60 раз (2 минуты)
        for (let i = 0; i < 60; i++) {
            try {
                // wallet_getCallsStatus - получает статус batch
                const status = await this.ethProvider.request({
                    method: 'wallet_getCallsStatus',
                    params: [callsId]
                });
                
                // CONFIRMED - транзакция подтверждена
                if (status.status === 'CONFIRMED') {
                    console.log('[Paymaster] Transaction confirmed');
                    return status;
                }
                
                // FAILED - транзакция не удалась
                if (status.status === 'FAILED') {
                    throw new Error('Transaction failed');
                }
                
            } catch (e) {
                // wallet_getCallsStatus может не поддерживаться
                // Игнорируем и продолжаем polling
            }
            
            // Ждём 2 секунды перед следующей проверкой
            const timerFn = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
            await new Promise(r => timerFn(r, 2000));
        }
        
        // Timeout после 2 минут
        throw new Error('Transaction timeout');
    }
    
    // =========================================================================
    // МЕТОД: ОЖИДАНИЕ RECEIPT
    // =========================================================================
    
    /**
     * Ожидает receipt обычной транзакции
     * Использует polling с eth_getTransactionReceipt
     * 
     * @async
     * @param {string} txHash - Hash транзакции
     * @returns {Promise<Object>} Receipt транзакции
     */
    async waitForReceipt(txHash) {
        // Polling каждые 2 секунды, максимум 60 раз
        for (let i = 0; i < 60; i++) {
            // eth_getTransactionReceipt - получает receipt
            const receipt = await this.ethProvider.request({
                method: 'eth_getTransactionReceipt',
                params: [txHash]
            });
            
            // Если receipt получен
            if (receipt) {
                // status 0x1 = успех
                if (receipt.status === '0x1') {
                    return receipt;
                } else {
                    // status 0x0 = revert
                    throw new Error('Transaction reverted');
                }
            }
            
            // Ждём 2 секунды
            const timerFn = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
            await new Promise(r => timerFn(r, 2000));
        }
        
        throw new Error('Transaction timeout');
    }
    
    // =========================================================================
    // МЕТОД: ОБНОВЛЕНИЕ ДАННЫХ ИГРОКА
    // =========================================================================
    
    /**
     * Загружает данные игрока из контракта в кэш
     * 
     * @async
     */
    async refreshPlayerData() {
        if (!this.userAddress) return;
        
        try {
            // =================================================================
            // ВАРИАНТ 1: ЧЕРЕЗ ETHERS CONTRACT
            // =================================================================
            
            if (this.contract) {
                // Проверяем статус бесплатного минта
                this.hasMintedFreeChar = await this.contract.hasMintedFree(this.userAddress);
                
                // Получаем количество воскрешений
                this.revivesCount = Number(await this.contract.getRevives(this.userAddress));
                
                // Проверяем владение персонажами
                const characterIds = ['imelda', 'antonio', 'pasqualina', 'gennaro', 'arca', 'porta', 'lama', 'suor', 'poe', 'clerici', 'dommario'];
                const owned = await this.contract.getOwnedCharacters(this.userAddress, characterIds);
                
                // Обновляем кэш
                this.ownedCharacters.clear();
                for (let i = 0; i < characterIds.length; i++) {
                    if (owned[i]) {
                        this.ownedCharacters.add(characterIds[i]);
                    }
                }
            } 
            
            // =================================================================
            // ВАРИАНТ 2: ЧЕРЕЗ RAW ETH_CALL
            // =================================================================
            
            else if (this.ethProvider) {
                const iface = getShopInterface();
                if (!iface) return;
                
                // Проверяем бесплатный минт
                const hasMintedData = iface.encodeFunctionData('hasMintedFree', [this.userAddress]);
                const hasMintedResult = await this.ethProvider.request({
                    method: 'eth_call',
                    params: [{ to: PAYMASTER_CONFIG.contractAddress, data: hasMintedData }, 'latest']
                });
                // Результат не ноль = true
                this.hasMintedFreeChar = hasMintedResult !== '0x0000000000000000000000000000000000000000000000000000000000000000';
                
                // Получаем воскрешения
                const revivesData = iface.encodeFunctionData('getRevives', [this.userAddress]);
                const revivesResult = await this.ethProvider.request({
                    method: 'eth_call',
                    params: [{ to: PAYMASTER_CONFIG.contractAddress, data: revivesData }, 'latest']
                });
                this.revivesCount = parseInt(revivesResult, 16);
                
                // Проверяем персонажей
                const characterIds = ['imelda', 'antonio', 'pasqualina', 'gennaro', 'arca', 'porta', 'lama', 'suor', 'poe', 'clerici', 'dommario'];
                const ownedData = iface.encodeFunctionData('getOwnedCharacters', [this.userAddress, characterIds]);
                const ownedResult = await this.ethProvider.request({
                    method: 'eth_call',
                    params: [{ to: PAYMASTER_CONFIG.contractAddress, data: ownedData }, 'latest']
                });
                
                // Декодируем результат
                const decoded = iface.decodeFunctionResult('getOwnedCharacters', ownedResult);
                this.ownedCharacters.clear();
                for (let i = 0; i < characterIds.length; i++) {
                    if (decoded[0][i]) {
                        this.ownedCharacters.add(characterIds[i]);
                    }
                }
            }
            
            console.log('[Paymaster] Player data:', {
                hasMintedFree: this.hasMintedFreeChar,
                revives: this.revivesCount,
                characters: [...this.ownedCharacters]
            });
            
        } catch (error) {
            console.error('[Paymaster] Refresh error:', error);
        }
    }
    
    // =========================================================================
    // МЕТОД: МИНТ БЕСПЛАТНОГО ПЕРСОНАЖА
    // =========================================================================
    
    /**
     * Минтит бесплатного персонажа (Imelda)
     * Использует eth_sendTransaction напрямую
     * 
     * @async
     * @returns {Promise<boolean>} true если успешно
     */
    async mintFreeCharacter() {
        // Проверка: уже заминтил?
        if (this.hasMintedFreeChar) {
            this._showError('Already minted free character');
            return false;
        }
        
        // Проверка: кошелёк подключён?
        if (!this.ethProvider) {
            this._showError('Wallet not connected');
            return false;
        }
        
        try {
            this._showLoading('Minting free character...');
            
            // Кодируем вызов функции
            const iface = getShopInterface();
            const data = iface.encodeFunctionData('mintFreeCharacter', []);
            
            // Отправляем транзакцию через провайдер
            const txHash = await this.ethProvider.request({
                method: 'eth_sendTransaction',
                params: [{
                    from: this.userAddress,
                    to: PAYMASTER_CONFIG.contractAddress,
                    data: data,
                    value: '0x0'  // Бесплатно
                }]
            });
            
            console.log('[Paymaster] Mint tx:', txHash);
            
            // Ждём подтверждения
            await this.waitForReceipt(txHash);
            
            // Обновляем кэш
            this.hasMintedFreeChar = true;
            this.ownedCharacters.add('imelda');
            
            this._hideLoading();
            this._showSuccess('Free character minted! 🎉');
            
            // Обновляем UI
            if (window.ui) window.ui.renderCharacterSelect();
            
            return true;
            
        } catch (error) {
            this._hideLoading();
            console.error('[Paymaster] Mint error:', error);
            this._showError('Mint failed: ' + (error.reason || error.message));
            return false;
        }
    }
    
    // =========================================================================
    // МЕТОД: ПОКУПКА ПЕРСОНАЖА
    // =========================================================================
    
    /**
     * Покупает персонажа за ETH
     * 
     * @async
     * @param {string} characterId - ID персонажа
     * @returns {Promise<boolean>} true если успешно
     */
    async buyCharacter(characterId) {
        // Проверка: уже владеет?
        if (this.ownedCharacters.has(characterId)) {
            this._showError('Already own this character');
            return false;
        }
        
        // Проверка: кошелёк подключён?
        if (!this.ethProvider) {
            this._showError('Wallet not connected');
            return false;
        }
        
        try {
            this._showLoading(`Buying ${characterId}...`);
            
            // Кодируем вызов функции
            const iface = getShopInterface();
            const data = iface.encodeFunctionData('buyCharacter', [characterId]);
            
            // Конвертируем цену в wei и hex
            // parseFloat преобразует '0.00030' в 0.0003
            // * 1e18 переводит в wei
            // BigInt для точности
            const priceWei = BigInt(Math.floor(parseFloat(PAYMASTER_CONFIG.characterPrice) * 1e18));
            const valueHex = '0x' + priceWei.toString(16);
            
            // Отправляем транзакцию
            const txHash = await this.ethProvider.request({
                method: 'eth_sendTransaction',
                params: [{
                    from: this.userAddress,
                    to: PAYMASTER_CONFIG.contractAddress,
                    data: data,
                    value: valueHex  // Цена персонажа
                }]
            });
            
            console.log('[Paymaster] Buy tx:', txHash);
            
            // Ждём подтверждения
            await this.waitForReceipt(txHash);
            
            // Обновляем кэш
            this.ownedCharacters.add(characterId);
            
            this._hideLoading();
            this._showSuccess(`${characterId} purchased! 🎉`);
            
            // Обновляем UI
            if (window.ui) window.ui.renderCharacterSelect();
            
            return true;
            
        } catch (error) {
            this._hideLoading();
            console.error('[Paymaster] Buy error:', error);
            this._showError('Purchase failed: ' + (error.reason || error.message));
            return false;
        }
    }
    
    // =========================================================================
    // МЕТОД: ПОКУПКА ВОСКРЕШЕНИЯ
    // =========================================================================
    
    /**
     * Покупает одно воскрешение
     * 
     * @async
     * @returns {Promise<boolean>} true если успешно
     */
    async buyRevive() {
        if (!this.ethProvider) {
            this._showError('Wallet not connected');
            return false;
        }
        
        try {
            this._showLoading('Buying revive...');
            
            // Кодируем вызов
            const iface = getShopInterface();
            const data = iface.encodeFunctionData('buyRevive', []);
            
            // Цена в hex
            const priceWei = BigInt(Math.floor(parseFloat(PAYMASTER_CONFIG.revivePrice) * 1e18));
            const valueHex = '0x' + priceWei.toString(16);
            
            // Отправляем транзакцию
            const txHash = await this.ethProvider.request({
                method: 'eth_sendTransaction',
                params: [{
                    from: this.userAddress,
                    to: PAYMASTER_CONFIG.contractAddress,
                    data: data,
                    value: valueHex
                }]
            });
            
            console.log('[Paymaster] Buy revive tx:', txHash);
            await this.waitForReceipt(txHash);
            
            // Обновляем кэш
            this.revivesCount++;
            
            this._hideLoading();
            this._showSuccess('Revive purchased! 💀');
            
            return true;
            
        } catch (error) {
            this._hideLoading();
            console.error('[Paymaster] Buy revive error:', error);
            this._showError('Purchase failed: ' + (error.reason || error.message));
            return false;
        }
    }
    
    // =========================================================================
    // МЕТОД: ИСПОЛЬЗОВАНИЕ ВОСКРЕШЕНИЯ
    // =========================================================================
    
    /**
     * Использует одно воскрешение
     * 
     * @async
     * @returns {Promise<boolean>} true если успешно
     */
    async useRevive() {
        // Проверка: есть ли воскрешения?
        if (this.revivesCount <= 0) {
            this._showError('No revives available');
            return false;
        }
        
        if (!this.ethProvider) {
            this._showError('Wallet not connected');
            return false;
        }
        
        try {
            this._showLoading('Using revive...');
            
            // Кодируем вызов
            const iface = getShopInterface();
            const data = iface.encodeFunctionData('useRevive', []);
            
            // Отправляем транзакцию (без ETH)
            const txHash = await this.ethProvider.request({
                method: 'eth_sendTransaction',
                params: [{
                    from: this.userAddress,
                    to: PAYMASTER_CONFIG.contractAddress,
                    data: data,
                    value: '0x0'  // Бесплатно (уже куплено)
                }]
            });
            
            console.log('[Paymaster] Use revive tx:', txHash);
            await this.waitForReceipt(txHash);
            
            // Уменьшаем кэш
            this.revivesCount--;
            
            this._hideLoading();
            this._showSuccess('Revived! ✨');
            
            return true;
            
        } catch (error) {
            this._hideLoading();
            console.error('[Paymaster] Use revive error:', error);
            this._showError('Revive failed: ' + (error.reason || error.message));
            return false;
        }
    }
    
    // =========================================================================
    // ГЕТТЕРЫ (ЧТЕНИЕ ИЗ КЭША)
    // =========================================================================
    
    /**
     * Проверяет владение персонажем
     * @param {string} characterId - ID персонажа
     * @returns {boolean} true если владеет
     */
    hasCharacter(characterId) {
        return this.ownedCharacters.has(characterId.toLowerCase());
    }
    
    /**
     * Проверяет заминтил ли бесплатного персонажа
     * @returns {boolean}
     */
    hasMintedFree() {
        return this.hasMintedFreeChar;
    }
    
    /**
     * Возвращает количество воскрешений
     * @returns {number}
     */
    getRevives() {
        return this.revivesCount;
    }
    
    /**
     * Возвращает адрес кошелька
     * @returns {string|null}
     */
    getAddress() {
        return this.userAddress;
    }
    
    // =========================================================================
    // UI ХЕЛПЕРЫ
    // =========================================================================
    
    /**
     * Показывает индикатор загрузки
     * @param {string} message - Текст сообщения
     */
    _showLoading(message) {
        const spinner = document.getElementById('loading-spinner');
        if (spinner) {
            spinner.innerHTML = `<div class="spinner"></div><span>${message}</span>`;
            spinner.style.display = 'flex';
        }
        console.log('[Paymaster] ⏳', message);
    }
    
    /**
     * Скрывает индикатор загрузки
     */
    _hideLoading() {
        const spinner = document.getElementById('loading-spinner');
        if (spinner) {
            spinner.style.display = 'none';
        }
    }
    
    /**
     * Показывает уведомление об успехе
     * @param {string} message - Текст сообщения
     */
    _showSuccess(message) {
        console.log('[Paymaster] ✅', message);
        const toast = document.getElementById('wallet-error-toast');
        if (toast) {
            toast.className = 'toast success';
            toast.textContent = message;
            toast.style.display = 'block';
            const hideToast = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
            hideToast(() => toast.style.display = 'none', 3000);
        }
    }
    
    /**
     * Показывает уведомление об ошибке
     * @param {string} message - Текст ошибки
     */
    _showError(message) {
        console.error('[Paymaster] ❌', message);
        const toast = document.getElementById('wallet-error-toast');
        if (toast) {
            toast.className = 'toast error';
            toast.textContent = message;
            toast.style.display = 'block';
            const hideErrorToast = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
            hideErrorToast(() => toast.style.display = 'none', 5000);
        }
    }
}

// =============================================================================
// СОЗДАНИЕ ГЛОБАЛЬНОГО ЭКЗЕМПЛЯРА
// =============================================================================

/**
 * Глобальный экземпляр PaymasterManager
 * @type {PaymasterManager}
 */
const paymasterManager = new PaymasterManager();

// =============================================================================
// ЭКСПОРТ
// =============================================================================

// Делаем доступным глобально
if (typeof window !== 'undefined') {
    window.paymasterManager = paymasterManager;
    // ВАЖНО: НЕ перезаписываем shopContract!
    // shopContract создаётся в shopContract.js - это разные системы
}

console.log('[Paymaster] Module loaded with EIP-5792 support');
