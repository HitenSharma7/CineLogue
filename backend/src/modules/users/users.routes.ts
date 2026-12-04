import { Router } from "express";

import { validate } from "../../middleware/validate";
import { registerUserController } from "./users.controller";
import { registerUserBodySchema } from "./users.validation";

const router = Router();

router.post(
  "/",
  validate({ body: registerUserBodySchema }),
  registerUserController,
);

export default router;