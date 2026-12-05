import { Router } from "express";
import { requireCineLogueUser } from "../../middleware/clerkAuth";
import { validate } from "../../middleware/validate";
import { getWatchHistory, markWatched, removeFromWatchHistory } from "./watchHistory.controller";
import { markWatchedBodySchema, watchHistoryItemParamsSchema, watchHistoryQuerySchema } from "./watchHistory.validation";

const router = Router();
router.use(requireCineLogueUser);

router.get("/", validate({ query: watchHistoryQuerySchema }), getWatchHistory);
router.post("/", validate({ body: markWatchedBodySchema }), markWatched);
router.delete("/:mediaItemId", validate({ params: watchHistoryItemParamsSchema }), removeFromWatchHistory);

export default router;
