import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../../infrastructure/database/prisma.service';
import { LoginDto } from '../../presentation/dtos/login.dto';
import { RegisterDto } from '../../presentation/dtos/register.dto';
import { AuthResponseDto, UserResponseDto } from '../../presentation/dtos/auth-response.dto';
import { UserRole } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  /**
   * Authenticate user and generate tokens
   */
  async login(loginDto: LoginDto): Promise<AuthResponseDto> {
    const { email, password } = loginDto;

    // Find user by email
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Don't reveal if user exists - security best practice
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check if user is active
    if (!user.isActive) {
      throw new UnauthorizedException('Account is deactivated');
    }

    // Check if email is verified (if email verification is enabled)
    // Note: For existing users created before email verification, we allow login
    // New users must verify their email
    if (!user.emailVerified && user.emailVerificationToken) {
      // User has a verification token but hasn't verified - require verification
      throw new UnauthorizedException('Please verify your email before logging in');
    }
    // If no verification token exists, it's an old user - allow login

    // Check if account is locked
    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutesRemaining = Math.ceil((user.lockedUntil.getTime() - Date.now()) / (1000 * 60));
      throw new UnauthorizedException(
        `Account is temporarily locked. Please try again in ${minutesRemaining} minute(s).`,
      );
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);

    if (!isPasswordValid) {
      // Increment failed login attempts
      const failedAttempts = (user.failedLoginAttempts || 0) + 1;
      const maxAttempts = 5;
      const lockoutDuration = 15 * 60 * 1000; // 15 minutes in milliseconds

      if (failedAttempts >= maxAttempts) {
        // Lock account for 15 minutes
        await this.prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginAttempts: failedAttempts,
            lockedUntil: new Date(Date.now() + lockoutDuration),
          },
        });
        throw new UnauthorizedException(
          'Too many failed login attempts. Account locked for 15 minutes.',
        );
      } else {
        // Update failed attempts count
        await this.prisma.user.update({
          where: { id: user.id },
          data: {
            failedLoginAttempts: failedAttempts,
          },
        });
        throw new UnauthorizedException('Invalid email or password');
      }
    }

    // Successful login - reset failed attempts and unlock account
    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        lastLogin: new Date(),
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });

    // Generate tokens
    const tokens = await this.generateTokens(user.id, user.email, user.role);

    // Create or update session
    await this.createSession(user.id, tokens.refreshToken);

    return {
      user: this.mapUserToResponse(user),
      ...tokens,
    };
  }

  /**
   * Register a new user
   */
  async register(registerDto: RegisterDto): Promise<AuthResponseDto> {
    const { email, password, firstName, lastName, role, department } = registerDto;

    // Check if user already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Hash password with increased rounds for better security (12 rounds)
    const passwordHash = await bcrypt.hash(password, 12);

    // Generate email verification token
    const emailVerificationToken = this.generateEmailVerificationToken();
    const emailVerificationExpires = new Date();
    emailVerificationExpires.setHours(emailVerificationExpires.getHours() + 24); // 24 hours expiry

    // Create user (inactive until email is verified)
    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash,
        firstName,
        lastName,
        role: role || UserRole.VIEWER,
        department,
        isActive: false, // Inactive until email verified
        emailVerified: false,
        emailVerificationToken,
        emailVerificationExpires,
        passwordChangedAt: new Date(),
      },
    });

    // TODO: Send verification email
    // For now, we'll log it (in production, use email service)
    console.log(`Email verification token for ${email}: ${emailVerificationToken}`);
    console.log(
      `Verification link: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/verify-email?token=${emailVerificationToken}`,
    );

    // Generate tokens
    const tokens = await this.generateTokens(user.id, user.email, user.role);

    // Create session
    await this.createSession(user.id, tokens.refreshToken);

    return {
      user: this.mapUserToResponse(user),
      ...tokens,
    };
  }

  /**
   * Request password reset
   */
  async requestPasswordReset(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    // Do not reveal whether the user exists
    if (!user) {
      return;
    }

    const token = this.generatePasswordResetToken();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 1); // 1 hour expiry

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: token,
        passwordResetExpires: expiresAt,
      },
    });

    // TODO: Send email with reset link
    // For now, log the reset link for development
    const frontendUrl = this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000';
    console.log(`Password reset token for ${email}: ${token}`);
    console.log(`Reset link: ${frontendUrl}/auth/reset-password?token=${token}`);
  }

  /**
   * Reset password with token
   */
  async resetPassword(token: string, newPassword: string, confirmPassword: string): Promise<void> {
    if (newPassword !== confirmPassword) {
      throw new BadRequestException('Passwords do not match');
    }

    const user = await this.prisma.user.findUnique({
      where: { passwordResetToken: token },
    });

    if (!user) {
      throw new BadRequestException('Invalid password reset token');
    }

    if (user.passwordResetExpires && user.passwordResetExpires < new Date()) {
      throw new BadRequestException('Password reset token has expired');
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordChangedAt: new Date(),
        passwordResetToken: null,
        passwordResetExpires: null,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
  }

  /**
   * Refresh access token using refresh token (with token rotation)
   */
  async refreshToken(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    try {
      // Verify refresh token
      const jwtConfig = this.configService.get('jwt');
      const payload = this.jwtService.verify(refreshToken, {
        secret: jwtConfig.refreshSecret,
      });

      // Find session
      const session = await this.prisma.authSession.findUnique({
        where: { refreshToken },
        include: { user: true },
      });

      if (!session || !session.user) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      // Check if session is revoked
      if (session.revoked) {
        throw new UnauthorizedException('Refresh token has been revoked');
      }

      // Check if session is expired
      if (session.expiresAt < new Date()) {
        await this.prisma.authSession.delete({
          where: { id: session.id },
        });
        throw new UnauthorizedException('Refresh token expired');
      }

      // Check if user is still active
      if (!session.user.isActive) {
        throw new UnauthorizedException('User account is deactivated');
      }

      // Check if token is blacklisted
      const isBlacklisted = await this.isTokenBlacklisted(refreshToken);
      if (isBlacklisted) {
        throw new UnauthorizedException('Refresh token has been revoked');
      }

      // Generate new tokens (token rotation)
      const newTokens = await this.generateTokens(
        session.user.id,
        session.user.email,
        session.user.role,
      );

      // Revoke old refresh token (mark session as revoked)
      await this.prisma.authSession.update({
        where: { id: session.id },
        data: {
          revoked: true,
          revokedAt: new Date(),
        },
      });

      // Add old refresh token to blacklist
      await this.addTokenToBlacklist(refreshToken, 'refresh', session.userId);

      // Create new session with new refresh token
      await this.createSession(session.user.id, newTokens.refreshToken);

      return newTokens;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  /**
   * Logout user (invalidate session and blacklist tokens)
   */
  async logout(refreshToken: string, accessToken?: string): Promise<void> {
    // Find session
    const session = await this.prisma.authSession.findUnique({
      where: { refreshToken },
    });

    if (session) {
      // Revoke session
      await this.prisma.authSession.update({
        where: { id: session.id },
        data: {
          revoked: true,
          revokedAt: new Date(),
        },
      });

      // Add tokens to blacklist
      await this.addTokenToBlacklist(refreshToken, 'refresh', session.userId);

      if (accessToken) {
        await this.addTokenToBlacklist(accessToken, 'access', session.userId);
      }
    }
  }

  /**
   * Get current user by ID
   */
  async getCurrentUser(userId: string): Promise<UserResponseDto> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('User not found or inactive');
    }

    return this.mapUserToResponse(user);
  }

  /**
   * Generate access and refresh tokens
   */
  private async generateTokens(
    userId: string,
    email: string,
    role: UserRole,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const jwtConfig = this.configService.get('jwt');

    const payload = {
      sub: userId,
      email,
      role,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: jwtConfig.secret,
        expiresIn: jwtConfig.expiresIn,
      }),
      this.jwtService.signAsync(payload, {
        secret: jwtConfig.refreshSecret,
        expiresIn: jwtConfig.refreshExpiresIn,
      }),
    ]);

    return { accessToken, refreshToken };
  }

  /**
   * Generate access token only
   */
  private async generateAccessToken(
    userId: string,
    email: string,
    role: UserRole,
  ): Promise<string> {
    const jwtConfig = this.configService.get('jwt');

    const payload = {
      sub: userId,
      email,
      role,
    };

    return this.jwtService.signAsync(payload, {
      secret: jwtConfig.secret,
      expiresIn: jwtConfig.expiresIn,
    });
  }

  /**
   * Create or update auth session
   */
  private async createSession(userId: string, refreshToken: string): Promise<void> {
    const jwtConfig = this.configService.get('jwt');

    // Calculate expiration date (7 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    await this.prisma.authSession.upsert({
      where: { refreshToken },
      update: {
        lastActivity: new Date(),
        expiresAt,
      },
      create: {
        userId,
        refreshToken,
        expiresAt,
      },
    });
  }

  /**
   * Check if token is blacklisted
   */
  private async isTokenBlacklisted(token: string): Promise<boolean> {
    const blacklisted = await this.prisma.tokenBlacklist.findUnique({
      where: { token },
    });

    if (!blacklisted) return false;

    // Check if blacklist entry is expired
    if (blacklisted.expiresAt < new Date()) {
      // Clean up expired entry
      await this.prisma.tokenBlacklist.delete({
        where: { id: blacklisted.id },
      });
      return false;
    }

    return true;
  }

  /**
   * Add token to blacklist
   */
  private async addTokenToBlacklist(
    token: string,
    tokenType: 'access' | 'refresh',
    userId?: string,
  ): Promise<void> {
    const jwtConfig = this.configService.get('jwt');

    // Calculate expiration based on token type
    const expiresAt = new Date();
    if (tokenType === 'access') {
      // Access token expires in 15 minutes
      expiresAt.setMinutes(expiresAt.getMinutes() + 15);
    } else {
      // Refresh token expires in 7 days
      expiresAt.setDate(expiresAt.getDate() + 7);
    }

    await this.prisma.tokenBlacklist.upsert({
      where: { token },
      update: {
        expiresAt,
      },
      create: {
        token,
        tokenType,
        userId,
        expiresAt,
      },
    });
  }

  /**
   * Generate email verification token
   */
  private generateEmailVerificationToken(): string {
    // Generate a secure random token
    return require('crypto').randomBytes(32).toString('hex');
  }

  /**
   * Generate password reset token
   */
  private generatePasswordResetToken(): string {
    // Generate a secure random token
    return require('crypto').randomBytes(32).toString('hex');
  }

  /**
   * Verify email
   */
  async verifyEmail(token: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { emailVerificationToken: token },
    });

    if (!user) {
      throw new BadRequestException('Invalid verification token');
    }

    if (user.emailVerificationExpires && user.emailVerificationExpires < new Date()) {
      throw new BadRequestException('Verification token has expired');
    }

    if (user.emailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null,
        isActive: true, // Activate account on email verification
      },
    });
  }

  /**
   * Resend email verification
   */
  async resendVerificationEmail(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      // Don't reveal if user exists
      return;
    }

    if (user.emailVerified) {
      throw new BadRequestException('Email is already verified');
    }

    const token = this.generateEmailVerificationToken();
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24); // 24 hours expiry

    await this.prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationToken: token,
        emailVerificationExpires: expiresAt,
      },
    });

    // TODO: Send email with verification link
    // For now, we'll log it (in production, use email service)
    console.log(`Email verification token for ${email}: ${token}`);
    console.log(
      `Verification link: ${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/verify-email?token=${token}`,
    );
  }

  /**
   * Map Prisma user to response DTO
   */
  private mapUserToResponse(user: any): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      department: user.department,
      isActive: user.isActive,
    };
  }
}
