const Redis = require('ioredis');

// Connect to the Redis container
const redis = new Redis({
    host: 'redis',
    port: 6379,
});

// The Lua script for the Token Bucket algorithm
const luaScript = `
local tokensKey = KEYS[1]
local timestampKey = KEYS[2]

local capacity = tonumber(ARGV[1])
local refillRate = tonumber(ARGV[2])
local now = tonumber(ARGV[3])

-- Get current state from Redis
local currentTokens = tonumber(redis.call('get', tokensKey))
local lastRefreshed = tonumber(redis.call('get', timestampKey))

if currentTokens == nil then
    -- First time seeing this user
    currentTokens = capacity
    lastRefreshed = now
else
    -- Calculate how many tokens to add based on time passed
    local elapsedTime = (now - lastRefreshed) / 1000
    local tokensToAdd = elapsedTime * refillRate
    currentTokens = math.min(capacity, currentTokens + tokensToAdd)
    lastRefreshed = now
end

-- Try to consume 1 token
local allowed = 0
if currentTokens >= 1 then
    currentTokens = currentTokens - 1
    allowed = 1
end

-- Save the new state back into Redis
redis.call('set', tokensKey, currentTokens)
redis.call('set', timestampKey, lastRefreshed)

-- Clean up keys if the user is inactive long enough for bucket to refill
local ttl = math.ceil(capacity / refillRate) + 1
redis.call('expire', tokensKey, ttl)
redis.call('expire', timestampKey, ttl)

return allowed
`;

// Define the script in Redis
redis.defineCommand('rateLimitTokenBucket', {
    numberOfKeys: 2,
    lua: luaScript,
});

async function rateLimit(req, res, next) {
    const userId = req.headers['x-user-id'] || req.ip;
    
    // Create unique Redis keys for this specific user
    const tokensKey = `rate_limit:${userId}:tokens`;
    const timestampKey = `rate_limit:${userId}:timestamp`;

    // Global Limit: 10 requests per second TOTAL
    const capacity = 10;
    const refillRate = 10;
    const now = Date.now();

    try {
        const allowed = await redis.rateLimitTokenBucket(
            tokensKey,
            timestampKey,
            capacity,
            refillRate,
            now
        );

        if (allowed === 1) {
            next();
        } else {
            res.status(429).json({ error: 'Too Many Requests', message: 'Global Rate limit exceeded' });
        }
    } catch (err) {
        console.error('Redis error:', err);
        next();
    }
}

module.exports = { rateLimit };
