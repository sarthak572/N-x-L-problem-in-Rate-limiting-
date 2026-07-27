# Distributed Rate Limiting System

A high-performance, distributed rate-limiting architecture built with **Node.js**, **Redis**, **Nginx**, and **Docker**. 

This project demonstrates how to effectively control incoming traffic across multiple containerized application instances using a centralized Redis datastore and the **Token Bucket** algorithm.

## 🏗️ Architecture

1. **Nginx (Reverse Proxy & Load Balancer):** Receives all incoming HTTP requests on port 80 and load-balances them across multiple Node.js application containers.
2. **Node.js App Cluster:** Handles the application logic and middleware. Each container asks Redis if a user has exceeded their rate limit.
3. **Redis (Global Datastore):** Executes atomic Lua scripts to manage token buckets for individual users. Ensures the rate limit is enforced globally, regardless of which Node.js container handles the request.

## 🚀 Getting Started

### Prerequisites
- [Docker](https://www.docker.com/) and Docker Compose installed.
- [Node.js](https://nodejs.org/) (optional, for running the test script locally).

### Running the Project

1. **Start the infrastructure using Docker Compose:**
   Run the following command to build the images and start Nginx, Redis, and scale the Node app to 10 instances:
   ```bash
   docker-compose up --scale app=10 --build
   ```

2. **Run the Load Test:**
   Once the containers are up and running, use the provided test script to bombard the Nginx server with 4,000 concurrent requests:
   ```bash
   node test-docker.js
   ```

3. **Expected Output:**
   You should see that exactly the allowed number of requests succeed (HTTP 200), while the rest are blocked (HTTP 429 Too Many Requests).

---

## ⚙️ How It Works (The Token Bucket)

The project uses the **Token Bucket algorithm** via a highly optimized Redis Lua script.
- **Capacity:** A user can hold a maximum of 10 tokens at once (allowing a burst of 10 rapid requests).
- **Refill Rate:** The bucket refills at a rate of 10 tokens per second.
- **Atomicity:** Because Redis executes Lua scripts atomically, there are no race conditions even when 10 different Node.js containers check a user's bucket at the exact same millisecond.

---

## 🔮 Future Roadmap: The Hybrid Batching Approach

At massive scale (millions of requests per second), relying on a single Redis instance to validate *every single HTTP request* becomes a bottleneck. To solve this, this project plans to implement the **Hybrid Batching Approach**.

### Two-Tier System (Local Memory + Global Redis)
Instead of fetching 1 token per request from Redis, the Node.js containers will buy tokens in "bulk":
1. **Local Memory:** Each Node container maintains a fast, in-memory token bucket using standard JavaScript Maps.
2. **Batch Fetching:** When a container runs out of local tokens for a user, it asks Redis for a batch (e.g., 50 tokens at once). 
3. **Instant Serving:** The next 49 requests that hit that specific container are served instantly from local memory—no Redis network call required!

**Trade-offs:** 
This approach trades perfect mathematical accuracy for blazing-fast performance. A user might briefly exceed global limits across different containers before the local caches sync back with Redis, but the database load drops by 90%+.

---

## 📜 License

This project is open-source and available under the MIT License.
