import { Router, type IRouter } from "express";
import healthRouter from "./health";
import mealsRouter from "./meals";
import goalsRouter from "./goals";
import summaryRouter from "./summary";

const router: IRouter = Router();

router.use(healthRouter);
router.use(mealsRouter);
router.use(goalsRouter);
router.use(summaryRouter);

export default router;
