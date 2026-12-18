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

routes.use(requireSuperUser);
routes.post("/send-email", validateRequest({ body: emailNotificationSchema }), controller.sendEmail);
routes.post("/send-sms", validateRequest({ body: smsNotificationSchema }), controller.sendSms);
routes.post("/send-whatsapp", validateRequest({ body: whatsappNotificationSchema }), controller.sendWhatsapp);
routes.post("/send-push", validateRequest({ body: pushNotificationSchema }), controller.sendPush);
routes.post("/send-in-app", validateRequest({ body: inAppNotificationSchema }), controller.sendInApp);
routes.post("/send-slack", validateRequest({ body: slackNotificationSchema }), controller.sendSlack);
routes.post("/send-webhook", validateRequest({ body: webhookNotificationSchema }), controller.sendWebhook);
routes.post("/templates", validateRequest({ body: notificationTemplateSchema }), controller.upsertTemplate);

export default routes;