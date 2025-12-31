import { Registry, Counter, Gauge, Histogram } from 'prom-client';

export class MetricsService {
  public registry: Registry;
  public depositsTotal: Counter;
  public depositsProcessed: Counter;
  public lastBlockProcessed: Gauge;
  public processingDuration: Histogram;
  public apiRequestDuration: Histogram;

  constructor() {
    this.registry = new Registry();

    // Total deposits counter
    this.depositsTotal = new Counter({
      name: 'deposits_total',
      help: 'Total number of deposits detected',
      registers: [this.registry]
    });

    // Processed deposits counter
    this.depositsProcessed = new Counter({
      name: 'deposits_processed',
      help: 'Total number of deposits processed successfully',
      registers: [this.registry]
    });

    // Last block processed gauge
    this.lastBlockProcessed = new Gauge({
      name: 'last_block_processed',
      help: 'Last Ethereum block number processed',
      registers: [this.registry]
    });

    // Processing duration histogram
    this.processingDuration = new Histogram({
      name: 'deposit_processing_duration_seconds',
      help: 'Time taken to process a deposit event',
      buckets: [0.1, 0.5, 1, 2, 5],
      registers: [this.registry]
    });

    // API request duration histogram
    this.apiRequestDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.01, 0.05, 0.1, 0.5, 1, 2],
      registers: [this.registry]
    });
  }

  getMetrics() {
    return this.registry.metrics();
  }
}
