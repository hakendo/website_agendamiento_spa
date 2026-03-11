import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import appointmentsRouter from "./appointments";
import clientsRouter from "./clients";
import postsRouter from "./posts";
import commentsRouter from "./comments";
import contactRouter from "./contact";
import settingsRouter from "./settings";
import visitsRouter from "./visits";
import availabilityRouter from "./availability";
import notificationsRouter from "./notifications";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/appointments", appointmentsRouter);
router.use("/clients", clientsRouter);
router.use("/posts", postsRouter);
router.use("/comments", commentsRouter);
router.use("/contact", contactRouter);
router.use("/settings", settingsRouter);
router.use("/visits", visitsRouter);
router.use("/availability", availabilityRouter);
router.use("/notifications", notificationsRouter);

export default router;
