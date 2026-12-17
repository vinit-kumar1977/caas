import { Router } from "express";
import { createNotificationContainer } from "../containers/notification.containers.js";

const routes = Router();

const {controller} = createNotificationContainer();

routes.post("/send-email", controller.sendEmail);

export default routes;