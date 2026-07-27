const express = require('express');
const os = require('os');
const { rateLimit } = require('./redisRateLimiter');

const app = express();
const port = process.env.PORT || 3000;

app.use(rateLimit);

app.get('/', (req, res) => {
    // os.hostname() will print the unique Docker container ID
    res.send(`Success! Handled by Container ${os.hostname()} on port ${port}`);
});

app.listen(port, () => {
    console.log(`Server listening on port ${port} (Container: ${os.hostname()})`);
});
