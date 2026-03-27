import { Router } from "express";
import { assetsRouter } from "./assets.js";
import { dataRouter } from "./data.js";
import { providerRouter } from "./provider.js";

export const apiRouter = Router();
apiRouter.use("/assets", assetsRouter);

apiRouter.use("/", dataRouter);
apiRouter.use("/data", dataRouter);

apiRouter.use("/provider", providerRouter);
