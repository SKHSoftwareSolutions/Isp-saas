import { z } from "zod";

/** Every raw ID passed from a client into a server action or route handler param. */
export const idSchema = z.string().uuid("Invalid ID");
