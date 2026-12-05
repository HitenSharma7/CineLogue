import type { RelationshipRecord, RelationshipView } from "./social.types";

export function mapRelationship(record: RelationshipRecord, currentUserId: string): RelationshipView {
  if (!record) return { status: "NONE", requestId: null };

  if (record.status === "ACCEPTED") {
    return { status: "FRIENDS", requestId: record.id };
  }

  if (record.status === "REJECTED") {
    return { status: "REJECTED", requestId: record.id };
  }

  return {
    status: record.requestedById === currentUserId ? "OUTGOING_PENDING" : "INCOMING_PENDING",
    requestId: record.id,
  };
}
