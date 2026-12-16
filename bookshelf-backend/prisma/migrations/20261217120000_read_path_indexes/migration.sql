-- Indexes for the feed, notification and review read paths:
--   Activity by user, newest first (timelines, "my activity")
--   Notification by user, unread filter, newest first (bell and notifications page)
--   Review by book (popular books, rating averages)
--   Friendship by sender and status (who I follow, suggestions)

-- CreateIndex
CREATE INDEX "Activity_userId_createdAt_idx" ON "Activity"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Notification_userId_unread_createdAt_idx" ON "Notification"("userId", "unread", "createdAt");

-- CreateIndex
CREATE INDEX "Review_bookId_idx" ON "Review"("bookId");

-- CreateIndex
CREATE INDEX "Friendship_senderId_status_idx" ON "Friendship"("senderId", "status");
