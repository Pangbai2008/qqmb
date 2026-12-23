export const USER_PUBLIC_SELECT = {
  id: true,
  username: true,
  email: true,
  avatar: true,
  role: true,
  createdAt: true,
  isBanned: true,
  banUntil: true,
  isMuted: true,
  muteUntil: true,
  _count: { select: { followers: true, following: true } },
} as const;

export const MUSIC_UPLOADER_SELECT = {
  id: true,
  username: true,
  avatar: true,
} as const;

export const MUSIC_FULL_INCLUDE = {
  user: { select: MUSIC_UPLOADER_SELECT },
  tags: { select: { tag: { select: { id: true, name: true } } } },
  _count: { select: { likes: true } },
} as const;
