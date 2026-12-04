import type { RequestHandler } from "express";
import { getAuth } from "@clerk/express";

import { AppError } from "../../utils/AppError";
import { getValidated } from "../../middleware/validate";
import { registerUser } from "./users.service";
import type { RegisterUserBody } from "./users.validation";

export const registerUserController: RequestHandler = async (
  req,
  res,
  next,
) => {
  try {
    const { isAuthenticated, userId } = getAuth(req);

    if (!isAuthenticated || !userId) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "You must be signed in to register.",
      );
    }

    const body = getValidated<RegisterUserBody>(res, "body");

    const user = await registerUser(userId, body);

    res.status(201).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    next(error);
  }
};