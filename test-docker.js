const http = require('http');

const PORT = 80;
const USER_ID = 'docker-user';
const TOTAL_REQUESTS = 4000; // Increased to 4000
const CONCURRENCY_LIMIT = 200; // Increased concurrency

let successCount = 0;
let rateLimitCount = 0;
let otherErrors = 0;
let requestsSent = 0;
let requestsCompleted = 0;

console.log(`Sending ${TOTAL_REQUESTS} requests to Nginx (Port ${PORT})...`);
const startTime = Date.now();

function makeRequest() {
    const options = {
        hostname: 'localhost',
        port: PORT,
        path: '/',
        method: 'GET',
        headers: {
            'x-user-id': USER_ID,
            'Connection': 'close'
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
        res.on('data', () => {});
        res.on('end', onComplete);
    });

    req.on('error', (e) => {
        otherErrors++;
        onComplete();
    });

    req.end();
}

function onComplete() {
    requestsCompleted++;
    
    if (requestsSent < TOTAL_REQUESTS) {
        requestsSent++;
        makeRequest();
    }
    
    if (requestsCompleted === TOTAL_REQUESTS) {
        const timeTaken = (Date.now() - startTime) / 1000;
        console.log(`\nTest completed in ${timeTaken} seconds!`);
        console.log(`Results across all 10 containers:`);
        console.log(`Successful requests (200): ${successCount}`);
        console.log(`Rate limited requests (429): ${rateLimitCount}`);
        if (otherErrors > 0) {
            console.log(`Other errors: ${otherErrors}`);
        }
    }
}

for (let i = 0; i < CONCURRENCY_LIMIT; i++) {
    requestsSent++;
    makeRequest();
}
