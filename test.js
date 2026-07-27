const http = require('http');

// Get port from argument, default to 3000
const PORT = process.argv[2] || 3000;
const USER_ID = 'test-user-1';

let successCount = 0;
let rateLimitCount = 0;
let otherErrors = 0;

function makeRequest() {
    const options = {
        hostname: 'localhost',
        port: PORT,
        path: '/',
        method: 'GET',
        headers: {
            'x-user-id': USER_ID
        }
    };

    const req = http.request(options, (res) => {
        if (res.statusCode === 200) {
            successCount++;
        } else if (res.statusCode === 429) {
            rateLimitCount++;
        } else {
            otherErrors++;
        }
    });

    req.on('error', (e) => {
        otherErrors++;
    });

    req.end();
}

// Fire 150 requests quickly
console.log(`Sending 150 requests to port ${PORT}...`);
for (let i = 0; i < 150; i++) {
    makeRequest();
}

setTimeout(() => {
    console.log(`\nResults for port ${PORT}:`);
    console.log(`Successful requests (200): ${successCount}`);
    console.log(`Rate limited requests (429): ${rateLimitCount}`);
    if (otherErrors > 0) {
        console.log(`Other errors: ${otherErrors}`);
    }
}, 1000);
