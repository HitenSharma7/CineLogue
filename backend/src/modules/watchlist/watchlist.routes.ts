import { Router } from "express";
import { requireCineLogueUser } from "../../middleware/clerkAuth";
import { validate } from "../../middleware/validate";
import { addToWatchlist, getWatchlist, removeFromWatchlist } from "./watchlist.controller";
import { addWatchlistBodySchema, watchlistItemParamsSchema, watchlistQuerySchema } from "./watchlist.validation";

const router = Router();

router.use(requireCineLogueUser);

router.get("/", validate({ query: watchlistQuerySchema }), getWatchlist);
router.post("/", validate({ body: addWatchlistBodySchema }), addToWatchlist);
router.delete("/:mediaItemId", validate({ params: watchlistItemParamsSchema }), removeFromWatchlist);

export default router;
