import { Router } from "express";
import { requireCineLogueUser } from "../../middleware/clerkAuth";
import { validate } from "../../middleware/validate";
import {
  acceptRequest,
  cancelRequest,
  getFriends,
  getIncomingRequests,
  getOutgoingRequests,
  getRelationship,
  rejectRequest,
  removeFriend,
  searchUsers,
  sendRequest,
} from "./social.controller";
import {
  paginationQuerySchema,
  requestIdParamsSchema,
  searchQuerySchema,
  userIdParamsSchema,
} from "./social.validation";

const router = Router();

router.use(requireCineLogueUser);

router.get("/friends", validate({ query: paginationQuerySchema }), getFriends);
router.get("/requests/incoming", validate({ query: paginationQuerySchema }), getIncomingRequests);
router.get("/requests/outgoing", validate({ query: paginationQuerySchema }), getOutgoingRequests);
router.post("/requests/:userId", validate({ params: userIdParamsSchema }), sendRequest);
router.post("/requests/:requestId/accept", validate({ params: requestIdParamsSchema }), acceptRequest);
router.post("/requests/:requestId/reject", validate({ params: requestIdParamsSchema }), rejectRequest);
router.delete("/requests/:requestId", validate({ params: requestIdParamsSchema }), cancelRequest);
router.delete("/friends/:userId", validate({ params: userIdParamsSchema }), removeFriend);
router.get("/users/search", validate({ query: searchQuerySchema }), searchUsers);
router.get("/users/:userId/relationship", validate({ params: userIdParamsSchema }), getRelationship);

export default router;