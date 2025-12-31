import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import { RedisService } from './redis';
import { MetricsService } from './metrics';

export class ApiServer {
  private app: express.Application;
  private redisService: RedisService;
  private metricsService: MetricsService;
  private port: number;

  constructor(redisService: RedisService, metricsService: MetricsService, port: number = 3000) {
    this.app = express();
    this.redisService = redisService;
    this.metricsService = metricsService;
    this.port = port;

    this.setupMiddleware();
    this.setupRoutes();
  }

  private setupMiddleware() {
    this.app.use(cors());
    this.app.use(express.json());

    // Request timing middleware
    this.app.use((req: Request, res: Response, next: NextFunction) => {
      const start = Date.now();
      res.on('finish', () => {
        const duration = (Date.now() - start) / 1000;
        this.metricsService.apiRequestDuration
          .labels(req.method, req.route?.path || req.path, res.statusCode.toString())
          .observe(duration);
      });
      next();
    });
  }

  private setupRoutes() {
    // Health check
    this.app.get('/health', (req: Request, res: Response) => {
      res.json({ status: 'healthy', timestamp: Date.now() });
    });

    // Get recent deposits
    this.app.get('/api/deposits/recent', async (req: Request, res: Response) => {
      try {
        const count = parseInt(req.query.count as string) || 10;
        const deposits = await this.redisService.getRecentDeposits(count);
        res.json({ deposits, count: deposits.length });
      } catch (error) {
        console.error('Error fetching recent deposits:', error);
        res.status(500).json({ error: 'Failed to fetch deposits' });
      }
    });

    // Get deposit by transaction hash
    this.app.get('/api/deposits/:txHash', async (req: Request, res: Response) => {
      try {
        const deposit = await this.redisService.getDeposit(req.params.txHash);
        if (deposit) {
          res.json(deposit);
        } else {
          res.status(404).json({ error: 'Deposit not found' });
        }
      } catch (error) {
        console.error('Error fetching deposit:', error);
        res.status(500).json({ error: 'Failed to fetch deposit' });
      }
    });

    // Get deposits by block range
    this.app.get('/api/deposits/blocks/:from/:to', async (req: Request, res: Response) => {
      try {
        const fromBlock = parseInt(req.params.from);
        const toBlock = parseInt(req.params.to);
        const deposits = await this.redisService.getDepositsByBlockRange(fromBlock, toBlock);
        res.json({ deposits, count: deposits.length, fromBlock, toBlock });
      } catch (error) {
        console.error('Error fetching deposits by block range:', error);
        res.status(500).json({ error: 'Failed to fetch deposits' });
      }
    });

    // Get statistics
    this.app.get('/api/stats', async (req: Request, res: Response) => {
      try {
        const stats = await this.redisService.getStats();
        res.json(stats);
      } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ error: 'Failed to fetch statistics' });
      }
    });

    // Get deposit count in time range
    this.app.get('/api/stats/timerange', async (req: Request, res: Response) => {
      try {
        const startTime = parseInt(req.query.start as string);
        const endTime = parseInt(req.query.end as string);
        const count = await this.redisService.getDepositCountInTimeRange(startTime, endTime);
        res.json({ count, startTime, endTime });
      } catch (error) {
        console.error('Error fetching deposit count:', error);
        res.status(500).json({ error: 'Failed to fetch deposit count' });
      }
    });

    // Prometheus metrics endpoint
    this.app.get('/metrics', async (req: Request, res: Response) => {
      try {
        res.set('Content-Type', this.metricsService.registry.contentType);
        res.end(await this.metricsService.getMetrics());
      } catch (error) {
        console.error('Error generating metrics:', error);
        res.status(500).end();
      }
    });
  }

  start() {
    this.app.listen(this.port, () => {
      console.log(`API server listening on port ${this.port}`);
    });
  }
}
