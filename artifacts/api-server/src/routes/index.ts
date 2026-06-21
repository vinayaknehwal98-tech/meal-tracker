import { Router, type IRouter } from "express";
import healthRouter from "./health";
import planRouter from "./plan";
import completionsRouter from "./completions";
import weeklyRouter from "./weekly";
import exportRouter from "./export";
import pushRouter from "./push";

const router: IRouter = Router();

router.use(healthRouter);
router.use(planRouter);
router.use(completionsRouter);
router.use(weeklyRouter);
router.use(exportRouter);
router.use(pushRouter);

export default router;
