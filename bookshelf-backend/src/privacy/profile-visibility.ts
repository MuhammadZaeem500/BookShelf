import { PrismaService } from '../prisma/prisma.service';


export async function visibleUserIds(
  prisma: PrismaService,
  viewerId: string,
  userIds: string[],
): Promise<Set<string>> {
  const candidates = [...new Set(userIds)].filter((id) => id !== viewerId);
  if (candidates.length === 0) return new Set(userIds);

  const privateRows = await prisma.userSettings.findMany({
    where: { userId: { in: candidates }, publicProfile: false },
    select: { userId: true },
  });
  const privateIds = privateRows.map((row) => row.userId);

  let approved = new Set<string>();
  if (privateIds.length > 0) {
    const follows = await prisma.friendship.findMany({
      where: {
        senderId: viewerId,
        receiverId: { in: privateIds },
        status: 'ACCEPTED',
      },
      select: { receiverId: true },
    });
    approved = new Set(follows.map((follow) => follow.receiverId));
  }

  const hidden = new Set(privateIds.filter((id) => !approved.has(id)));
  return new Set(userIds.filter((id) => !hidden.has(id)));
}

export async function canViewProfile(
  prisma: PrismaService,
  viewerId: string,
  ownerId: string,
): Promise<boolean> {
  const visible = await visibleUserIds(prisma, viewerId, [ownerId]);
  return visible.has(ownerId);
}
