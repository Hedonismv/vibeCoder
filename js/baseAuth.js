/**
 * ============================================================================
 * BASE MINI APP AUTHENTICATION MODULE
 * ============================================================================
 * 
 * Этот модуль отвечает за:
 * - Подключение кошелька (MetaMask или Base.app Smart Wallet)
 * - Аутентификацию пользователя
 * - Переключение на сеть Base
 * - Хранение данных пользователя
 * 
 * Требования Base Featured Guidelines:
 * - Аутентификация внутри приложения (без внешних редиректов)
 * - Автоматическое подключение кошелька
 * - Без верификации email/телефона
 * - Отображение username и avatar (не 0x адресов)
 */

// =============================================================================
// КОНФИГУРАЦИЯ ПРИЛОЖЕНИЯ
// =============================================================================

/**
 * Настройки приложения
 * @type {Object}
 */
const BASE_CONFIG = {
    appName: 'Magic Baser',    // Название приложения для отображения
    version: '1.0.0',          // Версия для отладки и логов
    debug: false               // FIX #35: false для production (true для отладки)
};

// =============================================================================
// COINBASE WALLET SDK CONFIGURATION
// =============================================================================

/**
 * Настройки для Coinbase Wallet SDK
 * Smart Wallet поддерживает gasless транзакции через Paymaster
 */
const COINBASE_CONFIG = {
    appName: 'Magic Baser',
    appLogoUrl: 'https://magicbased.app/images/icon-192.png',
    // Base Mainnet
    chainId: 8453,
    rpcUrl: 'https://mainnet.base.org'
};

/**
 * Экземпляр Coinbase Wallet SDK
 * @type {Object|null}
 */
let coinbaseWallet = null;

/**
 * Провайдер от Coinbase Wallet
 * @type {Object|null}
 */
let coinbaseProvider = null;

/**
 * Тип подключённого кошелька
 * @type {'metamask'|'coinbase'|null}
 */
let connectedWalletType = null;

/**
 * Ждёт загрузки Coinbase Wallet SDK с таймаутом
 * @param {number} timeout - максимальное время ожидания в мс
 * @returns {Promise<Function|null>} SDK класс или null
 */
async function waitForCoinbaseSDK(timeout = 3000) {
    const start = Date.now();
    let iterations = 0;
    const maxIterations = 100; // FIX #51: защита от бесконечного цикла
    
    while (Date.now() - start < timeout && iterations++ < maxIterations) {
        // Проверяем ВСЕ возможные варианты экспорта SDK
        // ВАЖНО: Используем только window.XXX чтобы избежать ReferenceError
        let sdk = null;
        
        // Вариант 1: window.CoinbaseWalletSDK (основной)
        if (window.CoinbaseWalletSDK) {
            sdk = window.CoinbaseWalletSDK.default || window.CoinbaseWalletSDK;
        }
        // Вариант 2: window.coinbaseWalletSdk (lowercase)
        else if (window.coinbaseWalletSdk) {
            sdk = window.coinbaseWalletSdk.CoinbaseWalletSDK || 
                  window.coinbaseWalletSdk.default ||
                  window.coinbaseWalletSdk;
        }
        // Вариант 3: Из объекта с модулями (UMD bundle)
        else if (window.CoinbaseWalletSdk) {
            sdk = window.CoinbaseWalletSdk.CoinbaseWalletSDK || window.CoinbaseWalletSdk;
        }
        
        // Проверяем что это конструктор
        if (sdk && typeof sdk === 'function') {
            console.log('[BaseAuth] ✅ Found Coinbase SDK:', sdk.name || 'CoinbaseWalletSDK');
            return sdk;
        }
        
        // Если sdk - объект, ищем в нём конструктор
        if (sdk && typeof sdk === 'object') {
            const possibleKeys = ['CoinbaseWalletSDK', 'default', 'Wallet', 'WalletSDK'];
            for (const key of possibleKeys) {
                if (sdk[key] && typeof sdk[key] === 'function') {
                    console.log('[BaseAuth] ✅ Found Coinbase SDK at', key);
                    return sdk[key];
                }
            }
        }
        
        // Ждём 100мс перед повторной проверкой
        const timerFn = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
        await new Promise(resolve => timerFn(resolve, 100));
    }
    
    // Выводим детальную диагностику
    console.error('[BaseAuth] ❌ Coinbase SDK not found after', timeout, 'ms');
    const coinbaseGlobals = Object.keys(window).filter(k => k.toLowerCase().includes('coinbase'));
    console.log('[BaseAuth] Available coinbase globals:', coinbaseGlobals);
    
    // Показываем содержимое каждого глобала
    coinbaseGlobals.forEach(key => {
        const val = window[key];
        console.log(`[BaseAuth] window.${key}:`, typeof val, val);
        if (typeof val === 'object' && val !== null) {
            console.log(`[BaseAuth] window.${key} keys:`, Object.keys(val));
        }
    });
    
    return null;
}

/**
 * Безопасно инициализирует Coinbase Wallet SDK и возвращает провайдер
 * Возвращает объект с sdk, wallet и provider или null если SDK не найден
 */
async function initCoinbaseProvider() {
    // Ждём загрузки SDK (может грузиться асинхронно)
    const sdkClass = await waitForCoinbaseSDK(3000);

    if (!sdkClass) {
        console.error('[BaseAuth] Coinbase Wallet SDK not loaded');
        return { sdk: null, wallet: null, provider: null };
    }

    // Создаём/переиспользуем экземпляр кошелька
    if (!coinbaseWallet || !(coinbaseWallet instanceof sdkClass)) {
        console.log('[BaseAuth] Creating new Coinbase wallet instance...');
        coinbaseWallet = new sdkClass({
            appName: COINBASE_CONFIG.appName,
            appLogoUrl: COINBASE_CONFIG.appLogoUrl,
            darkMode: true
        });
    }

    // Если провайдер уже создан - возвращаем его
    if (coinbaseProvider && typeof coinbaseProvider.request === 'function') {
        return { sdk: sdkClass, wallet: coinbaseWallet, provider: coinbaseProvider };
    }

    // Разные версии SDK: предпочитаем makeWeb3Provider, но поддерживаем старый make
    console.log('[BaseAuth] Creating Coinbase provider...');
    console.log('[BaseAuth] SDK methods:', Object.keys(coinbaseWallet).filter(k => typeof coinbaseWallet[k] === 'function'));
    
    if (typeof coinbaseWallet.makeWeb3Provider === 'function') {
        coinbaseProvider = coinbaseWallet.makeWeb3Provider(
            COINBASE_CONFIG.rpcUrl,
            COINBASE_CONFIG.chainId
        );
    } else if (typeof coinbaseWallet.make === 'function') {
        // Старые версии SDK использовали make({ jsonRpcUrl, chainId })
        coinbaseProvider = coinbaseWallet.make({
            jsonRpcUrl: COINBASE_CONFIG.rpcUrl,
            chainId: COINBASE_CONFIG.chainId
        });
    } else {
        console.error('[BaseAuth] SDK methods available:', Object.getOwnPropertyNames(coinbaseWallet));
        throw new Error('Coinbase Wallet SDK API mismatch: makeWeb3Provider not available');
    }

    console.log('[BaseAuth] ✅ Coinbase provider created');
    return { sdk: sdkClass, wallet: coinbaseWallet, provider: coinbaseProvider };
}

// =============================================================================
// СТРУКТУРА ДАННЫХ ПОЛЬЗОВАТЕЛЯ
// =============================================================================

/**
 * Объект с данными текущего пользователя
 * Хранит состояние аутентификации и информацию профиля
 * @type {Object}
 */
let currentUser = {
    isAuthenticated: false,    // true если пользователь прошёл аутентификацию
    fid: null,                 // Farcaster ID (уникальный ID в экосистеме Base.app)
    username: null,            // @username пользователя
    displayName: null,         // Отображаемое имя (может отличаться от username)
    pfpUrl: null,              // URL аватара (Profile Picture URL)
    walletAddress: null,       // Адрес кошелька в формате 0x...
    token: null                // Auth токен для API запросов (если нужен)
};

