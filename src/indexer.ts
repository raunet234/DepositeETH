import { WebSocketProvider, Contract, EventLog } from 'ethers';
import { EventEmitter } from 'events';

// Deposit contract ABI (DepositEvent)
const DEPOSIT_EVENT_ABI = [
  'event DepositEvent(bytes pubkey, bytes withdrawal_credentials, bytes amount, bytes signature, bytes index)'
];

export interface DepositEvent {
  pubkey: string;
  withdrawalCredentials: string;
  amount: string;
  signature: string;
  index: string;
  blockNumber: number;
  transactionHash: string;
  timestamp: number;
}

export class EthereumIndexer extends EventEmitter {
  private provider: WebSocketProvider;
  private contract: Contract;
  private contractAddress: string;
  private isRunning: boolean = false;

  constructor(websocketUrl: string, contractAddress: string) {
    super();
    this.contractAddress = contractAddress;
    this.provider = new WebSocketProvider(websocketUrl);
    this.contract = new Contract(contractAddress, DEPOSIT_EVENT_ABI, this.provider);
  }

  async start() {
    if (this.isRunning) {
      console.log('Indexer is already running');
      return;
    }

    console.log(`Starting indexer for contract: ${this.contractAddress}`);
    this.isRunning = true;

    // Listen for new DepositEvent logs
    this.contract.on('DepositEvent', async (pubkey, withdrawalCredentials, amount, signature, index, event) => {
      try {
        const block = await this.provider.getBlock(event.log.blockNumber);
        const depositEvent: DepositEvent = {
          pubkey: pubkey,
          withdrawalCredentials: withdrawalCredentials,
          amount: amount,
          signature: signature,
          index: index,
          blockNumber: event.log.blockNumber,
          transactionHash: event.log.transactionHash,
          timestamp: block?.timestamp || Math.floor(Date.now() / 1000)
        };

        console.log(`New deposit detected at block ${depositEvent.blockNumber}`);
        this.emit('deposit', depositEvent);
      } catch (error) {
        console.error('Error processing deposit event:', error);
        this.emit('error', error);
      }
    });

    // Handle provider errors
    this.provider.on('error', (error) => {
      console.error('WebSocket provider error:', error);
      this.emit('error', error);
    });

    console.log('Indexer started successfully');
  }

  async getHistoricalDeposits(fromBlock: number, toBlock: number): Promise<DepositEvent[]> {
    console.log(`Fetching historical deposits from block ${fromBlock} to ${toBlock}`);
    
    const filter = this.contract.filters.DepositEvent();
    const events = await this.contract.queryFilter(filter, fromBlock, toBlock);
    
    const deposits: DepositEvent[] = [];
    
    for (const event of events) {
      if (event instanceof EventLog) {
        const block = await this.provider.getBlock(event.blockNumber);
        deposits.push({
          pubkey: event.args[0],
          withdrawalCredentials: event.args[1],
          amount: event.args[2],
          signature: event.args[3],
          index: event.args[4],
          blockNumber: event.blockNumber,
          transactionHash: event.transactionHash,
          timestamp: block?.timestamp || 0
        });
      }
    }

    return deposits;
  }

  async stop() {
    if (!this.isRunning) {
      return;
    }

    console.log('Stopping indexer...');
    this.contract.removeAllListeners();
    await this.provider.destroy();
    this.isRunning = false;
    console.log('Indexer stopped');
  }

  getStatus() {
    return {
      running: this.isRunning,
      contractAddress: this.contractAddress
    };
  }
}
