import { Router, type IRouter } from "express";
import healthRouter from "./health";
import { createIhsanRouter, type IhsanRouterOptions } from "./ihsan";

export function createApiRouter(options: IhsanRouterOptions = {}): IRouter {
  const router: IRouter = Router();
  router.use(healthRouter);
  router.use(createIhsanRouter(options));
  return router;
}

const router: IRouter = createApiRouter();
export default router;