// =============================================================================
// ГЛОБАЛЬНЫЕ ПЕРЕМЕННЫЕ SDK
// =============================================================================

/**
 * Экземпляр Farcaster MiniApp SDK
 * Инициализируется при загрузке в Base.app
 * @type {Object|null}
 */
let sdk = null;

/**
 * Флаг: находимся ли мы внутри Base.app (в iframe)
 * @type {boolean}
 */
let isInsideBaseApp = false;

// =============================================================================
// BASENAMES CONFIGURATION
// =============================================================================

/**
 * Конфигурация для Basenames (ENS на Base)
 * Basenames позволяет использовать имена типа "user.base" вместо адресов
 */
const BASENAMES_CONFIG = {
    // L2 Resolver контракт на Base Mainnet
    resolverAddress: '0xc6d566a56a1aff6508b41e6c8c88f8c1e4b49a25',
    // Reverse Registrar для получения имени по адресу
    reverseRegistrarAddress: '0x79ea96012eea67a83431f1701b3dff7e37f9e282',
    // Base Registry
    registryAddress: '0x4ccb0bb02fcaba27e82a56646e81d8c5bc4119a5',
    // Base RPC URLs
    rpcUrls: [
        'https://mainnet.base.org',
        'https://base.llamarpc.com',
        'https://1rpc.io/base'
    ],
    // ENS Universal Resolver на Ethereum Mainnet (для ENSIP-19 cross-chain resolution)
    ethereumRpcUrl: 'https://eth.llamarpc.com',
    universalResolverAddress: '0xce01f8eee7E479C928F8919abD53E553a36CeF67',
    // Base coinType для ENSIP-9 (0x80000000 + chainId)
    baseCoinType: BigInt(0x80000000 + 8453)  // = 2147491901n
};

/**
 * Кодирует DNS имя в формат для ENS Universal Resolver
 * Формат: [длина][метка][длина][метка]...[0x00]
 */
function encodeDnsName(name) {
    const labels = name.split('.');
    let encoded = '0x';
    
    for (const label of labels) {
        const length = label.length.toString(16).padStart(2, '0');
        // Конвертируем каждый символ в hex (браузер-совместимо)
        let hex = '';
        for (let i = 0; i < label.length; i++) {
            hex += label.charCodeAt(i).toString(16).padStart(2, '0');
        }
        encoded += length + hex;
    }
    encoded += '00'; // Null terminator
    
    return encoded;
}

/**
 * Кэш Basenames для избежания повторных запросов
 * @type {Map<string, string>}
 */
const basenamesCache = new Map();
const BASENAMES_CACHE_MAX_SIZE = 100;  // FIX #71: лимит размера кэша

/**
 * FIX #71: Добавляет в кэш с лимитом размера
 * @param {string} key - ключ
 * @param {string|null} value - значение
 */
function setCacheWithLimit(key, value) {
    // Удаляем старые записи если кэш переполнен
    if (basenamesCache.size >= BASENAMES_CACHE_MAX_SIZE) {
        const firstKey = basenamesCache.keys().next().value;
        basenamesCache.delete(firstKey);
    }
    basenamesCache.set(key, value);
}

// =============================================================================
// ФУНКЦИЯ: ПОЛУЧЕНИЕ BASENAME ПО АДРЕСУ
// =============================================================================

/**
 * Получает Basename (ENS имя) для адреса на Base
 * Например: 0x123... -> "cooluser.base"
 * 
 * @async
 * @param {string} address - Адрес кошелька (0x...)
 * @returns {Promise<string|null>} Basename или null если не найден
 */
