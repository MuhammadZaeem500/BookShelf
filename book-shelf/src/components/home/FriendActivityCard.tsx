import {FriendActivityProps} from "@/src/types";

export default function FriendActivityCard({
  initials,
  avatarBg,
  name,
  action,
  bookTitle,
  rating,
  timeAgo,
  coverImage,
}: FriendActivityProps) {
  return (
    <div className="flex items-center justify-between p-4 border-b border-[#EFE8DF] last:border-b-0 hover:bg-[#F9F5F0]/50 transition-colors">
      <div className="flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-full text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm"
          style={{ backgroundColor: avatarBg }}
        >
          {initials}
        </div>

        <div className="space-y-0.5">
          <p className="text-sm text-[#1A1817]">
            <span className="font-bold">{name}</span>{" "}
            <span className="text-[#6B5D4F] font-normal">{action}</span>
          </p>
          <p className="font-serif italic text-sm text-[#1A1817]">
            {bookTitle}
          </p>

          <div className="flex items-center gap-2 pt-0.5">
            {rating && (
              <div className="flex items-center text-[#C85A2B] text-xs">
                {"★".repeat(rating)}
                {"☆".repeat(5 - rating)}
              </div>
            )}
            <span className="text-xs text-[#8C837A]">{timeAgo}</span>
          </div>
        </div>
      </div>

      <div className="w-14 h-20 rounded-lg shrink-0 shadow-sm overflow-hidden bg-[#EFE8DF]">
        {coverImage ? (
          <img
            src={coverImage}
            alt={bookTitle}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-end p-1">
            <span className="text-[8px] font-serif text-[#524B45] font-bold truncate leading-none">
              {bookTitle}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
