import { createClient, RedisClientType } from 'redis';
import { DepositEvent } from './indexer';

export class RedisService {
  private client: RedisClientType;
  private isConnected: boolean = false;

  constructor(host: string = 'localhost', port: number = 6379, password?: string) {
    this.client = createClient({
      socket: {
        host,
        port
      },
      password
    });

    this.client.on('error', (err) => console.error('Redis Client Error', err));
    this.client.on('connect', () => console.log('Redis connected'));
  }

  async connect() {
    if (!this.isConnected) {
      await this.client.connect();
      this.isConnected = true;
    }
  }

  async disconnect() {
    if (this.isConnected) {
      await this.client.disconnect();
      this.isConnected = false;
    }
  }

  // Store deposit event
  async storeDeposit(deposit: DepositEvent) {
    const key = `deposit:${deposit.transactionHash}`;
    await this.client.set(key, JSON.stringify(deposit));
    
    // Add to sorted set by block number for easy range queries
    await this.client.zAdd('deposits:by_block', {
      score: deposit.blockNumber,
      value: deposit.transactionHash
    });

    // Add to sorted set by timestamp
    await this.client.zAdd('deposits:by_time', {
      score: deposit.timestamp,
      value: deposit.transactionHash
    });

    // Increment total deposits counter
    await this.client.incr('stats:total_deposits');

    // Store latest block number
    await this.client.set('stats:latest_block', deposit.blockNumber.toString());
  }

  // Get deposit by transaction hash
  async getDeposit(txHash: string): Promise<DepositEvent | null> {
    const data = await this.client.get(`deposit:${txHash}`);
    return data ? JSON.parse(data) : null;
  }

  // Get recent deposits
  async getRecentDeposits(count: number = 10): Promise<DepositEvent[]> {
    const txHashes = await this.client.zRange('deposits:by_time', -count, -1, { REV: true });
    const deposits: DepositEvent[] = [];

    for (const txHash of txHashes) {
      const deposit = await this.getDeposit(txHash);
      if (deposit) deposits.push(deposit);
    }

    return deposits;
  }

  // Get deposits by block range
  async getDepositsByBlockRange(fromBlock: number, toBlock: number): Promise<DepositEvent[]> {
    const txHashes = await this.client.zRangeByScore('deposits:by_block', fromBlock, toBlock);
    const deposits: DepositEvent[] = [];

    for (const txHash of txHashes) {
      const deposit = await this.getDeposit(txHash);
      if (deposit) deposits.push(deposit);
    }

    return deposits;
  }

  // Get statistics
  async getStats() {
    const totalDeposits = await this.client.get('stats:total_deposits') || '0';
    const latestBlock = await this.client.get('stats:latest_block') || '0';

    return {
      totalDeposits: parseInt(totalDeposits),
      latestBlock: parseInt(latestBlock),
      timestamp: Date.now()
    };
  }

  // Get deposit count in time range
  async getDepositCountInTimeRange(startTime: number, endTime: number): Promise<number> {
    return await this.client.zCount('deposits:by_time', startTime, endTime);
  }
}
