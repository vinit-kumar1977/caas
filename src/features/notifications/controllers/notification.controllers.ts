import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { NotificationService } from "../services/notification.services.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import { NotificationChannel } from "../enums/notification.enums.js";

export class NotificationController {

    constructor(private readonly service: NotificationService) { }

    sendEmail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
        const product = await this.service.enqueue({
  tenantId: '6e23d085-501f-4f27-93f9-a0278bec1aa1',
  productId: '6e23d085-501f-4f27-93f9-a0278bec1aa1',
  userId: '6e23d085-501f-4f27-93f9-a0278bec1aa1',

  channel: NotificationChannel.EMAIL,

  to: 'vinitkp9090@gmail.com',
  subject: "Welcome to our platform",
  html: "<h1>Welcome!</h1>",

  idempotencyKey: `welcome:${'6e23d085-501f-4f27-93f9-a0278bec1aa1'}`,
});
        ApiResponse.success(res, { statusCode: 201, message: "Notification Sent" });
    });

}