async function getBasename(address) {
    if (!address) return null;
    
    const normalizedAddress = address.toLowerCase();
    
    // Проверяем кэш
    if (basenamesCache.has(normalizedAddress)) {
        console.log('[BaseAuth] Basename from cache:', basenamesCache.get(normalizedAddress));
        return basenamesCache.get(normalizedAddress);
    }
    
    console.log('[BaseAuth] 🔍 Looking up Basename for:', address);
    
    // ===================================================================
    // МЕТОД 0: Через ENS Universal Resolver на Ethereum (ENSIP-19)
    // Это официальный способ получения Basenames
    // ===================================================================
    try {
        console.log('[BaseAuth] Method 0 - ENS Universal Resolver (Ethereum Mainnet)');
        
        const ethProvider = new ethers.JsonRpcProvider(BASENAMES_CONFIG.ethereumRpcUrl);
        
        // Universal Resolver ABI для reverse resolution
        const universalResolverAbi = [
            'function reverse(bytes reverseName) view returns (string name, address resolvedAddress, address reverseResolver, address resolver)'
        ];
        
        const universalResolver = new ethers.Contract(
            BASENAMES_CONFIG.universalResolverAddress,
            universalResolverAbi,
            ethProvider
        );
        
        // Формируем DNS-encoded reverse name
        // Формат: [length][address без 0x].addr.reverse
        const addrWithoutPrefix = normalizedAddress.slice(2);
        const reverseName = encodeDnsName(addrWithoutPrefix + '.addr.reverse');
        
        console.log('[BaseAuth] Calling Universal Resolver...');
        const result = await universalResolver.reverse(reverseName);
        
        if (result && result.name && result.name.length > 0) {
            console.log('[BaseAuth] ✅ Found Basename via Universal Resolver:', result.name);
            setCacheWithLimit(normalizedAddress, result.name);
            return result.name;
        }
    } catch (e) {
        console.log('[BaseAuth] Method 0 failed:', e.message);
    }
    
    // Пробуем разные RPC провайдеры
    let provider;
    for (const rpcUrl of BASENAMES_CONFIG.rpcUrls) {
        try {
            provider = new ethers.JsonRpcProvider(rpcUrl);
            // Проверяем работает ли провайдер
            await provider.getBlockNumber();
            console.log('[BaseAuth] Using RPC:', rpcUrl);
            break;
        } catch (e) {
            console.log('[BaseAuth] RPC failed:', rpcUrl);
        }
    }
    
    if (!provider) {
        console.log('[BaseAuth] All RPCs failed, using fallback');
        provider = new ethers.JsonRpcProvider(BASENAMES_CONFIG.rpcUrls[0]);
    }
    
    // Конвертируем адреса в правильный checksum формат
    const resolverAddr = ethers.getAddress(BASENAMES_CONFIG.resolverAddress);
    const registrarAddr = ethers.getAddress(BASENAMES_CONFIG.reverseRegistrarAddress);
    const registryAddr = ethers.getAddress(BASENAMES_CONFIG.registryAddress);
    const userAddr = ethers.getAddress(address);
    
    // ===================================================================
    // МЕТОД 1: Через Base L2 Resolver с правильным форматом
    // https://docs.ens.domains/resolution/names
    // ===================================================================
    try {
        console.log('[BaseAuth] Method 1 - L2 Resolver');
        
        // Для Base ENS reverse lookup нужен формат: [addr].addr.reverse
        // Где addr - адрес в нижнем регистре без 0x
        const addressWithoutPrefix = normalizedAddress.slice(2).toLowerCase();
        
        // Попробуем несколько вариантов reverse node
        const reverseFormats = [
            addressWithoutPrefix + '.addr.reverse',
            normalizedAddress + '.addr.reverse',
            addressWithoutPrefix + '.reverse'
        ];
        
        const resolverAbi = ['function name(bytes32 node) view returns (string)'];
        const resolver = new ethers.Contract(resolverAddr, resolverAbi, provider);
        
        for (const reverseNode of reverseFormats) {
            try {
                const namehash = ethers.namehash(reverseNode);
                console.log('[BaseAuth] Trying:', reverseNode, '→', namehash.slice(0, 20) + '...');
                
                const name = await resolver.name(namehash);
                
                if (name && name.length > 0) {
                    console.log('[BaseAuth] ✅ Found Basename:', name);
                    setCacheWithLimit(normalizedAddress, name);
                    return name;
                }
            } catch (err) {
                // Продолжаем к следующему формату
            }
        }
        console.log('[BaseAuth] Method 1: All formats returned empty');
    } catch (e) {
        console.log('[BaseAuth] Method 1 failed:', e.message);
    }
    
    // ===================================================================
    // МЕТОД 2: Через Reverse Registrar контракт
    // ===================================================================
    try {
        console.log('[BaseAuth] Method 2 - Reverse Registrar');
        
        const reverseRegistrarAbi = ['function node(address addr) view returns (bytes32)'];
        const resolverAbi = ['function name(bytes32 node) view returns (string)'];
        
        const reverseRegistrar = new ethers.Contract(registrarAddr, reverseRegistrarAbi, provider);
        const node = await reverseRegistrar.node(userAddr);
        console.log('[BaseAuth] Method 2 node:', node);
        
        const resolver = new ethers.Contract(resolverAddr, resolverAbi, provider);
        const name = await resolver.name(node);
        console.log('[BaseAuth] Method 2 result:', name);
        
        if (name && name.length > 0) {
            console.log('[BaseAuth] ✅ Found Basename via registrar:', name);
            setCacheWithLimit(normalizedAddress, name);
            return name;
        }
    } catch (e) {
        console.log('[BaseAuth] Method 2 failed:', e.message);
    }
    
    // ===================================================================
    // МЕТОД 3: Через Base Registry
    // ===================================================================
    try {
        console.log('[BaseAuth] Method 3 - Base Registry');
        
        const registryAbi = ['function resolver(bytes32 node) view returns (address)'];
        const resolverAbi = ['function name(bytes32 node) view returns (string)'];
        
        const addressWithoutPrefix = normalizedAddress.slice(2);
        const reverseNode = addressWithoutPrefix + '.addr.reverse';
        const namehash = ethers.namehash(reverseNode);
        
        const registry = new ethers.Contract(registryAddr, registryAbi, provider);
        const resolverAddress = await registry.resolver(namehash);
        
        console.log('[BaseAuth] Method 3 resolver:', resolverAddress);
        
        if (resolverAddress && resolverAddress !== ethers.ZeroAddress) {
            const resolver = new ethers.Contract(resolverAddress, resolverAbi, provider);
            const name = await resolver.name(namehash);
            console.log('[BaseAuth] Method 3 result:', name);
            
            if (name && name.length > 0) {
                console.log('[BaseAuth] ✅ Found Basename via registry:', name);
                setCacheWithLimit(normalizedAddress, name);
                return name;
            }
        }
    } catch (e) {
        console.log('[BaseAuth] Method 3 failed:', e.message);
    }
    
    // ===================================================================
    // МЕТОД 4: Forward lookup через известные имена (fallback)
    // Проверяем популярные суффиксы
    // ===================================================================
    try {
        console.log('[BaseAuth] Method 4 - Trying forward lookups...');
        
        // Попробуем найти через addr() resolver
        const resolverAbi = [
            'function name(bytes32 node) view returns (string)',
            'function addr(bytes32 node) view returns (address)'
        ];
        
        // Список возможных имён для проверки (можно расширить)
        // Попробуем получить через текстовый record
        const textResolverAbi = [
            'function text(bytes32 node, string key) view returns (string)'
        ];
        
        const resolver = new ethers.Contract(resolverAddr, textResolverAbi, provider);
        
        // Проверяем addr.reverse с другим форматом
        // Base может использовать другой формат для reverse records
        const baseReverseNode = normalizedAddress.slice(2) + '.reverse';
        const baseNamehash = ethers.namehash(baseReverseNode);
        
        console.log('[BaseAuth] Trying base reverse node:', baseReverseNode);
        
    } catch (e) {
        console.log('[BaseAuth] Method 4 failed:', e.message);
    }
    
    // ===================================================================
    // МЕТОД 5: Через Basenames Subgraph API
    // ===================================================================
    try {
        console.log('[BaseAuth] Method 5 - Subgraph API...');
        
        const query = `{
            domains(where: { resolvedAddress: "${normalizedAddress}" }) {
                name
            }
        }`;
        
        const response = await fetch('https://api.thegraph.com/subgraphs/name/base/basenames', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query })
        });
        
        if (response.ok) {
            const data = await response.json();
            if (data?.data?.domains?.[0]?.name) {
                const name = data.data.domains[0].name;
                console.log('[BaseAuth] ✅ Found Basename via Subgraph:', name);
                setCacheWithLimit(normalizedAddress, name);
                return name;
            }
        }
    } catch (e) {
        console.log('[BaseAuth] Method 5 failed:', e.message);
    }
    
    // ===================================================================
    // МЕТОД 6: Прямой RPC call к L2 Resolver
    // ===================================================================
    try {
        console.log('[BaseAuth] Method 6 - Direct RPC call...');
        
        // Вычисляем selector для name(bytes32)
        const selector = '0x691f3431'; // keccak256("name(bytes32)")[:4]
        const addressWithoutPrefix = normalizedAddress.slice(2);
        const reverseNode = addressWithoutPrefix + '.addr.reverse';
        const namehash = ethers.namehash(reverseNode);
        
        // Убираем 0x из namehash для calldata
        const calldata = selector + namehash.slice(2);
        
        const result = await provider.call({
            to: resolverAddr,
            data: calldata
        });
        
        console.log('[BaseAuth] Method 6 raw result:', result);
        
        if (result && result !== '0x' && result.length > 2) {
            // Декодируем string из ABI
            const decoded = ethers.AbiCoder.defaultAbiCoder().decode(['string'], result);
            if (decoded[0] && decoded[0].length > 0) {
                console.log('[BaseAuth] ✅ Found Basename via RPC:', decoded[0]);
                setCacheWithLimit(normalizedAddress, decoded[0]);
                return decoded[0];
            }
        }
    } catch (e) {
        console.log('[BaseAuth] Method 6 failed:', e.message);
    }

    // ===================================================================
    // МЕТОД 7: Hardcode проверка (временное решение для теста)
    // ===================================================================
    // Проверим forward lookup для известного имени
    try {
        console.log('[BaseAuth] Method 7 - Forward lookup test for jtxexe.base.eth...');
        
        const testName = 'jtxexe.base.eth';
        const nameNode = ethers.namehash(testName);
        console.log('[BaseAuth] jtxexe.base.eth namehash:', nameNode);
        
        const resolverAbi = ['function addr(bytes32 node) view returns (address)'];
        const resolver = new ethers.Contract(resolverAddr, resolverAbi, provider);
        
        const resolvedAddr = await resolver.addr(nameNode);
        console.log('[BaseAuth] jtxexe.base.eth resolves to:', resolvedAddr);
        
        // Если адрес совпадает - возвращаем имя
        if (resolvedAddr && resolvedAddr.toLowerCase() === normalizedAddress) {
            console.log('[BaseAuth] ✅ Forward lookup matched! Returning:', testName);
            setCacheWithLimit(normalizedAddress, testName);
            return testName;
        }
    } catch (e) {
        console.log('[BaseAuth] Method 7 failed:', e.message);
    }

    // ===================================================================
    // МЕТОД 8: Через публичный Basescan API (если доступен)
    // ===================================================================
    try {
        console.log('[BaseAuth] Method 8 - Basescan public info');
        
        // Используем CORS proxy для обхода ограничений
        const corsProxies = [
            'https://api.allorigins.win/raw?url=',
            'https://corsproxy.io/?'
        ];
        
        for (const proxy of corsProxies) {
            try {
                const url = `${proxy}${encodeURIComponent('https://basescan.org/address/' + address)}`;
                const response = await fetch(url, { 
                    headers: { 'Accept': 'text/html' },
                    signal: AbortSignal.timeout(5000)
                });
                
                if (response.ok) {
                    const html = await response.text();
                    
                    // Ищем Basename в HTML (формат: xxx.base.eth)
                    const basenameMatch = html.match(/([a-zA-Z0-9-]+\.base\.eth)/);
                    
                    if (basenameMatch && basenameMatch[1]) {
                        console.log('[BaseAuth] ✅ Found Basename via Basescan:', basenameMatch[1]);
                        setCacheWithLimit(normalizedAddress, basenameMatch[1]);
                        return basenameMatch[1];
                    }
                }
            } catch (proxyError) {
                // Пробуем следующий proxy
            }
        }
    } catch (e) {
        console.log('[BaseAuth] Method 8 failed:', e.message);
    }

    console.log('[BaseAuth] ❌ No Basename found for:', address);
    // FIX #20, #71: Кэшируем отрицательный результат с лимитом
    setCacheWithLimit(normalizedAddress, null);
    return null;
}

