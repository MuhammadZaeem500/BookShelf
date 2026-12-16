import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './jwt-auth.guard';

// Edge cases for sign-in, registration and token checks. Everything runs
// against mocks: no database, no mail, no network.

const makePrisma = () => ({
  user: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
});

const makeDeps = () => ({
  prisma: makePrisma(),
  jwt: { signAsync: jest.fn().mockResolvedValue('signed.jwt.token') },
  mail: { sendVerificationCode: jest.fn().mockResolvedValue(undefined) },
  notifications: {
    security: jest.fn().mockResolvedValue(undefined),
  },
});

const buildService = (deps = makeDeps()) => {
  const service = new AuthService(
    deps.prisma as any,
    deps.jwt as any,
    deps.mail as any,
    deps.notifications as any,
  );
  return { service, deps };
};

const storedUser = (overrides: Record<string, unknown> = {}) => ({
  id: 'u1',
  email: 'reader@example.com',
  password: bcrypt.hashSync('correct-horse', 4),
  name: 'Reader',
  username: 'reader',
  avatarUrl: null,
  isVerified: true,
  ...overrides,
});

const registerDto = {
  name: 'New Reader',
  username: 'newreader',
  email: 'New@Example.com',
  password: 'a-long-password',
};

describe('AuthService edge cases', () => {
  describe('login', () => {
    it('rejects a request missing the email or password before touching the database', async () => {
      const { service, deps } = buildService();

      await expect(
        service.login({ email: '', password: 'x' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.login({ email: 'a@b.co', password: '' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(deps.prisma.user.findUnique).not.toHaveBeenCalled();
    });

    it('returns the same generic error for an unknown email', async () => {
      const { service, deps } = buildService();
      deps.prisma.user.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'nobody@example.com', password: 'whatever' }),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));
    });

    it('returns the same generic error for a wrong password, and warns the account owner', async () => {
      const { service, deps } = buildService();
      deps.prisma.user.findUnique.mockResolvedValue(storedUser());

      await expect(
        service.login({ email: 'reader@example.com', password: 'wrong' }),
      ).rejects.toThrow(new UnauthorizedException('Invalid credentials'));

      expect(deps.notifications.security).toHaveBeenCalledWith(
        'u1',
        expect.stringContaining('Failed sign-in attempt'),
        { dedupeMinutes: 30 },
      );
      expect(deps.jwt.signAsync).not.toHaveBeenCalled();
    });

    it('does not issue a token for an unverified account, even with the right password', async () => {
      const { service, deps } = buildService();
      deps.prisma.user.findUnique.mockResolvedValue(
        storedUser({ isVerified: false }),
      );

      await expect(
        service.login({
          email: 'reader@example.com',
          password: 'correct-horse',
        }),
      ).rejects.toBeInstanceOf(ForbiddenException);
      expect(deps.jwt.signAsync).not.toHaveBeenCalled();
    });

    it('normalises the email and returns a token for valid credentials', async () => {
      const { service, deps } = buildService();
      deps.prisma.user.findUnique.mockResolvedValue(storedUser());

      const result = await service.login({
        email: '  Reader@Example.COM ',
        password: 'correct-horse',
      });

      expect(deps.prisma.user.findUnique.mock.calls[0][0].where).toEqual({
        email: 'reader@example.com',
      });
      expect(deps.jwt.signAsync).toHaveBeenCalledWith({
        sub: 'u1',
        email: 'reader@example.com',
      });
      expect(result.access_token).toBe('signed.jwt.token');
      expect(result.user).not.toHaveProperty('password');
    });

    it('rate-limits after 20 attempts in a minute from the same client', async () => {
      const { service, deps } = buildService();
      deps.prisma.user.findUnique.mockResolvedValue(null);

      for (let i = 0; i < 20; i++) {
        await expect(
          service.login({ email: 'x@example.com', password: 'p' }, 'client-1'),
        ).rejects.toBeInstanceOf(UnauthorizedException);
      }
      await expect(
        service.login({ email: 'x@example.com', password: 'p' }, 'client-1'),
      ).rejects.toBeInstanceOf(HttpException);
      // A different client is not affected
      await expect(
        service.login({ email: 'x@example.com', password: 'p' }, 'client-2'),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('register', () => {
    it('rejects a duplicate email without creating a user', async () => {
      const { service, deps } = buildService();
      deps.prisma.user.findUnique.mockResolvedValueOnce(storedUser());

      await expect(service.register(registerDto as any)).rejects.toThrow(
        new ConflictException('Email already registered'),
      );
      expect(deps.prisma.user.create).not.toHaveBeenCalled();
    });

    it('rejects a taken username without creating a user', async () => {
      const { service, deps } = buildService();
      deps.prisma.user.findUnique
        .mockResolvedValueOnce(null) // email is free
        .mockResolvedValueOnce(storedUser()); // username is taken

      await expect(service.register(registerDto as any)).rejects.toThrow(
        new ConflictException('Username is already taken'),
      );
      expect(deps.prisma.user.create).not.toHaveBeenCalled();
    });

    it('turns a concurrent unique-constraint race into a conflict', async () => {
      const { service, deps } = buildService();
      deps.prisma.user.findUnique.mockResolvedValue(null);
      deps.prisma.user.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
          code: 'P2002',
          clientVersion: '5.22.0',
          meta: { target: ['email'] },
        }),
      );

      await expect(service.register(registerDto as any)).rejects.toThrow(
        new ConflictException('Email already registered'),
      );
    });

    it('stores a lowercased email, a hashed password and an unverified flag', async () => {
      const { service, deps } = buildService();
      deps.prisma.user.findUnique.mockResolvedValue(null);
      deps.prisma.user.create.mockResolvedValue({
        email: 'new@example.com',
        username: 'newreader',
      });

      await service.register(registerDto as any);

      const data = deps.prisma.user.create.mock.calls[0][0].data;
      expect(data.email).toBe('new@example.com');
      expect(data.password).not.toBe(registerDto.password);
      expect(await bcrypt.compare(registerDto.password, data.password)).toBe(
        true,
      );
      expect(data.isVerified).toBe(false);
      expect(data.verificationCode).toMatch(/^\d{6}$/);
    });

    it('reports a mail failure as a server error', async () => {
      const deps = makeDeps();
      const { service } = buildService(deps);
      deps.prisma.user.findUnique.mockResolvedValue(null);
      deps.prisma.user.create.mockResolvedValue({
        email: 'new@example.com',
        username: 'newreader',
      });
      deps.mail.sendVerificationCode.mockRejectedValue(new Error('SMTP down'));
      jest.spyOn(console, 'error').mockImplementation(() => undefined);

      await expect(service.register(registerDto as any)).rejects.toBeInstanceOf(
        InternalServerErrorException,
      );
      jest.restoreAllMocks();
    });
  });

  describe('JwtAuthGuard', () => {
    const contextWith = (headers: Record<string, string>) => {
      const request: any = { headers };
      return {
        request,
        context: {
          switchToHttp: () => ({ getRequest: () => request }),
        } as any,
      };
    };
    const guardWith = (verifyAsync: jest.Mock) =>
      new JwtAuthGuard({ verifyAsync } as any);

    it('rejects a request with no Authorization header', async () => {
      const { context } = contextWith({});
      await expect(
        guardWith(jest.fn()).canActivate(context),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects a non-Bearer scheme without verifying anything', async () => {
      const verify = jest.fn();
      const { context } = contextWith({ authorization: 'Basic dXNlcjpwYXNz' });

      await expect(guardWith(verify).canActivate(context)).rejects.toBeInstanceOf(
        UnauthorizedException,
      );
      expect(verify).not.toHaveBeenCalled();
    });

    it('rejects a token that fails verification (bad signature or expired)', async () => {
      const verify = jest.fn().mockRejectedValue(new Error('jwt expired'));
      const { context } = contextWith({ authorization: 'Bearer expired.token' });

      await expect(guardWith(verify).canActivate(context)).rejects.toThrow(
        new UnauthorizedException('Invalid or expired token'),
      );
    });

    it('attaches the verified payload to the request on success', async () => {
      const verify = jest.fn().mockResolvedValue({ sub: 'u1', email: 'a@b.co' });
      const { context, request } = contextWith({
        authorization: 'Bearer good.token',
      });

      await expect(guardWith(verify).canActivate(context)).resolves.toBe(true);
      expect(request.user).toEqual({ sub: 'u1', email: 'a@b.co' });
    });
  });
});
