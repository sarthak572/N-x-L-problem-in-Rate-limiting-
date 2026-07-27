class TokenBucket {
    constructor(capacity, fillPerSecond) {
        this.capacity = capacity;
        this.fillPerSecond = fillPerSecond;
        this.tokens = capacity;
        this.lastFilled = Date.now();
    }

    refill() {
        const now = Date.now();
        const elapsedTime = (now - this.lastFilled) / 1000;
        const tokensToAdd = elapsedTime * this.fillPerSecond;
        
        // Only update if we are adding at least a fraction of a token
        if (tokensToAdd > 0) {
            this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
            this.lastFilled = now;
        }
    }

    take() {
        this.refill();
        if (this.tokens >= 1) {
            this.tokens -= 1;
            return true;
        }
        return false;
    }
}

// In-memory store for user token buckets
const userBuckets = new Map();

// Middleware
function rateLimit(req, res, next) {
    // For this example, we identify the user by an 'x-user-id' header or fallback to IP
    const userId = req.headers['x-user-id'] || req.ip;

    if (!userBuckets.has(userId)) {
        // Create a token bucket with capacity 10 and refill rate of 10 per second
        userBuckets.set(userId, new TokenBucket(10, 10));
    }

    const bucket = userBuckets.get(userId);

    if (bucket.take()) {
        next();
    } else {
        res.status(429).json({ error: 'Too Many Requests', message: 'Rate limit exceeded' });
    }
}

module.exports = { rateLimit };
