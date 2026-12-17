import { NotificationController } from "../controllers/notification.controllers.js";
import { NotificationService } from "../services/notification.services.js";


export function createNotificationContainer() {

    const service = new NotificationService();
    const controller = new NotificationController(service);

    return {
        controller,
    };
}