/**
 * Форматирует адрес для отображения
 * Если есть Basename - показывает его, иначе сокращённый адрес
 * 
 * @async
 * @param {string} address - Адрес кошелька
 * @returns {Promise<string>} Basename или сокращённый адрес (0x123...abc)
 */
async function formatAddressOrBasename(address) {
    if (!address) return 'Unknown';
    
    // Сначала пробуем получить Basename
    const basename = await getBasename(address);
    if (basename) {
        return basename;
    }
    
    // Если Basename нет - возвращаем сокращённый адрес
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

// =============================================================================
// ФУНКЦИЯ: ПЕРЕКЛЮЧЕНИЕ НА СЕТЬ BASE
// =============================================================================

/**
 * Переключает MetaMask на сеть Base Mainnet
 * Если сеть не добавлена в MetaMask - добавляет её
 * 
 * @async
 * @throws {Error} Если не удалось переключить/добавить сеть
 */
async function switchToBaseNetwork() {
    // Проверяем наличие MetaMask
    // window.ethereum - глобальный объект, инжектируемый MetaMask
    if (!window.ethereum) return;
    
    // Chain ID сети Base в hex формате
    // Base Mainnet = 8453 в десятичной = 0x2105 в hex
    const BASE_CHAIN_ID = '0x2105';
    
    try {
        // wallet_switchEthereumChain - RPC метод MetaMask для переключения сети
        // Если сеть уже выбрана - ничего не произойдёт
        // Если сеть есть в списке - переключится на неё
        // Если сети нет - выбросит ошибку с code: 4902
        await window.ethereum.request({
            method: 'wallet_switchEthereumChain',
            params: [{ chainId: BASE_CHAIN_ID }]  // Параметр: объект с chainId
        });
        
        console.log('[BaseAuth] Switched to Base network');
        
    } catch (switchError) {
        // Код ошибки 4902 означает: "Эта сеть не добавлена в кошелёк"
        if (switchError.code === 4902) {
            try {
                // wallet_addEthereumChain - RPC метод для добавления новой сети
                await window.ethereum.request({
                    method: 'wallet_addEthereumChain',
                    params: [{
                        chainId: BASE_CHAIN_ID,           // ID сети в hex
                        chainName: 'Base',                 // Название для отображения
                        nativeCurrency: {                  // Нативная валюта сети
                            name: 'Ethereum',              // Название валюты
                            symbol: 'ETH',                 // Символ (отображается в UI)
                            decimals: 18                   // Количество знаков после запятой
                        },
                        rpcUrls: ['https://mainnet.base.org'],     // RPC endpoint для запросов
                        blockExplorerUrls: ['https://basescan.org'] // URL блок-эксплорера
                    }]
                });
                
                console.log('[BaseAuth] Base network added');
                
            } catch (addError) {
                // Не удалось добавить сеть (пользователь отклонил или другая ошибка)
                console.error('[BaseAuth] Failed to add Base network:', addError);
                throw addError;  // Пробрасываем ошибку выше
            }
        } else {
            // Другая ошибка при переключении (например, пользователь отклонил)
            console.error('[BaseAuth] Failed to switch network:', switchError);
            throw switchError;
        }
    }
}

// =============================================================================
// ФУНКЦИЯ: ПОКАЗ ОШИБКИ КОШЕЛЬКА
// =============================================================================

/**
 * Показывает toast-уведомление с сообщением об ошибке
 * Создаёт DOM элемент если его ещё нет
 * Автоматически скрывается через 5 секунд
 * 
 * @param {string} message - Текст сообщения для отображения
 */
function showWalletError(message) {
    // Пытаемся найти существующий toast элемент
    let toast = document.getElementById('wallet-toast');
    
    // Если toast ещё не создан - создаём его
    if (!toast) {
        // Создаём новый div элемент
        toast = document.createElement('div');
        toast.id = 'wallet-toast';  // Устанавливаем ID для последующего поиска
        
        // Применяем inline стили для позиционирования и внешнего вида
        toast.style.cssText = `
            position: fixed;                           /* Фиксированное позиционирование */
            top: 20px;                                 /* Отступ сверху */
            left: 50%;                                 /* Центрирование по горизонтали */
            transform: translateX(-50%);               /* Сдвиг на половину ширины влево */
            background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);  /* Градиентный фон */
            border: 2px solid #e94560;                 /* Красная рамка для ошибки */
            border-radius: 12px;                       /* Скруглённые углы */
            padding: 16px 24px;                        /* Внутренние отступы */
            color: #fff;                               /* Белый текст */
            font-family: 'Press Start 2P', monospace;  /* Пиксельный шрифт */
            font-size: 10px;                           /* Размер шрифта */
            z-index: 10000;                            /* Поверх всех элементов */
            box-shadow: 0 4px 20px rgba(233, 69, 96, 0.4);  /* Тень */
            max-width: 90%;                            /* Максимальная ширина */
            text-align: center;                        /* Центрирование текста */
            animation: slideDown 0.3s ease;            /* Анимация появления */
        `;
        
        // Добавляем toast в DOM
        document.body.appendChild(toast);
        
        // Создаём стили для анимации
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideDown {
                from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
                to { opacity: 1; transform: translateX(-50%) translateY(0); }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Устанавливаем текст сообщения
    toast.textContent = message;
    
    // Показываем toast
    toast.style.display = 'block';
    
    // Скрываем через 5 секунд (используем globalTimers если доступен)
    const hideTimer = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
    hideTimer(() => {
        toast.style.display = 'none';
    }, 5000);
}

// =============================================================================
// ФУНКЦИЯ: ИНИЦИАЛИЗАЦИЯ BASE SDK
// =============================================================================

/**
 * Главная функция инициализации модуля аутентификации
 * Определяет окружение (Base.app или браузер) и инициализирует соответствующе
 * 
 * @async
 * @returns {Object} Объект currentUser с данными пользователя
 */
async function initBaseSDK() {
    try {
        // Проверяем, находимся ли мы в iframe (внутри Base.app)
        // window.parent !== window означает что наше окно - iframe
        isInsideBaseApp = window.parent !== window;
        
        // Логируем информацию при включённом debug режиме
        if (BASE_CONFIG.debug) {
            console.log('[BaseAuth] Initializing...');
            console.log('[BaseAuth] Inside Base App:', isInsideBaseApp);
        }
        
        // Добавляем слушатель на кастомное событие 'baseapp-ready'
        // Это событие диспатчится из index.html когда SDK инициализирован
        window.addEventListener('baseapp-ready', (event) => {
            console.log('[BaseAuth] Received Base.app context!');
            handleMiniAppContext(event.detail);  // Обрабатываем данные из события
        });
        
        // Проверяем, не инициализирован ли уже MiniApp SDK
        // Эти глобальные переменные устанавливаются в index.html
        if (window.isInMiniApp && window.miniAppContext) {
            console.log('[BaseAuth] MiniApp already initialized');
            handleMiniAppContext({ 
                user: window.miniAppContext.user,
                client: window.miniAppContext.client 
            });
            return currentUser;
        }
        
        // Пытаемся найти SDK в различных глобальных переменных
        if (typeof window.FarcasterMiniAppSDK !== 'undefined') {
            // SDK загружен как FarcasterMiniAppSDK
            sdk = window.FarcasterMiniAppSDK;
            await initializeWithSDK();
        } else if (window.miniAppSdk) {
            // SDK загружен как miniAppSdk (из index.html)
            sdk = window.miniAppSdk;
            await initializeWithSDK();
        } else if (isInsideBaseApp) {
            // Мы в iframe но SDK не найден - пробуем postMessage
            await initializeWithPostMessage();
        } else {
            // Standalone режим (обычный браузер, не Base.app)
            console.log('[BaseAuth] Running in standalone mode (development)');
            initializeStandaloneMode();
        }
        
        return currentUser;
        
    } catch (error) {
        console.error('[BaseAuth] Initialization failed:', error);
        // При ошибке инициализации - переходим в standalone режим
        initializeStandaloneMode();
        return currentUser;
    }
}

// =============================================================================
// ФУНКЦИЯ: ОБРАБОТКА КОНТЕКСТА BASE.APP
// =============================================================================

/**
 * Обрабатывает данные пользователя полученные от Base.app SDK
 * Заполняет currentUser и инициализирует кошелёк
 * 
 * @async
 * @param {Object} detail - Объект с данными от SDK
 * @param {Object} detail.user - Данные пользователя Farcaster
 * @param {string} detail.walletAddress - Адрес кошелька (если подключён)
 * @param {Object} detail.ethProvider - Провайдер для транзакций
 */
async function handleMiniAppContext(detail) {
    // Извлекаем данные из переданного объекта
    const user = detail.user;              // Данные пользователя Farcaster
    const walletAddress = detail.walletAddress;  // Адрес кошелька
    const ethProvider = detail.ethProvider;      // Провайдер для Web3
    
    // Если есть данные пользователя - заполняем currentUser
    if (user) {
        currentUser = {
            isAuthenticated: true,  // Пользователь аутентифицирован
            fid: user.fid,          // Farcaster ID
            // username с fallback на сгенерированное имя
            username: user.username || `Player_${user.fid}`,
            // displayName с несколькими fallback вариантами
            displayName: user.displayName || user.username || `Player ${user.fid}`,
            // Аватар или сгенерированный по умолчанию
            pfpUrl: user.pfpUrl || generateDefaultAvatar(user.fid),
            walletAddress: walletAddress || null,  // Может быть null
            token: null
        };
        
        // Обновляем флаг - мы точно в Base.app
        isInsideBaseApp = true;
        
        console.log('[BaseAuth] Authenticated via Base.app:', currentUser.username);
        console.log('[BaseAuth] Wallet address:', currentUser.walletAddress);
        
        // Сохраняем данные пользователя в localStorage
        // Это позволяет восстановить сессию при перезагрузке
        localStorage.setItem('magicbaser_user', JSON.stringify(currentUser));
        
        // Если есть кошелёк и провайдер - инициализируем paymasterManager
        // paymasterManager нужен для gasless транзакций
        if (walletAddress && ethProvider && typeof paymasterManager !== 'undefined') {
            try {
                await paymasterManager.init(ethProvider);
                console.log('[BaseAuth] Paymaster initialized with Base.app wallet');
                // Логируем поддержку gasless транзакций
                console.log('[BaseAuth] Gasless transactions:', 
                    paymasterManager.supportsPaymaster ? 'ENABLED' : 'disabled');
            } catch (e) {
                console.error('[BaseAuth] Failed to init paymaster:', e);
            }
        }
        
        // Пропускаем экран Connect и переходим в главное меню
        skipConnectScreen();
    }
}

// =============================================================================
// ФУНКЦИЯ: ПРОПУСК ЭКРАНА CONNECT
// =============================================================================

/**
 * Скрывает экран Connect и показывает главное меню
 * Используется когда пользователь уже аутентифицирован (в Base.app)
 */
function skipConnectScreen() {
    // Получаем DOM элементы экранов
    const connectScreen = document.getElementById('connect-screen');
    const mainMenu = document.getElementById('main-menu');
    
    // Переключаем активность экранов
    if (connectScreen && mainMenu) {
        connectScreen.classList.remove('active');  // Скрываем Connect
        mainMenu.classList.add('active');          // Показываем меню
        
        // Обновляем отображение профиля
        updateProfileDisplay();
        
        console.log('[BaseAuth] Skipped connect screen - user already authenticated via Base.app');
    }
}

// =============================================================================
// ФУНКЦИЯ: ОБНОВЛЕНИЕ ОТОБРАЖЕНИЯ ПРОФИЛЯ
// =============================================================================

/**
 * Обновляет элементы UI с данными текущего пользователя
 * Устанавливает аватар и имя
 */
function updateProfileDisplay() {
    // Находим элемент аватара
    const avatar = document.getElementById('user-avatar');
    // Находим элемент имени
    const name = document.getElementById('user-name');
    
    // Устанавливаем аватар если элемент существует и есть URL
    if (avatar && currentUser.pfpUrl) {
        avatar.src = currentUser.pfpUrl;
    }
    
    // Устанавливаем имя
    if (name) {
        name.textContent = currentUser.displayName || currentUser.username;
    }
}

// =============================================================================
// ФУНКЦИЯ: ИНИЦИАЛИЗАЦИЯ ЧЕРЕЗ SDK
// =============================================================================

/**
 * Инициализация через Farcaster MiniApp SDK
 * Используется когда SDK доступен напрямую
 * 
 * @async
 */
async function initializeWithSDK() {
    try {
        // sdk.actions.ready() - сигнализирует Base.app что приложение готово
        // Это скрывает splash screen в Base.app
        await sdk.actions.ready();
        
        // sdk.context - Promise который резолвится с данными контекста
        // Содержит информацию о пользователе и клиенте
        const context = await sdk.context;
        
        // Если есть контекст и данные пользователя
        if (context && context.user) {
            currentUser = {
                isAuthenticated: true,
                fid: context.user.fid,
                username: context.user.username || `user_${context.user.fid}`,
                displayName: context.user.displayName || context.user.username,
                pfpUrl: context.user.pfpUrl || generateDefaultAvatar(context.user.fid),
                walletAddress: null,  // Получим отдельно
                token: null
            };
            
            // Пытаемся получить адрес кошелька через SDK
            if (sdk.wallet) {
                try {
                    // eth_requestAccounts - запрашивает доступ к аккаунтам
                    const address = await sdk.wallet.ethProvider.request({
                        method: 'eth_requestAccounts'
                    });
                    // address - массив, берём первый элемент
                    if (address && address[0]) {
                        currentUser.walletAddress = address[0];
                    }
                } catch (e) {
                    console.log('[BaseAuth] Wallet not connected:', e);
                }
            }
            
            console.log('[BaseAuth] User authenticated:', currentUser.username);
        }
        
    } catch (error) {
        console.error('[BaseAuth] SDK initialization error:', error);
    }
}

// =============================================================================
// ФУНКЦИЯ: ИНИЦИАЛИЗАЦИЯ ЧЕРЕЗ POSTMESSAGE
// =============================================================================

/**
 * Инициализация через postMessage (для iframe коммуникации)
 * Используется когда SDK не доступен напрямую, но мы в iframe
 * 
 * @async
 * @returns {Promise<Object>} Промис с данными пользователя
 */
async function initializeWithPostMessage() {
    return new Promise((resolve) => {
        // Слушаем сообщения от parent window (Base.app)
        window.addEventListener('message', (event) => {
            // Проверяем тип сообщения
            if (event.data && event.data.type === 'MINI_APP_CONTEXT') {
                const context = event.data.context;
                
                // Если получили контекст с пользователем
                if (context && context.user) {
                    currentUser = {
                        isAuthenticated: true,
                        fid: context.user.fid,
                        username: context.user.username || `user_${context.user.fid}`,
                        displayName: context.user.displayName || context.user.username,
                        pfpUrl: context.user.pfpUrl || generateDefaultAvatar(context.user.fid),
                        walletAddress: context.user.walletAddress || null,
                        token: null
                    };
                }
                resolve(currentUser);
            }
        });
        
        // Отправляем запрос родительскому окну
        // '*' означает что сообщение может получить любой origin
        window.parent.postMessage({ type: 'REQUEST_CONTEXT' }, '*');
        
        // Таймаут на случай если ответ не придёт
        const timerFn = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
        timerFn(() => {
            if (!currentUser.isAuthenticated) {
                console.log('[BaseAuth] No response from parent, using standalone mode');
                initializeStandaloneMode();
            }
            resolve(currentUser);
        }, 2000);  // 2 секунды ожидания
    });
}

// =============================================================================
// ФУНКЦИЯ: STANDALONE РЕЖИМ
// =============================================================================

/**
 * Инициализация для обычного браузера (не Base.app)
 * Загружает сохранённую сессию из localStorage
 * НЕ создаёт нового пользователя автоматически!
 */
function initializeStandaloneMode() {
    // Пытаемся загрузить сохранённого пользователя
    const savedUser = localStorage.getItem('magicbaser_user');
    
    if (savedUser) {
        try {
            // Парсим JSON и восстанавливаем сессию
            currentUser = JSON.parse(savedUser);
            currentUser.isAuthenticated = true;
            console.log('[BaseAuth] Loaded saved user:', currentUser.username);
        } catch (e) {
            // JSON невалидный - нужна новая авторизация
            console.log('[BaseAuth] Invalid saved data, need to connect');
        }
    } else {
        // Нет сохранённого пользователя
        // НЕ создаём guest здесь - ждём вызова connect()
        console.log('[BaseAuth] No saved user, showing connect screen');
    }
}

// =============================================================================
// ФУНКЦИЯ: СОЗДАНИЕ GUEST ПОЛЬЗОВАТЕЛЯ
// =============================================================================

/**
 * Создаёт гостевого пользователя для standalone режима
 * Вызывается только если пользователь не может подключить кошелёк
 * 
 * @deprecated Не используется - требуем подключение кошелька
 */
function createGuestUser() {
    // FIX: Используем fastRandom для генерации гостевого ID
    const guestId = (fastRandom() * 1000000) | 0;
    
    currentUser = {
        isAuthenticated: true,
        fid: guestId,
        username: `Player_${guestId}`,
        displayName: `Player ${guestId}`,
        pfpUrl: generateDefaultAvatar(guestId),
        walletAddress: null,  // Guest не имеет кошелька
        token: null,
        isGuest: true  // Флаг что это гость
    };
    
    // Сохраняем в localStorage
    localStorage.setItem('magicbaser_user', JSON.stringify(currentUser));
}

// =============================================================================
// ФУНКЦИЯ: ГЕНЕРАЦИЯ АВАТАРА ПО УМОЛЧАНИЮ
// =============================================================================

/**
 * Генерирует детерминированный пиксельный аватар на основе userId
 * Один и тот же ID всегда даст один и тот же аватар
 * 
 * @param {number} userId - ID пользователя для генерации
 * @returns {string} Data URL с изображением аватара
 */
function generateDefaultAvatar(userId) {
    // Вычисляем цвет (hue) на основе userId
    // 137 - простое число для хорошего распределения
    const hue = (userId * 137) % 360;
    
    // Создаём canvas для рисования
    const canvas = document.createElement('canvas');
    canvas.width = 64;   // Размер аватара
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    
    // Рисуем фон
    ctx.fillStyle = `hsl(${hue}, 60%, 30%)`;
    ctx.fillRect(0, 0, 64, 64);
    
    // Цвет для паттерна (светлее чем фон)
    ctx.fillStyle = `hsl(${hue}, 70%, 60%)`;
    
    // Генерируем паттерн на основе битов userId
    const pattern = [];
    for (let i = 0; i < 15; i++) {
        // Извлекаем i-й бит из userId
        pattern.push((userId >> i) & 1);
    }
    
    // Рисуем симметричный паттерн (5x5 сетка, отзеркаленная)
    const gridSize = 8;    // Размер одной ячейки
    const startX = 12;     // Начальная позиция X
    const startY = 12;     // Начальная позиция Y
    
    for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 3; x++) {
            // Если бит = 1, рисуем квадрат
            if (pattern[y * 3 + x]) {
                // Левая сторона
                ctx.fillRect(startX + x * gridSize, startY + y * gridSize, gridSize, gridSize);
                // Правая сторона (зеркало)
                ctx.fillRect(startX + (4 - x) * gridSize, startY + y * gridSize, gridSize, gridSize);
            }
        }
    }
    
    // Конвертируем canvas в Data URL
    return canvas.toDataURL();
}

// =============================================================================
// ФУНКЦИЯ: ПОЛУЧИТЬ ТЕКУЩЕГО ПОЛЬЗОВАТЕЛЯ
// =============================================================================

/**
 * Возвращает объект текущего пользователя
 * @returns {Object} currentUser
 */
function getCurrentUser() {
    return currentUser;
}

// =============================================================================
// ФУНКЦИЯ: ПРОВЕРКА АУТЕНТИФИКАЦИИ
// =============================================================================

/**
 * Проверяет, аутентифицирован ли пользователь
 * @returns {boolean} true если пользователь аутентифицирован
 */
function isAuthenticated() {
    return currentUser.isAuthenticated;
}

// =============================================================================
// ФУНКЦИЯ: ПОЛУЧИТЬ ОТОБРАЖАЕМОЕ ИМЯ
// =============================================================================

/**
 * Возвращает имя пользователя для отображения
 * НЕ возвращает 0x адрес - это требование Base Guidelines
 * 
 * @returns {string} Имя для отображения
 */
function getUserDisplayName() {
    if (currentUser.displayName) {
        return currentUser.displayName;
    }
    if (currentUser.username) {
        return currentUser.username;
    }
    return 'Player';  // Fallback
}

// =============================================================================
// ФУНКЦИЯ: ПОЛУЧИТЬ АВАТАР
// =============================================================================

/**
 * Возвращает URL аватара пользователя
 * Если нет - генерирует дефолтный
 * 
 * @returns {string} URL аватара
 */
function getUserAvatar() {
    return currentUser.pfpUrl || generateDefaultAvatar(currentUser.fid || 0);
}

// =============================================================================
// ФУНКЦИЯ: ВЫХОД ИЗ АККАУНТА
// =============================================================================

/**
 * Очищает данные пользователя и удаляет сессию
 */
function signOut() {
    // Сбрасываем currentUser
    currentUser = {
        isAuthenticated: false,
        fid: null,
        username: null,
        displayName: null,
        pfpUrl: null,
        walletAddress: null,
        token: null
    };
    
    // Удаляем из localStorage
    localStorage.removeItem('magicbaser_user');
}

// =============================================================================
// ФУНКЦИЯ: ПОДКЛЮЧЕНИЕ ЧЕРЕЗ COINBASE WALLET
// =============================================================================

/**
 * Подключение через Coinbase Wallet SDK
 * Поддерживает Smart Wallet с gasless транзакциями
 * 
 * @async
 * @returns {Promise<Object>} Данные пользователя
 */
async function connectCoinbase() {
    console.log('[BaseAuth] Connecting via Coinbase Wallet...');
    
    try {
        // =====================================================================
        // ВАРИАНТ 1: Coinbase Wallet Browser Extension
        // =====================================================================
        // Если установлено расширение Coinbase Wallet - используем его напрямую
        let provider = null;
        
        if (window.COINBASE_WALLET_PROVIDER) {
            // Мульти-кошелёк: Coinbase найден среди провайдеров
            provider = window.COINBASE_WALLET_PROVIDER;
            console.log('[BaseAuth] Using Coinbase from multi-wallet providers');
        } else if (window.ethereum && window.ethereum.isCoinbaseWallet) {
            // Единственный кошелёк - Coinbase
            provider = window.ethereum;
            console.log('[BaseAuth] Using Coinbase Wallet extension');
        } else if (window.ethereum && window.ethereum.providers) {
            // Поиск среди провайдеров
            provider = window.ethereum.providers.find(p => p.isCoinbaseWallet);
            if (provider) {
                console.log('[BaseAuth] Found Coinbase in ethereum.providers');
            }
        }
        
        // =====================================================================
        // ВАРИАНТ 2: Попытка загрузить SDK (если window.CoinbaseWalletSDK доступен)
        // =====================================================================
        if (!provider && window.CoinbaseWalletSDK) {
            console.log('[BaseAuth] Trying CoinbaseWalletSDK...');
            const { sdk: sdkClass, wallet, provider: sdkProvider } = await initCoinbaseProvider();
            if (sdkProvider) {
                coinbaseWallet = wallet;
                coinbaseProvider = sdkProvider;
                provider = sdkProvider;
            }
        }
        
        // =====================================================================
        // Нет провайдера - показываем инструкции
        // =====================================================================
        if (!provider) {
            console.error('[BaseAuth] No Coinbase Wallet found');
            throw new Error('Coinbase Wallet not found. Please install Coinbase Wallet extension from coinbase.com/wallet or use MetaMask.');
        }

        coinbaseProvider = provider;
        console.log('[BaseAuth] Coinbase provider ready');
        
        // Запрашиваем аккаунты
        const accounts = await coinbaseProvider.request({
            method: 'eth_requestAccounts'
        });
        
        if (!accounts || !accounts[0]) {
            throw new Error('No accounts returned from Coinbase Wallet');
        }
        
        console.log('[BaseAuth] ✅ Coinbase connected:', accounts[0]);
        
        // Переключаем на Base сеть
        try {
            await coinbaseProvider.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: '0x2105' }] // Base Mainnet
            });
            console.log('[BaseAuth] Switched to Base network');
        } catch (switchError) {
            // Если сеть не добавлена - добавляем
            if (switchError.code === 4902) {
                await coinbaseProvider.request({
                    method: 'wallet_addEthereumChain',
                    params: [{
                        chainId: '0x2105',
                        chainName: 'Base',
                        nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
                        rpcUrls: ['https://mainnet.base.org'],
                        blockExplorerUrls: ['https://basescan.org']
                    }]
                });
            }
        }
        
        // Проверяем поддержку Smart Wallet (wallet_getCapabilities)
        let isSmartWallet = false;
        try {
            const capabilities = await coinbaseProvider.request({
                method: 'wallet_getCapabilities',
                params: [accounts[0]]
            });
            isSmartWallet = capabilities && capabilities['0x2105']?.paymasterService?.supported;
            console.log('[BaseAuth] Smart Wallet capabilities:', capabilities);
            console.log('[BaseAuth] Is Smart Wallet:', isSmartWallet);
        } catch (e) {
            console.log('[BaseAuth] Not a Smart Wallet (no capabilities):', e.message);
        }
        
        // Сохраняем данные
        connectedWalletType = 'coinbase';
        currentUser.walletAddress = accounts[0];
        currentUser.isAuthenticated = true;
        currentUser.isSmartWallet = isSmartWallet;
        currentUser.walletType = 'coinbase';
        currentUser.displayName = `${accounts[0].slice(0, 6)}...${accounts[0].slice(-4)}`;
        
        // Подтягиваем Basename асинхронно
        getBasename(accounts[0]).then(basename => {
            if (basename) {
                currentUser.displayName = basename;
                currentUser.basename = basename;
                if (typeof updateUserProfile === 'function') {
                    updateUserProfile(currentUser);
                }
                localStorage.setItem('magicbaser_user', JSON.stringify(currentUser));
            }
        }).catch(e => console.warn('[BaseAuth] Basename resolution failed:', e.message || e));
        
        localStorage.setItem('magicbaser_user', JSON.stringify(currentUser));
        localStorage.setItem('magicbaser_wallet_type', 'coinbase');
        
        // Инициализируем контракты с Coinbase провайдером
        if (typeof paymasterManager !== 'undefined') {
            try {
                await paymasterManager.init(coinbaseProvider);
                paymasterManager.isSmartWallet = isSmartWallet;
                console.log('[BaseAuth] ✅ Paymaster initialized with Coinbase');
            } catch (e) {
                console.warn('[BaseAuth] Paymaster init warning:', e.message);
            }
        }
        
        if (typeof shopContract !== 'undefined') {
            try {
                await shopContract.init(coinbaseProvider);
                console.log('[BaseAuth] ✅ ShopContract initialized with Coinbase');
            } catch (e) {
                console.warn('[BaseAuth] ShopContract init warning:', e.message);
            }
        }
        
        return currentUser;
        
    } catch (error) {
        console.error('[BaseAuth] ❌ Coinbase connection failed:', error);
        showWalletError('Coinbase connection failed: ' + error.message);
        throw error;
    }
}

