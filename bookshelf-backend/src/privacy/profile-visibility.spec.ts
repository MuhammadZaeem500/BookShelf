import { canViewProfile, visibleUserIds } from './profile-visibility';

describe('profile visibility', () => {
  const prisma = {
    userSettings: { findMany: jest.fn() },
    friendship: { findMany: jest.fn() },
  };

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it('shows public accounts and the viewer themselves without asking for approvals', async () => {
    prisma.userSettings.findMany.mockResolvedValue([]);

    const visible = await visibleUserIds(prisma as any, 'me', ['a', 'me']);

    expect([...visible].sort()).toEqual(['a', 'me']);
    expect(prisma.friendship.findMany).not.toHaveBeenCalled();
  });

  it('hides a private account unless the viewer is an approved follower', async () => {
    prisma.userSettings.findMany.mockResolvedValue([{ userId: 'p1' }, { userId: 'p2' }]);
    // The viewer follows p1 (approved). p2 has only a pending request or none.
    prisma.friendship.findMany.mockResolvedValue([{ receiverId: 'p1' }]);

    const visible = await visibleUserIds(prisma as any, 'me', ['p1', 'p2', 'a']);

    expect([...visible].sort()).toEqual(['a', 'p1']);
    expect(prisma.friendship.findMany).toHaveBeenCalledWith({
      where: { senderId: 'me', receiverId: { in: ['p1', 'p2'] }, status: 'ACCEPTED' },
      select: { receiverId: true },
    });
  });

  it('does not treat a private account following the viewer as approval', async () => {
    // Only the reverse direction exists (the private account follows the viewer)
    prisma.userSettings.findMany.mockResolvedValue([{ userId: 'p1' }]);
    prisma.friendship.findMany.mockResolvedValue([]);

    expect(await canViewProfile(prisma as any, 'me', 'p1')).toBe(false);
  });
});
