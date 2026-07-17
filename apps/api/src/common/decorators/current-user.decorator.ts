import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthenticatedUser } from '../types/auth-context';

/**
 * Reads the authenticated user from the request. This is populated
 * exclusively by JwtStrategy.validate() from the verified token —
 * it can never be influenced by request body/query/params.
 */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthenticatedUser => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});