// =============================================================================
// ФУНКЦИЯ: ПОДКЛЮЧЕНИЕ ЧЕРЕЗ METAMASK
// =============================================================================

/**
 * Подключение через MetaMask / Browser Wallet
 * 
 * @async
 * @returns {Promise<Object>} Данные пользователя
 */
async function connectMetaMask() {
    console.log('[BaseAuth] Connecting via MetaMask...');
    
    if (!window.ethereum) {
        showWalletError('MetaMask not found! Please install MetaMask extension.');
        throw new Error('MetaMask not installed');
    }
    
    connectedWalletType = 'metamask';
    currentUser.walletType = 'metamask';
    
    // Используем стандартную функцию connect
    return connect('metamask');
}

// =============================================================================
// ФУНКЦИЯ: ПОДКЛЮЧЕНИЕ КОШЕЛЬКА (ГЛАВНАЯ)
// =============================================================================

/**
 * Главная функция подключения кошелька
 * Вызывается при нажатии кнопки "Connect"
 * 
 * Приоритет провайдеров:
 * 1. Coinbase Smart Wallet (gasless)
 * 2. Base.app SDK wallet
 * 3. MetaMask (window.ethereum)
 * 
 * НЕ создаёт guest пользователя при ошибке!
 * 
 * @async
 * @param {string} [walletType] - Тип кошелька: 'metamask', 'coinbase' или null (auto)
 * @returns {Promise<Object>} Данные пользователя после подключения
 * @throws {Error} Если подключение не удалось
 */
