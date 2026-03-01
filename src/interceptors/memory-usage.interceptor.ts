import {
  Injectable, NestInterceptor, ExecutionContext, CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { logger } from '../utils';

@Injectable()
export class MemoryUsageInterceptor implements NestInterceptor {
  private readonly logger = logger({
    infoFile: 'memory-info.log',
    errorFile: 'memory-error.log',
  });

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const { method } = request;
    const { url } = request;
    const timestamp = new Date().toISOString();

    // Lấy thông tin bộ nhớ trước request
    const memoryBefore = process.memoryUsage().heapUsed / 1024 / 1024; // MB
    const totalMemoryBefore = process.memoryUsage().rss / 1024 / 1024; // MB (Resident Set Size - tổng bộ nhớ)

    this.logger.info(`[${timestamp}] [API: ${method} ${url}] Memory Before: ${memoryBefore.toFixed(2)}MB | Total: ${totalMemoryBefore.toFixed(2)}MB`);

    return next.handle().pipe(
      tap(() => {
        // Lấy thông tin bộ nhớ sau request
        const memoryAfter = process.memoryUsage().heapUsed / 1024 / 1024; // MB
        const totalMemoryAfter = process.memoryUsage().rss / 1024 / 1024; // MB
        const memoryDiff = memoryAfter - memoryBefore;
        const totalMemoryDiff = totalMemoryAfter - totalMemoryBefore;

        this.logger.info(`[${timestamp}] [API: ${method} ${url}] Memory After: ${memoryAfter.toFixed(2)}MB | Total: ${totalMemoryAfter.toFixed(2)}MB | Δ: ${memoryDiff.toFixed(2)}MB`);

        // Cảnh báo nếu bộ nhớ tăng hơn 50MB sau request
        if (memoryDiff > 50) {
          this.logger.error(`⚠️ [${timestamp}] WARNING: API ${method} ${url} sử dụng ${memoryDiff.toFixed(2)}MB RAM sau request!`);
        }

        // Cảnh báo nếu tổng bộ nhớ hệ thống tăng hơn 300MB
        if (totalMemoryDiff > 300) {
          this.logger.error(`🚨 [${timestamp}] CRITICAL: Hệ thống tăng hơn 300MB RAM sau API ${method} ${url}! Có thể có memory leak.`);
        }
      }),
    );
  }
}
