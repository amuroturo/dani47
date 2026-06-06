import { Router, type IRouter } from "express";
import healthRouter from "./health";
import generateRouter from "./generate";
import historyRouter from "./history";
import billingRouter from "./billing";
import creditsRouter from "./credits";
import workspacesRouter from "./workspaces";
import templatesRouter from "./templates";
import viralScoreRouter from "./viral-score";
import trendsRouter from "./trends";
import competitorRouter from "./competitor";
import calendarRouter from "./calendar";
import repurposeRouter from "./repurpose";
import notificationsRouter from "./notifications";
import usersRouter from "./users";

const router: IRouter = Router();

router.use(healthRouter);
router.use(generateRouter);
router.use(historyRouter);
router.use(billingRouter);
router.use(creditsRouter);
router.use(workspacesRouter);
router.use(templatesRouter);
router.use(viralScoreRouter);
router.use(trendsRouter);
router.use(competitorRouter);
router.use(calendarRouter);
router.use(repurposeRouter);
router.use(notificationsRouter);
router.use(usersRouter);

export default router;
