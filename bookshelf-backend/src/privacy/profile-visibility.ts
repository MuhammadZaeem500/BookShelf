import { PrismaService } from '../prisma/prisma.service';

/**
 * Who may see a private account's posts, reading activity and details.
 *
 * A profile is private when its owner has `publicProfile = false`. Its
 * content is visible to the owner, and to viewers whose follow was approved:
 * an ACCEPTED Friendship row where the viewer is the sender (the follower)
 * and the owner is the receiver. Everyone else is shown only a limited card.
 *
 * Users with no settings row count as public, matching the schema default.
 */

/**
 * Returns the subset of `userIds` whose activity and details `viewerId` may
 * see. Public accounts and the viewer themselves are always included.
 */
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

/** Whether `viewerId` may see the full profile of `ownerId`. */
export async function canViewProfile(
  prisma: PrismaService,
  viewerId: string,
  ownerId: string,
): Promise<boolean> {
  const visible = await visibleUserIds(prisma, viewerId, [ownerId]);
  return visible.has(ownerId);
}
