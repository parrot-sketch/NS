import { registerAs } from '@nestjs/config';

export default registerAs('jwt', () => {
  // Fail fast if required environment variables are missing
  const secret = process.env.JWT_SECRET;
  const refreshSecret = process.env.JWT_REFRESH_SECRET;

  if (!secret) {
    throw new Error(
      'JWT_SECRET environment variable is required. Please set it in your .env file.',
    );
  }

  if (!refreshSecret) {
    throw new Error(
      'JWT_REFRESH_SECRET environment variable is required. Please set it in your .env file.',
    );
  }

  // Validate secret length (minimum 32 characters for security)
  if (secret.length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters long for security.');
  }

  if (refreshSecret.length < 32) {
    throw new Error('JWT_REFRESH_SECRET must be at least 32 characters long for security.');
  }

  return {
    secret,
    expiresIn: process.env.JWT_EXPIRES_IN || '15m',
    refreshSecret,
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  };
});
