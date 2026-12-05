export type RelationshipStatus =
  | "NONE"
  | "FRIENDS"
  | "OUTGOING_PENDING"
  | "INCOMING_PENDING"
  | "REJECTED";

export type SocialPerson = {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
};

export type RelationshipRecord = {
  id: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  requestedById: string;
} | null;

export type RelationshipView = {
  status: RelationshipStatus;
  requestId: string | null;
};
