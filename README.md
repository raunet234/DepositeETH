# DepositETH – Ethereum Deposit Contract Indexer
# DepositETH – Ethereum Deposit Contract Indexer


A real-time indexer for the Ethereum 2.0 Deposit Contract (`0x00000000219ab540356cBB839Cbe05303d7705Fa`) with WebSocket monitoring, Redis caching, Prometheus metrics, and Grafana dashboards.

## Features

- 🔄 **Real-time WebSocket Indexing** - Monitors deposit events as they happen
- 📊 **Grafana Dashboard** - Visual monitoring of deposits and metrics
- ⚡ **Redis Backend** - Fast caching and data storage
- 📈 **Prometheus Metrics** - Comprehensive monitoring and alerting
- 🐳 **Fully Dockerized** - Easy deployment with Docker Compose
- 🔌 **REST API** - Query deposits and statistics
- ☁️ **AWS EC2 Ready** - Deployment guide included

## Architecture

```
┌─────────────────┐
│  Ethereum Node  │
│   (WebSocket)   │
└────────┬────────┘
         │
         ▼
┌─────────────────┐      ┌─────────────┐
│     Indexer     │─────▶│    Redis    │
│   (TypeScript)  │      │   (Cache)   │
└────────┬────────┘      └─────────────┘
         │
         ├──────────────┬─────────────┐
         ▼              ▼             ▼
   ┌─────────┐   ┌──────────┐  ┌──────────┐
   │   API   │   │Prometheus│  │ Grafana  │
   │ :3000   │   │  :9091   │  │  :3001   │
   └─────────┘   └──────────┘  └──────────┘
```

## Prerequisites

- Node.js 18+ (for local development)
- Docker & Docker Compose
- Ethereum Node Access (Alchemy, Infura, or self-hosted)

## Quick Start

### 1. Clone and Setup

```bash
git clone https://github.com/rizwanmoulvi/depositETH.git
cd depositETH
```

### 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` and add your Ethereum node URLs:

```env
ETH_WEBSOCKET_URL=wss://eth-mainnet.g.alchemy.com/v2/YOUR_API_KEY
ETH_HTTP_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_API_KEY
DEPOSIT_CONTRACT_ADDRESS=0x00000000219ab540356cBB839Cbe05303d7705Fa
```

### 3. Start with Docker Compose

```bash
docker-compose up -d
```

### 4. Access Services

- **API**: http://localhost:3000
- **Grafana Dashboard**: http://localhost:3010 (admin/admin)
- **Prometheus**: http://localhost:9091
- **Redis**: localhost:6381

## API Endpoints

### Health Check
```bash
GET /health
```

### Get Recent Deposits
```bash
GET /api/deposits/recent?count=10
```

### Get Deposit by Transaction Hash
```bash
GET /api/deposits/:txHash
```

### Get Deposits by Block Range
```bash
GET /api/deposits/blocks/:from/:to
```

### Get Statistics
```bash
GET /api/stats
```

### Prometheus Metrics
```bash
GET /metrics
```

## Local Development

### Install Dependencies

```bash
npm install
```

### Run in Development Mode

```bash
npm run dev
```

### Build TypeScript

```bash
npm run build
```

### Run Production Build

```bash
npm start
```

## AWS EC2 Deployment

### 1. Launch EC2 Instance

- **AMI**: Amazon Linux 2 or Ubuntu 22.04
- **Instance Type**: t3.medium (minimum)
- **Storage**: 30GB+ EBS volume
- **Security Groups**:
  - SSH (22) - Your IP
  - HTTP (80) - 0.0.0.0/0
  - HTTPS (443) - 0.0.0.0/0
  - Custom TCP (3000, 3001, 9091) - 0.0.0.0/0 (for testing)

### 2. Install Docker on EC2

