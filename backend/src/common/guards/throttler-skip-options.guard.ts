import { Injectable, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

/**
 * ThrottlerGuard that skips OPTIONS requests (CORS preflight)
 * OPTIONS requests should not be rate limited as they're required for CORS
 */
@Injectable()
export class ThrottlerSkipOptionsGuard extends ThrottlerGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();

    // Skip throttling for OPTIONS requests (CORS preflight)
    if (request.method === 'OPTIONS') {
      return true;
    }

    // For all other requests, use the parent throttler logic
    return super.canActivate(context);
  }
}
