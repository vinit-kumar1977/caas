import { Router } from "express";
import { validateRequest } from "../../../common/middlewares/validations/validate-request.validations.js";
import { createNotificationContainer } from "../containers/notification.containers.js";
import {
  emailNotificationSchema,
  inAppNotificationSchema,
  notificationTemplateSchema,
  pushNotificationSchema,
  slackNotificationSchema,
  smsNotificationSchema,
  webhookNotificationSchema,
  whatsappNotificationSchema,
} from "../validations/notification.validations.js";
import { requireSuperUser } from "../../../common/middlewares/auth.middlewares.js";

const routes = Router();

const { controller } = createNotificationContainer();

routes.post("/send-email", validateRequest({ body: emailNotificationSchema }), requireSuperUser, controller.sendEmail);
routes.post("/send-sms", validateRequest({ body: smsNotificationSchema }), requireSuperUser, controller.sendSms);
routes.post("/send-whatsapp", validateRequest({ body: whatsappNotificationSchema }), requireSuperUser, controller.sendWhatsapp);
routes.post("/send-push", validateRequest({ body: pushNotificationSchema }), requireSuperUser, controller.sendPush);
routes.post("/send-in-app", validateRequest({ body: inAppNotificationSchema }), requireSuperUser, controller.sendInApp);
routes.post("/send-slack", validateRequest({ body: slackNotificationSchema }), requireSuperUser, controller.sendSlack);
routes.post("/send-webhook", validateRequest({ body: webhookNotificationSchema }), requireSuperUser, controller.sendWebhook);
routes.post("/templates", validateRequest({ body: notificationTemplateSchema }), requireSuperUser, controller.upsertTemplate);

export default routes;