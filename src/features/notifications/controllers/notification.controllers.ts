import { Request, Response } from "express";
import { asyncHandler } from "../../../common/errors/async-handler.errors.js";
import { ApiResponse } from "../../../common/utils/api-response.utils.js";
import {
  EmailPayload,
  InAppPayload,
  NotificationChannel,
  NotificationPayload,
  PushPayload,
  SlackPayload,
  SmsPayload,
  WebhookPayload,
  WhatsappPayload,
} from "../enums/notification.enums.js";
import { NotificationService } from "../services/notification.services.js";

type NotificationRequest<T extends NotificationPayload> = Omit<T, "channel">;

export class NotificationController {
  constructor(private readonly service: NotificationService) {}

  sendEmail = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as NotificationRequest<EmailPayload>;
    await this.enqueue({ ...body, channel: NotificationChannel.EMAIL }, res);
  });

  sendSms = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as NotificationRequest<SmsPayload>;
    await this.enqueue({ ...body, channel: NotificationChannel.SMS }, res);
  });

  sendWhatsapp = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as NotificationRequest<WhatsappPayload>;
    await this.enqueue({ ...body, channel: NotificationChannel.WHATSAPP }, res);
  });

  sendPush = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as NotificationRequest<PushPayload>;
    await this.enqueue({ ...body, channel: NotificationChannel.PUSH }, res);
  });

  sendInApp = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as NotificationRequest<InAppPayload>;
    await this.enqueue({ ...body, channel: NotificationChannel.IN_APP }, res);
  });

  sendSlack = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as NotificationRequest<SlackPayload>;
    await this.enqueue({ ...body, channel: NotificationChannel.SLACK }, res);
  });

  sendWebhook = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const body = req.body as NotificationRequest<WebhookPayload>;
    await this.enqueue({ ...body, channel: NotificationChannel.WEBHOOK }, res);
  });

  private async enqueue(payload: NotificationPayload, res: Response): Promise<void> {
    const notification = await this.service.enqueue(payload);
    ApiResponse.success(res, {
      statusCode: 202,
      message: "Notification queued",
      data: notification,
      variable: "notification",
    });
  }
}
