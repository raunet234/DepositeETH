# Quick Start Guide

## ✅ Project is Running!

All services are up and running successfully. Here's what you can access:

### 🌐 Service URLs

| Service | URL | Credentials |
|---------|-----|-------------|
| **API** | http://localhost:3000 | - |
| **Health Check** | http://localhost:3000/health | - |
| **Metrics** | http://localhost:3000/metrics | - |
| **Grafana** | http://localhost:3010 | admin / admin |
| **Prometheus** | http://localhost:9091 | - |
| **Redis** | localhost:6381 | - |

### 🔧 Important Note

To start receiving deposit events, you need to configure a valid Ethereum node WebSocket URL in your `.env` file:

```bash
# Get a free API key from:
# - Alchemy: https://www.alchemy.com/
# - Infura: https://www.infura.io/
# - QuickNode: https://www.quicknode.com/

# Then update .env with:
ETH_WEBSOCKET_URL=wss://eth-mainnet.g.alchemy.com/v2/YOUR_API_KEY
```

After updating, restart the indexer:
```bash
docker-compose restart indexer
```

### 📊 API Endpoints

```bash
# Health check
curl http://localhost:3000/health

# Get statistics
curl http://localhost:3000/api/stats

# Get recent deposits
curl http://localhost:3000/api/deposits/recent?count=10

# Get deposit by transaction hash
curl http://localhost:3000/api/deposits/0x...

# Prometheus metrics
curl http://localhost:3000/metrics
```

### 🎨 Grafana Dashboard

1. Open http://localhost:3010
2. Login with `admin` / `admin`
3. The dashboard "Ethereum Deposit Contract Monitor" is auto-provisioned
4. View real-time metrics for deposits, rates, and performance

### 🛠️ Useful Commands

```bash
# View logs
docker-compose logs -f indexer
docker-compose logs -f

# Restart services
docker-compose restart

# Stop all services
docker-compose down

# Rebuild after code changes
docker-compose up -d --build

# Check container status
docker-compose ps
```

### 🚀 Next Steps

1. **Get an Ethereum Node API Key** (Alchemy recommended - free tier available)
2. **Update `.env`** with your WebSocket URL
3. **Restart the indexer**: `docker-compose restart indexer`
4. **Watch the dashboard** at http://localhost:3010

The indexer will start processing deposit events in real-time!

### 📈 What to Expect

Once connected to a valid Ethereum node:
- Real-time deposit events from the ETH2 deposit contract
- Live metrics in Grafana
- Historical deposit data accessible via API
- Prometheus metrics for monitoring

Enjoy monitoring Ethereum deposits! 🎉