async function connect(walletType = null) {
    console.log('[BaseAuth] Starting connection...', walletType ? `(${walletType})` : '(auto)');
    
    try {
        // =====================================================================
        // ВАРИАНТ 1: Подключение через SDK (quickAuth)
        // =====================================================================
        if (sdk && sdk.quickAuth) {
            // quickAuth - быстрая авторизация в Base.app
            const { token } = await sdk.quickAuth.getToken();
            currentUser.token = token;
            
            // Получаем адрес кошелька через SDK
            if (sdk.wallet) {
                const accounts = await sdk.wallet.ethProvider.request({
                    method: 'eth_requestAccounts'
                });
                if (accounts && accounts[0]) {
                    currentUser.walletAddress = accounts[0];
                }
            }
            
            currentUser.isAuthenticated = true;
            localStorage.setItem('magicbaser_user', JSON.stringify(currentUser));
            
            console.log('[BaseAuth] Connected via SDK');
            return currentUser;
        }
        
        // =====================================================================
        // ВАРИАНТ 2: Подключение через postMessage (iframe в Base.app)
        // =====================================================================
        if (isInsideBaseApp) {
            return new Promise((resolve, reject) => {
                // Слушаем ответ от родительского окна
                window.addEventListener('message', (event) => {
                    if (event.data && event.data.type === 'WALLET_CONNECTED') {
                        currentUser.walletAddress = event.data.address;
                        currentUser.isAuthenticated = true;
                        localStorage.setItem('magicbaser_user', JSON.stringify(currentUser));
                        resolve(currentUser);
                    }
                }, { once: true });  // Слушаем только один раз
                
                // Отправляем запрос на подключение
                window.parent.postMessage({ type: 'REQUEST_WALLET_CONNECT' }, '*');
                
                // Таймаут - если нет ответа за 10 секунд
                const timerFn = typeof globalTimers !== 'undefined' ? globalTimers.setTimeout : setTimeout;
                timerFn(() => {
                    if (!currentUser.walletAddress) {
                        showWalletError('Wallet connection timeout. Please try again.');
                        reject(new Error('Wallet connection timeout'));
                    }
                }, 10000);
            });
        }
        
        // =====================================================================
        // ВАРИАНТ 3: Подключение через MetaMask / Browser Wallet
        // =====================================================================
        
        console.log('[BaseAuth] Detecting wallet...');
        console.log('[BaseAuth] window.miniAppSdk:', !!window.miniAppSdk);
        console.log('[BaseAuth] window.ethereum:', !!window.ethereum);
        
        // Переменная для хранения провайдера кошелька
        let walletProvider = null;
        
        // Приоритет: сначала проверяем Base.app SDK wallet
        if (window.miniAppSdk && window.miniAppSdk.wallet && window.miniAppSdk.wallet.ethProvider) {
            console.log('[BaseAuth] ✅ Using Base.app SDK wallet');
            walletProvider = window.miniAppSdk.wallet.ethProvider;
        } 
        // Затем проверяем MetaMask
        else if (window.ethereum) {
            console.log('[BaseAuth] ✅ Using MetaMask/browser wallet');
            walletProvider = window.ethereum;
            
            // Переключаем MetaMask на сеть Base
            try {
                await switchToBaseNetwork();
            } catch (e) {
                console.warn('[BaseAuth] Network switch failed:', e);
                // Продолжаем даже если не удалось переключить сеть
            }
        }
        
        // Если провайдер не найден - показываем ошибку
        if (!walletProvider) {
            console.error('[BaseAuth] ❌ No wallet provider found!');
            showWalletError('No wallet found! Please install MetaMask or open in Base.app');
            throw new Error('No wallet provider');
        }
        
        // =====================================================================
        // ЗАПРОС АККАУНТОВ
        // =====================================================================
        
        console.log('[BaseAuth] Requesting accounts from wallet...');
        
        try {
            // eth_requestAccounts - стандартный метод EIP-1102
            // Показывает popup MetaMask с запросом на подключение
            const accounts = await walletProvider.request({
                method: 'eth_requestAccounts'
            });
            
            console.log('[BaseAuth] Accounts received:', accounts);
            
            // Если получили аккаунт
            if (accounts && accounts[0]) {
                currentUser.walletAddress = accounts[0];
                currentUser.isAuthenticated = true;
                
                // Сначала ставим короткий адрес
                currentUser.displayName = `${accounts[0].slice(0, 6)}...${accounts[0].slice(-4)}`;
                
                console.log('[BaseAuth] ✅ Connected:', accounts[0]);
                
                // Асинхронно подтягиваем Basename (не блокируем подключение)
                getBasename(accounts[0]).then(basename => {
                    if (basename) {
                        currentUser.displayName = basename;
                        currentUser.basename = basename;
                        console.log('[BaseAuth] ✅ Basename found:', basename);
                        
                        // Обновляем UI если функция доступна
                        if (typeof updateUserProfile === 'function') {
                            updateUserProfile(currentUser);
                        }
                        
                        // Обновляем localStorage
                        localStorage.setItem('magicbaser_user', JSON.stringify(currentUser));
                    }
                }).catch(err => {
                    console.warn('[BaseAuth] Basename lookup failed:', err.message);
                });
                
                // Сохраняем в localStorage
                localStorage.setItem('magicbaser_user', JSON.stringify(currentUser));
                
                // Инициализируем paymasterManager для gasless транзакций
                if (typeof paymasterManager !== 'undefined') {
                    try {
                        await paymasterManager.init(walletProvider);
                        console.log('[BaseAuth] ✅ Paymaster initialized');
                    } catch (contractErr) {
                        console.warn('[BaseAuth] Paymaster init warning:', contractErr.message);
                    }
                }
                
                return currentUser;
                
            } else {
                throw new Error('No accounts returned');
            }
            
        } catch (err) {
            // Пользователь отклонил запрос или другая ошибка
            console.error('[BaseAuth] ❌ Wallet connection failed:', err.message);
            showWalletError('Connection rejected. Please approve in your wallet.');
            throw err;  // НЕ создаём guest - пробрасываем ошибку
        }
        
    } catch (error) {
        console.error('[BaseAuth] Connection failed:', error);
        // НЕ создаём guest пользователя - требуем подключение кошелька
        showWalletError(error.message || 'Connection failed. Please try again.');
        throw error;
    }
}

