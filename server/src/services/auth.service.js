import { nanoid } from 'nanoid';
import crypto from 'node:crypto';
import { AppError } from '../utils/AppError.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

// Valid bcrypt hash of a throwaway value (rounds match hashPassword): used to
// keep failed logins for unknown accounts as slow as real ones.
const DUMMY_HASH = '$2b$12$Ho5Pn1o6C1GyNzXyYkLb1enljvyoMrHJ9cbdHuUI3WxCCMei86NU6';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  REFRESH_TTL_MS,
} from '../utils/jwt.js';
import { hashToken } from '../utils/token.js';
import { UserRepository } from '../repositories/user.repository.js';
import { TokenRepository } from '../repositories/token.repository.js';
import { buildResetEmail, sendMail } from './mailer.service.js';
import { env } from '../config/env.js';
import {
  assertLoginAllowed,
  clearFailedLogins,
  recordFailedLogin,
} from '../middleware/rateLimit.js';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 60 min

export class AuthService {
  constructor(userRepo = new UserRepository(), tokenRepo = new TokenRepository()) {
    this.userRepo = userRepo;
    this.tokenRepo = tokenRepo;
  }

  async login({ identifier, password, userAgent, ipAddress }) {
    assertLoginAllowed(identifier, ipAddress);
    const user = await this.userRepo.findWithPasswordByIdentifier(identifier);
    if (!user || user.status !== 'active') {
      // Burn the same bcrypt time as a real password check so response time
      // does not reveal whether the account exists (user enumeration).
      await verifyPassword(password, DUMMY_HASH);
      recordFailedLogin(identifier, ipAddress);
      throw AppError.unauthorized('Invalid credentials');
    }

    const ok = await verifyPassword(password, user.password_hash);
    if (!ok) {
      recordFailedLogin(identifier, ipAddress);
      throw AppError.unauthorized('Invalid credentials');
    }

    clearFailedLogins(identifier, ipAddress);
    const { roles, permissions } = await this.userRepo.findRolesAndPermissions(user.id);
    const tokens = await this.issueTokens(user, userAgent, ipAddress);

    return { user: this.mapUser(user, roles, permissions), ...tokens };
  }

  async refresh({ refreshToken, userAgent, ipAddress }) {
    if (!refreshToken) throw AppError.unauthorized('Missing refresh token');
    const payload = verifyRefreshToken(refreshToken);
    const stored = await this.tokenRepo.findActiveRefreshToken(hashToken(refreshToken));
    if (!stored || String(stored.user_id) !== String(payload.sub)) {
      throw AppError.unauthorized('Invalid refresh token');
    }

    await this.tokenRepo.revokeRefreshToken(stored.id);

    const user = await this.userRepo.findById(stored.user_id);
    if (!user || user.status !== 'active') throw AppError.unauthorized('Account unavailable');

    const { roles, permissions } = await this.userRepo.findRolesAndPermissions(user.id);
    const tokens = await this.issueTokens(user, userAgent, ipAddress);
    return { user: this.mapUser(user, roles, permissions), ...tokens };
  }

  async logout({ refreshToken }) {
    if (refreshToken) {
      const payload = verifyRefreshToken(refreshToken);
      const stored = await this.tokenRepo.findActiveRefreshToken(hashToken(refreshToken));
      if (stored) await this.tokenRepo.revokeRefreshToken(stored.id);
    }
  }

  async logoutAll(userId) {
    await this.tokenRepo.revokeAllUserRefreshTokens(userId);
  }

  async requestPasswordReset({ identifier, userAgent }) {
    const user = await this.userRepo.findWithPasswordByIdentifier(identifier);
    // RFC-suggested: always return success to avoid user enumeration
    if (!user) return;

    const resetToken = crypto.randomBytes(32).toString('hex');
    await this.tokenRepo.createPasswordResetToken({
      userId: user.id,
      tokenHash: hashToken(resetToken),
      expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
    });

    const resetUrl = `${env.PUBLIC_BASE_URL}/reset-password?token=${encodeURIComponent(resetToken)}`;
    const { html, text } = buildResetEmail({
      resetUrl,
      nameAr: user.full_name_ar,
    });
    await sendMail({ to: user.email, subject: 'استعادة كلمة المرور — المعهد الوطني للعلوم الإدارية', html, text });
  }

  async resetPassword({ token, newPassword, userAgent }) {
    const userId = await this.tokenRepo.consumePasswordResetToken(hashToken(token));
    if (!userId) throw AppError.badRequest('Invalid or expired reset token');

    const passwordHash = await hashPassword(newPassword);
    await this.userRepo.updatePasswordHash(userId, passwordHash);
    // A changed password must invalidate every existing session immediately.
    await this.tokenRepo.revokeAllUserRefreshTokens(userId);
  }

  async issueTokens(user, userAgent, ipAddress) {
    const jti = nanoid(21);
    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user, jti);
    await this.tokenRepo.storeRefreshToken({
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      userAgent,
      ipAddress,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });
    return { accessToken, refreshToken, accessTokenExpiresIn: 900 };
  }

  mapUser(user, roles, permissions) {
    return {
      id: user.id,
      nameAr: user.full_name_ar,
      nameEn: user.full_name_en,
      email: user.email,
      phone: user.phone,
      profileImage: user.profile_image,
      branchId: user.branch_id,
      roles,
      permissions,
    };
  }
}