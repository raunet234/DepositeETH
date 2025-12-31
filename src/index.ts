import dotenv from 'dotenv';
import { EthereumIndexer, DepositEvent } from './indexer';
import { RedisService } from './redis';
import { ApiServer } from './api';
import { MetricsService } from './metrics';

// Load environment variables
dotenv.config();

const {
  ETH_WEBSOCKET_URL,
  DEPOSIT_CONTRACT_ADDRESS = '0x00000000219ab540356cBB839Cbe05303d7705Fa',
  REDIS_HOST = 'localhost',
  REDIS_PORT = '6379',
  REDIS_PASSWORD,
  API_PORT = '3000'
} = process.env;

async function main() {
  console.log('Starting DepositETH Indexer...');

  // Validate required environment variables
  if (!ETH_WEBSOCKET_URL) {
    throw new Error('ETH_WEBSOCKET_URL environment variable is required');
  }

  // Initialize services
  const metricsService = new MetricsService();
  const redisService = new RedisService(
    REDIS_HOST,
    parseInt(REDIS_PORT),
    REDIS_PASSWORD
  );

  // Connect to Redis
  await redisService.connect();
  console.log('Connected to Redis');

  // Initialize indexer
  const indexer = new EthereumIndexer(ETH_WEBSOCKET_URL, DEPOSIT_CONTRACT_ADDRESS);

  // Handle deposit events
  indexer.on('deposit', async (deposit: DepositEvent) => {
    console.log(`Processing deposit: ${deposit.transactionHash}`);
    const startTime = Date.now();

    try {
      // Store in Redis
      await redisService.storeDeposit(deposit);

      // Update metrics
      metricsService.depositsTotal.inc();
      metricsService.depositsProcessed.inc();
      metricsService.lastBlockProcessed.set(deposit.blockNumber);
      metricsService.processingDuration.observe((Date.now() - startTime) / 1000);

      console.log(`Deposit processed successfully: ${deposit.transactionHash}`);
    } catch (error) {
      console.error(`Error storing deposit ${deposit.transactionHash}:`, error);
    }
  });

  // Handle errors
  indexer.on('error', (error: Error) => {
    console.error('Indexer error:', error);
  });

  // Handle disconnection
  indexer.on('disconnect', () => {
    console.log('Indexer disconnected. Attempting to reconnect...');
    setTimeout(() => {
      indexer.start().catch(console.error);
    }, 5000);
  });

  // Start the indexer
  await indexer.start();

  // Start API server
  const apiServer = new ApiServer(redisService, metricsService, parseInt(API_PORT));
  apiServer.start();

  console.log(`DepositETH Indexer is running`);
  console.log(`API: http://localhost:${API_PORT}`);
  console.log(`Metrics: http://localhost:${API_PORT}/metrics`);
  console.log(`Monitoring contract: ${DEPOSIT_CONTRACT_ADDRESS}`);

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('\nShutting down gracefully...');
    await indexer.stop();
    await redisService.disconnect();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('\nShutting down gracefully...');
    await indexer.stop();
    await redisService.disconnect();
    process.exit(0);
  });
}

// Run the application
main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
