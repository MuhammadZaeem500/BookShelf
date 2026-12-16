import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, finalize } from 'rxjs';

/**
 * Logs how long each request took, for example:
 *   [Perf] GET /activities?limit=20 -> 200 in 4.2ms
 * Run the same request twice to compare a cold response with a cached one.
 */
@Injectable()
export class PerfInterceptor implements NestInterceptor {
  private readonly logger = new Logger('Perf');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const req = http.getRequest<{ method: string; originalUrl?: string; url: string }>();
    const res = http.getResponse<{ statusCode: number }>();
    const started = process.hrtime.bigint();

    return next.handle().pipe(
      finalize(() => {
        const ms = Number(process.hrtime.bigint() - started) / 1e6;
        this.logger.log(
          `${req.method} ${req.originalUrl ?? req.url} -> ${res.statusCode} in ${ms.toFixed(1)}ms`,
        );
      }),
    );
  }
}