// =============================================================================
// ФУНКЦИЯ: НУЖНО ЛИ ПОДКЛЮЧЕНИЕ
// =============================================================================

/**
 * Проверяет, нужно ли показывать экран Connect
 * Возвращает true если нет сохранённой сессии
 * 
 * @returns {boolean} true если нужно показать Connect
 */
function needsConnection() {
    const savedUser = localStorage.getItem('magicbaser_user');
    return !savedUser;  // true если нет сохранённого пользователя
}

// =============================================================================
// ФУНКЦИЯ: СОХРАНИТЬ ПРОГРЕСС
// =============================================================================

/**
 * Сохраняет прогресс игры в localStorage
 * Привязан к fid пользователя
 * 
 * @param {Object} data - Данные для сохранения
 */
function saveProgress(data) {
    // Формируем ключ с fid пользователя
    const key = `magicbaser_progress_${currentUser.fid || 'guest'}`;
    localStorage.setItem(key, JSON.stringify(data));
}

// =============================================================================
// ФУНКЦИЯ: ЗАГРУЗИТЬ ПРОГРЕСС
// =============================================================================

/**
 * Загружает прогресс игры из localStorage
 * 
 * @returns {Object|null} Сохранённые данные или null
 */
function loadProgress() {
    const key = `magicbaser_progress_${currentUser.fid || 'guest'}`;
    const saved = localStorage.getItem(key);
    if (!saved) return null;
    try {
        return JSON.parse(saved);
    } catch (e) {
        console.warn('[BaseAuth] Failed to parse progress:', e.message);
        return null;
    }
}

