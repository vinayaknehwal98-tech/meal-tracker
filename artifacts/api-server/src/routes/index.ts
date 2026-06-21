import { Router, type IRouter } from "express";
import healthRouter from "./health";
import planRouter from "./plan";
import completionsRouter from "./completions";
import weeklyRouter from "./weekly";

const router: IRouter = Router();

router.use(healthRouter);
router.use(planRouter);
router.use(completionsRouter);
router.use(weeklyRouter);

export default router;