```bash
# Update packages
sudo yum update -y  # Amazon Linux
# or
sudo apt update && sudo apt upgrade -y  # Ubuntu

# Install Docker
sudo yum install docker -y  # Amazon Linux
# or
sudo apt install docker.io -y  # Ubuntu

# Install Docker Compose
sudo curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# Start Docker
sudo systemctl start docker
sudo systemctl enable docker
sudo usermod -aG docker $USER
```

### 3. Deploy Application

```bash
# Clone repository
git clone https://github.com/rizwanmoulvi/depositETH.git
cd depositETH

# Configure environment
cp .env.example .env
nano .env  # Add your Ethereum node URLs

# Start services
docker-compose up -d

# Check logs
docker-compose logs -f
```

### 4. Setup Reverse Proxy (Optional)

Install and configure Nginx:

```bash
sudo yum install nginx -y  # Amazon Linux
# or
sudo apt install nginx -y  # Ubuntu

sudo nano /etc/nginx/conf.d/deposit-eth.conf
```

Add configuration:

```nginx
server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }

    location /grafana/ {
        proxy_pass http://localhost:3001/;
    }
}
```

```bash
sudo systemctl start nginx
sudo systemctl enable nginx
```

### 5. Setup SSL with Let's Encrypt (Optional)

```bash
sudo yum install certbot python3-certbot-nginx -y  # Amazon Linux
# or
sudo apt install certbot python3-certbot-nginx -y  # Ubuntu

sudo certbot --nginx -d your-domain.com
```

## Monitoring

### Grafana Dashboard

1. Navigate to http://localhost:3001 (or your domain/grafana)
2. Login with admin/admin
3. Dashboard is automatically provisioned: "Ethereum Deposit Contract Monitor"

**Metrics Available:**
- Total Deposits
- Last Block Processed
- Deposit Rate (per second)
- Processing Duration (p50, p95)
- API Request Duration

### Prometheus Metrics

Access raw metrics at http://localhost:3000/metrics

Key metrics:
- `deposits_total` - Total deposits detected
- `deposits_processed` - Successfully processed deposits
- `last_block_processed` - Latest Ethereum block
- `deposit_processing_duration_seconds` - Processing time histogram
- `http_request_duration_seconds` - API response times

## Troubleshooting

### Container Issues

```bash
# Check container status
docker-compose ps

# View logs
docker-compose logs indexer
docker-compose logs redis
docker-compose logs grafana

# Restart services
docker-compose restart

# Rebuild after code changes
docker-compose up -d --build
```

### Connection Issues

- Verify Ethereum node WebSocket URL is correct
- Check Redis is running: `docker-compose ps redis`
- Ensure ports are not blocked by firewall

### Performance Tuning

For high-volume production:
- Increase Redis memory: Edit docker-compose.yml
- Use Redis cluster for scaling
- Increase EC2 instance size (t3.large or larger)
- Enable Redis persistence tuning

## Project Structure

```
depositETH/
├── src/
│   ├── index.ts          # Main application entry
│   ├── indexer.ts        # Ethereum WebSocket indexer
│   ├── redis.ts          # Redis service
│   ├── api.ts            # Express API server
│   └── metrics.ts        # Prometheus metrics
├── grafana/
│   └── provisioning/     # Auto-provisioned dashboards
├── prometheus/
│   └── prometheus.yml    # Prometheus configuration
├── Dockerfile
├── docker-compose.yml
├── package.json
├── tsconfig.json
└── README.md
```

## Technology Stack

- **TypeScript** - Type-safe JavaScript
- **ethers.js** - Ethereum library
- **Express** - REST API framework
- **Redis** - In-memory data store
- **Prometheus** - Metrics collection
- **Grafana** - Visualization dashboard
- **Docker** - Containerization
- **WebSocket** - Real-time Ethereum connection

## Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## License

MIT License - see LICENSE file for details

## Author

**Rizwan Moulvi**
- GitHub: [@rizwanmoulvi](https://github.com/rizwanmoulvi)

## Acknowledgments

- Ethereum 2.0 Deposit Contract: `0x00000000219ab540356cBB839Cbe05303d7705Fa`