// =============================================================================
// ЭКСПОРТ МОДУЛЯ
// =============================================================================

/**
 * Объект BaseAuth с публичными методами
 * Экспортируется как глобальная переменная window.BaseAuth
 */
const BaseAuth = {
    init: initBaseSDK,           // Инициализация модуля
    connect,                      // Подключение кошелька (auto)
    connectCoinbase,              // Подключение через Coinbase Smart Wallet
    connectMetaMask,              // Подключение через MetaMask
    needsConnection,              // Проверка нужно ли подключение
    getCurrentUser,               // Получить данные пользователя
    isAuthenticated,              // Проверка аутентификации
    getUserDisplayName,           // Получить имя для отображения
    getUserAvatar,                // Получить URL аватара
    signOut,                      // Выход из аккаунта
    saveProgress,                 // Сохранить прогресс
    loadProgress,                 // Загрузить прогресс
    isInsideBaseApp: () => isInsideBaseApp,  // Проверка: мы в Base.app?
    config: BASE_CONFIG,          // Доступ к конфигурации
    
    // Basenames support
    getBasename,                  // Получить Basename по адресу
    formatAddressOrBasename,      // Форматировать адрес или показать Basename
    basenamesCache,               // Кэш Basenames
    
    // Wallet info
    getWalletType: () => connectedWalletType,  // Тип подключённого кошелька
    isSmartWallet: () => currentUser.isSmartWallet || false,  // Это Smart Wallet?
    getCoinbaseProvider: () => coinbaseProvider  // Получить Coinbase провайдер
};

// Делаем доступным глобально
window.BaseAuth = BaseAuth;
